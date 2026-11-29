import React, { useState, useEffect } from "react";
import { Search, Briefcase, Building2, MapPin, ArrowRight } from "lucide-react";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge } from "../ui/Badge";

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    opportunities,
    brands,
    alumni,
    setCurrentWorkspace,
    setSelectedRecord,
    navigateToAlumni,
    navigateToBrandIntelligence,
  } = useStore();

  const [query, setQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === "Escape" && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  const q = query.toLowerCase();

  const filteredOpps = opportunities
    .filter(
      (o) =>
        o.dealName.toLowerCase().includes(q) ||
        o.brandName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q)
    )
    .slice(0, 4);

  const filteredBrands = brands
    .filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.industry.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
    )
    .slice(0, 4);

  const filteredAlumni = alumni
    .filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.companyName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
    )
    .slice(0, 4);

  return (
    <div className="cmdk-overlay animate-fadein" onClick={() => setCommandPaletteOpen(false)}>
      <div
        className="w-[620px] max-w-[95vw] bg-bg-panel border border-border rounded-lg shadow-dropdown overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-bg-main">
          <Search size={15} className="text-accent" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies, alumni, cities, opportunities, or IDs…"
            className="w-full bg-transparent border-none text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <kbd className="text-xs bg-bg-panel border border-border px-2 py-0.5 rounded text-text-muted">
            ESC
          </kbd>
        </div>

        <div className="p-3 overflow-y-auto space-y-4 text-sm">
          {filteredAlumni.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Alumni Directory
              </div>
              <div className="space-y-1 mt-1">
                {filteredAlumni.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => {
                      navigateToAlumni(a.id);
                      setCommandPaletteOpen(false);
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded hover:bg-bg-main cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin size={14} className="text-accent" />
                      <span className="text-xs text-text-muted tabular-nums">{a.id}</span>
                      <span className="font-medium text-text-primary">{a.name}</span>
                      <span className="text-xs text-text-secondary">
                        {a.companyName} · {a.city}
                      </span>
                    </div>
                    <Badge variant="grey">{a.callingApproach}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredBrands.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Companies & Prospects
              </div>
              <div className="space-y-1 mt-1">
                {filteredBrands.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => {
                      navigateToBrandIntelligence(b.id);
                      setCommandPaletteOpen(false);
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded hover:bg-bg-main cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Building2 size={14} className="text-info" />
                      <span className="text-xs text-text-muted tabular-nums">{b.id}</span>
                      <span className="font-medium text-text-primary">{b.name}</span>
                      <span className="text-xs text-text-secondary">{b.industry}</span>
                    </div>
                    <StrategyBadge strategyId={b.primaryStrategyId} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredOpps.length > 0 && (
            <div>
              <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                Opportunities
              </div>
              <div className="space-y-1 mt-1">
                {filteredOpps.map((opp) => (
                  <div
                    key={opp.id}
                    onClick={() => {
                      setSelectedRecord({ type: "OPPORTUNITY", id: opp.id });
                      setCurrentWorkspace("DEAL_ROOM");
                      setCommandPaletteOpen(false);
                    }}
                    className="flex items-center justify-between px-3 py-2 rounded hover:bg-bg-main cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Briefcase size={14} className="text-accent" />
                      <span className="text-xs text-text-muted tabular-nums">{opp.id}</span>
                      <span className="font-medium text-text-primary">{opp.brandName}</span>
                      <span className="text-xs text-text-secondary truncate max-w-[200px]">
                        {opp.dealName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums text-xs">
                      <span className="text-success font-semibold">₹{opp.cashValue}L</span>
                      <Badge variant="grey">{opp.stage}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-border">
            <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
              Jump to Workspace
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-1">
              {[
                { name: "01 · Home", ws: "COMMAND_CENTER" },
                { name: "02 · Alumni Network (Map)", ws: "ALUMNI_NETWORK" },
                { name: "03 · Sponsor Intelligence", ws: "SPONSOR_INTELLIGENCE" },
                { name: "04 · Deal Room & Partnerships", ws: "DEAL_ROOM" },
                { name: "05 · Finance & Team Operations", ws: "FINANCE_TEAM_OPS" },
                { name: "06 · Meridian AI Copilot", ws: "RISA_AI_INTELLIGENCE" },
              ].map((jump) => (
                <button
                  key={jump.ws}
                  onClick={() => {
                    setCurrentWorkspace(jump.ws);
                    setCommandPaletteOpen(false);
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded bg-bg-main hover:bg-bg-secondary border border-border text-xs text-left transition-colors text-text-primary font-medium"
                >
                  <span>{jump.name}</span>
                  <ArrowRight size={12} className="text-text-muted" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
