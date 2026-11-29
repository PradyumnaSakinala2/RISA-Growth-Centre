import React from "react";
import {
  LayoutDashboard,
  MapPin,
  Building2,
  Briefcase,
  Landmark,
  Bot,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { MeridianLockup, MeridianMark } from "@/components/ui/MeridianLogo";

interface NavItem {
  id: string;
  number: string;
  label: string;
  icon: React.ElementType;
  badge?: number | string;
}

export function Sidebar() {
  const { currentWorkspace, setCurrentWorkspace, opportunities, tasks, alumni } = useStore();
  const [collapsed, setCollapsed] = React.useState(false);

  const openDealsCount = opportunities.filter((o) => o.status === "OPEN").length;
  const pendingTasksCount = tasks.filter((t) => t.status !== "COMPLETED").length;

  const navItems: NavItem[] = [
    {
      id: "COMMAND_CENTER",
      number: "01",
      label: "Command Center",
      icon: LayoutDashboard,
    },
    {
      id: "ALUMNI_NETWORK",
      number: "02",
      label: "Alumni Network",
      icon: MapPin,
      badge: alumni.length,
    },
    {
      id: "SPONSOR_INTELLIGENCE",
      number: "03",
      label: "Sponsor Intelligence",
      icon: Building2,
    },
    {
      id: "DEAL_ROOM",
      number: "04",
      label: "Deal Room & Partnerships",
      icon: Briefcase,
      badge: openDealsCount,
    },
    {
      id: "FINANCE_TEAM_OPS",
      number: "05",
      label: "Finance & Team Operations",
      icon: Landmark,
      badge: pendingTasksCount,
    },
    {
      id: "RISA_AI_INTELLIGENCE",
      number: "06",
      label: "Meridian AI Copilot",
      icon: Bot,
    },
  ];

  return (
    <aside
      className={`bg-bg-sidebar text-white flex flex-col justify-between transition-all duration-150 select-none shrink-0 ${
        collapsed ? "w-[60px]" : "w-[232px]"
      }`}
    >
      {/* Workspace Menu */}
      <div className="py-3">
        <div className="px-3 pb-2.5 mb-1.5 border-b border-white/10 flex items-center justify-between">
          {!collapsed ? (
            <MeridianLockup theme="dark" compact />
          ) : (
            <MeridianMark size={24} theme="dark" className="mx-auto" />
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 hover:bg-white/10 text-slate-400 hover:text-white rounded transition-colors shrink-0"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>
        {!collapsed && (
          <div className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Workspaces
          </div>
        )}

        <nav className="mt-1.5 space-y-0.5 px-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentWorkspace === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setCurrentWorkspace(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-left transition-colors relative group ${
                  isActive
                    ? "bg-[#0F766E] text-white font-semibold"
                    : "text-slate-300 hover:text-white hover:bg-white/10"
                }`}
                title={collapsed ? `${item.number} ${item.label}` : undefined}
              >
                <Icon
                  size={16}
                  className={isActive ? "text-white shrink-0" : "text-slate-400 group-hover:text-white shrink-0"}
                />
                {!collapsed && (
                  <div className="flex items-center justify-between flex-1 overflow-hidden">
                    <span className="truncate text-[13px] tracking-tight">
                      <span className={`text-[11px] mr-1.5 tabular-nums ${isActive ? "text-teal-100" : "text-slate-500"}`}>
                        {item.number}
                      </span>
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded tabular-nums font-medium ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-slate-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Event Context Footer */}
      {!collapsed && (
        <div className="p-3.5 border-t border-white/10 bg-black/20 text-xs text-slate-300 space-y-1.5">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Event</span>
            <span className="text-white font-semibold">CampusFest ’25</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">City · Footfall</span>
            <span className="tabular-nums">BLR · 45,000</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Window</span>
            <span className="tabular-nums">16 Weeks (T-28)</span>
          </div>
        </div>
      )}
    </aside>
  );
}
