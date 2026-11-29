"use client";

import React, { useMemo, useState } from "react";
import { Search, MapPin, Mail, Phone, X } from "lucide-react";
import { useStore } from "@/store/useStore";
import { PaymentResponseStatus } from "@/lib/types";
import { EVENT_CONFIG } from "@/lib/data";
import { formatINR } from "@/lib/alumniLogic";
import { INDIAN_CITY_CENTROIDS, OVERSEAS_CITY_CENTROIDS } from "@/lib/alumniSeed";
import { IndiaAlumniMap, MapViewportBounds } from "./IndiaAlumniMap";
import { AlumniProfileDrawer } from "./AlumniProfileDrawer";
import { TeamAllocationModal } from "./TeamAllocationModal";
import { Modal } from "@/components/ui/Modal";

const CITY_ALIASES: Record<string, string> = {
  baroda: "Vadodara",
  bombay: "Mumbai",
  bangalore: "Bengaluru",
  calcutta: "Kolkata",
  madras: "Chennai",
  trivandrum: "Thiruvananthapuram",
  vizag: "Visakhapatnam",
  gurgaon: "Gurugram",
};

export function AlumniNetwork() {
  const {
    alumni,
    stateAllocations,
    activeCityFilter,
    setActiveCityFilter,
    activeStateFilter,
    setActiveStateFilter,
    activeAlumniId,
    setActiveAlumniId,
    createAlumniRecord,
    importAlumniRecords,
  } = useStore();

  const [searchTerm, setSearchTerm] = useState("");
  const [responseFilter, setResponseFilter] = useState<string>("ALL");
  const [teamMemberFilter, setTeamMemberFilter] = useState<string>("ALL");
  const [viewportBounds, setViewportBounds] = useState<MapViewportBounds | null>(null);
  const [visibleLimit, setVisibleLimit] = useState<number>(36);

  // Modals triggered beside search bar
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  const [preselectedStateForModal, setPreselectedStateForModal] = useState<string | null>(null);
  const [addAlumniOpen, setAddAlumniOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Add Alumni Form
  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("+91 90000 00000");
  const [newDept, setNewDept] = useState("Computer Science");
  const [newBatch, setNewBatch] = useState("2018");
  const [newCity, setNewCity] = useState("Vadodara");
  const [newOwner, setNewOwner] = useState("");

  // Import CSV/Text Form
  const [importText, setImportText] = useState(
    "Aarav Mehta, Torrent Power, Vadodara, aarav.mehta@example.com, +91 90000 12001, Mechanical Engineering, 2017\nDiya Patel, Reliance Retail, Surat, diya.patel@example.com, +91 90000 12002, Chemical Engineering, 2019"
  );
  const [importAssignTo, setImportAssignTo] = useState("");

  const allCityChoices = useMemo(
    () =>
      [...INDIAN_CITY_CENTROIDS, ...OVERSEAS_CITY_CENTROIDS].sort((a, b) =>
        a.city.localeCompare(b.city)
      ),
    []
  );

  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    alumni.forEach((a) => set.add(a.city));
    return ["ALL", ...Array.from(set).sort()];
  }, [alumni]);

  // Resolve searched city (supports Baroda -> Vadodara, partial prefixes >= 3 chars)
  const focusCityFromSearch = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || q.length < 3) return null;
    if (CITY_ALIASES[q]) return CITY_ALIASES[q];
    const exact = allCityChoices.find((c) => c.city.toLowerCase() === q);
    if (exact) return exact.city;
    const prefixMatches = allCityChoices.filter((c) =>
      c.city.toLowerCase().startsWith(q)
    );
    return prefixMatches.length === 1 ? prefixMatches[0].city : null;
  }, [searchTerm, allCityChoices]);

  const normalizedQuery = useMemo(() => {
    const raw = searchTerm.trim().toLowerCase();
    return CITY_ALIASES[raw] ? CITY_ALIASES[raw].toLowerCase() : raw;
  }, [searchTerm]);

  const filteredAlumni = useMemo(() => {
    return alumni.filter((a) => {
      if (activeCityFilter !== "ALL" && a.city.toLowerCase() !== activeCityFilter.toLowerCase()) {
        return false;
      }
      if (activeStateFilter !== "ALL" && a.state.toLowerCase() !== activeStateFilter.toLowerCase()) {
        return false;
      }
      if (teamMemberFilter !== "ALL" && a.assignedTo !== teamMemberFilter) {
        return false;
      }
      if (responseFilter !== "ALL" && a.response !== responseFilter) {
        return false;
      }

      if (
        viewportBounds &&
        activeCityFilter === "ALL" &&
        activeStateFilter === "ALL" &&
        !focusCityFromSearch
      ) {
        const inside =
          a.lat <= viewportBounds.north &&
          a.lat >= viewportBounds.south &&
          a.lng <= viewportBounds.east &&
          a.lng >= viewportBounds.west;
        if (!inside) return false;
      }

      if (normalizedQuery) {
        const hit =
          a.name.toLowerCase().includes(normalizedQuery) ||
          a.companyName.toLowerCase().includes(normalizedQuery) ||
          a.city.toLowerCase().includes(normalizedQuery) ||
          a.state.toLowerCase().includes(normalizedQuery) ||
          a.department.toLowerCase().includes(normalizedQuery) ||
          a.email.toLowerCase().includes(normalizedQuery);
        if (!hit) return false;
      }

      return true;
    });
  }, [
    alumni,
    activeCityFilter,
    activeStateFilter,
    teamMemberFilter,
    responseFilter,
    viewportBounds,
    focusCityFromSearch,
    normalizedQuery,
  ]);

  const visibleCards = useMemo(
    () => filteredAlumni.slice(0, visibleLimit),
    [filteredAlumni, visibleLimit]
  );

  const selectedAlum = useMemo(
    () => (activeAlumniId ? alumni.find((a) => a.id === activeAlumniId) || null : null),
    [alumni, activeAlumniId]
  );

  const hasAnyFilter =
    activeCityFilter !== "ALL" ||
    activeStateFilter !== "ALL" ||
    teamMemberFilter !== "ALL" ||
    responseFilter !== "ALL" ||
    viewportBounds !== null ||
    searchTerm.trim() !== "";

  // Stat box calculations
  const totalCollected = useMemo(
    () => alumni.reduce((sum, a) => sum + a.amountReceived, 0),
    [alumni]
  );

  const filteredCollected = useMemo(
    () => filteredAlumni.reduce((sum, a) => sum + a.amountReceived, 0),
    [filteredAlumni]
  );

  const filterLabel = useMemo(() => {
    if (activeCityFilter !== "ALL") return activeCityFilter;
    if (activeStateFilter !== "ALL") return activeStateFilter;
    if (teamMemberFilter !== "ALL") return teamMemberFilter;
    if (responseFilter !== "ALL") return responseFilter;
    if (searchTerm.trim()) return `"${searchTerm.trim()}"`;
    if (viewportBounds !== null) return "Map view";
    return null;
  }, [activeCityFilter, activeStateFilter, teamMemberFilter, responseFilter, searchTerm, viewportBounds]);

  const showFilteredBox = hasAnyFilter && filterLabel !== null;

  const handleResetAll = () => {
    setActiveCityFilter("ALL");
    setActiveStateFilter("ALL");
    setTeamMemberFilter("ALL");
    setResponseFilter("ALL");
    setViewportBounds(null);
    setSearchTerm("");
    setVisibleLimit(36);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCompany.trim()) return;
    const cityObj = allCityChoices.find((c) => c.city === newCity) || allCityChoices[0];
    createAlumniRecord({
      name: newName.trim(),
      email:
        newEmail.trim() ||
        `${newName.trim().toLowerCase().replace(/\s+/g, ".")}@example.com`,
      phone: newPhone.trim(),
      department: newDept,
      graduationYear: Number(newBatch) || 2018,
      companyName: newCompany.trim(),
      city: cityObj.city,
      state: cityObj.state,
      country: cityObj.country,
      lat: cityObj.lat,
      lng: cityObj.lng,
      assignedTo: newOwner,
      approached: false,
      callingApproach: "No Response",
      agreedAmount: 0,
      exactResponse: null,
      notes: "",
      data_origin: "IMPORTED_VERIFIED",
    });
    setAddAlumniOpen(false);
    setNewName("");
    setNewCompany("");
    setNewEmail("");
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = lines
      .map((line) => {
        const cols = line.split(",").map((c) => c.trim());
        if (!cols[0]) return null;
        return {
          name: cols[0],
          companyName: cols[1] || "Independent",
          city: cols[2] || "Vadodara",
          email: cols[3] || "",
          phone: cols[4] || "",
          department: cols[5] || "Engineering",
          graduationYear: Number(cols[6]) || 2019,
          assignedTo: importAssignTo,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (parsed.length > 0) {
      importAlumniRecords(parsed);
      setImportModalOpen(false);
    }
  };

  const statusPillStyle = (status: PaymentResponseStatus) => {
    if (status === "Paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (status === "Pending") return "bg-orange-50 text-[#EA580C] border-orange-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto xl:overflow-hidden bg-white">
      {/* Main Split: Left Box List (48%) | Right Vector Map (52%) */}
      <div className="flex-1 min-h-[540px] flex flex-col lg:flex-row gap-4 p-4 overflow-y-auto xl:overflow-hidden bg-white">
        {/* LEFT COLUMN */}
        <section className="w-full lg:w-[48%] flex flex-col min-h-0 overflow-hidden bg-white">
          {/* Pure White Search Row + Orange Primary Action Buttons Beside Search Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 shrink-0 space-y-2.5 mb-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search city, name, or company"
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setPreselectedStateForModal(null);
                  setAllocationModalOpen(true);
                }}
                className="h-9 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors"
              >
                Allocate
              </button>

              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                className="h-9 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors"
              >
                Import
              </button>

              <button
                type="button"
                onClick={() => setAddAlumniOpen(true)}
                className="h-9 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors"
              >
                Add Alumni
              </button>
            </div>

            {/* Stat Boxes: Total Collected + Filtered Collection */}
            <div className="flex items-stretch gap-2">
              {/* Box 1: Always visible — Total amount collected across all alumni */}
              <div className="flex items-center gap-3 px-3.5 py-2 rounded-lg border border-slate-200 bg-white min-w-0 flex-1">
                <div className="w-7 h-7 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                  <span className="text-emerald-600 font-bold text-xs">₹</span>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">Total Collected</div>
                  <div className="text-sm font-bold text-emerald-700 tabular-nums">{formatINR(totalCollected, true)}</div>
                </div>
              </div>

              {/* Box 2: Visible only when a filter is active — shows collection for that filter */}
              {showFilteredBox && (
                <div className="flex items-center gap-3 px-3.5 py-2 rounded-lg border border-[#F97316]/30 bg-orange-50 min-w-0 flex-1 animate-fadein">
                  <div className="w-7 h-7 rounded-full bg-[#F97316]/10 flex items-center justify-center shrink-0">
                    <span className="text-[#F97316] font-bold text-xs">₹</span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wide truncate max-w-[100px]">{filterLabel}</div>
                    <div className="text-sm font-bold text-[#EA580C] tabular-nums">{formatINR(filteredCollected, true)}</div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={activeCityFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setActiveCityFilter(val);
                    if (val !== "ALL") {
                      setActiveStateFilter("ALL");
                      setViewportBounds(null);
                    }
                  }}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All Cities</option>
                  {uniqueCities
                    .filter((c) => c !== "ALL")
                    .map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                </select>

                <select
                  value={responseFilter}
                  onChange={(e) => setResponseFilter(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Not Yet Done">Not Yet Done</option>
                </select>

                <span className="font-semibold text-slate-900 tabular-nums ml-1">
                  {filteredAlumni.length} Alumni
                </span>
              </div>

              {hasAnyFilter && (
                <button
                  onClick={handleResetAll}
                  className="px-3 py-1 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <X size={11} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Independently Scrollable Box-Style Alumni Cards */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 bg-white">
            {visibleCards.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-900">No Alumni Found</p>
                <button
                  onClick={handleResetAll}
                  className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold"
                >
                  Show All Alumni
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 pb-3">
                  {visibleCards.map((a) => {
                    const isSelected = activeAlumniId === a.id;
                    const initials = a.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();

                    const paidOrCommitted =
                      a.amountReceived > 0 ? a.amountReceived : a.agreedAmount;
                    const amountLabel =
                      a.amountReceived > 0
                        ? "Paid"
                        : a.agreedAmount > 0
                        ? "Committed"
                        : "Contribution";

                    return (
                      <div
                        key={a.id}
                        onClick={() => setActiveAlumniId(a.id)}
                        className={`bg-white rounded-xl border transition-all cursor-pointer overflow-hidden flex flex-col justify-between ${
                          isSelected
                            ? "border-[#F97316] ring-2 ring-orange-100 shadow-sm"
                            : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
                        }`}
                      >
                        <div>
                          {/* Clean White Header Row */}
                          <div className="px-3.5 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 truncate">
                              <MapPin size={12} className="text-[#F97316] shrink-0" />
                              <span className="truncate">
                                {a.city}, {a.state}
                              </span>
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[11px] font-medium shrink-0 ${statusPillStyle(
                                a.response
                              )}`}
                            >
                              {a.response}
                            </span>
                          </div>

                          {/* Card Body */}
                          <div className="p-3.5 space-y-2.5 bg-white">
                            <div className="flex items-start gap-2.5">
                              <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                                {initials}
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="text-sm font-semibold text-slate-900 truncate">
                                  {a.name}
                                </h3>
                                <p className="text-xs font-medium text-slate-700 truncate">
                                  {a.companyName}
                                </p>
                                <p className="text-xs text-slate-500 truncate">
                                  {a.department} · Batch {a.graduationYear}
                                </p>
                              </div>
                            </div>

                            <div className="space-y-1 text-xs text-slate-600">
                              <div className="flex items-center gap-1.5 truncate">
                                <Mail size={12} className="text-slate-400 shrink-0" />
                                <span className="truncate">{a.email}</span>
                              </div>
                              <div className="flex items-center gap-1.5 tabular-nums">
                                <Phone size={12} className="text-slate-400 shrink-0" />
                                <span>{a.phone}</span>
                              </div>
                            </div>

                            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-800">
                              {a.exactResponse ? (
                                <p className="line-clamp-2">{a.exactResponse}</p>
                              ) : (
                                <p className="text-slate-500">{a.callingApproach}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card Footer: Contributed Amount + Plain Orange Edit Button (No Icon) */}
                        <div className="px-3.5 py-2.5 bg-white border-t border-slate-100 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-medium text-slate-500">
                              {amountLabel}
                            </div>
                            <div className="text-sm font-semibold text-slate-900 tabular-nums">
                              {paidOrCommitted > 0 ? formatINR(paidOrCommitted) : "—"}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveAlumniId(a.id);
                            }}
                            className="px-4 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredAlumni.length > visibleLimit && (
                  <div className="py-3 flex justify-center">
                    <button
                      onClick={() => setVisibleLimit((v) => v + 36)}
                      className="px-5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold"
                    >
                      Load More ({filteredAlumni.length - visibleLimit})
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Google-Maps-Inspired Green Vector Map (52%) */}
        <section className="w-full lg:w-[52%] h-[440px] lg:h-auto min-h-0 shrink-0">
          <IndiaAlumniMap
            allAlumni={alumni}
            filteredAlumni={filteredAlumni}
            stateAllocations={stateAllocations}
            activeCityFilter={activeCityFilter}
            activeStateFilter={activeStateFilter}
            focusCityFromSearch={focusCityFromSearch}
            activeTeamMemberFilter={teamMemberFilter}
            selectedAlumniId={activeAlumniId}
            viewportFilterActive={viewportBounds !== null}
            onSelectCity={(city) => {
              setActiveCityFilter(city);
              if (city !== "ALL") {
                setActiveStateFilter("ALL");
                setViewportBounds(null);
              }
            }}
            onSelectState={(stateName) => {
              setActiveStateFilter(stateName);
              setActiveCityFilter("ALL");
              if (stateName !== "ALL") setViewportBounds(null);
            }}
            onSelectTeamOwner={(owner) => setTeamMemberFilter(owner)}
            onSelectAlumni={(id) => setActiveAlumniId(id)}
            onViewportBoundsChange={(bounds, zoom) => {
              if (zoom >= 5.25) {
                setViewportBounds(bounds);
              } else {
                setViewportBounds(null);
              }
            }}
            onResetMap={handleResetAll}
            onOpenAllocationModal={(preState) => {
              setPreselectedStateForModal(preState || null);
              setAllocationModalOpen(true);
            }}
          />
        </section>
      </div>

      {/* Floating Quick-Edit Card */}
      <AlumniProfileDrawer alumni={selectedAlum} onClose={() => setActiveAlumniId(null)} />

      {/* Team Allocation Modal */}
      <TeamAllocationModal
        open={allocationModalOpen}
        preselectedState={preselectedStateForModal}
        alumni={alumni}
        stateAllocations={stateAllocations}
        onClose={() => setAllocationModalOpen(false)}
      />

      {/* Add Alumni Modal */}
      <Modal
        isOpen={addAlumniOpen}
        onClose={() => setAddAlumniOpen(false)}
        title="Add Alumni"
      >
        <form onSubmit={handleAddSubmit} className="space-y-3 text-xs bg-white">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Company</label>
              <input
                type="text"
                required
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Email</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Phone</label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Department</label>
              <input
                type="text"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Batch</label>
              <input
                type="number"
                value={newBatch}
                onChange={(e) => setNewBatch(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">City</label>
              <select
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                {allCityChoices.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city} ({c.state})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-800 mb-1">Assign To</label>
              <select
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="">Unassigned</option>
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setAddAlumniOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Add Alumni
            </button>
          </div>
        </form>
      </Modal>

      {/* Import Alumni List Modal */}
      <Modal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        title="Import Alumni List"
      >
        <form onSubmit={handleImportSubmit} className="space-y-3 text-xs bg-white">
          <div>
            <label className="block font-semibold text-slate-800 mb-1">
              CSV Rows (Name, Company, City, Email, Phone, Department, Batch)
            </label>
            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 text-xs tabular-nums focus:outline-none focus:border-slate-400"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1">Assign Batch To</label>
            <select
              value={importAssignTo}
              onChange={(e) => setImportAssignTo(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="">Unassigned</option>
              {EVENT_CONFIG.team.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setImportModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold"
            >
              Import Records
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
