"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Bookmark, ExternalLink, Plus, RotateCcw, Search, X } from "lucide-react";
import { useStore } from "@/store/useStore";
import { EVENT_CONFIG } from "@/lib/data";
import { Modal } from "@/components/ui/Modal";
import {
  ALL_SPONSOR_COMPANIES,
  EnrichedSponsorCompany,
  EventSponsorCommitment,
  FESTIVAL_EVENTS,
  FESTIVAL_EVENT_SPONSOR_LINKS,
  formatINRCompact,
  FULL_EVENT_SPONSOR_MAP,
  INITIAL_EVENT_COMMITMENTS,
  NEARBY_FESTIVALS,
  NEARBY_FESTIVAL_EVENTS,
  SPONSOR_CATEGORIES_BY_EVENT,
  SponsorshipType,
} from "@/lib/sponsorIntelNetwork";
import { GraphViewMode, SponsorNetworkGraph } from "./SponsorNetworkGraph";

type TimeRange = "1M" | "3M" | "6M" | "1Y";

const STATUS_BADGE: Record<string, string> = {
  "Not Approached": "bg-white text-slate-600 border-slate-200",
  "In Outreach": "bg-orange-50 text-[#EA580C] border-orange-200",
  "Proposal Sent": "bg-orange-50 text-[#EA580C] border-orange-300",
  Negotiating: "bg-orange-100 text-[#C2410C] border-orange-300",
  Confirmed: "bg-[#F97316] text-white border-[#F97316]",
};

export function SponsorIntelligence() {
  const {
    brands,
    opportunities,
    strategies,
    createBrand,
    createOpportunity,
    createTask,
    navigateToBrandCRM,
  } = useStore();

  // Persistent local interactive state
  const [customCompanies, setCustomCompanies] = useState<EnrichedSponsorCompany[]>([]);
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, EnrichedSponsorCompany["status"]>
  >({});
  const [watchlistIds, setWatchlistIds] = useState<string[]>(["SC-001", "SC-011", "SC-021"]);
  const [customContacts, setCustomContacts] = useState<
    Record<string, EnrichedSponsorCompany["contacts"]>
  >({});
  const [eventCommitments, setEventCommitments] = useState<EventSponsorCommitment[]>(
    INITIAL_EVENT_COMMITMENTS
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem("meridian-sponsor-intel-v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.customCompanies)) setCustomCompanies(parsed.customCompanies);
        if (parsed.statusOverrides) setStatusOverrides(parsed.statusOverrides);
        if (Array.isArray(parsed.watchlistIds)) setWatchlistIds(parsed.watchlistIds);
        if (parsed.customContacts) setCustomContacts(parsed.customContacts);
        if (Array.isArray(parsed.eventCommitments)) setEventCommitments(parsed.eventCommitments);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        "meridian-sponsor-intel-v1",
        JSON.stringify({
          customCompanies,
          statusOverrides,
          watchlistIds,
          customContacts,
          eventCommitments,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [customCompanies, statusOverrides, watchlistIds, customContacts, eventCommitments]);

  const allCompanies = useMemo(() => {
    return [...customCompanies, ...ALL_SPONSOR_COMPANIES].map((c) => ({
      ...c,
      status: statusOverrides[c.id] || c.status,
      contacts: [...(customContacts[c.id] || []), ...c.contacts],
    }));
  }, [customCompanies, statusOverrides, customContacts]);

  // Listed companies for the continuous sliding stock ticker strip
  const listedTickerCompanies = useMemo(
    () => allCompanies.filter((c) => c.isListed && c.ticker && c.stockHistory?.length),
    [allCompanies]
  );

  // Selection & graph view state: First load shows ALL 10 events in OVERVIEW mode + PepsiCo in panels!
  const [graphViewMode, setGraphViewMode] = useState<GraphViewMode>("OVERVIEW");
  const [selectedCenter, setSelectedCenter] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>("SC-001");
  const [rightFocus, setRightFocus] = useState<"COMPANY" | "EVENT" | "CENTER">("COMPANY");
  const [timeRange, setTimeRange] = useState<TimeRange>("6M");

  // Filters
  const [eventFilter, setEventFilter] = useState<string>("ALL");
  const [festivalFilter, setFestivalFilter] = useState<string>("ALL");
  const [industryFilter, setIndustryFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [sponsorshipTypeFilter, setSponsorshipTypeFilter] = useState<string>("ALL");
  const [locationFilter, setLocationFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [multiFestOnly, setMultiFestOnly] = useState<boolean>(false);
  const [watchlistOnly, setWatchlistOnly] = useState<boolean>(false);
  const [recentlyFundedOnly, setRecentlyFundedOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals & notifications
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isNewSponsorOpen, setIsNewSponsorOpen] = useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isCreateOppOpen, setIsCreateOppOpen] = useState(false);
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isAddCommitmentOpen, setIsAddCommitmentOpen] = useState(false);

  // Form states
  const [newCompName, setNewCompName] = useState("");
  const [newCompIndustry, setNewCompIndustry] = useState("Technology");
  const [newCompHq, setNewCompHq] = useState("Bengaluru, Karnataka");
  const [newCompWebsite, setNewCompWebsite] = useState("");
  const [newCompEventId, setNewCompEventId] = useState("EVT-001");
  const [newCompCategory, setNewCompCategory] = useState("Title Sponsor");

  const [contactName, setContactName] = useState("");
  const [contactRole, setContactRole] = useState("Brand Partnerships Manager");
  const [contactLocation, setContactLocation] = useState("Bengaluru");
  const [contactLinkedin, setContactLinkedin] = useState("");

  const [oppDealName, setOppDealName] = useState("");
  const [oppEventId, setOppEventId] = useState("EVT-001");
  const [oppCategory, setOppCategory] = useState("Beverage Partner");
  const [oppType, setOppType] = useState<SponsorshipType>("Cash + Activation");
  const [oppCashInr, setOppCashInr] = useState(500000);
  const [oppInKindInr, setOppInKindInr] = useState(100000);
  const [oppOwner, setOppOwner] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [oppStrategyId, setOppStrategyId] = useState("STR-005");

  const [taskTitle, setTaskTitle] = useState("");
  const [taskOwner, setTaskOwner] = useState(EVENT_CONFIG.team[1]?.name || "Ananya Sharma");
  const [taskDueDate, setTaskDueDate] = useState("2025-03-06");
  const [taskPriority, setTaskPriority] = useState<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW">("HIGH");

  const [commitCompanyId, setCommitCompanyId] = useState("SC-001");
  const [commitCategory, setCommitCategory] = useState("Beverage Partner");
  const [commitStage, setCommitStage] = useState<"PROPOSED" | "AGREED" | "RECEIVED">("PROPOSED");
  const [commitCashInr, setCommitCashInr] = useState(800000);
  const [commitInKindInr, setCommitInKindInr] = useState(0);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Unique filter options
  const uniqueIndustries = useMemo(
    () => ["ALL", ...Array.from(new Set(allCompanies.map((c) => c.industry))).sort()],
    [allCompanies]
  );

  const uniqueLocations = useMemo(() => {
    const cities = new Set(allCompanies.map((c) => c.hq.split(",")[0].trim()));
    return ["ALL", ...Array.from(cities).sort()];
  }, [allCompanies]);

  const uniqueCategories = useMemo(() => {
    const evtKey = eventFilter !== "ALL" ? eventFilter : selectedEventId;
    if (evtKey && SPONSOR_CATEGORIES_BY_EVENT[evtKey]) {
      return ["ALL", ...SPONSOR_CATEGORIES_BY_EVENT[evtKey]];
    }
    const set = new Set<string>();
    Object.values(SPONSOR_CATEGORIES_BY_EVENT).forEach((cats) => cats.forEach((c) => set.add(c)));
    return ["ALL", ...Array.from(set).sort()];
  }, [eventFilter, selectedEventId]);

  // Dynamic filtered companies
  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCompanies.filter((c) => {
      if (eventFilter !== "ALL") {
        const mapped = FULL_EVENT_SPONSOR_MAP[eventFilter] || [];
        if (!mapped.includes(c.id) && !c.relevantEvents.includes(eventFilter)) return false;
      }
      if (festivalFilter !== "ALL") {
        if (!c.festivalAssociations.some((fa) => fa.festivalId === festivalFilter)) return false;
      }
      if (industryFilter !== "ALL" && c.industry !== industryFilter) return false;
      if (
        categoryFilter !== "ALL" &&
        !c.sponsorCategories.some((cat) => cat.toLowerCase() === categoryFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        sponsorshipTypeFilter !== "ALL" &&
        !c.sponsorshipTypes.includes(sponsorshipTypeFilter as SponsorshipType)
      ) {
        return false;
      }
      if (locationFilter !== "ALL") {
        const city = c.hq.split(",")[0].trim().toLowerCase();
        if (city !== locationFilter.toLowerCase()) return false;
      }
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (multiFestOnly && !c.multiFestival) return false;
      if (watchlistOnly && !watchlistIds.includes(c.id)) return false;
      if (
        recentlyFundedOnly &&
        !c.fundingRounds.some((fr) => /2023|2024|2025/.test(fr.date))
      ) {
        return false;
      }

      if (q) {
        const hit =
          c.name.toLowerCase().includes(q) ||
          c.industry.toLowerCase().includes(q) ||
          c.hq.toLowerCase().includes(q) ||
          c.sponsorCategories.some((cat) => cat.toLowerCase().includes(q)) ||
          c.contacts.some(
            (p) => p.name.toLowerCase().includes(q) || p.designation.toLowerCase().includes(q)
          ) ||
          c.fundingRounds.some(
            (r) => r.round.toLowerCase().includes(q) || r.investors.toLowerCase().includes(q)
          ) ||
          c.festivalAssociations.some(
            (fa) => fa.festivalName.toLowerCase().includes(q) || fa.eventName.toLowerCase().includes(q)
          ) ||
          c.relevantEvents.some((eid) =>
            (FESTIVAL_EVENTS.find((e) => e.id === eid)?.name || "").toLowerCase().includes(q)
          );
        if (!hit) return false;
      }
      return true;
    });
  }, [
    allCompanies,
    eventFilter,
    festivalFilter,
    industryFilter,
    categoryFilter,
    sponsorshipTypeFilter,
    locationFilter,
    statusFilter,
    multiFestOnly,
    watchlistOnly,
    recentlyFundedOnly,
    watchlistIds,
    searchQuery,
  ]);

  const activeEvent = useMemo(() => {
    const id = selectedEventId || (eventFilter !== "ALL" ? eventFilter : null);
    return id ? FESTIVAL_EVENTS.find((e) => e.id === id) || null : null;
  }, [selectedEventId, eventFilter]);

  // Company shown in Right Panel (when rightFocus === "COMPANY") AND always powering the 3 Lower Panels so they never sit blank
  const activeCompany = useMemo(() => {
    if (selectedCompanyId) {
      const found = allCompanies.find((c) => c.id === selectedCompanyId);
      if (found) return found;
    }
    return filteredCompanies[0] || allCompanies[0] || null;
  }, [selectedCompanyId, allCompanies, filteredCompanies]);

  const companyMeridianHistory = useMemo(() => {
    if (!activeCompany) return null;
    const norm = activeCompany.name.toLowerCase().split("(")[0].trim();
    const matchedBrand = brands.find(
      (b) => b.name.toLowerCase().includes(norm) || norm.includes(b.name.toLowerCase())
    );
    const matchedOpps = matchedBrand
      ? opportunities.filter((o) => o.brandId === matchedBrand.id)
      : opportunities.filter((o) => o.brandName.toLowerCase().includes(norm));

    if (!matchedBrand && matchedOpps.length === 0) {
      return { hasHistory: false as const };
    }

    const confirmedOrWon = matchedOpps.filter(
      (o) =>
        o.status === "WON" ||
        ["Signed / Confirmed", "Partially Collected", "Collected"].includes(o.stage)
    );
    const totalCashSigned = confirmedOrWon.reduce((s, o) => s + o.cashValue, 0);
    const totalInKind = confirmedOrWon.reduce((s, o) => s + o.inKindValue, 0);
    const collectedLakhs = matchedBrand?.totalCollectedValue || 0;
    const successRate =
      confirmedOrWon.length > 0 && totalCashSigned > 0
        ? Math.min(100, Math.round((collectedLakhs / totalCashSigned) * 100))
        : null;

    return {
      hasHistory: true as const,
      brand: matchedBrand,
      opportunities: matchedOpps,
      totalCashSignedLakhs: totalCashSigned,
      totalInKindLakhs: totalInKind,
      collectedLakhs,
      successRate,
    };
  }, [activeCompany, brands, opportunities]);

  const getEventCommercials = (evtId: string) => {
    const evt = FESTIVAL_EVENTS.find((e) => e.id === evtId);
    if (!evt) return null;
    const rows = eventCommitments.filter((r) => r.eventId === evtId);
    const proposedCash = rows.reduce((s, r) => s + r.proposedCashInr, 0);
    const agreedCash = rows.reduce((s, r) => s + r.agreedCashInr, 0);
    const cashReceived = rows.reduce((s, r) => s + r.cashReceivedInr, 0);
    const inKindValue = rows.reduce((s, r) => s + r.inKindValueInr, 0);
    const totalExpenditure = evt.artistCost + evt.productionCost;
    const baselineRef = evt.artistCost > 0 ? evt.artistCost : evt.sponsorTarget;
    const remainingFunding = Math.max(0, evt.sponsorTarget - cashReceived);
    const potentialCoveragePct = Math.min(
      100,
      Math.round(((agreedCash > 0 ? agreedCash : proposedCash) / Math.max(1, baselineRef)) * 100)
    );
    return {
      evt,
      rows,
      totalExpenditure,
      proposedCash,
      agreedCash,
      cashReceived,
      inKindValue,
      remainingFunding,
      potentialCoveragePct,
    };
  };

  const activeEventCommercials = useMemo(
    () => (activeEvent ? getEventCommercials(activeEvent.id) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeEvent, eventCommitments]
  );

  // Top KPI strip
  const kpis = useMemo(() => {
    const multiFestCount = allCompanies.filter((c) => c.multiFestival).length;
    const highFitCount = filteredCompanies.filter((c) => c.fitLabel === "High-Fit").length;
    const approachedCount = allCompanies.filter((c) => c.status !== "Not Approached").length;
    return [
      { label: "Nearby Fests", value: String(NEARBY_FESTIVALS.length) },
      { label: "Total Events", value: String(NEARBY_FESTIVAL_EVENTS.length) },
      { label: "Potential Sponsors", value: String(allCompanies.length) },
      { label: "Multi-Fest Sponsors", value: String(multiFestCount), highlightBlue: true },
      { label: "High-Fit (Filtered)", value: String(highFitCount) },
      { label: "Actively Approached", value: String(approachedCount) },
    ];
  }, [allCompanies, filteredCompanies]);

  const hasFilters =
    eventFilter !== "ALL" ||
    festivalFilter !== "ALL" ||
    industryFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    sponsorshipTypeFilter !== "ALL" ||
    locationFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    multiFestOnly ||
    watchlistOnly ||
    recentlyFundedOnly ||
    searchQuery.trim() !== "";

  const handleResetFilters = () => {
    setEventFilter("ALL");
    setFestivalFilter("ALL");
    setIndustryFilter("ALL");
    setCategoryFilter("ALL");
    setSponsorshipTypeFilter("ALL");
    setLocationFilter("ALL");
    setStatusFilter("ALL");
    setMultiFestOnly(false);
    setWatchlistOnly(false);
    setRecentlyFundedOnly(false);
    setSearchQuery("");
    setSelectedEventId(null);
    setGraphViewMode("OVERVIEW");
    setRightFocus("COMPANY");
  };

  const ensureStoreBrand = (company: EnrichedSponsorCompany) => {
    const norm = company.name.toLowerCase().split("(")[0].trim();
    const existing = brands.find(
      (b) => b.name.toLowerCase().includes(norm) || norm.includes(b.name.toLowerCase())
    );
    if (existing) return existing;
    return createBrand({
      name: company.name,
      domain: company.website,
      industry: company.industry,
      category: company.sponsorCategories[0] || "Associate Sponsor",
      location: company.hq,
      fitScore: company.fitScore,
      fitRationale: company.synopsis,
      primaryStrategyId: "STR-005",
      relationshipOwner: oppOwner,
      status: "ENGAGED",
      provenance: "SYNTHETIC",
      inWatchlist: watchlistIds.includes(company.id),
      sponsorshipHistorySummary: `${company.multiFestCount} nearby festival demo associations`,
    });
  };

  const toggleWatchlist = (companyId: string) => {
    const exists = watchlistIds.includes(companyId);
    setWatchlistIds((prev) =>
      exists ? prev.filter((id) => id !== companyId) : [...prev, companyId]
    );
    notify(exists ? "Removed from Watchlist" : "Added to Sponsor Watchlist");
  };

  const handleLogOutreach = (company: EnrichedSponsorCompany) => {
    const nextStatus: EnrichedSponsorCompany["status"] =
      company.status === "Not Approached" ? "In Outreach" : "Proposal Sent";
    setStatusOverrides((prev) => ({ ...prev, [company.id]: nextStatus }));
    notify(`${company.name} marked as "${nextStatus}"`);
  };

  const handleCreateSponsor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) return;
    const id = `SC-${String(allCompanies.length + 1).padStart(3, "0")}`;
    const created: EnrichedSponsorCompany = {
      id,
      name: newCompName.trim(),
      industry: newCompIndustry,
      hq: newCompHq.trim() || "Bengaluru, Karnataka",
      website: newCompWebsite.trim() || "example.com",
      isListed: false,
      fitScore: 82,
      fitLabel: "High-Fit",
      multiFestival: false,
      multiFestCount: 0,
      status: "Not Approached",
      synopsis: `${newCompName.trim()} added as a custom sponsor prospect for MERIDIAN '25.`,
      relevantEvents: [newCompEventId],
      sponsorCategories: [newCompCategory],
      recommendedAction: `Initiate first outreach for ${newCompCategory} package.`,
      typicalDealSize: "₹2L – ₹6L",
      contacts: [],
      fundingRounds: [
        {
          round: "Undisclosed",
          amount: "Unavailable",
          date: "N/A",
          investors: "Custom prospect added by team",
        },
      ],
      festivalAssociations: [],
      sponsorshipTypes: ["Cash", "Cash + Activation"],
      growthSignals: ["Custom target prospect added during festival research"],
      recentAcquisitionsOrLaunches: "No verified records",
      financialSourceNote: "Custom user entry — financials unavailable",
      researchStatus: "IN_RESEARCH",
      dataOrigin: "SYNTHETIC_DEMO",
    };
    setCustomCompanies((prev) => [created, ...prev]);
    setSelectedCompanyId(id);
    setRightFocus("COMPANY");
    setIsNewSponsorOpen(false);
    setNewCompName("");
    notify(`Added ${created.name} to Sponsor Intelligence`);
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !contactName.trim()) return;
    const entry = {
      name: contactName.trim(),
      designation: contactRole.trim() || "Marketing Lead",
      location: contactLocation.trim() || activeCompany.hq.split(",")[0],
      linkedin: contactLinkedin.trim() || "linkedin.com",
      isDemo: true,
    };
    setCustomContacts((prev) => ({
      ...prev,
      [activeCompany.id]: [entry, ...(prev[activeCompany.id] || [])],
    }));
    setIsAddContactOpen(false);
    setContactName("");
    notify(`Saved contact ${entry.name} for ${activeCompany.name}`);
  };

  const handleCreateOpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany) return;
    const brand = ensureStoreBrand(activeCompany);
    const evt = FESTIVAL_EVENTS.find((ev) => ev.id === oppEventId);
    const dealName =
      oppDealName.trim() || `${activeCompany.name} — ${evt?.name || "MERIDIAN '25"} (${oppCategory})`;
    createOpportunity({
      brandId: brand.id,
      brandName: brand.name,
      dealName,
      sponsorshipCategory: oppCategory,
      primaryStrategyId: oppStrategyId,
      owner: oppOwner,
      stage: "Qualified",
      status: "OPEN",
      grossValue: Number(((oppCashInr + oppInKindInr) / 100000).toFixed(2)),
      cashValue: Number((oppCashInr / 100000).toFixed(2)),
      inKindValue: Number((oppInKindInr / 100000).toFixed(2)),
      probability: 30,
      expectedCloseDate: "2025-03-14",
      riskStatus: "HEALTHY",
      lastActivityDate: new Date().toISOString().split("T")[0],
      nextAction: activeCompany.recommendedAction,
      provenance: "SYNTHETIC",
      notes: `Created from Sponsor Intelligence for ${evt?.name || "MERIDIAN '25"} (${oppType}).`,
    });

    setEventCommitments((prev) => [
      {
        id: `EC-${Date.now().toString().slice(-5)}`,
        eventId: oppEventId,
        companyId: activeCompany.id,
        companyName: activeCompany.name,
        sponsorCategory: oppCategory,
        sponsorshipType: oppType,
        stage: "PROPOSED",
        proposedCashInr: oppCashInr,
        agreedCashInr: 0,
        cashReceivedInr: 0,
        inKindValueInr: oppInKindInr,
        expenditureOffsetInr: 0,
        notes: `Pipeline opportunity created for ${evt?.name}`,
        createdAt: new Date().toISOString().split("T")[0],
      },
      ...prev,
    ]);

    setStatusOverrides((prev) => ({ ...prev, [activeCompany.id]: "Proposal Sent" }));
    setIsCreateOppOpen(false);
    setOppDealName("");
    notify(`Created Deal Room opportunity & event proposal for ${activeCompany.name}`);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !taskTitle.trim()) return;
    const brand = ensureStoreBrand(activeCompany);
    createTask({
      title: taskTitle.trim(),
      description: `Outreach task from Sponsor Intelligence for ${activeCompany.name}. ${activeCompany.recommendedAction}`,
      relatedBrandId: brand.id,
      relatedBrandName: brand.name,
      primaryStrategyId: "STR-005",
      assignedTo: taskOwner,
      priority: taskPriority,
      status: "NOT_STARTED",
      dueDate: taskDueDate,
      provenance: "SYNTHETIC",
    });
    setStatusOverrides((prev) => ({
      ...prev,
      [activeCompany.id]:
        prev[activeCompany.id] === "Not Approached" || !prev[activeCompany.id]
          ? "In Outreach"
          : prev[activeCompany.id],
    }));
    setIsCreateTaskOpen(false);
    setTaskTitle("");
    notify(`Assigned task to ${taskOwner} (visible in Task Ops)`);
  };

  const handleAddCommitment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    const comp = allCompanies.find((c) => c.id === commitCompanyId) || allCompanies[0];
    setEventCommitments((prev) => [
      {
        id: `EC-${Date.now().toString().slice(-5)}`,
        eventId: activeEvent.id,
        companyId: comp.id,
        companyName: comp.name,
        sponsorCategory: commitCategory,
        sponsorshipType: commitInKindInr > 0 ? "Cash + Activation" : "Cash",
        stage: commitStage,
        proposedCashInr: commitCashInr,
        agreedCashInr: commitStage === "AGREED" || commitStage === "RECEIVED" ? commitCashInr : 0,
        cashReceivedInr: commitStage === "RECEIVED" ? commitCashInr : 0,
        inKindValueInr: commitInKindInr,
        expenditureOffsetInr: commitStage === "RECEIVED" ? commitCashInr : 0,
        notes: `${commitStage} commitment logged via Event Commercials`,
        createdAt: new Date().toISOString().split("T")[0],
      },
      ...prev,
    ]);
    setIsAddCommitmentOpen(false);
    notify(`Logged ${commitStage.toLowerCase()} commitment for ${activeEvent.name}`);
  };

  // Full-width crisp Stock Chart SVG helper (strictly Meridian orange)
  const renderFullStockChart = (history: number[], range: TimeRange) => {
    const sliceCount = range === "1M" ? 4 : range === "3M" ? 6 : range === "6M" ? 9 : 12;
    const pts = history.slice(-sliceCount);
    if (pts.length < 2) return null;
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = max - min || 1;
    const w = 360;
    const h = 88;
    const stroke = "#F97316";

    const coords = pts.map((v, idx) => {
      const x = 4 + (idx / (pts.length - 1)) * (w - 8);
      const y = h - 10 - ((v - min) / span) * (h - 20);
      return { x, y, v };
    });
    const pathPts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
    const linePath = `M ${pathPts.join(" L ")}`;
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)},${h} L ${coords[0].x.toFixed(1)},${h} Z`;
    const last = coords[coords.length - 1];

    return (
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full h-full">
        <defs>
          <linearGradient id="stockGradOrange" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        <line x1="0" y1="18" x2={w} y2="18" stroke="#F1F5F9" strokeWidth="1" />
        <line x1="0" y1="46" x2={w} y2="46" stroke="#F1F5F9" strokeWidth="1" />
        <line x1="0" y1="74" x2={w} y2="74" stroke="#F1F5F9" strokeWidth="1" />
        <path d={areaPath} fill="url(#stockGradOrange)" />
        <path d={linePath} fill="none" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={last.x} cy={last.y} r="3.5" fill={stroke} stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
    );
  };

  // Mini inline sparkline for the top sliding stock ticker strip
  const renderMiniTickerSparkline = (history: number[]) => {
    const pts = history.slice(-6);
    if (pts.length < 2) return null;
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const span = max - min || 1;
    const coords = pts
      .map((v, idx) => {
        const x = (idx / (pts.length - 1)) * 34;
        const y = 12 - ((v - min) / span) * 10;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    return (
      <svg width="34" height="14" viewBox="0 0 34 14" className="shrink-0">
        <polyline
          fill="none"
          stroke="#F97316"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coords}
        />
      </svg>
    );
  };

  const showRightPanel = rightFocus !== null;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto xl:overflow-hidden bg-[#F8F7F4] p-3 gap-2">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-10 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-lg border border-slate-700 animate-fadein">
          {toastMsg}
        </div>
      )}

      {/* ── CONTINUOUS LEFT-TO-RIGHT STOCK EXCHANGE TICKER STRIP ── */}
      <div className="bg-white border border-slate-200 rounded-lg h-8 shrink-0 flex items-center overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="px-3 h-full bg-[#F97316] text-white text-[10px] font-bold tracking-wider uppercase flex items-center gap-1.5 shrink-0 z-10">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          <span>SPONSOR MARKETS</span>
        </div>
        <div className="meridian-ticker-wrap flex-1 overflow-hidden h-full flex items-center">
          <div className="meridian-ticker-track items-center">
            {[...listedTickerCompanies, ...listedTickerCompanies].map((comp, idx) => {
              const isSelected = activeCompany?.id === comp.id;
              return (
                <button
                  key={`${comp.id}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedCompanyId(comp.id);
                    setRightFocus("COMPANY");
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 h-8 border-r border-slate-100 text-[11px] transition-colors shrink-0 ${
                    isSelected ? "bg-orange-50" : "hover:bg-orange-50/40"
                  }`}
                >
                  <span className="font-bold text-slate-900">{comp.ticker}</span>
                  <span className="text-slate-500 text-[10px] hidden sm:inline">
                    {comp.name.split("(")[0].trim()}
                  </span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {comp.latestPrice}
                  </span>
                  <span className="font-semibold tabular-nums text-[10px] text-[#EA580C]">
                    {comp.priceChange}
                  </span>
                  {comp.stockHistory && renderMiniTickerSparkline(comp.stockHistory)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── TOP HEADER & FILTER BAR ── */}
      <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[15px] font-bold text-slate-900 tracking-tight">
            Sponsor Intelligence
          </h1>
          <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[10px] font-semibold text-[#EA580C] uppercase tracking-wider">
            MERIDIAN &apos;25
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {/* Prominent Event Filter */}
          <label className="flex items-center gap-1.5 bg-orange-50/80 border border-orange-200 rounded-lg px-2.5 py-1">
            <span className="text-[11px] font-semibold text-[#EA580C]">Event</span>
            <select
              value={eventFilter}
              onChange={(e) => {
                const val = e.target.value;
                setEventFilter(val);
                if (val === "ALL") {
                  setSelectedEventId(null);
                  setGraphViewMode("OVERVIEW");
                  setRightFocus("COMPANY");
                } else {
                  setSelectedEventId(val);
                  setGraphViewMode("EVENT");
                  setRightFocus("EVENT");
                }
              }}
              className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All 10 Events</option>
              {FESTIVAL_EVENTS.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </label>

          <select
            value={festivalFilter}
            onChange={(e) => setFestivalFilter(e.target.value)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="ALL">All Nearby Fests</option>
            {NEARBY_FESTIVALS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.city})
              </option>
            ))}
          </select>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="ALL">All Industries</option>
            {uniqueIndustries
              .filter((i) => i !== "ALL")
              .map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="ALL">All Categories</option>
            {uniqueCategories
              .filter((c) => c !== "ALL")
              .map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
          </select>

          <select
            value={sponsorshipTypeFilter}
            onChange={(e) => setSponsorshipTypeFilter(e.target.value)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="ALL">All Types</option>
            <option value="Cash">Cash</option>
            <option value="Event Activation">Event Activation</option>
            <option value="Cash + Activation">Cash + Activation</option>
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="ALL">All Locations</option>
            {uniqueLocations
              .filter((l) => l !== "ALL")
              .map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
          >
            <option value="ALL">All Status</option>
            <option value="Not Approached">Not Approached</option>
            <option value="In Outreach">In Outreach</option>
            <option value="Proposal Sent">Proposal Sent</option>
            <option value="Negotiating">Negotiating</option>
            <option value="Confirmed">Confirmed</option>
          </select>

          <button
            type="button"
            onClick={() => setMultiFestOnly((v) => !v)}
            className={`h-7 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
              multiFestOnly
                ? "bg-[#F97316] text-white border-[#F97316]"
                : "bg-white text-slate-700 border-slate-200 hover:bg-orange-50 hover:text-[#EA580C]"
            }`}
          >
            Multi-Fest
          </button>

          <button
            type="button"
            onClick={() => setRecentlyFundedOnly((v) => !v)}
            className={`h-7 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
              recentlyFundedOnly
                ? "bg-[#F97316] text-white border-[#F97316]"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Funded
          </button>

          <button
            type="button"
            onClick={() => setWatchlistOnly((v) => !v)}
            className={`h-7 px-2.5 rounded-lg border text-xs font-medium transition-colors ${
              watchlistOnly
                ? "bg-[#F97316] text-white border-[#F97316]"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Watchlist ({watchlistIds.length})
          </button>

          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sponsors, fests, events..."
              className="h-7 w-44 pl-7 pr-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#F97316]"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
            >
              <RotateCcw size={11} />
              <span>Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsNewSponsorOpen(true)}
            className="h-7 px-2.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus size={12} />
            <span>New Sponsor</span>
          </button>
        </div>
      </div>

      {/* ── 6-STAT KPI STRIP ── */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 shrink-0">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="bg-white border border-slate-200 rounded-lg px-3.5 py-1.5 flex items-baseline justify-between gap-2"
          >
            <span className="text-[11px] font-medium text-slate-500 truncate">{k.label}</span>
            <span className="text-lg font-bold tabular-nums leading-tight text-[#EA580C]">
              {k.value}
            </span>
          </div>
        ))}
      </div>

      {/* ── UPPER SECTION: RELATIONSHIP NETWORK + RIGHT DETAIL PANEL ── */}
      <div className="flex-1 min-h-0 flex gap-3 overflow-hidden">
        {/* Left: Interactive Relationship Graph */}
        <div
          className={`h-full min-w-0 transition-all duration-200 ${
            showRightPanel ? "w-[66%]" : "w-full"
          }`}
        >
          <SponsorNetworkGraph
            companies={filteredCompanies}
            allCompaniesCount={allCompanies.length}
            links={FESTIVAL_EVENT_SPONSOR_LINKS}
            viewMode={graphViewMode}
            selectedCenter={selectedCenter}
            selectedEventId={selectedEventId}
            selectedCompanyId={activeCompany?.id || null}
            activeCategoryFilter={categoryFilter}
            onChangeViewMode={(mode) => {
              setGraphViewMode(mode);
              if (mode === "OVERVIEW") {
                setSelectedEventId(null);
                setEventFilter("ALL");
                setSelectedCenter(false);
              }
            }}
            onSelectCenter={() => {
              setSelectedCenter(true);
              setSelectedEventId(null);
              setEventFilter("ALL");
              setGraphViewMode("OVERVIEW");
              setRightFocus("CENTER");
            }}
            onSelectEvent={(evtId) => {
              setSelectedCenter(false);
              setSelectedEventId(evtId);
              setEventFilter(evtId);
              setGraphViewMode("EVENT");
              setRightFocus("EVENT");
              // Auto-pick top sponsor for that event in the 3 lower intelligence panels
              const mappedIds = FULL_EVENT_SPONSOR_MAP[evtId] || [];
              const topForEvt = filteredCompanies.find(
                (c) => mappedIds.includes(c.id) || c.relevantEvents.includes(evtId)
              );
              if (topForEvt) setSelectedCompanyId(topForEvt.id);
            }}
            onSelectCompany={(compId) => {
              setSelectedCenter(false);
              setSelectedCompanyId(compId);
              setRightFocus("COMPANY");
            }}
          />
        </div>

        {/* Right: Clean Editorial Detail Panel (Orange & White, No Nested Box Clutter) */}
        {showRightPanel && (
          <aside className="w-[34%] h-full bg-white border border-slate-200 rounded-xl flex flex-col min-h-0 overflow-hidden">
            {/* PANEL MODE A: COMPANY DETAIL */}
            {rightFocus === "COMPANY" && activeCompany && (
              <>
                <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight truncate">
                        {activeCompany.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-semibold text-[#EA580C]">
                        {activeCompany.fitLabel} · {activeCompany.fitScore}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {activeCompany.industry} &nbsp;|&nbsp; {activeCompany.hq} &nbsp;|&nbsp;{" "}
                      <a
                        href={`https://${activeCompany.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#EA580C] hover:underline inline-flex items-center gap-0.5"
                      >
                        {activeCompany.website}
                        <ExternalLink size={10} />
                      </a>
                    </p>
                  </div>
                  {activeEvent && (
                    <button
                      type="button"
                      onClick={() => setRightFocus("EVENT")}
                      className="px-2.5 py-1 rounded-lg border border-orange-200 bg-orange-50/50 text-[11px] font-semibold text-[#EA580C] hover:bg-orange-100 shrink-0"
                    >
                      ← {activeEvent.name}
                    </button>
                  )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3.5 flex flex-col gap-3.5 text-xs">
                  {/* Borderless 2-Column Editorial Key-Value Grid */}
                  <div className="grid grid-cols-2 gap-x-6 gap-y-3 pb-3.5 border-b border-slate-100">
                    <div>
                      <div className="text-[11px] text-slate-400 font-medium">Festival Presence</div>
                      <div className="text-[13px] font-semibold text-slate-900 mt-0.5 tabular-nums">
                        <span className="text-[#EA580C]">{activeCompany.multiFestCount}</span> / 15
                        Nearby Fests
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-medium">Typical Deal Size</div>
                      <div className="text-[13px] font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {activeCompany.typicalDealSize}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-medium">Sponsorship Type</div>
                      <div className="text-[12.5px] font-medium text-slate-800 mt-0.5">
                        {activeCompany.sponsorshipTypes.join(" · ")}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400 font-medium">Outreach Status</div>
                      <div className="mt-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[10.5px] font-semibold ${
                            STATUS_BADGE[activeCompany.status] || STATUS_BADGE["Not Approached"]
                          }`}
                        >
                          {activeCompany.status}
                        </span>
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400 font-medium">
                        MERIDIAN Track Record
                      </span>
                      {companyMeridianHistory?.hasHistory ? (
                        <span className="text-xs font-semibold text-[#EA580C] tabular-nums">
                          {companyMeridianHistory.opportunities.length} Deal(s) · ₹
                          {companyMeridianHistory.totalCashSignedLakhs}L Cash
                          {companyMeridianHistory.successRate !== null
                            ? ` (${companyMeridianHistory.successRate}% Collected)`
                            : ""}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500">
                          No Historical Relationship
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean Editorial Synopsis */}
                  <p className="text-[12.5px] text-slate-600 leading-relaxed">
                    {activeCompany.synopsis}
                  </p>

                  {/* Recommended Events Callout Line */}
                  <div className="bg-orange-50/70 border-l-2 border-[#F97316] px-3 py-2 rounded-r-lg">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-700">
                        Recommended for:
                      </span>
                      {activeCompany.relevantEvents.map((eid) => {
                        const evt = FESTIVAL_EVENTS.find((e) => e.id === eid);
                        if (!evt) return null;
                        return (
                          <button
                            key={eid}
                            type="button"
                            onClick={() => {
                              setSelectedEventId(eid);
                              setEventFilter(eid);
                              setGraphViewMode("EVENT");
                              setRightFocus("EVENT");
                            }}
                            className="text-[11.5px] font-semibold text-[#EA580C] hover:underline"
                          >
                            {evt.name}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11.5px] text-slate-600 mt-1 leading-snug">
                      {activeCompany.recommendedAction}
                    </p>
                  </div>

                  {/* Clean Hairline List of Nearby Festival Associations */}
                  <div className="flex-1 flex flex-col min-h-[90px]">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                        Festival Associations ({activeCompany.festivalAssociations.length})
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {activeCompany.sponsorCategories[0]}
                      </span>
                    </div>
                    {activeCompany.festivalAssociations.length === 0 ? (
                      <div className="text-slate-400 py-3 text-xs">
                        No nearby festival associations recorded.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 flex-1 overflow-y-auto pr-1">
                        {activeCompany.festivalAssociations.map((fa, i) => (
                          <div
                            key={`${fa.festivalId}-${i}`}
                            className="flex items-center justify-between py-2"
                          >
                            <div className="truncate">
                              <span className="font-semibold text-slate-800">{fa.festivalName}</span>
                              <span className="text-slate-500"> · {fa.eventName}</span>
                            </div>
                            <span className="text-[11px] font-medium text-[#EA580C] shrink-0">
                              {fa.category}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Clean Action Footer */}
                <div className="px-4 py-2.5 border-t border-slate-100 bg-white flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleWatchlist(activeCompany.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                      watchlistIds.includes(activeCompany.id)
                        ? "bg-orange-50 text-[#EA580C] border-orange-300"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-orange-50/50"
                    }`}
                  >
                    <Bookmark size={12} />
                    <span>
                      {watchlistIds.includes(activeCompany.id) ? "Watchlisted" : "Watchlist"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLogOutreach(activeCompany)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-orange-50/50 text-slate-700 text-[11px] font-semibold"
                  >
                    Log Attempt
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTaskTitle(
                        `Outreach to ${activeCompany.name} (${
                          activeCompany.sponsorCategories[0] || "Sponsor"
                        })`
                      );
                      setIsCreateTaskOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-orange-50/50 text-slate-700 text-[11px] font-semibold"
                  >
                    + Task
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const defaultEvt = activeCompany.relevantEvents[0] || "EVT-001";
                      setOppEventId(defaultEvt);
                      setOppCategory(activeCompany.sponsorCategories[0] || "Associate Sponsor");
                      setOppDealName(
                        `${activeCompany.name} — ${
                          FESTIVAL_EVENTS.find((e) => e.id === defaultEvt)?.name || "MERIDIAN '25"
                        }`
                      );
                      setIsCreateOppOpen(true);
                    }}
                    className="ml-auto px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold"
                  >
                    Create Opportunity
                  </button>
                </div>
              </>
            )}

            {/* PANEL MODE B: EVENT COMMERCIAL INTELLIGENCE (Clean Editorial Layout) */}
            {rightFocus === "EVENT" && activeEvent && activeEventCommercials && (
              <>
                <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-start justify-between gap-2 shrink-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                        {activeEvent.name}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[11px] font-semibold text-[#EA580C]">
                        {activeEvent.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{activeEvent.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEventId(null);
                      setEventFilter("ALL");
                      setGraphViewMode("OVERVIEW");
                      setRightFocus("COMPANY");
                    }}
                    className="p-1 rounded hover:bg-slate-100 text-slate-400"
                    title="Back to company view"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="flex-1 min-h-0 flex flex-col px-5 py-3.5 gap-3.5 overflow-hidden text-xs">
                  {/* Borderless Commercial Coverage Section */}
                  <div className="space-y-2.5 pb-3 border-b border-slate-100 shrink-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                        Commercial & Cash Coverage
                      </span>
                      <span className="text-xs font-bold text-[#EA580C] tabular-nums">
                        {activeEventCommercials.potentialCoveragePct}% Potential
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F97316]"
                        style={{ width: `${activeEventCommercials.potentialCoveragePct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 pt-0.5 tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Artist / Production</span>
                        <span className="font-semibold text-slate-900">
                          {formatINRCompact(activeEvent.artistCost)} /{" "}
                          {formatINRCompact(activeEvent.productionCost)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Sponsor Target</span>
                        <span className="font-semibold text-slate-900">
                          {formatINRCompact(activeEvent.sponsorTarget)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Proposed / Agreed</span>
                        <span className="font-semibold text-[#EA580C]">
                          {formatINRCompact(activeEventCommercials.proposedCash)} /{" "}
                          {formatINRCompact(activeEventCommercials.agreedCash)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Cash Received</span>
                        <span className="font-bold text-[#EA580C]">
                          {formatINRCompact(activeEventCommercials.cashReceived)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">In-Kind (Non-Cash)</span>
                        <span className="font-medium text-slate-700">
                          {formatINRCompact(activeEventCommercials.inKindValue)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Remaining Need</span>
                        <span className="font-bold text-slate-900">
                          {formatINRCompact(activeEventCommercials.remainingFunding)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sponsorship Category Pills */}
                  <div className="shrink-0">
                    <div className="flex flex-wrap gap-1.5">
                      {(SPONSOR_CATEGORIES_BY_EVENT[activeEvent.id] || []).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            setCategoryFilter((prev) => (prev === cat ? "ALL" : cat))
                          }
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium transition-colors ${
                            categoryFilter === cat
                              ? "bg-[#F97316] text-white border-[#F97316]"
                              : "bg-white text-slate-600 border-slate-200 hover:border-orange-300 hover:text-[#EA580C]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clean Ranked Sponsors List (Borderless hairline rows) */}
                  <div className="flex-1 min-h-0 flex flex-col">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 shrink-0">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                        Matched Sponsors ({filteredCompanies.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCommitCategory(
                            SPONSOR_CATEGORIES_BY_EVENT[activeEvent.id]?.[0] || "Title Sponsor"
                          );
                          setIsAddCommitmentOpen(true);
                        }}
                        className="text-[11px] font-semibold text-[#EA580C] hover:underline"
                      >
                        + Log Proposal / Cash
                      </button>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 pr-1">
                      {filteredCompanies.slice(0, 20).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedCompanyId(c.id);
                            setRightFocus("COMPANY");
                          }}
                          className="w-full flex items-center justify-between py-2.5 px-1 hover:bg-orange-50/40 text-left transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate flex items-center gap-2">
                              <span>{c.name}</span>
                              {c.multiFestival && (
                                <span className="text-[10px] font-semibold text-[#EA580C]">
                                  · {c.multiFestCount} Fests
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {c.industry} · {c.typicalDealSize}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#EA580C] tabular-nums shrink-0">
                            {c.fitScore} Fit
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* PANEL MODE C: MERIDIAN '25 OVERVIEW */}
            {rightFocus === "CENTER" && (
              <>
                <div className="px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                      MERIDIAN &apos;25 — Event Pipeline
                    </h2>
                    <p className="text-xs text-slate-500">
                      {allCompanies.length} sponsors · {FESTIVAL_EVENT_SPONSOR_LINKS.length} nearby
                      festival links
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRightFocus("COMPANY")}
                    className="p-1 rounded hover:bg-slate-100 text-slate-400"
                  >
                    <X size={15} />
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto px-5 py-2 divide-y divide-slate-100 text-xs">
                  {FESTIVAL_EVENTS.map((ev) => {
                    const c = getEventCommercials(ev.id);
                    if (!c) return null;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => {
                          setSelectedEventId(ev.id);
                          setEventFilter(ev.id);
                          setGraphViewMode("EVENT");
                          setRightFocus("EVENT");
                        }}
                        className="w-full py-2.5 px-1 hover:bg-orange-50/40 text-left flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">{ev.name}</div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            Target {formatINRCompact(ev.sponsorTarget)} · Proposed{" "}
                            {formatINRCompact(c.proposedCash)}
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-bold text-[#EA580C]">
                            {formatINRCompact(c.cashReceived)}
                          </div>
                          <div className="text-[10px] text-slate-400">Cash Received</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </aside>
        )}
      </div>

      {/* ── LOWER SECTION: THREE BALANCED SIDE-BY-SIDE COMPANY INTELLIGENCE PANELS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 shrink-0 h-[240px]">
        {/* PANEL 1: ASSOCIATED PEOPLE */}
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide whitespace-nowrap">
                Associated People
              </h3>
              <span className="text-[11px] text-slate-500 truncate">
                {activeCompany ? `· ${activeCompany.name.split("(")[0].trim()}` : "(Marketing)"}
              </span>
            </div>
            {activeCompany && (
              <button
                type="button"
                onClick={() => setIsAddContactOpen(true)}
                className="text-[11px] font-semibold text-[#EA580C] hover:underline shrink-0"
              >
                + Add
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {!activeCompany || activeCompany.contacts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-4 text-center">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  NO VERIFIED CONTACTS FOUND
                </div>
                {activeCompany && (
                  <button
                    type="button"
                    onClick={() => setIsAddContactOpen(true)}
                    className="mt-2.5 px-3 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] text-[11px] font-semibold"
                  >
                    Add Research Contact
                  </button>
                )}
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] font-semibold text-slate-500 uppercase sticky top-0">
                  <tr>
                    <th className="px-4 py-2">Name</th>
                    <th className="px-2 py-2">Designation</th>
                    <th className="px-2 py-2">Location</th>
                    <th className="px-4 py-2 text-right">CRM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeCompany.contacts.map((person, idx) => (
                    <tr key={`${person.name}-${idx}`} className="hover:bg-orange-50/30">
                      <td className="px-4 py-2">
                        <div className="font-semibold text-slate-900 truncate max-w-[130px]">
                          {person.name}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                          {person.linkedin}
                        </div>
                      </td>
                      <td className="px-2 py-2 text-slate-700 truncate max-w-[130px]">
                        {person.designation}
                      </td>
                      <td className="px-2 py-2 text-slate-600 whitespace-nowrap">
                        {person.location}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const b = ensureStoreBrand(activeCompany);
                            navigateToBrandCRM(b.id);
                          }}
                          className="text-[11px] font-semibold text-[#EA580C] hover:underline"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* PANEL 2: FUNDING & BUSINESS INTELLIGENCE */}
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide truncate">
              Funding & Business Intelligence
            </h3>
            <span className="text-[10px] font-semibold text-[#EA580C] shrink-0">
              {activeCompany?.isListed ? "Listed" : "Private"}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col justify-between gap-2.5 text-xs">
            {activeCompany ? (
              <>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-[10px] font-semibold text-slate-500 uppercase">
                    <tr>
                      <th className="pb-1.5 pr-2">Round</th>
                      <th className="pb-1.5 px-2">Amount</th>
                      <th className="pb-1.5 px-2">Date</th>
                      <th className="pb-1.5 pl-2">Investors</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {activeCompany.fundingRounds.map((fr, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-2 font-semibold text-slate-900">{fr.round}</td>
                        <td className="py-2 px-2 font-semibold text-[#EA580C]">{fr.amount}</td>
                        <td className="py-2 px-2 text-slate-600">{fr.date}</td>
                        <td className="py-2 pl-2 text-slate-600 truncate max-w-[130px]">
                          {fr.investors}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="border-t border-slate-100 pt-2.5 space-y-1 flex-1">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                    Growth & Expansion Signals
                  </div>
                  {activeCompany.growthSignals.map((sig, i) => (
                    <div key={i} className="text-[11.5px] text-slate-700 leading-snug">
                      • {sig}
                    </div>
                  ))}
                  <div className="text-[11px] text-slate-500">
                    • {activeCompany.recentAcquisitionsOrLaunches}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* PANEL 3: STOCK & FINANCIALS (Orange & White) */}
        <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-baseline gap-2 min-w-0">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Stock & Financials
              </h3>
              {activeCompany && (
                <span className="text-[11px] text-slate-500 truncate">
                  {activeCompany.isListed
                    ? `${activeCompany.ticker} (${activeCompany.exchange})`
                    : "Private Company"}
                </span>
              )}
            </div>
            {activeCompany?.isListed ? (
              <div className="flex items-center gap-1 shrink-0">
                {(["1M", "3M", "6M", "1Y"] as TimeRange[]).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => setTimeRange(tr)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      timeRange === tr
                        ? "bg-[#F97316] text-white"
                        : "text-slate-500 hover:bg-orange-50 hover:text-[#EA580C]"
                    }`}
                  >
                    {tr}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[10px] font-semibold text-[#EA580C] uppercase">Unlisted</span>
            )}
          </div>

          <div className="flex-1 min-h-0 px-4 py-3 flex flex-col justify-between gap-2 text-xs">
            {activeCompany && activeCompany.isListed && activeCompany.stockHistory ? (
              <>
                <div className="flex items-baseline justify-between shrink-0">
                  <div className="flex items-baseline gap-2.5 tabular-nums">
                    <span className="text-2xl font-bold text-slate-900 tracking-tight">
                      {activeCompany.latestPrice}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[#EA580C]">
                      {activeCompany.priceChange}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium">{timeRange} Trend</span>
                </div>

                <div className="flex-1 min-h-[68px] w-full">
                  {renderFullStockChart(activeCompany.stockHistory, timeRange)}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 tabular-nums shrink-0">
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">
                      Market Cap
                    </div>
                    <div className="text-[13px] font-bold text-slate-900">
                      {activeCompany.marketCap || "Unavailable"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">Revenue</div>
                    <div className="text-[13px] font-bold text-slate-900">
                      {activeCompany.revenue || "Unavailable"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">
                      Op. Margin
                    </div>
                    <div className="text-[13px] font-bold text-[#EA580C]">
                      {activeCompany.operatingMargin || "Unavailable"}
                    </div>
                  </div>
                </div>
              </>
            ) : activeCompany ? (
              <div className="flex-1 flex flex-col justify-between gap-2.5">
                <div className="grid grid-cols-2 gap-x-5 gap-y-3 tabular-nums pt-1">
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">
                      Reported Revenue
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {activeCompany.revenue || "Unavailable"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">
                      Latest Funding
                    </div>
                    <div className="text-sm font-bold text-[#EA580C] mt-0.5">
                      {activeCompany.fundingRounds[0]?.amount || "Unavailable"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">
                      Deal Capacity
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {activeCompany.typicalDealSize}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-slate-400 uppercase">
                      Equity Status
                    </div>
                    <div className="text-xs font-semibold text-slate-700 mt-0.5">
                      Private Company
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-2 shrink-0">
                  {activeCompany.financialSourceNote}. Commercial suitability assessed via festival
                  presence &amp; growth signals.
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* ── MODALS ── */}
      {/* Modal 1: Add New Sponsor */}
      <Modal
        isOpen={isNewSponsorOpen}
        onClose={() => setIsNewSponsorOpen(false)}
        title="Add New Sponsor Prospect"
      >
        <form onSubmit={handleCreateSponsor} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Company Name</label>
              <input
                type="text"
                required
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                placeholder="e.g. Ather Energy"
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Industry</label>
              <select
                value={newCompIndustry}
                onChange={(e) => setNewCompIndustry(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {uniqueIndustries
                  .filter((i) => i !== "ALL")
                  .map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Headquarters</label>
              <input
                type="text"
                value={newCompHq}
                onChange={(e) => setNewCompHq(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Website</label>
              <input
                type="text"
                value={newCompWebsite}
                onChange={(e) => setNewCompWebsite(e.target.value)}
                placeholder="company.com"
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Target Event</label>
              <select
                value={newCompEventId}
                onChange={(e) => setNewCompEventId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {FESTIVAL_EVENTS.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Sponsor Category</label>
              <input
                type="text"
                value={newCompCategory}
                onChange={(e) => setNewCompCategory(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsNewSponsorOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Add Sponsor
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Add Contact */}
      <Modal
        isOpen={isAddContactOpen}
        onClose={() => setIsAddContactOpen(false)}
        title={`Add Contact — ${activeCompany?.name || ""}`}
      >
        <form onSubmit={handleAddContact} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Designation</label>
              <input
                type="text"
                required
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Location</label>
              <input
                type="text"
                value={contactLocation}
                onChange={(e) => setContactLocation(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-800 mb-1">LinkedIn URL</label>
            <input
              type="text"
              value={contactLinkedin}
              onChange={(e) => setContactLinkedin(e.target.value)}
              placeholder="linkedin.com/in/..."
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAddContactOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Save Contact
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Create Opportunity */}
      <Modal
        isOpen={isCreateOppOpen}
        onClose={() => setIsCreateOppOpen(false)}
        title={`Create Opportunity — ${activeCompany?.name || ""}`}
      >
        <form onSubmit={handleCreateOpp} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">Deal Name</label>
            <input
              type="text"
              required
              value={oppDealName}
              onChange={(e) => setOppDealName(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Target Event</label>
              <select
                value={oppEventId}
                onChange={(e) => setOppEventId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {FESTIVAL_EVENTS.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Sponsorship Type</label>
              <select
                value={oppType}
                onChange={(e) => setOppType(e.target.value as SponsorshipType)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="Event Activation">Event Activation</option>
                <option value="Cash + Activation">Cash + Activation</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                Proposed Cash (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                step={25000}
                value={oppCashInr}
                onChange={(e) => setOppCashInr(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                In-Kind Value (₹ INR, Non-Cash)
              </label>
              <input
                type="number"
                min={0}
                step={25000}
                value={oppInKindInr}
                onChange={(e) => setOppInKindInr(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Assign Owner</label>
              <select
                value={oppOwner}
                onChange={(e) => setOppOwner(e.target.value)}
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
              <label className="block font-semibold text-slate-800 mb-1">Strategy</label>
              <select
                value={oppStrategyId}
                onChange={(e) => setOppStrategyId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsCreateOppOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Create Opportunity
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 4: Create Outreach Task */}
      <Modal
        isOpen={isCreateTaskOpen}
        onClose={() => setIsCreateTaskOpen(false)}
        title={`Create Outreach Task — ${activeCompany?.name || ""}`}
      >
        <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">Task Title</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Assign To</label>
              <select
                value={taskOwner}
                onChange={(e) => setTaskOwner(e.target.value)}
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
              <label className="block font-semibold text-slate-800 mb-1">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) =>
                  setTaskPriority(e.target.value as "CRITICAL" | "HIGH" | "MEDIUM" | "LOW")
                }
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Due Date</label>
              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsCreateTaskOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Create Task
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 5: Log Event Commercial Commitment */}
      <Modal
        isOpen={isAddCommitmentOpen}
        onClose={() => setIsAddCommitmentOpen(false)}
        title={`Log Event Sponsor Commitment — ${activeEvent?.name || ""}`}
      >
        <form onSubmit={handleAddCommitment} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Sponsor Company</label>
              <select
                value={commitCompanyId}
                onChange={(e) => setCommitCompanyId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {allCompanies.slice(0, 62).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Stage</label>
              <select
                value={commitStage}
                onChange={(e) =>
                  setCommitStage(e.target.value as "PROPOSED" | "AGREED" | "RECEIVED")
                }
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="PROPOSED">Proposed (Not Collected)</option>
                <option value="AGREED">Agreed (Committed)</option>
                <option value="RECEIVED">Cash Received</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Cash (₹ INR)</label>
              <input
                type="number"
                min={0}
                step={25000}
                value={commitCashInr}
                onChange={(e) => setCommitCashInr(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">
                In-Kind Value (₹ INR)
              </label>
              <input
                type="number"
                min={0}
                step={25000}
                value={commitInKindInr}
                onChange={(e) => setCommitInKindInr(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsAddCommitmentOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Save Commitment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
