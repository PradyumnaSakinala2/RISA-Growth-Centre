import React from "react";
import {
  TrendingUp,
  BarChart2,
  PieChart,
  Target,
  ArrowRight,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge } from "../ui/Badge";

export function GrowthAnalytics() {
  const { strategies, opportunities, campaigns, setSelectedRecord } = useStore();

  // Cohort comparison data
  const cohortData = [
    {
      cohort: "Relationship-led",
      attempts: 48,
      opps: 25,
      wins: 24,
      signedValue: 20.0,
      openPipe: 0,
      lostValue: 0.3,
      conversionRate: 96.0,
      color: "#E6A444",
    },
    {
      cohort: "Cold outbound",
      attempts: 278,
      opps: 23,
      wins: 0,
      signedValue: 0.0,
      openPipe: 10.2,
      lostValue: 5.8,
      conversionRate: 0.0,
      color: "#D85C5C",
    },
    {
      cohort: "Reactivation",
      attempts: 44,
      opps: 10,
      wins: 0,
      signedValue: 0.0,
      openPipe: 4.2,
      lostValue: 2.5,
      conversionRate: 0.0,
      color: "#639DCE",
    },
  ];

  // Strategy comparison
  const strategyComparison = strategies.map((s) => ({
    name: s.id,
    fullName: s.name,
    target: s.revenueTarget,
    signed: s.actualSignedValue,
    pipeline: s.pipelineValue,
    priority: s.priorityScore,
    type: s.type,
  }));

  // ACV Breakdown by Deal Size Bands
  const dealBands = [
    { band: "< ₹0.5L", count: 12, value: 3.6 },
    { band: "₹0.5L - ₹1.0L", count: 8, value: 6.4 },
    { band: "₹1.0L - ₹2.5L", count: 5, value: 8.5 },
    { band: "≥ ₹2.5L (Anchor)", count: 2, value: 5.5 },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-y-auto p-3 space-y-3 font-sans select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-border">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
            <span>Sponsorship Growth Analytics & Attribution</span>
            <span className="text-text-muted text-xs font-normal">|</span>
            <span className="text-accent text-xs font-normal">Cohorts, ACV & Efficiency</span>
          </h1>
          <p className="text-[11px] text-text-muted mt-0.5">
            Statistical diagnostics into acquisition channels, conversion drop-offs, and rate-card yield optimization.
          </p>
        </div>
      </div>

      {/* Row 1: Source Cohort Performance Analysis (PRD Section 3.1) */}
      <div className="risa-panel p-3">
        <div className="flex items-center justify-between pb-2 border-b border-border mb-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <span>Historical Source Cohort Performance Readout</span>
              <span className="text-[10px] text-accent font-mono lowercase bg-accent/15 px-1.5 py-0.2 rounded border border-accent/30 font-normal">
                PRD Section 3.1 Latest-State Audit
              </span>
            </h3>
            <p className="text-[10px] text-text-muted">
              Reduced to latest effective snapshot per opportunity. Relationship-led is the sole cohort with verified historical wins at reporting cutoff.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="risa-table">
            <thead>
              <tr>
                <th>Source Cohort</th>
                <th>Attempts</th>
                <th>Unique Opps</th>
                <th>Latest Confirmed Wins</th>
                <th>Confirmed Cash Value</th>
                <th>Open Pipeline</th>
                <th>Lost Value</th>
                <th>Proposal-to-Signed %</th>
              </tr>
            </thead>
            <tbody>
              {cohortData.map((c) => (
                <tr key={c.cohort}>
                  <td className="font-semibold text-text-primary">{c.cohort}</td>
                  <td className="font-mono text-text-muted">{c.attempts}</td>
                  <td className="font-mono text-text-secondary">{c.opps}</td>
                  <td className="font-mono font-bold text-success">{c.wins} deals</td>
                  <td className="font-mono font-bold text-accent">
                    {c.signedValue > 0 ? `₹${c.signedValue}L` : "₹0 (0 wins)"}
                  </td>
                  <td className="font-mono text-info">₹{c.openPipe}L</td>
                  <td className="font-mono text-danger">₹{c.lostValue}L</td>
                  <td className="font-mono font-semibold">
                    <span className={c.conversionRate > 50 ? "text-success" : "text-text-muted"}>
                      {c.conversionRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 2: Strategy Revenue Contribution & ACV Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Strategy Targets vs Actual Bar Chart (7 cols) */}
        <div className="lg:col-span-7 risa-panel p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-border mb-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Strategy Target vs Realised Pipeline
              </h4>
              <p className="text-[10px] text-text-muted">
                Modelled planning target (₹L) vs Signed Cash Value
              </p>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={strategyComparison} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 2" stroke="#E0DDD4" vertical={false} />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickFormatter={(v) => `₹${v}L`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E0DDD4", color: "#16232E", fontSize: "12px" }}
                  formatter={(value: any) => [`₹${value} Lakhs`, ""]}
                />
                <Bar dataKey="target" fill="#CBD5E1" name="Modelled Target" radius={[2, 2, 0, 0]} />
                <Bar dataKey="signed" fill="#0F766E" name="Signed Cash" radius={[2, 2, 0, 0]} />
                <Bar dataKey="pipeline" fill="#1E4E79" name="Open Pipeline" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ACV Deal Size Breakdown (5 cols) */}
        <div className="lg:col-span-5 risa-panel p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2 border-b border-border mb-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                ACV & Deal Size Concentration
              </h4>
              <p className="text-xs text-text-muted">
                Distribution across low, mid, and anchor packages
              </p>
            </div>
            <span className="tabular-nums text-accent text-xs font-bold">Median: ₹0.95L</span>
          </div>

          <div className="space-y-2">
            {dealBands.map((band) => (
              <div key={band.band} className="p-2.5 rounded bg-bg-main border border-border">
                <div className="flex justify-between items-center text-xs font-medium">
                  <span className="text-text-primary">{band.band}</span>
                  <span className="font-mono text-accent font-bold">₹{band.value} Lakhs</span>
                </div>
                <div className="flex justify-between items-center text-[10px] text-text-muted mt-1 font-mono">
                  <span>{band.count} deals closed</span>
                  <span>{((band.value / 24.0) * 100).toFixed(0)}% of total volume</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

