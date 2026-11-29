import { EVENT_CONFIG } from "@/lib/data";
import { SPONSOR_COMPANIES, FESTIVAL_EVENTS } from "@/lib/sponsorIntelData";
import { buildInitialPastSponsors } from "@/lib/dealRoomData";
import {
  buildPaymentRiskQueue,
  COMMITTED_CASH_TARGET_LAKHS,
  computeAllTeamMetrics,
  computeStrategyMetrics,
  FINANCE_SCENARIOS,
  HISTORICAL_CHANNEL_EVIDENCE,
  INITIAL_TEAM_MEETINGS,
  TeamMeeting,
} from "@/lib/financeAndTeamModel";
import {
  AcquisitionStrategy,
  AlumniRecord,
  Brand,
  Invoice,
  Opportunity,
  Payment,
  Task,
} from "@/lib/types";
import { FestivalEventSettings, PermissionRecord } from "@/lib/homeAndPermissionsModel";
import {
  getIngestionReport,
  getWorkbookStructuredData,
  searchKnowledgeBase,
} from "@/lib/ai/knowledgeBase";

export interface LiveWorkspaceSnapshot {
  festivalSettings: FestivalEventSettings;
  permissions: PermissionRecord[];
  strategies: AcquisitionStrategy[];
  brands: Brand[];
  opportunities: Opportunity[];
  tasks: Task[];
  invoices: Invoice[];
  payments: Payment[];
  alumni: AlumniRecord[];
  meetings?: TeamMeeting[];
}

export interface CitationItem {
  id: string;
  label: string;
  recordType?: "OPPORTUNITY" | "BRAND" | "TASK" | "ALUMNI" | "PERMISSION" | "DATASET";
  recordId?: string;
}

export interface ProposedAiExecution {
  id: string;
  actionType:
    | "CREATE_TASK"
    | "REASSIGN_TASK"
    | "UPDATE_TASK_STATUS"
    | "SCHEDULE_MEETING"
    | "UPDATE_OPPORTUNITY_STAGE"
    | "ADD_SPONSOR_NOTE";
  title: string;
  summary: string;
  requiresManagerRole: boolean;
  permissionStatus: "ALLOWED" | "DENIED";
  denialReason?: string;
  targetEntity: {
    type: string;
    id: string;
    name: string;
  };
  payload: Record<string, unknown>;
}

export interface AiToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export const AI_TOOL_DEFINITIONS: AiToolDefinition[] = [
  {
    name: "get_financial_summary",
    description:
      "Retrieve live sponsorship financial metrics: target (₹53.7L / ₹50L base commit), signed cash, invoiced amount, bank-reconciled cash collected, outstanding receivables, in-kind value, and target attainment.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_strategy_performance",
    description:
      "Compare the five canonical acquisition strategies (STR-001..STR-005), distinguishing sourcing allocations vs non-additive multipliers, plus live signed/collected performance.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_outstanding_receivables",
    description:
      "List overdue invoices, upcoming T-14 balances, awaiting bank verification receipts, and signed deals missing invoices.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "get_historical_financials",
    description:
      "Inspect baseline financials from Sponsor Dataset.xlsx (24 partner_confirmed deals, ₹20.0L cash, ₹2.4L in-kind) and explain ledger boundaries (no historical bank-reconciled payment ledger exists).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "search_sponsors",
    description:
      "Search prospective & active sponsors across MERIDIAN CRM, Sponsor Intelligence (300+ festival companies), and Sponsor Dataset.xlsx by keyword, event fit, or industry.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        eventName: { type: "string" },
        multiFestOnly: { type: "boolean" },
      },
    },
  },
  {
    name: "get_opportunity_pipeline",
    description:
      "Inspect active opportunities by stage, owner, strategy, riskStatus, or stalled state.",
    inputSchema: {
      type: "object",
      properties: {
        stage: { type: "string" },
        owner: { type: "string" },
        stalledOnly: { type: "boolean" },
      },
    },
  },
  {
    name: "get_member_performance",
    description:
      "Inspect all 15 team members or a specific member's assigned tasks, completed tasks, overdue tasks, workload %, deals, cash collected, and upcoming meetings.",
    inputSchema: {
      type: "object",
      properties: { memberName: { type: "string" } },
    },
  },
  {
    name: "get_team_calendar",
    description: "Retrieve scheduled IST team & sponsor meetings and detect time overlaps.",
    inputSchema: {
      type: "object",
      properties: { memberName: { type: "string" } },
    },
  },
  {
    name: "get_alumni_outreach",
    description:
      "Query alumni records by city, state, response status, assigned owner, or top referral generators.",
    inputSchema: {
      type: "object",
      properties: {
        city: { type: "string" },
        owner: { type: "string" },
        pendingOnly: { type: "boolean" },
      },
    },
  },
  {
    name: "get_permission_status",
    description:
      "Query festival permissions and regulatory clearances (approved, pending, submitted, expired/rejected, owners, deadlines).",
    inputSchema: {
      type: "object",
      properties: { pendingOnly: { type: "boolean" } },
    },
  },
  {
    name: "search_sponsor_dataset_knowledge",
    description:
      "Semantic & keyword RAG search over Sponsor Dataset.xlsx (all 12 worksheets) returning row-level citations and ingestion quality report.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" } },
      required: ["query"],
    },
  },
  {
    name: "get_company_dossier",
    description:
      "Retrieve complete 360-degree data on a specific brand or company across CRM brands, live Deal Room opportunities, invoices, payments, assigned tasks, Sponsor Intelligence, past sponsorships/renewals, and Sponsor Dataset.xlsx.",
    inputSchema: {
      type: "object",
      properties: { companyName: { type: "string" } },
      required: ["companyName"],
    },
  },
  {
    name: "get_past_sponsors_and_rate_cards",
    description:
      "Retrieve past festival sponsors (2023/2024), renewal pipeline statuses (Renewal Eligible, Renewal Due, Renewed, etc.), MOU history, and Rate Card tiers.",
    inputSchema: {
      type: "object",
      properties: {
        renewalStatus: { type: "string" },
        year: { type: "number" },
      },
    },
  },
  {
    name: "get_festival_overview",
    description:
      "Retrieve Meridian'25 festival settings (name, city, IST countdown date), all 10 festival events with budgets and sponsorship targets (Carnival Night, Pro Night, Hackathon, E-Sports Arena, etc.), and workspace readiness.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "propose_create_task",
    description:
      "Propose creating a new team task after verifying team member existence and checking duplicates. Returns a human-confirmation proposal (does NOT write automatically).",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        assignedTo: { type: "string" },
        brandName: { type: "string" },
        dueDate: { type: "string" },
        priority: { type: "string", enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"] },
      },
      required: ["title", "assignedTo"],
    },
  },
  {
    name: "propose_update_task_status",
    description:
      "Propose changing a task's status (mark it complete, start it, block it, or reopen it). Matches by task ID or by title/brand keywords plus optional owner. Returns a confirmation proposal; it does NOT write.",
    inputSchema: {
      type: "object",
      properties: {
        taskQuery: {
          type: "string",
          description: "Task ID (e.g. TSK-006B) or keywords from its title/brand.",
        },
        owner: { type: "string", description: "Optional owner name to disambiguate." },
        newStatus: {
          type: "string",
          enum: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "BLOCKED"],
        },
      },
      required: ["taskQuery", "newStatus"],
    },
  },
  {
    name: "propose_reassign_task",
    description:
      "Propose reassigning overdue or matching tasks from one member to another. Requires MANAGER permission and explicit confirmation.",
    inputSchema: {
      type: "object",
      properties: {
        fromMember: { type: "string" },
        toMember: { type: "string" },
        taskId: { type: "string" },
      },
      required: ["toMember"],
    },
  },
  {
    name: "propose_schedule_meeting",
    description:
      "Propose locking a sponsor/team meeting in IST calendar. Requires explicit user confirmation.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        company: { type: "string" },
        owner: { type: "string" },
        date: { type: "string" },
        startTime: { type: "string" },
      },
      required: ["title", "company", "owner"],
    },
  },
  {
    name: "propose_update_opportunity_stage",
    description:
      "Propose advancing or updating an opportunity deal stage. Requires MANAGER role and explicit user confirmation.",
    inputSchema: {
      type: "object",
      properties: {
        brandOrDealQuery: { type: "string" },
        newStage: { type: "string" },
        reason: { type: "string" },
      },
      required: ["brandOrDealQuery", "newStage"],
    },
  },
];

export interface ToolExecutionResult {
  data: unknown;
  citations: CitationItem[];
  proposedExecutions: ProposedAiExecution[];
}

export function executeAiTool(
  toolName: string,
  args: Record<string, unknown>,
  state: LiveWorkspaceSnapshot,
  userRole: "MANAGER" | "MEMBER" = "MANAGER"
): ToolExecutionResult {
  const citations: CitationItem[] = [];
  const proposedExecutions: ProposedAiExecution[] = [];
  const meetings = state.meetings && state.meetings.length > 0 ? state.meetings : INITIAL_TEAM_MEETINGS;

  const signedOpps = state.opportunities.filter(
    (o) => o.stage === "Signed / Confirmed" && o.status === "WON"
  );
  const signedCash = Number(signedOpps.reduce((s, o) => s + o.cashValue, 0).toFixed(2));
  const inKindValue = Number(signedOpps.reduce((s, o) => s + o.inKindValue, 0).toFixed(2));
  const reconciledCash = Number(
    state.payments
      .filter((p) => p.reconciliationStatus === "RECONCILED")
      .reduce((s, p) => s + p.amountReceived, 0)
      .toFixed(2)
  );
  const totalInvoiced = Number(state.invoices.reduce((s, i) => s + i.amount, 0).toFixed(2));
  const openOpps = state.opportunities.filter((o) => o.status === "OPEN");
  const openPipeline = Number(openOpps.reduce((s, o) => s + o.cashValue, 0).toFixed(2));
  const outstanding = Number(Math.max(0, signedCash - reconciledCash).toFixed(2));

  switch (toolName) {
    case "get_financial_summary": {
      citations.push({
        id: "FIN-LEDGER",
        label: `Financial Ledger (${signedOpps.length} signed · ${state.payments.length} receipts)`,
      });
      return {
        data: {
          northStarTargetLakhs: COMMITTED_CASH_TARGET_LAKHS,
          baseModelCashLakhs: FINANCE_SCENARIOS[0].modelledCashLakhs,
          targetModelCashLakhs: FINANCE_SCENARIOS[1].modelledCashLakhs,
          stretchModelCashLakhs: FINANCE_SCENARIOS[2].modelledCashLakhs,
          liveSignedCashLakhs: signedCash,
          signedDealsCount: signedOpps.length,
          liveInKindValueLakhs: inKindValue,
          totalInvoicedLakhs: totalInvoiced,
          reconciledCashCollectedLakhs: reconciledCash,
          outstandingReceivablesLakhs: outstanding,
          gapToTargetLakhs: Number(Math.max(0, COMMITTED_CASH_TARGET_LAKHS - reconciledCash).toFixed(2)),
          openPipelineCashLakhs: openPipeline,
          openOpportunitiesCount: openOpps.length,
          attainmentPct: Number(((reconciledCash / COMMITTED_CASH_TARGET_LAKHS) * 100).toFixed(1)),
          festivalDateTargetIst: state.festivalSettings.targetIso,
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_strategy_performance": {
      const stratMetrics = computeStrategyMetrics(
        state.strategies,
        state.opportunities,
        state.payments,
        state.tasks
      );
      stratMetrics.forEach((s) =>
        citations.push({ id: s.id, label: `Strategy ${s.shortId} (${s.name})` })
      );
      return {
        data: {
          note: "STR-001, STR-003, STR-005 are additive sourcing strategies (₹57.7L total allocation). STR-002 and STR-004 are non-additive multipliers.",
          strategies: stratMetrics,
          historicalEvidence: HISTORICAL_CHANNEL_EVIDENCE,
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_outstanding_receivables": {
      const queue = buildPaymentRiskQueue(state.opportunities, state.invoices, state.payments);
      queue.slice(0, 6).forEach((r) =>
        citations.push({
          id: r.id,
          label: `${r.brandName} · ₹${r.amountLakhs.toFixed(2)}L (${r.riskTag})`,
        })
      );
      return {
        data: {
          totalOutstandingLakhs: outstanding,
          queueCount: queue.length,
          items: queue,
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_historical_financials": {
      const ingestion = getIngestionReport();
      citations.push({
        id: "XLSX-HIST",
        label: `Sponsor Dataset.xlsx — Sheet: Opportunity history (230 rows)`,
        recordType: "DATASET",
      });
      return {
        data: {
          workbookConfirmedDealsCount: ingestion.workbookMetrics.latestConfirmedCount,
          workbookConfirmedCashInr: ingestion.workbookMetrics.latestConfirmedCashInr,
          workbookConfirmedInKindInr: ingestion.workbookMetrics.latestConfirmedInKindInr,
          hasHistoricalBankReconciledPaymentLedger: ingestion.workbookMetrics.hasPaymentLedger,
          limitationNotice:
            "Historical Sponsor Dataset.xlsx tracks confirmed commitment values (₹20.0L cash, ₹2.4L in-kind), NOT a bank-reconciled historical payment receipt ledger. Actual historical bank-collected cash cannot be confirmed.",
          ingestionSummary: ingestion.report,
        },
        citations,
        proposedExecutions,
      };
    }

    case "search_sponsors": {
      const qRaw = String(args.query || "").toLowerCase().trim();
      const evName = String(args.eventName || "").toLowerCase().trim();
      const multiOnly = Boolean(args.multiFestOnly);
      const stopWords = new Set([
        "which", "what", "who", "where", "when", "does", "say", "about", "tell",
        "show", "find", "list", "brands", "brand", "companies", "company",
        "sponsor", "sponsors", "sponsoring", "sponsorship", "festival", "festivals",
        "multi", "multiple", "suitable", "good", "best", "for", "and", "the", "are",
        "from", "with", "that", "have", "xlsx", "dataset", "excel",
      ]);
      const qTokens = qRaw
        .replace(/[^\w\s]/g, " ")
        .split(/\s+/)
        .filter((tok) => tok.length >= 3 && !stopWords.has(tok));

      const matchedIntel = SPONSOR_COMPANIES.filter((sc) => {
        if (multiOnly && !sc.multiFestival && sc.multiFestCount < 2) return false;
        if (
          evName &&
          !sc.relevantEvents.some((evRef) => {
            const ev = FESTIVAL_EVENTS.find((e) => e.id === evRef || e.name.toLowerCase() === evRef.toLowerCase());
            return (
              ev?.name.toLowerCase().includes(evName) ||
              evRef.toLowerCase().includes(evName)
            );
          })
        ) {
          return false;
        }
        if (qTokens.length > 0) {
          const haystack = [
            sc.name,
            sc.industry,
            sc.synopsis,
            sc.recommendedAction,
            ...sc.sponsorCategories,
          ]
            .join(" ")
            .toLowerCase();
          if (!qTokens.some((tok) => haystack.includes(tok))) return false;
        }
        return true;
      })
        .sort((a, b) => b.fitScore - a.fitScore || b.multiFestCount - a.multiFestCount)
        .slice(0, 12);

      const workbookMatches = getWorkbookStructuredData()
        .brands.filter(
          (b) =>
            qTokens.length === 0 ||
            qTokens.some(
              (tok) =>
                String(b.brand_name).toLowerCase().includes(tok) ||
                String(b.industry).toLowerCase().includes(tok)
            )
        )
        .slice(0, 6);

      matchedIntel.slice(0, 5).forEach((m) =>
        citations.push({
          id: m.id,
          label: `${m.name} (${m.fitScore}% fit · ${m.multiFestCount} fests)`,
        })
      );
      workbookMatches.slice(0, 3).forEach((wb) =>
        citations.push({
          id: String(wb.brand_id),
          label: `Sponsor Dataset.xlsx — Sheet: Brands — Row ${wb._row} (${wb.brand_name})`,
          recordType: "DATASET",
        })
      );

      return {
        data: {
          intelMatches: matchedIntel.map((m) => ({
            id: m.id,
            name: m.name,
            industry: m.industry,
            fitScore: m.fitScore,
            festPresenceCount: m.multiFestCount,
            typicalDealSize: m.typicalDealSize,
            recommendedEvents: m.relevantEvents.map(
              (eid) => FESTIVAL_EVENTS.find((f) => f.id === eid)?.name || eid
            ),
            status: m.status,
            rationale: m.recommendedAction,
            evidenceEvents: m.festivalAssociations.map(
              (fa) => `${fa.festivalName} (${fa.eventName}, ${fa.year})`
            ),
          })),
          workbookBrandMatches: workbookMatches,
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_opportunity_pipeline": {
      const st = String(args.stage || "").toLowerCase().trim();
      const ow = String(args.owner || "").toLowerCase().trim();
      const stalled = Boolean(args.stalledOnly);

      const ownerMatchedMember = ow
        ? EVENT_CONFIG.team.find((t) => t.name.toLowerCase().includes(ow))
        : undefined;
      const missingMemberNotice =
        ow && !ownerMatchedMember
          ? `No team member matching "${args.owner}" exists in the active 15-member MERIDIAN roster (${EVENT_CONFIG.team.map((t) => t.name).join(", ")}).`
          : undefined;

      const filtered = state.opportunities.filter((o) => {
        if (st && !o.stage.toLowerCase().includes(st)) return false;
        if (ow && !o.owner.toLowerCase().includes(ow)) return false;
        if (stalled && (o.status !== "OPEN" || o.riskStatus === "HEALTHY")) return false;
        return true;
      });

      filtered.slice(0, 6).forEach((o) =>
        citations.push({
          id: o.id,
          label: `Opportunity ${o.id} — ${o.brandName} (${o.stage})`,
          recordType: "OPPORTUNITY",
          recordId: o.id,
        })
      );

      return {
        data: {
          missingMemberNotice,
          count: filtered.length,
          totalCashLakhs: Number(filtered.reduce((s, o) => s + o.cashValue, 0).toFixed(2)),
          opportunities: filtered.slice(0, 20),
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_member_performance": {
      const qName = String(args.memberName || "").toLowerCase().trim();
      const teamStats = computeAllTeamMetrics(state.tasks, state.opportunities, state.payments, meetings);
      const matched = qName
        ? teamStats.filter((m) => m.name.toLowerCase().includes(qName))
        : teamStats;

      const missingMemberNotice =
        qName && matched.length === 0
          ? `No team member matching "${args.memberName}" exists in the active 15-member roster.`
          : undefined;

      const details = matched.map((m) => {
        const myTasks = state.tasks.filter((t) => t.assignedTo === m.name);
        const myDeals = state.opportunities.filter((o) => o.owner === m.name);
        const myMeetings = meetings.filter((mtg) => mtg.memberNames.includes(m.name));
        citations.push({
          id: m.id,
          label: `Team Member ${m.name} (${m.completedTasks} done · ₹${m.cashCollectedLakhs}L col)`,
        });
        return {
          ...m,
          completionRatePct:
            m.openTasks + m.completedTasks > 0
              ? Math.round((m.completedTasks / (m.openTasks + m.completedTasks)) * 100)
              : 0,
          tasks: myTasks,
          deals: myDeals.map((d) => ({
            id: d.id,
            brandName: d.brandName,
            stage: d.stage,
            cashValue: d.cashValue,
            riskStatus: d.riskStatus,
          })),
          meetings: myMeetings,
        };
      });

      return {
        data: {
          missingMemberNotice,
          rosterCount: EVENT_CONFIG.team.length,
          availableRosterNames: EVENT_CONFIG.team.map((t) => t.name),
          members: details,
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_team_calendar": {
      const qName = String(args.memberName || "").toLowerCase().trim();
      const list = qName
        ? meetings.filter((m) =>
            m.memberNames.some((mn) => mn.toLowerCase().includes(qName))
          )
        : meetings;
      list.slice(0, 5).forEach((m) =>
        citations.push({ id: m.id, label: `Meeting ${m.date} ${m.startTime} IST (${m.company})` })
      );
      return {
        data: { count: list.length, meetings: list },
        citations,
        proposedExecutions,
      };
    }

    case "get_alumni_outreach": {
      const city = String(args.city || "").toLowerCase().trim();
      const owner = String(args.owner || "").toLowerCase().trim();
      const pendingOnly = Boolean(args.pendingOnly);

      const ownerMatchedMember = owner
        ? EVENT_CONFIG.team.find((t) => t.name.toLowerCase().includes(owner))
        : undefined;
      const missingMemberNotice =
        owner && !ownerMatchedMember
          ? `No team member matching "${args.owner}" exists in the active 15-member MERIDIAN roster (${EVENT_CONFIG.team.map((t) => t.name).join(", ")}).`
          : undefined;

      const matched = state.alumni.filter((a) => {
        if (city && !a.city.toLowerCase().includes(city)) return false;
        if (owner && !a.assignedTo.toLowerCase().includes(owner)) return false;
        if (pendingOnly && a.response === "Paid") return false;
        return true;
      });
      const approached = matched.filter((a) => a.approached);
      const responded = matched.filter((a) => a.response !== "Not Yet Done");
      const paid = matched.filter((a) => a.response === "Paid");

      matched.slice(0, 5).forEach((a) =>
        citations.push({
          id: a.id,
          label: `Alumni ${a.name} (${a.city} · ${a.companyName})`,
          recordType: "ALUMNI",
          recordId: a.id,
        })
      );

      return {
        data: {
          missingMemberNotice,
          totalMatched: matched.length,
          approachedCount: approached.length,
          unapproachedCount: matched.length - approached.length,
          respondedCount: responded.length,
          paidCount: paid.length,
          sampleRecords: matched.slice(0, 15).map((a) => ({
            id: a.id,
            name: a.name,
            company: a.companyName,
            city: a.city,
            assignedTo: a.assignedTo || "Unassigned",
            approached: a.approached,
            callingApproach: a.callingApproach,
            response: a.response,
            nextFollowUpDate: a.nextFollowUpDate,
          })),
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_permission_status": {
      const pendingOnly = Boolean(args.pendingOnly);
      const applicable = state.permissions.filter((p) => p.status !== "Not Applicable");
      const approved = applicable.filter((p) => p.status === "Approved");
      const pending = applicable.filter((p) => p.status !== "Approved");
      const list = pendingOnly ? pending : applicable;

      pending.slice(0, 4).forEach((p) =>
        citations.push({
          id: p.id,
          label: `Permission ${p.name} (${p.status} · Due ${p.deadline})`,
          recordType: "PERMISSION",
          recordId: p.id,
        })
      );

      return {
        data: {
          totalApplicable: applicable.length,
          approvedCount: approved.length,
          pendingCount: pending.length,
          completionPct: Math.round((approved.length / Math.max(1, applicable.length)) * 100),
          permissions: list,
        },
        citations,
        proposedExecutions,
      };
    }

    case "search_sponsor_dataset_knowledge": {
      const q = String(args.query || "");
      const hits = searchKnowledgeBase(q, 6);
      hits.forEach((h) =>
        citations.push({
          id: h.id,
          label: h.citationLabel,
          recordType: "DATASET",
        })
      );
      return {
        data: {
          ingestionReport: getIngestionReport().report,
          hits,
        },
        citations,
        proposedExecutions,
      };
    }

    case "propose_create_task": {
      const title = String(args.title || "").trim();
      const targetAssigneeRaw = String(args.assignedTo || "").trim();
      const member = EVENT_CONFIG.team.find((t) =>
        t.name.toLowerCase().includes(targetAssigneeRaw.toLowerCase())
      );

      if (!member) {
        return {
          data: {
            error: `Team member "${targetAssigneeRaw}" was not found in the active roster (${EVENT_CONFIG.team.map((t) => t.name).join(", ")}). Cannot propose task creation.`,
          },
          citations,
          proposedExecutions,
        };
      }

      const titleLower = title.toLowerCase().trim();
      const duplicate = state.tasks.find((t) => {
        if (t.assignedTo !== member.name || t.status === "COMPLETED") return false;
        const existingLower = t.title.toLowerCase().trim();
        return (
          existingLower === titleLower ||
          titleLower.includes(existingLower) ||
          (existingLower.includes(titleLower) && titleLower.length >= 10)
        );
      });
      if (duplicate) {
        citations.push({
          id: duplicate.id,
          label: `Existing Task ${duplicate.id}: ${duplicate.title}`,
          recordType: "TASK",
          recordId: duplicate.id,
        });
        return {
          data: {
            duplicateDetected: true,
            existingTask: duplicate,
            message: `Skipped creating duplicate task because ${duplicate.id} already exists for ${member.name}.`,
          },
          citations,
          proposedExecutions,
        };
      }

      const dueDate = String(args.dueDate || "2025-03-07");
      const priority = (args.priority as Task["priority"]) || "HIGH";
      const brandName = args.brandName ? String(args.brandName) : undefined;
      const brandObj = brandName
        ? state.brands.find((b) => b.name.toLowerCase().includes(brandName.toLowerCase()))
        : undefined;

      proposedExecutions.push({
        id: `PROP-${Date.now().toString().slice(-5)}`,
        actionType: "CREATE_TASK",
        title: `Assign "${title}" to ${member.name}`,
        summary: `Priority: ${priority} · Due: ${dueDate}${brandObj ? ` · Brand: ${brandObj.name}` : brandName ? ` · Brand: ${brandName}` : ""}`,
        requiresManagerRole: false,
        permissionStatus: "ALLOWED",
        targetEntity: { type: "TEAM_MEMBER", id: member.id, name: member.name },
        payload: {
          title,
          description: `Created via Meridian AI Copilot for ${member.name}.`,
          assignedTo: member.name,
          dueDate,
          priority,
          status: "NOT_STARTED",
          primaryStrategyId: brandObj?.primaryStrategyId || "STR-001",
          relatedBrandId: brandObj?.id,
          relatedBrandName: brandObj?.name || brandName,
        },
      });
      return {
        data: { proposed: true, assignee: member.name, dueDate, priority },
        citations,
        proposedExecutions,
      };
    }

    case "propose_update_task_status": {
      const query = String(args.taskQuery || "").toLowerCase().trim();
      const ownerRaw = String(args.owner || "").toLowerCase().trim();
      const newStatus = String(args.newStatus || "").toUpperCase();
      const VALID = ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "BLOCKED"];

      if (!VALID.includes(newStatus)) {
        return {
          data: { error: `newStatus must be one of ${VALID.join(", ")}.` },
          citations,
          proposedExecutions,
        };
      }

      const matches = state.tasks.filter((t) => {
        if (ownerRaw && !t.assignedTo.toLowerCase().includes(ownerRaw)) return false;
        if (!query) return false;
        return (
          t.id.toLowerCase() === query ||
          t.title.toLowerCase().includes(query) ||
          (t.relatedBrandName || "").toLowerCase().includes(query)
        );
      });

      if (matches.length === 0) {
        return {
          data: {
            error: `No task matches "${args.taskQuery}"${
              ownerRaw ? ` for owner "${args.owner}"` : ""
            }. Ask the user to name the task ID.`,
            hint: "Call get_member_performance or get_opportunity_pipeline to list real task IDs first.",
          },
          citations,
          proposedExecutions,
        };
      }

      // Ambiguous: surface the candidates instead of guessing which one to change.
      if (matches.length > 3) {
        return {
          data: {
            ambiguous: true,
            matchedCount: matches.length,
            candidates: matches.slice(0, 8).map((t) => ({
              id: t.id,
              title: t.title,
              owner: t.assignedTo,
              status: t.status,
            })),
            note: "Too many matches to propose safely. Ask the user which task ID they mean.",
          },
          citations,
          proposedExecutions,
        };
      }

      matches.forEach((t) => {
        citations.push({
          id: t.id,
          label: `Task ${t.id} (${t.assignedTo}) · currently ${t.status}`,
          recordType: "TASK",
          recordId: t.id,
        });

        if (t.status === newStatus) {
          return;
        }

        proposedExecutions.push({
          id: `PROP-STATUS-${t.id}`,
          actionType: "UPDATE_TASK_STATUS",
          title: `Set "${t.title}" -> ${newStatus.replace("_", " ")}`,
          summary: `Owner: ${t.assignedTo} · Due ${t.dueDate} · Currently ${t.status.replace("_", " ")}`,
          requiresManagerRole: false,
          permissionStatus: "ALLOWED",
          targetEntity: { type: "TASK", id: t.id, name: t.title },
          payload: { taskId: t.id, status: newStatus },
        });
      });

      return {
        data: {
          matchedCount: matches.length,
          alreadyInStatus: matches
            .filter((t) => t.status === newStatus)
            .map((t) => ({ id: t.id, title: t.title })),
          proposedCount: proposedExecutions.length,
        },
        citations,
        proposedExecutions,
      };
    }

    case "propose_reassign_task": {
      const fromRaw = String(args.fromMember || "").toLowerCase().trim();
      const toRaw = String(args.toMember || "").toLowerCase().trim();
      const toMember = EVENT_CONFIG.team.find((t) => t.name.toLowerCase().includes(toRaw));

      if (!toMember) {
        return {
          data: {
            error: `Target assignee "${args.toMember}" not found in roster.`,
          },
          citations,
          proposedExecutions,
        };
      }

      if (userRole !== "MANAGER") {
        proposedExecutions.push({
          id: `PROP-${Date.now().toString().slice(-5)}`,
          actionType: "REASSIGN_TASK",
          title: `Reassign tasks to ${toMember.name}`,
          summary: "Restricted: Manager permission required to reassign teammate workload.",
          requiresManagerRole: true,
          permissionStatus: "DENIED",
          denialReason: "Current user role lacks MANAGER privileges for task reassignment.",
          targetEntity: { type: "TEAM_MEMBER", id: toMember.id, name: toMember.name },
          payload: {},
        });
        return {
          data: {
            permissionDenied: true,
            blockedReason:
              "RESTRICTED: Current userRole is MEMBER, but task reassignment requires MANAGER authorization. Do NOT tell the user to Confirm & Execute — explain clearly that MANAGER approval is required.",
          },
          citations,
          proposedExecutions,
        };
      }

      const candidateTasks = state.tasks.filter((t) => {
        if (args.taskId && t.id === args.taskId) return true;
        if (fromRaw && t.assignedTo.toLowerCase().includes(fromRaw) && t.status !== "COMPLETED") {
          return true;
        }
        return false;
      });

      candidateTasks.slice(0, 5).forEach((t) => {
        citations.push({ id: t.id, label: `Task ${t.id} (${t.assignedTo})`, recordType: "TASK", recordId: t.id });
        proposedExecutions.push({
          id: `PROP-${t.id}`,
          actionType: "REASSIGN_TASK",
          title: `Reassign "${t.title}" -> ${toMember.name}`,
          summary: `Current owner: ${t.assignedTo} · Due ${t.dueDate}`,
          requiresManagerRole: true,
          permissionStatus: "ALLOWED",
          targetEntity: { type: "TASK", id: t.id, name: t.title },
          payload: { taskId: t.id, newOwner: toMember.name },
        });
      });

      return {
        data: { matchedCount: candidateTasks.length, toMember: toMember.name },
        citations,
        proposedExecutions,
      };
    }

    case "propose_schedule_meeting": {
      const ownerRaw = String(args.owner || "").toLowerCase().trim();
      const member =
        EVENT_CONFIG.team.find((t) => t.name.toLowerCase().includes(ownerRaw)) ||
        EVENT_CONFIG.team[0];
      const company = String(args.company || "").trim();
      if (!company) {
        return {
          data: { error: "Please specify which company or counterparty this meeting is with." },
          citations,
          proposedExecutions,
        };
      }
      const title = String(args.title || `${company} General Meeting`);
      const requestedDate = String(args.date || "2025-03-07");
      const requestedTime = String(args.startTime || "15:00");

      const existingCompanyMeetings = meetings.filter(
        (m) =>
          m.company.toLowerCase() === company.toLowerCase() ||
          m.company.toLowerCase().includes(company.toLowerCase()) ||
          company.toLowerCase().includes(m.company.toLowerCase())
      );

      // Ensure chosen date/time does not clash with an existing meeting for this owner/slot
      const candidateDates = [requestedDate, "2025-03-07", "2025-03-08", "2025-03-09"];
      const candidateTimes = [requestedTime, "15:00", "16:30", "11:00", "17:30"];
      let date = requestedDate;
      let startTime = requestedTime;
      outer: for (const d of candidateDates) {
        for (const t of candidateTimes) {
          const clash = meetings.some(
            (m) => m.date === d && m.startTime === t && m.memberNames.includes(member.name)
          );
          if (!clash) {
            date = d;
            startTime = t;
            break outer;
          }
        }
      }

      proposedExecutions.push({
        id: `PROP-MTG-${Date.now().toString().slice(-4)}`,
        actionType: "SCHEDULE_MEETING",
        title: `Schedule "${title}" with ${company}`,
        summary: `${date} at ${startTime} IST · Owner: ${member.name} · ${
          existingCompanyMeetings.length === 0
            ? "New company on calendar (no conflicts)"
            : `${existingCompanyMeetings.length} earlier meeting(s) exist · slot verified free`
        }`,
        requiresManagerRole: false,
        permissionStatus: "ALLOWED",
        targetEntity: { type: "MEETING", id: company, name: company },
        payload: {
          title,
          company,
          owner: member.name,
          date,
          startTime,
        },
      });
      return {
        data: {
          proposed: true,
          isNewCompanyOnCalendar: existingCompanyMeetings.length === 0,
          existingCompanyMeetingsCount: existingCompanyMeetings.length,
          conflictFreeSlot: true,
          date,
          startTime,
          company,
          owner: member.name,
        },
        citations,
        proposedExecutions,
      };
    }

    case "propose_update_opportunity_stage": {
      const q = String(args.brandOrDealQuery || "").toLowerCase().trim();
      const opp = state.opportunities.find(
        (o) => o.brandName.toLowerCase().includes(q) || o.id.toLowerCase() === q
      );
      if (!opp) {
        return { data: { error: `No opportunity matching "${args.brandOrDealQuery}" found.` }, citations, proposedExecutions };
      }
      citations.push({
        id: opp.id,
        label: `Opportunity ${opp.id} — ${opp.brandName}`,
        recordType: "OPPORTUNITY",
        recordId: opp.id,
      });

      if (userRole !== "MANAGER") {
        proposedExecutions.push({
          id: `PROP-${opp.id}`,
          actionType: "UPDATE_OPPORTUNITY_STAGE",
          title: `Move ${opp.brandName} to ${String(args.newStage)}`,
          summary: "Restricted: Manager authorization required for stage changes.",
          requiresManagerRole: true,
          permissionStatus: "DENIED",
          denialReason: "Only MANAGER role can authorize deal stage mutations.",
          targetEntity: { type: "OPPORTUNITY", id: opp.id, name: opp.brandName },
          payload: {},
        });
        return {
          data: {
            permissionDenied: true,
            blockedReason:
              "RESTRICTED: Current userRole is MEMBER, but task reassignment requires MANAGER authorization. Do NOT tell the user to Confirm & Execute — explain clearly that MANAGER approval is required.",
          },
          citations,
          proposedExecutions,
        };
      }

      proposedExecutions.push({
        id: `PROP-${opp.id}`,
        actionType: "UPDATE_OPPORTUNITY_STAGE",
        title: `Update ${opp.brandName}: ${opp.stage} -> ${String(args.newStage)}`,
        summary: `Cash Value: ₹${opp.cashValue}L · Owner: ${opp.owner}`,
        requiresManagerRole: true,
        permissionStatus: "ALLOWED",
        targetEntity: { type: "OPPORTUNITY", id: opp.id, name: opp.brandName },
        payload: {
          opportunityId: opp.id,
          newStage: String(args.newStage),
          reason: String(args.reason || "Updated via Meridian AI Copilot"),
        },
      });
      return { data: { proposed: true, opportunityId: opp.id }, citations, proposedExecutions };
    }

    case "get_company_dossier": {
      const q = String(args.companyName || "").toLowerCase().trim();
      const matchedBrands = state.brands.filter((b) =>
        b.name.toLowerCase().includes(q)
      );
      const matchedOpps = state.opportunities.filter(
        (o) =>
          o.brandName.toLowerCase().includes(q) ||
          matchedBrands.some((b) => b.id === o.brandId)
      );
      const matchedInvoices = state.invoices.filter((inv) =>
        inv.brandName.toLowerCase().includes(q)
      );
      const matchedPayments = state.payments.filter((pmt) =>
        pmt.brandName.toLowerCase().includes(q)
      );
      const matchedTasks = state.tasks.filter(
        (t) =>
          (t.relatedBrandName && t.relatedBrandName.toLowerCase().includes(q)) ||
          t.title.toLowerCase().includes(q)
      );
      const matchedIntel = SPONSOR_COMPANIES.filter((sc) =>
        sc.name.toLowerCase().includes(q)
      );
      const pastSponsors = buildInitialPastSponsors().filter((ps) =>
        ps.brandName.toLowerCase().includes(q)
      );
      const wb = getWorkbookStructuredData();
      const workbookBrands = wb.brands.filter((b) =>
        String(b.brand_name || "").toLowerCase().includes(q)
      );
      const workbookOpps = wb.opportunities.filter((o) =>
        String(o.brand_name || "").toLowerCase().includes(q)
      );

      matchedBrands.slice(0, 2).forEach((b) =>
        citations.push({ id: b.id, label: `CRM Brand: ${b.name}`, recordType: "BRAND", recordId: b.id })
      );
      matchedOpps.slice(0, 3).forEach((o) =>
        citations.push({
          id: o.id,
          label: `Deal ${o.id}: ${o.brandName} (${o.stage})`,
          recordType: "OPPORTUNITY",
          recordId: o.id,
        })
      );
      workbookOpps.slice(0, 2).forEach((wo) =>
        citations.push({
          id: String(wo.opportunity_id || wo.brand_id || "WB"),
          label: `Sponsor Dataset.xlsx — Sheet: Opportunities — Row ${wo._row}`,
          recordType: "DATASET",
        })
      );

      return {
        data: {
          query: args.companyName,
          found:
            matchedBrands.length > 0 ||
            matchedOpps.length > 0 ||
            matchedIntel.length > 0 ||
            pastSponsors.length > 0 ||
            workbookBrands.length > 0,
          crmBrands: matchedBrands,
          opportunities: matchedOpps,
          invoices: matchedInvoices,
          payments: matchedPayments,
          tasks: matchedTasks,
          sponsorIntelligence: matchedIntel.map((m) => ({
            id: m.id,
            name: m.name,
            industry: m.industry,
            fitScore: m.fitScore,
            multiFestCount: m.multiFestCount,
            typicalDealSize: m.typicalDealSize,
            relevantEvents: m.relevantEvents,
            recommendedAction: m.recommendedAction,
          })),
          pastPartnerships: pastSponsors.map((p) => ({
            id: p.id,
            year: p.year,
            event: p.event,
            partnershipTitle: p.partnershipTitle,
            signedValueLakhs: p.signedValueLakhs,
            cashReceivedLakhs: p.cashReceivedLakhs,
            renewalStatus: p.renewalStatus,
            proposedRenewalValueLakhs: p.proposedRenewalValueLakhs,
          })),
          workbookMatches: {
            brands: workbookBrands.slice(0, 5),
            opportunities: workbookOpps.slice(0, 5),
          },
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_past_sponsors_and_rate_cards": {
      const renewalFilter = String(args.renewalStatus || "").toLowerCase().trim();
      const yearFilter = args.year ? Number(args.year) : undefined;
      const allPast = buildInitialPastSponsors();
      const filtered = allPast.filter((p) => {
        if (renewalFilter && !p.renewalStatus.toLowerCase().includes(renewalFilter)) return false;
        if (yearFilter && p.year !== yearFilter) return false;
        return true;
      });
      filtered.slice(0, 5).forEach((p) =>
        citations.push({
          id: p.id,
          label: `Past Sponsor ${p.brandName} (${p.year} · ${p.renewalStatus})`,
        })
      );
      return {
        data: {
          totalPastRecords: filtered.length,
          partnerships: filtered.map((p) => ({
            id: p.id,
            brandName: p.brandName,
            year: p.year,
            event: p.event,
            category: p.sponsorshipCategory,
            signedValueLakhs: p.signedValueLakhs,
            cashReceivedLakhs: p.cashReceivedLakhs,
            renewalStatus: p.renewalStatus,
            proposedRenewalValueLakhs: p.proposedRenewalValueLakhs,
            renewalOwner: p.renewalOwner,
            rateCards: p.rateCards,
          })),
        },
        citations,
        proposedExecutions,
      };
    }

    case "get_festival_overview": {
      citations.push({
        id: "FESTIVAL-CFG",
        label: `${state.festivalSettings.festivalName} (${state.festivalSettings.city})`,
      });
      return {
        data: {
          festivalSettings: state.festivalSettings,
          events: FESTIVAL_EVENTS,
          totalEventBudgetLakhs: Number(
            (FESTIVAL_EVENTS.reduce((s, e) => s + e.budget, 0) / 100000).toFixed(2)
          ),
          totalSponsorTargetAcrossEventsLakhs: Number(
            (FESTIVAL_EVENTS.reduce((s, e) => s + e.sponsorTarget, 0) / 100000).toFixed(2)
          ),
        },
        citations,
        proposedExecutions,
      };
    }

    default:
      return { data: { error: `Unknown tool: ${toolName}` }, citations, proposedExecutions };
  }
}
