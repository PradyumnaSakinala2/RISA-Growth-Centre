import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  conversationHasContent,
  deriveConversationTitle,
  INITIAL_AI_CHAT_MESSAGES,
  MeridianCloudSnapshot,
  newConversationId,
  SavedConversation,
  UiChatMessage,
} from "../lib/cloudPersistence";
import {
  AcquisitionStrategy,
  Brand,
  Contact,
  Opportunity,
  Campaign,
  Task,
  Contract,
  Invoice,
  Payment,
  InventoryItem,
  CollegeBenchmark,
  AuditLogEntry,
  FunnelStage,
  AiProposedAction,
  AlumniRecord,
  CityOutreachDrive,
  DecisionMaker,
  StateAllocation,
  CallingApproach,
  AlumniPaymentEntry,
  AlumniActivityItem,
} from "../lib/types";
import {
  INITIAL_STRATEGIES,
  INITIAL_BRANDS,
  INITIAL_CONTACTS,
  INITIAL_OPPORTUNITIES,
  INITIAL_CAMPAIGNS,
  INITIAL_TASKS,
  INITIAL_INVENTORY,
  INITIAL_CONTRACTS,
  INITIAL_INVOICES,
  INITIAL_PAYMENTS,
  COLLEGE_BENCHMARKS,
  INITIAL_AUDIT_LOGS,
  EVENT_CONFIG,
} from "../lib/data";
import {
  ENRICHED_INTELLIGENCE_BRANDS,
  EXPANDED_TEAM_TASKS,
  EXPANDED_AUDIT_LOGS,
} from "../lib/alumniAndIntelData";
import {
  INITIAL_DEMO_ALUMNI,
  INITIAL_CITY_DRIVES,
  INITIAL_STATE_ALLOCATIONS,
  INDIAN_CITY_CENTROIDS,
  OVERSEAS_CITY_CENTROIDS,
} from "../lib/alumniSeed";
import { computeValidResponse } from "../lib/alumniLogic";
import {
  DEFAULT_FESTIVAL_SETTINGS,
  FestivalEventSettings,
  INITIAL_PERMISSIONS,
  PermissionRecord,
} from "../lib/homeAndPermissionsModel";

export interface SelectedRecord {
  type:
    | "BRAND"
    | "OPPORTUNITY"
    | "CAMPAIGN"
    | "TASK"
    | "STRATEGY"
    | "INVOICE"
    | "ALUMNI"
    | "TEAM_MEMBER";
  id: string;
}

export type AlumniFilterPreset =
  | "ALL"
  | "REACHED"
  | "UNAPPROACHED"
  | "RESPONDED"
  | "CONVERTED"
  | "PAID"
  | "PENDING_PAYMENT"
  | "FOLLOWUP_DUE"
  | "UNASSIGNED";

const COMBINED_INITIAL_BRANDS: Brand[] = [...INITIAL_BRANDS, ...ENRICHED_INTELLIGENCE_BRANDS];
const COMBINED_INITIAL_TASKS: Task[] = [...INITIAL_TASKS, ...EXPANDED_TEAM_TASKS];
const COMBINED_INITIAL_LOGS: AuditLogEntry[] = [...EXPANDED_AUDIT_LOGS, ...INITIAL_AUDIT_LOGS];

const ALL_CITY_CENTROIDS = [...INDIAN_CITY_CENTROIDS, ...OVERSEAS_CITY_CENTROIDS];

function currentTimestamp() {
  return new Date().toISOString().replace("T", " ").substring(0, 19);
}

interface AppState {
  // Navigation & Shell
  currentWorkspace: string;
  setCurrentWorkspace: (ws: string, params?: Record<string, string>) => void;
  deepLinkParams: Record<string, string>;
  setDeepLinkParams: (params: Record<string, string>) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  selectedRecord: SelectedRecord | null;
  setSelectedRecord: (rec: SelectedRecord | null) => void;
  rightPanelExpanded: boolean;
  setRightPanelExpanded: (expanded: boolean) => void;

  // Festival Event Settings & Permissions Register
  festivalSettings: FestivalEventSettings;
  updateFestivalSettings: (patch: Partial<FestivalEventSettings>, actor?: string) => void;
  permissions: PermissionRecord[];
  addPermission: (perm: Omit<PermissionRecord, "id">, actor?: string) => PermissionRecord;
  updatePermission: (
    id: string,
    patch: Partial<PermissionRecord>,
    actor?: string,
    isAdminConfirmed?: boolean
  ) => void;

  // Cross-workspace deep linking & Alumni Network filters
  activeCityFilter: string;
  setActiveCityFilter: (city: string) => void;
  activeStateFilter: string;
  setActiveStateFilter: (stateName: string) => void;
  activeAlumniFilterPreset: AlumniFilterPreset;
  setActiveAlumniFilterPreset: (preset: AlumniFilterPreset) => void;
  activeAlumniId: string | null;
  setActiveAlumniId: (id: string | null) => void;
  activeIntelBrandId: string | null;
  setActiveIntelBrandId: (id: string | null) => void;
  activeCrmBrandId: string | null;
  setActiveCrmBrandId: (id: string | null) => void;

  // Global Filter State
  strategyFilter: string | "ALL";
  setStrategyFilter: (strat: string | "ALL") => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Quick-Create Modals controlled globally
  quickCreateType: "TASK" | "OPPORTUNITY" | "BRAND" | null;
  setQuickCreateType: (t: "TASK" | "OPPORTUNITY" | "BRAND" | null) => void;

  // Domain Entities
  strategies: AcquisitionStrategy[];
  brands: Brand[];
  contacts: Contact[];
  alumni: AlumniRecord[];
  stateAllocations: StateAllocation[];
  cityDrives: CityOutreachDrive[];
  opportunities: Opportunity[];
  campaigns: Campaign[];
  tasks: Task[];
  inventory: InventoryItem[];
  contracts: Contract[];
  invoices: Invoice[];
  payments: Payment[];
  benchmarks: CollegeBenchmark[];
  auditLogs: AuditLogEntry[];
  aiActions: AiProposedAction[];

  // Persistent Meridian AI Chats & Cloud Sync State
  aiChatMessages: UiChatMessage[];
  aiHandledProposals: Record<string, "EXECUTED" | "DISMISSED">;
  aiConversations: SavedConversation[];
  activeConversationId: string | null;
  cloudSyncStatus: "syncing" | "cloud" | "server" | "local";
  cloudBackendLabel: string;
  lastCloudUpdatedAt: string | null;
  setAiChatMessages: (
    updater: UiChatMessage[] | ((prev: UiChatMessage[]) => UiChatMessage[])
  ) => void;
  resetAiChat: () => void;
  openConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  renameConversation: (id: string, title: string) => void;
  markAiProposalStatus: (id: string, status: "EXECUTED" | "DISMISSED") => void;
  setCloudSyncMeta: (meta: {
    status: "syncing" | "cloud" | "server" | "local";
    label: string;
    updatedAt?: string | null;
  }) => void;
  hydrateFromCloudSnapshot: (snapshot: MeridianCloudSnapshot) => void;

  // Opportunity & Brand Mutations
  updateOpportunityStage: (
    id: string,
    newStage: FunnelStage,
    reason?: string,
    actor?: string
  ) => void;
  updateOpportunity: (id: string, updates: Partial<Opportunity>, actor?: string) => void;
  createOpportunity: (opp: Omit<Opportunity, "id" | "createdDate">) => Opportunity;
  createBrand: (brand: Omit<Brand, "id" | "totalSignedValue" | "totalCollectedValue">) => Brand;
  updateBrandIntelligence: (brandId: string, updates: Partial<Brand>, actor?: string) => void;
  toggleBrandWatchlist: (brandId: string, actor?: string) => void;
  addDecisionMaker: (brandId: string, dm: Omit<DecisionMaker, "id">, actor?: string) => void;

  // Alumni & Regional Team Allocation Mutations
  updateAlumniCallingApproach: (
    id: string,
    callingApproach: CallingApproach,
    actor?: string
  ) => void;
  updateAlumniRecord: (
    id: string,
    updates: Partial<AlumniRecord>,
    logAction?: string,
    actor?: string
  ) => void;
  saveAlumniQuickEdit: (
    id: string,
    payload: {
      callingApproach: CallingApproach;
      response: "Paid" | "Pending" | "Not Yet Done";
      agreedAmount: number;
      exactResponse: string | null;
      nextFollowUpDate?: string;
      assignedTo?: string;
    },
    actor?: string
  ) => void;
  recordAlumniPayment: (
    id: string,
    payment: Omit<AlumniPaymentEntry, "id">,
    updatedAgreedAmount?: number,
    actor?: string
  ) => void;
  addAlumniFollowUp: (
    id: string,
    followUp: {
      channel: string;
      summary: string;
      nextFollowUpDate?: string;
      actor?: string;
    }
  ) => void;
  createAlumniRecord: (
    record: Omit<
      AlumniRecord,
      "id" | "activityTimeline" | "paymentEntries" | "amountReceived" | "amountOutstanding" | "response"
    >
  ) => AlumniRecord;
  importAlumniRecords: (
    rows: Array<{
      name: string;
      email: string;
      phone: string;
      department: string;
      graduationYear: number;
      companyName: string;
      city: string;
      assignedTo?: string;
    }>,
    actor?: string
  ) => number;
  assignStateOwner: (
    stateName: string,
    primaryOwner: string,
    sharedOwners?: string[],
    syncMode?: "NONE" | "UNASSIGNED_ONLY" | "ALL",
    actor?: string
  ) => void;
  assignAlumniOwnerBatch: (
    alumniIds: string[],
    owner: string,
    scopeLabel?: string,
    actor?: string
  ) => void;
  createCityDrive: (drive: Omit<CityOutreachDrive, "id">) => void;

  // Task & Campaign Mutations
  createTask: (task: Omit<Task, "id">) => Task;
  updateTask: (id: string, updates: Partial<Task>, actor?: string) => void;
  updateTaskStatus: (id: string, status: Task["status"], actor?: string) => void;
  reassignTask: (id: string, newOwner: string, actor?: string) => void;
  createCampaign: (camp: Omit<Campaign, "id">) => void;
  createInvoice: (invoice: Omit<Invoice, "id">, actor?: string) => Invoice;
  recordPayment: (payment: Omit<Payment, "id">, actor?: string) => void;
  reconcilePayment: (paymentId: string, bankReference: string, actor?: string) => void;
  addAuditLog: (entry: Omit<AuditLogEntry, "id" | "timestamp">) => void;

  // AI Copilot Actions
  queueAiAction: (action: Omit<AiProposedAction, "id" | "status">) => void;
  executeAiAction: (actionId: string, actor?: string) => void;
  rejectAiAction: (actionId: string) => void;
  resetToCanonicalData: () => void;

  // Cross-workspace jump helpers
  navigateToAlumni: (alumniId: string) => void;
  navigateToBrandIntelligence: (brandId: string) => void;
  navigateToBrandCRM: (brandId: string) => void;

  // Aggregated Computations
  getMetrics: () => {
    reconciledCashCollected: number;
    signedCashValue: number;
    inKindSignedValue: number;
    outstandingReceivables: number;
    activePipelineValue: number;
    weightedPipelineValue: number;
    activeOpportunityCount: number;
    signedDealCount: number;
    leadToSignedConversion: number;
    targetCashAchievement: number;
  };
}

/**
 * Union of local and remote AI threads, keeping whichever copy of a thread was
 * updated last so a server pull never deletes a conversation held only locally.
 */
function mergeConversations(
  local: SavedConversation[],
  remote?: SavedConversation[]
): SavedConversation[] {
  if (!Array.isArray(remote) || remote.length === 0) return local;
  const byId = new Map<string, SavedConversation>();
  [...local, ...remote].forEach((conv) => {
    if (!conv?.id) return;
    const existing = byId.get(conv.id);
    if (!existing || (conv.updatedAt || "") > (existing.updatedAt || "")) {
      byId.set(conv.id, conv);
    }
  });
  return Array.from(byId.values())
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
    .slice(0, 40);
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentWorkspace: "COMMAND_CENTER",
      deepLinkParams: {},
      setDeepLinkParams: (params) => set({ deepLinkParams: params }),
      setCurrentWorkspace: (ws, params) => {
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.set("ws", ws);
          if (params) {
            Object.entries(params).forEach(([k, v]) => {
              if (v) url.searchParams.set(k, v);
              else url.searchParams.delete(k);
            });
          } else {
            ["stage", "fin", "team"].forEach((k) => url.searchParams.delete(k));
          }
          url.hash = `#${ws}`;
          window.history.replaceState(null, "", url.toString());
        }
        set({ currentWorkspace: ws, deepLinkParams: params || {}, activeCrmBrandId: null });
      },
      festivalSettings: DEFAULT_FESTIVAL_SETTINGS,
      updateFestivalSettings: (patch, actor = "Pradyumna Sakinala") => {
        const next = { ...get().festivalSettings, ...patch };
        set({
          festivalSettings: next,
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: currentTimestamp(),
              actor,
              action: "UPDATE_FESTIVAL_SETTINGS",
              entityType: "EVENT",
              entityId: "FESTIVAL",
              details: `Updated festival settings (${next.festivalName} · ${next.targetIso})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },
      permissions: INITIAL_PERMISSIONS,
      addPermission: (perm, actor = "Pradyumna Sakinala") => {
        const newId = `PRM-${String(get().permissions.length + 1).padStart(3, "0")}`;
        const safePerm: PermissionRecord = {
          ...perm,
          id: newId,
          status: perm.status === "Approved" ? "Submitted" : perm.status,
        };
        set({
          permissions: [safePerm, ...get().permissions],
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: currentTimestamp(),
              actor,
              action: "ADD_PERMISSION",
              entityType: "PERMISSION",
              entityId: newId,
              details: `Added permission "${perm.name}" (${perm.category})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return safePerm;
      },
      updatePermission: (id, patch, actor = "Pradyumna Sakinala", isAdminConfirmed = false) => {
        if (patch.status === "Approved" && !isAdminConfirmed) {
          return;
        }
        const cur = get().permissions.find((p) => p.id === id);
        set({
          permissions: get().permissions.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  approvalDate:
                    patch.status === "Approved"
                      ? patch.approvalDate || new Date().toISOString().split("T")[0]
                      : p.approvalDate,
                  approvedBy: patch.status === "Approved" ? actor : p.approvedBy,
                }
              : p
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: currentTimestamp(),
              actor,
              action: "UPDATE_PERMISSION",
              entityType: "PERMISSION",
              entityId: id,
              details: `Updated permission "${cur?.name || id}" -> ${patch.status || "fields"}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },
      commandPaletteOpen: false,
      setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
      selectedRecord: null,
      setSelectedRecord: (rec) => set({ selectedRecord: rec }),
      rightPanelExpanded: false,
      setRightPanelExpanded: (expanded) => set({ rightPanelExpanded: expanded }),

      activeCityFilter: "ALL",
      setActiveCityFilter: (city) => set({ activeCityFilter: city }),
      activeStateFilter: "ALL",
      setActiveStateFilter: (stateName) => set({ activeStateFilter: stateName }),
      activeAlumniFilterPreset: "ALL",
      setActiveAlumniFilterPreset: (preset) => set({ activeAlumniFilterPreset: preset }),
      activeAlumniId: null,
      setActiveAlumniId: (id) => set({ activeAlumniId: id }),
      activeIntelBrandId: "BRD-034",
      setActiveIntelBrandId: (id) => set({ activeIntelBrandId: id }),
      activeCrmBrandId: null,
      setActiveCrmBrandId: (id) => set({ activeCrmBrandId: id }),

      aiChatMessages: INITIAL_AI_CHAT_MESSAGES,
      aiHandledProposals: {},
      aiConversations: [],
      activeConversationId: null,
      cloudSyncStatus: "local",
      cloudBackendLabel: "Server Snapshot",
      lastCloudUpdatedAt: null,

      // Every turn is written straight into the saved thread list, so a reload,
      // a workspace switch or a server sync never loses the conversation.
      setAiChatMessages: (updater) =>
        set((state) => {
          const messages =
            typeof updater === "function" ? updater(state.aiChatMessages) : updater;

          if (!conversationHasContent(messages)) {
            return { aiChatMessages: messages };
          }

          const now = new Date().toISOString();
          const id = state.activeConversationId || newConversationId();
          const existing = state.aiConversations.find((c) => c.id === id);
          const thread: SavedConversation = {
            id,
            title: existing?.title && existing.title !== "New conversation"
              ? existing.title
              : deriveConversationTitle(messages),
            createdAt: existing?.createdAt || now,
            updatedAt: now,
            messages,
            handledProposals: state.aiHandledProposals,
          };

          return {
            aiChatMessages: messages,
            activeConversationId: id,
            aiConversations: [
              thread,
              ...state.aiConversations.filter((c) => c.id !== id),
            ].slice(0, 40),
          };
        }),

      // "New Chat" archives the current thread instead of destroying it.
      resetAiChat: () =>
        set((state) => {
          const keep =
            conversationHasContent(state.aiChatMessages) && state.activeConversationId
              ? state.aiConversations
              : state.aiConversations.filter((c) => c.id !== state.activeConversationId);
          return {
            aiChatMessages: INITIAL_AI_CHAT_MESSAGES,
            aiHandledProposals: {},
            activeConversationId: null,
            aiConversations: keep,
          };
        }),

      openConversation: (id) =>
        set((state) => {
          const thread = state.aiConversations.find((c) => c.id === id);
          if (!thread) return {};
          return {
            aiChatMessages: thread.messages,
            aiHandledProposals: thread.handledProposals || {},
            activeConversationId: thread.id,
          };
        }),

      deleteConversation: (id) =>
        set((state) => {
          const remaining = state.aiConversations.filter((c) => c.id !== id);
          if (state.activeConversationId !== id) {
            return { aiConversations: remaining };
          }
          return {
            aiConversations: remaining,
            aiChatMessages: INITIAL_AI_CHAT_MESSAGES,
            aiHandledProposals: {},
            activeConversationId: null,
          };
        }),

      renameConversation: (id, title) =>
        set((state) => ({
          aiConversations: state.aiConversations.map((c) =>
            c.id === id ? { ...c, title: title.trim() || c.title } : c
          ),
        })),

      markAiProposalStatus: (id, status) =>
        set((state) => {
          const handled = { ...state.aiHandledProposals, [id]: status };
          return {
            aiHandledProposals: handled,
            aiConversations: state.activeConversationId
              ? state.aiConversations.map((c) =>
                  c.id === state.activeConversationId
                    ? { ...c, handledProposals: handled, updatedAt: new Date().toISOString() }
                    : c
                )
              : state.aiConversations,
          };
        }),
      setCloudSyncMeta: ({ status, label, updatedAt }) =>
        set((state) => ({
          cloudSyncStatus: status,
          cloudBackendLabel: label,
          lastCloudUpdatedAt: updatedAt !== undefined ? updatedAt : state.lastCloudUpdatedAt,
        })),
      hydrateFromCloudSnapshot: (snapshot) =>
        set((state) => {
          const ws = (snapshot.workspaceState || {}) as Partial<AppState>;
          const incomingMsgs = snapshot.aiChat?.messages;
          return {
            festivalSettings: ws.festivalSettings || state.festivalSettings,
            permissions: Array.isArray(ws.permissions) ? ws.permissions : state.permissions,
            brands: Array.isArray(ws.brands) ? ws.brands : state.brands,
            alumni: Array.isArray(ws.alumni) ? ws.alumni : state.alumni,
            stateAllocations: Array.isArray(ws.stateAllocations)
              ? ws.stateAllocations
              : state.stateAllocations,
            cityDrives: Array.isArray(ws.cityDrives) ? ws.cityDrives : state.cityDrives,
            opportunities: Array.isArray(ws.opportunities)
              ? ws.opportunities
              : state.opportunities,
            campaigns: Array.isArray(ws.campaigns) ? ws.campaigns : state.campaigns,
            tasks: Array.isArray(ws.tasks) ? ws.tasks : state.tasks,
            payments: Array.isArray(ws.payments) ? ws.payments : state.payments,
            invoices: Array.isArray(ws.invoices) ? ws.invoices : state.invoices,
            auditLogs: Array.isArray(ws.auditLogs) ? ws.auditLogs : state.auditLogs,
            aiActions: Array.isArray(ws.aiActions) ? ws.aiActions : state.aiActions,
            aiChatMessages:
              Array.isArray(incomingMsgs) && incomingMsgs.length > 0
                ? incomingMsgs
                : state.aiChatMessages,
            aiHandledProposals:
              snapshot.aiChat?.handledProposals || state.aiHandledProposals,
            aiConversations: mergeConversations(
              state.aiConversations,
              snapshot.aiChat?.conversations
            ),
            activeConversationId:
              snapshot.aiChat?.activeConversationId ?? state.activeConversationId,
            lastCloudUpdatedAt: snapshot.updatedAt || state.lastCloudUpdatedAt,
          };
        }),

      strategyFilter: "ALL",
      setStrategyFilter: (strat) => set({ strategyFilter: strat }),
      searchQuery: "",
      setSearchQuery: (query) => set({ searchQuery: query }),
      quickCreateType: null,
      setQuickCreateType: (t) => set({ quickCreateType: t }),

      strategies: INITIAL_STRATEGIES,
      brands: COMBINED_INITIAL_BRANDS,
      contacts: INITIAL_CONTACTS,
      alumni: INITIAL_DEMO_ALUMNI,
      stateAllocations: INITIAL_STATE_ALLOCATIONS,
      cityDrives: INITIAL_CITY_DRIVES,
      opportunities: INITIAL_OPPORTUNITIES,
      campaigns: INITIAL_CAMPAIGNS,
      tasks: COMBINED_INITIAL_TASKS,
      inventory: INITIAL_INVENTORY,
      contracts: INITIAL_CONTRACTS,
      invoices: INITIAL_INVOICES,
      payments: INITIAL_PAYMENTS,
      benchmarks: COLLEGE_BENCHMARKS,
      auditLogs: COMBINED_INITIAL_LOGS,
      aiActions: [
        {
          id: "ACT-001",
          type: "CREATE_TASK",
          title: "Follow up with Tata Neu procurement team",
          description:
            "Tata Neu deal (OP-026, ₹4.0L) is in Negotiation. Standard procurement takes 30 days. Contact Sunil Agrawal immediately to avoid missing T-14 cash deadline.",
          targetEntity: { type: "OPPORTUNITY", id: "OP-026", name: "Tata Neu Co-Title" },
          proposedChanges: {
            taskTitle: "Initiate vendor onboarding paperwork with Tata Neu legal",
            priority: "CRITICAL",
            dueDate: "2025-02-28",
            assignedTo: "Kavya Menon",
          },
          rationale:
            "Enterprise cash deadline risk detected: signing without procurement onboarding delays bank receipt beyond festival date.",
          status: "PENDING_APPROVAL",
        },
        {
          id: "ACT-002",
          type: "UPDATE_OPPORTUNITY_STAGE",
          title: "Advance Amul GCMMF to Confirmed",
          description:
            "Amul (BRD-031) signed verbal agreement for ₹1.5L. Advance stage from Negotiation to Signed / Confirmed.",
          targetEntity: { type: "OPPORTUNITY", id: "OP-031", name: "Amul Dairy Renewal" },
          proposedChanges: {
            stage: "Signed / Confirmed",
            status: "WON",
            probability: 100,
          },
          rationale:
            "Verbal confirmation received in meeting log; draft contract accepted with zero discounting.",
          status: "PENDING_APPROVAL",
        },
      ],

      updateOpportunityStage: (id, newStage, reason = "Stage transitioned", actor = "Pradyumna Sakinala") => {
        const opp = get().opportunities.find((o) => o.id === id);
        if (!opp) return;

        let newStatus: Opportunity["status"] = opp.status;
        let newProb = opp.probability;

        if (newStage === "Signed / Confirmed") {
          newStatus = "WON";
          newProb = 100;
        } else if (newStage === "Lost / Withdrawn") {
          newStatus = "LOST";
          newProb = 0;
        } else if (newStage === "Negotiation") {
          newProb = 75;
        } else if (newStage === "Proposal") {
          newProb = 50;
        } else if (newStage === "Conversation") {
          newProb = 30;
        } else if (newStage === "Qualified") {
          newProb = 20;
        }

        const updatedOpps = get().opportunities.map((o) =>
          o.id === id
            ? {
                ...o,
                stage: newStage,
                status: newStatus,
                probability: newProb,
                lastActivityDate: new Date().toISOString().split("T")[0],
              }
            : o
        );

        const now = currentTimestamp();
        const newLog: AuditLogEntry = {
          id: `AUD-${Date.now().toString().slice(-5)}`,
          timestamp: now,
          actor,
          action: "UPDATE_STAGE",
          entityType: "OPPORTUNITY",
          entityId: id,
          details: `Moved ${opp.brandName} (${id}) from ${opp.stage} to ${newStage}. Reason: ${reason}`,
          status: "COMPLETED",
        };

        set({
          opportunities: updatedOpps,
          auditLogs: [newLog, ...get().auditLogs],
        });
      },

      updateOpportunity: (id, updates, actor = "Pradyumna Sakinala") => {
        const now = currentTimestamp();
        const opp = get().opportunities.find((o) => o.id === id);
        set({
          opportunities: get().opportunities.map((o) =>
            o.id === id ? { ...o, ...updates, lastActivityDate: now.split(" ")[0] } : o
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "UPDATE_OPPORTUNITY",
              entityType: "OPPORTUNITY",
              entityId: id,
              details: `Updated ${opp?.brandName || id}: ${Object.keys(updates).join(", ")}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      createOpportunity: (oppData) => {
        const newId = `OP-${String(get().opportunities.length + 1).padStart(3, "0")}`;
        const now = new Date().toISOString().split("T")[0];
        const newOpp: Opportunity = {
          ...oppData,
          id: newId,
          createdDate: now,
          lastActivityDate: now,
        };

        const updatedAlumni = oppData.alumniReferrerId
          ? get().alumni.map((a) =>
              a.id === oppData.alumniReferrerId
                ? {
                    ...a,
                    approached: true,
                    callingApproach: "Converted" as const,
                    response: computeValidResponse("Converted", a.agreedAmount, a.amountReceived),
                    relatedOpportunityIds: Array.from(
                      new Set([...(a.relatedOpportunityIds || []), newId])
                    ),
                  }
                : a
            )
          : get().alumni;

        set({
          opportunities: [newOpp, ...get().opportunities],
          alumni: updatedAlumni,
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: currentTimestamp(),
              actor: oppData.owner || "Pradyumna Sakinala",
              action: "CREATE_OPPORTUNITY",
              entityType: "OPPORTUNITY",
              entityId: newId,
              details: `Created opportunity "${oppData.dealName}" for ${oppData.brandName} (₹${oppData.cashValue}L)${
                oppData.alumniReferrerId ? ` via Alumni ${oppData.alumniReferrerId}` : ""
              }`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return newOpp;
      },

      createBrand: (brandData) => {
        const newId = `BRD-${String(get().brands.length + 1).padStart(3, "0")}`;
        const newBrand: Brand = {
          ...brandData,
          id: newId,
          totalSignedValue: 0,
          totalCollectedValue: 0,
        };
        const now = currentTimestamp();
        set({
          brands: [newBrand, ...get().brands],
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: brandData.relationshipOwner || "Vikram Das",
              action: "CREATE_BRAND",
              entityType: "BRAND",
              entityId: newId,
              details: `Added sponsor account ${brandData.name} (${brandData.industry})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return newBrand;
      },

      updateBrandIntelligence: (brandId, updates, actor = "Vikram Das") => {
        const brand = get().brands.find((b) => b.id === brandId);
        if (!brand) return;
        const now = currentTimestamp();
        set({
          brands: get().brands.map((b) =>
            b.id === brandId
              ? { ...b, ...updates, lastInteractionDate: now.split(" ")[0] }
              : b
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "INTEL_UPDATE",
              entityType: "BRAND",
              entityId: brandId,
              details: `Updated ${brand.name} (${Object.keys(updates).join(", ")})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      toggleBrandWatchlist: (brandId, actor = "Pradyumna Sakinala") => {
        const brand = get().brands.find((b) => b.id === brandId);
        if (!brand) return;
        const nextVal = !brand.inWatchlist;
        const now = currentTimestamp();
        set({
          brands: get().brands.map((b) => (b.id === brandId ? { ...b, inWatchlist: nextVal } : b)),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: nextVal ? "WATCHLIST_ADD" : "WATCHLIST_REMOVE",
              entityType: "BRAND",
              entityId: brandId,
              details: `${nextVal ? "Added" : "Removed"} ${brand.name} ${
                nextVal ? "to" : "from"
              } cold outreach watchlist`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      addDecisionMaker: (brandId, dm, actor = "Vikram Das") => {
        const brand = get().brands.find((b) => b.id === brandId);
        if (!brand) return;
        const newDm: DecisionMaker = { ...dm, id: `DM-${Date.now().toString().slice(-4)}` };
        const now = currentTimestamp();
        set({
          brands: get().brands.map((b) =>
            b.id === brandId
              ? { ...b, decisionMakers: [...(b.decisionMakers || []), newDm] }
              : b
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "ADD_DECISION_MAKER",
              entityType: "BRAND",
              entityId: brandId,
              details: `Added decision-maker ${dm.name} (${dm.designation}) to ${brand.name}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      updateAlumniCallingApproach: (id, callingApproach, actor = "Pradyumna Sakinala") => {
        const alum = get().alumni.find((a) => a.id === id);
        if (!alum) return;
        const now = currentTimestamp();
        const today = now.split(" ")[0];
        const nextResponse = computeValidResponse(
          callingApproach,
          alum.agreedAmount,
          alum.amountReceived
        );
        const timelineItem: AlumniActivityItem = {
          id: `ACTV-${Date.now().toString().slice(-5)}`,
          timestamp: today,
          actor: alum.assignedTo || actor,
          action: "Calling Approach Updated",
          details: `${alum.callingApproach} → ${callingApproach} (Response: ${nextResponse})`,
        };

        set({
          alumni: get().alumni.map((a) =>
            a.id === id
              ? {
                  ...a,
                  approached: true,
                  callingApproach,
                  response: nextResponse,
                  lastInteractionDate: today,
                  activityTimeline: [timelineItem, ...(a.activityTimeline || [])],
                }
              : a
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: alum.assignedTo || actor,
              action: "ALUMNI_CALLING_APPROACH",
              entityType: "ALUMNI",
              entityId: id,
              details: `${alum.name} (${alum.city}): Calling Approach → ${callingApproach}, Response → ${nextResponse}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      updateAlumniRecord: (
        id,
        updates,
        logAction = "ALUMNI_UPDATED",
        actor = "Pradyumna Sakinala"
      ) => {
        const alum = get().alumni.find((a) => a.id === id);
        if (!alum) return;
        const now = currentTimestamp();
        const today = now.split(" ")[0];

        const nextCalling = updates.callingApproach ?? alum.callingApproach;
        const nextAgreed =
          updates.agreedAmount !== undefined ? Math.max(0, updates.agreedAmount) : alum.agreedAmount;
        const nextReceived = alum.amountReceived;
        const nextOutstanding = Math.max(0, nextAgreed - nextReceived);
        const nextResponse = computeValidResponse(nextCalling, nextAgreed, nextReceived);

        const timelineItem: AlumniActivityItem = {
          id: `ACTV-${Date.now().toString().slice(-5)}`,
          timestamp: today,
          actor: updates.assignedTo || alum.assignedTo || actor,
          action: updates.exactResponse !== undefined ? "Verbatim Response Logged" : "Record Updated",
          details:
            updates.exactResponse !== undefined
              ? `Recorded verbatim reply (${updates.responseChannel || alum.responseChannel || "Call"})`
              : `Updated fields: ${Object.keys(updates).join(", ")}`,
        };

        set({
          alumni: get().alumni.map((a) =>
            a.id === id
              ? {
                  ...a,
                  ...updates,
                  agreedAmount: nextAgreed,
                  amountOutstanding: nextOutstanding,
                  response: nextResponse,
                  lastInteractionDate: updates.lastInteractionDate || today,
                  activityTimeline: [timelineItem, ...(a.activityTimeline || [])],
                }
              : a
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: updates.assignedTo || alum.assignedTo || actor,
              action: logAction,
              entityType: "ALUMNI",
              entityId: id,
              details: `${alum.name} (${alum.city} · ${alum.companyName}): ${Object.keys(updates).join(", ")}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      saveAlumniQuickEdit: (id, payload, actor = "Pradyumna Sakinala") => {
        const alum = get().alumni.find((a) => a.id === id);
        if (!alum) return;
        const now = currentTimestamp();
        const today = now.split(" ")[0];

        const nextAgreed = Math.max(0, Number(payload.agreedAmount) || 0);
        let nextReceived = alum.amountReceived;
        let nextEntries = [...(alum.paymentEntries || [])];
        let nextResponse = payload.response;

        if (nextResponse === "Paid") {
          nextReceived = nextAgreed;
          if (nextAgreed > 0 && alum.amountReceived !== nextAgreed) {
            nextEntries = [
              {
                id: `APMT-${Date.now().toString().slice(-5)}`,
                amount: nextAgreed,
                date: today,
                mode: "NEFT",
                reference: `MANUAL-${Date.now().toString().slice(-4)}`,
                recordedBy: payload.assignedTo || alum.assignedTo || actor,
              },
            ];
          }
        } else if (nextResponse === "Pending") {
          if (nextReceived >= nextAgreed) {
            nextReceived = 0;
            nextEntries = [];
          }
        } else {
          nextReceived = 0;
          nextEntries = [];
        }

        const nextOutstanding = Math.max(0, nextAgreed - nextReceived);

        const timelineItem: AlumniActivityItem = {
          id: `ACTV-${Date.now().toString().slice(-5)}`,
          timestamp: today,
          actor: payload.assignedTo || alum.assignedTo || actor,
          action: "Quick Edit Saved",
          details: `${payload.callingApproach} · ${nextResponse} · ₹${nextAgreed.toLocaleString("en-IN")}`,
        };

        set({
          alumni: get().alumni.map((a) =>
            a.id === id
              ? {
                  ...a,
                  approached: payload.callingApproach !== "No Response" || Boolean(payload.exactResponse) || nextAgreed > 0,
                  callingApproach: payload.callingApproach,
                  response: nextResponse,
                  agreedAmount: nextAgreed,
                  amountReceived: nextReceived,
                  amountOutstanding: nextOutstanding,
                  paymentEntries: nextEntries,
                  exactResponse: payload.exactResponse,
                  responseDate: payload.exactResponse ? today : a.responseDate,
                  nextFollowUpDate: payload.nextFollowUpDate || undefined,
                  assignedTo: payload.assignedTo !== undefined ? payload.assignedTo : a.assignedTo,
                  lastInteractionDate: today,
                  activityTimeline: [timelineItem, ...(a.activityTimeline || [])],
                }
              : a
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: payload.assignedTo || alum.assignedTo || actor,
              action: "ALUMNI_QUICK_EDIT",
              entityType: "ALUMNI",
              entityId: id,
              details: `${alum.name} (${alum.city}): ${payload.callingApproach} · ${nextResponse} · ₹${nextAgreed.toLocaleString("en-IN")}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      recordAlumniPayment: (id, paymentData, updatedAgreedAmount, actor = "Pradyumna Sakinala") => {
        const alum = get().alumni.find((a) => a.id === id);
        if (!alum || paymentData.amount <= 0) return;
        const now = currentTimestamp();
        const today = paymentData.date || now.split(" ")[0];

        const newEntry: AlumniPaymentEntry = {
          ...paymentData,
          id: `APMT-${Date.now().toString().slice(-5)}`,
          date: today,
        };

        const nextEntries = [newEntry, ...(alum.paymentEntries || [])];
        const nextReceived = nextEntries.reduce((sum, e) => sum + e.amount, 0);
        const baseAgreed =
          updatedAgreedAmount !== undefined ? updatedAgreedAmount : alum.agreedAmount;
        const nextAgreed = Math.max(baseAgreed, nextReceived);
        const nextOutstanding = Math.max(0, nextAgreed - nextReceived);
        const nextCalling: CallingApproach = "Converted";
        const nextResponse = computeValidResponse(nextCalling, nextAgreed, nextReceived);

        const timelineItem: AlumniActivityItem = {
          id: `ACTV-${Date.now().toString().slice(-5)}`,
          timestamp: today,
          actor: paymentData.recordedBy || actor,
          action: "Payment Recorded",
          details: `Received ₹${paymentData.amount.toLocaleString("en-IN")} via ${paymentData.mode} (Ref: ${paymentData.reference}). Status: ${nextResponse}`,
        };

        set({
          alumni: get().alumni.map((a) =>
            a.id === id
              ? {
                  ...a,
                  approached: true,
                  callingApproach: nextCalling,
                  agreedAmount: nextAgreed,
                  amountReceived: nextReceived,
                  amountOutstanding: nextOutstanding,
                  response: nextResponse,
                  paymentEntries: nextEntries,
                  lastInteractionDate: today,
                  activityTimeline: [timelineItem, ...(a.activityTimeline || [])],
                }
              : a
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: paymentData.recordedBy || actor,
              action: "ALUMNI_PAYMENT_RECORDED",
              entityType: "ALUMNI",
              entityId: id,
              details: `Recorded ₹${paymentData.amount.toLocaleString("en-IN")} from ${alum.name} (${alum.city}). Response → ${nextResponse}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      addAlumniFollowUp: (id, followUp) => {
        const alum = get().alumni.find((a) => a.id === id);
        if (!alum) return;
        const now = currentTimestamp();
        const today = now.split(" ")[0];
        const actor = followUp.actor || alum.assignedTo || "Pradyumna Sakinala";

        const timelineItem: AlumniActivityItem = {
          id: `ACTV-${Date.now().toString().slice(-5)}`,
          timestamp: today,
          actor,
          action: `Follow-up (${followUp.channel})`,
          details: `${followUp.summary}${
            followUp.nextFollowUpDate ? ` · Next due: ${followUp.nextFollowUpDate}` : ""
          }`,
        };

        set({
          alumni: get().alumni.map((a) =>
            a.id === id
              ? {
                  ...a,
                  approached: true,
                  lastInteractionDate: today,
                  responseChannel: followUp.channel,
                  nextFollowUpDate: followUp.nextFollowUpDate ?? a.nextFollowUpDate,
                  activityTimeline: [timelineItem, ...(a.activityTimeline || [])],
                }
              : a
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "ALUMNI_FOLLOWUP",
              entityType: "ALUMNI",
              entityId: id,
              details: `Logged ${followUp.channel} follow-up with ${alum.name} (${alum.city}): ${followUp.summary}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      createAlumniRecord: (recordData) => {
        const nextNum = get().alumni.length + 1;
        const newId = `ALM-${String(nextNum).padStart(3, "0")}`;
        const now = currentTimestamp();
        const today = now.split(" ")[0];

        const centroid = ALL_CITY_CENTROIDS.find(
          (c) => c.city.toLowerCase() === recordData.city.trim().toLowerCase()
        );
        const lat = recordData.lat || centroid?.lat || 20.5937;
        const lng = recordData.lng || centroid?.lng || 78.9629;

        const agreed = Math.max(0, recordData.agreedAmount || 0);
        const response = computeValidResponse(recordData.callingApproach, agreed, 0);

        const newRecord: AlumniRecord = {
          ...recordData,
          id: newId,
          lat,
          lng,
          agreedAmount: agreed,
          amountReceived: 0,
          amountOutstanding: agreed,
          response,
          paymentEntries: [],
          activityTimeline: [
            {
              id: `ACTV-${Date.now().toString().slice(-5)}`,
              timestamp: today,
              actor: recordData.assignedTo || "Pradyumna Sakinala",
              action: "Added to Directory",
              details: `Added ${recordData.name} (${recordData.city}, ${recordData.country})`,
            },
          ],
        };

        set({
          alumni: [newRecord, ...get().alumni],
          activeAlumniId: newId,
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: recordData.assignedTo || "Pradyumna Sakinala",
              action: "CREATE_ALUMNI",
              entityType: "ALUMNI",
              entityId: newId,
              details: `Added ${newRecord.name} (${newRecord.companyName} · ${newRecord.city})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return newRecord;
      },

      importAlumniRecords: (rows, actor = "Pradyumna Sakinala") => {
        if (!rows || rows.length === 0) return 0;
        const now = currentTimestamp();
        const today = now.split(" ")[0];
        const currentCount = get().alumni.length;

        const created: AlumniRecord[] = rows.map((row, idx) => {
          const id = `ALM-${String(currentCount + idx + 1).padStart(3, "0")}`;
          const cityKey = row.city.trim().toLowerCase();
          const centroid =
            ALL_CITY_CENTROIDS.find((c) => c.city.toLowerCase() === cityKey) ||
            INDIAN_CITY_CENTROIDS[0];
          const jitterAngle = ((currentCount + idx) * 1.7) % (Math.PI * 2);
          const jitterDist = 0.01 + ((idx % 5) * 0.005);

          return {
            id,
            name: row.name.trim(),
            email: row.email.trim() || `${row.name.trim().toLowerCase().replace(/\s+/g, ".")}@example.com`,
            phone: row.phone.trim() || "+91 90000 00000",
            department: row.department.trim() || "Engineering",
            graduationYear: row.graduationYear || 2019,
            companyName: row.companyName.trim() || "Independent",
            city: centroid.city,
            state: centroid.state,
            country: centroid.country,
            lat: Number((centroid.lat + Math.sin(jitterAngle) * jitterDist).toFixed(4)),
            lng: Number((centroid.lng + Math.cos(jitterAngle) * jitterDist).toFixed(4)),
            assignedTo: row.assignedTo || "",
            approached: false,
            callingApproach: "No Response",
            response: "Not Yet Done",
            agreedAmount: 0,
            amountReceived: 0,
            amountOutstanding: 0,
            paymentEntries: [],
            exactResponse: null,
            activityTimeline: [
              {
                id: `ACTV-IMP-${idx}`,
                timestamp: today,
                actor,
                action: "Imported Alumni",
                details: `Imported ${row.name.trim()} (${centroid.city})`,
              },
            ],
            notes: "",
            data_origin: "IMPORTED_VERIFIED",
          };
        });

        set({
          alumni: [...created, ...get().alumni],
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "IMPORT_ALUMNI",
              entityType: "ALUMNI",
              entityId: "BATCH",
              details: `Imported ${created.length} alumni records`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return created.length;
      },

      assignStateOwner: (
        stateName,
        primaryOwner,
        sharedOwners = [],
        syncMode = "UNASSIGNED_ONLY",
        actor = "Pradyumna Sakinala"
      ) => {
        const now = currentTimestamp();
        const existingIdx = get().stateAllocations.findIndex(
          (s) => s.state.toLowerCase() === stateName.toLowerCase()
        );

        let updatedAllocations: StateAllocation[];
        if (existingIdx >= 0) {
          updatedAllocations = get().stateAllocations.map((s, idx) =>
            idx === existingIdx
              ? { ...s, primaryOwner, sharedOwners }
              : s
          );
        } else {
          updatedAllocations = [
            ...get().stateAllocations,
            { state: stateName, primaryOwner, sharedOwners },
          ];
        }

        const updatedAlumni =
          syncMode === "NONE"
            ? get().alumni
            : get().alumni.map((a) => {
                if (a.state.toLowerCase() !== stateName.toLowerCase()) return a;
                if (syncMode === "ALL") {
                  return { ...a, assignedTo: primaryOwner };
                }
                if (syncMode === "UNASSIGNED_ONLY" && !a.assignedTo) {
                  return { ...a, assignedTo: primaryOwner };
                }
                return a;
              });

        set({
          stateAllocations: updatedAllocations,
          alumni: updatedAlumni,
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "ASSIGN_STATE_TEAM",
              entityType: "ALUMNI",
              entityId: stateName,
              details: `Allocated ${stateName} to ${primaryOwner || "Unallocated"} (Sync: ${syncMode})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      assignAlumniOwnerBatch: (
        alumniIds,
        owner,
        scopeLabel = "Selection",
        actor = "Pradyumna Sakinala"
      ) => {
        const now = currentTimestamp();
        const idSet = new Set(alumniIds);
        set({
          alumni: get().alumni.map((a) =>
            idSet.has(a.id) ? { ...a, assignedTo: owner } : a
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "BATCH_ASSIGN_ALUMNI",
              entityType: "ALUMNI",
              entityId: scopeLabel,
              details: `Assigned ${alumniIds.length} alumni in ${scopeLabel} to ${
                owner || "Unassigned"
              }`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      createCityDrive: (drive) => {
        const newDrive: CityOutreachDrive = {
          ...drive,
          id: `DRV-${Date.now().toString().slice(-4)}`,
        };
        const now = currentTimestamp();
        set({
          cityDrives: [newDrive, ...get().cityDrives],
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: drive.owner,
              action: "CREATE_CITY_DRIVE",
              entityType: "ALUMNI_DRIVE",
              entityId: newDrive.id,
              details: `Launched ${drive.driveName} (${drive.city}) — Deadline: ${drive.deadline}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      createTask: (taskData) => {
        const newId = `TSK-${String(get().tasks.length + 1).padStart(3, "0")}`;
        const newTask: Task = {
          ...taskData,
          id: newId,
        };
        const now = currentTimestamp();
        set({
          tasks: [newTask, ...get().tasks],
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor: taskData.assignedTo || "Pradyumna Sakinala",
              action: "CREATE_TASK",
              entityType: "TASK",
              entityId: newId,
              details: `Created task "${taskData.title}" assigned to ${taskData.assignedTo} (Due ${taskData.dueDate})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return newTask;
      },

      updateTask: (id, updates, actor = "Pradyumna Sakinala") => {
        const now = currentTimestamp();
        const tsk = get().tasks.find((t) => t.id === id);
        set({
          tasks: get().tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  ...updates,
                  completedDate:
                    updates.status === "COMPLETED" ? now.split(" ")[0] : t.completedDate,
                }
              : t
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "UPDATE_TASK",
              entityType: "TASK",
              entityId: id,
              details: `Updated task "${tsk?.title || id}" (${Object.keys(updates).join(", ")})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      updateTaskStatus: (id, status, actor = "Pradyumna Sakinala") => {
        const now = currentTimestamp();
        const tsk = get().tasks.find((t) => t.id === id);
        set({
          tasks: get().tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  completedDate: status === "COMPLETED" ? now.split(" ")[0] : undefined,
                }
              : t
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "UPDATE_TASK",
              entityType: "TASK",
              entityId: id,
              details: `Task "${tsk?.title || id}" marked ${status}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      reassignTask: (id, newOwner, actor = "Pradyumna Sakinala") => {
        const now = currentTimestamp();
        const tsk = get().tasks.find((t) => t.id === id);
        set({
          tasks: get().tasks.map((t) => (t.id === id ? { ...t, assignedTo: newOwner } : t)),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "REASSIGN_TASK",
              entityType: "TASK",
              entityId: id,
              details: `Reassigned "${tsk?.title || id}" from ${tsk?.assignedTo || "unassigned"} to ${newOwner}`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      createCampaign: (campData) => {
        const newId = `CMP-${String(get().campaigns.length + 1).padStart(3, "0")}`;
        const newCamp: Campaign = {
          ...campData,
          id: newId,
        };
        set({
          campaigns: [newCamp, ...get().campaigns],
        });
      },

      createInvoice: (invData, actor = "Sneha Patel") => {
        const newId = `INV-${String(get().invoices.length + 1).padStart(3, "0")}`;
        const newInv: Invoice = { ...invData, id: newId };
        const now = currentTimestamp();
        set({
          invoices: [newInv, ...get().invoices],
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "CREATE_INVOICE",
              entityType: "INVOICE",
              entityId: newId,
              details: `Issued invoice ${newId} for ${invData.brandName} (₹${invData.amount}L, Due ${invData.dueDate})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
        return newInv;
      },

      recordPayment: (paymentData, actor = "Sneha Patel") => {
        const newId = `PMT-${String(get().payments.length + 1).padStart(3, "0")}`;
        const newPayment: Payment = {
          ...paymentData,
          id: newId,
        };
        const now = currentTimestamp();

        const updatedInvoices = get().invoices.map((inv) => {
          if (inv.id === paymentData.invoiceId) {
            const remaining = Math.max(0, inv.outstandingBalance - paymentData.amountReceived);
            return {
              ...inv,
              outstandingBalance: remaining,
              status: remaining === 0 ? ("PAID" as const) : ("PARTIALLY_PAID" as const),
            };
          }
          return inv;
        });

        set({
          payments: [newPayment, ...get().payments],
          invoices: updatedInvoices,
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "RECORD_PAYMENT",
              entityType: "PAYMENT",
              entityId: newId,
              details: `Recorded receipt of ₹${paymentData.amountReceived}L for ${paymentData.brandName} (${paymentData.reconciliationStatus})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      reconcilePayment: (paymentId, bankReference, actor = "Sneha Patel") => {
        const ref = bankReference.trim();
        if (!ref) return;
        const pmt = get().payments.find((p) => p.id === paymentId);
        if (!pmt) return;
        const now = currentTimestamp();
        set({
          payments: get().payments.map((p) =>
            p.id === paymentId
              ? {
                  ...p,
                  referenceNumber: ref,
                  reconciliationStatus: "RECONCILED",
                  verifiedBy: actor,
                }
              : p
          ),
          auditLogs: [
            {
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
              actor,
              action: "RECONCILE_PAYMENT",
              entityType: "PAYMENT",
              entityId: paymentId,
              details: `Bank reconciled ${pmt.brandName} ₹${pmt.amountReceived}L (Ref: ${ref})`,
              status: "COMPLETED",
            },
            ...get().auditLogs,
          ],
        });
      },

      addAuditLog: (entry) => {
        const now = currentTimestamp();
        set({
          auditLogs: [
            {
              ...entry,
              id: `AUD-${Date.now().toString().slice(-5)}`,
              timestamp: now,
            },
            ...get().auditLogs,
          ],
        });
      },

      queueAiAction: (action) => {
        const newId = `ACT-${String(get().aiActions.length + 1).padStart(3, "0")}`;
        set({
          aiActions: [
            {
              ...action,
              id: newId,
              status: "PENDING_APPROVAL",
            },
            ...get().aiActions,
          ],
        });
      },

      executeAiAction: (actionId, actor = "Pradyumna Sakinala") => {
        const action = get().aiActions.find((a) => a.id === actionId);
        if (!action || action.status !== "PENDING_APPROVAL") return;

        if (action.type === "CREATE_TASK") {
          const p = action.proposedChanges;
          get().createTask({
            title: p.taskTitle || action.title,
            description: action.description,
            assignedTo: p.assignedTo || "Ananya Sharma",
            dueDate: p.dueDate || "2025-03-05",
            priority: p.priority || "HIGH",
            status: "NOT_STARTED",
            primaryStrategyId: "STR-001",
            provenance: "SYNTHETIC",
            relatedOpportunityId: action.targetEntity.id,
            relatedOpportunityName: action.targetEntity.name,
          });
        } else if (action.type === "UPDATE_OPPORTUNITY_STAGE") {
          const p = action.proposedChanges;
          get().updateOpportunityStage(
            action.targetEntity.id,
            p.stage as FunnelStage,
            `AI Action Approved: ${action.title}`,
            actor
          );
        }

        set({
          aiActions: get().aiActions.map((a) =>
            a.id === actionId ? { ...a, status: "EXECUTED" as const } : a
          ),
        });
      },

      rejectAiAction: (actionId) => {
        set({
          aiActions: get().aiActions.map((a) =>
            a.id === actionId ? { ...a, status: "REJECTED" as const } : a
          ),
        });
      },

      resetToCanonicalData: () => {
        set({
          strategies: INITIAL_STRATEGIES,
          brands: COMBINED_INITIAL_BRANDS,
          contacts: INITIAL_CONTACTS,
          alumni: INITIAL_DEMO_ALUMNI,
          stateAllocations: INITIAL_STATE_ALLOCATIONS,
          cityDrives: INITIAL_CITY_DRIVES,
          opportunities: INITIAL_OPPORTUNITIES,
          campaigns: INITIAL_CAMPAIGNS,
          tasks: COMBINED_INITIAL_TASKS,
          inventory: INITIAL_INVENTORY,
          contracts: INITIAL_CONTRACTS,
          invoices: INITIAL_INVOICES,
          payments: INITIAL_PAYMENTS,
          auditLogs: COMBINED_INITIAL_LOGS,
          activeCityFilter: "ALL",
          activeStateFilter: "ALL",
          activeAlumniFilterPreset: "ALL",
          activeAlumniId: null,
        });
      },

      navigateToAlumni: (alumniId) => {
        const alum = get().alumni.find((a) => a.id === alumniId);
        set({
          currentWorkspace: "ALUMNI_NETWORK",
          activeAlumniId: alumniId,
          activeCityFilter: alum ? alum.city : "ALL",
          activeStateFilter: "ALL",
          selectedRecord: null,
        });
      },

      navigateToBrandIntelligence: (brandId) => {
        set({
          currentWorkspace: "SPONSOR_INTELLIGENCE",
          activeIntelBrandId: brandId,
          selectedRecord: null,
        });
      },

      navigateToBrandCRM: (brandId) => {
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", "#DEAL_ROOM");
        }
        set({
          currentWorkspace: "DEAL_ROOM",
          activeCrmBrandId: brandId,
          selectedRecord: null,
        });
      },

      getMetrics: () => {
        const { opportunities, payments } = get();

        const reconciledCashCollected = payments
          .filter((p) => p.reconciliationStatus === "RECONCILED")
          .reduce((sum, p) => sum + p.amountReceived, 0);

        const signedOpps = opportunities.filter(
          (o) => o.stage === "Signed / Confirmed" && o.status === "WON"
        );
        const signedCashValue = signedOpps.reduce((sum, o) => sum + o.cashValue, 0);
        const inKindSignedValue = signedOpps.reduce((sum, o) => sum + o.inKindValue, 0);

        const outstandingReceivables = Math.max(0, signedCashValue - reconciledCashCollected);

        const openOpps = opportunities.filter((o) => o.status === "OPEN");
        const activePipelineValue = openOpps.reduce((sum, o) => sum + o.cashValue, 0);
        const weightedPipelineValue = openOpps.reduce(
          (sum, o) => sum + o.cashValue * (o.probability / 100),
          0
        );

        const activeOpportunityCount = openOpps.length;
        const signedDealCount = signedOpps.length;

        const totalResolved = opportunities.filter(
          (o) => o.status === "WON" || o.status === "LOST" || o.status === "WITHDRAWN"
        ).length;
        const leadToSignedConversion =
          totalResolved > 0 ? (signedDealCount / (signedDealCount + totalResolved)) * 100 : 0;

        const targetCashAchievement =
          (signedCashValue / EVENT_CONFIG.scenarios.target.signedValue) * 100;

        return {
          reconciledCashCollected: Number(reconciledCashCollected.toFixed(2)),
          signedCashValue: Number(signedCashValue.toFixed(2)),
          inKindSignedValue: Number(inKindSignedValue.toFixed(2)),
          outstandingReceivables: Number(outstandingReceivables.toFixed(2)),
          activePipelineValue: Number(activePipelineValue.toFixed(2)),
          weightedPipelineValue: Number(weightedPipelineValue.toFixed(2)),
          activeOpportunityCount,
          signedDealCount,
          leadToSignedConversion: Number(leadToSignedConversion.toFixed(1)),
          targetCashAchievement: Number(targetCashAchievement.toFixed(1)),
        };
      },
    }),
    {
      name: "meridian-storage-v5",
      merge: (persistedState, currentState) => {
        const persisted = (persistedState || {}) as Partial<AppState>;
        const fs = persisted.festivalSettings;
        const normalizedSettings = fs
          ? {
              ...fs,
              festivalName:
                fs.festivalName === "CampusFest '25" ? "Meridian'25" : fs.festivalName,
            }
          : currentState.festivalSettings;
        return {
          ...currentState,
          ...persisted,
          activeCrmBrandId: null,
          festivalSettings: normalizedSettings,
          aiChatMessages:
            Array.isArray(persisted.aiChatMessages) && persisted.aiChatMessages.length > 0
              ? persisted.aiChatMessages
              : currentState.aiChatMessages,
          aiConversations: Array.isArray(persisted.aiConversations)
            ? persisted.aiConversations
            : currentState.aiConversations,
          activeConversationId:
            persisted.activeConversationId ?? currentState.activeConversationId,
        };
      },
      partialize: (state) => ({
        currentWorkspace: state.currentWorkspace,
        festivalSettings: state.festivalSettings,
        permissions: state.permissions,
        brands: state.brands,
        alumni: state.alumni,
        stateAllocations: state.stateAllocations,
        cityDrives: state.cityDrives,
        opportunities: state.opportunities,
        campaigns: state.campaigns,
        tasks: state.tasks,
        payments: state.payments,
        invoices: state.invoices,
        auditLogs: state.auditLogs,
        aiActions: state.aiActions,
        aiChatMessages: state.aiChatMessages,
        aiHandledProposals: state.aiHandledProposals,
        aiConversations: state.aiConversations,
        activeConversationId: state.activeConversationId,
        lastCloudUpdatedAt: state.lastCloudUpdatedAt,
      }),
    }
  )
);
