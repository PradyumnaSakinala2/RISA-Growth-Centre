import {
  EVENT_CONFIG,
  INITIAL_BRANDS,
  INITIAL_CONTACTS,
  INITIAL_CONTRACTS,
  INITIAL_INVOICES,
  INITIAL_OPPORTUNITIES,
  INITIAL_PAYMENTS,
} from "./data";
import { Brand, Contact, Opportunity } from "./types";

export type RenewalStatus =
  | "Renewal Eligible"
  | "Renewal Due"
  | "Rate Card Review"
  | "Contact Required"
  | "Renewal In Progress"
  | "Renewed"
  | "Not Pursuing";

export interface DeliverableItem {
  id: string;
  label: string;
  status: "Delivered" | "In Progress" | "Pending";
}

export interface RequirementItem {
  id: string;
  label: string;
  status: "Met" | "In Progress" | "Pending";
}

export interface PartnershipMilestone {
  id: string;
  stage: string;
  date: string;
  owner: string;
  summary: string;
}

export interface RateCardVersion {
  version: string;
  year: number;
  name: string;
  category: string;
  rateLakhs: number;
  benefits: string[];
  exclusivity: string;
  rationale: string;
  isProposed?: boolean;
  createdAt: string;
}

export interface PartnershipDocument {
  id: string;
  title: string;
  kind: "MOU" | "RATE_CARD" | "PROPOSAL" | "INVOICE" | "RECEIPT" | "REPORT";
  statusTag: string;
  isExecuted: boolean;
  meta: string;
}

export interface PastSponsorPartnership {
  id: string;
  brandId: string;
  brandName: string;
  industry: string;
  location: string;
  website: string;
  event: string;
  partnershipTitle: string;
  year: number;
  sponsorshipCategory: string;
  partnershipType: "Cash" | "In-Kind" | "Cash + In-Kind";
  signedValueLakhs: number;
  cashContributionLakhs: number;
  cashReceivedLakhs: number;
  inKindValueLakhs: number;
  outstandingLakhs: number;
  paymentStatus: "Paid" | "Partial" | "In-Kind Fulfilled" | "Pending";
  agreementStatus: "Active Contract" | "Completed Record" | "Draft / Sample Reference";
  contractId?: string;
  renewalStatus: RenewalStatus;
  renewalOwner: string;
  nextFollowUp: string;
  proposedRenewalValueLakhs: number;
  renewalRecommendation: string;
  deliverables: DeliverableItem[];
  requirements: RequirementItem[];
  ourContact: {
    name: string;
    role: string;
    department: string;
    email: string;
    phone: string;
  };
  sponsorContact: {
    name: string;
    designation: string;
    department: string;
    email: string;
    phone: string;
    linkedin?: string;
    verified: boolean;
  };
  lastInteraction: string;
  history: PartnershipMilestone[];
  rateCards: RateCardVersion[];
  documents: PartnershipDocument[];
  linkedRenewalOppId?: string;
}

export interface DealCommercialState {
  event: string;
  sponsorshipType: "Cash" | "In-Kind" | "Cash + In-Kind";
  agreedValueLakhs: number;
  paymentMilestones: string;
  paymentDeadline: string;
  deliverables: string[];
  sponsorRequirements: string[];
  exclusivity: string;
  contractStatus: "Not Issued" | "Draft Sent" | "Under Review" | "Executed";
  proposalAttachment: string;
  internalTeam: string[];
  activities: {
    id: string;
    type: "Call" | "Email" | "Meeting" | "Proposal" | "Negotiation" | "Follow-up" | "Stage" | "Note";
    summary: string;
    actor: string;
    timestamp: string;
  }[];
}

const EVENT_INFERENCE: Array<{ match: RegExp; event: string }> = [
  { match: /pro.?night|audio|spotify|music/i, event: "Pro Night" },
  { match: /esport|gaming|monster|red bull|oneplus/i, event: "E-Sports Arena" },
  { match: /food|swiggy|domino/i, event: "Food Festival" },
  { match: /tech|scaler|unacademy|slice/i, event: "Tech Summit" },
  { match: /sport|puma|bisleri|hydration|ather/i, event: "Sports Arena" },
  { match: /carnival|zepto|fastrack/i, event: "Carnival Night" },
];

export function inferEventName(text: string): string {
  for (const item of EVENT_INFERENCE) {
    if (item.match.test(text)) return item.event;
  }
  return "Carnival Night";
}

export const BRAND_VISUALS: Record<
  string,
  { short: string; bg: string; fg: string; accent?: string }
> = {
  CRED: { short: "CRED", bg: "#0F172A", fg: "#FFFFFF" },
  "Red Bull India": { short: "RB", bg: "#FFF7ED", fg: "#EA580C" },
  "Zepto Quick Commerce": { short: "ZEPTO", bg: "#F97316", fg: "#FFFFFF" },
  "Boat Lifestyle": { short: "boAt", bg: "#0F172A", fg: "#FFFFFF" },
  "Slice (GaragePreneurs)": { short: "slice", bg: "#FFF7ED", fg: "#EA580C" },
  "Swiggy Dineout": { short: "Swiggy", bg: "#F97316", fg: "#FFFFFF" },
  "Scaler Academy": { short: "SCALER", bg: "#0F172A", fg: "#FFFFFF" },
  "Monster Energy": { short: "MONSTER", bg: "#0F172A", fg: "#FFFFFF" },
  "OnePlus India": { short: "1+", bg: "#EA580C", fg: "#FFFFFF" },
  "Fastrack (Titan)": { short: "FT", bg: "#0F172A", fg: "#FFFFFF" },
  Unacademy: { short: "UA", bg: "#FFF7ED", fg: "#EA580C" },
  "Puma India": { short: "PUMA", bg: "#0F172A", fg: "#FFFFFF" },
  "Bisleri International": { short: "Bisleri", bg: "#FFF7ED", fg: "#EA580C" },
  "Ather Energy": { short: "ATHER", bg: "#0F172A", fg: "#FFFFFF" },
  "Domino's Pizza (Jubilant)": { short: "DOM", bg: "#FFF7ED", fg: "#EA580C" },
  "Spotify India": { short: "Spotify", bg: "#0F172A", fg: "#FFFFFF" },
};

export function buildInitialPastSponsors(): PastSponsorPartnership[] {
  const customerBrands = INITIAL_BRANDS.filter((b) => b.status === "CUSTOMER");

  return customerBrands.map((brand, idx) => {
    const opp = INITIAL_OPPORTUNITIES.find((o) => o.brandId === brand.id);
    const contract = INITIAL_CONTRACTS.find((c) => c.brandId === brand.id);
    const contact = INITIAL_CONTACTS.find((c) => c.brandId === brand.id);
    const invoices = INITIAL_INVOICES.filter((inv) => inv.brandId === brand.id);
    const payments = INITIAL_PAYMENTS.filter((p) => p.brandId === brand.id);
    const teamMember =
      EVENT_CONFIG.team.find((m) => m.name === brand.relationshipOwner) || EVENT_CONFIG.team[1];

    const signed = brand.totalSignedValue;
    const cashReceived = brand.totalCollectedValue;
    const inKind = opp?.inKindValue || (cashReceived === 0 && signed > 0 ? signed : 0);
    const cashComponent = Math.max(0, signed - inKind);
    const outstanding = Math.max(0, cashComponent - cashReceived);
    const event = inferEventName(`${brand.name} ${opp?.dealName || ""} ${brand.category}`);

    const partnershipType: PastSponsorPartnership["partnershipType"] =
      inKind > 0 && cashComponent > 0
        ? "Cash + In-Kind"
        : inKind > 0 && cashComponent === 0
        ? "In-Kind"
        : "Cash";

    const paymentStatus: PastSponsorPartnership["paymentStatus"] =
      inKind > 0 && cashComponent === 0
        ? "In-Kind Fulfilled"
        : outstanding === 0 && cashReceived > 0
        ? "Paid"
        : cashReceived > 0
        ? "Partial"
        : "Pending";

    const renewalStatuses: RenewalStatus[] = [
      "Renewal Eligible",
      "Renewal Due",
      "Rate Card Review",
      "Renewal In Progress",
      "Contact Required",
    ];
    const renewalStatus: RenewalStatus =
      outstanding > 0
        ? "Renewal In Progress"
        : idx % 3 === 0
        ? "Renewal Eligible"
        : idx % 3 === 1
        ? "Renewal Due"
        : renewalStatuses[idx % renewalStatuses.length];

    const proposedRenewal = Number((signed * 1.2).toFixed(1));
    const hasPaidCleanly = outstanding === 0 && (cashReceived > 0 || inKind > 0);
    const renewalRecommendation = hasPaidCleanly
      ? `Strong renewal candidate: ${brand.name} fulfilled ₹${signed.toFixed(
          1
        )}L (${paymentStatus}) and aligns with ${event}. Propose ₹${proposedRenewal}L (+20% tier-up).`
      : `Collect remaining ₹${outstanding.toFixed(
          1
        )}L tranche before finalizing ${proposedRenewal}L renewal terms.`;

    const defaultDeliverables: DeliverableItem[] = [
      { id: `DEL-${idx}-1`, label: `Main-stage & ${event} branding placement`, status: "Delivered" },
      { id: `DEL-${idx}-2`, label: "Social media campaign mentions & digital logo lockup", status: "Delivered" },
      { id: `DEL-${idx}-3`, label: "On-ground activation booth (200 sq. ft.)", status: idx % 4 === 0 ? "In Progress" : "Delivered" },
      { id: `DEL-${idx}-4`, label: "Post-event reach & footfall summary", status: "Pending" },
    ];

    const defaultRequirements: RequirementItem[] = [
      { id: `REQ-${idx}-1`, label: `Category exclusivity within ${brand.industry}`, status: "Met" },
      { id: `REQ-${idx}-2`, label: "Direct student engagement & QR / sampling funnel", status: "Met" },
      { id: `REQ-${idx}-3`, label: "Dedicated VIP passes & backstage hospitality", status: "Met" },
    ];

    const docs: PartnershipDocument[] = [
      {
        id: `DOC-${brand.id}-MOU`,
        title: "Partnership MOU",
        kind: "MOU",
        statusTag: contract ? "ACTIVE AGREEMENT" : "SAMPLE / ILLUSTRATIVE — NOT EXECUTED",
        isExecuted: Boolean(contract),
        meta: contract ? `${contract.id} · Signed ${contract.signingDate}` : "Draft Template · PDF",
      },
      {
        id: `DOC-${brand.id}-RC`,
        title: "Rate Card",
        kind: "RATE_CARD",
        statusTag: `v1.0 · FY24–25`,
        isExecuted: false,
        meta: `${brand.category} · ₹${signed.toFixed(1)}L`,
      },
      {
        id: `DOC-${brand.id}-PROP`,
        title: "Sponsorship Proposal",
        kind: "PROPOSAL",
        statusTag: "Reference Deck",
        isExecuted: false,
        meta: `${event} Package`,
      },
    ];

    invoices.forEach((inv) => {
      docs.push({
        id: inv.id,
        title: `Invoice ${inv.id}`,
        kind: "INVOICE",
        statusTag: inv.status,
        isExecuted: true,
        meta: `₹${inv.amount}L · Due ${inv.dueDate}`,
      });
    });

    payments.forEach((pmt) => {
      docs.push({
        id: pmt.id,
        title: `Receipt ${pmt.referenceNumber}`,
        kind: "RECEIPT",
        statusTag: pmt.reconciliationStatus,
        isExecuted: true,
        meta: `₹${pmt.amountReceived}L · ${pmt.paymentDate}`,
      });
    });

    return {
      id: `PSP-${String(idx + 1).padStart(3, "0")}`,
      brandId: brand.id,
      brandName: brand.name,
      industry: brand.industry,
      location: brand.location,
      website: brand.domain,
      event,
      partnershipTitle: opp?.dealName || `${event} Partner — ${brand.name}`,
      year: idx < 8 ? 2024 : 2023,
      sponsorshipCategory: opp?.sponsorshipCategory || brand.category,
      partnershipType,
      signedValueLakhs: signed,
      cashContributionLakhs: cashComponent,
      cashReceivedLakhs: cashReceived,
      inKindValueLakhs: inKind,
      outstandingLakhs: outstanding,
      paymentStatus,
      agreementStatus: contract ? "Active Contract" : "Draft / Sample Reference",
      contractId: contract?.id,
      renewalStatus,
      renewalOwner: teamMember.name,
      nextFollowUp: "2025-03-08",
      proposedRenewalValueLakhs: proposedRenewal,
      renewalRecommendation,
      deliverables: defaultDeliverables,
      requirements: defaultRequirements,
      ourContact: {
        name: teamMember.name,
        role: teamMember.role,
        department: teamMember.pod,
        email: `${teamMember.name.toLowerCase().replace(/\s+/g, ".")}@meridianfest.in`,
        phone: "+91 98450 11200",
      },
      sponsorContact: contact
        ? {
            name: contact.name,
            designation: contact.role,
            department: "Brand Partnerships",
            email: contact.email,
            phone: contact.phone,
            linkedin: contact.linkedinUrl,
            verified: true,
          }
        : {
            name: "Contact Pending Verification",
            designation: "Marketing & Partnerships",
            department: "Marketing",
            email: "Not recorded",
            phone: "Not recorded",
            verified: false,
          },
      lastInteraction: brand.lastInteractionDate || "2025-02-14",
      history: [
        {
          id: `MH-${idx}-1`,
          stage: "Initial Approach",
          date: opp?.createdDate || "2024-11-12",
          owner: teamMember.name,
          summary: `Initiated outreach for ${event} sponsorship.`,
        },
        {
          id: `MH-${idx}-2`,
          stage: "Proposal & Negotiation",
          date: "2024-12-04",
          owner: teamMember.name,
          summary: `Shared ₹${signed.toFixed(1)}L ${brand.category} deck and deliverables.`,
        },
        {
          id: `MH-${idx}-3`,
          stage: "Agreement & Execution",
          date: contract?.signingDate || opp?.expectedCloseDate || "2025-01-20",
          owner: teamMember.name,
          summary: `${contract ? `Signed ${contract.id}` : "Confirmed partnership"} (${paymentStatus}).`,
        },
        {
          id: `MH-${idx}-4`,
          stage: "Renewal Window",
          date: "2025-02-20",
          owner: "Rohan Varma",
          summary: `Evaluated for MERIDIAN '25 renewal at proposed ₹${proposedRenewal}L.`,
        },
      ],
      rateCards: [
        {
          version: "v1.0",
          year: idx < 8 ? 2024 : 2023,
          name: `${brand.name} — Historical Package`,
          category: opp?.sponsorshipCategory || brand.category,
          rateLakhs: signed,
          benefits: defaultDeliverables.map((d) => d.label),
          exclusivity: `Category exclusivity in ${brand.industry}`,
          rationale: "Baseline historical sponsorship rate.",
          isProposed: false,
          createdAt: "2024-12-01",
        },
      ],
      documents: docs,
    };
  });
}

export function buildDefaultDealCommercial(
  opp: Opportunity,
  brands: Brand[],
  contacts: Contact[]
): DealCommercialState {
  const contract = INITIAL_CONTRACTS.find((c) => c.opportunityId === opp.id);
  const brand = brands.find((b) => b.id === opp.brandId);
  const contact = contacts.find((c) => c.brandId === opp.brandId);
  const event = inferEventName(`${opp.dealName} ${opp.sponsorshipCategory} ${opp.brandName}`);

  return {
    event,
    sponsorshipType:
      opp.inKindValue > 0 && opp.cashValue > 0
        ? "Cash + In-Kind"
        : opp.inKindValue > 0
        ? "In-Kind"
        : "Cash",
    agreedValueLakhs: opp.stage === "Signed / Confirmed" ? opp.grossValue : 0,
    paymentMilestones:
      opp.stage === "Signed / Confirmed"
        ? "50% upon MOU signing · 50% by T-14"
        : "Proposed: 50% advance · 50% pre-festival",
    paymentDeadline: opp.expectedCloseDate,
    deliverables: [
      `${opp.sponsorshipCategory} branding across ${event}`,
      "Stage mentions, digital creatives & activation zone",
      "Post-event engagement report",
    ],
    sponsorRequirements: [
      `Exclusivity within ${brand?.industry || "brand category"}`,
      "Student sampling / lead capture access",
    ],
    exclusivity: `${brand?.industry || "Category"} Exclusivity`,
    contractStatus: contract
      ? "Executed"
      : opp.stage === "Negotiation"
      ? "Under Review"
      : opp.stage === "Proposal"
      ? "Draft Sent"
      : "Not Issued",
    proposalAttachment: `${opp.brandName.split(" ")[0]}_Meridian25_Proposal.pdf`,
    internalTeam: [opp.owner, "Pradyumna Sakinala"],
    activities: [
      {
        id: `ACT-${opp.id}-1`,
        type: "Stage",
        summary: `Deal currently in ${opp.stage} (${opp.probability}% probability). ${opp.notes}`,
        actor: opp.owner,
        timestamp: `${opp.lastActivityDate} 14:30`,
      },
      {
        id: `ACT-${opp.id}-2`,
        type: contact ? "Meeting" : "Follow-up",
        summary: contact
          ? `Aligned with ${contact.name} (${contact.role}) on ${opp.nextAction}`
          : `Next action scheduled: ${opp.nextAction}`,
        actor: opp.owner,
        timestamp: `${opp.createdDate} 11:15`,
      },
    ],
  };
}

export function generateSampleMouText(
  sponsor: PastSponsorPartnership,
  isExecuted: boolean
): string {
  const headerTag = isExecuted
    ? `ACTIVE PARTNERSHIP RECORD (${sponsor.contractId})`
    : "SAMPLE / ILLUSTRATIVE MOU TEMPLATE — NOT EXECUTED";

  return [
    "================================================================",
    "MERIDIAN — SPONSORSHIP MEMORANDUM OF UNDERSTANDING",
    headerTag,
    "================================================================",
    "",
    `Festival:              MERIDIAN '25 (CampusFest Flagship)`,
    `Sponsor Company:       ${sponsor.brandName}`,
    `Partnership Title:     ${sponsor.partnershipTitle}`,
    `Event:                 ${sponsor.event}`,
    `Sponsorship Category:  ${sponsor.sponsorshipCategory}`,
    `Partnership Year:      ${sponsor.year}`,
    "",
    "1. COMMERCIAL TERMS",
    `   Total Package Value:   ₹${sponsor.signedValueLakhs.toFixed(2)} Lakhs`,
    `   Cash Component:        ₹${sponsor.cashContributionLakhs.toFixed(2)} Lakhs`,
    `   In-Kind Component:     ₹${sponsor.inKindValueLakhs.toFixed(2)} Lakhs`,
    `   Cash Received to Date: ₹${sponsor.cashReceivedLakhs.toFixed(2)} Lakhs`,
    `   Payment Status:        ${sponsor.paymentStatus}`,
    "",
    "2. FESTIVAL DELIVERABLES",
    ...sponsor.deliverables.map((d, i) => `   ${i + 1}. ${d.label} [${d.status}]`),
    "",
    "3. SPONSOR REQUIREMENTS",
    ...sponsor.requirements.map((r, i) => `   ${i + 1}. ${r.label} [${r.status}]`),
    "",
    "4. SIGNATORIES",
    `   For MERIDIAN:          ${sponsor.ourContact.name} (${sponsor.ourContact.role})`,
    `   For ${sponsor.brandName}: ${sponsor.sponsorContact.name} (${sponsor.sponsorContact.designation})`,
    "",
    isExecuted
      ? `Status: Referenced against active contract ${sponsor.contractId}.`
      : "Notice: This is an illustrative draft template. No legal signatures or execution dates are claimed.",
    "================================================================",
  ].join("\n");
}
