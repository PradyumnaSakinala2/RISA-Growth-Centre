"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Plus,
  Search,
  Unlock,
  UserCheck,
  Users,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { EVENT_CONFIG } from "@/lib/data";
import { Modal } from "@/components/ui/Modal";
import { CompanyComboInput } from "@/components/ui/CompanyComboInput";
import { Payment, Task } from "@/lib/types";
import {
  buildPaymentRiskQueue,
  COMMITTED_CASH_TARGET_LAKHS,
  computeAllTeamMetrics,
  computeStrategyMetrics,
  detectMeetingConflicts,
  FINANCE_SCENARIOS,
  HISTORICAL_CHANNEL_EVIDENCE,
  INITIAL_TEAM_MEETINGS,
  MeetingType,
  PaymentRiskRow,
  QUICK_TASK_TEMPLATES,
  round2,
  ScenarioId,
  TeamMeeting,
  TeamMemberMetrics,
} from "@/lib/financeAndTeamModel";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatHumanDate(isoDate: string): string {
  const dt = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function buildMonthCells(year: number, monthIndex: number): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<string | null> = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mStr = String(monthIndex + 1).padStart(2, "0");
    const dStr = String(d).padStart(2, "0");
    cells.push(`${year}-${mStr}-${dStr}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function formatPaymentQueueSubtitle(row: PaymentRiskRow): string {
  if (row.pendingPaymentId) {
    return `Awaiting bank verification · ${row.dueDate}`;
  }
  if (row.invoiceId) {
    return `Receivable balance · Due ${row.dueDate}`;
  }
  return `Signed agreement · Issue invoice`;
}

export function FinanceAndTeamOperations() {
  const {
    strategies,
    opportunities,
    brands,
    tasks,
    invoices,
    payments,
    getMetrics,
    createBrand,
    createTask,
    updateTaskStatus,
    reassignTask,
    createInvoice,
    recordPayment,
    reconcilePayment,
    setSelectedRecord,
    setCurrentWorkspace,
    deepLinkParams,
    setDeepLinkParams,
  } = useStore();

  const metrics = getMetrics();

  // Persistent state for Team Calendar, Locked Dates, Member Notes
  const [meetings, setMeetings] = useState<TeamMeeting[]>(INITIAL_TEAM_MEETINGS);
  const [lockedDates, setLockedDates] = useState<string[]>(() =>
    Array.from(new Set(INITIAL_TEAM_MEETINGS.map((m) => m.date)))
  );
  const [memberNotes, setMemberNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("meridian-finance-team-v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.meetings)) setMeetings(parsed.meetings);
        if (Array.isArray(parsed.lockedDates)) setLockedDates(parsed.lockedDates);
        if (parsed.memberNotes) setMemberNotes(parsed.memberNotes);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "meridian-finance-team-v2",
        JSON.stringify({ meetings, lockedDates, memberNotes })
      );
    } catch {
      // ignore storage errors
    }
  }, [meetings, lockedDates, memberNotes]);

  const lockedDateSet = useMemo(() => {
    const s = new Set(lockedDates);
    meetings.forEach((m) => s.add(m.date));
    return s;
  }, [lockedDates, meetings]);

  const strategyNameMap = useMemo(() => {
    const map = new Map<string, string>();
    strategies.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [strategies]);

  // Active Navigation & Scenarios
  const [activeScenarioId, setActiveScenarioId] = useState<ScenarioId>("TARGET");
  const [teamRightTab, setTeamRightTab] = useState<"CALENDAR" | "TASKS" | "PERFORMANCE">(
    "CALENDAR"
  );

  // Real Calendar Month Navigation & Selected Date Popup State
  const [calMonth, setCalMonth] = useState<{ year: number; monthIndex: number }>({
    year: 2025,
    monthIndex: 2,
  });
  const [calMemberFilter, setCalMemberFilter] = useState("ALL");
  const [selectedDateModal, setSelectedDateModal] = useState<string | null>(null);

  // Tasks Queue Controls
  const [taskSearch, setTaskSearch] = useState("");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState("ALL");
  const [taskStatusFilter, setTaskStatusFilter] = useState("ALL");
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [bulkAssignee, setBulkAssignee] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");

  // Modals
  const [kpiDrilldown, setKpiDrilldown] = useState<string | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [isRecordReceiptOpen, setIsRecordReceiptOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isReconcileModalOpen, setIsReconcileModalOpen] = useState<string | null>(null);
  const [isScheduleMeetingOpen, setIsScheduleMeetingOpen] = useState(false);
  const [isAlertsModalOpen, setIsAlertsModalOpen] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Honor Home -> Finance & Team Operations deep-links
  useEffect(() => {
    if (!deepLinkParams || Object.keys(deepLinkParams).length === 0) return;
    if (deepLinkParams.fin) {
      if (deepLinkParams.fin === "RECEIPT") {
        setIsRecordReceiptOpen(true);
      } else if (deepLinkParams.fin === "ALERTS") {
        setIsAlertsModalOpen(true);
      } else if (
        ["COMMIT", "SIGNED", "INVOICED", "COLLECTED", "OUTSTANDING", "INKIND"].includes(
          deepLinkParams.fin
        )
      ) {
        setKpiDrilldown(deepLinkParams.fin);
      }
    }
    if (deepLinkParams.team) {
      if (
        deepLinkParams.team === "CALENDAR" ||
        deepLinkParams.team === "TASKS" ||
        deepLinkParams.team === "PERFORMANCE"
      ) {
        setTeamRightTab(deepLinkParams.team);
      }
    }
    setDeepLinkParams({});
  }, [deepLinkParams, setDeepLinkParams]);

  // Receipt Form (supports BOTH existing invoice AND manual company entry)
  const [recMode, setRecMode] = useState<"INVOICE" | "MANUAL">("INVOICE");
  const [recInvoiceId, setRecInvoiceId] = useState(invoices[0]?.id || "");
  const [recCompanyName, setRecCompanyName] = useState("");
  const [recCompanyBrandId, setRecCompanyBrandId] = useState<string | undefined>(undefined);
  const [recAmount, setRecAmount] = useState(1.0);
  const [recMethod, setRecMethod] = useState<Payment["paymentMethod"]>("NEFT");
  const [recRef, setRecRef] = useState("");
  const [recMarkReconciled, setRecMarkReconciled] = useState(false);

  // Invoice Form (supports ALL companies + manual company entry)
  const [invCompanyName, setInvCompanyName] = useState(brands[0]?.name || "Zepto Quick Commerce");
  const [invBrandId, setInvBrandId] = useState<string | undefined>(brands[0]?.id || "BRD-001");
  const [invAmount, setInvAmount] = useState(1.5);
  const [invDueDate, setInvDueDate] = useState("2025-03-14");

  // Reconcile Bank Ref Form
  const [bankRefInput, setBankRefInput] = useState("");

  // Task Allocation Form
  const [delTitle, setDelTitle] = useState("");
  const [delDesc, setDelDesc] = useState("");
  const [delAssignee, setDelAssignee] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [delPriority, setDelPriority] = useState<Task["priority"]>("HIGH");
  const [delDueDate, setDelDueDate] = useState("2025-03-06");
  const [delOppId, setDelOppId] = useState("");
  const [delCustomCompany, setDelCustomCompany] = useState("");
  const [delStrategy, setDelStrategy] = useState("STR-001");
  const [delAddCalTime, setDelAddCalTime] = useState("");

  // Schedule Meeting Form
  const [mtgTitle, setMtgTitle] = useState("");
  const [mtgDate, setMtgDate] = useState("2025-03-05");
  const [mtgStart, setMtgStart] = useState("15:00");
  const [mtgEnd, setMtgEnd] = useState("15:45");
  const [mtgMember, setMtgMember] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [mtgCompany, setMtgCompany] = useState("CRED");
  const [mtgContact, setMtgContact] = useState("Tarun Chawla");
  const [mtgType, setMtgType] = useState<MeetingType>("Sponsor Meeting");
  const [mtgLocation, setMtgLocation] = useState("Google Meet · IST");

  // Helper: Resolve or auto-create a brand when typing any manual company name
  const ensureBrandId = (companyName: string, knownId?: string): { id: string; name: string } => {
    const trimmed = companyName.trim() || "Sponsor Partner";
    if (knownId) {
      const existing = brands.find((b) => b.id === knownId);
      if (existing) return { id: existing.id, name: existing.name };
    }
    const byName = brands.find((b) => b.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (byName) return { id: byName.id, name: byName.name };

    const created = createBrand({
      name: trimmed,
      domain: `${trimmed.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
      industry: "Corporate Partner",
      category: "Event Sponsor",
      location: "Bengaluru",
      fitScore: 78,
      fitRationale: "Added directly via Finance & Operations.",
      primaryStrategyId: "STR-001",
      relationshipOwner: delAssignee,
      status: "ENGAGED",
      provenance: "VERIFIED",
    });
    return { id: created.id, name: created.name };
  };

  // Core Computations
  const activeScenario = useMemo(
    () => FINANCE_SCENARIOS.find((s) => s.id === activeScenarioId) || FINANCE_SCENARIOS[1],
    [activeScenarioId]
  );

  const totalInvoicedLakhs = useMemo(
    () => round2(invoices.reduce((s, i) => s + i.amount, 0)),
    [invoices]
  );

  const commitmentAttainmentPct = useMemo(
    () =>
      round2((metrics.reconciledCashCollected / COMMITTED_CASH_TARGET_LAKHS) * 100),
    [metrics.reconciledCashCollected]
  );

  const remainingGapLakhs = useMemo(
    () => Math.max(0, round2(COMMITTED_CASH_TARGET_LAKHS - metrics.reconciledCashCollected)),
    [metrics.reconciledCashCollected]
  );

  const strategyMetrics = useMemo(
    () => computeStrategyMetrics(strategies, opportunities, payments, tasks),
    [strategies, opportunities, payments, tasks]
  );

  const sourcingTotalLakhs = useMemo(
    () =>
      round2(
        strategyMetrics
          .filter((s) => s.type === "SOURCING")
          .reduce((sum, s) => sum + s.modelledAllocationLakhs, 0)
      ),
    [strategyMetrics]
  );

  const paymentRiskQueue = useMemo(
    () => buildPaymentRiskQueue(opportunities, invoices, payments),
    [opportunities, invoices, payments]
  );

  const teamMetrics = useMemo(
    () => computeAllTeamMetrics(tasks, opportunities, payments, meetings),
    [tasks, opportunities, payments, meetings]
  );

  const meetingConflicts = useMemo(() => detectMeetingConflicts(meetings), [meetings]);

  const filteredMeetings = useMemo(() => {
    return meetings
      .filter((m) => {
        if (calMemberFilter !== "ALL" && !m.memberNames.includes(calMemberFilter)) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [meetings, calMemberFilter]);

  const meetingsByDate = useMemo(() => {
    const map = new Map<string, TeamMeeting[]>();
    filteredMeetings.forEach((m) => {
      const existing = map.get(m.date) || [];
      existing.push(m);
      map.set(m.date, existing);
    });
    return map;
  }, [filteredMeetings]);

  const calendarCells = useMemo(
    () => buildMonthCells(calMonth.year, calMonth.monthIndex),
    [calMonth]
  );

  const calMonthTitle = useMemo(() => {
    const d = new Date(calMonth.year, calMonth.monthIndex, 1);
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [calMonth]);

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return tasks.filter((t) => {
      if (taskPriorityFilter !== "ALL" && t.priority !== taskPriorityFilter) return false;
      if (taskStatusFilter !== "ALL" && t.status !== taskStatusFilter) return false;
      if (q) {
        const hit =
          t.title.toLowerCase().includes(q) ||
          t.assignedTo.toLowerCase().includes(q) ||
          (t.relatedBrandName || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tasks, taskSearch, taskPriorityFilter, taskStatusFilter]);

  const teamTotals = useMemo(() => {
    const open = teamMetrics.reduce((s, m) => s + m.openTasks, 0);
    const done = teamMetrics.reduce((s, m) => s + m.completedTasks, 0);
    const overdue = teamMetrics.reduce((s, m) => s + m.overdueTasks, 0);
    const avgCompletion =
      open + done > 0 ? Math.round((done / (open + done)) * 100) : 0;
    return { open, done, overdue, avgCompletion };
  }, [teamMetrics]);

  // Manager Intervention Alerts
  const managerAlerts = useMemo(() => {
    const alerts: Array<{
      id: string;
      title: string;
      detail: string;
      actionLabel: string;
      onClick: () => void;
    }> = [];

    if (teamTotals.overdue > 0) {
      alerts.push({
        id: "ALT-OVERDUE",
        title: `${teamTotals.overdue} overdue task(s) require immediate follow-up`,
        detail: "Assigned tasks past cutoff date across active team members.",
        actionLabel: "View Tasks",
        onClick: () => {
          setTeamRightTab("TASKS");
          setIsAlertsModalOpen(false);
        },
      });
    }

    const anchorsInNeg = opportunities.filter(
      (o) => o.isAnchor && ["Proposal", "Negotiation"].includes(o.stage)
    ).length;
    if (anchorsInNeg < 2) {
      alerts.push({
        id: "ALT-ANCHORS",
        title: `Anchor proposals in negotiation (${anchorsInNeg}/2 target)`,
        detail: "Maintain at least two anchor proposals in active negotiation.",
        actionLabel: "Open Deal Room",
        onClick: () => setCurrentWorkspace("DEAL_ROOM"),
      });
    }

    const collectionPctOnSigned =
      metrics.signedCashValue > 0
        ? Math.round((metrics.reconciledCashCollected / metrics.signedCashValue) * 100)
        : 0;
    if (collectionPctOnSigned < 80) {
      alerts.push({
        id: "ALT-COLLECTION",
        title: `Pre-fest collection at ${collectionPctOnSigned}% of signed cash`,
        detail: `₹${metrics.outstandingReceivables}L outstanding receivables pending collection.`,
        actionLabel: "Review Receivables",
        onClick: () => {
          setKpiDrilldown("OUTSTANDING");
          setIsAlertsModalOpen(false);
        },
      });
    }

    const stalledOpps = opportunities.filter(
      (o) => o.status === "OPEN" && o.riskStatus !== "HEALTHY"
    );
    if (stalledOpps.length > 0) {
      alerts.push({
        id: "ALT-STALLED",
        title: `${stalledOpps.length} open deal(s) need attention`,
        detail: stalledOpps
          .slice(0, 2)
          .map((o) => `${o.brandName} (${o.stage})`)
          .join(", "),
        actionLabel: "Inspect Deal",
        onClick: () => {
          setSelectedRecord({ type: "OPPORTUNITY", id: stalledOpps[0].id });
          setIsAlertsModalOpen(false);
        },
      });
    }

    const overloaded = teamMetrics.filter((m) => m.status === "Overloaded");
    if (overloaded.length > 0) {
      alerts.push({
        id: "ALT-WORKLOAD",
        title: `${overloaded.length} member(s) overloaded`,
        detail: overloaded.map((m) => `${m.name} (${m.workloadPct}%)`).join(", "),
        actionLabel: "Rebalance",
        onClick: () => {
          setSelectedMemberId(overloaded[0].id);
          setIsAlertsModalOpen(false);
        },
      });
    }

    if (meetingConflicts.size > 0) {
      alerts.push({
        id: "ALT-CONFLICT",
        title: `Scheduling conflict across ${meetingConflicts.size} calendar meetings`,
        detail: "Overlapping IST meetings for the same team member.",
        actionLabel: "View Calendar",
        onClick: () => {
          setTeamRightTab("CALENDAR");
          setIsAlertsModalOpen(false);
        },
      });
    }

    return alerts;
  }, [
    teamTotals.overdue,
    opportunities,
    metrics.signedCashValue,
    metrics.reconciledCashCollected,
    metrics.outstandingReceivables,
    teamMetrics,
    meetingConflicts.size,
    setCurrentWorkspace,
    setSelectedRecord,
  ]);

  const selectedMember: TeamMemberMetrics | null = useMemo(
    () => teamMetrics.find((m) => m.id === selectedMemberId) || null,
    [teamMetrics, selectedMemberId]
  );

  // Handlers
  const handleRecordReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    if (recAmount <= 0) return;
    const hasBankRef = recRef.trim().length > 0;
    const todayStr = new Date().toISOString().split("T")[0];

    if (recMode === "MANUAL" || !invoices.some((i) => i.id === recInvoiceId)) {
      if (!recCompanyName.trim()) return;
      const resolved = ensureBrandId(recCompanyName, recCompanyBrandId);
      const createdInv = createInvoice({
        contractId: "CTR-MANUAL",
        brandId: resolved.id,
        brandName: resolved.name,
        amount: recAmount,
        issueDate: todayStr,
        dueDate: todayStr,
        status: "ISSUED",
        outstandingBalance: recAmount,
        provenance: "VERIFIED",
      });
      recordPayment({
        invoiceId: createdInv.id,
        brandId: resolved.id,
        brandName: resolved.name,
        amountReceived: recAmount,
        paymentDate: todayStr,
        paymentMethod: recMethod,
        referenceNumber: hasBankRef ? recRef.trim() : `PENDING-REF-${Date.now().toString().slice(-4)}`,
        reconciliationStatus: recMarkReconciled && hasBankRef ? "RECONCILED" : "PENDING_VERIFICATION",
        verifiedBy: "Sneha Patel",
        provenance: "VERIFIED",
      });
      setRecCompanyName("");
      setRecCompanyBrandId(undefined);
    } else {
      const inv = invoices.find((i) => i.id === recInvoiceId) || invoices[0];
      if (!inv) return;
      recordPayment({
        invoiceId: inv.id,
        brandId: inv.brandId,
        brandName: inv.brandName,
        amountReceived: recAmount,
        paymentDate: todayStr,
        paymentMethod: recMethod,
        referenceNumber: hasBankRef ? recRef.trim() : `PENDING-REF-${Date.now().toString().slice(-4)}`,
        reconciliationStatus: recMarkReconciled && hasBankRef ? "RECONCILED" : "PENDING_VERIFICATION",
        verifiedBy: "Sneha Patel",
        provenance: "VERIFIED",
      });
    }

    setIsRecordReceiptOpen(false);
    setRecRef("");
    notify(
      recMarkReconciled && hasBankRef
        ? `Recorded & bank reconciled ₹${recAmount}L`
        : `Recorded ₹${recAmount}L (awaiting bank reference)`
    );
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (invAmount <= 0 || !invCompanyName.trim()) return;
    const resolved = ensureBrandId(invCompanyName, invBrandId);
    createInvoice({
      contractId: "CTR-MANUAL",
      brandId: resolved.id,
      brandName: resolved.name,
      amount: invAmount,
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: invDueDate,
      status: "ISSUED",
      outstandingBalance: invAmount,
      provenance: "VERIFIED",
    });
    setIsCreateInvoiceOpen(false);
    notify(`Issued invoice of ₹${invAmount}L for ${resolved.name}`);
  };

  const handleReconcileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReconcileModalOpen || !bankRefInput.trim()) return;
    reconcilePayment(isReconcileModalOpen, bankRefInput.trim());
    setIsReconcileModalOpen(null);
    setBankRefInput("");
    notify("Receipt verified and marked Bank Reconciled");
  };

  const handleDelegateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!delTitle.trim()) return;
    const opp = opportunities.find((o) => o.id === delOppId);
    const linkedBrandName = opp?.brandName || delCustomCompany.trim() || undefined;
    const created = createTask({
      title: delTitle.trim(),
      description: delDesc.trim() || "Assigned via Finance & Team Operations.",
      assignedTo: delAssignee,
      dueDate: delDueDate,
      priority: delPriority,
      status: "NOT_STARTED",
      primaryStrategyId: opp ? opp.primaryStrategyId : delStrategy,
      relatedOpportunityId: opp?.id,
      relatedOpportunityName: opp?.dealName,
      relatedBrandId: opp?.brandId,
      relatedBrandName: linkedBrandName,
      provenance: "SYNTHETIC",
    });

    if (delAddCalTime) {
      const [h, m] = delAddCalTime.split(":").map(Number);
      const endH = String(Math.min(23, (h || 11) + 1)).padStart(2, "0");
      const endM = String(m || 0).padStart(2, "0");
      setMeetings((prev) => [
        {
          id: `MTG-${Date.now().toString().slice(-4)}`,
          title: created.title,
          date: delDueDate,
          startTime: delAddCalTime,
          endTime: `${endH}:${endM}`,
          memberNames: [delAssignee],
          externalContact: linkedBrandName || "Internal",
          company: linkedBrandName || "MERIDIAN",
          opportunityId: opp?.id,
          strategyId: created.primaryStrategyId,
          meetingType: "Sponsor Call",
          locationOrLink: "Google Meet · IST",
          status: "Scheduled",
        },
        ...prev,
      ]);
      setLockedDates((prev) => (prev.includes(delDueDate) ? prev : [...prev, delDueDate]));
    }

    setDelTitle("");
    setDelDesc("");
    setDelCustomCompany("");
    setDelAddCalTime("");
    notify(`Task assigned to ${delAssignee}`);
  };

  const handleScheduleMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mtgTitle.trim() || !mtgCompany.trim()) return;
    const newMtg: TeamMeeting = {
      id: `MTG-${Date.now().toString().slice(-4)}`,
      title: mtgTitle.trim(),
      date: mtgDate,
      startTime: mtgStart,
      endTime: mtgEnd,
      memberNames: [mtgMember],
      externalContact: mtgContact,
      company: mtgCompany.trim(),
      strategyId: "STR-001",
      meetingType: mtgType,
      locationOrLink: mtgLocation,
      status: "Scheduled",
    };
    setMeetings((prev) => [newMtg, ...prev]);
    setLockedDates((prev) => (prev.includes(mtgDate) ? prev : [...prev, mtgDate]));
    setIsScheduleMeetingOpen(false);
    setMtgTitle("");
    notify(`Locked ${mtgDate} for meeting with ${mtgCompany.trim()}`);
  };

  const toggleDateLock = (isoDate: string) => {
    if ((meetingsByDate.get(isoDate) || []).length > 0) {
      notify("Date remains locked while scheduled meetings exist");
      return;
    }
    setLockedDates((prev) =>
      prev.includes(isoDate) ? prev.filter((d) => d !== isoDate) : [...prev, isoDate]
    );
  };

  const handleBulkReassign = () => {
    selectedTaskIds.forEach((id) => reassignTask(id, bulkAssignee));
    notify(`Reassigned ${selectedTaskIds.length} task(s) to ${bulkAssignee}`);
    setSelectedTaskIds([]);
  };

  const selectedDateMeetings = selectedDateModal
    ? meetingsByDate.get(selectedDateModal) || []
    : [];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto bg-[#FAFAFA] px-4 lg:px-8 py-5 gap-5 select-none">
      {toastMsg && (
        <div className="fixed bottom-12 right-6 z-[60] bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-slate-700 animate-fadein">
          <Check className="w-4 h-4 text-[#F97316]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 1. FINANCIAL COMMAND SECTION                                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-[1680px] mx-auto bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] space-y-5 shrink-0">
        {/* Header + Actions (No Subheading) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-base font-bold text-slate-900 tracking-tight">
            Finance &amp; Team Operations
          </h1>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setIsCreateInvoiceOpen(true)}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50/70 hover:text-[#EA580C] text-slate-800 font-semibold transition-colors"
            >
              + Create Invoice
            </button>
            <button
              type="button"
              onClick={() => {
                setRecInvoiceId(
                  invoices.find((i) => i.outstandingBalance > 0)?.id || invoices[0]?.id || ""
                );
                setIsRecordReceiptOpen(true);
              }}
              className="h-9 px-4 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus size={14} />
              <span>Record Receipt</span>
            </button>
          </div>
        </div>

        {/* 8 Unified Financial KPI Cards aligned to PDF Benchmarks */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            {
              key: "COMMIT",
              label: "Target Model",
              value: `₹${COMMITTED_CASH_TARGET_LAKHS.toFixed(1)}L`,
              sub: "27 deals · modelled",
              cardClass: "bg-orange-50/70 border-orange-200/90 hover:border-[#F97316]",
              labelClass: "text-[#EA580C]",
              valueClass: "text-[#EA580C]",
            },
            {
              key: "SIGNED",
              label: "Signed Cash",
              value: `₹${metrics.signedCashValue.toFixed(1)}L`,
              sub: `${metrics.signedDealCount} confirmed deals`,
              cardClass: "bg-white border-slate-200 hover:border-emerald-400",
              labelClass: "text-slate-500",
              valueClass: "text-[#15803D]",
            },
            {
              key: "INVOICED",
              label: "Invoiced",
              value: `₹${totalInvoicedLakhs.toFixed(2)}L`,
              sub: `${invoices.length} invoices`,
              cardClass: "bg-white border-slate-200 hover:border-orange-300",
              labelClass: "text-slate-500",
              valueClass: "text-slate-900",
            },
            {
              key: "COLLECTED",
              label: "Cash Collected",
              value: `₹${metrics.reconciledCashCollected.toFixed(2)}L`,
              sub: "Bank reconciled",
              cardClass: "bg-emerald-50/60 border-emerald-200 hover:border-emerald-400",
              labelClass: "text-[#15803D]",
              valueClass: "text-[#15803D]",
            },
            {
              key: "OUTSTANDING",
              label: "Outstanding",
              value: `₹${metrics.outstandingReceivables.toFixed(2)}L`,
              sub: "Signed minus collected",
              cardClass: "bg-white border-slate-200 hover:border-orange-300",
              labelClass: "text-slate-500",
              valueClass: "text-[#EA580C]",
            },
            {
              key: "INKIND",
              label: "In-Kind Barter",
              value: `₹${metrics.inKindSignedValue.toFixed(1)}L`,
              sub: "Excluded from cash",
              cardClass: "bg-white border-slate-200 hover:border-orange-300",
              labelClass: "text-slate-500",
              valueClass: "text-slate-900",
            },
            {
              key: "COLLECTED_PCT",
              drill: "COLLECTED",
              label: "Attainment",
              value: `${commitmentAttainmentPct}%`,
              sub: `Of ₹${COMMITTED_CASH_TARGET_LAKHS}L target`,
              cardClass: "bg-white border-slate-200 hover:border-orange-300",
              labelClass: "text-slate-500",
              valueClass: "text-[#EA580C]",
            },
            {
              key: "CASH_GAP",
              drill: "OUTSTANDING",
              label: "Cash Gap",
              value: `₹${remainingGapLakhs.toFixed(2)}L`,
              sub: `To ₹${COMMITTED_CASH_TARGET_LAKHS}L goal`,
              cardClass: "bg-orange-50/40 border-orange-200/80 hover:border-[#F97316]",
              labelClass: "text-[#EA580C]",
              valueClass: "text-[#EA580C]",
            },
          ].map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={() => setKpiDrilldown(k.drill || k.key)}
              className={`rounded-xl border p-3 text-left transition-all ${k.cardClass}`}
            >
              <div className={`text-[10px] font-semibold uppercase tracking-wide ${k.labelClass}`}>
                {k.label}
              </div>
              <div className={`text-xl font-bold tabular-nums mt-1 ${k.valueClass}`}>{k.value}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 truncate">{k.sub}</div>
            </button>
          ))}
        </div>

        {/* 3 Balanced Financial Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Col 1 (4 cols): Scenarios + Historical Channel Evidence */}
          <div className="lg:col-span-4 space-y-4">
            <div className="border border-slate-200 rounded-xl p-4 bg-white">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                  Target Scenarios
                </h2>
                <span className="text-[11px] text-slate-400">Modelled</span>
              </div>
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="border-b border-slate-100 text-[10.5px] text-slate-500">
                  <tr>
                    <th className="pb-2">Scenario</th>
                    <th className="pb-2 text-right">Deals</th>
                    <th className="pb-2 text-right">Signed</th>
                    <th className="pb-2 text-right">Model Cash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FINANCE_SCENARIOS.map((sc) => {
                    const isSel = activeScenarioId === sc.id;
                    return (
                      <tr
                        key={sc.id}
                        onClick={() => setActiveScenarioId(sc.id)}
                        className={`cursor-pointer transition-colors ${
                          isSel ? "bg-orange-50/80 font-semibold" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="py-2 pr-1">
                          <span className={isSel ? "text-[#EA580C]" : "text-slate-800"}>
                            {sc.label}
                          </span>
                        </td>
                        <td className="py-2 text-right text-slate-700">{sc.deals}</td>
                        <td className="py-2 text-right text-slate-700">₹{sc.signedValueLakhs}L</td>
                        <td className="py-2 text-right font-bold text-[#EA580C]">
                          ₹{sc.modelledCashLakhs}L
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="text-xs text-slate-600 pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between tabular-nums">
                <span>Gap vs {activeScenario.label} Model</span>
                <span className="font-bold text-slate-900">
                  ₹
                  {Math.max(
                    0,
                    round2(activeScenario.modelledCashLakhs - metrics.reconciledCashCollected)
                  ).toFixed(2)}
                  L
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 bg-white">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                  Baseline Channel Evidence
                </h2>
                <span className="text-[11px] text-[#15803D] font-semibold">24 won · ₹20.0L</span>
              </div>
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="border-b border-slate-100 text-[10.5px] text-slate-500">
                  <tr>
                    <th className="pb-1.5">Channel</th>
                    <th className="pb-1.5 text-right">Att</th>
                    <th className="pb-1.5 text-right">Opps</th>
                    <th className="pb-1.5 text-right">Won</th>
                    <th className="pb-1.5 text-right">Cash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {HISTORICAL_CHANNEL_EVIDENCE.map((ev) => (
                    <tr key={ev.channel}>
                      <td className="py-2 font-medium text-slate-800">{ev.channel}</td>
                      <td className="py-2 text-right text-slate-600">{ev.attempts}</td>
                      <td className="py-2 text-right text-slate-600">{ev.opps}</td>
                      <td className="py-2 text-right font-semibold text-slate-900">{ev.won}</td>
                      <td
                        className={`py-2 text-right font-semibold ${
                          ev.won > 0 ? "text-[#15803D]" : "text-slate-400"
                        }`}
                      >
                        {ev.cashConfirmedLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Col 2 (4 cols): Acquisition Channels (Clean Names Only — Zero IDs) */}
          <div className="lg:col-span-4 border border-slate-200 rounded-xl p-4 flex flex-col justify-between bg-white">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                  Acquisition Channels
                </h2>
                <span className="text-xs font-semibold text-[#EA580C] tabular-nums">
                  Target: ₹{sourcingTotalLakhs}L
                </span>
              </div>

              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[10.5px] text-slate-500 uppercase">
                  <tr>
                    <th className="pb-2">Channel</th>
                    <th className="pb-2 text-right">Target</th>
                    <th className="pb-2 text-right">Signed</th>
                    <th className="pb-2 text-right">Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {strategyMetrics.map((sm) => (
                    <tr key={sm.id} className="hover:bg-orange-50/30">
                      <td className="py-2.5 pr-2">
                        <div className="font-semibold text-slate-900">{sm.name}</div>
                        <div className="text-[10.5px] text-slate-500">{sm.note}</div>
                      </td>
                      <td className="py-2.5 text-right font-semibold text-slate-800 whitespace-nowrap">
                        {sm.type === "SOURCING" ? `₹${sm.modelledAllocationLakhs}L` : "Multiplier"}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-[#15803D] whitespace-nowrap">
                        {sm.type === "SOURCING" ? `₹${sm.actualSignedCashLakhs}L` : "—"}
                      </td>
                      <td className="py-2.5 text-right font-bold text-[#15803D] whitespace-nowrap">
                        {sm.type === "SOURCING" ? `₹${sm.actualCollectedCashLakhs}L` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 px-3.5 py-2 rounded-lg bg-orange-50/70 border border-orange-200/80 flex items-center justify-between text-xs">
              <span className="text-slate-700 font-medium">Direct Channel Allocation</span>
              <span className="font-bold text-[#EA580C] tabular-nums">
                ₹{sourcingTotalLakhs}L
              </span>
            </div>
          </div>

          {/* Col 3 (4 cols): Payments & Receivables Queue (Clean Labels — Zero Technical IDs) */}
          <div className="lg:col-span-4 border border-slate-200 rounded-xl p-4 flex flex-col justify-between bg-white">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-900">
                Payments &amp; Receivables ({paymentRiskQueue.length})
              </h2>
              <span className="text-[11px] text-slate-400">Cash Follow-Up</span>
            </div>
            <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100 pr-1 text-xs flex-1">
              {paymentRiskQueue.map((row) => (
                <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{row.brandName}</div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {formatPaymentQueueSubtitle(row)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="font-bold text-slate-900">
                      ₹{row.amountLakhs.toFixed(2)}L
                    </span>
                    {row.pendingPaymentId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setBankRefInput("RTGS-VERIFIED-");
                          setIsReconcileModalOpen(row.pendingPaymentId!);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#F97316] text-white text-[11px] font-semibold hover:bg-[#EA580C]"
                      >
                        Reconcile
                      </button>
                    ) : row.invoiceId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setRecMode("INVOICE");
                          setRecInvoiceId(row.invoiceId!);
                          setRecAmount(row.amountLakhs);
                          setIsRecordReceiptOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] text-[11px] font-semibold hover:bg-orange-100"
                      >
                        {row.riskTag}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setInvCompanyName(row.brandName);
                          setInvBrandId(row.brandId);
                          setInvAmount(Number((row.amountLakhs * 0.5).toFixed(2)));
                          setIsCreateInvoiceOpen(true);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-[11px] font-semibold hover:border-orange-300"
                      >
                        Invoice
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 2. TEAM COMMAND: ROSTER TABLE & REAL LOCKED CALENDAR                */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-[1680px] mx-auto bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] space-y-4 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Team Command</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
              <span className="px-2.5 py-0.5 rounded-lg bg-orange-50 border border-orange-200 font-semibold text-[#EA580C]">
                15 Members
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-medium">
                Open: {teamTotals.open}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[#15803D] font-semibold">
                Done: {teamTotals.done} ({teamTotals.avgCompletion}%)
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] font-semibold">
                Overdue: {teamTotals.overdue}
              </span>
              <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-medium">
                Locked Dates: {lockedDateSet.size}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsAlertsModalOpen(true)}
              className="h-8 px-3 rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <AlertCircle size={13} />
              <span>Manager Alerts ({managerAlerts.length})</span>
            </button>

            <div className="flex items-center bg-slate-100/80 border border-slate-200 rounded-xl p-1 text-xs font-semibold">
              {(
                [
                  { id: "CALENDAR", label: "Calendar" },
                  { id: "TASKS", label: `Tasks (${tasks.length})` },
                  { id: "PERFORMANCE", label: "Performance" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTeamRightTab(t.id)}
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    teamRightTab === t.id
                      ? "bg-[#F97316] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT (7 cols): All 15 Team Members Table (Equal Workload & Zero Strategy IDs) */}
          <div className="lg:col-span-7 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="max-h-[430px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-semibold text-slate-500 uppercase sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-2.5 py-2.5">Team Member</th>
                    <th className="px-2 py-2.5 text-center">Open</th>
                    <th className="px-2 py-2.5 text-center">Done</th>
                    <th className="px-2 py-2.5 text-center">Overdue</th>
                    <th className="px-2 py-2.5 text-center">Deals</th>
                    <th className="px-2.5 py-2.5 text-right">Cash (Col / Attr)</th>
                    <th className="px-2.5 py-2.5">Next Meeting</th>
                    <th className="px-3 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {teamMetrics.map((m, idx) => (
                    <tr
                      key={m.id}
                      onClick={() => setSelectedMemberId(m.id)}
                      className="hover:bg-orange-50/40 cursor-pointer transition-colors"
                    >
                      <td className="px-3 py-2.5 text-slate-400 font-medium">{idx + 1}</td>
                      <td className="px-2.5 py-2.5">
                        <div className="font-semibold text-slate-900">{m.name}</div>
                        <div className="text-[10.5px] text-slate-500 truncate max-w-[165px]">
                          {m.role}
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-center font-semibold text-slate-800">
                        {m.openTasks}
                      </td>
                      <td className="px-2 py-2.5 text-center font-semibold text-[#15803D]">
                        {m.completedTasks}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${
                            m.overdueTasks > 0
                              ? "bg-orange-50 text-[#EA580C] border border-orange-200"
                              : "text-slate-400"
                          }`}
                        >
                          {m.overdueTasks}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-center font-medium text-slate-800">
                        {m.activeDeals}
                      </td>
                      <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                        <span className="font-bold text-[#15803D]">
                          ₹{m.cashCollectedLakhs.toFixed(2)}L
                        </span>
                        <span className="text-slate-400"> / </span>
                        <span className="text-slate-700">
                          ₹{m.attributedSignedLakhs.toFixed(1)}L
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 text-[11px] text-slate-600 whitespace-nowrap">
                        {m.nextMeetingLabel}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${
                            m.status === "Overloaded"
                              ? "bg-orange-50 text-[#EA580C] border-orange-200"
                              : "bg-white text-slate-700 border-slate-200"
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* RIGHT (5 cols): REAL INTERACTIVE CALENDAR / TASKS / PERFORMANCE */}
          <div className="lg:col-span-5 flex flex-col">
            {teamRightTab === "CALENDAR" && (
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <CalendarIcon size={15} className="text-[#EA580C]" />
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-900">
                        {calMonthTitle} (IST)
                      </span>
                      <div className="flex items-center gap-0.5 ml-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCalMonth((prev) =>
                              prev.monthIndex === 0
                                ? { year: prev.year - 1, monthIndex: 11 }
                                : { year: prev.year, monthIndex: prev.monthIndex - 1 }
                            )
                          }
                          className="p-1 rounded-md border border-slate-200 hover:bg-orange-50 text-slate-600"
                          title="Previous month"
                        >
                          <ChevronLeft size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCalMonth((prev) =>
                              prev.monthIndex === 11
                                ? { year: prev.year + 1, monthIndex: 0 }
                                : { year: prev.year, monthIndex: prev.monthIndex + 1 }
                            )
                          }
                          className="p-1 rounded-md border border-slate-200 hover:bg-orange-50 text-slate-600"
                          title="Next month"
                        >
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={calMemberFilter}
                        onChange={(e) => setCalMemberFilter(e.target.value)}
                        className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700"
                      >
                        <option value="ALL">All Members</option>
                        {EVENT_CONFIG.team.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setIsScheduleMeetingOpen(true)}
                        className="h-7 px-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Plus size={12} />
                        <span>Schedule</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 uppercase mb-1.5">
                    {WEEKDAY_HEADERS.map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarCells.map((isoDate, i) => {
                      if (!isoDate) {
                        return (
                          <div
                            key={`empty-${i}`}
                            className="h-14 rounded-lg bg-slate-50/60 border border-transparent"
                          />
                        );
                      }
                      const dayNum = Number(isoDate.slice(-2));
                      const dayMeetings = meetingsByDate.get(isoDate) || [];
                      const isLocked = lockedDateSet.has(isoDate);
                      const hasScheduled = dayMeetings.length > 0;

                      return (
                        <button
                          key={isoDate}
                          type="button"
                          onClick={() => setSelectedDateModal(isoDate)}
                          className={`h-14 rounded-xl border p-1.5 flex flex-col justify-between text-left transition-all hover:shadow-sm ${
                            hasScheduled
                              ? "bg-orange-50/90 border-orange-300 hover:border-[#EA580C]"
                              : isLocked
                              ? "bg-emerald-50/50 border-emerald-200 hover:border-emerald-400"
                              : "bg-white border-slate-200 hover:border-orange-300"
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                hasScheduled ? "text-[#EA580C]" : "text-slate-800"
                              }`}
                            >
                              {dayNum}
                            </span>
                            {isLocked && (
                              <Lock
                                size={10}
                                className={hasScheduled ? "text-[#EA580C]" : "text-[#15803D]"}
                              />
                            )}
                          </div>

                          {hasScheduled ? (
                            <div className="text-[9.5px] font-semibold text-[#EA580C] leading-tight truncate w-full">
                              {dayMeetings.length} mtg{dayMeetings.length > 1 ? "s" : ""} ·{" "}
                              {dayMeetings[0].company.split(" ")[0]}
                            </div>
                          ) : (
                            <div className="text-[9px] text-slate-400">Open</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock size={11} className="text-[#EA580C]" />
                    <span>Press any date to view scheduled meetings &amp; lock status</span>
                  </span>
                  <span className="font-semibold text-[#EA580C] tabular-nums">
                    {filteredMeetings.length} scheduled
                  </span>
                </div>
              </div>
            )}

            {teamRightTab === "TASKS" && (
              <div className="border border-slate-200 rounded-xl p-4 space-y-2.5 flex flex-col max-h-[430px] bg-white">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <div className="relative flex-1 min-w-[140px]">
                    <Search
                      size={13}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      placeholder="Search tasks…"
                      className="w-full h-8 pl-7 pr-2 rounded-lg border border-slate-200"
                    />
                  </div>
                  <select
                    value={taskPriorityFilter}
                    onChange={(e) => setTaskPriorityFilter(e.target.value)}
                    className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="ALL">All Priority</option>
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                  </select>
                  <select
                    value={taskStatusFilter}
                    onChange={(e) => setTaskStatusFilter(e.target.value)}
                    className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="ALL">All Status</option>
                    <option value="NOT_STARTED">Not Started</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                {selectedTaskIds.length > 0 && (
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-xs">
                    <span className="font-semibold text-[#EA580C]">
                      {selectedTaskIds.length} selected
                    </span>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={bulkAssignee}
                        onChange={(e) => setBulkAssignee(e.target.value)}
                        className="h-7 px-2 rounded border border-orange-200 bg-white"
                      >
                        {EVENT_CONFIG.team.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleBulkReassign}
                        className="px-2.5 py-1 rounded bg-[#F97316] text-white font-semibold"
                      >
                        Bulk Assign
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {filteredTasks.map((t) => {
                    const isChecked = selectedTaskIds.includes(t.id);
                    return (
                      <div key={t.id} className="py-2.5 flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setSelectedTaskIds((prev) =>
                              isChecked ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                            )
                          }
                          className="mt-1 accent-[#F97316]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{t.title}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span>{t.assignedTo}</span>
                            <span>· Due {t.dueDate}</span>
                            <span className="text-[#EA580C] font-semibold">{t.priority}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next =
                              t.status === "NOT_STARTED"
                                ? "IN_PROGRESS"
                                : t.status === "IN_PROGRESS"
                                ? "COMPLETED"
                                : "NOT_STARTED";
                            updateTaskStatus(t.id, next);
                          }}
                          className={`px-2.5 py-0.5 rounded-md border text-[10.5px] font-semibold shrink-0 ${
                            t.status === "COMPLETED"
                              ? "bg-emerald-50 text-[#15803D] border-emerald-200"
                              : "bg-orange-50 text-[#EA580C] border-orange-200"
                          }`}
                        >
                          {t.status.replace("_", " ")}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {teamRightTab === "PERFORMANCE" && (
              <div className="border border-slate-200 rounded-xl p-4 space-y-4 max-h-[430px] overflow-y-auto text-xs bg-white">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-900 mb-2">
                    Contribution Ranking (Collected / Signed)
                  </div>
                  <div className="divide-y divide-slate-100 tabular-nums">
                    {[...teamMetrics]
                      .sort(
                        (a, b) =>
                          b.cashCollectedLakhs - a.cashCollectedLakhs ||
                          b.attributedSignedLakhs - a.attributedSignedLakhs
                      )
                      .slice(0, 8)
                      .map((m, i) => (
                        <div key={m.id} className="py-2 flex items-center justify-between">
                          <span className="font-semibold text-slate-900">
                            {i + 1}. {m.name}
                          </span>
                          <span>
                            <span className="font-bold text-[#15803D]">
                              ₹{m.cashCollectedLakhs.toFixed(2)}L
                            </span>{" "}
                            <span className="text-slate-400">
                              (₹{m.attributedSignedLakhs.toFixed(1)}L attr)
                            </span>
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-900 mb-2">
                    Channel Pipeline Overview
                  </div>
                  <div className="space-y-2 tabular-nums">
                    {strategyMetrics.map((sm) => (
                      <div key={sm.id} className="flex items-center justify-between">
                        <span className="truncate max-w-[205px] font-medium text-slate-800">
                          {sm.name}
                        </span>
                        <span className="text-slate-600">
                          {sm.totalOppsCount} deals ·{" "}
                          <span className="font-semibold text-[#EA580C]">
                            ₹{sm.openPipelineLakhs}L open
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* 3. SPACIOUS TASK ALLOCATION & DELEGATION WORKSPACE (NO SUBHEADING)  */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="w-full max-w-[1680px] mx-auto bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Task Allocation</h2>
          <select
            onChange={(e) => {
              if (e.target.value) setDelTitle(`${e.target.value}: `);
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-orange-400"
            defaultValue=""
          >
            <option value="">Insert quick template…</option>
            {QUICK_TASK_TEMPLATES.map((tpl) => (
              <option key={tpl} value={tpl}>
                {tpl}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleDelegateTask} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-5">
              <label className="block font-semibold text-slate-700 mb-1">Task Title</label>
              <input
                type="text"
                required
                value={delTitle}
                onChange={(e) => setDelTitle(e.target.value)}
                placeholder="e.g. Finalize Carnival Night Deliverable Addendum"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Assign To Member</label>
              <select
                value={delAssignee}
                onChange={(e) => setDelAssignee(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-orange-400"
              >
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name} — {m.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label className="block font-semibold text-slate-700 mb-1">
                Linked Opportunity (or type custom company below)
              </label>
              <select
                value={delOppId}
                onChange={(e) => setDelOppId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-orange-400"
              >
                <option value="">General / Custom Company Entry</option>
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.brandName} — {o.dealName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!delOppId && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-6">
                <label className="block font-semibold text-slate-700 mb-1">
                  Company Name (Search directory or type manually)
                </label>
                <CompanyComboInput
                  value={delCustomCompany}
                  onChange={(name) => setDelCustomCompany(name)}
                  placeholder="Optional company name…"
                />
              </div>
              <div className="md:col-span-6">
                <label className="block font-semibold text-slate-700 mb-1">
                  Instructions / Deliverables
                </label>
                <input
                  type="text"
                  value={delDesc}
                  onChange={(e) => setDelDesc(e.target.value)}
                  placeholder="Optional context or handoff notes…"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-orange-400"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Channel</label>
              <select
                value={delStrategy}
                onChange={(e) => setDelStrategy(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-orange-400"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={delPriority}
                onChange={(e) => setDelPriority(e.target.value as Task["priority"])}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-orange-400"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={delDueDate}
                onChange={(e) => setDelDueDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 tabular-nums text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Lock Call Time (IST)
              </label>
              <input
                type="time"
                value={delAddCalTime}
                onChange={(e) => setDelAddCalTime(e.target.value)}
                title="Optional IST slot to lock onto the calendar"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 tabular-nums text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus size={14} />
                <span>Assign Task</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MODALS                                                              */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

      {/* CENTER POP-UP: SELECTED CALENDAR DATE DETAILS (LOCKED MEETINGS) */}
      {selectedDateModal && (
        <Modal
          isOpen={Boolean(selectedDateModal)}
          onClose={() => setSelectedDateModal(null)}
          title={formatHumanDate(selectedDateModal)}
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="inline-flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold border ${
                    lockedDateSet.has(selectedDateModal)
                      ? "bg-orange-50 text-[#EA580C] border-orange-200"
                      : "bg-emerald-50 text-[#15803D] border-emerald-200"
                  }`}
                >
                  {lockedDateSet.has(selectedDateModal) ? (
                    <>
                      <Lock size={12} />
                      <span>Date Locked</span>
                    </>
                  ) : (
                    <>
                      <Unlock size={12} />
                      <span>Available</span>
                    </>
                  )}
                </span>
                {selectedDateMeetings.length === 0 && (
                  <button
                    type="button"
                    onClick={() => toggleDateLock(selectedDateModal)}
                    className="text-xs font-medium text-slate-600 hover:text-[#EA580C] underline"
                  >
                    {lockedDateSet.has(selectedDateModal) ? "Unlock date" : "Lock this date"}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMtgDate(selectedDateModal);
                  setSelectedDateModal(null);
                  setIsScheduleMeetingOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold inline-flex items-center gap-1"
              >
                <Plus size={12} />
                <span>Schedule Meeting on Date</span>
              </button>
            </div>

            {selectedDateMeetings.length === 0 ? (
              <div className="py-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-slate-500">
                No sponsor or team meetings scheduled on {formatHumanDate(selectedDateModal)}.
              </div>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {selectedDateMeetings.map((mtg) => {
                  const hasConflict = meetingConflicts.has(mtg.id);
                  return (
                    <div
                      key={mtg.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-900">{mtg.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {mtg.locationOrLink}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border shrink-0 ${
                            hasConflict
                              ? "bg-orange-100 text-[#C2410C] border-orange-300"
                              : "bg-orange-50 text-[#EA580C] border-orange-200"
                          }`}
                        >
                          {hasConflict ? "Schedule Conflict" : mtg.meetingType}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                          <div className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                            <Users size={10} /> With Whom
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5">{mtg.company}</div>
                          <div className="text-[11px] text-slate-600">{mtg.externalContact}</div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-orange-50/70 border border-orange-200/70">
                          <div className="text-[10px] font-semibold uppercase text-[#EA580C] flex items-center gap-1">
                            <UserCheck size={10} /> Who Is Taking It
                          </div>
                          <div className="font-bold text-slate-900 mt-0.5">
                            {mtg.memberNames.join(", ")}
                          </div>
                          <div className="text-[11px] text-slate-600">Meridian Lead(s)</div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200/70">
                          <div className="text-[10px] font-semibold uppercase text-[#15803D] flex items-center gap-1">
                            <Clock size={10} /> Locked Time (IST)
                          </div>
                          <div className="font-bold text-slate-900 tabular-nums mt-0.5">
                            {mtg.startTime} – {mtg.endTime} IST
                          </div>
                          <div className="text-[11px] text-[#15803D] font-medium">
                            {mtg.status}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Member Profile Modal */}
      {selectedMember && (
        <Modal
          isOpen={Boolean(selectedMember)}
          onClose={() => setSelectedMemberId(null)}
          title={`${selectedMember.name} — ${selectedMember.role}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-4 gap-2.5 tabular-nums">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500">Primary Channel</div>
                <div className="font-bold text-[#EA580C] truncate">
                  {strategyNameMap.get(selectedMember.assignedStrategy) || "Partnerships"}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[10px] text-slate-500">Tasks (Open / Done)</div>
                <div className="font-bold text-slate-900">
                  {selectedMember.openTasks} / {selectedMember.completedTasks}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                <div className="text-[10px] text-[#15803D]">Cash Collected</div>
                <div className="font-bold text-[#15803D]">
                  ₹{selectedMember.cashCollectedLakhs.toFixed(2)}L
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-orange-50 border border-orange-200">
                <div className="text-[10px] text-[#EA580C]">Workload</div>
                <div className="font-bold text-[#EA580C]">{selectedMember.workloadPct}%</div>
              </div>
            </div>

            <div>
              <div className="font-bold text-slate-900 mb-1.5">
                Current Tasks ({tasks.filter((t) => t.assignedTo === selectedMember.name).length})
              </div>
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg px-3">
                {tasks
                  .filter((t) => t.assignedTo === selectedMember.name)
                  .map((t) => (
                    <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900">{t.title}</div>
                        <div className="text-[10.5px] text-slate-500">
                          Due {t.dueDate} · {t.priority}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateTaskStatus(
                            t.id,
                            t.status === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED"
                          )
                        }
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                          t.status === "COMPLETED"
                            ? "bg-emerald-50 text-[#15803D] border-emerald-200"
                            : "bg-orange-50 text-[#EA580C] border-orange-200"
                        }`}
                      >
                        {t.status === "COMPLETED" ? "Done" : "Mark Done"}
                      </button>
                    </div>
                  ))}
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-900 mb-1">Manager Notes</label>
              <textarea
                rows={2}
                value={memberNotes[selectedMember.id] || ""}
                onChange={(e) =>
                  setMemberNotes((prev) => ({ ...prev, [selectedMember.id]: e.target.value }))
                }
                placeholder="Add internal coaching or workload notes…"
                className="w-full p-2 rounded-lg border border-slate-200"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setDelAssignee(selectedMember.name);
                  setSelectedMemberId(null);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#F97316] text-white font-semibold"
              >
                Assign New Task
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Record Receipt Modal (Supports Existing Invoice OR Manual Company Entry) */}
      <Modal
        isOpen={isRecordReceiptOpen}
        onClose={() => setIsRecordReceiptOpen(false)}
        title="Record Sponsorship Cash Receipt"
      >
        <form onSubmit={handleRecordReceipt} className="space-y-3 text-xs">
          <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-1 font-semibold">
            <button
              type="button"
              onClick={() => setRecMode("INVOICE")}
              className={`flex-1 py-1.5 rounded-md transition-colors ${
                recMode === "INVOICE" ? "bg-[#F97316] text-white" : "text-slate-600"
              }`}
            >
              Existing Open Invoice
            </button>
            <button
              type="button"
              onClick={() => setRecMode("MANUAL")}
              className={`flex-1 py-1.5 rounded-md transition-colors ${
                recMode === "MANUAL" ? "bg-[#F97316] text-white" : "text-slate-600"
              }`}
            >
              Type Any Company Manually
            </button>
          </div>

          {recMode === "INVOICE" ? (
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Select Invoice</label>
              <select
                value={recInvoiceId}
                onChange={(e) => setRecInvoiceId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {invoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.brandName} · Bal ₹{inv.outstandingBalance}L (Due {inv.dueDate})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Company Name (Type manually or choose from directory)
              </label>
              <CompanyComboInput
                value={recCompanyName}
                onChange={(name, bid) => {
                  setRecCompanyName(name);
                  setRecCompanyBrandId(bid);
                }}
                placeholder="Type any company name…"
                required
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Amount Received (₹ Lakhs)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={recAmount}
                onChange={(e) => setRecAmount(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Payment Method</label>
              <select
                value={recMethod}
                onChange={(e) => setRecMethod(e.target.value as Payment["paymentMethod"])}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Bank Reference (Required for Reconciliation)
            </label>
            <input
              type="text"
              value={recRef}
              onChange={(e) => setRecRef(e.target.value)}
              placeholder="e.g. NEFT-HDFC-992014 (leave blank if unverified)"
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <label className="flex items-center gap-2 text-slate-700">
            <input
              type="checkbox"
              checked={recMarkReconciled}
              onChange={(e) => setRecMarkReconciled(e.target.checked)}
              className="accent-[#F97316]"
            />
            <span>Mark Bank Reconciled immediately (requires bank reference above)</span>
          </label>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRecordReceiptOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] text-white font-semibold"
            >
              Save Receipt
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Invoice Modal (Supports All Companies + Manual Entry) */}
      <Modal
        isOpen={isCreateInvoiceOpen}
        onClose={() => setIsCreateInvoiceOpen(false)}
        title="Create Sponsorship Invoice"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Company / Sponsor Name (Search all or type manually)
            </label>
            <CompanyComboInput
              value={invCompanyName}
              onChange={(name, bid) => {
                setInvCompanyName(name);
                setInvBrandId(bid);
              }}
              placeholder="Type any company name…"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Amount (₹ Lakhs)</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={invAmount}
                onChange={(e) => setInvAmount(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Due Date</label>
              <input
                type="date"
                value={invDueDate}
                onChange={(e) => setInvDueDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateInvoiceOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] text-white font-semibold"
            >
              Issue Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* Reconcile Payment Modal */}
      <Modal
        isOpen={Boolean(isReconcileModalOpen)}
        onClose={() => setIsReconcileModalOpen(null)}
        title="Verify Bank Reference & Reconcile"
      >
        <form onSubmit={handleReconcileSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              Bank UTR / Reference Number
            </label>
            <input
              type="text"
              required
              value={bankRefInput}
              onChange={(e) => setBankRefInput(e.target.value)}
              placeholder="e.g. RTGS-ICICI-884120"
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsReconcileModalOpen(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#15803D] text-white font-semibold inline-flex items-center gap-1"
            >
              <Check size={12} />
              <span>Mark Bank Reconciled</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Schedule Meeting Modal */}
      <Modal
        isOpen={isScheduleMeetingOpen}
        onClose={() => setIsScheduleMeetingOpen(false)}
        title="Schedule & Lock Meeting (IST)"
      >
        <form onSubmit={handleScheduleMeeting} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">Meeting Title</label>
            <input
              type="text"
              required
              value={mtgTitle}
              onChange={(e) => setMtgTitle(e.target.value)}
              placeholder="e.g. PepsiCo Carnival Night Negotiation"
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Lock Date</label>
              <input
                type="date"
                value={mtgDate}
                onChange={(e) => setMtgDate(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Start (IST)</label>
              <input
                type="time"
                value={mtgStart}
                onChange={(e) => setMtgStart(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">End (IST)</label>
              <input
                type="time"
                value={mtgEnd}
                onChange={(e) => setMtgEnd(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Who Is Taking It</label>
              <select
                value={mtgMember}
                onChange={(e) => setMtgMember(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Meeting Type</label>
              <select
                value={mtgType}
                onChange={(e) => setMtgType(e.target.value as MeetingType)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Sponsor Meeting">Sponsor Meeting</option>
                <option value="Sponsor Call">Sponsor Call</option>
                <option value="Proposal Review">Proposal Review</option>
                <option value="Negotiation">Negotiation</option>
                <option value="Payment Follow-up">Payment Follow-up</option>
                <option value="Internal Team Meeting">Internal Team Meeting</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">With Company</label>
              <CompanyComboInput
                value={mtgCompany}
                onChange={(name) => setMtgCompany(name)}
                placeholder="Search or type company…"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">External Contact</label>
              <input
                type="text"
                value={mtgContact}
                onChange={(e) => setMtgContact(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-800 mb-1">Meeting Link / Venue</label>
            <input
              type="text"
              value={mtgLocation}
              onChange={(e) => setMtgLocation(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsScheduleMeetingOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] text-white font-semibold"
            >
              Lock &amp; Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* KPI Drilldown Modal */}
      {kpiDrilldown && (
        <Modal
          isOpen={Boolean(kpiDrilldown)}
          onClose={() => setKpiDrilldown(null)}
          title={`Contributing Records — ${kpiDrilldown}`}
        >
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
            {kpiDrilldown === "SIGNED" &&
              opportunities
                .filter((o) => o.stage === "Signed / Confirmed")
                .map((o) => (
                  <div key={o.id} className="py-2 flex justify-between">
                    <span>
                      <strong>{o.brandName}</strong> · {o.dealName} ({o.owner})
                    </span>
                    <span className="font-bold text-[#15803D] tabular-nums">
                      ₹{o.cashValue}L Cash
                    </span>
                  </div>
                ))}
            {kpiDrilldown === "COLLECTED" &&
              payments.map((p) => (
                <div key={p.id} className="py-2 flex justify-between">
                  <span>
                    <strong>{p.brandName}</strong> · {p.paymentMethod} ({p.reconciliationStatus})
                  </span>
                  <span className="font-bold text-[#15803D] tabular-nums">
                    ₹{p.amountReceived}L
                  </span>
                </div>
              ))}
            {(kpiDrilldown === "INVOICED" || kpiDrilldown === "OUTSTANDING") &&
              invoices.map((inv) => (
                <div key={inv.id} className="py-2 flex justify-between">
                  <span>
                    <strong>{inv.brandName}</strong> · Due {inv.dueDate}
                  </span>
                  <span className="font-bold text-[#EA580C] tabular-nums">
                    ₹{inv.amount}L (Bal ₹{inv.outstandingBalance}L)
                  </span>
                </div>
              ))}
            {(kpiDrilldown === "INKIND" || kpiDrilldown === "COMMIT") &&
              opportunities
                .filter((o) => (kpiDrilldown === "INKIND" ? o.inKindValue > 0 : o.status === "OPEN"))
                .map((o) => (
                  <div key={o.id} className="py-2 flex justify-between">
                    <span>
                      <strong>{o.brandName}</strong> · {o.dealName}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      ₹{kpiDrilldown === "INKIND" ? o.inKindValue : o.cashValue}L
                    </span>
                  </div>
                ))}
          </div>
        </Modal>
      )}

      {/* Manager Alerts Modal */}
      <Modal
        isOpen={isAlertsModalOpen}
        onClose={() => setIsAlertsModalOpen(false)}
        title="Manager Intervention Alerts"
      >
        <div className="space-y-2.5 text-xs">
          {managerAlerts.map((alt) => (
            <div
              key={alt.id}
              className="p-3 rounded-xl border border-orange-200 bg-orange-50/60 flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-bold text-slate-900">{alt.title}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{alt.detail}</div>
              </div>
              <button
                type="button"
                onClick={alt.onClick}
                className="px-3 py-1.5 rounded-lg bg-[#F97316] text-white font-semibold shrink-0"
              >
                {alt.actionLabel}
              </button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
