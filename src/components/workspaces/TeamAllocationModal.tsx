"use client";

import React, { useMemo, useState } from "react";
import { X, Check } from "lucide-react";
import { AlumniRecord, StateAllocation } from "@/lib/types";
import { EVENT_CONFIG } from "@/lib/data";
import { formatINR } from "@/lib/alumniLogic";
import { useStore } from "@/store/useStore";

interface TeamAllocationModalProps {
  open: boolean;
  preselectedState?: string | null;
  alumni: AlumniRecord[];
  stateAllocations: StateAllocation[];
  onClose: () => void;
}

const ALL_INDIAN_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export function TeamAllocationModal({
  open,
  preselectedState,
  alumni,
  stateAllocations,
  onClose,
}: TeamAllocationModalProps) {
  const { assignStateOwner } = useStore();

  const [selectedState, setSelectedState] = useState<string>(
    preselectedState || "Maharashtra"
  );
  const [selectedOwner, setSelectedOwner] = useState<string>(() => {
    const match = stateAllocations.find(
      (s) => s.state.toLowerCase() === (preselectedState || "Maharashtra").toLowerCase()
    );
    return match?.primaryOwner || "";
  });
  const [syncMode, setSyncMode] = useState<"UNASSIGNED_ONLY" | "ALL" | "NONE">(
    "UNASSIGNED_ONLY"
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const allocationLookup = useMemo(() => {
    const map = new Map<string, StateAllocation>();
    stateAllocations.forEach((s) => map.set(s.state.toLowerCase(), s));
    return map;
  }, [stateAllocations]);

  const teamColorLookup = useMemo(() => {
    const map = new Map<string, string>();
    EVENT_CONFIG.team.forEach((m) => map.set(m.name, m.color));
    return map;
  }, []);

  const stateSummaries = useMemo(() => {
    return ALL_INDIAN_STATES.map((stateName) => {
      const alloc = allocationLookup.get(stateName.toLowerCase());
      const records = alumni.filter(
        (a) => a.country === "India" && a.state.toLowerCase() === stateName.toLowerCase()
      );
      const unassigned = records.filter((a) => !a.assignedTo).length;
      const collected = records.reduce((s, a) => s + a.amountReceived, 0);
      return {
        state: stateName,
        owner: alloc?.primaryOwner || "",
        color: alloc?.primaryOwner
          ? teamColorLookup.get(alloc.primaryOwner) || "#0F766E"
          : "#CBD5E1",
        totalAlumni: records.length,
        unassigned,
        collected,
      };
    });
  }, [allocationLookup, alumni, teamColorLookup]);

  if (!open) return null;

  const handleSelectRow = (stateName: string, currentOwner: string) => {
    setSelectedState(stateName);
    setSelectedOwner(currentOwner);
    setSavedNotice(null);
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    assignStateOwner(selectedState, selectedOwner, [], syncMode);
    setSavedNotice(`Saved: ${selectedState} → ${selectedOwner || "Unassigned"}`);
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/35 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[820px] max-h-[82vh] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Team Allocation</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Split */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* State Table */}
          <div className="md:col-span-7 border-b md:border-b-0 md:border-r border-slate-200 overflow-y-auto bg-white">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">State</th>
                  <th className="py-2.5 px-3 font-semibold">Owner</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Alumni</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stateSummaries.map((row) => {
                  const isActive = row.state.toLowerCase() === selectedState.toLowerCase();
                  return (
                    <tr
                      key={row.state}
                      onClick={() => handleSelectRow(row.state, row.owner)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? "bg-orange-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-2 px-3 font-medium text-slate-900 flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span>{row.state}</span>
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {row.owner || "Unassigned"}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-slate-600">
                        {row.totalAlumni}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-medium text-emerald-700">
                        {formatINR(row.collected, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Assignment Editor */}
          <form onSubmit={handleApply} className="md:col-span-5 p-5 space-y-4 bg-white overflow-y-auto">
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                State
              </label>
              <select
                value={selectedState}
                onChange={(e) => {
                  const next = e.target.value;
                  setSelectedState(next);
                  const found = allocationLookup.get(next.toLowerCase());
                  setSelectedOwner(found?.primaryOwner || "");
                }}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-900"
              >
                {ALL_INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Team Owner
              </label>
              <select
                value={selectedOwner}
                onChange={(e) => setSelectedOwner(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-900"
              >
                <option value="">Unassigned</option>
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                Assignment Rule
              </label>
              <div className="space-y-1.5 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="syncMode"
                    checked={syncMode === "UNASSIGNED_ONLY"}
                    onChange={() => setSyncMode("UNASSIGNED_ONLY")}
                    className="accent-[#F97316]"
                  />
                  <span>Unassigned only</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="syncMode"
                    checked={syncMode === "ALL"}
                    onChange={() => setSyncMode("ALL")}
                    className="accent-[#F97316]"
                  />
                  <span>All in state</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="syncMode"
                    checked={syncMode === "NONE"}
                    onChange={() => setSyncMode("NONE")}
                    className="accent-[#F97316]"
                  />
                  <span>Map only</span>
                </label>
              </div>
            </div>

            {savedNotice && (
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-1.5">
                <Check size={14} className="shrink-0" />
                <span>{savedNotice}</span>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Done
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Apply
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
