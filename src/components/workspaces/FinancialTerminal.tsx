import React, { useState } from "react";
import {
  Landmark,
  DollarSign,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Plus,
  ArrowUpRight,
  TrendingUp,
  Receipt,
  FileCheck,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { Badge, StrategyBadge, ProvenanceBadge } from "../ui/Badge";
import { Modal } from "../ui/Modal";
import { Payment } from "@/lib/types";

export function FinancialTerminal() {
  const {
    getMetrics,
    contracts,
    invoices,
    payments,
    opportunities,
    recordPayment,
    setSelectedRecord,
    strategyFilter,
  } = useStore();

  const metrics = getMetrics();
  const [activeTab, setActiveTab] = useState<"CONTRACTS" | "INVOICES" | "PAYMENTS" | "WATERFALL">("WATERFALL");
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState(false);

  // Form State
  const [newInvoiceId, setNewInvoiceId] = useState(invoices[0]?.id || "INV-002");
  const [newAmount, setNewAmount] = useState(1.25);
  const [newMethod, setNewMethod] = useState<Payment["paymentMethod"]>("RTGS");
  const [newRef, setNewRef] = useState("RTGS-VERIFIED-99102");
  const [newReconciled, setNewReconciled] = useState(true);

  const selectedInvoice = invoices.find((i) => i.id === newInvoiceId);

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInvoiceId || newAmount <= 0) return;

    recordPayment({
      invoiceId: newInvoiceId,
      brandId: selectedInvoice?.brandId || "BRD-001",
      brandName: selectedInvoice?.brandName || "Corporate Partner",
      amountReceived: newAmount,
      paymentDate: new Date().toISOString().split("T")[0],
      paymentMethod: newMethod,
      referenceNumber: newRef,
      reconciliationStatus: newReconciled ? "RECONCILED" : "PENDING_VERIFICATION",
      verifiedBy: "Sneha Patel",
      provenance: "SIMULATED",
    });

    setIsRecordPaymentModalOpen(false);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-3 space-y-3 font-sans select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-1 border-b border-border">
        <div>
          <h1 className="text-sm font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
            <span>Sponsorship Financial Terminal & Cash Ops</span>
            <span className="text-text-muted text-xs font-normal">|</span>
            <span className="text-accent text-xs font-normal">Contracts, Invoices & Collections</span>
          </h1>
          <p className="text-[11px] text-text-muted mt-0.5">
            Strict separation between Signed Value, In-Kind Barter, Invoiced Due, and Bank-Reconciled Receipts. Cash target cut-off is T-14.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Navigation Tabs */}
          <div className="flex bg-bg-panel border border-border rounded p-0.5 text-xs font-medium">
            <button
              onClick={() => setActiveTab("WATERFALL")}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === "WATERFALL"
                  ? "bg-accent text-white font-semibold"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Cash Waterfall
            </button>
            <button
              onClick={() => setActiveTab("CONTRACTS")}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === "CONTRACTS"
                  ? "bg-accent text-white font-semibold"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Contracts ({contracts.length})
            </button>
            <button
              onClick={() => setActiveTab("INVOICES")}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === "INVOICES"
                  ? "bg-accent text-white font-semibold"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Invoices ({invoices.length})
            </button>
            <button
              onClick={() => setActiveTab("PAYMENTS")}
              className={`px-3 py-1 rounded transition-colors ${
                activeTab === "PAYMENTS"
                  ? "bg-accent text-white font-semibold"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Receipts Ledger ({payments.length})
            </button>
          </div>

          <button
            onClick={() => setIsRecordPaymentModalOpen(true)}
            className="flex items-center gap-1.5 bg-success text-white font-semibold px-3 py-1.5 rounded text-xs hover:bg-success/90 transition-colors"
          >
            <Plus size={13} strokeWidth={2.5} />
            <span>Record Receipt</span>
          </button>
        </div>
      </div>

      {/* Top Financial Strip */}
      <div className="grid grid-cols-4 gap-2">
        <div className="kpi-card">
          <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider flex items-center justify-between">
            <span>Reconciled Cash</span>
            <ProvenanceBadge provenance="SIMULATED" />
          </div>
          <div className="mt-1 text-lg font-bold font-mono text-success">
            ₹{metrics.reconciledCashCollected} Lakhs
          </div>
          <div className="text-[10px] text-text-muted mt-0.5">
            Strict PRD rule: Bank receipts only
          </div>
        </div>

        <div className="kpi-card">
          <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider flex items-center justify-between">
            <span>Signed Cash Value</span>
            <ProvenanceBadge provenance="SYNTHETIC" />
          </div>
          <div className="mt-1 text-lg font-bold font-mono text-accent">
            ₹{metrics.signedCashValue} Lakhs
          </div>
          <div className="text-[10px] text-text-muted mt-0.5">
            {metrics.signedDealCount} active signed contracts
          </div>
        </div>

        <div className="kpi-card">
          <div className="text-[10px] text-text-muted font-bold uppercase tracking-wider">
            Outstanding Receivables
          </div>
          <div className="mt-1 text-lg font-bold font-mono text-danger">
            ₹{metrics.outstandingReceivables} Lakhs
          </div>
          <div className="text-[10px] text-text-muted mt-0.5">
            Due before festival T-14 cutoff
          </div>
        </div>

        <div className="kpi-card">
          <div className="text-[11px] text-text-muted font-semibold uppercase tracking-wider">
            In-Kind Barter Value
          </div>
          <div className="mt-1 text-lg font-bold tabular-nums text-text-primary">
            ₹{metrics.inKindSignedValue} Lakhs
          </div>
          <div className="text-xs text-text-muted mt-0.5">
            Apparel + Hydration (Non-cash)
          </div>
        </div>
      </div>

      {/* Main Tab Panels */}
      {activeTab === "WATERFALL" && (
        <div className="flex-1 risa-panel p-4 flex flex-col justify-between overflow-y-auto space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <TrendingUp size={14} className="text-accent" />
              <span>Contractual Cash Collection Waterfall & Ageing</span>
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Visualizing how signed commitments convert into bank-reconciled receipts against pre-festival deadlines.
            </p>
          </div>

          <div className="grid grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded bg-bg-main border border-border space-y-1">
              <span className="text-[11px] text-text-muted font-semibold uppercase">1. Signed Cash Total</span>
              <div className="text-xl font-bold tabular-nums text-accent">₹{metrics.signedCashValue}L</div>
              <span className="text-xs text-text-secondary">24 Confirmed Agreements</span>
            </div>

            <div className="p-3 rounded bg-bg-main border border-border space-y-1">
              <span className="text-[11px] text-text-muted font-semibold uppercase">2. Invoiced to Date</span>
              <div className="text-xl font-bold tabular-nums text-info">
                ₹{invoices.reduce((s, i) => s + i.amount, 0).toFixed(2)}L
              </div>
              <span className="text-xs text-text-secondary">{invoices.length} Invoices Issued</span>
            </div>

            <div className="p-3 rounded bg-bg-main border border-border space-y-1">
              <span className="text-[11px] text-text-muted font-semibold uppercase">3. Bank-Reconciled</span>
              <div className="text-xl font-bold tabular-nums text-success">
                ₹{metrics.reconciledCashCollected}L
              </div>
              <span className="text-xs text-success font-semibold">Reconciled in bank ledger</span>
            </div>

            <div className="p-3 rounded bg-bg-main border border-border space-y-1">
              <span className="text-[11px] text-text-muted font-semibold uppercase">4. Pending T-14 Due</span>
              <div className="text-xl font-bold tabular-nums text-danger">
                ₹{metrics.outstandingReceivables}L
              </div>
              <span className="text-xs text-danger font-semibold">At risk of slipping past fest</span>
            </div>
          </div>

          <div className="p-3 bg-bg-main border border-border rounded text-xs space-y-1.5">
            <div className="flex justify-between items-center text-text-muted border-b border-border/50 pb-1">
              <span className="font-bold uppercase text-[10px]">Collection Policy Guardrails</span>
              <span className="text-accent">PRD Section 8.2 & 16 Compliant</span>
            </div>
            <div className="text-text-secondary text-[11px] space-y-1">
              <div>• Advance Milestone: 50% invoiced on agreement signature.</div>
              <div>• Balance Milestone: 50% due no later than T-14 (2025-03-14).</div>
              <div>• Large-brand procurement cycle: 30-45 day allowance must be factored into closing dates.</div>
              <div>• In-kind barter packages (Puma apparel, Bisleri water) are reported separately and NEVER counted in cash collected.</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "CONTRACTS" && (
        <div className="flex-1 risa-panel overflow-auto">
          <table className="risa-table">
            <thead>
              <tr>
                <th>Contract ID</th>
                <th>Sponsor Brand</th>
                <th>Opportunity Linked</th>
                <th>Contract Value</th>
                <th>Cash Component</th>
                <th>In-Kind Component</th>
                <th>Signing Date</th>
                <th>Status</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((ctr) => (
                <tr key={ctr.id}>
                  <td className="font-mono text-accent font-bold">{ctr.id}</td>
                  <td className="font-semibold text-text-primary">{ctr.brandName}</td>
                  <td className="font-mono text-text-muted text-[11px]">{ctr.opportunityId}</td>
                  <td className="font-mono font-bold text-text-primary">₹{ctr.contractValue}L</td>
                  <td className="font-mono text-success font-semibold">₹{ctr.cashComponent}L</td>
                  <td className="font-mono text-text-muted">₹{ctr.inKindComponent}L</td>
                  <td className="font-mono text-text-secondary text-[11px]">{ctr.signingDate}</td>
                  <td>
                    <Badge variant={ctr.status === "ACTIVE" ? "green" : "grey"}>{ctr.status}</Badge>
                  </td>
                  <td className="text-text-secondary">{ctr.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "INVOICES" && (
        <div className="flex-1 risa-panel overflow-auto">
          <table className="risa-table">
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Sponsor Brand</th>
                <th>Contract ID</th>
                <th>Amount</th>
                <th>Issue Date</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Outstanding</th>
                <th>Provenance</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-mono text-accent font-bold">{inv.id}</td>
                  <td className="font-semibold text-text-primary">{inv.brandName}</td>
                  <td className="font-mono text-text-muted text-[11px]">{inv.contractId}</td>
                  <td className="font-mono font-bold text-text-primary">₹{inv.amount}L</td>
                  <td className="font-mono text-text-secondary text-[11px]">{inv.issueDate}</td>
                  <td className="font-mono text-text-secondary text-[11px]">{inv.dueDate}</td>
                  <td>
                    <Badge
                      variant={
                        inv.status === "PAID"
                          ? "green"
                          : inv.status === "OVERDUE"
                          ? "red"
                          : "amber"
                      }
                    >
                      {inv.status}
                    </Badge>
                  </td>
                  <td className="font-mono font-bold text-danger">₹{inv.outstandingBalance}L</td>
                  <td>
                    <ProvenanceBadge provenance={inv.provenance} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "PAYMENTS" && (
        <div className="flex-1 risa-panel overflow-auto">
          <table className="risa-table">
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Sponsor Brand</th>
                <th>Invoice ID</th>
                <th>Amount Received</th>
                <th>Payment Date</th>
                <th>Mode</th>
                <th>Reference #</th>
                <th>Reconciliation Status</th>
                <th>Verified By</th>
                <th>Data Source</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pmt) => (
                <tr key={pmt.id}>
                  <td className="font-mono text-accent font-bold">{pmt.id}</td>
                  <td className="font-semibold text-text-primary">{pmt.brandName}</td>
                  <td className="font-mono text-text-muted text-[11px]">{pmt.invoiceId}</td>
                  <td className="font-mono font-bold text-success">₹{pmt.amountReceived} Lakhs</td>
                  <td className="font-mono text-text-secondary text-[11px]">{pmt.paymentDate}</td>
                  <td className="font-mono text-text-primary text-[11px]">{pmt.paymentMethod}</td>
                  <td className="font-mono text-text-muted text-[10px]">{pmt.referenceNumber}</td>
                  <td>
                    <Badge variant={pmt.reconciliationStatus === "RECONCILED" ? "green" : "amber"}>
                      {pmt.reconciliationStatus}
                    </Badge>
                  </td>
                  <td className="text-text-secondary">{pmt.verifiedBy}</td>
                  <td>
                    <ProvenanceBadge provenance={pmt.provenance} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Record Receipt Modal */}
      <Modal
        isOpen={isRecordPaymentModalOpen}
        onClose={() => setIsRecordPaymentModalOpen(false)}
        title="Record Bank Payment Receipt"
        subtitle="Log verified financial transaction against an active invoice."
      >
        <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Select Invoice</label>
            <select
              value={newInvoiceId}
              onChange={(e) => setNewInvoiceId(e.target.value)}
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
            >
              {invoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.id}: {inv.brandName} - ₹{inv.amount}L (Outstanding: ₹{inv.outstandingBalance}L)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Amount Received (₹L)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={newAmount}
                onChange={(e) => setNewAmount(Number(e.target.value))}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Payment Method</label>
              <select
                value={newMethod}
                onChange={(e) => setNewMethod(e.target.value as any)}
                className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent"
              >
                <option value="RTGS">RTGS</option>
                <option value="NEFT">NEFT</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Corporate Cheque</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-text-muted mb-1">Bank Reference Number</label>
            <input
              type="text"
              required
              value={newRef}
              onChange={(e) => setNewRef(e.target.value)}
              placeholder="e.g. UTR-HDFC-991208821"
              className="w-full bg-bg-panel border border-border rounded px-2.5 py-1.5 text-text-primary focus:outline-none focus:border-accent font-mono"
            />
          </div>

          <div className="p-2.5 rounded bg-bg-main border border-border text-xs flex items-center justify-between">
            <span className="text-text-secondary">Reconcile in bank ledger immediately?</span>
            <input
              type="checkbox"
              checked={newReconciled}
              onChange={(e) => setNewReconciled(e.target.checked)}
              className="w-4 h-4 accent-success cursor-pointer"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-border">
            <button
              type="button"
              onClick={() => setIsRecordPaymentModalOpen(false)}
              className="px-3 py-1.5 bg-bg-panel hover:bg-bg-secondary text-text-secondary rounded border border-border"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 bg-success hover:bg-success/90 text-white font-semibold rounded"
            >
              Confirm Receipt
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

