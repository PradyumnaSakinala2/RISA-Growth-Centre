export type StrategyType = "SOURCING" | "MULTIPLIER";

export interface AcquisitionStrategy {
  id: string; // e.g. STR-001
  name: string;
  type: StrategyType;
  modelledRole: string;
  priorityScore: number;
  confidence: number;
  effortPw: number;
  testKpi: string;
  description: string;
  acquisitionMechanism: string;
  targetProfile: string;
  leadSource: string;
  responsibleOwner: string;
  expectedConversion: string;
  revenueTarget: number; // in Lakhs
  actualSignedValue: number; // in Lakhs
  pipelineValue: number; // in Lakhs
  conversionRate: number; // percentage
  averageDealSize: number; // in Lakhs
  averageTimeToCloseDays: number;
  status: "ACTIVE" | "SCALING" | "PILOT" | "REVIEW";
  supportingEvidence: string;
  criticalCaveat: string;
  color: string;
}

export type FunnelStage =
  | "Target"
  | "Qualified"
  | "Conversation"
  | "Proposal"
  | "Negotiation"
  | "Signed / Confirmed"
  | "Partially Collected"
  | "Collected"
  | "Lost / Withdrawn";

export type DataProvenance = "VERIFIED" | "SYNTHETIC" | "ASSUMPTION" | "SIMULATED" | "UNAVAILABLE";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  pod: "Leadership" | "Relationship" | "Alumni Outreach" | "Research & Cold" | "Collections & Ops";
  assignedCities?: string[];
  color: string; // Harmonious color for regional map allocation
  weeklyCapacityHours: number;
}

export interface StateAllocation {
  state: string; // Matches GeoJSON state name
  primaryOwner: string; // TeamMember name or "" if unallocated
  sharedOwners: string[];
}

export interface SponsorshipEvidenceItem {
  eventName: string;
  institution: string;
  category: string;
  role: string;
  year: number;
  sourceLabel: string;
  sourceUrl?: string;
  evidenceStatus: "VERIFIED" | "REPORTED" | "INFERRED" | "NONE";
}

export interface MarketingSignal {
  id: string;
  type: "Product Launch" | "Market Expansion" | "Brand Campaign" | "Youth Marketing" | "Leadership Hire" | "Partnership";
  description: string;
  date: string;
  source: string;
  confidence: "HIGH" | "MEDIUM" | "LOW";
}

export interface DecisionMaker {
  id: string;
  name: string;
  designation: string;
  company: string;
  linkedinUrl?: string;
  email?: string;
  phone?: string;
  source: string;
  verifiedDate?: string;
  verified: boolean;
}

export interface FitBreakdown {
  audienceAlignment: number;
  industryRelevance: number;
  festivalHistory: number;
  geographicRelevance: number;
  marketingActivity: number;
  financialCapacityScore: number;
  willingnessAssessment: "HIGH" | "MODERATE" | "UNVALIDATED" | "LOW";
  explanation: string;
}

export interface Brand {
  id: string;
  name: string;
  legalName?: string;
  domain: string;
  industry: string;
  category: string;
  location: string;
  businessModel?: string;
  foundedYear?: number;
  companyStage?: "Seed" | "Series A/B" | "Growth / Late Stage" | "Public / Enterprise" | "MNC Subsidiary";
  employeeSize?: string;
  latestFundingRound?: string;
  latestFundingAmount?: string;
  recentFundingDate?: string;
  investors?: string[];
  reportedRevenue?: string;
  profitability?: string;
  growthIndicators?: string;
  fundingSourceRef?: string;
  fundingSourceDate?: string;
  sponsorshipHistorySummary?: string;
  sponsorshipEvidences?: SponsorshipEvidenceItem[];
  marketingSignals?: MarketingSignal[];
  fitScore: number;
  fitBreakdown?: FitBreakdown;
  fitRationale: string;
  decisionMakers?: DecisionMaker[];
  recommendedApproach?: {
    evidenceSummary: string;
    suggestedPackage: string;
    suggestedAction: string;
  };
  researchStatus?: "UNSTARTED" | "IN_RESEARCH" | "VERIFIED" | "OUTREACH_READY";
  researchConfidence?: "HIGH" | "MEDIUM" | "LOW";
  inWatchlist?: boolean;
  outreachAttempts?: number;
  lastOutreachOutcome?: string;
  primaryStrategyId: string;
  relationshipOwner: string;
  status: "PROSPECT" | "ENGAGED" | "CUSTOMER" | "CHURNED" | "DISQUALIFIED";
  provenance: DataProvenance;
  lastInteractionDate?: string;
  nextFollowUpDate?: string;
  notes?: string;
  totalSignedValue: number;
  totalCollectedValue: number;
}

export interface Contact {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  linkedinUrl?: string;
  relationshipStrength: "HIGH" | "MEDIUM" | "LOW";
  isPrimary: boolean;
  verifiedAt: string;
  provenance: DataProvenance;
}

// PART 7: Strict Calling Approach & Payment Response Values
export type CallingApproach =
  | "No Response"
  | "Call Me Later"
  | "Converted"
  | "Pending"
  | "Schedule Follow-up";

export type PaymentResponseStatus = "Paid" | "Pending" | "Not Yet Done";

export interface AlumniPaymentEntry {
  id: string;
  amount: number; // INR
  date: string;
  mode: "UPI" | "NEFT" | "RTGS" | "Bank Transfer" | "Cheque";
  reference: string;
  recordedBy: string;
}

export interface AlumniActivityItem {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface AlumniRecord {
  id: string; // Stable Alumni ID e.g. ALM-001
  name: string;
  email: string;
  phone: string;
  department: string;
  graduationYear: number;
  companyName: string; // Single canonical company field
  designation?: string;
  industry?: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  linkedinUrl?: string; // Omitted for synthetic demo records
  assignedTo: string; // TeamMember name or "" if unassigned
  approached: boolean; // False = not yet approached
  callingApproach: CallingApproach;
  response: PaymentResponseStatus;
  agreedAmount: number; // INR
  amountReceived: number; // INR (derived from paymentEntries)
  amountOutstanding: number; // INR (agreedAmount - amountReceived)
  paymentEntries: AlumniPaymentEntry[];
  exactResponse: string | null; // Strict verbatim reply; null = "No response received"
  responseDate?: string;
  responseChannel?: string;
  lastInteractionDate?: string;
  nextFollowUpDate?: string;
  activityTimeline: AlumniActivityItem[];
  notes: string;
  linkedBrandId?: string;
  relatedOpportunityIds?: string[];
  data_origin: "SYNTHETIC_DEMO" | "IMPORTED_VERIFIED";
}

export interface CityOutreachDrive {
  id: string;
  city: string;
  driveName: string;
  assignedMembers: string[];
  owner: string;
  targetCount: number;
  startDate: string;
  deadline: string;
  status: "ACTIVE" | "PLANNED" | "COMPLETED";
  notes: string;
}

export interface Opportunity {
  id: string;
  brandId: string;
  brandName: string;
  dealName: string;
  sponsorshipCategory: string;
  primaryStrategyId: string;
  secondaryInfluence?: string;
  alumniReferrerId?: string;
  owner: string;
  stage: FunnelStage;
  status: "OPEN" | "WON" | "LOST" | "WITHDRAWN";
  grossValue: number;
  cashValue: number;
  inKindValue: number;
  probability: number;
  expectedCloseDate: string;
  lostReason?: string;
  riskStatus: "HEALTHY" | "WATCH" | "HIGH_RISK";
  riskReason?: string;
  lastActivityDate: string;
  nextAction: string;
  provenance: DataProvenance;
  notes: string;
  createdDate: string;
  isAnchor?: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  objective: string;
  primaryStrategyId: string;
  sourceCohort: "Relationship-led" | "Cold outbound" | "Reactivation";
  channel: string;
  segment: string;
  owner: string;
  budget: number;
  actualSpend: number;
  startDate: string;
  endDate: string;
  status: "PLANNED" | "ACTIVE" | "COMPLETED" | "PAUSED";
  hypothesis: string;
  leadingKpi: string;
  guardrailKpi: string;
  targetLeads: number;
  actualLeads: number;
  qualifiedLeads: number;
  opportunitiesGenerated: number;
  pipelineInfluenced: number;
  revenueAttributed: number;
  provenance: DataProvenance;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  relatedBrandId?: string;
  relatedBrandName?: string;
  relatedOpportunityId?: string;
  relatedOpportunityName?: string;
  relatedAlumniId?: string;
  relatedAlumniName?: string;
  relatedCampaignId?: string;
  primaryStrategyId: string;
  assignedTo: string;
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  status: "NOT_STARTED" | "IN_PROGRESS" | "BLOCKED" | "COMPLETED";
  startDate?: string;
  dueDate: string;
  completedDate?: string;
  blockerReason?: string;
  provenance: DataProvenance;
}

export interface Contract {
  id: string;
  opportunityId: string;
  brandId: string;
  brandName: string;
  contractValue: number;
  cashComponent: number;
  inKindComponent: number;
  signingDate: string;
  startDate: string;
  endDate: string;
  status: "DRAFT" | "PENDING_SIGNATURE" | "ACTIVE" | "EXPIRED" | "TERMINATED";
  owner: string;
  provenance: DataProvenance;
}

export interface Invoice {
  id: string;
  contractId: string;
  brandId: string;
  brandName: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: "DRAFT" | "ISSUED" | "PAID" | "PARTIALLY_PAID" | "OVERDUE" | "CANCELLED";
  outstandingBalance: number;
  provenance: DataProvenance;
}

export interface Payment {
  id: string;
  invoiceId: string;
  brandId: string;
  brandName: string;
  amountReceived: number;
  paymentDate: string;
  paymentMethod: "NEFT" | "RTGS" | "CHEQUE" | "UPI" | "CORPORATE_CARD";
  referenceNumber: string;
  reconciliationStatus: "RECONCILED" | "PENDING_VERIFICATION" | "DISPUTED";
  verifiedBy?: string;
  provenance: DataProvenance;
}

export interface InventoryItem {
  id: string;
  name: string;
  tier: "ANCHOR" | "MAJOR" | "EXPERIENTIAL" | "ENGAGEMENT";
  category: string;
  rights: string;
  capacity: number;
  reserved: number;
  sold: number;
  unitPrice: number;
  exclusivityGroup?: string;
  approvalStatus: "APPROVED" | "PENDING_REVIEW";
  isAnchorSlot?: boolean;
}

export interface CollegeBenchmark {
  festivalName: string;
  institution: string;
  city: string;
  footfallReported: number;
  sponsorshipVolumeReported: string;
  tierPricingReference: string;
  sourceUrl: string;
  verifiedDate: string;
  confidence: "HIGH" | "MEDIUM" | "HYPOTHESIS";
  notes: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  status?: "COMPLETED" | "PENDING" | "FLAGGED";
}

export interface AiProposedAction {
  id: string;
  type: "CREATE_TASK" | "UPDATE_OPPORTUNITY_STAGE" | "FLAG_RISK" | "CREATE_CAMPAIGN";
  title: string;
  description: string;
  targetEntity: {
    type: string;
    id: string;
    name: string;
  };
  proposedChanges: Record<string, any>;
  rationale: string;
  status: "PENDING_APPROVAL" | "EXECUTED" | "REJECTED";
}
