"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  FileText,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { EVENT_CONFIG } from "@/lib/data";
import { Modal } from "@/components/ui/Modal";
import { CompanyComboInput } from "@/components/ui/CompanyComboInput";
import { FunnelStage, Opportunity } from "@/lib/types";
import {
  BRAND_VISUALS,
  buildDefaultDealCommercial,
  buildInitialPastSponsors,
  DealCommercialState,
  generateSampleMouText,
  PastSponsorPartnership,
  RateCardVersion,
  RenewalStatus,
} from "@/lib/dealRoomData";

const STAGES: FunnelStage[] = [
  "Qualified",
  "Conversation",
  "Proposal",
  "Negotiation",
  "Signed / Confirmed",
  "Lost / Withdrawn",
];

const RENEWAL_STATUSES: RenewalStatus[] = [
  "Renewal Eligible",
  "Renewal Due",
  "Rate Card Review",
  "Contact Required",
  "Renewal In Progress",
  "Renewed",
  "Not Pursuing",
];

const EVENTS_LIST = [
  "Carnival Night",
  "Pro Night",
  "E-Sports Arena",
  "Tech Summit",
  "Sports Arena",
  "Hackathon",
  "Food Festival",
  "Cultural Night",
  "Startup Expo",
  "Workshop Series",
];

function renewalBadgeClass(status: RenewalStatus): string {
  if (status === "Renewal Eligible" || status === "Renewed") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (
    status === "Renewal Due" ||
    status === "Rate Card Review" ||
    status === "Contact Required" ||
    status === "Renewal In Progress"
  ) {
    return "bg-orange-50 text-[#EA580C] border-orange-200";
  }
  return "bg-white text-slate-500 border-slate-200";
}

function riskBadgeClass(opp: Opportunity): string {
  if (opp.stage === "Signed / Confirmed" || opp.riskStatus === "HEALTHY") {
    return opp.stage === "Lost / Withdrawn"
      ? "bg-white text-slate-500 border-slate-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (opp.stage === "Lost / Withdrawn") {
    return "bg-white text-slate-500 border-slate-200";
  }
  return "bg-orange-50 text-[#EA580C] border-orange-200";
}

function riskLabel(opp: Opportunity): string {
  if (opp.stage === "Signed / Confirmed") return "Confirmed";
  if (opp.stage === "Lost / Withdrawn") return opp.status === "WITHDRAWN" ? "Withdrawn" : "Lost";
  if (opp.riskStatus === "HIGH_RISK") return "At Risk";
  if (opp.riskStatus === "WATCH") return "Review";
  return "Healthy";
}

function BrandWordmark({
  name,
  domain,
  size = "sm",
}: {
  name: string;
  domain?: string;
  size?: "xs" | "sm" | "md";
}) {
  const cleanDomain = (domain || "")
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .trim();

  const [logoStage, setLogoStage] = useState<0 | 1 | 2>(cleanDomain ? 0 : 2);
  const vis = BRAND_VISUALS[name];
  const short =
    vis?.short ||
    name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 3)
      .toUpperCase();

  const boxSize =
    size === "md" ? "w-10 h-10 p-1.5" : size === "xs" ? "w-6 h-6 p-0.5" : "w-8 h-8 p-1";
  const textBox =
    size === "md"
      ? "h-10 px-3 text-xs"
      : size === "xs"
      ? "h-6 px-1.5 text-[9px]"
      : "h-8 px-2 text-[10px]";

  if (logoStage < 2 && cleanDomain) {
    const src =
      logoStage === 0
        ? `https://logo.clearbit.com/${cleanDomain}`
        : `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=128`;
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 ${boxSize}`}
      >
        <img
          src={src}
          alt={`${name} logo`}
          className="w-full h-full object-contain"
          onError={() => setLogoStage((s) => (s === 0 ? 1 : 2))}
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg font-bold tracking-tight border border-orange-200 bg-orange-50 text-[#EA580C] shrink-0 ${textBox}`}
    >
      {short}
    </span>
  );
}

export function DealRoom() {
  const {
    opportunities,
    brands,
    contacts,
    strategies,
    auditLogs,
    activeCrmBrandId,
    setActiveCrmBrandId,
    strategyFilter,
    deepLinkParams,
    setDeepLinkParams,
    createBrand,
    updateOpportunityStage,
    updateOpportunity,
    createOpportunity,
    createTask,
  } = useStore();

  // Persistent Deal Room extensions & Past Sponsors state
  const [pastSponsors, setPastSponsors] = useState<PastSponsorPartnership[]>(() =>
    buildInitialPastSponsors()
  );
  const [dealCommercials, setDealCommercials] = useState<Record<string, DealCommercialState>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("meridian-deal-room-v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.pastSponsors) && parsed.pastSponsors.length > 0) {
          setPastSponsors(parsed.pastSponsors);
        }
        if (parsed.dealCommercials) setDealCommercials(parsed.dealCommercials);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "meridian-deal-room-v1",
        JSON.stringify({ pastSponsors, dealCommercials })
      );
      window.dispatchEvent(new Event("meridian-cloud-push"));
    } catch {
      // ignore storage errors
    }
  }, [pastSponsors, dealCommercials]);

  // If navigated via navigateToBrandCRM(brandId), open matching dossier or prefill search
  useEffect(() => {
    if (!activeCrmBrandId) return;
    const matchPast = pastSponsors.find((p) => p.brandId === activeCrmBrandId);
    if (matchPast) {
      setSelectedPastId(matchPast.id);
      setPastModalTab("DOSSIER");
    } else {
      const b = brands.find((br) => br.id === activeCrmBrandId);
      if (b) setDealSearch(b.name.split("(")[0].trim());
    }
    setActiveCrmBrandId(null);
  }, [activeCrmBrandId, brands, pastSponsors, setActiveCrmBrandId]);

  // Upper Deal Room Filters
  const [dealSearch, setDealSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");

  useEffect(() => {
    if (deepLinkParams?.stage) {
      setStageFilter(deepLinkParams.stage);
      setDeepLinkParams({});
    }
  }, [deepLinkParams, setDeepLinkParams]);
  const [localStrategyFilter, setLocalStrategyFilter] = useState("ALL");
  const [ownerFilter, setOwnerFilter] = useState("ALL");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [draggedOppId, setDraggedOppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<FunnelStage | null>(null);

  // Lower Past Sponsors Filters
  const [pastSearch, setPastSearch] = useState("");
  const [pastYearFilter, setPastYearFilter] = useState("ALL");
  const [pastCategoryFilter, setPastCategoryFilter] = useState("ALL");
  const [pastRenewalFilter, setPastRenewalFilter] = useState("ALL");
  const [pastOwnerFilter, setPastOwnerFilter] = useState("ALL");

  // Modals
  const [isNewDealOpen, setIsNewDealOpen] = useState(false);
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);
  const [oppModalTab, setOppModalTab] = useState<"OVERVIEW" | "CONTACTS" | "TIMELINE">("OVERVIEW");

  const [selectedPastId, setSelectedPastId] = useState<string | null>(null);
  const [pastModalTab, setPastModalTab] = useState<
    "DOSSIER" | "HISTORY" | "DOCUMENTS" | "RENEWAL"
  >("DOSSIER");
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // New Opportunity form
  const [newBrandId, setNewBrandId] = useState(brands[0]?.id || "BRD-001");
  const [newBrandName, setNewBrandName] = useState(brands[0]?.name || "Zepto Quick Commerce");
  const [newDealName, setNewDealName] = useState("");
  const [newDealEvent, setNewDealEvent] = useState("Carnival Night");
  const [newCategory, setNewCategory] = useState("Associate Sponsor");
  const [newStrategy, setNewStrategy] = useState("STR-001");
  const [newOwner, setNewOwner] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [newStage, setNewStage] = useState<FunnelStage>("Qualified");
  const [newCashValue, setNewCashValue] = useState(2.5);
  const [newInKindValue, setNewInKindValue] = useState(0);
  const [newCloseDate, setNewCloseDate] = useState("2025-03-14");

  // Opportunity modal interactive inputs
  const [noteInput, setNoteInput] = useState("");
  const [noteType, setNoteType] = useState<
    "Call" | "Email" | "Meeting" | "Proposal" | "Follow-up" | "Note"
  >("Note");
  const [oppTaskTitle, setOppTaskTitle] = useState("");
  const [oppTaskOwner, setOppTaskOwner] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [oppTaskDue, setOppTaskDue] = useState("2025-03-08");
  const [editingTerms, setEditingTerms] = useState(false);

  // Past Sponsor modal interactive inputs
  const [newRateLakhs, setNewRateLakhs] = useState(0);
  const [newRateCategory, setNewRateCategory] = useState("Title Partner");
  const [newRateRationale, setNewRateRationale] = useState(
    "Expanded stage integration, digital reach & main-arena activation."
  );
  const [renewalFollowUpTask, setRenewalFollowUpTask] = useState("");

  // Resolve commercial state helper for any opportunity
  const getDealCommercial = (opp: Opportunity): DealCommercialState => {
    return dealCommercials[opp.id] || buildDefaultDealCommercial(opp, brands, contacts);
  };

  const updateDealCommercial = (opp: Opportunity, patch: Partial<DealCommercialState>) => {
    const base = getDealCommercial(opp);
    setDealCommercials((prev) => ({
      ...prev,
      [opp.id]: { ...base, ...patch },
    }));
  };

  // Filtered opportunities
  const activeStrategyFilter =
    localStrategyFilter !== "ALL" ? localStrategyFilter : strategyFilter;

  const filteredOpps = useMemo(() => {
    const q = dealSearch.trim().toLowerCase();
    return opportunities.filter((o) => {
      if (stageFilter !== "ALL" && o.stage !== stageFilter) return false;
      if (activeStrategyFilter !== "ALL" && o.primaryStrategyId !== activeStrategyFilter) {
        return false;
      }
      if (ownerFilter !== "ALL" && o.owner !== ownerFilter) return false;
      if (eventFilter !== "ALL") {
        const comm = dealCommercials[o.id] || buildDefaultDealCommercial(o, brands, contacts);
        if (comm.event !== eventFilter) return false;
      }
      if (q) {
        const hit =
          o.id.toLowerCase().includes(q) ||
          o.brandName.toLowerCase().includes(q) ||
          o.dealName.toLowerCase().includes(q) ||
          o.sponsorshipCategory.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    opportunities,
    dealSearch,
    stageFilter,
    activeStrategyFilter,
    ownerFilter,
    eventFilter,
    dealCommercials,
    brands,
    contacts,
  ]);

  const totalPipelineLakhs = useMemo(
    () =>
      filteredOpps
        .filter((o) => o.stage !== "Lost / Withdrawn")
        .reduce((s, o) => s + o.grossValue, 0),
    [filteredOpps]
  );

  // Filtered Past Sponsors
  const pastCategories = useMemo(
    () => ["ALL", ...Array.from(new Set(pastSponsors.map((p) => p.sponsorshipCategory))).sort()],
    [pastSponsors]
  );

  const filteredPastSponsors = useMemo(() => {
    const q = pastSearch.trim().toLowerCase();
    return pastSponsors.filter((p) => {
      if (pastYearFilter !== "ALL" && String(p.year) !== pastYearFilter) return false;
      if (pastCategoryFilter !== "ALL" && p.sponsorshipCategory !== pastCategoryFilter) {
        return false;
      }
      if (pastRenewalFilter !== "ALL" && p.renewalStatus !== pastRenewalFilter) return false;
      if (pastOwnerFilter !== "ALL" && p.renewalOwner !== pastOwnerFilter) return false;
      if (q) {
        const hit =
          p.brandName.toLowerCase().includes(q) ||
          p.partnershipTitle.toLowerCase().includes(q) ||
          p.event.toLowerCase().includes(q) ||
          p.sponsorshipCategory.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    pastSponsors,
    pastSearch,
    pastYearFilter,
    pastCategoryFilter,
    pastRenewalFilter,
    pastOwnerFilter,
  ]);

  const selectedOpp = useMemo(
    () => (selectedOppId ? opportunities.find((o) => o.id === selectedOppId) || null : null),
    [selectedOppId, opportunities]
  );

  const selectedOppCommercial = selectedOpp ? getDealCommercial(selectedOpp) : null;
  const selectedOppBrand = selectedOpp
    ? brands.find((b) => b.id === selectedOpp.brandId) || null
    : null;
  const selectedOppContact = selectedOpp
    ? contacts.find((c) => c.brandId === selectedOpp.brandId) || null
    : null;

  const selectedPast = useMemo(
    () => (selectedPastId ? pastSponsors.find((p) => p.id === selectedPastId) || null : null),
    [selectedPastId, pastSponsors]
  );

  // Actions
  const handleCreateNewDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealName.trim() || !newBrandName.trim()) return;
    const existingBrand =
      brands.find((b) => b.id === newBrandId) ||
      brands.find((b) => b.name.trim().toLowerCase() === newBrandName.trim().toLowerCase());
    const resolvedBrand =
      existingBrand ||
      createBrand({
        name: newBrandName.trim(),
        domain: `${newBrandName.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
        industry: "Corporate Partner",
        category: newCategory || "Event Sponsor",
        location: "Bengaluru",
        fitScore: 78,
        fitRationale: "Added manually via Deal Room.",
        primaryStrategyId: newStrategy,
        relationshipOwner: newOwner,
        status: "PROSPECT",
        provenance: "VERIFIED",
      });
    const created = createOpportunity({
      brandId: resolvedBrand.id,
      brandName: resolvedBrand.name,
      dealName: newDealName.trim(),
      sponsorshipCategory: newCategory,
      primaryStrategyId: newStrategy,
      owner: newOwner,
      stage: newStage,
      status:
        newStage === "Signed / Confirmed"
          ? "WON"
          : newStage === "Lost / Withdrawn"
          ? "LOST"
          : "OPEN",
      grossValue: Number((newCashValue + newInKindValue).toFixed(2)),
      cashValue: newCashValue,
      inKindValue: newInKindValue,
      probability:
        newStage === "Signed / Confirmed"
          ? 100
          : newStage === "Negotiation"
          ? 75
          : newStage === "Proposal"
          ? 50
          : 25,
      expectedCloseDate: newCloseDate,
      riskStatus: "HEALTHY",
      lastActivityDate: new Date().toISOString().split("T")[0],
      nextAction: "Send commercial proposal & schedule call",
      provenance: "SYNTHETIC",
      notes: `Event: ${newDealEvent}`,
    });

    updateDealCommercial(created, { event: newDealEvent });
    setIsNewDealOpen(false);
    setNewDealName("");
    notify(`Created opportunity ${created.id} (${created.brandName})`);
  };

  const handleStageTransition = (opp: Opportunity, nextStage: FunnelStage, reason?: string) => {
    updateOpportunityStage(opp.id, nextStage, reason || `Moved to ${nextStage}`);
    const base = getDealCommercial(opp);
    updateDealCommercial(opp, {
      contractStatus: nextStage === "Signed / Confirmed" ? "Executed" : base.contractStatus,
      agreedValueLakhs:
        nextStage === "Signed / Confirmed" ? opp.grossValue : base.agreedValueLakhs,
      activities: [
        {
          id: `ACT-${Date.now()}`,
          type: "Stage",
          summary: `Stage changed from ${opp.stage} to ${nextStage}`,
          actor: opp.owner,
          timestamp: new Date().toISOString().replace("T", " ").slice(0, 16),
        },
        ...base.activities,
      ],
    });
    notify(`${opp.brandName} moved to ${nextStage}`);
  };

  const handleAddActivityNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOpp || !noteInput.trim()) return;
    const base = getDealCommercial(selectedOpp);
    updateDealCommercial(selectedOpp, {
      activities: [
        {
          id: `ACT-${Date.now()}`,
          type: noteType,
          summary: noteInput.trim(),
          actor: selectedOpp.owner,
          timestamp: new Date().toISOString().replace("T", " ").slice(0, 16),
        },
        ...base.activities,
      ],
    });
    updateOpportunity(selectedOpp.id, { nextAction: noteInput.trim() }, selectedOpp.owner);
    setNoteInput("");
    notify("Activity logged to deal timeline");
  };

  const handleCreateOppTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOpp || !oppTaskTitle.trim()) return;
    createTask({
      title: oppTaskTitle.trim(),
      description: `Deal Room task for ${selectedOpp.brandName} (${selectedOpp.id})`,
      relatedBrandId: selectedOpp.brandId,
      relatedBrandName: selectedOpp.brandName,
      relatedOpportunityId: selectedOpp.id,
      relatedOpportunityName: selectedOpp.dealName,
      primaryStrategyId: selectedOpp.primaryStrategyId,
      assignedTo: oppTaskOwner,
      priority: "HIGH",
      status: "NOT_STARTED",
      dueDate: oppTaskDue,
      provenance: "SYNTHETIC",
    });
    const base = getDealCommercial(selectedOpp);
    updateDealCommercial(selectedOpp, {
      activities: [
        {
          id: `ACT-${Date.now()}`,
          type: "Follow-up",
          summary: `Task assigned to ${oppTaskOwner}: ${oppTaskTitle.trim()} (Due ${oppTaskDue})`,
          actor: oppTaskOwner,
          timestamp: new Date().toISOString().replace("T", " ").slice(0, 16),
        },
        ...base.activities,
      ],
    });
    setOppTaskTitle("");
    notify(`Task assigned to ${oppTaskOwner} (synced to Task Operations)`);
  };

  const updatePastSponsor = (
    id: string,
    updater: (cur: PastSponsorPartnership) => PastSponsorPartnership
  ) => {
    setPastSponsors((prev) => prev.map((p) => (p.id === id ? updater(p) : p)));
  };

  const handleCreateRenewalOpportunity = (past: PastSponsorPartnership) => {
    const opp = createOpportunity({
      brandId: past.brandId,
      brandName: past.brandName,
      dealName: `${past.event} Renewal — ${past.brandName}`,
      sponsorshipCategory: past.rateCards[0]?.category || past.sponsorshipCategory,
      primaryStrategyId:
        past.proposedRenewalValueLakhs > past.signedValueLakhs ? "STR-004" : "STR-003",
      owner: past.renewalOwner,
      stage: "Conversation",
      status: "OPEN",
      grossValue: past.proposedRenewalValueLakhs,
      cashValue: past.proposedRenewalValueLakhs,
      inKindValue: 0,
      probability: 55,
      expectedCloseDate: "2025-03-16",
      riskStatus: "HEALTHY",
      lastActivityDate: new Date().toISOString().split("T")[0],
      nextAction: `Share ${past.year + 1} renewal rate card (₹${past.proposedRenewalValueLakhs}L)`,
      provenance: "SYNTHETIC",
      notes: `Linked to historical partnership ${past.id} (${past.year}, ₹${past.signedValueLakhs}L).`,
    });

    updateDealCommercial(opp, { event: past.event });
    updatePastSponsor(past.id, (cur) => ({
      ...cur,
      renewalStatus: "Renewal In Progress",
      linkedRenewalOppId: opp.id,
      history: [
        {
          id: `MH-${Date.now()}`,
          stage: "Renewal Opportunity Created",
          date: new Date().toISOString().split("T")[0],
          owner: past.renewalOwner,
          summary: `Created ${opp.id} in Deal Room at proposed ₹${past.proposedRenewalValueLakhs}L.`,
        },
        ...cur.history,
      ],
    }));
    notify(`Created renewal deal ${opp.id} in Deal Room pipeline`);
  };

  const handleProposeNewRateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPast || newRateLakhs <= 0) return;
    const nextVersionNum = selectedPast.rateCards.length + 1;
    const newRc: RateCardVersion = {
      version: `v${nextVersionNum}.0`,
      year: 2025,
      name: `${selectedPast.brandName} — Proposed Renewal Package`,
      category: newRateCategory,
      rateLakhs: newRateLakhs,
      benefits: [
        ...selectedPast.deliverables.map((d) => d.label),
        "Priority VIP artist zone branding & digital lead capture",
      ],
      exclusivity: `Category exclusivity in ${selectedPast.industry}`,
      rationale: newRateRationale,
      isProposed: true,
      createdAt: new Date().toISOString().split("T")[0],
    };
    updatePastSponsor(selectedPast.id, (cur) => ({
      ...cur,
      proposedRenewalValueLakhs: newRateLakhs,
      renewalStatus: "Rate Card Review",
      rateCards: [newRc, ...cur.rateCards],
    }));
    notify(`Saved proposed rate card ${newRc.version} (₹${newRateLakhs}L)`);
  };

  const handleDownloadMou = (sponsor: PastSponsorPartnership, isExecuted: boolean) => {
    const content = generateSampleMouText(sponsor, isExecuted);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sponsor.brandName.replace(/[^a-z0-9]/gi, "_")}_MOU_${
      isExecuted ? "Reference" : "Sample_Draft"
    }.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Downloaded partnership MOU");
  };

  const formatDealTotal = (valLakhs: number) =>
    valLakhs >= 100 ? `₹${(valLakhs / 100).toFixed(2)} Cr` : `₹${valLakhs.toFixed(1)}L`;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto bg-[#F8F7F4] p-3 gap-3 select-none">
      {toastMsg && (
        <div className="fixed bottom-10 right-5 z-[60] bg-slate-900 text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-lg animate-fadein">
          {toastMsg}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* UPPER HALF (~50%): CURRENT DEAL ROOM (KANBAN PIPELINE)              */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="flex-1 min-h-[340px] bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
        {/* Header & Filters */}
        <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              DEAL ROOM &amp; PARTNERSHIPS
            </h1>
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={dealSearch}
                onChange={(e) => setDealSearch(e.target.value)}
                placeholder="Search opportunities, companies, events..."
                className="h-7 w-56 pl-7 pr-2 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">All Stages</option>
              {STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={localStrategyFilter}
              onChange={(e) => setLocalStrategyFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 max-w-[180px]"
            >
              <option value="ALL">All Five Strategies</option>
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}: {s.name}
                </option>
              ))}
            </select>

            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">All Owners</option>
              {EVENT_CONFIG.team.slice(0, 7).map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">All Events</option>
              {EVENTS_LIST.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>

            <span className="px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-xs font-semibold text-slate-800 tabular-nums">
              Pipeline Total:{" "}
              <span className="text-[#EA580C]">{formatDealTotal(totalPipelineLakhs)}</span>
            </span>

            <button
              type="button"
              onClick={() => setIsNewDealOpen(true)}
              className="h-7 px-3 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus size={12} />
              <span>Create Opportunity</span>
            </button>
          </div>
        </div>

        {/* 6 Compact Kanban Columns with Drag-and-Drop */}
        <div className="flex-1 min-h-0 grid grid-cols-6 gap-2.5 p-3 overflow-x-auto bg-[#FAF9F6]">
          {STAGES.map((stage) => {
            const stageOpps = filteredOpps.filter((o) => o.stage === stage);
            const stageVal = stageOpps.reduce((s, o) => s + o.grossValue, 0);
            const isDropTarget = dragOverStage === stage;

            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  if (draggedOppId) {
                    const opp = opportunities.find((o) => o.id === draggedOppId);
                    if (opp && opp.stage !== stage) {
                      handleStageTransition(opp, stage);
                    }
                    setDraggedOppId(null);
                  }
                }}
                className={`min-w-[195px] flex flex-col min-h-0 rounded-xl border transition-colors ${
                  isDropTarget
                    ? "bg-orange-50/70 border-[#F97316]"
                    : "bg-white border-slate-200/80"
                }`}
              >
                <div className="px-3 py-2 border-b border-slate-100 shrink-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wide truncate">
                      {stage}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                      ({stageOpps.length})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                    Total: <span className="font-semibold text-[#EA580C]">{formatDealTotal(stageVal)}</span>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2">
                  {stageOpps.map((opp) => {
                    const brandDomain = brands.find((b) => b.id === opp.brandId)?.domain;
                    return (
                    <div
                      key={opp.id}
                      draggable
                      onDragStart={() => setDraggedOppId(opp.id)}
                      onDragEnd={() => {
                        setDraggedOppId(null);
                        setDragOverStage(null);
                      }}
                      onClick={() => {
                        setSelectedOppId(opp.id);
                        setOppModalTab("OVERVIEW");
                        setEditingTerms(false);
                      }}
                      className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#F97316] cursor-pointer transition-all space-y-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <BrandWordmark name={opp.brandName} domain={brandDomain} size="xs" />
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {opp.brandName}
                          </span>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[9.5px] font-semibold shrink-0 ${riskBadgeClass(
                            opp
                          )}`}
                        >
                          {riskLabel(opp)}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-600 truncate">{opp.dealName}</div>

                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="font-bold text-slate-900">
                          ₹{opp.grossValue.toFixed(1)}L
                        </span>
                        <span className="text-[10.5px] text-slate-500">{opp.probability}%</span>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10px]">
                        <span className="px-1.5 py-0.5 rounded bg-orange-50 text-[#EA580C] font-semibold">
                          {opp.primaryStrategyId}
                        </span>
                        <span className="text-slate-500 truncate max-w-[90px]">
                          {opp.owner.split(" ")[0]}
                        </span>
                      </div>
                    </div>
                  );
                  })}
                  {stageOpps.length === 0 && (
                    <div className="py-6 text-center text-[11px] text-slate-400">No deals</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* LOWER HALF (~50%): PAST SPONSORS & RENEWAL ENGINE                   */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <section className="flex-1 min-h-[290px] bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-slate-900 tracking-wide uppercase">
              PAST SPONSORS &amp; RENEWAL ENGINE
            </h2>
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={pastSearch}
                onChange={(e) => setPastSearch(e.target.value)}
                placeholder="Search past sponsors, events..."
                className="h-7 w-52 pl-7 pr-2 rounded-lg border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#F97316]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <select
              value={pastYearFilter}
              onChange={(e) => setPastYearFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">All Years</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
            </select>

            <select
              value={pastCategoryFilter}
              onChange={(e) => setPastCategoryFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">All Categories</option>
              {pastCategories
                .filter((c) => c !== "ALL")
                .map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
            </select>

            <select
              value={pastRenewalFilter}
              onChange={(e) => setPastRenewalFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">Renewal Status: All</option>
              {RENEWAL_STATUSES.map((rs) => (
                <option key={rs} value={rs}>
                  {rs}
                </option>
              ))}
            </select>

            <select
              value={pastOwnerFilter}
              onChange={(e) => setPastOwnerFilter(e.target.value)}
              className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
            >
              <option value="ALL">All Owners</option>
              {EVENT_CONFIG.team.slice(0, 7).map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-3 bg-[#FAF9F6]">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredPastSponsors.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setSelectedPastId(sp.id);
                  setPastModalTab("DOSSIER");
                  setNewRateLakhs(sp.proposedRenewalValueLakhs);
                  setNewRateCategory(sp.sponsorshipCategory);
                }}
                className="bg-white border border-slate-200 hover:border-[#F97316] rounded-xl p-3.5 text-left transition-all flex flex-col justify-between gap-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <BrandWordmark name={sp.brandName} domain={sp.website} />
                    <span className="font-bold text-sm text-slate-900 truncate">
                      {sp.brandName}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-slate-700 truncate">
                    {sp.partnershipTitle}
                  </div>
                  <div className="text-[11px] text-slate-500">Year: {sp.year}</div>
                </div>

                <div className="space-y-2 pt-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded border text-[10.5px] font-semibold ${renewalBadgeClass(
                      sp.renewalStatus
                    )}`}
                  >
                    {sp.renewalStatus}
                  </span>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] tabular-nums">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium truncate max-w-[110px]">
                      {sp.sponsorshipCategory}
                    </span>
                    <span className="font-bold text-slate-900">
                      ₹{sp.signedValueLakhs.toFixed(1)}L
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* CENTER MODAL 1: OPPORTUNITY DETAIL & EDITING MODAL (~76% width)     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {selectedOpp && selectedOppCommercial && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setSelectedOppId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[76vw] max-w-[1060px] max-h-[86vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <BrandWordmark
                    name={selectedOpp.brandName}
                    domain={selectedOppBrand?.domain}
                    size="md"
                  />
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedOpp.brandName} — {selectedOpp.dealName}
                  </h2>
                  <span className="text-xs font-semibold text-[#EA580C] tabular-nums">
                    {selectedOpp.id}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${riskBadgeClass(
                      selectedOpp
                    )}`}
                  >
                    {riskLabel(selectedOpp)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={selectedOpp.stage}
                  onChange={(e) =>
                    handleStageTransition(selectedOpp, e.target.value as FunnelStage)
                  }
                  className="h-8 px-2.5 rounded-lg border border-orange-200 bg-orange-50 text-xs font-semibold text-[#EA580C]"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSelectedOppId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Clean Navigation Bar inside Modal */}
            <div className="px-6 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-5 text-xs font-semibold">
                {(
                  [
                    { id: "OVERVIEW", label: "Deal Overview & Terms" },
                    { id: "CONTACTS", label: "Contacts & Ownership" },
                    { id: "TIMELINE", label: "Activity & Next Actions" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setOppModalTab(t.id)}
                    className={`py-2.5 border-b-2 transition-colors ${
                      oppModalTab === t.id
                        ? "border-[#F97316] text-[#EA580C]"
                        : "border-transparent text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">
                Owner: <span className="font-semibold text-slate-800">{selectedOpp.owner}</span>
              </span>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-6 text-xs">
              {oppModalTab === "OVERVIEW" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Section 1: Deal Overview */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                      <span className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                        Deal Overview
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingTerms((v) => !v)}
                        className="text-[#EA580C] font-semibold hover:underline"
                      >
                        {editingTerms ? "Done" : "Edit Values"}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 tabular-nums">
                      <span className="text-slate-500">Sponsor Company</span>
                      <span className="font-semibold text-slate-900">{selectedOpp.brandName}</span>

                      <span className="text-slate-500">Event</span>
                      {editingTerms ? (
                        <select
                          value={selectedOppCommercial.event}
                          onChange={(e) =>
                            updateDealCommercial(selectedOpp, { event: e.target.value })
                          }
                          className="h-7 px-2 rounded border border-slate-200 bg-white"
                        >
                          {EVENTS_LIST.map((ev) => (
                            <option key={ev} value={ev}>
                              {ev}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-medium text-slate-900">
                          {selectedOppCommercial.event}
                        </span>
                      )}

                      <span className="text-slate-500">Category & Type</span>
                      <span className="font-medium text-slate-900">
                        {selectedOpp.sponsorshipCategory} · {selectedOppCommercial.sponsorshipType}
                      </span>

                      <span className="text-slate-500">Acquisition Strategy</span>
                      <span className="font-semibold text-[#EA580C]">
                        {selectedOpp.primaryStrategyId}
                      </span>

                      <span className="text-slate-500">Proposed Value</span>
                      {editingTerms ? (
                        <input
                          type="number"
                          step="0.1"
                          value={selectedOpp.cashValue}
                          onChange={(e) => {
                            const cash = Number(e.target.value);
                            updateOpportunity(selectedOpp.id, {
                              cashValue: cash,
                              grossValue: Number((cash + selectedOpp.inKindValue).toFixed(2)),
                            });
                          }}
                          className="h-7 px-2 rounded border border-slate-200"
                        />
                      ) : (
                        <span className="font-bold text-slate-900">
                          ₹{selectedOpp.grossValue.toFixed(2)}L
                        </span>
                      )}

                      <span className="text-slate-500">Cash / In-Kind Split</span>
                      <span className="font-medium text-slate-900">
                        ₹{selectedOpp.cashValue.toFixed(2)}L Cash · ₹
                        {selectedOpp.inKindValue.toFixed(2)}L In-Kind
                      </span>

                      <span className="text-slate-500">Agreed Commitment</span>
                      <span className="font-semibold text-emerald-700">
                        {selectedOpp.stage === "Signed / Confirmed"
                          ? `₹${selectedOpp.cashValue.toFixed(2)}L Signed`
                          : "₹0 (Not Signed Yet)"}
                      </span>

                      <span className="text-slate-500">Probability / Close</span>
                      <span className="font-medium text-slate-900">
                        {selectedOpp.probability}% · {selectedOpp.expectedCloseDate}
                      </span>
                    </div>
                  </div>

                  {/* Section 2: Commercial Terms */}
                  <div className="space-y-3">
                    <div className="pb-1.5 border-b border-slate-100 font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                      Commercial Terms
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500">Payment Milestones</span>
                        <span className="font-medium text-slate-900 text-right">
                          {selectedOppCommercial.paymentMilestones}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500">Contract Status</span>
                        <span className="font-semibold text-[#EA580C]">
                          {selectedOppCommercial.contractStatus}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500">Exclusivity</span>
                        <span className="font-medium text-slate-900">
                          {selectedOppCommercial.exclusivity}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <div className="font-semibold text-slate-800 mb-1">Deliverables</div>
                        <ul className="space-y-1 text-slate-600">
                          {selectedOppCommercial.deliverables.map((d, i) => (
                            <li key={i}>• {d}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-2 border-t border-slate-100">
                        <div className="font-semibold text-slate-800 mb-1">
                          Sponsor Requirements
                        </div>
                        <ul className="space-y-1 text-slate-600">
                          {selectedOppCommercial.sponsorRequirements.map((r, i) => (
                            <li key={i}>• {r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {oppModalTab === "CONTACTS" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="font-bold text-slate-900 uppercase tracking-wide text-[11px] pb-1 border-b border-slate-100">
                      Sponsor Point of Contact
                    </div>
                    {selectedOppContact ? (
                      <div className="space-y-1.5">
                        <div className="font-bold text-sm text-slate-900">
                          {selectedOppContact.name}
                        </div>
                        <div className="text-slate-600">{selectedOppContact.role}</div>
                        <div className="text-slate-600">{selectedOppContact.email}</div>
                        <div className="text-slate-600 tabular-nums">{selectedOppContact.phone}</div>
                      </div>
                    ) : (
                      <div className="text-slate-500">
                        Primary contact pending verification ({selectedOppBrand?.industry}).
                      </div>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="font-bold text-slate-900 uppercase tracking-wide text-[11px] pb-1 border-b border-slate-100">
                      Relationship Ownership
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Deal Owner</label>
                      <select
                        value={selectedOpp.owner}
                        onChange={(e) => {
                          updateOpportunity(selectedOpp.id, { owner: e.target.value });
                          notify(`Owner updated to ${e.target.value}`);
                        }}
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                      >
                        {EVENT_CONFIG.team.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name} ({m.role})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="text-slate-600">
                      Internal Team: {selectedOppCommercial.internalTeam.join(", ")}
                    </div>
                  </div>
                </div>
              )}

              {oppModalTab === "TIMELINE" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Activity Timeline */}
                  <div className="space-y-3">
                    <div className="font-bold text-slate-900 uppercase tracking-wide text-[11px] pb-1 border-b border-slate-100">
                      Activity Timeline
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {selectedOppCommercial.activities.map((act) => (
                        <div
                          key={act.id}
                          className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 space-y-0.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#EA580C]">{act.type}</span>
                            <span className="text-slate-400 tabular-nums">{act.timestamp}</span>
                          </div>
                          <div className="text-slate-800">{act.summary}</div>
                          <div className="text-[10.5px] text-slate-500">{act.actor}</div>
                        </div>
                      ))}
                      {auditLogs
                        .filter((l) => l.entityId === selectedOpp.id)
                        .slice(0, 6)
                        .map((log) => (
                          <div
                            key={log.id}
                            className="p-2.5 rounded-lg border border-slate-100 bg-white space-y-0.5"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-semibold text-slate-700">{log.action}</span>
                              <span className="text-slate-400 tabular-nums">{log.timestamp}</span>
                            </div>
                            <div className="text-slate-700">{log.details}</div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Next Actions */}
                  <div className="space-y-4">
                    <form
                      onSubmit={handleAddActivityNote}
                      className="border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                    >
                      <div className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                        Log Call / Meeting / Sponsor Response
                      </div>
                      <div className="flex gap-2">
                        <select
                          value={noteType}
                          onChange={(e) => setNoteType(e.target.value as typeof noteType)}
                          className="h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        >
                          <option value="Note">Note</option>
                          <option value="Call">Call</option>
                          <option value="Email">Email</option>
                          <option value="Meeting">Meeting</option>
                          <option value="Proposal">Proposal</option>
                          <option value="Follow-up">Follow-up</option>
                        </select>
                        <input
                          type="text"
                          value={noteInput}
                          onChange={(e) => setNoteInput(e.target.value)}
                          placeholder="Record response or next step..."
                          className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200"
                        />
                        <button
                          type="submit"
                          className="h-8 px-3 rounded-lg bg-[#F97316] text-white font-semibold"
                        >
                          Save
                        </button>
                      </div>
                    </form>

                    <form
                      onSubmit={handleCreateOppTask}
                      className="border border-slate-200 rounded-xl p-3.5 space-y-2.5"
                    >
                      <div className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
                        Assign Follow-Up Task
                      </div>
                      <input
                        type="text"
                        value={oppTaskTitle}
                        onChange={(e) => setOppTaskTitle(e.target.value)}
                        placeholder={`Follow up with ${selectedOpp.brandName}...`}
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
                      />
                      <div className="flex gap-2">
                        <select
                          value={oppTaskOwner}
                          onChange={(e) => setOppTaskOwner(e.target.value)}
                          className="flex-1 h-8 px-2 rounded-lg border border-slate-200 bg-white"
                        >
                          {EVENT_CONFIG.team.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="date"
                          value={oppTaskDue}
                          onChange={(e) => setOppTaskDue(e.target.value)}
                          className="h-8 px-2 rounded-lg border border-slate-200 tabular-nums"
                        />
                        <button
                          type="submit"
                          className="h-8 px-3 rounded-lg border border-[#F97316] text-[#EA580C] font-semibold hover:bg-orange-50"
                        >
                          + Task
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between shrink-0 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStageTransition(selectedOpp, "Signed / Confirmed", "Marked signed in Deal Room")}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  Mark Signed
                </button>
                <button
                  type="button"
                  onClick={() => handleStageTransition(selectedOpp, "Lost / Withdrawn", "Marked lost in Deal Room")}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-orange-50 hover:text-[#EA580C] text-slate-600 font-semibold"
                >
                  Mark Lost
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOppId(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* CENTER MODAL 2: PAST SPONSOR PARTNERSHIP DOSSIER (~76% width)       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {selectedPast && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => {
            setSelectedPastId(null);
            setPreviewDocId(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[76vw] max-w-[1040px] max-h-[86vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedPast.brandName} — {selectedPast.partnershipTitle}
                </h2>
                <div className="flex items-center gap-4 mt-2">
                  <span className="font-bold text-sm text-[#EA580C] tracking-tight">MERIDIAN</span>
                  <span className="text-slate-300">|</span>
                  <div className="flex items-center gap-2">
                    <BrandWordmark
                      name={selectedPast.brandName}
                      domain={selectedPast.website}
                      size="md"
                    />
                    <span className="font-bold text-sm text-slate-900">
                      {selectedPast.brandName}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="text-right">
                  <select
                    value={selectedPast.renewalStatus}
                    onChange={(e) => {
                      const val = e.target.value as RenewalStatus;
                      updatePastSponsor(selectedPast.id, (cur) => ({ ...cur, renewalStatus: val }));
                      notify(`Renewal status updated to "${val}"`);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${renewalBadgeClass(
                      selectedPast.renewalStatus
                    )}`}
                  >
                    {RENEWAL_STATUSES.map((rs) => (
                      <option key={rs} value={rs}>
                        {rs}
                      </option>
                    ))}
                  </select>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Last Partnership: CampusFest &apos;{String(selectedPast.year).slice(-2)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPastId(null);
                    setPreviewDocId(null);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Modal View Tabs */}
            <div className="px-6 border-b border-slate-100 flex items-center gap-6 text-xs font-semibold shrink-0">
              {(
                [
                  { id: "DOSSIER", label: "Partnership Dossier" },
                  { id: "HISTORY", label: "History & Ownership" },
                  { id: "DOCUMENTS", label: "MOU & Documents" },
                  { id: "RENEWAL", label: "Rate Card & Renewal" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPastModalTab(tab.id)}
                  className={`py-2.5 border-b-2 transition-colors ${
                    pastModalTab === tab.id
                      ? "border-[#F97316] text-[#EA580C]"
                      : "border-transparent text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto p-6 text-xs space-y-5">
              {/* TAB 1: CLEAN DOSSIER (Matches Reference Image) */}
              {pastModalTab === "DOSSIER" && (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left: Partnership Details + Our Point of Contact */}
                    <div className="space-y-4">
                      <div className="border border-slate-200 rounded-xl p-4 space-y-2.5">
                        <div className="font-bold text-sm text-slate-900">Partnership Details</div>
                        <div className="grid grid-cols-2 gap-y-2 tabular-nums">
                          <span className="text-slate-500">Event</span>
                          <span className="font-medium text-slate-900">{selectedPast.event}</span>

                          <span className="text-slate-500">Year</span>
                          <span className="font-medium text-slate-900">{selectedPast.year}</span>

                          <span className="text-slate-500">Partnership Type</span>
                          <span>
                            <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[#EA580C] font-semibold text-[11px]">
                              {selectedPast.sponsorshipCategory}
                            </span>
                          </span>

                          <span className="text-slate-500">Signed Value</span>
                          <span className="font-bold text-slate-900">
                            ₹{selectedPast.signedValueLakhs.toFixed(2)} Lakhs
                          </span>

                          <span className="text-slate-500">Cash Received</span>
                          <span className="font-bold text-emerald-700">
                            ₹{selectedPast.cashReceivedLakhs.toFixed(2)} Lakhs
                          </span>

                          <span className="text-slate-500">In-Kind Contribution</span>
                          <span className="font-semibold text-slate-900">
                            ₹{selectedPast.inKindValueLakhs.toFixed(2)} Lakhs
                          </span>

                          <span className="text-slate-500">Outstanding</span>
                          <span className="font-semibold text-slate-800">
                            ₹{selectedPast.outstandingLakhs.toFixed(2)} Lakhs ({selectedPast.paymentStatus})
                          </span>
                        </div>
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
                        <div className="font-bold text-sm text-slate-900">Our Point of Contact</div>
                        <div className="font-semibold text-slate-900">{selectedPast.ourContact.name}</div>
                        <div className="text-slate-600">{selectedPast.ourContact.role}</div>
                        <div className="text-slate-600">{selectedPast.ourContact.email}</div>
                        <div className="text-slate-600 tabular-nums">{selectedPast.ourContact.phone}</div>
                      </div>
                    </div>

                    {/* Right: Deliverables, Requirements, Sponsor POC */}
                    <div className="space-y-4">
                      <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                        <div className="font-bold text-sm text-slate-900">Sponsorship Deliverables</div>
                        <div className="space-y-1.5">
                          {selectedPast.deliverables.map((del) => (
                            <div key={del.id} className="flex items-center justify-between gap-2">
                              <span className="text-slate-700">• {del.label}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const next =
                                    del.status === "Delivered"
                                      ? "In Progress"
                                      : del.status === "In Progress"
                                      ? "Pending"
                                      : "Delivered";
                                  updatePastSponsor(selectedPast.id, (cur) => ({
                                    ...cur,
                                    deliverables: cur.deliverables.map((x) =>
                                      x.id === del.id ? { ...x, status: next } : x
                                    ),
                                  }));
                                }}
                                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-orange-50 text-[10.5px] font-semibold text-slate-700 shrink-0"
                              >
                                {del.status}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
                        <div className="font-bold text-sm text-slate-900">Sponsor Requirements</div>
                        {selectedPast.requirements.map((req) => (
                          <div key={req.id} className="flex items-center justify-between gap-2">
                            <span className="text-slate-700">• {req.label}</span>
                            <span className="text-[10.5px] font-semibold text-emerald-700 shrink-0">
                              {req.status}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4 space-y-1.5">
                        <div className="font-bold text-sm text-slate-900">Sponsor Point of Contact</div>
                        <div className="font-semibold text-slate-900">
                          {selectedPast.sponsorContact.name}
                        </div>
                        <div className="text-slate-600">{selectedPast.sponsorContact.designation}</div>
                        <div className="text-slate-600">{selectedPast.sponsorContact.email}</div>
                        <div className="text-slate-600 tabular-nums">
                          {selectedPast.sponsorContact.phone}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Documents Strip */}
                  <div className="space-y-2">
                    <div className="font-bold text-sm text-slate-900">Documents</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedPast.documents.slice(0, 2).map((doc) => (
                        <div
                          key={doc.id}
                          className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-[#EA580C] shrink-0">
                              <FileText size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900">{doc.title}</div>
                              <div
                                className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                                  doc.isExecuted
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-orange-50 text-[#EA580C] border border-orange-200"
                                }`}
                              >
                                {doc.statusTag}
                              </div>
                              <div className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                                {doc.meta}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (doc.kind === "MOU") {
                                setPreviewDocId(doc.id);
                                setPastModalTab("DOCUMENTS");
                              } else {
                                setPastModalTab("RENEWAL");
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#EA580C] font-semibold shrink-0"
                          >
                            {doc.kind === "MOU" ? "View MOU" : "View Rate Card"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: HISTORY & OWNERSHIP */}
              {pastModalTab === "HISTORY" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <div className="font-bold text-sm text-slate-900">Partnership History</div>
                    <div className="space-y-2">
                      {selectedPast.history.map((h) => (
                        <div
                          key={h.id}
                          className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{h.stage}</span>
                            <span className="text-[11px] text-slate-500 tabular-nums">{h.date}</span>
                          </div>
                          <div className="text-slate-700">{h.summary}</div>
                          <div className="text-[11px] text-slate-500">Owner: {h.owner}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                      <div className="font-bold text-sm text-slate-900">
                        Renewal Owner &amp; Follow-Up
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Assign Relationship Owner</label>
                        <select
                          value={selectedPast.renewalOwner}
                          onChange={(e) => {
                            const val = e.target.value;
                            updatePastSponsor(selectedPast.id, (cur) => ({
                              ...cur,
                              renewalOwner: val,
                            }));
                            notify(`Assigned ${val} as renewal owner`);
                          }}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                        >
                          {EVENT_CONFIG.team.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name} ({m.role})
                            </option>
                          ))}
                        </select>
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!renewalFollowUpTask.trim()) return;
                          createTask({
                            title: renewalFollowUpTask.trim(),
                            description: `Past sponsor renewal follow-up for ${selectedPast.brandName}`,
                            relatedBrandId: selectedPast.brandId,
                            relatedBrandName: selectedPast.brandName,
                            primaryStrategyId: "STR-003",
                            assignedTo: selectedPast.renewalOwner,
                            priority: "HIGH",
                            status: "NOT_STARTED",
                            dueDate: selectedPast.nextFollowUp,
                            provenance: "SYNTHETIC",
                          });
                          setRenewalFollowUpTask("");
                          notify("Follow-up task created in Task Operations");
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={renewalFollowUpTask}
                          onChange={(e) => setRenewalFollowUpTask(e.target.value)}
                          placeholder={`Schedule renewal call with ${selectedPast.brandName}...`}
                          className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200"
                        />
                        <button
                          type="submit"
                          className="h-8 px-3 rounded-lg bg-[#F97316] text-white font-semibold"
                        >
                          + Task
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: MOU & DOCUMENTS */}
              {pastModalTab === "DOCUMENTS" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-2.5">
                    <div className="font-bold text-sm text-slate-900">Partnership Documents</div>
                    {selectedPast.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{doc.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {doc.statusTag} · {doc.meta}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewDocId(doc.id)}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-semibold"
                          >
                            Preview
                          </button>
                          {doc.kind === "MOU" && (
                            <button
                              type="button"
                              onClick={() => handleDownloadMou(selectedPast, doc.isExecuted)}
                              className="px-2.5 py-1 rounded bg-[#F97316] text-white font-semibold inline-flex items-center gap-1"
                            >
                              <Download size={11} />
                              <span>Download</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 mb-2">
                      <span className="font-bold text-slate-900">Document Preview</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadMou(
                            selectedPast,
                            selectedPast.agreementStatus === "Active Contract"
                          )
                        }
                        className="text-[#EA580C] font-semibold inline-flex items-center gap-1 hover:underline"
                      >
                        <Download size={12} />
                        <span>Download MOU</span>
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-slate-700 whitespace-pre-wrap leading-relaxed flex-1 overflow-y-auto max-h-64">
                      {generateSampleMouText(
                        selectedPast,
                        Boolean(
                          previewDocId &&
                            selectedPast.documents.find((d) => d.id === previewDocId)?.isExecuted
                        ) || selectedPast.agreementStatus === "Active Contract"
                      )}
                    </pre>
                  </div>
                </div>
              )}

              {/* TAB 4: RATE CARD & RENEWAL ENGINE */}
              {pastModalTab === "RENEWAL" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left: Rate Card History & Version Comparison */}
                  <div className="space-y-3">
                    <div className="font-bold text-sm text-slate-900">
                      Rate Card Versions &amp; Comparison
                    </div>
                    <div className="space-y-2.5">
                      {selectedPast.rateCards.map((rc) => {
                        const baseline =
                          selectedPast.rateCards[selectedPast.rateCards.length - 1]?.rateLakhs ||
                          selectedPast.signedValueLakhs;
                        const pctChange =
                          baseline > 0
                            ? Math.round(((rc.rateLakhs - baseline) / baseline) * 100)
                            : 0;
                        return (
                          <div
                            key={rc.version}
                            className={`p-3.5 rounded-xl border ${
                              rc.isProposed
                                ? "border-[#F97316] bg-orange-50/40"
                                : "border-slate-200 bg-white"
                            } space-y-1.5`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">
                                {rc.version} · {rc.name} ({rc.year})
                              </span>
                              <span className="font-bold text-[#EA580C] tabular-nums">
                                ₹{rc.rateLakhs.toFixed(1)}L{" "}
                                {rc.isProposed && pctChange !== 0 && `(${pctChange > 0 ? "+" : ""}${pctChange}%)`}
                              </span>
                            </div>
                            <div className="text-slate-600">{rc.category} · {rc.exclusivity}</div>
                            <div className="text-[11px] text-slate-500">{rc.rationale}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right: Propose New Rate Card Version + Renewal Recommendation */}
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 space-y-1">
                      <div className="font-bold text-[#EA580C]">Renewal Recommendation</div>
                      <p className="text-slate-700 leading-relaxed">
                        {selectedPast.renewalRecommendation}
                      </p>
                    </div>

                    <form
                      onSubmit={handleProposeNewRateCard}
                      className="border border-slate-200 rounded-xl p-4 space-y-3"
                    >
                      <div className="font-bold text-sm text-slate-900">
                        Create New Rate Card Version (Proposed)
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-slate-500 mb-1">Proposed Rate (₹ Lakhs)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.5"
                            value={newRateLakhs}
                            onChange={(e) => setNewRateLakhs(Number(e.target.value))}
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-200 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1">Package Category</label>
                          <input
                            type="text"
                            value={newRateCategory}
                            onChange={(e) => setNewRateCategory(e.target.value)}
                            className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Commercial Rationale</label>
                        <input
                          type="text"
                          value={newRateRationale}
                          onChange={(e) => setNewRateRationale(e.target.value)}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-lg border border-[#F97316] text-[#EA580C] font-semibold hover:bg-orange-50"
                      >
                        Save New Rate Card Version
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0 text-xs">
              <button
                type="button"
                onClick={() => {
                  updatePastSponsor(selectedPast.id, (cur) => ({
                    ...cur,
                    renewalStatus: "Not Pursuing",
                  }));
                  notify(`${selectedPast.brandName} marked Not Pursuing`);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium"
              >
                Mark Not Pursuing
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPastModalTab("RENEWAL")}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold"
                >
                  Compare Rate Cards
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateRenewalOpportunity(selectedPast)}
                  className="px-4 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
                >
                  {selectedPast.linkedRenewalOppId
                    ? `Renewal Created (${selectedPast.linkedRenewalOppId})`
                    : "Plan Renewal"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* CREATE NEW OPPORTUNITY MODAL                                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <Modal
        isOpen={isNewDealOpen}
        onClose={() => setIsNewDealOpen(false)}
        title="Create Sponsorship Opportunity"
      >
        <form onSubmit={handleCreateNewDeal} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Sponsor Account</label>
              <CompanyComboInput
                value={newBrandName}
                onChange={(name, bid) => {
                  setNewBrandName(name);
                  setNewBrandId(bid || "");
                }}
                placeholder="Search all or type company…"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Festival Event</label>
              <select
                value={newDealEvent}
                onChange={(e) => setNewDealEvent(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {EVENTS_LIST.map((ev) => (
                  <option key={ev} value={ev}>
                    {ev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">Deal Title</label>
            <input
              type="text"
              required
              value={newDealName}
              onChange={(e) => setNewDealName(e.target.value)}
              placeholder="e.g. Carnival Night Official Beverage Partner"
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Category</label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Strategy</label>
              <select
                value={newStrategy}
                onChange={(e) => setNewStrategy(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}: {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Proposed Cash (₹ Lakhs)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={newCashValue}
                onChange={(e) => setNewCashValue(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                In-Kind Value (₹ Lakhs)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={newInKindValue}
                onChange={(e) => setNewInKindValue(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Stage</label>
              <select
                value={newStage}
                onChange={(e) => setNewStage(e.target.value as FunnelStage)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Owner</label>
              <select
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsNewDealOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Add Opportunity
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
