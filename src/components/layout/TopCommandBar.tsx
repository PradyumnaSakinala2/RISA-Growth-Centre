"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Bell,
  Compass,
  Handshake,
  Home,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { MeridianLockup } from "@/components/ui/MeridianLogo";

const NAV_LINKS = [
  { id: "COMMAND_CENTER", label: "Home", icon: Home },
  { id: "ALUMNI_NETWORK", label: "Alumni Network", icon: Users },
  { id: "SPONSOR_INTELLIGENCE", label: "Sponsors", icon: Compass },
  { id: "DEAL_ROOM", label: "Partnerships", icon: Handshake },
  { id: "FINANCE_TEAM_OPS", label: "Finance & Team", icon: Wallet },
  { id: "RISA_AI_INTELLIGENCE", label: "Meridian AI", icon: Sparkles },
];

export function TopCommandBar() {
  const {
    currentWorkspace,
    setCurrentWorkspace,
    opportunities,
    tasks,
    aiActions,
    permissions,
    setSelectedRecord,
    setCommandPaletteOpen,
  } = useStore();

  const [notifOpen, setNotifOpen] = useState(false);

  const highRiskOpps = opportunities.filter(
    (o) => o.status === "OPEN" && o.riskStatus === "HIGH_RISK"
  );
  const overdueTasks = tasks.filter(
    (t) => t.status !== "COMPLETED" && t.dueDate < "2025-02-27"
  );
  const pendingApprovals = aiActions.filter((a) => a.status === "PENDING_APPROVAL");
  const pendingPermissions = permissions.filter(
    (p) => p.status !== "Approved" && p.status !== "Not Applicable"
  );
  const totalNotifications =
    highRiskOpps.length + overdueTasks.length + pendingApprovals.length;

  return (
    <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-5 gap-4 select-none sticky top-0 z-40 shrink-0">
      {/* Left: MERIDIAN Logo (Always returns cleanly to Home) */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => {
            setSelectedRecord(null);
            setCommandPaletteOpen(false);
            setNotifOpen(false);
            setCurrentWorkspace("COMMAND_CENTER");
            if (typeof window !== "undefined") {
              window.dispatchEvent(new Event("meridian-navigate-home"));
            }
          }}
          title="MERIDIAN Home"
          aria-label="Go to MERIDIAN Home"
          className="shrink-0 focus:outline-none cursor-pointer hover:opacity-85 transition-opacity"
        >
          <MeridianLockup theme="light" compact />
        </button>
      </div>

      {/* Center: Centered Horizontal Primary Navigation (Icon on Top, Name Below) */}
      <nav className="hidden md:flex flex-1 items-center justify-center gap-1 lg:gap-2 overflow-x-auto px-2">
        {NAV_LINKS.map((link) => {
          const isActive = currentWorkspace === link.id;
          const Icon = link.icon;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => setCurrentWorkspace(link.id)}
              className={`relative px-3.5 py-1.5 rounded-xl whitespace-nowrap flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                isActive
                  ? "bg-orange-50 text-[#EA580C] font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium"
              }`}
            >
              <Icon
                size={16}
                className={isActive ? "text-[#EA580C] shrink-0" : "text-slate-500 shrink-0"}
              />
              <span className="text-[11.5px] leading-none">{link.label}</span>
              {isActive && (
                <span className="absolute left-3 right-3 -bottom-[6px] h-[2px] bg-[#F97316] rounded-full transition-all duration-200" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Mobile Selector, Notifications Bell & User Profile */}
      <div className="flex items-center gap-2.5 shrink-0 relative">
        {/* Mobile/Tablet Workspace Selector */}
        <select
          value={currentWorkspace}
          onChange={(e) => setCurrentWorkspace(e.target.value)}
          className="md:hidden h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800"
        >
          {NAV_LINKS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>

        {/* Notifications Bell (Strict Orange Badge) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="relative p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg border border-transparent hover:border-slate-200 transition-colors duration-150"
            title="Operational Notifications"
          >
            <Bell size={16} />
            {totalNotifications > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F97316] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {totalNotifications}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden animate-fadein">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">
                  Alerts ({totalNotifications})
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                {overdueTasks.slice(0, 4).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedRecord({ type: "TASK", id: t.id });
                      setNotifOpen(false);
                    }}
                    className="w-full p-2.5 hover:bg-orange-50/40 text-left"
                  >
                    <div className="flex items-center justify-between text-[#EA580C] font-semibold">
                      <span className="flex items-center gap-1">
                        <AlertCircle size={11} /> Overdue Task
                      </span>
                      <span className="tabular-nums">{t.dueDate}</span>
                    </div>
                    <div className="text-slate-900 font-medium mt-0.5 truncate">{t.title}</div>
                  </button>
                ))}
                {highRiskOpps.slice(0, 3).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setSelectedRecord({ type: "OPPORTUNITY", id: o.id });
                      setNotifOpen(false);
                    }}
                    className="w-full p-2.5 hover:bg-orange-50/40 text-left"
                  >
                    <div className="flex items-center justify-between text-[#EA580C] font-semibold">
                      <span>Deal Needs Review</span>
                      <span className="tabular-nums">₹{o.cashValue}L</span>
                    </div>
                    <div className="text-slate-900 font-medium mt-0.5 truncate">{o.brandName}</div>
                  </button>
                ))}
                {pendingPermissions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentWorkspace("COMMAND_CENTER", { perm: "1" });
                      setNotifOpen(false);
                    }}
                    className="w-full p-2.5 hover:bg-orange-50/40 text-left"
                  >
                    <div className="text-[#EA580C] font-semibold">
                      {pendingPermissions.length} Permissions Pending
                    </div>
                    <div className="text-slate-600 mt-0.5">
                      Next deadline: {pendingPermissions[0]?.name}
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div
          className="w-8 h-8 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center font-bold text-xs text-[#EA580C]"
          title="Pradyumna Sakinala (Lead)"
        >
          P
        </div>
      </div>
    </header>
  );
}
