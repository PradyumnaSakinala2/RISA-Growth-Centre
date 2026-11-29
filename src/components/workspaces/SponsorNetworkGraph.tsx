"use client";

import React, { useMemo, useRef, useState } from "react";
import { GitBranch, Maximize2, Minus, Network, Plus, RotateCcw } from "lucide-react";
import {
  EnrichedSponsorCompany,
  FESTIVAL_EVENTS,
  FestivalEventSponsorLink,
  FULL_EVENT_SPONSOR_MAP,
} from "@/lib/sponsorIntelNetwork";

export type GraphViewMode = "OVERVIEW" | "EVENT" | "COMPANY_RELATIONS";

interface SponsorNetworkGraphProps {
  companies: EnrichedSponsorCompany[];
  allCompaniesCount: number;
  links: FestivalEventSponsorLink[];
  viewMode: GraphViewMode;
  selectedCenter: boolean;
  selectedEventId: string | null;
  selectedCompanyId: string | null;
  activeCategoryFilter: string;
  onChangeViewMode: (mode: GraphViewMode) => void;
  onSelectCenter: () => void;
  onSelectEvent: (eventId: string) => void;
  onSelectCompany: (companyId: string) => void;
}

interface PositionedNode {
  id: string;
  x: number;
  y: number;
  label: string;
}

export function SponsorNetworkGraph({
  companies,
  allCompaniesCount,
  links,
  viewMode,
  selectedCenter,
  selectedEventId,
  selectedCompanyId,
  activeCategoryFilter,
  onChangeViewMode,
  onSelectCenter,
  onSelectEvent,
  onSelectCompany,
}: SponsorNetworkGraphProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const [hoveredInfo, setHoveredInfo] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
  } | null>(null);

  const filteredCompanyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const selectedCompany = useMemo(
    () => (selectedCompanyId ? filteredCompanyMap.get(selectedCompanyId) || null : null),
    [selectedCompanyId, filteredCompanyMap]
  );

  // Compute deterministic, zero-overlap coordinates in a 980x540 space
  const layout = useMemo(() => {
    const cx = 490;
    const cy = 270;

    // ─── MODE 1: COMPANY-TO-NEARBY-FESTIVALS CLUSTER VIEW ───
    if (viewMode === "COMPANY_RELATIONS" && selectedCompany) {
      const connectedEvents = FESTIVAL_EVENTS.filter((evt) =>
        selectedCompany.relevantEvents.includes(evt.id)
      );
      const otherEvents = FESTIVAL_EVENTS.filter(
        (evt) => !selectedCompany.relevantEvents.includes(evt.id)
      );

      const campusRoot: PositionedNode = {
        id: "MERIDIAN",
        x: 115,
        y: cy,
        label: "MERIDIAN '25",
      };

      const eventNodes = connectedEvents.map((evt, idx) => {
        const count = connectedEvents.length;
        const spread = Math.min(280, Math.max(120, (count - 1) * 70));
        const y = count === 1 ? cy : cy - spread / 2 + (idx / (count - 1)) * spread;
        return {
          ...evt,
          x: 295,
          y,
          dimmed: false,
        };
      });

      const contextEvents = otherEvents.slice(0, 5).map((evt, idx) => ({
        ...evt,
        x: 110 + idx * 102,
        y: 500,
        dimmed: true,
      }));

      const companyNode = {
        ...selectedCompany,
        x: 510,
        y: cy,
        parentEventId: connectedEvents[0]?.id || "",
      };

      const companyLinks = links.filter((l) => l.companyId === selectedCompany.id);
      const uniqueFestMap = new Map<
        string,
        { festivalId: string; festivalName: string; city: string; eventName: string; category: string }
      >();
      companyLinks.forEach((l) => {
        if (!uniqueFestMap.has(l.festivalId)) {
          uniqueFestMap.set(l.festivalId, {
            festivalId: l.festivalId,
            festivalName: l.festivalName,
            city: l.festivalCity,
            eventName: l.festivalEventName,
            category: l.sponsorCategory,
          });
        }
      });

      const festItems = Array.from(uniqueFestMap.values()).slice(0, 8);
      const nearbyNodes = festItems.map((f, idx) => {
        const total = festItems.length;
        const spread = Math.min(360, total * 48);
        const y = total === 1 ? cy : cy - spread / 2 + (idx / Math.max(1, total - 1)) * spread;
        const x = 790 + (idx % 2 === 0 ? 0 : 42);
        return {
          id: f.festivalId,
          x,
          y,
          label: f.festivalName,
          sublabel: `${f.city} · ${f.eventName}`,
          category: f.category,
        };
      });

      return {
        mode: "COMPANY_RELATIONS" as const,
        cx,
        cy,
        campusRoot,
        eventNodes: [...eventNodes, ...contextEvents],
        sponsorNodes: [companyNode],
        nearbyNodes,
      };
    }

    // ─── MODE 2: EVENT FOCUSED (Selected Event + all its matching sponsors, ZERO OVERLAP) ───
    if (viewMode === "EVENT" && selectedEventId) {
      const focusedEvent =
        FESTIVAL_EVENTS.find((e) => e.id === selectedEventId) || FESTIVAL_EVENTS[0];
      const otherEvents = FESTIVAL_EVENTS.filter((e) => e.id !== focusedEvent.id);

      const campusRoot: PositionedNode = {
        id: "MERIDIAN",
        x: 220,
        y: cy,
        label: "MERIDIAN '25",
      };

      const focusedNode = {
        ...focusedEvent,
        x: 405,
        y: cy,
        dimmed: false,
      };

      // Clean non-overlapping left switcher rail for the other 9 events
      const sideEvents = otherEvents.map((evt, idx) => ({
        ...evt,
        x: 72,
        y: 52 + idx * 48,
        dimmed: true,
      }));

      const mappedIds = new Set(FULL_EVENT_SPONSOR_MAP[focusedEvent.id] || []);
      const matchingSponsors = companies
        .filter((c) => mappedIds.has(c.id) || c.relevantEvents.includes(focusedEvent.id))
        .filter(
          (c) =>
            activeCategoryFilter === "ALL" ||
            c.sponsorCategories.some((cat) =>
              cat.toLowerCase().includes(activeCategoryFilter.toLowerCase())
            )
        )
        .sort(
          (a, b) =>
            Number(b.id === selectedCompanyId) - Number(a.id === selectedCompanyId) ||
            Number(b.multiFestival) - Number(a.multiFestival) ||
            b.fitScore - a.fitScore
        )
        .slice(0, 15);

      // Fan out neatly in two non-overlapping right-hand arcs
      const sponsorNodes = matchingSponsors.map((comp, idx) => {
        const innerCount = Math.min(7, matchingSponsors.length);
        if (idx < innerCount) {
          const angle =
            innerCount === 1
              ? 0
              : -0.42 * Math.PI + (idx / (innerCount - 1)) * 0.84 * Math.PI;
          return {
            ...comp,
            x: 410 + 235 * Math.cos(angle),
            y: cy + 205 * Math.sin(angle),
            parentEventId: focusedEvent.id,
          };
        } else {
          const outerIdx = idx - innerCount;
          const outerTotal = matchingSponsors.length - innerCount;
          const angle =
            outerTotal === 1
              ? 0
              : -0.43 * Math.PI + (outerIdx / (outerTotal - 1)) * 0.86 * Math.PI;
          return {
            ...comp,
            x: 410 + 445 * Math.cos(angle),
            y: cy + 225 * Math.sin(angle),
            parentEventId: focusedEvent.id,
          };
        }
      });

      return {
        mode: "EVENT" as const,
        cx,
        cy,
        campusRoot,
        eventNodes: [focusedNode, ...sideEvents],
        sponsorNodes,
        nearbyNodes: [] as Array<{
          id: string;
          x: number;
          y: number;
          label: string;
          sublabel: string;
          category: string;
        }>,
      };
    }

    // ─── MODE 3: OVERVIEW 10-EVENT RADIAL NETWORK (FIRST LOAD DEFAULT) ───
    const campusRoot: PositionedNode = {
      id: "MERIDIAN",
      x: cx,
      y: cy,
      label: "MERIDIAN '25",
    };

    const eventNodes = FESTIVAL_EVENTS.map((evt, idx) => {
      const angle = (idx / FESTIVAL_EVENTS.length) * Math.PI * 2 - Math.PI / 2;
      return {
        ...evt,
        x: cx + 205 * Math.cos(angle),
        y: cy + 132 * Math.sin(angle),
        dimmed: false,
      };
    });

    const addedIds = new Set<string>();
    const sponsorNodes: Array<
      EnrichedSponsorCompany & { x: number; y: number; parentEventId: string }
    > = [];

    eventNodes.forEach((evtNode, evtIdx) => {
      const mappedIds = new Set(FULL_EVENT_SPONSOR_MAP[evtNode.id] || []);
      const candidates = companies
        .filter((c) => mappedIds.has(c.id) || c.relevantEvents.includes(evtNode.id))
        .filter((c) => !addedIds.has(c.id))
        .sort(
          (a, b) =>
            Number(b.id === selectedCompanyId) - Number(a.id === selectedCompanyId) ||
            Number(b.multiFestival) - Number(a.multiFestival) ||
            b.fitScore - a.fitScore
        )
        .slice(0, 3);

      const baseAngle = (evtIdx / eventNodes.length) * Math.PI * 2 - Math.PI / 2;
      const arcSpan = 0.36;

      candidates.forEach((comp, j) => {
        addedIds.add(comp.id);
        const offset =
          candidates.length === 1
            ? 0
            : (j - (candidates.length - 1) / 2) * (arcSpan / Math.max(1, candidates.length - 1));
        const angle = baseAngle + offset;
        const rx = j === 1 ? 412 : 378;
        const ry = j === 1 ? 238 : 216;

        sponsorNodes.push({
          ...comp,
          x: cx + rx * Math.cos(angle),
          y: cy + ry * Math.sin(angle),
          parentEventId: evtNode.id,
        });
      });
    });

    return {
      mode: "OVERVIEW" as const,
      cx,
      cy,
      campusRoot,
      eventNodes,
      sponsorNodes,
      nearbyNodes: [] as Array<{
        id: string;
        x: number;
        y: number;
        label: string;
        sublabel: string;
        category: string;
      }>,
    };
  }, [companies, links, viewMode, selectedEventId, selectedCompany, selectedCompanyId, activeCategoryFilter]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((z) => Math.min(2.2, Math.max(0.65, Number((z + delta).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-graph-node='true']")) return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const pillWidth = (text: string, minW = 86, maxW = 134) =>
    Math.min(maxW, Math.max(minW, text.length * 6.4 + 22));

  const truncate = (text: string, max = 17) =>
    text.length > max ? `${text.slice(0, max - 1)}…` : text;

  return (
    <div className="relative w-full h-full bg-white rounded-xl border border-slate-200 overflow-hidden select-none">
      {/* Top-Left Graph Mode Switcher */}
      <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
        <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm text-[11px]">
          <button
            type="button"
            onClick={() => {
              resetView();
              onChangeViewMode("OVERVIEW");
            }}
            className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 transition-colors ${
              viewMode === "OVERVIEW"
                ? "bg-[#F97316] text-white"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <Network size={12} />
            <span>10-Event Map</span>
          </button>
          {selectedCompany && (
            <button
              type="button"
              onClick={() => {
                resetView();
                onChangeViewMode("COMPANY_RELATIONS");
              }}
              className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 transition-colors ${
                viewMode === "COMPANY_RELATIONS"
                  ? "bg-[#F97316] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <GitBranch size={12} />
              <span>Fest Links ({selectedCompany.multiFestCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Top-Right Zoom & Scope Controls */}
      <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5">
        <span className="px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600 tabular-nums">
          {layout.sponsorNodes.length} nodes · {companies.length}/{allCompaniesCount} sponsors
        </span>
        <div className="flex items-center bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            className="p-1.5 hover:bg-slate-50 text-slate-700 border-r border-slate-200"
            title="Zoom in"
          >
            <Plus size={13} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
            className="p-1.5 hover:bg-slate-50 text-slate-700 border-r border-slate-200"
            title="Zoom out"
          >
            <Minus size={13} />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="p-1.5 hover:bg-slate-50 text-slate-700"
            title="Center graph"
          >
            <Maximize2 size={12} />
          </button>
        </div>
        {viewMode !== "OVERVIEW" && (
          <button
            type="button"
            onClick={() => {
              resetView();
              onChangeViewMode("OVERVIEW");
            }}
            className="px-2.5 py-1 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm"
          >
            <RotateCcw size={11} />
            <span>All 10 Events</span>
          </button>
        )}
      </div>

      {/* Interactive Pan/Zoom SVG Network */}
      <svg
        ref={svgRef}
        viewBox="0 0 980 540"
        preserveAspectRatio="xMidYMid meet"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => {
          setDragging(false);
          setHoveredInfo(null);
        }}
        className={`w-full h-full ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <defs>
          <radialGradient id="meridianGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F97316" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
          </radialGradient>
        </defs>

        <g transform={`translate(${490 + pan.x}, ${270 + pan.y}) scale(${zoom}) translate(-490, -270)`}>
          <circle
            cx={layout.campusRoot.x}
            cy={layout.campusRoot.y}
            r={layout.mode === "OVERVIEW" ? 78 : 54}
            fill="url(#meridianGlow)"
          />

          {/* ── EDGES ── */}
          {/* 1. MERIDIAN '25 -> Events */}
          {layout.eventNodes
            .filter((e) => !e.dimmed)
            .map((evt) => {
              const x1 = layout.campusRoot.x;
              const y1 = layout.campusRoot.y;
              const x2 = evt.x;
              const y2 = evt.y;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2 + (y2 > y1 ? 12 : -12);
              const isCompanyLinked =
                selectedCompany && selectedCompany.relevantEvents.includes(evt.id);
              const isHighlighted =
                selectedEventId === evt.id ||
                layout.mode === "COMPANY_RELATIONS" ||
                isCompanyLinked;
              return (
                <path
                  key={`edge-cf-${evt.id}`}
                  d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                  fill="none"
                  stroke={isHighlighted ? "#F97316" : "#CBD5E1"}
                  strokeWidth={isHighlighted ? 2.1 : 1.35}
                  opacity={isHighlighted ? 0.92 : 0.85}
                />
              );
            })}

          {/* 2. Events -> Sponsors */}
          {layout.sponsorNodes.map((comp) => {
            const parentEvents =
              layout.mode === "COMPANY_RELATIONS"
                ? layout.eventNodes.filter((e) => !e.dimmed)
                : layout.eventNodes.filter((e) => e.id === comp.parentEventId);

            return parentEvents.map((evt) => {
              const x1 = evt.x;
              const y1 = evt.y;
              const x2 = comp.x;
              const y2 = comp.y;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const isSelected = selectedCompanyId === comp.id;
              const strokeColor = isSelected
                ? "#F97316"
                : comp.multiFestival
                ? "#93C5FD"
                : "#CBD5E1";
              return (
                <path
                  key={`edge-es-${evt.id}-${comp.id}`}
                  d={`M ${x1} ${y1} Q ${mx} ${my - 9} ${x2} ${y2}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isSelected ? 2.4 : comp.multiFestival ? 1.5 : 1.15}
                />
              );
            });
          })}

          {/* 3. Company -> Connected Nearby Festivals (in Company Relations Mode) */}
          {layout.mode === "COMPANY_RELATIONS" &&
            layout.sponsorNodes[0] &&
            layout.nearbyNodes.map((nf) => {
              const cNode = layout.sponsorNodes[0];
              const mx = (cNode.x + nf.x) / 2;
              const my = (cNode.y + nf.y) / 2;
              return (
                <path
                  key={`edge-nf-${nf.id}`}
                  d={`M ${cNode.x} ${cNode.y} Q ${mx} ${my - 10} ${nf.x} ${nf.y}`}
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth={1.6}
                  strokeDasharray="4 3"
                />
              );
            })}

          {/* ── NODES ── */}
          {/* 1. Central MERIDIAN '25 Pill */}
          <g
            data-graph-node="true"
            onClick={() => onSelectCenter()}
            onMouseEnter={() =>
              setHoveredInfo({
                x: layout.campusRoot.x,
                y: layout.campusRoot.y - 30,
                title: "MERIDIAN '25",
                subtitle: "10 Festival Events · Click for festival-wide sponsorship pipeline",
              })
            }
            onMouseLeave={() => setHoveredInfo(null)}
            className="cursor-pointer"
          >
            <rect
              x={layout.campusRoot.x - 68}
              y={layout.campusRoot.y - 21}
              width={136}
              height={42}
              rx={21}
              fill={selectedCenter ? "#EA580C" : "#F97316"}
              stroke="#FFFFFF"
              strokeWidth={2.5}
              style={{ filter: "drop-shadow(0 4px 10px rgba(249,115,22,0.28))" }}
            />
            <text
              x={layout.campusRoot.x}
              y={layout.campusRoot.y + 4.5}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={13.5}
              fontWeight={700}
              letterSpacing="0.02em"
            >
              MERIDIAN &apos;25
            </text>
          </g>

          {/* 2. Event Pill Nodes */}
          {layout.eventNodes.map((evt) => {
            const isSelected = selectedEventId === evt.id;
            const isCompanyLinked =
              viewMode === "OVERVIEW" &&
              selectedCompany &&
              selectedCompany.relevantEvents.includes(evt.id);
            const w = evt.dimmed ? 96 : pillWidth(evt.name, 96, 130);
            const h = evt.dimmed ? 24 : 30;
            return (
              <g
                key={evt.id}
                data-graph-node="true"
                onClick={() => onSelectEvent(evt.id)}
                onMouseEnter={() =>
                  setHoveredInfo({
                    x: evt.x,
                    y: evt.y - 24,
                    title: evt.name,
                    subtitle: `${evt.category} · Target ₹${(evt.sponsorTarget / 100000).toFixed(1)}L`,
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
                className="cursor-pointer"
                opacity={evt.dimmed ? 0.65 : 1}
              >
                <rect
                  x={evt.x - w / 2}
                  y={evt.y - h / 2}
                  width={w}
                  height={h}
                  rx={h / 2}
                  fill={isSelected ? "#F97316" : isCompanyLinked ? "#FFF7ED" : "#FFFFFF"}
                  stroke={isSelected ? "#EA580C" : evt.dimmed ? "#CBD5E1" : "#F97316"}
                  strokeWidth={isSelected || isCompanyLinked ? 2 : 1.5}
                  style={{ filter: "drop-shadow(0 2px 5px rgba(15,23,42,0.06))" }}
                />
                <text
                  x={evt.x}
                  y={evt.y + 3.5}
                  textAnchor="middle"
                  fill={isSelected ? "#FFFFFF" : isCompanyLinked ? "#EA580C" : "#1E293B"}
                  fontSize={evt.dimmed ? 10 : 11.5}
                  fontWeight={600}
                >
                  {truncate(evt.name, evt.dimmed ? 13 : 16)}
                </text>
              </g>
            );
          })}

          {/* 3. Sponsor Company Pill Nodes */}
          {layout.sponsorNodes.map((comp) => {
            const isSelected = selectedCompanyId === comp.id;
            const label = truncate(comp.name, 16);
            const w = pillWidth(label, 78, 124);
            const h = 25;

            const fill = isSelected
              ? "#F97316"
              : comp.multiFestival
              ? "#DBEAFE"
              : "#FFFFFF";
            const stroke = isSelected
              ? "#EA580C"
              : comp.multiFestival
              ? "#3B82F6"
              : "#CBD5E1";
            const textColor = isSelected
              ? "#FFFFFF"
              : comp.multiFestival
              ? "#1D4ED8"
              : "#334155";

            return (
              <g
                key={`${comp.id}-${comp.parentEventId}`}
                data-graph-node="true"
                onClick={() => onSelectCompany(comp.id)}
                onMouseEnter={() =>
                  setHoveredInfo({
                    x: comp.x,
                    y: comp.y - 22,
                    title: comp.name,
                    subtitle: `${comp.industry} · ${comp.typicalDealSize}${
                      comp.multiFestival ? ` · ${comp.multiFestCount} Fests` : ""
                    }`,
                  })
                }
                onMouseLeave={() => setHoveredInfo(null)}
                className="cursor-pointer"
              >
                <rect
                  x={comp.x - w / 2}
                  y={comp.y - h / 2}
                  width={w}
                  height={h}
                  rx={h / 2}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2 : 1.3}
                  style={{ filter: "drop-shadow(0 1px 4px rgba(15,23,42,0.06))" }}
                />
                <text
                  x={comp.x}
                  y={comp.y + 3.5}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize={10.5}
                  fontWeight={comp.multiFestival || isSelected ? 600 : 500}
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* 4. Connected Nearby Festival Nodes */}
          {layout.mode === "COMPANY_RELATIONS" &&
            layout.nearbyNodes.map((nf) => {
              const w = 152;
              const h = 34;
              return (
                <g
                  key={nf.id}
                  data-graph-node="true"
                  onMouseEnter={() =>
                    setHoveredInfo({
                      x: nf.x,
                      y: nf.y - 26,
                      title: nf.label,
                      subtitle: `${nf.sublabel} · ${nf.category}`,
                    })
                  }
                  onMouseLeave={() => setHoveredInfo(null)}
                >
                  <rect
                    x={nf.x - w / 2}
                    y={nf.y - h / 2}
                    width={w}
                    height={h}
                    rx={8}
                    fill="#EFF6FF"
                    stroke="#60A5FA"
                    strokeWidth={1.2}
                  />
                  <text
                    x={nf.x}
                    y={nf.y - 2}
                    textAnchor="middle"
                    fill="#1E40AF"
                    fontSize={10.5}
                    fontWeight={600}
                  >
                    {truncate(nf.label, 20)}
                  </text>
                  <text x={nf.x} y={nf.y + 10} textAnchor="middle" fill="#475569" fontSize={9}>
                    {truncate(nf.sublabel, 24)}
                  </text>
                </g>
              );
            })}

          {/* Hover Tooltip */}
          {hoveredInfo && (
            <g
              transform={`translate(${Math.min(790, Math.max(190, hoveredInfo.x))}, ${Math.max(
                46,
                hoveredInfo.y
              )})`}
              pointerEvents="none"
            >
              <rect x={-115} y={-36} width={230} height={36} rx={6} fill="#0F172A" opacity={0.94} />
              <text x={0} y={-21} textAnchor="middle" fill="#FFFFFF" fontSize={10.5} fontWeight={600}>
                {truncate(hoveredInfo.title, 32)}
              </text>
              <text x={0} y={-8} textAnchor="middle" fill="#CBD5E1" fontSize={9}>
                {truncate(hoveredInfo.subtitle, 38)}
              </text>
            </g>
          )}
        </g>
      </svg>

      {/* Bottom-Left Legend */}
      <div className="absolute bottom-2.5 left-3 z-20 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-full px-3 py-1 flex items-center gap-3.5 text-[11px] text-slate-600 shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
          <span className="font-medium text-slate-800">MERIDIAN &apos;25 / Selected</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[#F97316]" />
          <span>Events</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#DBEAFE] border border-[#3B82F6]" />
          <span className="font-medium text-blue-700">Multi-Festival Sponsor</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-300" />
          <span>Single-Festival</span>
        </span>
      </div>
    </div>
  );
}
