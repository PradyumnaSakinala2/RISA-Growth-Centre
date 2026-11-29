import React from "react";
import { useStore } from "@/store/useStore";
import { ShieldCheck, Database, Calendar } from "lucide-react";

export function StatusStrip() {
  const {
    currentWorkspace,
    strategyFilter,
    opportunities,
    brands,
    alumni,
    festivalSettings,
    cloudSyncStatus,
    cloudBackendLabel,
  } = useStore();

  const workspaceLabels: Record<string, string> = {
    COMMAND_CENTER: "01 · Home",
    ALUMNI_NETWORK: "02 · Alumni Network",
    SPONSOR_INTELLIGENCE: "03 · Sponsor Intelligence",
    DEAL_ROOM: "04 · Deal Room & Partnerships",
    FINANCE_TEAM_OPS: "05 · Finance & Team Operations",
    RISA_AI_INTELLIGENCE: "06 · Meridian AI Copilot",
  };

  return (
    <footer className="h-7 border-t border-border bg-bg-panel px-4 flex items-center justify-between text-xs text-text-muted select-none z-30">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-text-primary font-medium">
          <span className="w-2 h-2 rounded-full bg-success" />
          <span>{workspaceLabels[currentWorkspace] || currentWorkspace}</span>
        </div>

        <div className="h-3.5 w-px bg-border" />

        <div className="flex items-center gap-1.5">
          <span>Filter:</span>
          <span className="text-text-primary font-medium">{strategyFilter}</span>
        </div>

        <div className="h-3.5 w-px bg-border hidden sm:block" />

        <div className="hidden sm:flex items-center gap-1.5 tabular-nums">
          <span>Records:</span>
          <span className="text-text-primary font-medium">
            {opportunities.length} Opps · {brands.length} Companies · {alumni.length} Alumni
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4 tabular-nums">
        <div className="hidden md:flex items-center gap-1.5 text-text-secondary">
          <Calendar size={12} className="text-accent" />
          <span>Festival: 2025-03-28 (T-28)</span>
        </div>

        <div className="h-3.5 w-px bg-border hidden md:block" />

        <div className="flex items-center gap-1.5 text-text-secondary">
          <Database size={12} className="text-info" />
          <span>{festivalSettings.festivalName}</span>
        </div>

        <div className="h-3.5 w-px bg-border hidden sm:block" />

        <div
          className={`hidden sm:flex items-center gap-1 font-medium ${
            cloudSyncStatus === "syncing" ? "text-[#EA580C]" : "text-success"
          }`}
          title={cloudBackendLabel}
        >
          <ShieldCheck size={12} />
          <span>
            {cloudSyncStatus === "syncing"
              ? "Saving..."
              : cloudSyncStatus === "cloud"
              ? "Cloud Synced"
              : cloudSyncStatus === "server"
              ? "Saved on Server"
              : "Synced"}
          </span>
        </div>
      </div>
    </footer>
  );
}
