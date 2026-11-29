import React, { useState } from "react";
import {
  X,
  Maximize2,
  Minimize2,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  UserPlus,
  MapPin,
  Building2,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge, ProvenanceBadge } from "../ui/Badge";
import { EVENT_CONFIG } from "@/lib/data";

export function RightContextDrawer() {
  const {
    selectedRecord,
    setSelectedRecord,
    rightPanelExpanded,
    setRightPanelExpanded,
    brands,
    opportunities,
    campaigns,
    tasks,
    strategies,
    alumni,
    updateOpportunityStage,
    updateTaskStatus,
    reassignTask,
    createTask,
    navigateToAlumni,
    navigateToBrandIntelligence,
    navigateToBrandCRM,
  } = useStore();

  const [quickTaskTitle, setQuickTaskTitle] = useState("");
  const [quickTaskDue, setQuickTaskDue] = useState("2025-03-04");

  if (!selectedRecord) return null;

  const { type, id } = selectedRecord;

  const brand = type === "BRAND" ? brands.find((b) => b.id === id) : null;
  const opp = type === "OPPORTUNITY" ? opportunities.find((o) => o.id === id) : null;
  const campaign = type === "CAMPAIGN" ? campaigns.find((c) => c.id === id) : null;
  const task = type === "TASK" ? tasks.find((t) => t.id === id) : null;
  const strategy = type === "STRATEGY" ? strategies.find((s) => s.id === id) : null;
  const alum = type === "ALUMNI" ? alumni.find((a) => a.id === id) : null;
  const teamMember = type === "TEAM_MEMBER" ? EVENT_CONFIG.team.find((m) => m.name === id || m.id === id) : null;

  const resolvedBrand = opp && !brand ? brands.find((b) => b.id === opp.brandId) : brand;
  const relatedOpps = resolvedBrand ? opportunities.filter((o) => o.brandId === resolvedBrand.id) : [];

  // Team member workload details
  const memberTasks = teamMember ? tasks.filter((t) => t.assignedTo === teamMember.name) : [];
  const memberOpps = teamMember ? opportunities.filter((o) => o.owner === teamMember.name && o.status === "OPEN") : [];
  const memberAlumni = teamMember ? alumni.filter((a) => a.assignedTo === teamMember.name) : [];

  return (
    <aside
      className={`border-l border-border bg-bg-panel flex flex-col transition-all duration-200 z-30 shadow-dropdown shrink-0 ${
        rightPanelExpanded ? "w-[540px]" : "w-[400px]"
      }`}
    >
      {/* Header */}
      <div className="h-12 px-4 border-b border-border flex items-center justify-between bg-bg-main">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-bg-panel text-accent border border-border tabular-nums">
            {teamMember ? teamMember.id : id}
          </span>
          <span className="text-sm font-semibold text-text-primary truncate">
            {opp?.dealName ||
              resolvedBrand?.name ||
              campaign?.name ||
              task?.title ||
              strategy?.name ||
              alum?.name ||
              teamMember?.name ||
              "Details"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setRightPanelExpanded(!rightPanelExpanded)}
            className="p-1.5 text-text-muted hover:text-text-primary rounded hover:bg-bg-secondary transition-colors"
            title={rightPanelExpanded ? "Collapse" : "Expand"}
          >
            {rightPanelExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
          <button
            onClick={() => setSelectedRecord(null)}
            className="p-1.5 text-text-muted hover:text-text-primary rounded hover:bg-bg-secondary transition-colors"
            title="Close panel"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 overflow-y-auto space-y-4 text-sm flex-1">
        {/* TEAM MEMBER WORKLOAD VIEW */}
        {teamMember && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  {teamMember.pod}
                </span>
                <Badge variant="teal">{teamMember.weeklyCapacityHours}h / week</Badge>
              </div>
              <h4 className="text-base font-bold text-text-primary">{teamMember.name}</h4>
              <p className="text-xs text-text-secondary">{teamMember.role}</p>
              {teamMember.assignedCities && (
                <div className="pt-1 flex items-center gap-1.5 text-xs text-text-muted">
                  <MapPin size={12} className="text-accent" />
                  <span>Assigned Cities: {teamMember.assignedCities.join(", ")}</span>
                </div>
              )}
            </div>

            {/* Quick Assign Task to this Member */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickTaskTitle.trim()) return;
                createTask({
                  title: quickTaskTitle.trim(),
                  description: `Delegated from Team Command to ${teamMember.name}.`,
                  assignedTo: teamMember.name,
                  dueDate: quickTaskDue,
                  priority: "HIGH",
                  status: "NOT_STARTED",
                  primaryStrategyId: "STR-001",
                  provenance: "SIMULATED",
                });
                setQuickTaskTitle("");
              }}
              className="p-3 rounded-md bg-bg-main border border-border space-y-2"
            >
              <div className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                <UserPlus size={13} className="text-accent" />
                <span>Assign Work to {teamMember.name.split(" ")[0]}</span>
              </div>
              <input
                type="text"
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="Task title (e.g., Follow up with Kolkata alumni)…"
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent"
              />
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={quickTaskDue}
                  onChange={(e) => setQuickTaskDue(e.target.value)}
                  className="bg-bg-panel border border-border rounded px-2 py-1 text-xs text-text-primary tabular-nums"
                />
                <button
                  type="submit"
                  className="flex-1 bg-accent hover:bg-accent-hover text-white font-semibold py-1.5 rounded text-xs transition-colors"
                >
                  Assign Task
                </button>
              </div>
            </form>

            {/* Assigned Tasks */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Assigned Tasks ({memberTasks.length})
              </h5>
              {memberTasks.map((t) => {
                const isOverdue = t.status !== "COMPLETED" && t.dueDate < "2025-02-27";
                return (
                  <div key={t.id} className="p-2.5 rounded border border-border bg-bg-panel space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-text-primary">{t.title}</span>
                      <Badge variant={t.status === "COMPLETED" ? "green" : isOverdue ? "red" : "grey"}>
                        {isOverdue ? "Overdue" : t.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-text-muted tabular-nums">
                      <span>Due: {t.dueDate}</span>
                      {t.status !== "COMPLETED" && (
                        <button
                          onClick={() => updateTaskStatus(t.id, "COMPLETED")}
                          className="text-accent hover:underline font-medium"
                        >
                          Mark Done
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {memberTasks.length === 0 && (
                <div className="text-xs text-text-muted py-2">No tasks currently assigned.</div>
              )}
            </div>

            {/* Active Opportunities Owned */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Active Opportunities ({memberOpps.length})
              </h5>
              {memberOpps.map((o) => (
                <div
                  key={o.id}
                  onClick={() => setSelectedRecord({ type: "OPPORTUNITY", id: o.id })}
                  className="p-2.5 rounded border border-border hover:border-accent cursor-pointer flex justify-between items-center text-xs"
                >
                  <div>
                    <div className="font-semibold text-text-primary">{o.brandName}</div>
                    <div className="text-text-muted">{o.stage}</div>
                  </div>
                  <div className="font-semibold text-accent tabular-nums">₹{o.cashValue}L</div>
                </div>
              ))}
            </div>

            {/* Alumni Outreach Assigned */}
            {memberAlumni.length > 0 && (
              <div className="space-y-2">
                <h5 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Alumni Assigned ({memberAlumni.length})
                </h5>
                {memberAlumni.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => navigateToAlumni(a.id)}
                    className="p-2 rounded border border-border hover:border-accent cursor-pointer flex justify-between items-center text-xs"
                  >
                    <div>
                      <div className="font-medium text-text-primary">{a.name}</div>
                      <div className="text-text-muted">{a.companyName} · {a.city}</div>
                    </div>
                    <Badge variant="grey">{a.callingApproach}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* OPPORTUNITY VIEW */}
        {opp && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-text-muted uppercase">Contracted Cash Value</span>
                <ProvenanceBadge provenance={opp.provenance} />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-2xl font-bold text-text-primary tabular-nums">₹{opp.cashValue} Lakhs</div>
                <div className="text-xs text-text-muted tabular-nums">
                  {opp.inKindValue > 0 ? `+ ₹${opp.inKindValue}L In-Kind` : "Cash Contract"}
                </div>
              </div>

              <div className="pt-2.5 border-t border-border grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-text-muted block">Stage</span>
                  <span className="font-semibold text-text-primary">{opp.stage}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Probability</span>
                  <span className="font-semibold text-accent tabular-nums">{opp.probability}%</span>
                </div>
                <div>
                  <span className="text-text-muted block">Weighted</span>
                  <span className="font-semibold text-text-primary tabular-nums">
                    ₹{(opp.cashValue * (opp.probability / 100)).toFixed(2)}L
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-md bg-bg-main border border-border space-y-2">
              <div className="text-xs font-semibold text-text-muted uppercase">Move Deal Stage</div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    "Qualified",
                    "Conversation",
                    "Proposal",
                    "Negotiation",
                    "Signed / Confirmed",
                    "Lost / Withdrawn",
                  ] as const
                ).map((stage) => (
                  <button
                    key={stage}
                    onClick={() => updateOpportunityStage(opp.id, stage, "Updated via Inspector")}
                    className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                      opp.stage === stage
                        ? "bg-accent text-white border-accent font-semibold"
                        : "bg-bg-panel text-text-secondary border-border hover:text-text-primary hover:bg-bg-secondary"
                    }`}
                  >
                    {stage}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 p-3 rounded-md bg-bg-main border border-border text-xs">
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Acquisition Strategy</span>
                <StrategyBadge strategyId={opp.primaryStrategyId} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Owner</span>
                <span className="text-text-primary font-medium">{opp.owner}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Category</span>
                <span className="text-text-primary">{opp.sponsorshipCategory}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Target Close</span>
                <span className="text-text-primary tabular-nums">{opp.expectedCloseDate}</span>
              </div>
              {opp.alumniReferrerId && (
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">Alumni Referrer</span>
                  <button
                    onClick={() => navigateToAlumni(opp.alumniReferrerId!)}
                    className="text-accent font-medium hover:underline flex items-center gap-1"
                  >
                    {opp.alumniReferrerId} <ExternalLink size={11} />
                  </button>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Risk Status</span>
                <Badge
                  variant={
                    opp.riskStatus === "HIGH_RISK" ? "red" : opp.riskStatus === "WATCH" ? "amber" : "green"
                  }
                >
                  {opp.riskStatus}
                </Badge>
              </div>
              {opp.riskReason && (
                <div className="mt-1 p-2 rounded bg-danger-muted border border-danger/20 text-danger text-xs">
                  <AlertTriangle size={12} className="inline mr-1" />
                  {opp.riskReason}
                </div>
              )}
            </div>

            <div className="p-3 rounded-md bg-bg-main border border-border space-y-1.5 text-xs">
              <span className="font-semibold text-text-muted uppercase">Next Action</span>
              <p className="text-text-primary font-medium">{opp.nextAction}</p>
              {opp.notes && <p className="text-text-secondary pt-1 border-t border-border">{opp.notes}</p>}
            </div>

            {resolvedBrand && (
              <div className="flex gap-2">
                <button
                  onClick={() => navigateToBrandIntelligence(resolvedBrand.id)}
                  className="flex-1 py-1.5 px-3 rounded border border-border hover:bg-bg-secondary text-xs font-medium text-text-primary flex items-center justify-center gap-1.5"
                >
                  <Building2 size={13} className="text-accent" />
                  Open Intelligence
                </button>
                <button
                  onClick={() => navigateToBrandCRM(resolvedBrand.id)}
                  className="flex-1 py-1.5 px-3 rounded border border-border hover:bg-bg-secondary text-xs font-medium text-text-primary"
                >
                  Open CRM Profile
                </button>
              </div>
            )}
          </div>
        )}

        {/* BRAND VIEW */}
        {!opp && resolvedBrand && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-text-muted uppercase">Company Summary</span>
                <Badge variant={resolvedBrand.status === "CUSTOMER" ? "green" : "grey"}>
                  {resolvedBrand.status}
                </Badge>
              </div>
              <h4 className="text-base font-bold text-text-primary">{resolvedBrand.name}</h4>
              <p className="text-xs text-text-secondary">
                {resolvedBrand.industry} · {resolvedBrand.location}
              </p>
              <div className="flex items-center justify-between pt-1 text-xs tabular-nums">
                <span className="text-text-muted">
                  Fit Score: <strong className="text-accent">{resolvedBrand.fitScore}/100</strong>
                </span>
                <span className="text-text-muted">{resolvedBrand.domain}</span>
              </div>
            </div>

            <div className="p-3 rounded-md bg-bg-main border border-border space-y-2 text-xs">
              <span className="font-semibold text-text-muted uppercase">Fit Rationale</span>
              <p className="text-text-secondary">{resolvedBrand.fitRationale}</p>
              <div className="pt-1.5 flex justify-between items-center border-t border-border">
                <span className="text-text-muted">Strategy</span>
                <StrategyBadge strategyId={resolvedBrand.primaryStrategyId} />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => navigateToBrandIntelligence(resolvedBrand.id)}
                className="flex-1 py-2 px-3 rounded bg-accent hover:bg-accent-hover text-white font-semibold text-xs"
              >
                Full Intelligence Dossier
              </button>
              <button
                onClick={() => navigateToBrandCRM(resolvedBrand.id)}
                className="flex-1 py-2 px-3 rounded border border-border hover:bg-bg-secondary text-text-primary font-medium text-xs"
              >
                CRM Profile
              </button>
            </div>

            {relatedOpps.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-text-muted uppercase">
                  Opportunities ({relatedOpps.length})
                </span>
                {relatedOpps.map((o) => (
                  <div
                    key={o.id}
                    onClick={() => setSelectedRecord({ type: "OPPORTUNITY", id: o.id })}
                    className="p-2.5 rounded border border-border hover:border-accent cursor-pointer flex justify-between items-center text-xs"
                  >
                    <div>
                      <div className="font-medium text-text-primary">{o.dealName}</div>
                      <div className="text-text-muted">{o.stage}</div>
                    </div>
                    <div className="font-bold text-accent tabular-nums">₹{o.cashValue}L</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TASK VIEW */}
        {task && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-2">
              <div className="flex justify-between items-center">
                <Badge
                  variant={
                    task.priority === "CRITICAL" ? "red" : task.priority === "HIGH" ? "amber" : "grey"
                  }
                >
                  {task.priority}
                </Badge>
                <Badge variant={task.status === "COMPLETED" ? "green" : "grey"}>{task.status}</Badge>
              </div>
              <h4 className="text-sm font-bold text-text-primary">{task.title}</h4>
              <p className="text-xs text-text-secondary">{task.description}</p>
            </div>

            <div className="p-3 rounded-md bg-bg-main border border-border space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Assigned To</span>
                <select
                  value={task.assignedTo}
                  onChange={(e) => reassignTask(task.id, e.target.value)}
                  className="bg-bg-panel border border-border rounded px-2 py-1 text-xs font-medium text-text-primary"
                >
                  {EVENT_CONFIG.team.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Due Date</span>
                <span className="tabular-nums font-medium text-text-primary">{task.dueDate}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-muted">Strategy</span>
                <StrategyBadge strategyId={task.primaryStrategyId} />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => updateTaskStatus(task.id, "COMPLETED")}
                className="flex-1 bg-success hover:bg-success/90 text-white py-2 rounded font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 size={14} /> Mark Completed
              </button>
              <button
                onClick={() => updateTaskStatus(task.id, "IN_PROGRESS")}
                className="flex-1 bg-bg-panel hover:bg-bg-secondary text-text-primary py-2 rounded border border-border font-medium text-xs"
              >
                In Progress
              </button>
            </div>
          </div>
        )}

        {/* CAMPAIGN VIEW */}
        {campaign && (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-text-muted font-semibold uppercase">Campaign</span>
                <Badge variant={campaign.status === "ACTIVE" ? "green" : "grey"}>{campaign.status}</Badge>
              </div>
              <h4 className="text-sm font-bold text-text-primary">{campaign.name}</h4>
              <p className="text-text-secondary">{campaign.objective}</p>
            </div>
            <div className="p-3 rounded-md bg-bg-main border border-border space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-text-muted">Source Cohort</span>
                <span className="font-semibold">{campaign.sourceCohort}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Strategy</span>
                <StrategyBadge strategyId={campaign.primaryStrategyId} />
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Spend / Budget</span>
                <span>₹{campaign.actualSpend}L / ₹{campaign.budget}L</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Leads / Qualified</span>
                <span>{campaign.actualLeads} / {campaign.qualifiedLeads}</span>
              </div>
            </div>
          </div>
        )}

        {/* STRATEGY VIEW */}
        {strategy && (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-1.5">
              <div className="flex justify-between items-center">
                <StrategyBadge strategyId={strategy.id} />
                <Badge variant={strategy.type === "SOURCING" ? "teal" : "grey"}>{strategy.type}</Badge>
              </div>
              <h4 className="text-base font-bold text-text-primary">{strategy.name}</h4>
              <p className="text-text-secondary">{strategy.description}</p>
            </div>
            <div className="p-3 rounded-md bg-bg-main border border-border space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-text-muted">Modelled Role</span>
                <span className="font-semibold text-accent">{strategy.modelledRole}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Priority Score</span>
                <span className="font-semibold">{strategy.priorityScore} (Conf: {strategy.confidence}/5)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Responsible Owner</span>
                <span className="font-medium">{strategy.responsibleOwner}</span>
              </div>
            </div>
            <div className="p-3 rounded-md bg-warning-muted border border-warning/25 text-warning">
              <span className="font-semibold block mb-0.5">Critical Caveat</span>
              <p>{strategy.criticalCaveat}</p>
            </div>
          </div>
        )}

        {/* ALUMNI SHORTCUT */}
        {alum && (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-md bg-bg-main border border-border space-y-1">
              <h4 className="text-base font-bold text-text-primary">{alum.name}</h4>
              <p className="text-text-secondary">
                {alum.designation} at {alum.companyName}
              </p>
              <p className="text-text-muted">
                Batch {alum.graduationYear} · {alum.department} · {alum.city}
              </p>
            </div>
            <button
              onClick={() => navigateToAlumni(alum.id)}
              className="w-full py-2 px-3 rounded bg-accent hover:bg-accent-hover text-white font-semibold"
            >
              Open Full Alumni Outreach Profile
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
