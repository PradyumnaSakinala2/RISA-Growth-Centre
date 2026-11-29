import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  CloudBackendMode,
  CloudSyncResponse,
  MeridianCloudSnapshot,
} from "@/lib/cloudPersistence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serverless filesystems (Vercel) are read-only apart from /tmp, so the local
 * snapshot file lives under /tmp there. /tmp is per-instance and ephemeral:
 * it is a warm-start cache, not the durable store. Durability comes from the
 * browser (zustand persist) plus, when configured, Vercel KV / Upstash,
 * Supabase or Firestore.
 */
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.join(os.tmpdir(), "meridian-data")
  : path.join(process.cwd(), ".meridian-data");
const SNAPSHOT_FILE = path.join(DATA_DIR, "meridian-snapshot.json");
const CLOUD_WORKSPACE_KEY = process.env.MERIDIAN_WORKSPACE_ID || "meridian_25_default";

function detectCloudConfig(): {
  mode: CloudBackendMode;
  cloudConfigured: boolean;
  label: string;
} {
  if (
    process.env.SUPABASE_URL &&
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)
  ) {
    return {
      mode: "supabase",
      cloudConfigured: true,
      label: "Cloud Sync (Supabase PostgreSQL)",
    };
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return {
      mode: "vercel-kv",
      cloudConfigured: true,
      label: "Cloud Sync (Vercel KV / Upstash)",
    };
  }
  if (process.env.FIREBASE_PROJECT_ID) {
    return {
      mode: "firestore",
      cloudConfigured: true,
      label: "Cloud Sync (Firebase Firestore)",
    };
  }
  return {
    mode: IS_SERVERLESS ? "browser" : "server-file",
    cloudConfigured: false,
    label: IS_SERVERLESS
      ? "Saved in Browser (add KV/Supabase for cross-device)"
      : "Server Saved (Local DB · Cloud ready)",
  };
}

// ─── Vercel KV / Upstash Redis REST Adapter ──────────────────────────────────
async function kvFetch(command: unknown[]): Promise<unknown | null> {
  const url = process.env.KV_REST_API_URL?.replace(/\/$/, "");
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`KV HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 140)}`);
  }
  const json = (await res.json()) as { result?: unknown };
  return json.result ?? null;
}

async function pullFromKv(): Promise<MeridianCloudSnapshot | null> {
  const raw = await kvFetch(["GET", `meridian:snapshot:${CLOUD_WORKSPACE_KEY}`]);
  if (typeof raw !== "string" || !raw) return null;
  try {
    return JSON.parse(raw) as MeridianCloudSnapshot;
  } catch {
    return null;
  }
}

async function pushToKv(
  snapshot: MeridianCloudSnapshot
): Promise<{ ok: boolean; warning?: string }> {
  try {
    await kvFetch(["SET", `meridian:snapshot:${CLOUD_WORKSPACE_KEY}`, JSON.stringify(snapshot)]);
    return { ok: true };
  } catch (err) {
    return { ok: false, warning: err instanceof Error ? err.message : "KV write failed" };
  }
}

async function readLocalSnapshot(): Promise<MeridianCloudSnapshot | null> {
  try {
    const raw = await fs.readFile(SNAPSHOT_FILE, "utf-8");
    return JSON.parse(raw) as MeridianCloudSnapshot;
  } catch {
    return null;
  }
}

/** Best-effort local write; never throws (serverless FS can be read-only). */
async function writeLocalSnapshot(snapshot: MeridianCloudSnapshot): Promise<boolean> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = path.join(DATA_DIR, `.meridian-snapshot.${Date.now()}.tmp`);
    await fs.writeFile(tmpFile, JSON.stringify(snapshot, null, 2), "utf-8");
    await fs.rename(tmpFile, SNAPSHOT_FILE);
    return true;
  } catch (err) {
    console.warn("[/api/cloud/sync] local snapshot write skipped:", err);
    return false;
  }
}

// ─── Supabase Free Tier REST Adapter ─────────────────────────────────────────
async function pullFromSupabase(): Promise<MeridianCloudSnapshot | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const res = await fetch(
    `${url}/rest/v1/meridian_snapshots?id=eq.${encodeURIComponent(CLOUD_WORKSPACE_KEY)}&select=payload,updated_at`,
    {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ payload?: MeridianCloudSnapshot }>;
  return rows?.[0]?.payload || null;
}

async function pushToSupabase(snapshot: MeridianCloudSnapshot): Promise<{ ok: boolean; warning?: string }> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return { ok: false };

  const res = await fetch(`${url}/rest/v1/meridian_snapshots?on_conflict=id`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      id: CLOUD_WORKSPACE_KEY,
      updated_at: snapshot.updatedAt,
      payload: snapshot,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return { ok: false, warning: `Supabase HTTP ${res.status}: ${errText.slice(0, 140)}` };
  }
  return { ok: true };
}

// ─── Firebase Firestore Spark Plan REST Adapter ──────────────────────────────
function getFirestoreDocUrl(): string | null {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) return null;
  const apiKey = process.env.FIREBASE_API_KEY
    ? `?key=${encodeURIComponent(process.env.FIREBASE_API_KEY)}`
    : "";
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/meridian_snapshots/${encodeURIComponent(CLOUD_WORKSPACE_KEY)}${apiKey}`;
}

async function pullFromFirestore(): Promise<MeridianCloudSnapshot | null> {
  const docUrl = getFirestoreDocUrl();
  if (!docUrl) return null;

  const res = await fetch(docUrl, { cache: "no-store" });
  if (!res.ok) return null;
  const doc = (await res.json()) as {
    fields?: {
      payloadJson?: { stringValue?: string };
    };
  };
  const jsonStr = doc.fields?.payloadJson?.stringValue;
  if (!jsonStr) return null;
  return JSON.parse(jsonStr) as MeridianCloudSnapshot;
}

async function pushToFirestore(snapshot: MeridianCloudSnapshot): Promise<{ ok: boolean; warning?: string }> {
  const docUrl = getFirestoreDocUrl();
  if (!docUrl) return { ok: false };

  const res = await fetch(docUrl, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fields: {
        updatedAt: { stringValue: snapshot.updatedAt },
        payloadJson: { stringValue: JSON.stringify(snapshot) },
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return { ok: false, warning: `Firestore HTTP ${res.status}: ${errText.slice(0, 140)}` };
  }
  return { ok: true };
}

export async function GET() {
  const cfg = detectCloudConfig();
  let snapshot: MeridianCloudSnapshot | null = null;
  let warning: string | undefined;

  if (cfg.mode === "supabase") {
    try {
      snapshot = await pullFromSupabase();
    } catch (err) {
      warning = err instanceof Error ? err.message : "Supabase pull failed";
    }
  } else if (cfg.mode === "vercel-kv") {
    try {
      snapshot = await pullFromKv();
    } catch (err) {
      warning = err instanceof Error ? err.message : "KV pull failed";
    }
  } else if (cfg.mode === "firestore") {
    try {
      snapshot = await pullFromFirestore();
    } catch (err) {
      warning = err instanceof Error ? err.message : "Firestore pull failed";
    }
  }

  const localSnapshot = await readLocalSnapshot();
  if (!snapshot || (localSnapshot && localSnapshot.updatedAt > snapshot.updatedAt)) {
    snapshot = localSnapshot || snapshot;
  }

  const payload: CloudSyncResponse = {
    ok: true,
    backendMode: cfg.mode,
    cloudConfigured: cfg.cloudConfigured,
    cloudProviderName: cfg.label,
    updatedAt: snapshot?.updatedAt || null,
    snapshot,
    warning,
  };
  return NextResponse.json(payload);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { snapshot?: MeridianCloudSnapshot };
    if (!body?.snapshot) {
      return NextResponse.json({ ok: false, error: "snapshot payload is required" }, { status: 400 });
    }

    const snapshot: MeridianCloudSnapshot = {
      ...body.snapshot,
      version: 1,
      updatedAt: body.snapshot.updatedAt || new Date().toISOString(),
    };

    // Best-effort server-side write first (no-op on read-only serverless FS).
    const wroteLocal = await writeLocalSnapshot(snapshot);

    const cfg = detectCloudConfig();
    let warning: string | undefined;
    let effectiveMode = cfg.mode;
    let effectiveConfigured = cfg.cloudConfigured;
    let effectiveLabel = cfg.label;

    const degradeToLocal = (reason: string) => {
      warning = reason;
      effectiveMode = wroteLocal ? "server-file" : "browser";
      effectiveConfigured = false;
      effectiveLabel = wroteLocal
        ? "Server Saved (Cloud fallback active)"
        : "Saved in Browser (cloud unavailable)";
    };

    if (cfg.mode === "supabase") {
      const res = await pushToSupabase(snapshot);
      if (!res.ok) {
        degradeToLocal(res.warning || "Supabase sync failed; falling back");
      }
    } else if (cfg.mode === "vercel-kv") {
      const res = await pushToKv(snapshot);
      if (!res.ok) {
        degradeToLocal(res.warning || "KV sync failed; falling back");
      }
    } else if (cfg.mode === "firestore") {
      const res = await pushToFirestore(snapshot);
      if (!res.ok) {
        degradeToLocal(res.warning || "Firestore sync failed; falling back");
      }
    }

    const response: CloudSyncResponse = {
      ok: true,
      backendMode: effectiveMode,
      cloudConfigured: effectiveConfigured,
      cloudProviderName: effectiveLabel,
      updatedAt: snapshot.updatedAt,
      warning,
    };
    return NextResponse.json(response);
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Persistence write failed" },
      { status: 500 }
    );
  }
}
