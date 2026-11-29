"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  FileText,
  Gift,
  Handshake,
  Plus,
  Receipt,
  Settings2,
  ShieldCheck,
  Target,
  UserPlus,
  Wallet,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { EVENT_CONFIG } from "@/lib/data";
import { Modal } from "@/components/ui/Modal";
import { CompanyComboInput } from "@/components/ui/CompanyComboInput";
import {
  COMMITTED_CASH_TARGET_LAKHS,
  FINANCE_SCENARIOS,
  INITIAL_TEAM_MEETINGS,
  TeamMeeting,
  buildPaymentRiskQueue,
  computeAllTeamMetrics,
  computeStrategyMetrics,
} from "@/lib/financeAndTeamModel";
import {
  DEFAULT_FESTIVAL_SETTINGS,
  PermissionCategory,
  PermissionRecord,
  PermissionStatus,
  computeFestivalCountdown,
} from "@/lib/homeAndPermissionsModel";

const PERMISSION_CATEGORIES: PermissionCategory[] = [
  "Campus / Institute",
  "Security",
  "Event / Regulatory",
];

const PERMISSION_STATUSES: PermissionStatus[] = [
  "Not Started",
  "In Progress",
  "Submitted",
  "Approved",
  "Rejected",
  "Expired",
  "Not Applicable",
];

function pad2(n: number) {
  return String(Math.max(0, n)).padStart(2, "0");
}

function formatIstDateTimeLabel(targetIso: string) {
  try {
    const dt = new Date(targetIso);
    if (Number.isNaN(dt.getTime())) return "Mar 20, 2027 · 00:00 IST";
    const datePart = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(dt);
    const timePart = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(dt);
    return `${datePart} · ${timePart} IST`;
  } catch {
    return "Mar 20, 2027 · 00:00 IST";
  }
}

function extractIstInputs(targetIso: string): { date: string; time: string } {
  try {
    const dt = new Date(targetIso);
    if (Number.isNaN(dt.getTime())) return { date: "2027-03-20", time: "00:00" };
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(dt.getTime() + istOffsetMs);
    const iso = istDate.toISOString();
    return {
      date: iso.slice(0, 10),
      time: iso.slice(11, 16),
    };
  } catch {
    return { date: "2027-03-20", time: "00:00" };
  }
}

export function CommandCenter() {
  const {
    festivalSettings,
    updateFestivalSettings,
    permissions,
    addPermission,
    updatePermission,
    setCurrentWorkspace,
    deepLinkParams,
    setDeepLinkParams,
    setQuickCreateType,
    opportunities,
    strategies,
    tasks,
    invoices,
    payments,
    brands,
    getMetrics,
  } = useStore();

  const metrics = getMetrics();

  // Live 1-second IST countdown with clean unmount teardown
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [festivalSettings.targetIso]);

  const countdown = useMemo(() => {
    const referenceMs = nowMs ?? new Date("2026-11-28T13:00:00+05:30").getTime();
    return computeFestivalCountdown(festivalSettings.targetIso, referenceMs);
  }, [festivalSettings.targetIso, nowMs]);

  // Read live scheduled meetings from shared localStorage (synced with Finance & Team Ops)
  const [meetings, setMeetings] = useState<TeamMeeting[]>(INITIAL_TEAM_MEETINGS);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("meridian-finance-team-v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.meetings) && parsed.meetings.length > 0) {
          setMeetings(parsed.meetings);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Modals State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsName, setSettingsName] = useState(festivalSettings.festivalName);
  const [settingsCity, setSettingsCity] = useState(festivalSettings.city);
  const [settingsDate, setSettingsDate] = useState(
    extractIstInputs(festivalSettings.targetIso).date
  );
  const [settingsTime, setSettingsTime] = useState(
    extractIstInputs(festivalSettings.targetIso).time
  );
  const [settingsProvisional, setSettingsProvisional] = useState(
    festivalSettings.isProvisionalTime
  );

  const openSettingsModal = () => {
    const extracted = extractIstInputs(festivalSettings.targetIso);
    setSettingsName(festivalSettings.festivalName);
    setSettingsCity(festivalSettings.city);
    setSettingsDate(extracted.date);
    setSettingsTime(extracted.time);
    setSettingsProvisional(festivalSettings.isProvisionalTime);
    setIsSettingsOpen(true);
  };

  // Permissions Modal State
  const [isPermissionsOpen, setIsPermissionsOpen] = useState(false);
  const [permCategoryFilter, setPermCategoryFilter] = useState<"ALL" | PermissionCategory>("ALL");
  const [permStatusFilter, setPermStatusFilter] = useState<"ALL" | PermissionStatus>("ALL");
  const [permSearch, setPermSearch] = useState("");
  const [selectedPermId, setSelectedPermId] = useState<string | null>(null);
  const [isAddingPerm, setIsAddingPerm] = useState(false);

  // Add Permission Form State
  const [newPermName, setNewPermName] = useState("");
  const [newPermCategory, setNewPermCategory] =
    useState<PermissionCategory>("Campus / Institute");
  const [newPermAuthority, setNewPermAuthority] = useState("");
  const [newPermReqType, setNewPermReqType] = useState<"Required" | "Conditional">("Required");
  const [newPermOwner, setNewPermOwner] = useState(
    EVENT_CONFIG.team[0]?.name || "Pradyumna Sakinala"
  );
  const [newPermDeadline, setNewPermDeadline] = useState("2027-02-15");
  const [newPermStatus, setNewPermStatus] = useState<PermissionStatus>("Not Started");

  // Selected Permission Edit State
  const [editPermStatus, setEditPermStatus] = useState<PermissionStatus>("In Progress");
  const [editPermDoc, setEditPermDoc] = useState("");
  const [editPermRef, setEditPermRef] = useState("");
  const [editPermNotes, setEditPermNotes] = useState("");
  const [editPermDeadline, setEditPermDeadline] = useState("");
  const [editPermAdminConfirm, setEditPermAdminConfirm] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);

  // Quick Schedule Meeting Modal
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [mtgTitle, setMtgTitle] = useState("");
  const [mtgCompany, setMtgCompany] = useState(brands[0]?.name || "Tata Neu");
  const [mtgOwner, setMtgOwner] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [mtgDate, setMtgDate] = useState("2025-03-08");
  const [mtgTime, setMtgTime] = useState("11:00");

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const notify = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  // Honor deepLinkParams.perm if navigated directly to Permissions
  useEffect(() => {
    if (deepLinkParams?.perm === "1") {
      setIsPermissionsOpen(true);
      setDeepLinkParams({});
    }
  }, [deepLinkParams, setDeepLinkParams]);

  const selectPermission = (perm: PermissionRecord) => {
    setSelectedPermId(perm.id);
    setEditPermStatus(perm.status);
    setEditPermDoc(perm.supportingDocument || "");
    setEditPermRef(perm.referenceNumber || "");
    setEditPermNotes(perm.notes || "");
    setEditPermDeadline(perm.deadline);
    setEditPermAdminConfirm(perm.status === "Approved");
    setPermError(null);
    setIsAddingPerm(false);
  };

  const openPermissionsAt = (perm?: PermissionRecord, startAdding = false) => {
    setIsPermissionsOpen(true);
    setPermError(null);
    if (startAdding) {
      setIsAddingPerm(true);
      setSelectedPermId(null);
      return;
    }
    setIsAddingPerm(false);
    if (perm) {
      selectPermission(perm);
    } else if (permissions.length > 0 && !selectedPermId) {
      const firstUrgent =
        permissions.find((p) => p.status !== "Approved" && p.status !== "Not Applicable") ||
        permissions[0];
      selectPermission(firstUrgent);
    }
  };

  // Derived Financial KPIs
  const totalInvoiced = useMemo(
    () => Number(invoices.reduce((s, inv) => s + inv.amount, 0).toFixed(2)),
    [invoices]
  );

  const targetPct = useMemo(
    () =>
      Number(
        Math.min(100, (metrics.reconciledCashCollected / COMMITTED_CASH_TARGET_LAKHS) * 100).toFixed(
          1
        )
      ),
    [metrics.reconciledCashCollected]
  );

  const remainingToTarget = useMemo(
    () =>
      Number(
        Math.max(0, COMMITTED_CASH_TARGET_LAKHS - metrics.reconciledCashCollected).toFixed(2)
      ),
    [metrics.reconciledCashCollected]
  );

  // Deal Pipeline Counts
  const pipelineStats = useMemo(() => {
    const qualified = opportunities.filter((o) => o.stage === "Qualified").length;
    const conversation = opportunities.filter((o) => o.stage === "Conversation").length;
    const proposal = opportunities.filter((o) => o.stage === "Proposal").length;
    const negotiation = opportunities.filter((o) => o.stage === "Negotiation").length;
    const signed = opportunities.filter((o) => o.stage === "Signed / Confirmed").length;
    const totalDeals = opportunities.length;
    return { qualified, conversation, proposal, negotiation, signed, totalDeals };
  }, [opportunities]);

  // Permissions Summary & Preview Items
  const permSummary = useMemo(() => {
    const applicable = permissions.filter((p) => p.status !== "Not Applicable");
    const approved = applicable.filter((p) => p.status === "Approved");
    const issue = applicable.filter((p) => p.status === "Rejected" || p.status === "Expired");
    const pending = applicable.filter(
      (p) => p.status === "Not Started" || p.status === "In Progress" || p.status === "Submitted"
    );
    const completionPct =
      applicable.length > 0 ? Math.round((approved.length / applicable.length) * 100) : 0;

    const sortedPending = [...pending, ...issue].sort((a, b) =>
      a.deadline.localeCompare(b.deadline)
    );
    const previewList = [...approved.slice(0, 4), ...sortedPending.slice(0, 8)].slice(0, 12);

    return {
      applicableCount: applicable.length,
      approvedCount: approved.length,
      pendingCount: pending.length,
      issueCount: issue.length,
      completionPct,
      urgentPending: sortedPending,
      previewList,
    };
  }, [permissions]);

  // Team Summary Metrics & Top Contributors
  const teamStats = useMemo(() => {
    const refDate = "2025-03-03";
    const memberMetrics = computeAllTeamMetrics(tasks, opportunities, payments, meetings);
    const completedTasks = tasks.filter((t) => t.status === "COMPLETED").length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== "COMPLETED" && t.dueDate < refDate
    ).length;
    const activeTasks = Math.max(
      0,
      tasks.filter((t) => t.status !== "COMPLETED").length - overdueTasks
    );
    const highLoadCount = memberMetrics.filter((m) => m.workloadPct >= 70).length;
    const totalTasks = Math.max(1, activeTasks + completedTasks + overdueTasks);
    const completedBarPct = Math.round((completedTasks / totalTasks) * 100);
    const activeBarPct = Math.round((activeTasks / totalTasks) * 100);
    const overdueBarPct = Math.max(0, 100 - completedBarPct - activeBarPct);
    const upcomingMeetingsCount = meetings.filter((m) => m.status !== "Completed").length;
    const topContributors = [...memberMetrics]
      .sort(
        (a, b) =>
          b.cashCollectedLakhs - a.cashCollectedLakhs ||
          b.attributedSignedLakhs - a.attributedSignedLakhs
      )
      .slice(0, 4);

    return {
      memberCount: EVENT_CONFIG.team.length,
      activeTasks,
      completedTasks,
      overdueTasks,
      highLoadCount,
      upcomingMeetingsCount,
      completedBarPct,
      activeBarPct,
      overdueBarPct,
      topContributors,
    };
  }, [tasks, opportunities, payments, meetings]);

  const topOpenDeals = useMemo(
    () =>
      [...opportunities]
        .filter((o) => o.status === "OPEN")
        .sort((a, b) => b.cashValue - a.cashValue)
        .slice(0, 4),
    [opportunities]
  );

  // Sourcing Performance (Direct Acquisition Channels allocation = ₹57.7L)
  const sourcingRows = useMemo(() => {
    const computed = computeStrategyMetrics(strategies, opportunities, payments, tasks);
    const channels = computed.filter((s) => ["STR-001", "STR-003", "STR-005"].includes(s.id));
    const total = Number(
      channels.reduce((sum, s) => sum + s.modelledAllocationLakhs, 0).toFixed(1)
    );
    const cleanLabels: Record<string, string> = {
      "STR-001": "Referrals",
      "STR-003": "Renewals",
      "STR-005": "Inbound",
    };
    const items = channels.map((s) => ({
      id: s.id,
      code: cleanLabels[s.id] || s.name,
      name: s.name,
      amount: s.modelledAllocationLakhs,
      sharePct: total > 0 ? Math.round((s.modelledAllocationLakhs / total) * 100) : 0,
    }));
    return { total, items };
  }, [strategies, opportunities, payments, tasks]);

  // Upcoming Activities (up to 6 combined next items across meetings, urgent tasks, permission deadlines)
  const upcomingActivities = useMemo(() => {
    type ActivityItem = {
      id: string;
      dateLabel: string;
      title: string;
      context: string;
      meta: string;
      onClick: () => void;
    };

    const items: ActivityItem[] = [];

    meetings
      .filter((m) => m.status !== "Completed")
      .slice(0, 3)
      .forEach((m) => {
        const dt = new Date(`${m.date}T12:00:00`);
        const label = Number.isNaN(dt.getTime())
          ? m.date.slice(5)
          : dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        items.push({
          id: `MTG-${m.id}`,
          dateLabel: label,
          title: `${m.company} — ${m.title}`,
          context: m.memberNames[0] || "Team",
          meta: `${m.startTime} IST`,
          onClick: () => setCurrentWorkspace("FINANCE_TEAM_OPS", { team: "CALENDAR" }),
        });
      });

    const refDate = "2025-03-03";
    tasks
      .filter(
        (t) =>
          t.status !== "COMPLETED" &&
          (t.priority === "CRITICAL" || t.priority === "HIGH" || t.dueDate < refDate)
      )
      .slice(0, 2)
      .forEach((t) => {
        items.push({
          id: `TSK-${t.id}`,
          dateLabel: t.dueDate.slice(5),
          title: t.title,
          context: t.assignedTo,
          meta: t.dueDate < refDate ? "Due" : t.dueDate.slice(5),
          onClick: () => setCurrentWorkspace("FINANCE_TEAM_OPS", { team: "TASKS" }),
        });
      });

    permSummary.urgentPending.slice(0, 2).forEach((p) => {
      items.push({
        id: `PRM-${p.id}`,
        dateLabel: p.deadline.slice(5),
        title: p.name,
        context: p.authority,
        meta: p.status,
        onClick: () => openPermissionsAt(p),
      });
    });

    return items.slice(0, 6);
  }, [meetings, tasks, permSummary.urgentPending, setCurrentWorkspace]);

  // Prioritized & Deduplicated Alerts (up to 6, strictly orange indicators)
  const topAlerts = useMemo(() => {
    const riskQueue = buildPaymentRiskQueue(opportunities, invoices, payments);
    const dueSoonRows = riskQueue.filter(
      (r) => r.riskTag === "Overdue" || r.riskTag === "Due Soon"
    );
    const overdueTaskCount = teamStats.overdueTasks;
    const expiredOrRejectedCount = permSummary.issueCount;
    const urgentPendingPerm = permSummary.urgentPending[0];
    const secondUrgentPerm = permSummary.urgentPending[1];
    const highValueNegotiations = opportunities.filter(
      (o) => o.stage === "Negotiation" && o.cashValue >= 1.5
    );

    const list: { id: string; text: string; onClick: () => void }[] = [];

    if (dueSoonRows.length > 0) {
      const topDueNames = dueSoonRows
        .slice(0, 2)
        .map((r) => r.brandName.split(" ")[0])
        .join(", ");
      list.push({
        id: "ALT-PAY",
        text: `${dueSoonRows.length} open invoices due (${topDueNames} · ₹${metrics.outstandingReceivables.toFixed(1)}L)`,
        onClick: () => setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: "OUTSTANDING" }),
      });
    }
    if (overdueTaskCount > 0) {
      list.push({
        id: "ALT-TSK",
        text: `${overdueTaskCount} tasks past due date need owner follow-up`,
        onClick: () => setCurrentWorkspace("FINANCE_TEAM_OPS", { team: "TASKS" }),
      });
    }
    if (expiredOrRejectedCount > 0) {
      list.push({
        id: "ALT-PERM-ISSUE",
        text: `${expiredOrRejectedCount} permission requires renewal or resubmission`,
        onClick: () => openPermissionsAt(permSummary.urgentPending[0]),
      });
    }
    if (urgentPendingPerm) {
      list.push({
        id: "ALT-PERM-PEND",
        text: `${urgentPendingPerm.name} clearance pending (${urgentPendingPerm.deadline})`,
        onClick: () => openPermissionsAt(urgentPendingPerm),
      });
    }
    if (secondUrgentPerm) {
      list.push({
        id: "ALT-PERM-2",
        text: `${secondUrgentPerm.name} awaiting ${secondUrgentPerm.authority}`,
        onClick: () => openPermissionsAt(secondUrgentPerm),
      });
    }
    if (highValueNegotiations.length > 0) {
      list.push({
        id: "ALT-NEG",
        text: `${highValueNegotiations.length} anchor negotiations active (${highValueNegotiations.map((o) => o.brandName.split(" ")[0]).join(", ")})`,
        onClick: () => setCurrentWorkspace("DEAL_ROOM", { stage: "Negotiation" }),
      });
    }

    return list.slice(0, 6);
  }, [
    opportunities,
    invoices,
    payments,
    metrics.outstandingReceivables,
    teamStats.overdueTasks,
    permSummary,
    setCurrentWorkspace,
  ]);

  // Filtered Permissions inside Modal
  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return permissions.filter((p) => {
      if (permCategoryFilter !== "ALL" && p.category !== permCategoryFilter) return false;
      if (permStatusFilter !== "ALL" && p.status !== permStatusFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.authority.toLowerCase().includes(q) &&
        !p.owner.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [permissions, permCategoryFilter, permStatusFilter, permSearch]);

  const selectedPermission = useMemo(
    () => permissions.find((p) => p.id === selectedPermId) || null,
    [permissions, selectedPermId]
  );

  // Handlers
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = settingsName.trim() || DEFAULT_FESTIVAL_SETTINGS.festivalName;
    const safeCity = settingsCity.trim() || DEFAULT_FESTIVAL_SETTINGS.city;
    const safeDate = settingsDate || "2027-03-20";
    const safeTime = settingsTime || "00:00";
    const nextIso = `${safeDate}T${safeTime}:00+05:30`;

    updateFestivalSettings({
      festivalName: safeName,
      city: safeCity,
      targetIso: nextIso,
      isProvisionalTime: settingsProvisional,
    });
    setIsSettingsOpen(false);
    notify(`Event countdown updated to ${formatIstDateTimeLabel(nextIso)}`);
  };

  const handleAddPermissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPermName.trim() || !newPermAuthority.trim()) return;
    const created = addPermission({
      name: newPermName.trim(),
      category: newPermCategory,
      authority: newPermAuthority.trim(),
      requirementType: newPermReqType,
      owner: newPermOwner,
      status: newPermStatus === "Approved" ? "Submitted" : newPermStatus,
      deadline: newPermDeadline,
    });
    setNewPermName("");
    setNewPermAuthority("");
    setIsAddingPerm(false);
    selectPermission(created);
    notify(`Added permission "${created.name}"`);
  };

  const handleSaveSelectedPermission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPermission) return;

    if (editPermStatus === "Approved") {
      if (!editPermAdminConfirm) {
        setPermError("Admin confirmation is required before marking a permission Approved.");
        return;
      }
      if (!editPermDoc.trim() && !editPermRef.trim()) {
        setPermError("Attach a supporting document name or reference number before approving.");
        return;
      }
    }

    updatePermission(
      selectedPermission.id,
      {
        status: editPermStatus,
        supportingDocument: editPermDoc.trim() || undefined,
        referenceNumber: editPermRef.trim() || undefined,
        notes: editPermNotes.trim() || undefined,
        deadline: editPermDeadline || selectedPermission.deadline,
      },
      "Pradyumna Sakinala",
      editPermAdminConfirm
    );
    setPermError(null);
    notify(`Updated "${selectedPermission.name}" (${editPermStatus})`);
  };

  const handleSaveQuickMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mtgTitle.trim()) return;
    const [hStr, mStr] = mtgTime.split(":");
    const endH = String(Math.min(23, (Number(hStr) || 11) + 1)).padStart(2, "0");
    const endM = String(Number(mStr) || 0).padStart(2, "0");

    const created: TeamMeeting = {
      id: `MTG-${Date.now().toString().slice(-4)}`,
      title: mtgTitle.trim(),
      date: mtgDate,
      startTime: mtgTime,
      endTime: `${endH}:${endM}`,
      memberNames: [mtgOwner],
      externalContact: "Sponsor Contact",
      company: mtgCompany,
      strategyId: "STR-001",
      meetingType: "Sponsor Meeting",
      locationOrLink: "Google Meet · IST",
      status: "Scheduled",
    };

    const nextMeetings = [created, ...meetings];
    setMeetings(nextMeetings);
    try {
      const saved = localStorage.getItem("meridian-finance-team-v2");
      const parsed = saved ? JSON.parse(saved) : {};
      localStorage.setItem(
        "meridian-finance-team-v2",
        JSON.stringify({ ...parsed, meetings: nextMeetings })
      );
    } catch {
      // ignore storage errors
    }

    setMtgTitle("");
    setIsMeetingModalOpen(false);
    notify(`Meeting scheduled with ${mtgCompany}`);
  };

  return (
    <div className="flex-1 min-h-0 w-full overflow-y-auto px-4 lg:px-6 py-3.5 lg:py-4 flex flex-col gap-3.5 lg:gap-4 bg-[#FAFAFA]">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-12 right-6 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-[#F97316]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. HERO COUNTDOWN & READINESS BANNER */}
      <section className="relative shrink-0 rounded-2xl border border-slate-200/90 bg-white px-5 py-5 lg:px-8 lg:py-7 min-h-[144px] lg:min-h-[164px] flex flex-col justify-center shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
        {/* Warm Orange Wave Backdrop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 900 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 h-full w-3/4 lg:w-3/5 opacity-90"
        >
          <defs>
            <linearGradient id="meridianHeroWave1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF7ED" stopOpacity="0.1" />
              <stop offset="55%" stopColor="#FED7AA" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="meridianHeroWave2" x1="0%" y1="20%" x2="100%" y2="90%">
              <stop offset="0%" stopColor="#FFEDD5" stopOpacity="0.05" />
              <stop offset="60%" stopColor="#FDBA74" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <path
            d="M180,220 C360,180 460,110 610,120 C750,130 820,40 900,15 L900,220 Z"
            fill="url(#meridianHeroWave1)"
          />
          <path
            d="M280,220 C430,195 540,145 690,155 C790,162 845,95 900,65 L900,220 Z"
            fill="url(#meridianHeroWave2)"
          />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Event Identity */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-3xl lg:text-[34px] font-bold tracking-tight text-slate-900 leading-tight">
                {festivalSettings.festivalName}
              </h1>
              <button
                type="button"
                onClick={openSettingsModal}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-white/90 text-slate-600 hover:border-orange-300 hover:text-[#EA580C] hover:bg-orange-50/70 transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Event Settings</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
              <span className="font-medium text-slate-700">{festivalSettings.city}</span>
              <span className="text-slate-300">|</span>
              <span>{formatIstDateTimeLabel(festivalSettings.targetIso)}</span>
              {festivalSettings.isProvisionalTime && (
                <span className="px-1.5 py-0.5 rounded bg-orange-50 text-[#EA580C] border border-orange-200/80 text-[10px] font-medium">
                  Provisional
                </span>
              )}
            </div>
          </div>

          {/* Center Executive Readiness Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 lg:gap-5 bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-2xl px-4 lg:px-6 py-3 lg:py-3.5 shadow-[0_1px_6px_rgba(15,23,42,0.03)]">
            <div>
              <div className="text-[11px] lg:text-xs font-semibold uppercase tracking-wide text-slate-500">Confirmed</div>
              <div className="text-lg lg:text-2xl font-bold text-[#15803D] tabular-nums mt-0.5 leading-tight">
                {pipelineStats.signed} Deals
              </div>
            </div>
            <div>
              <div className="text-[11px] lg:text-xs font-semibold uppercase tracking-wide text-slate-500">Collection Rate</div>
              <div className="text-lg lg:text-2xl font-bold text-slate-900 tabular-nums mt-0.5 leading-tight">
                {metrics.signedCashValue > 0
                  ? `${Math.round((metrics.reconciledCashCollected / metrics.signedCashValue) * 100)}%`
                  : "0%"}
              </div>
            </div>
            <div>
              <div className="text-[11px] lg:text-xs font-semibold uppercase tracking-wide text-slate-500">Open Pipeline</div>
              <div className="text-lg lg:text-2xl font-bold text-[#EA580C] tabular-nums mt-0.5 leading-tight">
                ₹{metrics.activePipelineValue.toFixed(1)}L
              </div>
            </div>
            <div>
              <div className="text-[11px] lg:text-xs font-semibold uppercase tracking-wide text-slate-500">Team Active</div>
              <div className="text-lg lg:text-2xl font-bold text-slate-900 tabular-nums mt-0.5 leading-tight">
                {teamStats.memberCount} Members
              </div>
            </div>
          </div>

          {/* Live Countdown Timer */}
          <div className="flex flex-col items-start lg:items-center lg:pr-10">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {countdown.isReached ? "Festival Target Reached" : "Fest in"}
            </span>
            <div className="flex items-start gap-2 sm:gap-3 tabular-nums">
              {[
                { label: "Days", value: String(countdown.days) },
                { label: "Hours", value: pad2(countdown.hours) },
                { label: "Minutes", value: pad2(countdown.minutes) },
                { label: "Seconds", value: pad2(countdown.seconds) },
              ].map((seg, idx) => (
                <React.Fragment key={seg.label}>
                  <div className="flex flex-col items-center min-w-[44px] sm:min-w-[52px]">
                    <span className="text-3xl sm:text-[34px] leading-none font-bold tracking-tight text-[#15803D]">
                      {seg.value}
                    </span>
                    <span className="text-[10.5px] font-medium text-slate-500 mt-1.5">
                      {seg.label}
                    </span>
                  </div>
                  {idx < 3 && (
                    <span className="text-2xl sm:text-3xl font-bold text-[#15803D]/70 leading-none pt-0.5">
                      :
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. TOP 6 CLICKABLE FINANCIAL KPI STRIP */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          {
            id: "OVERVIEW",
            label: "Target",
            value: `₹${COMMITTED_CASH_TARGET_LAKHS.toFixed(1)}L`,
            icon: Target,
            iconBg: "bg-orange-50 text-[#EA580C] border-orange-100",
            valueClass: "text-slate-900",
          },
          {
            id: "SIGNED",
            label: "Signed",
            value: `₹${metrics.signedCashValue.toFixed(1)}L`,
            icon: Handshake,
            iconBg: "bg-orange-50 text-[#EA580C] border-orange-100",
            valueClass: "text-slate-900",
          },
          {
            id: "INVOICED",
            label: "Invoiced",
            value: `₹${totalInvoiced.toFixed(2)}L`,
            icon: FileText,
            iconBg: "bg-orange-50 text-[#EA580C] border-orange-100",
            valueClass: "text-slate-900",
          },
          {
            id: "COLLECTED",
            label: "Collected",
            value: `₹${metrics.reconciledCashCollected.toFixed(2)}L`,
            icon: Wallet,
            iconBg: "bg-emerald-50 text-[#15803D] border-emerald-200",
            valueClass: "text-[#15803D]",
          },
          {
            id: "OUTSTANDING",
            label: "Outstanding",
            value: `₹${metrics.outstandingReceivables.toFixed(2)}L`,
            icon: Clock,
            iconBg: "bg-orange-50 text-[#EA580C] border-orange-100",
            valueClass: "text-slate-900",
          },
          {
            id: "INKIND",
            label: "In-Kind",
            value: `₹${metrics.inKindSignedValue.toFixed(1)}L`,
            icon: Gift,
            iconBg: "bg-orange-50 text-[#EA580C] border-orange-100",
            valueClass: "text-slate-900",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.id}
              type="button"
              onClick={() => setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: kpi.id })}
              className="group text-left rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-orange-300 hover:shadow-md transition-all flex items-center gap-3.5"
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div
                  className={`text-lg lg:text-xl font-bold tabular-nums leading-tight truncate ${kpi.valueClass}`}
                >
                  {kpi.value}
                </div>
                <div className="text-xs font-medium text-slate-500 mt-0.5 flex items-center gap-1">
                  <span>{kpi.label}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#EA580C] transition-opacity" />
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* 3. MIDDLE 3-COLUMN STRATEGIC GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card A: Target Progress + Collection Ledger Breakdown */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: "OVERVIEW" })}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: "OVERVIEW" });
            }
          }}
          className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-orange-300 transition-all cursor-pointer flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-slate-900">Target Progress</h2>
              <div className="text-sm font-bold tabular-nums">
                <span className="text-[#EA580C]">
                  ₹{metrics.reconciledCashCollected.toFixed(2)}L
                </span>
                <span className="text-slate-400 mx-1">/</span>
                <span className="text-slate-800">₹{COMMITTED_CASH_TARGET_LAKHS.toFixed(1)}L</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-3 rounded-full bg-orange-50 border border-orange-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#15803D] transition-all duration-300"
                  style={{ width: `${Math.max(4, targetPct)}%` }}
                />
              </div>
              <span className="text-sm font-bold text-[#15803D] tabular-nums">{targetPct}%</span>
            </div>

            {/* 2x2 Cash Breakdown Filling Card */}
            <div className="grid grid-cols-2 gap-2.5 pt-1 tabular-nums">
              <div className="rounded-xl bg-[#FAFAFA] border border-slate-200/80 px-3 py-2">
                <div className="text-[10px] font-medium text-slate-500">Signed Cash</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  ₹{metrics.signedCashValue.toFixed(1)}L ({pipelineStats.signed} deals)
                </div>
              </div>
              <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/70 px-3 py-2">
                <div className="text-[10px] font-medium text-[#15803D]">Reconciled Cash</div>
                <div className="text-sm font-bold text-[#15803D] mt-0.5">
                  ₹{metrics.reconciledCashCollected.toFixed(2)}L
                </div>
              </div>
              <div className="rounded-xl bg-orange-50/60 border border-orange-200/70 px-3 py-2">
                <div className="text-[10px] font-medium text-[#EA580C]">Open Receivables</div>
                <div className="text-sm font-bold text-[#EA580C] mt-0.5">
                  ₹{metrics.outstandingReceivables.toFixed(2)}L
                </div>
              </div>
              <div className="rounded-xl bg-[#FAFAFA] border border-slate-200/80 px-3 py-2">
                <div className="text-[10px] font-medium text-slate-500">Gap to Target</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  ₹{remainingToTarget.toFixed(2)}L
                </div>
              </div>
            </div>
          </div>

          {/* Modelled Scenario Markers */}
          <div className="pt-3 border-t border-slate-100">
            <div className="relative flex items-start justify-between pt-1">
              <div className="absolute top-2.5 left-4 right-4 h-px bg-slate-200" />
              {FINANCE_SCENARIOS.map((sc) => (
                <div key={sc.id} className="relative z-10 flex flex-col items-center text-center">
                  <span
                    className={`w-3 h-3 rounded-full border-2 bg-white ${
                      sc.id === "BASE"
                        ? "border-[#15803D] bg-[#15803D]"
                        : sc.id === "TARGET"
                        ? "border-[#EA580C]"
                        : "border-slate-300"
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-800 tabular-nums mt-1.5">
                    ₹{sc.modelledCashLakhs}L
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {sc.label} ({sc.deals})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Card B: Deal Pipeline + Priority Open Deals */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-slate-900">Deal Pipeline</h2>
            <button
              type="button"
              onClick={() => setCurrentWorkspace("DEAL_ROOM")}
              className="text-xs font-medium text-slate-500 hover:text-[#EA580C] transition-colors tabular-nums"
            >
              {pipelineStats.totalDeals} Deals · ₹{metrics.activePipelineValue.toFixed(1)}L open
            </button>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            {[
              {
                stage: "Qualified",
                label: "Qualified",
                count: pipelineStats.qualified,
                boxClass: "bg-emerald-50/70 border-emerald-200/80 text-[#15803D]",
              },
              {
                stage: "Proposal",
                label: "Proposal",
                count: pipelineStats.proposal,
                boxClass: "bg-orange-50/80 border-orange-200/80 text-[#EA580C]",
              },
              {
                stage: "Negotiation",
                label: "Negotiation",
                count: pipelineStats.negotiation,
                boxClass: "bg-orange-50/80 border-orange-200/80 text-[#EA580C]",
              },
              {
                stage: "Signed / Confirmed",
                label: "Signed",
                count: pipelineStats.signed,
                boxClass: "bg-emerald-50/90 border-emerald-200 text-[#15803D]",
              },
            ].map((item, idx) => (
              <React.Fragment key={item.stage}>
                <button
                  type="button"
                  onClick={() => setCurrentWorkspace("DEAL_ROOM", { stage: item.stage })}
                  className={`flex-1 rounded-xl border px-2 py-2.5 text-center hover:shadow-sm transition-all ${item.boxClass}`}
                >
                  <div className="text-xl font-bold tabular-nums leading-tight">{item.count}</div>
                  <div className="text-[11px] font-medium text-slate-700 mt-1 truncate">
                    {item.label}
                  </div>
                </button>
                {idx < 3 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
              </React.Fragment>
            ))}
          </div>

          {/* Priority Open Opportunities List */}
          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-1">
            {topOpenDeals.map((opp) => (
              <button
                key={opp.id}
                type="button"
                onClick={() => setCurrentWorkspace("DEAL_ROOM", { stage: opp.stage })}
                className="w-full py-1.5 flex items-center justify-between gap-2 text-left hover:bg-orange-50/50 rounded px-1 -mx-1 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {opp.brandName}
                  </div>
                  <div className="text-[10.5px] text-slate-500 truncate">{opp.owner}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-orange-50 text-[#EA580C] border border-orange-200/70">
                    {opp.stage}
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    ₹{opp.cashValue.toFixed(1)}L
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Card C: Permissions Summary (12 Clearances) */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => openPermissionsAt()}
              className="text-[15px] font-semibold text-slate-900 hover:text-[#EA580C] transition-colors text-left"
            >
              Permissions
            </button>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-[#15803D] border border-emerald-200 text-xs font-bold tabular-nums">
                {permSummary.approvedCount} / {permSummary.applicableCount} (
                {permSummary.completionPct}%)
              </span>
              <button
                type="button"
                onClick={() => openPermissionsAt()}
                className="text-xs font-semibold text-[#EA580C] hover:underline"
              >
                Register
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 flex-1 content-center">
            {permSummary.previewList.map((perm) => {
              const isApproved = perm.status === "Approved";
              return (
                <button
                  key={perm.id}
                  type="button"
                  onClick={() => openPermissionsAt(perm)}
                  className="flex items-center justify-between gap-2 text-left text-xs py-1 rounded hover:bg-orange-50/50 px-1.5 -mx-1.5 transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {isApproved ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-[#EA580C] bg-orange-50 shrink-0" />
                    )}
                    <span
                      className={`truncate ${
                        isApproved ? "text-slate-700" : "font-medium text-slate-900"
                      }`}
                    >
                      {perm.name}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-3">
              <span className="text-[#15803D] font-medium">
                Approved: {permSummary.approvedCount}
              </span>
              <span className="text-[#EA580C] font-medium">
                Pending: {permSummary.pendingCount}
              </span>
              {permSummary.issueCount > 0 && (
                <span className="text-slate-700 font-semibold">
                  Issues: {permSummary.issueCount}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => openPermissionsAt(undefined, true)}
              className="font-semibold text-[#EA580C] hover:underline"
            >
              + Add
            </button>
          </div>
        </div>
      </section>

      {/* 4. BOTTOM 4-COLUMN OPERATIONAL GRID */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        {/* Card 1: Team Summary + Top Active Contributors */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setCurrentWorkspace("FINANCE_TEAM_OPS", { team: "PERFORMANCE" })}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setCurrentWorkspace("FINANCE_TEAM_OPS", { team: "PERFORMANCE" });
            }
          }}
          className="lg:col-span-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-orange-300 transition-all cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-900">Team</h2>
            <span className="text-xs font-medium text-slate-500">
              {teamStats.memberCount} Members
            </span>
          </div>

          <div>
            <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100">
              <div
                className="bg-[#15803D] h-full"
                style={{ width: `${teamStats.completedBarPct}%` }}
              />
              <div
                className="bg-[#FB923C] h-full"
                style={{ width: `${teamStats.activeBarPct}%` }}
              />
              <div
                className="bg-[#EA580C] h-full"
                style={{ width: `${teamStats.overdueBarPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200 mt-3 text-center">
              <div className="px-1">
                <div className="text-lg font-bold text-[#15803D] tabular-nums">
                  {teamStats.completedTasks}
                </div>
                <div className="text-[10.5px] font-medium text-slate-500">Completed</div>
              </div>
              <div className="px-1">
                <div className="text-lg font-bold text-[#EA580C] tabular-nums">
                  {teamStats.activeTasks}
                </div>
                <div className="text-[10.5px] font-medium text-slate-500">Active</div>
              </div>
              <div className="px-1">
                <div className="text-lg font-bold text-slate-900 tabular-nums">
                  {teamStats.overdueTasks}
                </div>
                <div className="text-[10.5px] font-medium text-slate-500">Overdue</div>
              </div>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-xs tabular-nums">
            {teamStats.topContributors.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-800 truncate">{m.name}</span>
                <span className="text-[11px] shrink-0">
                  <span className="font-bold text-[#15803D]">
                    ₹{m.cashCollectedLakhs.toFixed(2)}L
                  </span>{" "}
                  <span className="text-slate-400">/ ₹{m.attributedSignedLakhs.toFixed(1)}L</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Sourcing Performance + Historical Channel Evidence */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: "OVERVIEW" })}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: "OVERVIEW" });
            }
          }}
          className="lg:col-span-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] hover:border-orange-300 transition-all cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-900">Sourcing Performance</h2>
            <span className="text-sm font-bold text-[#EA580C] tabular-nums">
              ₹{sourcingRows.total.toFixed(1)}L
            </span>
          </div>

          <div className="space-y-3">
            {sourcingRows.items.map((row) => (
              <div key={row.id} className="grid grid-cols-[74px_52px_1fr_32px] items-center gap-2">
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-orange-50 text-[#EA580C] border border-orange-200/70 text-center">
                  {row.code}
                </span>
                <span className="text-xs font-bold text-slate-900 tabular-nums">
                  ₹{row.amount.toFixed(1)}L
                </span>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#15803D]"
                    style={{ width: `${row.sharePct}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-500 text-right tabular-nums">
                  {row.sharePct}%
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-slate-100 space-y-1.5 text-[11px] tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Relationship-led (48 att · 25 opps)</span>
              <span className="font-bold text-[#15803D]">24 won · ₹20.0L</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Cold outbound (278 att · 23 opps)</span>
              <span className="font-semibold text-[#EA580C]">₹10.2L open</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Reactivation (44 att · 10 opps)</span>
              <span className="font-semibold text-[#EA580C]">₹4.2L open</span>
            </div>
          </div>
        </div>

        {/* Card 3: Upcoming Activities (up to 6) */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-slate-900">Upcoming</h2>
            <button
              type="button"
              onClick={() => setCurrentWorkspace("FINANCE_TEAM_OPS", { team: "CALENDAR" })}
              className="text-xs font-medium text-[#EA580C] hover:underline"
            >
              Calendar
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {upcomingActivities.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={act.onClick}
                className="w-full text-left flex items-center justify-between gap-2.5 py-1 px-1.5 -mx-1.5 rounded-lg hover:bg-orange-50/60 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-semibold text-slate-500 w-11 shrink-0 tabular-nums">
                    {act.dateLabel}
                  </span>
                  <span className="text-xs font-medium text-slate-900 truncate">{act.title}</span>
                </div>
                <span className="text-[11px] font-medium text-slate-500 shrink-0 tabular-nums">
                  {act.meta}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Card 4: Alerts (up to 6, strictly orange indicators) */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold text-slate-900">Alerts</h2>
              <span className="px-2 py-0.5 rounded-md bg-orange-50 text-[#EA580C] border border-orange-200 text-xs font-bold tabular-nums">
                {topAlerts.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setCurrentWorkspace("FINANCE_TEAM_OPS", { fin: "ALERTS" })}
              className="text-xs font-medium text-[#EA580C] hover:underline"
            >
              View all
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {topAlerts.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={alt.onClick}
                className="w-full text-left flex items-start gap-2.5 py-0.5 px-1.5 -mx-1.5 rounded-lg hover:bg-orange-50/60 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-[#F97316] mt-1.5 shrink-0" />
                <span className="text-xs text-slate-700 leading-snug">{alt.text}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PURE DECORATIVE FOOTER DESIGN BANNER (NO TEXT OR BUTTONS) */}
      <div
        aria-hidden="true"
        className="w-full h-[60px] lg:h-[68px] shrink-0 rounded-2xl border border-orange-200/70 bg-white relative overflow-hidden shadow-[0_1px_4px_rgba(15,23,42,0.03)]"
      >
        <svg
          viewBox="0 0 1600 180"
          preserveAspectRatio="none"
          className="w-full h-full block"
        >
          <defs>
            <linearGradient id="homeBannerBaseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="45%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#FFEDD5" />
            </linearGradient>
            <linearGradient id="homeBannerWaveA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#FB923C" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0.58" />
            </linearGradient>
            <linearGradient id="homeBannerWaveB" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F97316" stopOpacity="0.48" />
              <stop offset="50%" stopColor="#FED7AA" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.2" />
            </linearGradient>
            <pattern id="homeBannerDots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="4" cy="4" r="1.4" fill="#FB923C" fillOpacity="0.22" />
            </pattern>
          </defs>

          <rect x="0" y="0" width="1600" height="180" fill="url(#homeBannerBaseGrad)" />
          <rect x="0" y="0" width="1600" height="180" fill="url(#homeBannerDots)" />

          <path
            d="M0,130 C240,55 480,165 760,92 C1040,20 1280,150 1600,64 L1600,180 L0,180 Z"
            fill="url(#homeBannerWaveA)"
          />
          <path
            d="M0,158 C320,98 620,38 920,118 C1180,184 1390,94 1600,122 L1600,180 L0,180 Z"
            fill="url(#homeBannerWaveB)"
          />
          <path
            d="M0,96 C290,148 590,28 890,104 C1170,174 1400,56 1600,98"
            fill="none"
            stroke="#EA580C"
            strokeOpacity="0.24"
            strokeWidth="2"
          />
          <circle cx="1420" cy="48" r="34" fill="none" stroke="#F97316" strokeOpacity="0.22" strokeWidth="1.5" />
          <circle cx="1420" cy="48" r="56" fill="none" stroke="#FB923C" strokeOpacity="0.16" strokeWidth="1.5" />
          <circle cx="180" cy="54" r="28" fill="none" stroke="#FB923C" strokeOpacity="0.2" strokeWidth="1.5" />
        </svg>
      </div>

      {/* EVENT SETTINGS MODAL */}
      <Modal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        title="Festival Event Settings"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Festival Name
              </label>
              <input
                type="text"
                value={settingsName}
                onChange={(e) => setSettingsName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={settingsCity}
                onChange={(e) => setSettingsCity(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Date (IST)
              </label>
              <input
                type="date"
                value={settingsDate}
                onChange={(e) => setSettingsDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Time (Asia/Kolkata IST)
              </label>
              <input
                type="time"
                value={settingsTime}
                onChange={(e) => setSettingsTime(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={settingsProvisional}
              onChange={(e) => setSettingsProvisional(e.target.checked)}
              className="rounded border-slate-300 text-[#EA580C] focus:ring-orange-400"
            />
            <span>Mark target date/time as provisional</span>
          </label>

          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setSettingsName(DEFAULT_FESTIVAL_SETTINGS.festivalName);
                setSettingsCity(DEFAULT_FESTIVAL_SETTINGS.city);
                setSettingsDate("2027-03-20");
                setSettingsTime("00:00");
                setSettingsProvisional(true);
              }}
              className="text-xs font-medium text-slate-500 hover:text-[#EA580C]"
            >
              Reset to Mar 20, 2027 (IST)
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C]"
              >
                Save Event Settings
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* QUICK SCHEDULE MEETING MODAL */}
      <Modal
        isOpen={isMeetingModalOpen}
        onClose={() => setIsMeetingModalOpen(false)}
        title="Schedule Sponsor Meeting"
        subtitle="Adds directly to Team Calendar and Home Upcoming list"
      >
        <form onSubmit={handleSaveQuickMeeting} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Meeting Title</label>
            <input
              type="text"
              placeholder="e.g. Carnival Night Deliverable Alignment"
              value={mtgTitle}
              onChange={(e) => setMtgTitle(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
              <CompanyComboInput
                value={mtgCompany}
                onChange={(name) => setMtgCompany(name)}
                placeholder="Type or select any company…"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Owner</label>
              <select
                value={mtgOwner}
                onChange={(e) => setMtgOwner(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              >
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={mtgDate}
                onChange={(e) => setMtgDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Start Time (24h IST)
              </label>
              <input
                type="time"
                value={mtgTime}
                onChange={(e) => setMtgTime(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-400"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsMeetingModalOpen(false)}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C]"
            >
              Schedule Meeting
            </button>
          </div>
        </form>
      </Modal>

      {/* FULL PERMISSIONS REGISTER MODAL */}
      <Modal
        isOpen={isPermissionsOpen}
        onClose={() => setIsPermissionsOpen(false)}
        title="Festival Permissions Register"
        subtitle={`${permSummary.approvedCount} of ${permSummary.applicableCount} applicable clearances approved (${permSummary.completionPct}%)`}
      >
        <div className="space-y-4">
          {/* Top Filters & Add Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={permCategoryFilter}
                onChange={(e) =>
                  setPermCategoryFilter(e.target.value as "ALL" | PermissionCategory)
                }
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 bg-white focus:outline-none focus:border-orange-400"
              >
                <option value="ALL">All Categories ({permissions.length})</option>
                {PERMISSION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={permStatusFilter}
                onChange={(e) => setPermStatusFilter(e.target.value as "ALL" | PermissionStatus)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 bg-white focus:outline-none focus:border-orange-400"
              >
                <option value="ALL">All Statuses</option>
                {PERMISSION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Search permission or authority…"
                value={permSearch}
                onChange={(e) => setPermSearch(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 w-44 focus:outline-none focus:border-orange-400"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setIsAddingPerm(true);
                setPermError(null);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Permission</span>
            </button>
          </div>

          {/* Two-pane Register View */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 max-h-[60vh]">
            {/* Left List */}
            <div className="md:col-span-6 space-y-1.5 overflow-y-auto max-h-[52vh] pr-1">
              {filteredPermissions.map((perm) => {
                const isSelected = !isAddingPerm && selectedPermId === perm.id;
                const isApproved = perm.status === "Approved";
                return (
                  <button
                    key={perm.id}
                    type="button"
                    onClick={() => selectPermission(perm)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 transition-all ${
                      isSelected
                        ? "border-orange-400 bg-orange-50/70"
                        : "border-slate-200 bg-white hover:border-orange-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {perm.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {perm.authority} · {perm.category}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 border ${
                          isApproved
                            ? "bg-emerald-50 text-[#15803D] border-emerald-200"
                            : "bg-orange-50 text-[#EA580C] border-orange-200"
                        }`}
                      >
                        {perm.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5">
                      <span>Owner: {perm.owner}</span>
                      <span>Deadline: {perm.deadline}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Detail / Add Form */}
            <div className="md:col-span-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-y-auto max-h-[52vh]">
              {isAddingPerm ? (
                <form onSubmit={handleAddPermissionSubmit} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      New Permission Record
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsAddingPerm(false)}
                      className="text-[11px] text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Permission / Clearance Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newPermName}
                      onChange={(e) => setNewPermName(e.target.value)}
                      placeholder="e.g. Drone Videography NOC"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={newPermCategory}
                        onChange={(e) => setNewPermCategory(e.target.value as PermissionCategory)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        {PERMISSION_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Requirement
                      </label>
                      <select
                        value={newPermReqType}
                        onChange={(e) =>
                          setNewPermReqType(e.target.value as "Required" | "Conditional")
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        <option value="Required">Required</option>
                        <option value="Conditional">Conditional</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Approving Authority
                    </label>
                    <input
                      type="text"
                      required
                      value={newPermAuthority}
                      onChange={(e) => setNewPermAuthority(e.target.value)}
                      placeholder="e.g. Campus Security & DGCA Portal"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Owner
                      </label>
                      <select
                        value={newPermOwner}
                        onChange={(e) => setNewPermOwner(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        {EVENT_CONFIG.team.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Deadline
                      </label>
                      <input
                        type="date"
                        required
                        value={newPermDeadline}
                        onChange={(e) => setNewPermDeadline(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Initial Status
                    </label>
                    <select
                      value={newPermStatus}
                      onChange={(e) => setNewPermStatus(e.target.value as PermissionStatus)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    >
                      {PERMISSION_STATUSES.filter((s) => s !== "Approved").map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C]"
                  >
                    Create Permission Record
                  </button>
                </form>
              ) : selectedPermission ? (
                <form onSubmit={handleSaveSelectedPermission} className="space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#EA580C]">
                      {selectedPermission.category} · {selectedPermission.requirementType}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                      {selectedPermission.name}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Authority: {selectedPermission.authority} · Owner: {selectedPermission.owner}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Status
                      </label>
                      <select
                        value={editPermStatus}
                        onChange={(e) => {
                          setEditPermStatus(e.target.value as PermissionStatus);
                          setPermError(null);
                        }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        {PERMISSION_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-700 mb-1">
                        Deadline
                      </label>
                      <input
                        type="date"
                        value={editPermDeadline}
                        onChange={(e) => setEditPermDeadline(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Supporting Document Filename / Link
                    </label>
                    <input
                      type="text"
                      value={editPermDoc}
                      onChange={(e) => setEditPermDoc(e.target.value)}
                      placeholder="e.g. Fire_NOC_Signed_2027.pdf"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Reference Number
                    </label>
                    <input
                      type="text"
                      value={editPermRef}
                      onChange={(e) => setEditPermRef(e.target.value)}
                      placeholder="e.g. NOC-BLR-2027-019"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      rows={2}
                      value={editPermNotes}
                      onChange={(e) => setEditPermNotes(e.target.value)}
                      placeholder="Verification status or remarks…"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  {editPermStatus === "Approved" && (
                    <label className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-[11px] text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editPermAdminConfirm}
                        onChange={(e) => setEditPermAdminConfirm(e.target.checked)}
                        className="mt-0.5 rounded border-emerald-400 text-[#15803D]"
                      />
                      <span>
                        <strong>Administrator Approval Confirmation:</strong> Verified physical or
                        official sanction letter on file.
                      </span>
                    </label>
                  )}

                  {permError && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#EA580C] bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{permError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C] flex items-center justify-center gap-1.5"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Save Permission Update</span>
                  </button>
                </form>
              ) : (
                <div className="text-xs text-slate-500 py-10 text-center">
                  Select a permission record from the list to inspect or update.
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
