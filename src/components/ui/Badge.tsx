import React from "react";
import { DataProvenance } from "@/lib/types";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "amber" | "green" | "red" | "blue" | "grey" | "purple" | "teal";
  className?: string;
}

// Restrained, meaningful status pills — avoid rainbow colors on normal data fields
export function Badge({ children, variant = "grey", className = "" }: BadgeProps) {
  const variantStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    teal: "bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/25",
    green: "bg-[#15803D]/10 text-[#15803D] border-[#15803D]/25",
    amber: "bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25",
    red: "bg-[#B91C1C]/10 text-[#B91C1C] border-[#B91C1C]/25",
    blue: "bg-[#1E4E79]/10 text-[#1E4E79] border-[#1E4E79]/25",
    purple: "bg-[#475569]/10 text-[#475569] border-[#475569]/20",
    grey: "bg-[#EFECE4] text-[#475569] border-[#E0DDD4]",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border tabular-nums whitespace-nowrap ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StrategyBadge({ strategyId, name }: { strategyId: string; name?: string }) {
  const map: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
    "STR-001": { label: "STR-1 · Referral Engine", variant: "teal" },
    "STR-002": { label: "STR-2 · Cash-First", variant: "green" },
    "STR-003": { label: "STR-3 · Renewal", variant: "blue" },
    "STR-004": { label: "STR-4 · Rate-Card", variant: "grey" },
    "STR-005": { label: "STR-5 · Inbound Feeder", variant: "amber" },
  };

  const item = map[strategyId] || { label: strategyId, variant: "grey" };
  return <Badge variant={item.variant}>{name || item.label}</Badge>;
}

export function ProvenanceBadge({ provenance }: { provenance: DataProvenance }) {
  const map: Record<DataProvenance, { label: string; variant: BadgeProps["variant"] }> = {
    VERIFIED: { label: "Verified", variant: "green" },
    SYNTHETIC: { label: "Dataset", variant: "grey" },
    ASSUMPTION: { label: "Assumption", variant: "amber" },
    SIMULATED: { label: "Demo / Simulated", variant: "amber" },
    UNAVAILABLE: { label: "Unavailable", variant: "red" },
  };

  const item = map[provenance] || { label: provenance, variant: "grey" };
  return (
    <Badge variant={item.variant} className="text-[10px] py-0 px-1.5">
      {item.label}
    </Badge>
  );
}
