"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type * as LeafletTypes from "leaflet";
import { Globe, Map as MapIcon, RotateCcw, Users, X } from "lucide-react";
import { AlumniRecord, StateAllocation } from "@/lib/types";
import { EVENT_CONFIG } from "@/lib/data";
import { formatINR } from "@/lib/alumniLogic";

export interface MapViewportBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface IndiaAlumniMapProps {
  allAlumni: AlumniRecord[];
  filteredAlumni: AlumniRecord[];
  stateAllocations: StateAllocation[];
  activeCityFilter: string;
  activeStateFilter: string;
  focusCityFromSearch: string | null;
  activeTeamMemberFilter: string;
  selectedAlumniId: string | null;
  viewportFilterActive: boolean;
  onSelectCity: (city: string) => void;
  onSelectState: (stateName: string) => void;
  onSelectTeamOwner: (owner: string) => void;
  onSelectAlumni: (alumniId: string) => void;
  onViewportBoundsChange: (bounds: MapViewportBounds, zoom: number) => void;
  onResetMap: () => void;
  onOpenAllocationModal: (preselectState?: string) => void;
}

type MapScopeMode = "INDIA" | "WORLD";

export function IndiaAlumniMap({
  allAlumni,
  filteredAlumni,
  stateAllocations,
  activeCityFilter,
  activeStateFilter,
  focusCityFromSearch,
  activeTeamMemberFilter,
  selectedAlumniId,
  viewportFilterActive,
  onSelectCity,
  onSelectState,
  onSelectTeamOwner,
  onSelectAlumni,
  onViewportBoundsChange,
  onResetMap,
  onOpenAllocationModal,
}: IndiaAlumniMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const indiaGeoLayerRef = useRef<LeafletTypes.GeoJSON | null>(null);
  const clusterLayerRef = useRef<LeafletTypes.LayerGroup | null>(null);
  const alumniLayerRef = useRef<LeafletTypes.LayerGroup | null>(null);
  const leafletRef = useRef<typeof LeafletTypes | null>(null);
  const suppressNextMoveRef = useRef<boolean>(true);
  const onViewportBoundsChangeRef = useRef(onViewportBoundsChange);
  onViewportBoundsChangeRef.current = onViewportBoundsChange;

  const [mapMode, setMapMode] = useState<MapScopeMode>("INDIA");
  const [currentZoom, setCurrentZoom] = useState<number>(5);
  const [indiaGeoJson, setIndiaGeoJson] = useState<GeoJSON.FeatureCollection | null>(null);
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [teamDockExpanded, setTeamDockExpanded] = useState<boolean>(false);
  const [mapReady, setMapReady] = useState<boolean>(false);

  const teamColorMap = useMemo(() => {
    const map = new Map<string, string>();
    EVENT_CONFIG.team.forEach((m) => map.set(m.name, m.color));
    return map;
  }, []);

  const stateOwnerMap = useMemo(() => {
    const map = new Map<string, StateAllocation>();
    stateAllocations.forEach((s) => map.set(s.state.toLowerCase(), s));
    return map;
  }, [stateAllocations]);

  const stateMetricsMap = useMemo(() => {
    const map = new Map<string, { total: number; collected: number }>();
    allAlumni.forEach((a) => {
      if (a.country !== "India") return;
      const cur = map.get(a.state) || { total: 0, collected: 0 };
      cur.total += 1;
      cur.collected += a.amountReceived;
      map.set(a.state, cur);
    });
    return map;
  }, [allAlumni]);

  // City clusters across full/filtered alumni
  const cityClusters = useMemo(() => {
    const source =
      mapMode === "INDIA"
        ? allAlumni.filter((a) => a.country === "India")
        : allAlumni;

    const groups = new Map<
      string,
      {
        city: string;
        state: string;
        country: string;
        latSum: number;
        lngSum: number;
        count: number;
        matchingCount: number;
      }
    >();

    const matchingSet = new Set(filteredAlumni.map((a) => a.id));

    source.forEach((a) => {
      const isMatch = matchingSet.has(a.id);
      const existing = groups.get(a.city);
      if (existing) {
        existing.latSum += a.lat;
        existing.lngSum += a.lng;
        existing.count += 1;
        if (isMatch) existing.matchingCount += 1;
      } else {
        groups.set(a.city, {
          city: a.city,
          state: a.state,
          country: a.country,
          latSum: a.lat,
          lngSum: a.lng,
          count: 1,
          matchingCount: isMatch ? 1 : 0,
        });
      }
    });

    return Array.from(groups.values()).map((g) => ({
      ...g,
      lat: g.latSum / g.count,
      lng: g.lngSum / g.count,
    }));
  }, [allAlumni, filteredAlumni, mapMode]);

  // Regional state-level clusters for clean overview zoom (prevents overlapping 40 city pills)
  const stateClusters = useMemo(() => {
    const groups = new Map<
      string,
      {
        state: string;
        latSum: number;
        lngSum: number;
        count: number;
      }
    >();

    allAlumni
      .filter((a) => a.country === "India")
      .forEach((a) => {
        const existing = groups.get(a.state);
        if (existing) {
          existing.latSum += a.lat;
          existing.lngSum += a.lng;
          existing.count += 1;
        } else {
          groups.set(a.state, {
            state: a.state,
            latSum: a.lat,
            lngSum: a.lng,
            count: 1,
          });
        }
      });

    return Array.from(groups.values()).map((g) => ({
      state: g.state,
      lat: g.latSum / g.count,
      lng: g.lngSum / g.count,
      count: g.count,
    }));
  }, [allAlumni]);

  useEffect(() => {
    let active = true;
    fetch("/data/india-states.geojson")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setIndiaGeoJson(data);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Initialize Leaflet with Google Maps standard roadmap tiles (mt0-3.google.com/vt/lyrs=m)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let isMounted = true;
    let readyFallback: ReturnType<typeof setTimeout> | null = null;

    import("leaflet").then((L) => {
      if (!isMounted || !containerRef.current) return;
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [22.4, 79.8],
        zoom: 5,
        minZoom: 2,
        maxZoom: 18,
        zoomSnap: 0.5,
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Google Maps Standard Road Map tiles (real streets, parks, cities, zero API key watermark)
      const tileLayer = L.tileLayer("https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        subdomains: ["0", "1", "2", "3"],
        maxZoom: 20,
        keepBuffer: 4,
        updateWhenIdle: false,
        updateWhenZooming: false,
      });
      tileLayer.addTo(map);

      // Mark map as ready as soon as the first tile batch loads
      tileLayer.once("load", () => {
        if (isMounted) setMapReady(true);
      });
      // Fallback: show map after 1.5 s even if tiles haven't all arrived
      readyFallback = setTimeout(() => {
        if (isMounted) setMapReady(true);
      }, 1500);

      clusterLayerRef.current = L.layerGroup().addTo(map);
      alumniLayerRef.current = L.layerGroup().addTo(map);

      const emitBounds = () => {
        if (suppressNextMoveRef.current) {
          suppressNextMoveRef.current = false;
          setCurrentZoom(map.getZoom());
          return;
        }
        const b = map.getBounds();
        setCurrentZoom(map.getZoom());
        onViewportBoundsChangeRef.current(
          {
            north: b.getNorth(),
            south: b.getSouth(),
            east: b.getEast(),
            west: b.getWest(),
          },
          map.getZoom()
        );
      };

      map.on("moveend", emitBounds);
      map.on("zoomend", () => setCurrentZoom(map.getZoom()));

      mapRef.current = map;
      // invalidateSize at multiple points to ensure correct tile rendering
      setTimeout(() => { map.invalidateSize(); }, 100);
      setTimeout(() => { map.invalidateSize(); }, 400);
    });

    return () => {
      isMounted = false;
      if (readyFallback !== null) clearTimeout(readyFallback);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Fly map automatically when user searches or selects a city/state
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    const targetCityName =
      activeCityFilter !== "ALL" ? activeCityFilter : focusCityFromSearch;

    if (targetCityName) {
      const targetCluster = cityClusters.find(
        (c) => c.city.toLowerCase() === targetCityName.toLowerCase()
      );
      if (targetCluster) {
        if (targetCluster.country !== "India" && mapMode === "INDIA") {
          setMapMode("WORLD");
        }
        suppressNextMoveRef.current = true;
        map.flyTo(
          [targetCluster.lat, targetCluster.lng],
          targetCluster.country === "India" ? 11 : 6,
          { duration: 0.65 }
        );
        return;
      }
    }

    if (activeStateFilter !== "ALL" && indiaGeoJson && mapMode === "INDIA") {
      const matchFeature = indiaGeoJson.features.find(
        (f) =>
          String(f.properties?.state || "").toLowerCase() ===
          activeStateFilter.toLowerCase()
      );
      if (matchFeature) {
        const tempLayer = L.geoJSON(matchFeature);
        const bounds = tempLayer.getBounds();
        if (bounds.isValid()) {
          suppressNextMoveRef.current = true;
          map.fitBounds(bounds, { padding: [36, 36], maxZoom: 7.5 });
        }
      }
    }
  }, [activeCityFilter, focusCityFromSearch, activeStateFilter, cityClusters, indiaGeoJson, mapMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    suppressNextMoveRef.current = true;
    if (mapMode === "INDIA") {
      map.flyTo([22.4, 79.8], 5, { duration: 0.6 });
    } else {
      map.flyTo([22, 18], 2, { duration: 0.6 });
    }
  }, [mapMode]);

  // Transparent state boundary outlines over Google Maps so team ownership highlights cleanly without hiding Google Maps
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    if (indiaGeoLayerRef.current) {
      indiaGeoLayerRef.current.remove();
      indiaGeoLayerRef.current = null;
    }

    if (mapMode !== "INDIA" || !indiaGeoJson) return;

    const layer = L.geoJSON(indiaGeoJson, {
      style: (feature) => {
        const stateName = String(feature?.properties?.state || "");
        const alloc = stateOwnerMap.get(stateName.toLowerCase());
        const owner = alloc?.primaryOwner || "";
        const ownerColor = owner ? teamColorMap.get(owner) || "#2563EB" : "#64748B";
        const isSelected =
          activeStateFilter !== "ALL" &&
          activeStateFilter.toLowerCase() === stateName.toLowerCase();
        const isHovered =
          hoveredState && hoveredState.toLowerCase() === stateName.toLowerCase();
        const isTeamFiltered =
          activeTeamMemberFilter !== "ALL" &&
          (owner === activeTeamMemberFilter ||
            alloc?.sharedOwners?.includes(activeTeamMemberFilter));

        return {
          fillColor: isSelected || isTeamFiltered ? ownerColor : "transparent",
          fillOpacity: isSelected ? 0.16 : isTeamFiltered ? 0.18 : isHovered ? 0.08 : 0,
          color: isSelected ? "#F97316" : isHovered ? ownerColor : "rgba(71, 85, 105, 0.35)",
          weight: isSelected ? 2.5 : isHovered ? 1.8 : 0.9,
        };
      },
      onEachFeature: (feature, fLayer) => {
        const stateName = String(feature?.properties?.state || "");
        const alloc = stateOwnerMap.get(stateName.toLowerCase());
        const owner = alloc?.primaryOwner || "Unassigned";
        const m = stateMetricsMap.get(stateName);

        fLayer.bindTooltip(
          `<div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; min-width: 145px;">
            <div style="font-weight: 600; font-size: 12px; color: #0F172A;">${stateName}</div>
            <div style="font-size: 11px; color: #475569; margin-top: 2px;">${owner}</div>
            <div style="font-size: 11px; color: #15803D; margin-top: 2px;">
              ${m?.total || 0} alumni · ${formatINR(m?.collected || 0, true)} paid
            </div>
          </div>`,
          {
            sticky: true,
            direction: "top",
            className: "meridian-map-tooltip",
          }
        );

        fLayer.on({
          mouseover: () => setHoveredState(stateName),
          mouseout: () => setHoveredState((prev) => (prev === stateName ? null : prev)),
          click: () => {
            const next =
              activeStateFilter.toLowerCase() === stateName.toLowerCase() ? "ALL" : stateName;
            onSelectState(next);
            if (next === "ALL") {
              suppressNextMoveRef.current = true;
              map.flyTo([22.4, 79.8], 5, { duration: 0.55 });
            }
          },
        });
      },
    }).addTo(map);

    indiaGeoLayerRef.current = layer;
  }, [
    indiaGeoJson,
    mapMode,
    stateOwnerMap,
    teamColorMap,
    stateMetricsMap,
    activeStateFilter,
    activeTeamMemberFilter,
    hoveredState,
    onSelectState,
  ]);

  // Clean Zoom-Adaptive Clusters & Individual Pins on Google Maps
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const clusterLayer = clusterLayerRef.current;
    const alumniLayer = alumniLayerRef.current;
    if (!map || !L || !clusterLayer || !alumniLayer) return;

    clusterLayer.clearLayers();
    alumniLayer.clearLayers();

    const targetCity =
      activeCityFilter !== "ALL" ? activeCityFilter : focusCityFromSearch || "";

    // Overview zoom (< 6) with no city focus -> show clean non-overlapping State/Region Pills
    if (mapMode === "INDIA" && currentZoom < 6 && !targetCity && activeStateFilter === "ALL") {
      stateClusters.forEach((sc) => {
        const icon = L.divIcon({
          className: "meridian-city-pill-wrapper",
          html: `
            <div style="
              display: inline-flex;
              align-items: center;
              gap: 5px;
              background: #FFFFFF;
              color: #0F172A;
              border: 1.5px solid #CBD5E1;
              border-radius: 9999px;
              padding: 3px 9px;
              font-family: -apple-system, BlinkMacSystemFont, sans-serif;
              font-size: 11px;
              font-weight: 600;
              white-space: nowrap;
              box-shadow: 0 2px 8px rgba(15, 23, 42, 0.22);
              cursor: pointer;
              transform: translate(-50%, -50%);
            ">
              <span>${sc.state}</span>
              <span style="
                background: #F97316;
                color: #FFFFFF;
                padding: 1px 6px;
                border-radius: 9999px;
                font-size: 10px;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
              ">${sc.count}</span>
            </div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker([sc.lat, sc.lng], { icon });
        marker.on("click", () => onSelectState(sc.state));
        marker.addTo(clusterLayer);
      });
      return;
    }

    // Zoomed in (>= 6) or State/City selected -> show exact City Pills (Vadodara, Surat, Ahmedabad, Rajkot, etc.)
    cityClusters.forEach((c) => {
      const isSelectedCity =
        targetCity !== "" && targetCity.toLowerCase() === c.city.toLowerCase();

      const bg = isSelectedCity ? "#F97316" : "#FFFFFF";
      const fg = isSelectedCity ? "#FFFFFF" : "#0F172A";
      const border = isSelectedCity ? "#EA580C" : "#94A3B8";
      const countBg = isSelectedCity ? "rgba(255,255,255,0.25)" : "#F97316";
      const countFg = "#FFFFFF";
      const displayCount = c.matchingCount > 0 ? c.matchingCount : c.count;

      const icon = L.divIcon({
        className: "meridian-city-pill-wrapper",
        html: `
          <div style="
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: ${bg};
            color: ${fg};
            border: 1.5px solid ${border};
            border-radius: 9999px;
            padding: 3px 9px;
            font-family: -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 11px;
            font-weight: 600;
            white-space: nowrap;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.22);
            cursor: pointer;
            transform: translate(-50%, -50%);
          ">
            <span>${c.city}</span>
            <span style="
              background: ${countBg};
              color: ${countFg};
              padding: 1px 6px;
              border-radius: 9999px;
              font-size: 10px;
              font-weight: 700;
              font-variant-numeric: tabular-nums;
            ">${displayCount}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([c.lat, c.lng], { icon });
      marker.on("click", () => {
        if (isSelectedCity) {
          onSelectCity("ALL");
          suppressNextMoveRef.current = true;
          map.flyTo([22.4, 79.8], 5, { duration: 0.55 });
        } else {
          onSelectCity(c.city);
        }
      });
      marker.addTo(clusterLayer);
    });

    // Individual Alumni Markers when zoomed into city (>= 8.5 or city active)
    if (currentZoom >= 8.5 || targetCity) {
      const targetAlumni = targetCity
        ? filteredAlumni.filter((a) => a.city.toLowerCase() === targetCity.toLowerCase())
        : filteredAlumni;

      targetAlumni.slice(0, 150).forEach((alum) => {
        const isActive = alum.id === selectedAlumniId;
        const fillColor = isActive
          ? "#F97316"
          : alum.response === "Paid"
          ? "#15803D"
          : "#0F172A";

        const circle = L.circleMarker([alum.lat, alum.lng], {
          radius: isActive ? 8 : 6,
          fillColor,
          color: "#FFFFFF",
          weight: 2,
          fillOpacity: 0.95,
        });

        circle.bindTooltip(
          `<div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 11px;">
            <div style="font-weight: 600; color: #0F172A;">${alum.name}</div>
            <div style="color: #475569;">${alum.companyName} · ${alum.city}</div>
          </div>`,
          { direction: "top", className: "meridian-map-tooltip" }
        );

        circle.on("click", () => onSelectAlumni(alum.id));
        circle.addTo(alumniLayer);
      });
    }
  }, [
    cityClusters,
    stateClusters,
    filteredAlumni,
    activeCityFilter,
    activeStateFilter,
    focusCityFromSearch,
    currentZoom,
    selectedAlumniId,
    mapMode,
    onSelectCity,
    onSelectState,
    onSelectAlumni,
  ]);

  const allocatedTeamLegend = useMemo(() => {
    const counts = new Map<string, string[]>();
    stateAllocations.forEach((s) => {
      if (s.primaryOwner) {
        counts.set(s.primaryOwner, [...(counts.get(s.primaryOwner) || []), s.state]);
      }
    });
    return EVENT_CONFIG.team
      .filter((m) => counts.has(m.name))
      .map((m) => ({
        name: m.name,
        initials: m.name
          .split(" ")
          .map((w) => w[0])
          .join("")
          .slice(0, 2),
        color: m.color,
        states: counts.get(m.name) || [],
      }));
  }, [stateAllocations]);

  const inspectedStateName =
    activeStateFilter !== "ALL"
      ? activeStateFilter
      : activeCityFilter !== "ALL"
      ? allAlumni.find((a) => a.city.toLowerCase() === activeCityFilter.toLowerCase())?.state ||
        null
      : null;

  const inspectedSummary = useMemo(() => {
    if (!inspectedStateName) return null;
    const alloc = stateOwnerMap.get(inspectedStateName.toLowerCase());
    const subset = allAlumni.filter(
      (a) =>
        a.state.toLowerCase() === inspectedStateName.toLowerCase() &&
        (activeCityFilter === "ALL" ||
          a.city.toLowerCase() === activeCityFilter.toLowerCase())
    );
    return {
      label:
        activeCityFilter !== "ALL"
          ? `${activeCityFilter}, ${inspectedStateName}`
          : inspectedStateName,
      stateName: inspectedStateName,
      owner: alloc?.primaryOwner || "Unassigned",
      total: subset.length,
      collected: subset.reduce((s, a) => s + a.amountReceived, 0),
    };
  }, [inspectedStateName, activeCityFilter, allAlumni, stateOwnerMap]);

  const handleReset = () => {
    suppressNextMoveRef.current = true;
    onResetMap();
    if (mapRef.current) {
      if (mapMode === "INDIA") {
        mapRef.current.flyTo([22.4, 79.8], 5, { duration: 0.55 });
      } else {
        mapRef.current.flyTo([22, 18], 2, { duration: 0.55 });
      }
    }
  };

  return (
    <div className="relative w-full h-full bg-[#E5E3DF] rounded-xl border border-slate-200 overflow-hidden">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Loading skeleton — shown until first tiles arrive */}
      {!mapReady && (
        <div className="absolute inset-0 z-[500] bg-[#E5E3DF] flex flex-col items-center justify-center gap-3 pointer-events-none">
          <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-[#F97316] animate-spin" />
          <span className="text-xs font-medium text-slate-500">Loading map…</span>
        </div>
      )}

      {/* Top-Left Switcher */}
      <div className="absolute top-3 left-3 z-[400] flex items-center gap-2">
        <div className="bg-white border border-slate-200 rounded-full p-1 shadow-sm flex items-center gap-1">
          <button
            onClick={() => setMapMode("INDIA")}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              mapMode === "INDIA"
                ? "bg-[#F97316] text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <MapIcon size={12} />
            <span>India</span>
          </button>
          <button
            onClick={() => setMapMode("WORLD")}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              mapMode === "WORLD"
                ? "bg-[#F97316] text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Globe size={12} />
            <span>Global</span>
          </button>
        </div>

        {(activeCityFilter !== "ALL" ||
          activeStateFilter !== "ALL" ||
          viewportFilterActive ||
          currentZoom > 5.5) && (
          <button
            onClick={handleReset}
            className="bg-[#F97316] hover:bg-[#EA580C] text-white rounded-full px-3 py-1.5 shadow-sm text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Top-Right Team Filter Pill */}
      {mapMode === "INDIA" && (
        <div className="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2">
          <div className="bg-white border border-slate-200 rounded-full px-3 py-1.5 shadow-sm flex items-center gap-2">
            <button
              onClick={() => setTeamDockExpanded((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-slate-900"
            >
              <Users size={13} />
              <span>Team Owners</span>
            </button>

            <div className="flex items-center -space-x-1">
              {allocatedTeamLegend.slice(0, 6).map((t) => {
                const isSelected = activeTeamMemberFilter === t.name;
                return (
                  <button
                    key={t.name}
                    onClick={() => onSelectTeamOwner(isSelected ? "ALL" : t.name)}
                    title={`${t.name} (${t.states.join(", ")})`}
                    className={`w-6 h-6 rounded-full text-[10px] font-semibold text-white flex items-center justify-center border-2 transition-transform hover:scale-110 ${
                      isSelected ? "border-[#F97316] ring-2 ring-[#F97316]/30 scale-110 z-10" : "border-white"
                    }`}
                    style={{ backgroundColor: t.color }}
                  >
                    {t.initials}
                  </button>
                );
              })}
            </div>
          </div>

          {teamDockExpanded && (
            <div className="w-[230px] bg-white border border-slate-200 rounded-xl shadow-lg p-3 space-y-1.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-900">Team Owners</span>
                {activeTeamMemberFilter !== "ALL" && (
                  <button
                    onClick={() => onSelectTeamOwner("ALL")}
                    className="text-xs font-semibold text-[#F97316]"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="max-h-[200px] overflow-y-auto space-y-1">
                {allocatedTeamLegend.map((item) => {
                  const selected = activeTeamMemberFilter === item.name;
                  return (
                    <button
                      key={item.name}
                      onClick={() => onSelectTeamOwner(selected ? "ALL" : item.name)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                        selected
                          ? "bg-[#F97316] text-white font-semibold"
                          : "hover:bg-slate-100 text-slate-800"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: selected ? "#FFFFFF" : item.color }}
                        />
                        <span className="truncate">{item.name}</span>
                      </span>
                      <span className="text-[11px] tabular-nums">{item.states.length}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom-Left Active Region Summary */}
      {inspectedSummary && (
        <div className="absolute bottom-3.5 left-3 z-[400] bg-white border border-slate-200 rounded-xl shadow-lg px-4 py-3 text-xs flex items-center gap-4 max-w-[92%]">
          <div>
            <div className="font-semibold text-sm text-slate-900">{inspectedSummary.label}</div>
            <div className="text-xs text-slate-600 mt-0.5">{inspectedSummary.owner}</div>
          </div>

          <div className="h-7 w-px bg-slate-200" />

          <div className="flex items-center gap-3 tabular-nums">
            <div>
              <div className="text-xs text-slate-500">Alumni</div>
              <div className="font-semibold text-slate-900">{inspectedSummary.total}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Paid</div>
              <div className="font-semibold text-emerald-700">
                {formatINR(inspectedSummary.collected, true)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              onClick={() => onOpenAllocationModal(inspectedSummary.stateName)}
              className="px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs"
            >
              Reassign
            </button>
            <button
              onClick={handleReset}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              aria-label="Clear selection"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
