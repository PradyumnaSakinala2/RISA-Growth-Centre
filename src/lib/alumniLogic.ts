import {
  AlumniRecord,
  CallingApproach,
  PaymentResponseStatus,
} from "./types";

/**
 * Enforces Meridian's Calling Approach & Payment Response business logic:
 * - No Response / Call Me Later / Schedule Follow-up -> Not Yet Done (unless genuine payment exists)
 * - Pending -> Pending
 * - Converted + amountReceived < agreedAmount (or 0) -> Pending
 * - Converted + amountReceived >= agreedAmount && agreedAmount > 0 -> Paid
 * - Never shows Paid if amountReceived === 0.
 * - Preserves Paid/Pending if valid payment entries exist even when calling status changes.
 */
export function computeValidResponse(
  callingApproach: CallingApproach,
  agreedAmount: number,
  amountReceived: number
): PaymentResponseStatus {
  if (amountReceived > 0) {
    if (agreedAmount > 0 && amountReceived >= agreedAmount) {
      return "Paid";
    }
    // Partial payment or payment with unrecorded target stays Pending until full amount is settled
    return "Pending";
  }

  // amountReceived === 0: cannot be Paid
  if (callingApproach === "Converted" || callingApproach === "Pending") {
    return "Pending";
  }

  // No Response, Call Me Later, Schedule Follow-up
  return "Not Yet Done";
}

/**
 * Formats INR amounts cleanly using Indian numbering (₹1,50,000) or compact Lakhs (₹12.45L)
 */
export function formatINR(amount: number, compactLakhs = false): string {
  if (!amount || amount === 0) return "₹0";
  if (compactLakhs && Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function isFollowUpDue(alum: AlumniRecord, referenceDate = "2025-02-27"): boolean {
  if (alum.callingApproach === "Converted" && alum.response === "Paid") {
    return false;
  }
  if (
    alum.callingApproach === "Call Me Later" ||
    alum.callingApproach === "Schedule Follow-up"
  ) {
    if (!alum.nextFollowUpDate) return true;
    return alum.nextFollowUpDate <= referenceDate;
  }
  return Boolean(alum.nextFollowUpDate && alum.nextFollowUpDate <= referenceDate);
}

export function exportAlumniToCSV(records: AlumniRecord[], filenamePrefix = "meridian-alumni") {
  const headers = [
    "S.No.",
    "Alumni ID",
    "Name",
    "Email ID",
    "Phone Number",
    "Department",
    "Graduation Year",
    "Company Name",
    "City",
    "State",
    "Country",
    "Assigned Owner",
    "Agreed Amount (INR)",
    "Amount Received (INR)",
    "Amount Outstanding (INR)",
    "Calling Approach",
    "Response",
    "Next Follow-up",
    "Data Origin",
  ];

  const escapeCsv = (val: string | number | undefined | null) => {
    const str = val === undefined || val === null ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((a, idx) => [
    idx + 1,
    a.id,
    a.name,
    a.email,
    a.phone,
    a.department,
    a.graduationYear,
    a.companyName,
    a.city,
    a.state,
    a.country,
    a.assignedTo || "Unassigned",
    a.agreedAmount,
    a.amountReceived,
    a.amountOutstanding,
    a.callingApproach,
    a.response,
    a.nextFollowUpDate || "",
    a.data_origin,
  ]);

  const csvContent = [headers, ...rows]
    .map((r) => r.map(escapeCsv).join(","))
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${filenamePrefix}-${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

