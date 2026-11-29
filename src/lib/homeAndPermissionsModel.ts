export type PermissionCategory =
  | "Campus / Institute"
  | "Security"
  | "Event / Regulatory";

export type PermissionStatus =
  | "Not Started"
  | "In Progress"
  | "Submitted"
  | "Approved"
  | "Rejected"
  | "Expired"
  | "Not Applicable";

export interface PermissionRecord {
  id: string;
  name: string;
  category: PermissionCategory;
  authority: string;
  requirementType: "Required" | "Conditional";
  owner: string;
  status: PermissionStatus;
  submittedDate?: string;
  deadline: string;
  approvalDate?: string;
  expiryDate?: string;
  supportingDocument?: string;
  referenceNumber?: string;
  notes?: string;
  approvedBy?: string;
}

export interface FestivalEventSettings {
  festivalName: string;
  city: string;
  targetIso: string; // e.g. "2027-03-20T00:00:00+05:30"
  isProvisionalTime: boolean;
  timezoneLabel: string;
}

export const DEFAULT_FESTIVAL_SETTINGS: FestivalEventSettings = {
  festivalName: "Meridian'25",
  city: "Bengaluru",
  targetIso: "2027-03-20T00:00:00+05:30",
  isProvisionalTime: true,
  timezoneLabel: "Asia/Kolkata (IST)",
};

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isReached: boolean;
}

export function computeFestivalCountdown(
  targetIso: string,
  nowMs: number = Date.now()
): CountdownBreakdown {
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isReached: false };
  }
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isReached: true };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isReached: false };
}

export const INITIAL_PERMISSIONS: PermissionRecord[] = [
  // Campus / Institute
  {
    id: "PRM-001",
    name: "Institute Administration Approval",
    category: "Campus / Institute",
    authority: "Director's Office & Registrar",
    requirementType: "Required",
    owner: "Pradyumna Sakinala",
    status: "Approved",
    submittedDate: "2026-11-05",
    deadline: "2026-12-10",
    approvalDate: "2026-11-18",
    supportingDocument: "Inst_Admin_Sanction_Letter.pdf",
    referenceNumber: "INST-2027-014",
    approvedBy: "Pradyumna Sakinala",
    notes: "Primary festival dates sanctioned.",
  },
  {
    id: "PRM-002",
    name: "Campus Event Permission",
    category: "Campus / Institute",
    authority: "Student Activities Council",
    requirementType: "Required",
    owner: "Pradyumna Sakinala",
    status: "Approved",
    submittedDate: "2026-11-08",
    deadline: "2026-12-15",
    approvalDate: "2026-11-20",
    supportingDocument: "SAC_Event_Clearance.pdf",
    referenceNumber: "SAC-2027-008",
    approvedBy: "Pradyumna Sakinala",
  },
  {
    id: "PRM-003",
    name: "Venue Allocation and Booking",
    category: "Campus / Institute",
    authority: "Campus Estate Office",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "Submitted",
    submittedDate: "2026-11-22",
    deadline: "2026-12-20",
    notes: "Main ground & auditorium slots under final review.",
  },
  {
    id: "PRM-004",
    name: "Campus Facilities Approval",
    category: "Campus / Institute",
    authority: "Facilities & Maintenance Dept.",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "In Progress",
    deadline: "2027-01-05",
  },
  {
    id: "PRM-005",
    name: "Electrical and Infrastructure Approval",
    category: "Campus / Institute",
    authority: "Campus Electrical Engineering Unit",
    requirementType: "Required",
    owner: "Sneha Patel",
    status: "In Progress",
    deadline: "2027-01-12",
    notes: "Pending stage load chart from production vendor.",
  },
  {
    id: "PRM-006",
    name: "Hostel / Residential-Area Permissions",
    category: "Campus / Institute",
    authority: "Chief Warden Office",
    requirementType: "Conditional",
    owner: "Pooja Krishnan",
    status: "Not Started",
    deadline: "2027-01-20",
  },
  {
    id: "PRM-007",
    name: "Student Affairs / Dean Approval",
    category: "Campus / Institute",
    authority: "Dean of Student Affairs",
    requirementType: "Conditional",
    owner: "Pradyumna Sakinala",
    status: "Approved",
    submittedDate: "2026-11-10",
    deadline: "2026-12-12",
    approvalDate: "2026-11-21",
    supportingDocument: "DOSA_Approval_Note.pdf",
    referenceNumber: "DOSA-2027-031",
    approvedBy: "Pradyumna Sakinala",
  },

  // Security
  {
    id: "PRM-008",
    name: "Campus Security Clearance",
    category: "Security",
    authority: "Chief Security Officer",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "Submitted",
    submittedDate: "2026-11-24",
    deadline: "2026-12-22",
  },
  {
    id: "PRM-009",
    name: "Police Intimation / Permission",
    category: "Security",
    authority: "Bengaluru City Police (Local Station)",
    requirementType: "Conditional",
    owner: "Pradyumna Sakinala",
    status: "Not Started",
    deadline: "2027-01-25",
    notes: "Required if external pro-night footfall exceeds campus threshold.",
  },
  {
    id: "PRM-010",
    name: "Crowd Management & Entry/Exit Plan",
    category: "Security",
    authority: "Campus Security & Operations",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "In Progress",
    deadline: "2027-01-15",
  },
  {
    id: "PRM-011",
    name: "Emergency Response Plan",
    category: "Security",
    authority: "Safety & Medical Committee",
    requirementType: "Required",
    owner: "Sneha Patel",
    status: "In Progress",
    deadline: "2027-01-18",
  },
  {
    id: "PRM-012",
    name: "Traffic and Parking Permission",
    category: "Security",
    authority: "Campus Transport & Traffic Wing",
    requirementType: "Conditional",
    owner: "Pooja Krishnan",
    status: "Not Started",
    deadline: "2027-02-01",
  },
  {
    id: "PRM-013",
    name: "Fire and Safety NOC",
    category: "Security",
    authority: "Karnataka Fire & Emergency Services",
    requirementType: "Required",
    owner: "Sneha Patel",
    status: "Submitted",
    submittedDate: "2026-11-25",
    deadline: "2027-01-10",
  },

  // Event / Regulatory
  {
    id: "PRM-014",
    name: "Noise and Sound Permission",
    category: "Event / Regulatory",
    authority: "Local Municipal / Pollution Board",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "Not Started",
    deadline: "2027-02-05",
  },
  {
    id: "PRM-015",
    name: "Public Liability Insurance",
    category: "Event / Regulatory",
    authority: "Insurance Underwriter",
    requirementType: "Required",
    owner: "Sneha Patel",
    status: "In Progress",
    deadline: "2027-02-10",
  },
  {
    id: "PRM-016",
    name: "Food and Hygiene Approvals",
    category: "Event / Regulatory",
    authority: "FSSAI / Campus Mess Committee",
    requirementType: "Conditional",
    owner: "Pooja Krishnan",
    status: "Not Started",
    deadline: "2027-02-12",
  },
  {
    id: "PRM-017",
    name: "Vendor Permissions",
    category: "Event / Regulatory",
    authority: "Procurement & Estate Office",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "In Progress",
    deadline: "2027-02-15",
  },
  {
    id: "PRM-018",
    name: "Temporary Structures & Stall Permissions",
    category: "Event / Regulatory",
    authority: "Campus Civil & Structural Safety",
    requirementType: "Required",
    owner: "Aditya Joshi",
    status: "Not Started",
    deadline: "2027-02-18",
  },
  {
    id: "PRM-019",
    name: "Medical and Ambulance Arrangements",
    category: "Event / Regulatory",
    authority: "Campus Health Centre",
    requirementType: "Required",
    owner: "Pooja Krishnan",
    status: "Submitted",
    submittedDate: "2026-11-26",
    deadline: "2027-01-30",
  },
  {
    id: "PRM-020",
    name: "Music / Performance Licences (PPL/IPRS)",
    category: "Event / Regulatory",
    authority: "PPL / IPRS Licensing",
    requirementType: "Conditional",
    owner: "Ananya Sharma",
    status: "Not Started",
    deadline: "2027-02-20",
  },
  {
    id: "PRM-021",
    name: "Waste Management & Sanitation",
    category: "Event / Regulatory",
    authority: "Campus Housekeeping & BBMP Partner",
    requirementType: "Required",
    owner: "Pooja Krishnan",
    status: "Approved",
    submittedDate: "2026-11-12",
    deadline: "2027-01-15",
    approvalDate: "2026-11-23",
    supportingDocument: "Sanitation_Vendor_Schedule.pdf",
    referenceNumber: "SAN-2027-004",
    approvedBy: "Pradyumna Sakinala",
  },
];
