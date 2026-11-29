"use client";
import React, { useEffect, useState } from "react";
import { TopCommandBar } from "./TopCommandBar";
import { StatusStrip } from "./StatusStrip";
import { RightContextDrawer } from "./RightContextDrawer";
import { CommandPalette } from "./CommandPalette";
import { FloatingMeridianAi } from "./FloatingMeridianAi";
import { Modal } from "../ui/Modal";
import { CompanyComboInput } from "../ui/CompanyComboInput";
import { useStore } from "@/store/useStore";
import { EVENT_CONFIG } from "@/lib/data";
import { CloudSyncResponse, MeridianCloudSnapshot } from "@/lib/cloudPersistence";
import { FunnelStage, Task } from "@/lib/types";

// Workspaces
import { CommandCenter } from "../workspaces/CommandCenter";
import { AlumniNetwork } from "../workspaces/AlumniNetwork";
import { SponsorIntelligence } from "../workspaces/SponsorIntelligence";
import { DealRoom } from "../workspaces/DealRoom";
import { FinanceAndTeamOperations } from "../workspaces/FinanceAndTeamOperations";
import { RisaAiIntelligence } from "../workspaces/RisaAiIntelligence";

export function AppShell({ children }: { children?: React.ReactNode }) {
  const {
    currentWorkspace,
    setCurrentWorkspace,
    quickCreateType,
    setQuickCreateType,
    brands,
    strategies,
    opportunities,
    createBrand,
    createTask,
    createOpportunity,
  } = useStore();

  const [hasHydrated, setHasHydrated] = useState(false);

  // Cloud / Server Persistence: Pull snapshot on boot & auto-sync all app data + Meridian AI chats
  useEffect(() => {
    let cancelled = false;
    let syncTimeout: number | undefined;
    let bootCompleted = false;

    const buildSnapshot = (): MeridianCloudSnapshot => {
      const s = useStore.getState();
      let financeTeamStorage: unknown = undefined;
      let dealRoomStorage: unknown = undefined;
      try {
        const ft = localStorage.getItem("meridian-finance-team-v2");
        if (ft) financeTeamStorage = JSON.parse(ft);
        const dr = localStorage.getItem("meridian-deal-room-v1");
        if (dr) dealRoomStorage = JSON.parse(dr);
      } catch {
        // ignore storage errors
      }
      return {
        version: 1,
        updatedAt: new Date().toISOString(),
        workspaceState: {
          festivalSettings: s.festivalSettings,
          permissions: s.permissions,
          brands: s.brands,
          alumni: s.alumni,
          stateAllocations: s.stateAllocations,
          cityDrives: s.cityDrives,
          opportunities: s.opportunities,
          campaigns: s.campaigns,
          tasks: s.tasks,
          payments: s.payments,
          invoices: s.invoices,
          auditLogs: s.auditLogs,
          aiActions: s.aiActions,
        },
        aiChat: {
          messages: s.aiChatMessages,
          handledProposals: s.aiHandledProposals,
          conversations: s.aiConversations,
          activeConversationId: s.activeConversationId,
        },
        financeTeamStorage,
        dealRoomStorage,
      };
    };

    const pushSnapshot = async () => {
      if (cancelled || !bootCompleted) return;
      const store = useStore.getState();
      store.setCloudSyncMeta({ status: "syncing", label: "Saving snapshot..." });
      try {
        const snap = buildSnapshot();
        const res = await fetch("/api/cloud/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ snapshot: snap }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as CloudSyncResponse;
        useStore.getState().setCloudSyncMeta({
          status: data.cloudConfigured
            ? "cloud"
            : data.backendMode === "browser"
              ? "local"
              : "server",
          label: data.cloudProviderName,
          updatedAt: data.updatedAt,
        });
      } catch {
        useStore.getState().setCloudSyncMeta({
          status: "local",
          label: "Browser LocalStorage",
        });
      }
    };

    const schedulePush = (immediate = false) => {
      if (syncTimeout) window.clearTimeout(syncTimeout);
      syncTimeout = window.setTimeout(() => {
        void pushSnapshot();
      }, immediate ? 80 : 750);
    };

    const bootPull = async () => {
      try {
        const res = await fetch("/api/cloud/sync", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as CloudSyncResponse;
          const localState = useStore.getState();
          const remote = data.snapshot;
          if (remote) {
            const localChatLen = localState.aiChatMessages.length;
            const remoteChatLen = remote.aiChat?.messages?.length || 0;
            const remoteIsNewer =
              !localState.lastCloudUpdatedAt ||
              remote.updatedAt > localState.lastCloudUpdatedAt ||
              (localChatLen <= 1 && remoteChatLen > 1);

            if (remoteIsNewer) {
              localState.hydrateFromCloudSnapshot(remote);
              try {
                if (remote.financeTeamStorage) {
                  localStorage.setItem(
                    "meridian-finance-team-v2",
                    JSON.stringify(remote.financeTeamStorage)
                  );
                }
                if (remote.dealRoomStorage) {
                  localStorage.setItem(
                    "meridian-deal-room-v1",
                    JSON.stringify(remote.dealRoomStorage)
                  );
                }
              } catch {
                // ignore storage errors
              }
            }
          } else {
            // Seed server snapshot initially so first load is also captured
            bootCompleted = true;
            await pushSnapshot();
          }

          useStore.getState().setCloudSyncMeta({
            status: data.cloudConfigured
              ? "cloud"
              : data.backendMode === "browser"
                ? "local"
                : "server",
            label: data.cloudProviderName,
            updatedAt: data.updatedAt,
          });
        }
      } catch {
        useStore.getState().setCloudSyncMeta({
          status: "local",
          label: "Browser LocalStorage",
        });
      } finally {
        bootCompleted = true;
      }
    };

    void bootPull();

    let prevSig = "";
    const unsub = useStore.subscribe((s) => {
      if (!bootCompleted) return;
      const sig = `${s.aiChatMessages.length}:${s.aiConversations.length}:${s.activeConversationId || "-"}:${Object.keys(s.aiHandledProposals).length}:${s.tasks.length}:${s.opportunities.length}:${s.payments.length}:${s.invoices.length}:${s.auditLogs.length}:${s.permissions.length}:${s.festivalSettings.festivalName}:${s.festivalSettings.targetIso}`;
      if (sig !== prevSig) {
        prevSig = sig;
        schedulePush(false);
      }
    });

    const onForcePush = () => schedulePush(true);
    window.addEventListener("meridian-cloud-push", onForcePush);

    return () => {
      cancelled = true;
      if (syncTimeout) window.clearTimeout(syncTimeout);
      unsub();
      window.removeEventListener("meridian-cloud-push", onForcePush);
    };
  }, []);

  useEffect(() => {
    const validWorkspaces = new Set([
      "COMMAND_CENTER",
      "ALUMNI_NETWORK",
      "SPONSOR_INTELLIGENCE",
      "DEAL_ROOM",
      "FINANCE_TEAM_OPS",
      "RISA_AI_INTELLIGENCE",
    ]);
    const mergedToFinanceTeam = new Set([
      "TASK_OPERATIONS",
      "FINANCIAL_TERMINAL",
      "GROWTH_ANALYTICS",
    ]);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      const qWs = url.searchParams.get("ws") || "";
      const hash = url.hash.replace("#", "");
      const target = qWs || hash;
      const params: Record<string, string> = {};
      ["stage", "fin", "team", "perm"].forEach((k) => {
        const val = url.searchParams.get(k);
        if (val) params[k] = val;
      });

      if (target === "SPONSOR_CRM") {
        setCurrentWorkspace("DEAL_ROOM", params);
      } else if (target === "CAMPAIGN_OPERATIONS") {
        setCurrentWorkspace("COMMAND_CENTER", params);
      } else if (mergedToFinanceTeam.has(target)) {
        setCurrentWorkspace("FINANCE_TEAM_OPS", params);
      } else if (target && validWorkspaces.has(target)) {
        setCurrentWorkspace(target, params);
      } else if (currentWorkspace === "SPONSOR_CRM") {
        setCurrentWorkspace("DEAL_ROOM", params);
      } else if (currentWorkspace === "CAMPAIGN_OPERATIONS") {
        setCurrentWorkspace("COMMAND_CENTER", params);
      } else if (mergedToFinanceTeam.has(currentWorkspace)) {
        setCurrentWorkspace("FINANCE_TEAM_OPS", params);
      } else if (currentWorkspace && validWorkspaces.has(currentWorkspace)) {
        setCurrentWorkspace(currentWorkspace, params);
      }
    }
    setHasHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global Quick-Create Task State
  const [taskTitle, setTaskTitle] = useState("");
  const [taskOwner, setTaskOwner] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [taskDue, setTaskDue] = useState("2025-03-04");
  const [taskPriority, setTaskPriority] = useState<Task["priority"]>("HIGH");
  const [taskOppId, setTaskOppId] = useState("");

  // Global Quick-Create Opportunity State
  const [oppBrandId, setOppBrandId] = useState(brands[0]?.id || "BRD-001");
  const [oppCompanyName, setOppCompanyName] = useState(brands[0]?.name || "Zepto Quick Commerce");
  const [oppTitle, setOppTitle] = useState("");
  const [oppCash, setOppCash] = useState(1.5);
  const [oppStrategy, setOppStrategy] = useState("STR-001");
  const [oppOwner, setOppOwner] = useState("Ananya Sharma");
  const [oppStage, setOppStage] = useState<FunnelStage>("Qualified");

  const renderWorkspace = () => {
    switch (currentWorkspace) {
      case "COMMAND_CENTER":
        return <CommandCenter />;
      case "ALUMNI_NETWORK":
        return <AlumniNetwork />;
      case "SPONSOR_INTELLIGENCE":
        return <SponsorIntelligence />;
      case "DEAL_ROOM":
        return <DealRoom />;
      case "FINANCE_TEAM_OPS":
      case "TASK_OPERATIONS":
      case "FINANCIAL_TERMINAL":
      case "GROWTH_ANALYTICS":
        return <FinanceAndTeamOperations />;
      case "RISA_AI_INTELLIGENCE":
        return <RisaAiIntelligence />;
      default:
        return <CommandCenter />;
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full overflow-hidden bg-bg-main text-text-primary">
      <TopCommandBar />

      <div className="flex-1 flex w-full overflow-hidden">
        <main className="flex-1 w-full flex flex-col overflow-hidden bg-[#F8F7F4] transition-opacity duration-200">
          {hasHydrated ? (
            <div key={currentWorkspace} className="flex-1 flex flex-col min-h-0 animate-fadein">
              {renderWorkspace()}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-white text-xs text-slate-400">
              Loading workspace…
            </div>
          )}
        </main>
        <RightContextDrawer />
      </div>

      <CommandPalette />
      <FloatingMeridianAi />
      <StatusStrip />

      {/* Global Quick-Create Task Modal */}
      <Modal
        isOpen={quickCreateType === "TASK"}
        onClose={() => setQuickCreateType(null)}
        title="Quick-Create Task"
        subtitle="Delegate an operational action item directly to a team member."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!taskTitle.trim()) return;
            const opp = opportunities.find((o) => o.id === taskOppId);
            createTask({
              title: taskTitle.trim(),
              description: "Created from Quick-Create bar.",
              assignedTo: taskOwner,
              dueDate: taskDue,
              priority: taskPriority,
              status: "NOT_STARTED",
              primaryStrategyId: opp ? opp.primaryStrategyId : "STR-001",
              relatedOpportunityId: opp?.id,
              relatedOpportunityName: opp?.dealName,
              relatedBrandId: opp?.brandId,
              relatedBrandName: opp?.brandName,
              provenance: "SIMULATED",
            });
            setTaskTitle("");
            setQuickCreateType(null);
          }}
          className="space-y-3 text-sm"
        >
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Task Title</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g., Call Kolkata alumnus for ITC referral"
              className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Assign To</label>
              <select
                value={taskOwner}
                onChange={(e) => setTaskOwner(e.target.value)}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary"
              >
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name} ({m.pod})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Due Date</label>
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as Task["priority"])}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Linked Opportunity</label>
              <select
                value={taskOppId}
                onChange={(e) => setTaskOppId(e.target.value)}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary"
              >
                <option value="">None</option>
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} · {o.brandName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-border">
            <button
              type="button"
              onClick={() => setQuickCreateType(null)}
              className="px-3.5 py-2 bg-bg-main hover:bg-bg-secondary text-text-secondary rounded border border-border text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded text-xs font-semibold"
            >
              Create Task
            </button>
          </div>
        </form>
      </Modal>

      {/* Global Quick-Create Opportunity Modal */}
      <Modal
        isOpen={quickCreateType === "OPPORTUNITY"}
        onClose={() => setQuickCreateType(null)}
        title="Quick-Create Opportunity"
        subtitle="Create a sponsorship opportunity linked to a company and acquisition strategy."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!oppTitle.trim() || !oppCompanyName.trim()) return;
            const existing =
              brands.find((x) => x.id === oppBrandId) ||
              brands.find(
                (x) => x.name.trim().toLowerCase() === oppCompanyName.trim().toLowerCase()
              );
            const targetBrand =
              existing ||
              createBrand({
                name: oppCompanyName.trim(),
                domain: `${oppCompanyName.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
                industry: "Corporate Partner",
                category: "Event Sponsor",
                location: "Bengaluru",
                fitScore: 78,
                fitRationale: "Added directly via Quick Create.",
                primaryStrategyId: oppStrategy,
                relationshipOwner: oppOwner,
                status: "PROSPECT",
                provenance: "VERIFIED",
              });
            createOpportunity({
              brandId: targetBrand.id,
              brandName: targetBrand.name,
              dealName: oppTitle.trim(),
              sponsorshipCategory: "Associate Sponsor",
              primaryStrategyId: oppStrategy,
              owner: oppOwner,
              stage: oppStage,
              status: oppStage === "Signed / Confirmed" ? "WON" : "OPEN",
              grossValue: oppCash,
              cashValue: oppCash,
              inKindValue: 0,
              probability: oppStage === "Negotiation" ? 75 : oppStage === "Proposal" ? 50 : 25,
              expectedCloseDate: "2025-03-10",
              riskStatus: "HEALTHY",
              lastActivityDate: new Date().toISOString().split("T")[0],
              nextAction: "Send tailored sponsorship package",
              provenance: "SIMULATED",
              notes: "Created via Quick-Create bar.",
            });
            setOppTitle("");
            setQuickCreateType(null);
          }}
          className="space-y-3 text-sm"
        >
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Company / Brand</label>
            <CompanyComboInput
              value={oppCompanyName}
              onChange={(name, bid) => {
                setOppCompanyName(name);
                setOppBrandId(bid || "");
              }}
              placeholder="Search directory or type company manually…"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Deal Name</label>
            <input
              type="text"
              required
              value={oppTitle}
              onChange={(e) => setOppTitle(e.target.value)}
              placeholder="e.g., Hackathon Track Co-Sponsor"
              className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Acquisition Strategy</label>
              <select
                value={oppStrategy}
                onChange={(e) => setOppStrategy(e.target.value)}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Cash Value (₹ Lakhs)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={oppCash}
                onChange={(e) => setOppCash(Number(e.target.value))}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Owner</label>
              <select
                value={oppOwner}
                onChange={(e) => setOppOwner(e.target.value)}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary"
              >
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Initial Stage</label>
              <select
                value={oppStage}
                onChange={(e) => setOppStage(e.target.value as FunnelStage)}
                className="w-full bg-bg-main border border-border rounded px-3 py-2 text-sm text-text-primary"
              >
                <option value="Qualified">Qualified</option>
                <option value="Conversation">Conversation</option>
                <option value="Proposal">Proposal</option>
                <option value="Negotiation">Negotiation</option>
              </select>
            </div>
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-border">
            <button
              type="button"
              onClick={() => setQuickCreateType(null)}
              className="px-3.5 py-2 bg-bg-main hover:bg-bg-secondary text-text-secondary rounded border border-border text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-accent hover:bg-accent-hover text-white rounded text-xs font-semibold"
            >
              Create Opportunity
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
