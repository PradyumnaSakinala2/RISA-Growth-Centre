export interface PersistedChatCitation {
  id: string;
  label: string;
  recordType?: "TASK" | "OPPORTUNITY" | "BRAND" | "ALUMNI" | "PERMISSION" | "DATASET";
  recordId?: string;
}

export interface PersistedAiProposal {
  id: string;
  actionType:
    | "CREATE_TASK"
    | "REASSIGN_TASK"
    | "UPDATE_TASK_STATUS"
    | "UPDATE_OPPORTUNITY_STAGE"
    | "SCHEDULE_MEETING";
  title: string;
  summary: string;
  requiresManagerRole: boolean;
  permissionStatus: "ALLOWED" | "DENIED";
  denialReason?: string;
  targetEntity: { type: string; id: string; name: string };
  payload: Record<string, unknown>;
}

export interface UiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  citations?: PersistedChatCitation[];
  proposedExecutions?: PersistedAiProposal[];
  providerUsed?: string;
}

export const INITIAL_AI_CHAT_MESSAGES: UiChatMessage[] = [
  {
    id: "MSG-WELCOME",
    role: "assistant",
    content:
      "Ask me anything about MERIDIAN's sponsorship pipeline, collected cash, Sponsor Dataset.xlsx records, teammate tasks, alumni outreach, or permissions.",
    timestamp: "Live",
  },
];

/** One saved Meridian AI conversation thread (persisted locally + server-side). */
export interface SavedConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: UiChatMessage[];
  handledProposals: Record<string, "EXECUTED" | "DISMISSED">;
}

export function newConversationId(): string {
  return `CONV-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Derive a readable thread title from the first user turn. */
export function deriveConversationTitle(messages: UiChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user" && m.content.trim());
  if (!firstUser) return "New conversation";
  const clean = firstUser.content.trim().replace(/\s+/g, " ");
  return clean.length > 54 ? `${clean.slice(0, 54)}…` : clean;
}

/** True when a thread holds something worth keeping (more than the welcome turn). */
export function conversationHasContent(messages: UiChatMessage[]): boolean {
  return messages.some((m) => m.role === "user" && m.content.trim().length > 0);
}

export interface MeridianCloudSnapshot {
  version: number;
  updatedAt: string;
  workspaceState: {
    festivalSettings?: unknown;
    permissions?: unknown[];
    brands?: unknown[];
    alumni?: unknown[];
    stateAllocations?: unknown[];
    cityDrives?: unknown[];
    opportunities?: unknown[];
    campaigns?: unknown[];
    tasks?: unknown[];
    payments?: unknown[];
    invoices?: unknown[];
    auditLogs?: unknown[];
    aiActions?: unknown[];
  };
  aiChat: {
    messages: UiChatMessage[];
    handledProposals: Record<string, "EXECUTED" | "DISMISSED">;
    conversations?: SavedConversation[];
    activeConversationId?: string | null;
  };
  financeTeamStorage?: unknown;
  dealRoomStorage?: unknown;
}

export type CloudBackendMode =
  | "supabase"
  | "firestore"
  | "vercel-kv"
  | "server-file"
  | "browser";

export interface CloudSyncResponse {
  ok: boolean;
  backendMode: CloudBackendMode;
  cloudConfigured: boolean;
  cloudProviderName: string;
  updatedAt: string | null;
  snapshot?: MeridianCloudSnapshot | null;
  warning?: string;
}
