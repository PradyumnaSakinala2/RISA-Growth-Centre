"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { AlumniRecord, CallingApproach, PaymentResponseStatus } from "@/lib/types";
import { EVENT_CONFIG } from "@/lib/data";
import { useStore } from "@/store/useStore";

interface AlumniProfileDrawerProps {
  alumni: AlumniRecord | null;
  onClose: () => void;
}

const CALLING_OPTIONS: CallingApproach[] = [
  "No Response",
  "Call Me Later",
  "Schedule Follow-up",
  "Pending",
  "Converted",
];

const RESPONSE_OPTIONS: PaymentResponseStatus[] = ["Paid", "Pending", "Not Yet Done"];

export function AlumniProfileDrawer({ alumni, onClose }: AlumniProfileDrawerProps) {
  const { saveAlumniQuickEdit } = useStore();

  const [callingApproach, setCallingApproach] = useState<CallingApproach>("No Response");
  const [responseStatus, setResponseStatus] = useState<PaymentResponseStatus>("Not Yet Done");
  const [amountInput, setAmountInput] = useState<string>("");
  const [replyInput, setReplyInput] = useState<string>("");
  const [followUpDate, setFollowUpDate] = useState<string>("");
  const [assignedTo, setAssignedTo] = useState<string>("");

  useEffect(() => {
    if (!alumni) return;
    setCallingApproach(alumni.callingApproach);
    setResponseStatus(alumni.response);
    setAmountInput(
      alumni.amountReceived > 0
        ? String(alumni.amountReceived)
        : alumni.agreedAmount > 0
        ? String(alumni.agreedAmount)
        : ""
    );
    setReplyInput(alumni.exactResponse ?? "");
    setFollowUpDate(alumni.nextFollowUpDate || "");
    setAssignedTo(alumni.assignedTo || "");
  }, [alumni]);

  if (!alumni) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, Number(amountInput) || 0);
    const trimmedReply = replyInput.trim();

    saveAlumniQuickEdit(alumni.id, {
      callingApproach,
      response: responseStatus,
      agreedAmount: numericAmount,
      exactResponse: trimmedReply.length > 0 ? trimmedReply : null,
      nextFollowUpDate: followUpDate || undefined,
      assignedTo,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[500] flex items-center justify-center bg-slate-900/35 backdrop-blur-[1px] p-4 animate-fadein"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Clean White Header */}
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">{alumni.name}</h3>
            <p className="text-xs text-slate-600 mt-0.5 truncate">
              {alumni.companyName} · {alumni.city}, {alumni.state}
            </p>
            <p className="text-xs text-slate-500 mt-1 truncate tabular-nums">
              {alumni.email} · {alumni.phone}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 text-xs bg-white">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Contribution Amount (INR)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0"
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Calling Approach
              </label>
              <select
                value={callingApproach}
                onChange={(e) => setCallingApproach(e.target.value as CallingApproach)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-400"
              >
                {CALLING_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1.5">Response</label>
            <div className="grid grid-cols-3 gap-2">
              {RESPONSE_OPTIONS.map((opt) => {
                const active = responseStatus === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setResponseStatus(opt)}
                    className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-800 mb-1.5">Reply</label>
            <textarea
              rows={3}
              value={replyInput}
              onChange={(e) => setReplyInput(e.target.value)}
              placeholder="Write reply"
              className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">
                Follow-up Date
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-800 mb-1.5">Assigned To</label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-400"
              >
                <option value="">Unassigned</option>
                {EVENT_CONFIG.team.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-sm"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
