import { EVENT_CONFIG } from "./data";
import {
  AcquisitionStrategy,
  AlumniRecord,
  Brand,
  Invoice,
  Opportunity,
  Payment,
  Task,
} from "./types";

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export const COMMITTED_CASH_TARGET_LAKHS = 53.7;

export type ScenarioId = "BASE" | "TARGET" | "STRETCH";

export interface FinancialScenario {
  id: ScenarioId;
  label: string;
  deals: number;
  signedValueLakhs: number;
  modelledCashLakhs: number;
  presentationTargetLakhs: number;
  collectionAssumptionPct: number;
  acvLakhs: number;
}

export const FINANCE_SCENARIOS: FinancialScenario[] = [
  {
    id: "BASE",
    label: "Base",
    deals: 19,
    signedValueLakhs: 35.9,
    modelledCashLakhs: 35.9,
    presentationTargetLakhs: 35.9,
    collectionAssumptionPct: 100,
    acvLakhs: 1.89,
  },
  {
    id: "TARGET",
    label: "Target",
    deals: 27,
    signedValueLakhs: 57.7,
    modelledCashLakhs: 53.7,
    presentationTargetLakhs: 53.7,
    collectionAssumptionPct: 93,
    acvLakhs: 2.14,
  },
  {
    id: "STRETCH",
    label: "Stretch",
    deals: 32,
    signedValueLakhs: 69.3,
    modelledCashLakhs: 61.7,
    presentationTargetLakhs: 61.7,
    collectionAssumptionPct: 89,
    acvLakhs: 2.17,
  },
];

export interface HistoricalChannelEvidenceRow {
  channel: string;
  attempts: number;
  opps: number;
  won: number;
  cashConfirmedLabel: string;
}

export const HISTORICAL_CHANNEL_EVIDENCE: HistoricalChannelEvidenceRow[] = [
  {
    channel: "Relationship-led",
    attempts: 48,
    opps: 25,
    won: 24,
    cashConfirmedLabel: "₹20.0L cash-type",
  },
  {
    channel: "Cold outbound",
    attempts: 278,
    opps: 23,
    won: 0,
    cashConfirmedLabel: "₹0 confirmed",
  },
  {
    channel: "Reactivation",
    attempts: 44,
    opps: 10,
    won: 0,
    cashConfirmedLabel: "₹0 confirmed",
  },
];

export interface FundingChannelRow {
  id: string;
  source: string;
  targetLakhs: number;
  committedLakhs: number;
  invoicedLakhs: number;
  collectedLakhs: number;
  outstandingLakhs: number;
  remainingLakhs: number;
  owner: string;
  status: "Active" | "In Progress" | "Not Recorded";
  note: string;
}

export function buildFundingChannels(
  signedCashLakhs: number,
  invoicedLakhs: number,
  reconciledCashLakhs: number,
  outstandingLakhs: number,
  alumni: AlumniRecord[],
  extraChannels: Record<string, { committed: number; invoiced: number; collected: number }>
): FundingChannelRow[] {
  const alumniCommittedLakhs = round2(
    alumni.reduce((s, a) => s + a.agreedAmount, 0) / 100000
  );
  const alumniCollectedLakhs = round2(
    alumni.reduce((s, a) => s + a.amountReceived, 0) / 100000
  );
  const alumniOutstandingLakhs = Math.max(0, round2(alumniCommittedLakhs - alumniCollectedLakhs));

  const inst = extraChannels.INSTITUTE || { committed: 0, invoiced: 0, collected: 0 };
  const stalls = extraChannels.STALLS || { committed: 0, invoiced: 0, collected: 0 };
  const other = extraChannels.OTHER || { committed: 0, invoiced: 0, collected: 0 };
  const addl = extraChannels.ADDITIONAL || { committed: 0, invoiced: 0, collected: 0 };

  const makeRow = (
    id: string,
    source: string,
    target: number,
    committed: number,
    invoiced: number,
    collected: number,
    outstanding: number,
    owner: string,
    note: string
  ): FundingChannelRow => ({
    id,
    source,
    targetLakhs: target,
    committedLakhs: round2(committed),
    invoicedLakhs: round2(invoiced),
    collectedLakhs: round2(collected),
    outstandingLakhs: round2(outstanding),
    remainingLakhs: Math.max(0, round2(target - collected)),
    owner,
    status: collected > 0 || committed > 0 ? "Active" : "Not Recorded",
    note,
  });

  return [
    makeRow(
      "CORP",
      "Corporate Sponsorship (₹50L Commit)",
      50.0,
      signedCashLakhs,
      invoicedLakhs,
      reconciledCashLakhs,
      outstandingLakhs,
      "Ananya Sharma",
      "Primary corporate sponsorship cash commitment"
    ),
    makeRow(
      "ALUMNI",
      "Alumni Contributions",
      20.0,
      alumniCommittedLakhs,
      alumniCommittedLakhs,
      alumniCollectedLakhs,
      alumniOutstandingLakhs,
      "Siddharth Bose",
      "Synced live from Alumni Network receipts"
    ),
    makeRow(
      "INSTITUTE",
      "Institute Funding",
      15.0,
      inst.committed,
      inst.invoiced,
      inst.collected,
      Math.max(0, inst.committed - inst.collected),
      "Pradyumna Sakinala",
      inst.committed > 0 ? "Logged institute grant" : "Not Recorded"
    ),
    makeRow(
      "STALLS",
      "Stalls & Commercial Participation",
      10.0,
      stalls.committed,
      stalls.invoiced,
      stalls.collected,
      Math.max(0, stalls.committed - stalls.collected),
      "Aditya Joshi",
      stalls.committed > 0 ? "Logged stall fees" : "Not Recorded"
    ),
    makeRow(
      "OTHER",
      "Other Commercial",
      5.0,
      other.committed,
      other.invoiced,
      other.collected,
      Math.max(0, other.committed - other.collected),
      "Sneha Patel",
      other.committed > 0 ? "Logged commercial receipts" : "Not Recorded"
    ),
    makeRow(
      "ADDITIONAL",
      "Additional Commercial Activities",
      25.0,
      addl.committed,
      addl.invoiced,
      addl.collected,
      Math.max(0, addl.committed - addl.collected),
      "Pradyumna Sakinala",
      addl.committed > 0 ? "Logged activity revenue" : "Not Recorded"
    ),
  ];
}

export interface StrategyFinancialMetrics {
  id: string;
  shortId: string;
  name: string;
  type: "SOURCING" | "MULTIPLIER";
  modelledAllocationLakhs: number;
  actualSignedCashLakhs: number;
  actualCollectedCashLakhs: number;
  openPipelineLakhs: number;
  lostValueLakhs: number;
  signedDealsCount: number;
  totalOppsCount: number;
  collectionRatePct: number;
  tasksTotal: number;
  tasksCompleted: number;
  responsibleOwner: string;
  note: string;
}

export function computeStrategyMetrics(
  strategies: AcquisitionStrategy[],
  opportunities: Opportunity[],
  payments: Payment[],
  tasks: Task[]
): StrategyFinancialMetrics[] {
  const reconciledByBrand = new Map<string, number>();
  payments
    .filter((p) => p.reconciliationStatus === "RECONCILED")
    .forEach((p) => {
      reconciledByBrand.set(p.brandId, (reconciledByBrand.get(p.brandId) || 0) + p.amountReceived);
    });

  // Allocate each brand's reconciled cash strictly once to its signed opportunity's primaryStrategyId
  const collectedByStrategy = new Map<string, number>();
  const signedByBrand = new Map<string, Opportunity[]>();
  opportunities
    .filter((o) => o.stage === "Signed / Confirmed" && o.status === "WON")
    .forEach((o) => {
      signedByBrand.set(o.brandId, [...(signedByBrand.get(o.brandId) || []), o]);
    });

  signedByBrand.forEach((opps, brandId) => {
    const brandCollected = reconciledByBrand.get(brandId) || 0;
    const totalSigned = opps.reduce((s, o) => s + o.cashValue, 0);
    opps.forEach((o) => {
      const share = totalSigned > 0 ? (o.cashValue / totalSigned) * brandCollected : 0;
      collectedByStrategy.set(
        o.primaryStrategyId,
        (collectedByStrategy.get(o.primaryStrategyId) || 0) + share
      );
    });
  });

  return strategies.map((s) => {
    const stratOpps = opportunities.filter((o) => o.primaryStrategyId === s.id);
    const signedOpps = stratOpps.filter(
      (o) => o.stage === "Signed / Confirmed" && o.status === "WON"
    );
    const openOpps = stratOpps.filter((o) => o.status === "OPEN");
    const lostOpps = stratOpps.filter((o) => o.status === "LOST" || o.status === "WITHDRAWN");

    const signedCash = round2(signedOpps.reduce((sum, o) => sum + o.cashValue, 0));
    const collectedCash = round2(collectedByStrategy.get(s.id) || 0);
    const openPipe = round2(openOpps.reduce((sum, o) => sum + o.cashValue, 0));
    const lostVal = round2(lostOpps.reduce((sum, o) => sum + o.cashValue, 0));

    const stratTasks = tasks.filter((t) => t.primaryStrategyId === s.id);
    const doneTasks = stratTasks.filter((t) => t.status === "COMPLETED");

    return {
      id: s.id,
      shortId: s.id.replace("STR-00", "STR-"),
      name: s.name,
      type: s.type,
      modelledAllocationLakhs: s.revenueTarget,
      actualSignedCashLakhs: signedCash,
      actualCollectedCashLakhs: collectedCash,
      openPipelineLakhs: openPipe,
      lostValueLakhs: lostVal,
      signedDealsCount: signedOpps.length,
      totalOppsCount: stratOpps.length,
      collectionRatePct: signedCash > 0 ? Math.round((collectedCash / signedCash) * 100) : 0,
      tasksTotal: stratTasks.length,
      tasksCompleted: doneTasks.length,
      responsibleOwner: s.responsibleOwner,
      note:
        s.type === "MULTIPLIER"
          ? s.id === "STR-002"
            ? "Multiplier (non-additive): improves pre-fest cash conversion."
            : "Multiplier (non-additive): uplifts ACV across deals."
          : s.id === "STR-003"
          ? "Sourcing allocation (40% renewal planning assumption)."
          : s.id === "STR-005"
          ? "Sourcing allocation (feeder only; 0 historical cold-only wins)."
          : "Sourcing allocation (core relationship pipeline).",
    };
  });
}

export interface PaymentRiskRow {
  id: string;
  brandId: string;
  brandName: string;
  opportunityId: string;
  dealName: string;
  amountLakhs: number;
  dueDate: string;
  owner: string;
  nextAction: string;
  riskTag: "Overdue" | "Due Soon" | "Awaiting Bank Ref" | "Missing Invoice" | "On Track";
  invoiceId?: string;
  pendingPaymentId?: string;
}

export function buildPaymentRiskQueue(
  opportunities: Opportunity[],
  invoices: Invoice[],
  payments: Payment[]
): PaymentRiskRow[] {
  const rows: PaymentRiskRow[] = [];

  // 1. Payments recorded but awaiting bank reconciliation
  payments
    .filter((p) => p.reconciliationStatus !== "RECONCILED")
    .forEach((p) => {
      rows.push({
        id: `RISK-${p.id}`,
        brandId: p.brandId,
        brandName: p.brandName,
        opportunityId: p.invoiceId,
        dealName: `Receipt ${p.referenceNumber}`,
        amountLakhs: p.amountReceived,
        dueDate: p.paymentDate,
        owner: p.verifiedBy || "Sneha Patel",
        nextAction: "Verify bank reference to mark reconciled",
        riskTag: "Awaiting Bank Ref",
        invoiceId: p.invoiceId,
        pendingPaymentId: p.id,
      });
    });

  // 2. Open / unpaid invoices
  invoices
    .filter((inv) => inv.outstandingBalance > 0 && inv.status !== "CANCELLED")
    .forEach((inv) => {
      const dueTs = new Date(inv.dueDate).getTime();
      const refNow = new Date("2025-02-28").getTime();
      const daysDiff = Math.round((dueTs - refNow) / 86400000);
      const riskTag: PaymentRiskRow["riskTag"] =
        inv.status === "OVERDUE" || daysDiff < 0
          ? "Overdue"
          : daysDiff <= 14
          ? "Due Soon"
          : "On Track";
      rows.push({
        id: `RISK-${inv.id}`,
        brandId: inv.brandId,
        brandName: inv.brandName,
        opportunityId: inv.contractId,
        dealName: `Invoice ${inv.id}`,
        amountLakhs: inv.outstandingBalance,
        dueDate: inv.dueDate,
        owner: "Sneha Patel",
        nextAction: "Collect balance & record receipt",
        riskTag,
        invoiceId: inv.id,
      });
    });

  // 3. Signed cash opportunities without any invoice issued
  const invoicedBrands = new Set(invoices.map((i) => i.brandId));
  opportunities
    .filter(
      (o) =>
        o.stage === "Signed / Confirmed" &&
        o.cashValue > 0 &&
        !invoicedBrands.has(o.brandId)
    )
    .forEach((o) => {
      rows.push({
        id: `RISK-NOINV-${o.id}`,
        brandId: o.brandId,
        brandName: o.brandName,
        opportunityId: o.id,
        dealName: o.dealName,
        amountLakhs: o.cashValue,
        dueDate: o.expectedCloseDate,
        owner: o.owner,
        nextAction: "Issue 50% advance invoice",
        riskTag: "Missing Invoice",
      });
    });

  return rows;
}

export type MeetingType =
  | "Sponsor Call"
  | "Sponsor Meeting"
  | "Proposal Review"
  | "Internal Team Meeting"
  | "Alumni Introduction"
  | "Negotiation"
  | "Payment Follow-up"
  | "Procurement Discussion";

export interface TeamMeeting {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h IST)
  endTime: string; // HH:MM (24h IST)
  memberNames: string[];
  externalContact: string;
  company: string;
  opportunityId?: string;
  strategyId: string;
  meetingType: MeetingType;
  locationOrLink: string;
  status: "Scheduled" | "Completed" | "Needs Prep";
}

export const INITIAL_TEAM_MEETINGS: TeamMeeting[] = [
  {
    id: "MTG-001",
    title: "Zepto Milestone 2 Balance & Stall Sign-Off",
    date: "2025-03-03",
    startTime: "11:00",
    endTime: "11:45",
    memberNames: ["Ananya Sharma", "Sneha Patel"],
    externalContact: "Rishabh Malhotra",
    company: "Zepto Quick Commerce",
    opportunityId: "OP-001",
    strategyId: "STR-002",
    meetingType: "Payment Follow-up",
    locationOrLink: "Google Meet · IST",
    status: "Scheduled",
  },
  {
    id: "MTG-002",
    title: "CRED Pro-Night T-14 Balance Alignment",
    date: "2025-03-03",
    startTime: "15:00",
    endTime: "15:45",
    memberNames: ["Ananya Sharma", "Pradyumna Sakinala"],
    externalContact: "Tarun Chawla",
    company: "CRED",
    opportunityId: "OP-002",
    strategyId: "STR-001",
    meetingType: "Sponsor Meeting",
    locationOrLink: "Indiranagar Office / Meet",
    status: "Scheduled",
  },
  {
    id: "MTG-003",
    title: "Swiggy Dineout Renewal Rate Card Review",
    date: "2025-03-04",
    startTime: "11:30",
    endTime: "12:15",
    memberNames: ["Rohan Varma"],
    externalContact: "Partnerships Lead",
    company: "Swiggy Dineout",
    strategyId: "STR-003",
    meetingType: "Proposal Review",
    locationOrLink: "Zoom · IST",
    status: "Needs Prep",
  },
  {
    id: "MTG-004",
    title: "Razorpay / Scaler Tech Summit Package Negotiation",
    date: "2025-03-04",
    startTime: "16:00",
    endTime: "16:45",
    memberNames: ["Kavya Menon", "Pradyumna Sakinala"],
    externalContact: "Abhinav Tandon",
    company: "Scaler Academy",
    strategyId: "STR-004",
    meetingType: "Negotiation",
    locationOrLink: "Google Meet · IST",
    status: "Scheduled",
  },
  {
    id: "MTG-005",
    title: "Bengaluru & Mumbai Alumni Referral Weekly Sync",
    date: "2025-03-05",
    startTime: "10:30",
    endTime: "11:15",
    memberNames: ["Siddharth Bose", "Meera Deshmukh", "Arjun Nair", "Neha Kapoor"],
    externalContact: "Internal Pod",
    company: "MERIDIAN Alumni Pod",
    strategyId: "STR-001",
    meetingType: "Internal Team Meeting",
    locationOrLink: "War Room / Meet",
    status: "Scheduled",
  },
  {
    id: "MTG-006",
    title: "Cold Feeder Research & Target Dossier Triage",
    date: "2025-03-05",
    startTime: "14:00",
    endTime: "14:45",
    memberNames: ["Vikram Das", "Karthik Reddy", "Ishita Chatterjee", "Devansh Gupta"],
    externalContact: "Internal Pod",
    company: "Research & Cold Pod",
    strategyId: "STR-005",
    meetingType: "Internal Team Meeting",
    locationOrLink: "Google Meet · IST",
    status: "Scheduled",
  },
  {
    id: "MTG-007",
    title: "Collections, Invoices & Booth Fulfilment Review",
    date: "2025-03-06",
    startTime: "12:00",
    endTime: "12:45",
    memberNames: ["Sneha Patel", "Pooja Krishnan", "Aditya Joshi"],
    externalContact: "Internal Pod",
    company: "Collections & Ops Pod",
    strategyId: "STR-002",
    meetingType: "Procurement Discussion",
    locationOrLink: "Campus Ops Room",
    status: "Scheduled",
  },
];

export function detectMeetingConflicts(meetings: TeamMeeting[]): Set<string> {
  const conflicts = new Set<string>();
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  for (let i = 0; i < meetings.length; i++) {
    for (let j = i + 1; j < meetings.length; j++) {
      const a = meetings[i];
      const b = meetings[j];
      if (a.date !== b.date) continue;
      const sharedMember = a.memberNames.some((m) => b.memberNames.includes(m));
      if (!sharedMember) continue;
      const aStart = toMin(a.startTime);
      const aEnd = toMin(a.endTime);
      const bStart = toMin(b.startTime);
      const bEnd = toMin(b.endTime);
      if (aStart < bEnd && bStart < aEnd) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

export interface TeamMemberMetrics {
  id: string;
  name: string;
  role: string;
  pod: string;
  assignedStrategy: string;
  regions: string[];
  openTasks: number;
  completedTasks: number;
  overdueTasks: number;
  activeDeals: number;
  attributedSignedLakhs: number;
  cashCollectedLakhs: number;
  nextMeetingLabel: string;
  workloadPct: number;
  status: "Active" | "Overloaded" | "Available";
}

export function computeAllTeamMetrics(
  tasks: Task[],
  opportunities: Opportunity[],
  payments: Payment[],
  meetings: TeamMeeting[]
): TeamMemberMetrics[] {
  const refDate = "2025-03-03";
  const reconciledByBrand = new Map<string, number>();
  payments
    .filter((p) => p.reconciliationStatus === "RECONCILED")
    .forEach((p) => {
      reconciledByBrand.set(p.brandId, (reconciledByBrand.get(p.brandId) || 0) + p.amountReceived);
    });

  // Attribute each brand's reconciled cash proportionally to its signed deals (never double-counted globally)
  const collectedByOwner = new Map<string, number>();
  const signedByBrand = new Map<string, Opportunity[]>();
  opportunities
    .filter((o) => o.stage === "Signed / Confirmed" && o.status === "WON")
    .forEach((o) => {
      signedByBrand.set(o.brandId, [...(signedByBrand.get(o.brandId) || []), o]);
    });

  signedByBrand.forEach((opps, brandId) => {
    const brandCollected = reconciledByBrand.get(brandId) || 0;
    const totalSigned = opps.reduce((s, o) => s + o.cashValue, 0);
    opps.forEach((o) => {
      const share = totalSigned > 0 ? (o.cashValue / totalSigned) * brandCollected : 0;
      collectedByOwner.set(o.owner, (collectedByOwner.get(o.owner) || 0) + share);
    });
  });

  const podToStrategy: Record<string, string> = {
    Leadership: "STR-004",
    Relationship: "STR-001",
    "Alumni Outreach": "STR-001",
    "Research & Cold": "STR-005",
    "Collections & Ops": "STR-002",
  };

  return EVENT_CONFIG.team.map((member) => {
    const myTasks = tasks.filter((t) => t.assignedTo === member.name);
    const openTasks = myTasks.filter((t) => t.status !== "COMPLETED");
    const completedTasks = myTasks.filter((t) => t.status === "COMPLETED");
    const overdueTasks = openTasks.filter((t) => t.dueDate < refDate);

    const myOpps = opportunities.filter((o) => o.owner === member.name);
    const activeDeals = myOpps.filter((o) => o.status === "OPEN").length;
    const signedLakhs = round2(
      myOpps
        .filter((o) => o.stage === "Signed / Confirmed" && o.status === "WON")
        .reduce((s, o) => s + o.cashValue, 0)
    );
    const collectedLakhs = round2(collectedByOwner.get(member.name) || 0);

    const myMeetings = meetings
      .filter((m) => m.memberNames.includes(member.name))
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    const nextMeeting = myMeetings[0]
      ? `${myMeetings[0].date.slice(5)} · ${myMeetings[0].startTime} IST`
      : "No meeting";

    const workloadPct = Math.min(
      100,
      Math.round(((openTasks.length * 4 + activeDeals * 5) / Math.max(1, member.weeklyCapacityHours)) * 100)
    );
    const status: TeamMemberMetrics["status"] =
      workloadPct >= 85 || overdueTasks.length >= 2
        ? "Overloaded"
        : openTasks.length > 0 || activeDeals > 0
        ? "Active"
        : "Available";

    const assignedStrategy =
      member.name === "Rohan Varma" ? "STR-003" : podToStrategy[member.pod] || "STR-001";

    return {
      id: member.id,
      name: member.name,
      role: member.role,
      pod: member.pod,
      assignedStrategy,
      regions: member.assignedCities || [],
      openTasks: openTasks.length,
      completedTasks: completedTasks.length,
      overdueTasks: overdueTasks.length,
      activeDeals,
      attributedSignedLakhs: signedLakhs,
      cashCollectedLakhs: collectedLakhs,
      nextMeetingLabel: nextMeeting,
      workloadPct,
      status,
    };
  });
}

export const QUICK_TASK_TEMPLATES = [
  "Sponsor follow-up",
  "Proposal preparation",
  "Alumni introduction",
  "Cold research",
  "Renewal discussion",
  "Contract documentation",
  "Invoice follow-up",
  "Payment collection",
  "Event deliverable confirmation",
  "Sponsor activation",
];

export const HISTORICAL_COHORTS = [
  {
    cohort: "Relationship-led",
    attempts: 48,
    uniqueOpps: 25,
    confirmedWins: 24,
    confirmedCash: 20.0,
    inKindValue: 2.4,
    openPipeline: 0.0,
    lostValue: 0.3,
    conversionPct: 96.0,
  },
  {
    cohort: "Cold outbound",
    attempts: 278,
    uniqueOpps: 23,
    confirmedWins: 0,
    confirmedCash: 0.0,
    inKindValue: 0.0,
    openPipeline: 10.2,
    lostValue: 5.8,
    conversionPct: 0.0,
  },
  {
    cohort: "Reactivation",
    attempts: 44,
    uniqueOpps: 10,
    confirmedWins: 0,
    confirmedCash: 0.0,
    inKindValue: 0.0,
    openPipeline: 4.2,
    lostValue: 2.5,
    conversionPct: 0.0,
  },
];
