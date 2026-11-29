import { NextResponse } from "next/server";
import { DEFAULT_GROQ_MODEL } from "@/lib/ai/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ActiveProvider = "groq" | "gemini" | "anthropic" | "openai" | "live-tool-engine";

interface EngineConfig {
  activeProvider: ActiveProvider;
  model: string;
  /** Human label rendered in the chat header. */
  engineLabel: string;
  /** True when a real LLM key is present; false means the deterministic engine answers. */
  llmConfigured: boolean;
  groqConfigured: boolean;
}

function resolveActiveProvider(): EngineConfig {
  const groqKey = (process.env.GROQ_API_KEY || process.env.GROQ_API_TOKEN || "").trim();
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const anthropicKey = (process.env.ANTHROPIC_API_KEY || "").trim();
  const openaiKey = (process.env.OPENAI_API_KEY || "").trim();
  const preferred = (process.env.AI_PROVIDER || "").toLowerCase();

  const groqConfigured = Boolean(groqKey);

  if ((preferred === "groq" || !preferred) && groqConfigured) {
    const model = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
    return {
      activeProvider: "groq",
      model,
      engineLabel: `Groq · ${model.replace(/^[^/]+\//, "")}`,
      llmConfigured: true,
      groqConfigured,
    };
  }
  if ((preferred === "gemini" || !preferred) && geminiKey) {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    return {
      activeProvider: "gemini",
      model,
      engineLabel: `Gemini · ${model}`,
      llmConfigured: true,
      groqConfigured,
    };
  }
  if ((preferred === "anthropic" || !preferred) && anthropicKey) {
    const model = process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest";
    return {
      activeProvider: "anthropic",
      model,
      engineLabel: `Claude · ${model}`,
      llmConfigured: true,
      groqConfigured,
    };
  }
  if ((preferred === "openai" || !preferred) && openaiKey) {
    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    return {
      activeProvider: "openai",
      model,
      engineLabel: `OpenAI · ${model}`,
      llmConfigured: true,
      groqConfigured,
    };
  }

  return {
    activeProvider: "live-tool-engine",
    model: "meridian-live-tools",
    engineLabel: "Live Tool Engine",
    llmConfigured: false,
    groqConfigured,
  };
}

/**
 * Read-only engine status for the chat header.
 * Keys are supplied exclusively through server environment variables
 * (GROQ_API_KEY on Vercel / .env.local) — the client can never read or set them.
 */
export async function GET() {
  return NextResponse.json(resolveActiveProvider());
}
