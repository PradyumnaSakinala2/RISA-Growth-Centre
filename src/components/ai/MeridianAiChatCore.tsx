"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  Check,
  Copy,
  History,
  Lock,
  Pencil,
  MessageSquare,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { MeridianMark } from "@/components/ui/MeridianLogo";
import { UiChatMessage } from "@/lib/cloudPersistence";
import { CitationItem, ProposedAiExecution } from "@/lib/ai/tools";
import { TeamMeeting } from "@/lib/financeAndTeamModel";
import { FunnelStage, Task } from "@/lib/types";

export type { UiChatMessage };

const CONTEXT_SUGGESTIONS: Record<string, string[]> = {
  COMMAND_CENTER: [
    "Why are we behind our sponsorship cash target?",
    "Which three things should I focus on tomorrow to maximise cash collection?",
    "Which festival permissions remain pending?",
  ],
  ALUMNI_NETWORK: [
    "How many alumni have we approached in Hyderabad?",
    "Which alumni still need follow-up?",
    "Who has generated referrals or converted?",
  ],
  SPONSOR_INTELLIGENCE: [
    "Which companies are suitable for our Carnival Night?",
    "Which brands sponsor multiple college festivals?",
    "What did Sponsor Dataset.xlsx record about cold outbound vs relationships?",
  ],
  DEAL_ROOM: [
    "Which deals are stalled or need management review?",
    "Which sponsors are most likely to miss the T-14 cash date?",
    "Show all deals in Negotiation",
  ],
  FINANCE_TEAM_OPS: [
    "How much sponsorship cash has been bank-reconciled?",
    "Show me Pradyumna's tasks and performance",
    "Assign a sponsor follow-up task to Ananya by tomorrow",
  ],
  RISA_AI_INTELLIGENCE: [
    "What is our current sponsorship target and cash attainment?",
    "Compare the five acquisition strategies (sourcing vs multipliers)",
    "How much cash did we collect last year?",
    "Show me Pradyumna's tasks and performance",
  ],
};

/** Inline markdown: **bold**, *italic*, `code`. */
const BR_TAG = /<br\s*\/?>/gi;

function renderInline(raw: string, keyPrefix: string): React.ReactNode {
  // Models sometimes emit raw HTML line breaks inside table cells. Render them
  // as real breaks instead of printing "<br>" at the reader.
  if (BR_TAG.test(raw)) {
    BR_TAG.lastIndex = 0;
    const segments = raw.split(BR_TAG);
    return segments.map((seg, si) => (
      <React.Fragment key={`${keyPrefix}-br-${si}`}>
        {si > 0 && <br />}
        {renderInline(seg, `${keyPrefix}-br-${si}`)}
      </React.Fragment>
    ));
  }

  const text = raw
    // Drop markdown backslash escapes so "\*text\*" never shows a literal slash.
    .replace(/\\(?=[*_`])/g, "")
    // Strip any other stray inline HTML the model may emit.
    .replace(/<\/?(b|i|em|strong|span|p|div|u|small)\s*\/?>/gi, "");

  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g).filter(Boolean);
  return parts.map((part, j) => {
    const key = `${keyPrefix}-${j}`;
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={key}
          className="px-1 py-0.5 rounded bg-slate-100 text-[11px] font-mono text-slate-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

const TABLE_DIVIDER = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

/**
 * Lightweight markdown renderer for assistant turns. The LLM answers in
 * markdown (headings, tables, bullets), so raw text would show "|---|---|".
 * Deliberately minimal — no HTML is ever interpreted, only these block types.
 */
function renderFormattedText(text: string) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Table: a pipe row followed by a |---|---| divider
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      TABLE_DIVIDER.test(lines[i + 1])
    ) {
      const header = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes("|")) {
        if (!TABLE_DIVIDER.test(lines[i])) rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-2 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-slate-50">
                {header.map((h, hi) => (
                  <th
                    key={hi}
                    className="border border-slate-200 px-2 py-1.5 text-left font-semibold text-slate-700 align-top"
                  >
                    {renderInline(h, `th-${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className={ri % 2 ? "bg-slate-50/40" : ""}>
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className="border border-slate-200 px-2 py-1.5 text-slate-700 align-top"
                    >
                      {renderInline(cell, `td-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Heading: #, ##, ###
    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      blocks.push(
        <p
          key={`h-${i}`}
          className={`mt-3 first:mt-0 font-semibold text-slate-900 ${
            level <= 2 ? "text-[13px]" : "text-xs"
          }`}
        >
          {renderInline(heading[2], `h-${i}`)}
        </p>
      );
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|_{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2.5 border-slate-200" />);
      i += 1;
      continue;
    }

    // List: -, *, • or "1."
    const listMatch = trimmed.match(/^([-*•]|\d+\.)\s+(.*)$/);
    if (listMatch) {
      const items: Array<{ marker: string; body: string }> = [];
      while (i < lines.length) {
        const m = lines[i].trim().match(/^([-*•]|\d+\.)\s+(.*)$/);
        if (!m) break;
        items.push({ marker: m[1], body: m[2] });
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 space-y-1">
          {items.map((item, li) => (
            <li key={li} className="flex gap-1.5">
              <span className="shrink-0 text-[#EA580C]">
                {/^\d/.test(item.marker) ? item.marker : "•"}
              </span>
              <span>{renderInline(item.body, `li-${li}`)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Paragraph
    blocks.push(
      <p key={`p-${i}`} className="mt-1.5 first:mt-0">
        {renderInline(trimmed, `p-${i}`)}
      </p>
    );
    i += 1;
  }

  return blocks;
}

interface MeridianAiChatCoreProps {
  compact?: boolean;
  onClose?: () => void;
  extraHeaderActions?: React.ReactNode;
}

export function MeridianAiChatCore({
  compact = false,
  onClose,
  extraHeaderActions,
}: MeridianAiChatCoreProps) {
  const {
    currentWorkspace,
    festivalSettings,
    permissions,
    strategies,
    brands,
    opportunities,
    tasks,
    invoices,
    payments,
    alumni,
    createTask,
    reassignTask,
    updateTaskStatus,
    updateOpportunityStage,
    addAuditLog,
    setSelectedRecord,
    setCurrentWorkspace,
    aiChatMessages,
    aiHandledProposals,
    aiConversations,
    activeConversationId,
    setAiChatMessages,
    resetAiChat,
    openConversation,
    deleteConversation,
    markAiProposalStatus,
  } = useStore();

  const messages = aiChatMessages;
  const handledProposals = aiHandledProposals;
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [engineInfo, setEngineInfo] = useState<{
    activeProvider: string;
    model: string;
    engineLabel: string;
    llmConfigured: boolean;
  }>({
    activeProvider: "live-tool-engine",
    model: "meridian-live-tools",
    engineLabel: "Live Tool Engine",
    llmConfigured: false,
  });
  const [showHistory, setShowHistory] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const handleCopy = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
    } catch {
      // clipboard unavailable (insecure context) — fail quietly
    }
  };

  /** Re-ask an edited question, dropping that turn and everything after it. */
  const handleEditResend = (messageId: string) => {
    const text = editDraft.trim();
    const index = messages.findIndex((m) => m.id === messageId);
    if (!text || index < 0 || loading) return;
    const truncated = messages.slice(0, index);
    setEditingId(null);
    setEditDraft("");
    setAiChatMessages(truncated);
    void handleSend(text, truncated);
  };

  useEffect(() => {
    fetch("/api/ai/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.activeProvider) setEngineInfo(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const readLiveMeetings = (): TeamMeeting[] => {
    try {
      const saved = localStorage.getItem("meridian-finance-team-v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.meetings)) return parsed.meetings;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  };

  /**
   * @param baseHistory turns to build on. Defaults to the live thread; an edited
   * question passes the history truncated to just before that turn, so the
   * re-ask replaces the original exchange instead of appending to it.
   */
  const handleSend = async (rawQuery: string, baseHistory?: UiChatMessage[]) => {
    const text = rawQuery.trim();
    if (!text || loading) return;

    const userTurn: UiChatMessage = {
      id: `USR-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextHistory = [...(baseHistory ?? messages), userTurn];
    setAiChatMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceContext: currentWorkspace,
          userRole: "MANAGER",
          messages: nextHistory
            .filter((m) => m.id !== "MSG-WELCOME")
            .map((m) => ({ role: m.role, content: m.content })),
          liveState: {
            festivalSettings,
            permissions,
            strategies,
            brands,
            opportunities,
            tasks,
            invoices,
            payments,
            alumni,
            meetings: readLiveMeetings(),
          },
        }),
      });

      const data = await res.json();
      // If the LLM call failed server-side the deterministic engine answers and
      // reports why — surface that instead of pretending the model replied.
      const degradedNote = data.degradedReason
        ? `\n\n_(Reasoning engine unavailable — answered with MERIDIAN's deterministic live-tool engine. Reason: ${data.degradedReason})_`
        : "";
      const assistantTurn: UiChatMessage = {
        id: `AI-${Date.now()}`,
        role: "assistant",
        content:
          (data.reply ? `${data.reply}${degradedNote}` : "") ||
          [data.error, data.detail].filter(Boolean).join(" — ") ||
          "Unable to retrieve an analytical response right now.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        citations: data.citations || [],
        proposedExecutions: data.proposedExecutions || [],
        providerUsed: data.providerUsed,
      };
      setAiChatMessages((prev) => [...prev, assistantTurn]);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("meridian-cloud-push"));
      }
    } catch {
      setAiChatMessages((prev) => [
        ...prev,
        {
          id: `ERR-${Date.now()}`,
          role: "assistant",
          content: "Network error reaching Meridian AI service. Please try again.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("meridian-cloud-push"));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmExecution = (prop: ProposedAiExecution) => {
    if (prop.permissionStatus === "DENIED") return;

    const p = prop.payload;
    if (prop.actionType === "CREATE_TASK") {
      createTask({
        title: String(p.title),
        description: String(p.description || "Created via Meridian AI"),
        assignedTo: String(p.assignedTo),
        dueDate: String(p.dueDate || "2025-03-07"),
        priority: (p.priority as Task["priority"]) || "HIGH",
        status: "NOT_STARTED",
        primaryStrategyId: String(p.primaryStrategyId || "STR-001"),
        relatedBrandId: p.relatedBrandId ? String(p.relatedBrandId) : undefined,
        relatedBrandName: p.relatedBrandName ? String(p.relatedBrandName) : undefined,
        provenance: "SYNTHETIC",
      });
    } else if (prop.actionType === "REASSIGN_TASK") {
      reassignTask(String(p.taskId), String(p.newOwner), "Meridian AI (Confirmed)");
    } else if (prop.actionType === "UPDATE_TASK_STATUS") {
      updateTaskStatus(
        String(p.taskId),
        p.status as Task["status"],
        "Meridian AI (Confirmed)"
      );
    } else if (prop.actionType === "UPDATE_OPPORTUNITY_STAGE") {
      updateOpportunityStage(
        String(p.opportunityId),
        p.newStage as FunnelStage,
        String(p.reason || "Confirmed via Meridian AI"),
        "Pradyumna Sakinala"
      );
    } else if (prop.actionType === "SCHEDULE_MEETING") {
      try {
        const saved = localStorage.getItem("meridian-finance-team-v2");
        const parsed = saved ? JSON.parse(saved) : {};
        const existingMeetings: TeamMeeting[] = Array.isArray(parsed.meetings)
          ? parsed.meetings
          : [];
        const existingLocks: string[] = Array.isArray(parsed.lockedDates)
          ? parsed.lockedDates
          : [];
        const startStr = String(p.startTime || "15:00");
        const [h] = startStr.split(":").map(Number);
        const endStr = `${String(Math.min(23, (h || 15) + 1)).padStart(2, "0")}:00`;
        const dateStr = String(p.date || "2025-03-07");

        const newMtg: TeamMeeting = {
          id: `MTG-${Date.now().toString().slice(-4)}`,
          title: String(p.title),
          date: dateStr,
          startTime: startStr,
          endTime: endStr,
          memberNames: [String(p.owner)],
          externalContact: "Sponsor Contact",
          company: String(p.company),
          strategyId: "STR-001",
          meetingType: "Sponsor Meeting",
          locationOrLink: "Google Meet · IST",
          status: "Scheduled",
        };
        localStorage.setItem(
          "meridian-finance-team-v2",
          JSON.stringify({
            ...parsed,
            meetings: [newMtg, ...existingMeetings],
            lockedDates: existingLocks.includes(dateStr)
              ? existingLocks
              : [...existingLocks, dateStr],
          })
        );
      } catch {
        // ignore storage errors
      }
      addAuditLog({
        actor: "Pradyumna Sakinala",
        action: "AI_CONFIRMED_MEETING",
        entityType: "MEETING",
        entityId: String(p.company),
        details: `Scheduled meeting "${String(p.title)}" on ${String(p.date)}`,
        status: "COMPLETED",
      });
    }

    markAiProposalStatus(prop.id, "EXECUTED");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("meridian-cloud-push"));
    }
  };

  const handleCitationClick = (cit: CitationItem) => {
    if (
      cit.recordId &&
      (cit.recordType === "OPPORTUNITY" ||
        cit.recordType === "BRAND" ||
        cit.recordType === "TASK" ||
        cit.recordType === "ALUMNI")
    ) {
      setSelectedRecord({ type: cit.recordType, id: cit.recordId });
    } else if (cit.recordType === "PERMISSION") {
      setCurrentWorkspace("COMMAND_CENTER", { perm: "1" });
    }
  };

  const suggestions =
    CONTEXT_SUGGESTIONS[currentWorkspace] || CONTEXT_SUGGESTIONS.RISA_AI_INTELLIGENCE;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Clean Header (No Subheading Clutter) */}
      <div
        className={`flex items-center justify-between border-b border-slate-200 bg-white shrink-0 ${
          compact ? "px-4 py-3" : "px-6 py-3.5"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0">
            <MeridianMark size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight leading-tight">
              Meridian AI
            </h2>
            <p
              className={`text-[10px] font-medium leading-tight truncate ${
                engineInfo.llmConfigured ? "text-[#15803D]" : "text-slate-500"
              }`}
              title={
                engineInfo.llmConfigured
                  ? `Reasoning engine: ${engineInfo.model}`
                  : "No LLM key configured on the server — deterministic live-tool engine is answering."
              }
            >
              {engineInfo.engineLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Saved conversation threads */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                showHistory
                  ? "bg-orange-50 border-orange-200 text-[#EA580C]"
                  : "border-slate-200 text-slate-600 hover:border-orange-300 hover:text-[#EA580C]"
              }`}
              title="Saved conversations"
            >
              <History size={12} />
              <span className="hidden sm:inline">
                Chats{aiConversations.length > 0 ? ` (${aiConversations.length})` : ""}
              </span>
            </button>

            {showHistory && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowHistory(false)}
                  aria-hidden
                />
                <div className="absolute right-0 top-9 z-40 w-[290px] max-h-[340px] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl py-1.5">
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Saved conversations
                  </p>
                  {aiConversations.length === 0 && (
                    <p className="px-3 py-3 text-xs text-slate-500">
                      No saved chats yet. Ask a question and this thread is stored automatically.
                    </p>
                  )}
                  {aiConversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`group flex items-start gap-2 px-3 py-2 hover:bg-orange-50/60 cursor-pointer ${
                        conv.id === activeConversationId ? "bg-orange-50/80" : ""
                      }`}
                      onClick={() => {
                        openConversation(conv.id);
                        setShowHistory(false);
                      }}
                    >
                      <MessageSquare size={13} className="mt-0.5 shrink-0 text-[#EA580C]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-slate-800 truncate">{conv.title}</p>
                        <p className="text-[10px] text-slate-400">
                          {conv.messages.filter((m) => m.id !== "MSG-WELCOME").length} messages ·{" "}
                          {new Date(conv.updatedAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteConversation(conv.id);
                          if (typeof window !== "undefined") {
                            window.dispatchEvent(new Event("meridian-cloud-push"));
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-[#EA580C] shrink-0"
                        title="Delete conversation"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              resetAiChat();
              setShowHistory(false);
              if (typeof window !== "undefined") {
                window.dispatchEvent(new Event("meridian-cloud-push"));
              }
            }}
            className="h-8 px-2.5 rounded-lg border border-slate-200 hover:border-orange-300 hover:text-[#EA580C] text-xs font-medium text-slate-600 inline-flex items-center gap-1 transition-colors"
            title="Start a new conversation (the current one stays saved)"
          >
            <RotateCcw size={12} />
            <span>New Chat</span>
          </button>
          {extraHeaderActions}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900"
              title="Close Meridian AI"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages Feed */}
      <div
        className={`flex-1 overflow-y-auto bg-[#FAFAFA] ${
          compact ? "p-4 space-y-4" : "px-4 sm:px-8 py-6 space-y-5"
        }`}
      >
        <div className={compact ? "space-y-4" : "max-w-4xl mx-auto space-y-5"}>
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div className="group/meta flex items-center gap-2 mb-1 text-[10.5px] text-slate-400">
                <span>{m.role === "user" ? "You" : "Meridian AI"}</span>
                <span>·</span>
                <span>{m.timestamp}</span>

                {/* Copy any answer; edit and re-ask any question. */}
                {m.role === "assistant" && m.id !== "MSG-WELCOME" && (
                  <button
                    type="button"
                    onClick={() => handleCopy(m.id, m.content)}
                    className="opacity-0 group-hover/meta:opacity-100 focus:opacity-100 transition-opacity inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-100 hover:text-slate-600"
                    title="Copy answer"
                  >
                    {copiedId === m.id ? (
                      <>
                        <Check size={11} className="text-[#15803D]" />
                        <span className="text-[#15803D]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={11} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                )}

                {m.role === "user" && editingId !== m.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(m.id);
                      setEditDraft(m.content);
                    }}
                    disabled={loading}
                    className="opacity-0 group-hover/meta:opacity-100 focus:opacity-100 transition-opacity inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-100 hover:text-slate-600 disabled:opacity-0"
                    title="Edit this question and ask again"
                  >
                    <Pencil size={11} />
                    <span>Edit</span>
                  </button>
                )}
              </div>

              <div
                className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-[0_1px_3px_rgba(15,23,42,0.03)] ${
                  m.role === "user"
                    ? "max-w-[85%] bg-[#F97316] text-white"
                    : "max-w-[92%] bg-white border border-slate-200 text-slate-700"
                }`}
              >
                {m.role === "user" ? (
                  editingId === m.id ? (
                    <div className="flex flex-col gap-2 min-w-[260px]">
                      <textarea
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleEditResend(m.id);
                          }
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        rows={2}
                        autoFocus
                        className="w-full rounded-lg px-2.5 py-1.5 text-[13px] bg-white/95 text-slate-800 border border-white/60 focus:outline-none resize-y"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-white/20 hover:bg-white/30"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditResend(m.id)}
                          disabled={!editDraft.trim()}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white text-[#EA580C] disabled:opacity-50"
                        >
                          Save &amp; re-ask
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  )
                ) : (
                  <div>{renderFormattedText(m.content)}</div>
                )}

                {/* Source Citations */}
                {m.role === "assistant" && m.citations && m.citations.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                    {m.citations.slice(0, 5).map((cit) => (
                      <button
                        key={`${cit.id}-${cit.label}`}
                        type="button"
                        onClick={() => handleCitationClick(cit)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50/70 border border-orange-200/80 text-[10.5px] font-medium text-[#EA580C] hover:bg-orange-100/70 transition-colors text-left"
                      >
                        <FileSpreadsheet size={10} className="shrink-0" />
                        <span className="truncate max-w-[260px]">{cit.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Inline Human-Confirmed Action Cards (Zero Separate Approval Queue) */}
                {m.role === "assistant" &&
                  m.proposedExecutions &&
                  m.proposedExecutions.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                      {m.proposedExecutions.map((prop) => {
                        const status = handledProposals[prop.id];
                        return (
                          <div
                            key={prop.id}
                            className="rounded-xl border border-orange-200 bg-orange-50/60 p-3 text-xs space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-bold text-slate-900">{prop.title}</div>
                                <div className="text-[11px] text-slate-600 mt-0.5">
                                  {prop.summary}
                                </div>
                              </div>
                              {prop.permissionStatus === "DENIED" && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-orange-300 text-[#EA580C] text-[10px] font-semibold shrink-0">
                                  <Lock size={10} /> Restricted
                                </span>
                              )}
                            </div>

                            {prop.permissionStatus === "DENIED" ? (
                              <div className="text-[11px] text-[#EA580C] flex items-center gap-1.5">
                                <ShieldAlert size={12} />
                                <span>{prop.denialReason}</span>
                              </div>
                            ) : status === "EXECUTED" ? (
                              <div className="text-[11px] font-semibold text-[#15803D] inline-flex items-center gap-1">
                                <CheckCircle2 size={13} />
                                <span>Confirmed and written to database</span>
                              </div>
                            ) : status === "DISMISSED" ? (
                              <div className="text-[11px] text-slate-500">Cancelled</div>
                            ) : (
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleConfirmExecution(prop)}
                                  className="px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-[11px] transition-colors"
                                >
                                  Confirm &amp; Execute
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    markAiProposalStatus(prop.id, "DISMISSED");
                                    if (typeof window !== "undefined") {
                                      window.dispatchEvent(new Event("meridian-cloud-push"));
                                    }
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-medium"
                                >
                                  Cancel
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start">
              <div className="rounded-2xl px-4 py-3 bg-white border border-slate-200 text-xs text-slate-500 inline-flex items-center gap-2">
                <Sparkles size={13} className="text-[#F97316] animate-pulse" />
                <span>Querying live MERIDIAN records &amp; dataset…</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Suggestion Chips + Prompt Box */}
      <div className="border-t border-slate-200 bg-white shrink-0">
        <div className={compact ? "px-4 pt-2.5" : "max-w-4xl mx-auto px-4 sm:px-8 pt-3"}>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="px-3 py-1 rounded-full bg-orange-50/70 hover:bg-orange-100/80 border border-orange-200/80 text-[#EA580C] text-[11px] font-medium whitespace-nowrap transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className={
            compact
              ? "px-4 pb-3.5 pt-1 flex items-center gap-2"
              : "max-w-4xl mx-auto px-4 sm:px-8 pb-4 pt-1 flex items-center gap-2.5"
          }
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about deals, cash collections, teammates, alumni, permissions, or propose an action…"
            className="flex-1 h-10 px-4 rounded-xl border border-slate-200 bg-[#FAFAFA] text-xs sm:text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#F97316] focus:bg-white transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="h-10 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Send size={14} />
            {!compact && <span>Ask</span>}
          </button>
        </form>
      </div>
    </div>
  );
}
