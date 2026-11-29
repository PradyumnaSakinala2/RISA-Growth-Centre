import React, { useState } from "react";
import {
  Users2,
  Search,
  Filter,
  Phone,
  Mail,
  Linkedin,
  Calendar,
  Clock,
  Briefcase,
  ChevronRight,
  Plus,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge, ProvenanceBadge } from "../ui/Badge";

export function SponsorCRM() {
  const {
    brands,
    contacts,
    opportunities,
    auditLogs,
    alumni,
    activeCrmBrandId,
    setActiveCrmBrandId,
    setSelectedRecord,
    navigateToAlumni,
    navigateToBrandIntelligence,
    strategyFilter,
  } = useStore();

  const [search, setSearch] = useState("");
  const [crmTab, setCrmTab] = useState<"OVERVIEW" | "CONTACTS" | "TIMELINE" | "OPPS">("OVERVIEW");

  const activeBrand = brands.find((b) => b.id === activeCrmBrandId) || brands[0];
  const relatedAlumni = activeBrand
    ? alumni.filter(
        (a) =>
          a.linkedBrandId === activeBrand.id ||
          a.companyName.toLowerCase().includes(activeBrand.name.split(" ")[0].toLowerCase())
      )
    : [];
  const brandContacts = contacts.filter((c) => c.brandId === activeBrand?.id);
  const brandOpps = opportunities.filter((o) => o.brandId === activeBrand?.id);
  const brandLogs = auditLogs.filter(
    (l) => l.entityId === activeBrand?.id || brandOpps.some((o) => o.id === l.entityId)
  );

  const filteredBrands = brands.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.industry.toLowerCase().includes(search.toLowerCase());
    const matchesStrat = strategyFilter === "ALL" || b.primaryStrategyId === strategyFilter;
    return matchesSearch && matchesStrat;
  });

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3 font-sans select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-border">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
            <span>Sponsor Relationship Management (CRM)</span>
            <span className="text-text-muted text-xs font-normal">|</span>
            <span className="text-accent text-xs font-normal">Accounts, Contacts & Timeline</span>
          </h1>
          <p className="text-[11px] text-text-muted mt-0.5">
            Manage corporate partner relationships, track executive touches, maintain contact directories and audit relationship logs.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="text-text-muted">Total Accounts:</span>
          <span className="text-accent font-bold">{brands.length}</span>
        </div>
      </div>

      {/* Main CRM Grid: Left Account Master list + Right Account Workspace */}
      <div className="flex-1 grid grid-cols-12 gap-3 overflow-hidden">
        {/* Left Column: Account Directory (4 cols) */}
        <div className="col-span-4 risa-panel flex flex-col overflow-hidden">
          {/* Search bar */}
          <div className="p-2.5 border-b border-border bg-bg-main">
            <div className="flex items-center gap-1.5 bg-bg-panel border border-border rounded px-2.5 py-1.5 text-xs">
              <Search size={13} className="text-text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search account name…"
                className="bg-transparent border-none text-xs text-text-primary placeholder:text-text-muted focus:outline-none w-full"
              />
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/40">
            {filteredBrands.map((b) => {
              const isSelected = b.id === activeBrand?.id;
              return (
                <div
                  key={b.id}
                  onClick={() => setActiveCrmBrandId(b.id)}
                  className={`p-3 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-accent-muted/60 border-l-2 border-accent text-text-primary"
                      : "hover:bg-bg-main text-text-secondary"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-text-primary">{b.name}</span>
                    <Badge variant={b.status === "CUSTOMER" ? "green" : "blue"}>{b.status}</Badge>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px] text-text-muted">
                    <span>{b.industry}</span>
                    <StrategyBadge strategyId={b.primaryStrategyId} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Account Workspace Detail (8 cols) */}
        <div className="col-span-8 risa-panel flex flex-col overflow-hidden">
          {activeBrand ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Account Header */}
              <div className="p-4 border-b border-border bg-bg-main flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-text-primary">{activeBrand.name}</h2>
                    <span className="text-xs text-text-muted tabular-nums">{activeBrand.id}</span>
                    <ProvenanceBadge provenance={activeBrand.provenance} />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-text-muted mt-1">
                    <span>{activeBrand.domain}</span>
                    <span>•</span>
                    <span>{activeBrand.location}</span>
                    <span>•</span>
                    <span className="text-text-secondary">Owner: {activeBrand.relationshipOwner}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigateToBrandIntelligence(activeBrand.id)}
                    className="px-3 py-1.5 bg-bg-panel hover:bg-bg-secondary border border-border text-xs rounded text-accent font-semibold transition-colors"
                  >
                    Intel Dossier
                  </button>
                  <button
                    onClick={() => setSelectedRecord({ type: "BRAND", id: activeBrand.id })}
                    className="px-3 py-1.5 bg-bg-panel hover:bg-bg-secondary border border-border text-xs rounded text-text-primary font-medium transition-colors"
                  >
                    Open Drawer
                  </button>
                </div>
              </div>

              {/* CRM Navigation Tabs */}
              <div className="flex border-b border-border bg-bg-panel text-xs px-3 font-medium">
                <button
                  onClick={() => setCrmTab("OVERVIEW")}
                  className={`py-2 px-3 border-b-2 transition-colors ${
                    crmTab === "OVERVIEW"
                      ? "border-accent text-accent font-bold"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Overview & Fit
                </button>
                <button
                  onClick={() => setCrmTab("CONTACTS")}
                  className={`py-2 px-3 border-b-2 transition-colors ${
                    crmTab === "CONTACTS"
                      ? "border-accent text-accent font-bold"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Contacts ({brandContacts.length})
                </button>
                <button
                  onClick={() => setCrmTab("OPPS")}
                  className={`py-2 px-3 border-b-2 transition-colors ${
                    crmTab === "OPPS"
                      ? "border-accent text-accent font-bold"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Deals ({brandOpps.length})
                </button>
                <button
                  onClick={() => setCrmTab("TIMELINE")}
                  className={`py-2 px-3 border-b-2 transition-colors ${
                    crmTab === "TIMELINE"
                      ? "border-accent text-accent font-bold"
                      : "border-transparent text-text-secondary hover:text-text-primary"
                  }`}
                >
                  Audit Timeline ({brandLogs.length})
                </button>
              </div>

              {/* Tab Content */}
              <div className="flex-1 p-3 overflow-y-auto text-xs space-y-3">
                {crmTab === "OVERVIEW" && (
                  <div className="space-y-3">
                    <div className="p-3 bg-bg-panel/60 border border-border rounded space-y-1.5">
                      <div className="text-[10px] uppercase font-bold text-text-muted">Strategic Fit Assessment</div>
                      <p className="text-text-secondary leading-relaxed">{activeBrand.fitRationale}</p>
                      <div className="pt-2 flex items-center gap-4 text-xs font-mono">
                        <div>
                          <span className="text-text-muted">Fit Score: </span>
                          <span className="text-accent font-bold">{activeBrand.fitScore}/100</span>
                        </div>
                        <div>
                          <span className="text-text-muted">Primary Route: </span>
                          <StrategyBadge strategyId={activeBrand.primaryStrategyId} />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-bg-panel/40 border border-border rounded space-y-1">
                        <div className="text-[10px] uppercase font-bold text-text-muted">Commercial Performance</div>
                        <div className="flex justify-between items-baseline pt-1">
                          <span className="text-text-muted">Signed Value:</span>
                          <span className="font-mono font-bold text-accent text-sm">
                            ₹{activeBrand.totalSignedValue} Lakhs
                          </span>
                        </div>
                        <div className="flex justify-between items-baseline">
                          <span className="text-text-muted">Collected Cash:</span>
                          <span className="font-mono font-bold text-success text-sm">
                            ₹{activeBrand.totalCollectedValue} Lakhs
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-bg-main border border-border rounded space-y-1">
                        <div className="text-xs font-semibold text-text-muted">Next Scheduled Follow-up</div>
                        <div className="text-accent font-semibold pt-1 tabular-nums">
                          {activeBrand.nextFollowUpDate || "2025-03-01"}
                        </div>
                        <div className="text-xs text-text-muted">
                          Last touch: {activeBrand.lastInteractionDate || "2025-02-14"}
                        </div>
                      </div>
                    </div>

                    {relatedAlumni.length > 0 && (
                      <div className="p-3 bg-bg-main border border-border rounded space-y-2">
                        <div className="text-xs font-semibold text-text-muted">
                          Related Alumni Contacts ({relatedAlumni.length})
                        </div>
                        <div className="space-y-1.5">
                          {relatedAlumni.map((a) => (
                            <div
                              key={a.id}
                              onClick={() => navigateToAlumni(a.id)}
                              className="p-2 rounded bg-bg-panel border border-border hover:border-accent cursor-pointer flex items-center justify-between"
                            >
                              <div>
                                <div className="font-semibold text-text-primary">
                                  {a.name} (Batch {a.graduationYear})
                                </div>
                                <div className="text-text-secondary">
                                  {a.designation} · {a.city}
                                </div>
                              </div>
                              <Badge variant="teal">{a.callingApproach}</Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {crmTab === "CONTACTS" && (
                  <div className="space-y-2">
                    {brandContacts.length > 0 ? (
                      brandContacts.map((c) => (
                        <div
                          key={c.id}
                          className="p-3 rounded bg-bg-panel/80 border border-border flex items-center justify-between"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-text-primary text-xs">{c.name}</span>
                              {c.isPrimary && <Badge variant="amber">Primary Decision Maker</Badge>}
                            </div>
                            <div className="text-text-secondary text-[11px] mt-0.5">{c.role}</div>
                            <div className="flex items-center gap-3 text-text-muted text-[11px] font-mono mt-1">
                              <span className="flex items-center gap-1">
                                <Mail size={11} /> {c.email}
                              </span>
                              <span className="flex items-center gap-1">
                                <Phone size={11} /> {c.phone}
                              </span>
                            </div>
                          </div>
                          <Badge variant={c.relationshipStrength === "HIGH" ? "green" : "grey"}>
                            {c.relationshipStrength} Affinity
                          </Badge>
                        </div>
                      ))
                    ) : (
                      <div className="p-6 text-center text-text-muted">
                        No verified contacts recorded yet for {activeBrand.name}.
                      </div>
                    )}
                  </div>
                )}

                {crmTab === "OPPS" && (
                  <div className="space-y-2">
                    {brandOpps.map((opp) => (
                      <div
                        key={opp.id}
                        onClick={() => setSelectedRecord({ type: "OPPORTUNITY", id: opp.id })}
                        className="p-3 rounded bg-bg-panel/80 hover:bg-bg-secondary border border-border cursor-pointer transition-colors flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-accent font-bold">{opp.id}</span>
                            <span className="font-bold text-text-primary text-xs">{opp.dealName}</span>
                          </div>
                          <div className="text-text-muted text-[11px] mt-0.5">
                            Category: {opp.sponsorshipCategory} • Owner: {opp.owner}
                          </div>
                        </div>

                        <div className="text-right font-mono">
                          <div className="text-accent font-bold text-sm">₹{opp.cashValue}L</div>
                          <Badge variant="blue">{opp.stage}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {crmTab === "TIMELINE" && (
                  <div className="space-y-2">
                    {brandLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded bg-bg-panel/40 border border-border/60 text-xs space-y-1"
                      >
                        <div className="flex justify-between items-center text-[10px] text-text-muted font-mono">
                          <span>{log.timestamp}</span>
                          <span className="text-text-primary font-semibold">{log.actor}</span>
                        </div>
                        <p className="text-text-secondary">{log.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-text-muted">Select an account from the left directory.</div>
          )}
        </div>
      </div>
    </div>
  );
}

