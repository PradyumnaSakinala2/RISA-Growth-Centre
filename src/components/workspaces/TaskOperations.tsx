import React, { useState } from "react";
import {
  CheckSquare,
  Search,
  Filter,
  Plus,
  Clock,
  AlertTriangle,
  User,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge, ProvenanceBadge } from "../ui/Badge";
import { Modal } from "../ui/Modal";
import { Task } from "@/lib/types";

export function TaskOperations() {
  const {
    tasks,
    opportunities,
    strategies,
    createTask,
    updateTaskStatus,
    setSelectedRecord,
    strategyFilter,
  } = useStore();

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);

  // New Task Form
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newAssignedTo, setNewAssignedTo] = useState("Ananya Sharma");
  const [newDueDate, setNewDueDate] = useState("2025-03-05");
  const [newPriority, setNewPriority] = useState<Task["priority"]>("HIGH");
  const [newStrategy, setNewStrategy] = useState("STR-001");
  const [newOppId, setNewOppId] = useState("");

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.assignedTo.toLowerCase().includes(search.toLowerCase());

    const matchesPriority = priorityFilter === "ALL" || t.priority === priorityFilter;
    const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
    const matchesStrat = strategyFilter === "ALL" || t.primaryStrategyId === strategyFilter;

    return matchesSearch && matchesPriority && matchesStatus && matchesStrat;
  });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle) return;

    const opp = opportunities.find((o) => o.id === newOppId);

    createTask({
      title: newTitle,
      description: newDescription || "Operational next action item.",
      assignedTo: newAssignedTo,
      dueDate: newDueDate,
      priority: newPriority,
      status: "NOT_STARTED",
      primaryStrategyId: opp ? opp.primaryStrategyId : newStrategy,
      relatedOpportunityId: opp?.id,
      relatedOpportunityName: opp?.dealName,
      relatedBrandId: opp?.brandId,
      relatedBrandName: opp?.brandName,
      provenance: "SYNTHETIC",
    });

    setIsNewTaskModalOpen(false);
    setNewTitle("");
    setNewDescription("");
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3 font-sans select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-border">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
            <span>Execution Task Operations</span>
            <span className="text-text-muted text-xs font-normal">|</span>
            <span className="text-accent text-xs font-normal">SLA & Action Items</span>
          </h1>
          <p className="text-[11px] text-text-muted mt-0.5">
            Operational action engine ensuring every active sponsorship deal, warm introduction, and payment milestone has a designated owner and deadline.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewTaskModalOpen(true)}
            className="flex items-center gap-1.5 bg-accent text-white font-semibold px-3 py-1.5 rounded text-xs hover:bg-accent-hover transition-colors"
          >
            <Plus size={13} strokeWidth={2.5} />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-2.5 border border-border bg-bg-panel rounded flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-1">
          <div className="flex items-center gap-1.5 bg-bg-panel border border-border rounded px-2.5 py-1 w-64">
            <Search size={12} className="text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks, assignees, keywords…"
              className="bg-transparent border-none text-xs text-text-primary placeholder:text-text-muted focus:outline-none w-full"
            />
          </div>

          <div className="flex items-center gap-1.5 text-text-muted text-[11px]">
            <Filter size={11} />
            <span>Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-bg-panel border border-border text-text-primary rounded px-2 py-0.5 text-xs focus:outline-none"
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-text-muted text-[11px]">
            <span>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-bg-panel border border-border text-text-primary rounded px-2 py-0.5 text-xs focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="text-[11px] font-mono text-text-muted">
          Showing <span className="text-accent font-bold">{filteredTasks.length}</span> of {tasks.length} tasks
        </div>
      </div>

      {/* Tasks Table */}
      <div className="flex-1 risa-panel overflow-auto">
        <table className="risa-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Task ID & Action Title</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th>Linked Opportunity / Brand</th>
              <th>Strategy Route</th>
              <th>Due Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.map((task) => (
              <tr
                key={task.id}
                onClick={() => setSelectedRecord({ type: "TASK", id: task.id })}
                className="cursor-pointer group"
              >
                <td>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateTaskStatus(
                        task.id,
                        task.status === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED"
                      );
                    }}
                    className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                      task.status === "COMPLETED"
                        ? "bg-success text-white border-success"
                        : "border-border hover:border-accent text-transparent hover:text-accent"
                    }`}
                  >
                    <CheckCircle2 size={13} />
                  </button>
                </td>
                <td>
                  <div>
                    <span className="font-mono text-[10px] text-text-muted mr-1.5">{task.id}</span>
                    <span
                      className={`font-semibold ${
                        task.status === "COMPLETED"
                          ? "line-through text-text-muted"
                          : "text-text-primary group-hover:text-accent"
                      }`}
                    >
                      {task.title}
                    </span>
                    <div className="text-[10px] text-text-muted truncate max-w-md">{task.description}</div>
                  </div>
                </td>
                <td>
                  <Badge
                    variant={
                      task.priority === "CRITICAL"
                        ? "red"
                        : task.priority === "HIGH"
                        ? "amber"
                        : "blue"
                    }
                  >
                    {task.priority}
                  </Badge>
                </td>
                <td className="text-text-primary font-medium">{task.assignedTo}</td>
                <td>
                  {task.relatedOpportunityName ? (
                    <div>
                      <div className="text-text-primary truncate max-w-[160px]">
                        {task.relatedBrandName}
                      </div>
                      <div className="text-[10px] text-text-muted truncate max-w-[160px]">
                        {task.relatedOpportunityName}
                      </div>
                    </div>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </td>
                <td>
                  <StrategyBadge strategyId={task.primaryStrategyId} />
                </td>
                <td className="font-mono text-[11px] text-text-secondary">{task.dueDate}</td>
                <td>
                  <Badge variant={task.status === "COMPLETED" ? "green" : "grey"}>
                    {task.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Task Modal */}
      <Modal
        isOpen={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        title="Create Actionable Task"
        subtitle="Tasks inherit opportunity, brand, and strategy relationships automatically."
      >
        <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Task Title</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Follow up on advance invoice receipt before T-14"
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Description / Next Step</label>
            <textarea
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Provide exact context, email thread link, or contact phone"
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Link to Deal (Optional)</label>
              <select
                value={newOppId}
                onChange={(e) => setNewOppId(e.target.value)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              >
                <option value="">No Deal Linked</option>
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id}: {o.brandName} - {o.dealName} (₹{o.cashValue}L)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as any)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              >
                <option value="CRITICAL">Critical (Immediate SLA)</option>
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Assignee</label>
              <input
                type="text"
                value={newAssignedTo}
                onChange={(e) => setNewAssignedTo(e.target.value)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Due Date</label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full bg-bg-panel border border-border rounded px-2 py-1.5 text-text-primary focus:outline-none focus:border-accent font-mono text-xs"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-border">
            <button
              type="button"
              onClick={() => setIsNewTaskModalOpen(false)}
              className="px-3 py-1.5 bg-bg-panel hover:bg-bg-secondary text-text-secondary rounded border border-border"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 bg-accent hover:bg-accent-hover text-white font-semibold rounded"
            >
              Save Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

