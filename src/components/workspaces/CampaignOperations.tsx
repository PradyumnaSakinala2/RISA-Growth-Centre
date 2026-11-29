import React, { useState } from "react";
import {
  Megaphone,
  Search,
  Filter,
  Plus,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Calendar,
  DollarSign,
  ArrowRight,
  Layers,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge, ProvenanceBadge } from "../ui/Badge";
import { Modal } from "../ui/Modal";

export function CampaignOperations() {
  const {
    campaigns,
    strategies,
    createCampaign,
    setSelectedRecord,
    strategyFilter,
  } = useStore();

  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("ALL");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Form State
  const [newName, setNewName] = useState("");
  const [newObjective, setNewObjective] = useState("");
  const [newStrategy, setNewStrategy] = useState("STR-001");
  const [newCohort, setNewCohort] = useState<"Relationship-led" | "Cold outbound" | "Reactivation">("Relationship-led");
  const [newChannel, setNewChannel] = useState("Direct Introductions");
  const [newOwner, setNewOwner] = useState("Ananya Sharma");
  const [newBudget, setNewBudget] = useState(0.5);
  const [newHypothesis, setNewHypothesis] = useState("");

  const filteredCampaigns = campaigns.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.objective.toLowerCase().includes(search.toLowerCase()) ||
      c.channel.toLowerCase().includes(search.toLowerCase());

    const matchesCohort = cohortFilter === "ALL" || c.sourceCohort === cohortFilter;
    const matchesStrat = strategyFilter === "ALL" || c.primaryStrategyId === strategyFilter;

    return matchesSearch && matchesCohort && matchesStrat;
  });

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;

    createCampaign({
      name: newName,
      objective: newObjective,
      primaryStrategyId: newStrategy,
      sourceCohort: newCohort,
      channel: newChannel,
      segment: "Target College Festival Sponsors",
      owner: newOwner,
      budget: newBudget,
      actualSpend: 0.0,
      startDate: new Date().toISOString().split("T")[0],
      endDate: "2025-03-25",
      status: "ACTIVE",
      hypothesis: newHypothesis || "Targeted outreach will generate qualified leads within 10 days.",
      leadingKpi: "Qualified leads per week",
      guardrailKpi: "CAC & relationship quality",
      targetLeads: 50,
      actualLeads: 0,
      qualifiedLeads: 0,
      opportunitiesGenerated: 0,
      pipelineInfluenced: 0,
      revenueAttributed: 0,
      provenance: "SYNTHETIC",
    });

    setIsCreateModalOpen(false);
    setNewName("");
    setNewObjective("");
    setNewHypothesis("");
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3 font-sans select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-border">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
            <span>Campaign Operations & Growth Experiments</span>
            <span className="text-text-muted text-xs font-normal">|</span>
            <span className="text-accent text-xs font-normal">Sourcing Cohorts & Budgets</span>
          </h1>
          <p className="text-[11px] text-text-muted mt-0.5">
            Operational marketing campaigns connecting sponsorship acquisition motions to measurable pipeline outcomes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 bg-accent text-white font-semibold px-3 py-1.5 rounded text-xs hover:bg-accent-hover transition-colors"
          >
            <Plus size={13} strokeWidth={2.5} />
            <span>Launch Campaign</span>
          </button>
        </div>
      </div>

      {/* Filter Strip */}
      <div className="p-2.5 border border-border bg-bg-panel rounded flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-1">
          <div className="flex items-center gap-1.5 bg-bg-panel border border-border rounded px-2.5 py-1 w-64">
            <Search size={12} className="text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaigns, channels, objectives…"
              className="bg-transparent border-none text-xs text-text-primary placeholder:text-text-muted focus:outline-none w-full"
            />
          </div>

          <div className="flex items-center gap-1.5 text-text-muted text-[11px]">
            <Filter size={11} />
            <span>Source Cohort:</span>
            <select
              value={cohortFilter}
              onChange={(e) => setCohortFilter(e.target.value)}
              className="bg-bg-panel border border-border text-text-primary rounded px-2 py-0.5 text-xs focus:outline-none"
            >
              <option value="ALL">All Cohorts</option>
              <option value="Relationship-led">Relationship-led (Warm supply)</option>
              <option value="Cold outbound">Cold outbound (Feeder)</option>
              <option value="Reactivation">Reactivation (Past sponsors)</option>
            </select>
          </div>
        </div>

        <div className="text-[11px] font-mono text-text-muted">
          Showing <span className="text-accent font-bold">{filteredCampaigns.length}</span> active campaigns
        </div>
      </div>

      {/* Campaign Cards Grid */}
      <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredCampaigns.map((camp) => (
          <div
            key={camp.id}
            onClick={() => setSelectedRecord({ type: "CAMPAIGN", id: camp.id })}
            className="risa-panel p-3 flex flex-col justify-between hover:border-accent/50 cursor-pointer transition-all shadow-sm space-y-2 group"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-accent font-bold">{camp.id}</span>
                <Badge variant={camp.status === "ACTIVE" ? "green" : "grey"}>{camp.status}</Badge>
              </div>

              <h3 className="font-bold text-xs text-text-primary group-hover:text-accent mt-1">
                {camp.name}
              </h3>
              <p className="text-[11px] text-text-muted mt-0.5 line-clamp-2">{camp.objective}</p>
            </div>

            {/* Metrics Grid */}
            <div className="p-2.5 rounded bg-bg-main border border-border space-y-1 tabular-nums text-xs">
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Cohort:</span>
                <span className="text-text-primary font-semibold">{camp.sourceCohort}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Budget vs Spend:</span>
                <span className="text-accent font-bold">₹{camp.actualSpend}L / ₹{camp.budget}L</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Leads / Qualified:</span>
                <span className="text-text-primary">{camp.actualLeads} / {camp.qualifiedLeads}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Pipeline Influenced:</span>
                <span className="text-success font-bold">₹{camp.pipelineInfluenced}L</span>
              </div>
            </div>

            {/* Experiment Logic */}
            <div className="p-2 rounded bg-bg-panel/60 border border-border/40 text-[10px] space-y-1">
              <span className="text-text-muted font-bold uppercase tracking-wider block">Decision Rule</span>
              <p className="text-text-secondary italic line-clamp-2">"{camp.hypothesis}"</p>
            </div>

            <div className="flex items-center justify-between text-[10px] text-text-muted pt-1 border-t border-border/40">
              <StrategyBadge strategyId={camp.primaryStrategyId} />
              <span>Owner: {camp.owner}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Launch Campaign Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Launch Growth Campaign"
        subtitle="Define an acquisition campaign with hypotheses, source cohort, and budget."
      >
        <form onSubmit={handleCreateCampaign} className="space-y-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Campaign Title</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. National FMCG Sampling Brand Outreach"
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Campaign Objective</label>
            <input
              type="text"
              required
              value={newObjective}
              onChange={(e) => setNewObjective(e.target.value)}
              placeholder="e.g. Secure 5 experiential sampling partners for food festival"
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Source Cohort</label>
              <select
                value={newCohort}
                onChange={(e) => setNewCohort(e.target.value as any)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              >
                <option value="Relationship-led">Relationship-led (Warm supply)</option>
                <option value="Cold outbound">Cold outbound (Feeder)</option>
                <option value="Reactivation">Reactivation (Past sponsors)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Strategy Supported</label>
              <select
                value={newStrategy}
                onChange={(e) => setNewStrategy(e.target.value)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}: {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Allocated Budget (₹L)</label>
              <input
                type="number"
                step="0.1"
                value={newBudget}
                onChange={(e) => setNewBudget(Number(e.target.value))}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Campaign Owner</label>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Experimental Hypothesis</label>
            <textarea
              rows={2}
              value={newHypothesis}
              onChange={(e) => setNewHypothesis(e.target.value)}
              placeholder="What assumption is being tested? What threshold triggers scale vs stop?"
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-border">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-3 py-1.5 bg-bg-panel hover:bg-bg-secondary text-text-secondary rounded border border-border"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 bg-accent hover:bg-accent-hover text-white font-semibold rounded"
            >
              Launch Campaign
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

