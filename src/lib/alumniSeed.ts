import {
  AlumniRecord,
  CallingApproach,
  CityOutreachDrive,
  StateAllocation,
} from "./types";
import { computeValidResponse } from "./alumniLogic";

// Deterministic PRNG (Mulberry32) so demo dataset is 100% reproducible across reloads
function createRng(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CityCentroid {
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
}

export const INDIAN_CITY_CENTROIDS: CityCentroid[] = [
  // West Bengal
  { city: "Kolkata", state: "West Bengal", country: "India", lat: 22.5726, lng: 88.3639 },
  { city: "Siliguri", state: "West Bengal", country: "India", lat: 26.7271, lng: 88.3953 },
  // Gujarat (Ahmedabad, Surat, Vadodara, Rajkot)
  { city: "Ahmedabad", state: "Gujarat", country: "India", lat: 23.0225, lng: 72.5714 },
  { city: "Surat", state: "Gujarat", country: "India", lat: 21.1702, lng: 72.8311 },
  { city: "Vadodara", state: "Gujarat", country: "India", lat: 22.3072, lng: 73.1812 },
  { city: "Rajkot", state: "Gujarat", country: "India", lat: 22.3039, lng: 70.8022 },
  // Maharashtra
  { city: "Mumbai", state: "Maharashtra", country: "India", lat: 19.076, lng: 72.8777 },
  { city: "Pune", state: "Maharashtra", country: "India", lat: 18.5204, lng: 73.8567 },
  { city: "Nagpur", state: "Maharashtra", country: "India", lat: 21.1458, lng: 79.0882 },
  { city: "Nashik", state: "Maharashtra", country: "India", lat: 19.9975, lng: 73.7898 },
  // Karnataka
  { city: "Bengaluru", state: "Karnataka", country: "India", lat: 12.9716, lng: 77.5946 },
  { city: "Mysuru", state: "Karnataka", country: "India", lat: 12.2958, lng: 76.6394 },
  { city: "Mangaluru", state: "Karnataka", country: "India", lat: 12.9141, lng: 74.856 },
  // Telangana & Andhra Pradesh
  { city: "Hyderabad", state: "Telangana", country: "India", lat: 17.385, lng: 78.4867 },
  { city: "Warangal", state: "Telangana", country: "India", lat: 17.9689, lng: 79.5941 },
  { city: "Visakhapatnam", state: "Andhra Pradesh", country: "India", lat: 17.6868, lng: 83.2185 },
  { city: "Vijayawada", state: "Andhra Pradesh", country: "India", lat: 16.5062, lng: 80.648 },
  // Delhi NCR & Haryana
  { city: "Delhi", state: "Delhi", country: "India", lat: 28.6139, lng: 77.209 },
  { city: "Gurugram", state: "Haryana", country: "India", lat: 28.4595, lng: 77.0266 },
  // Tamil Nadu
  { city: "Chennai", state: "Tamil Nadu", country: "India", lat: 13.0827, lng: 80.2707 },
  { city: "Coimbatore", state: "Tamil Nadu", country: "India", lat: 11.0168, lng: 76.9558 },
  { city: "Madurai", state: "Tamil Nadu", country: "India", lat: 9.9252, lng: 78.1198 },
  // Rajasthan
  { city: "Jaipur", state: "Rajasthan", country: "India", lat: 26.9124, lng: 75.7873 },
  { city: "Udaipur", state: "Rajasthan", country: "India", lat: 24.5854, lng: 73.7125 },
  // Uttar Pradesh
  { city: "Lucknow", state: "Uttar Pradesh", country: "India", lat: 26.8467, lng: 80.9462 },
  { city: "Noida", state: "Uttar Pradesh", country: "India", lat: 28.5355, lng: 77.391 },
  { city: "Kanpur", state: "Uttar Pradesh", country: "India", lat: 26.4499, lng: 80.3319 },
  // Kerala
  { city: "Kochi", state: "Kerala", country: "India", lat: 9.9312, lng: 76.2673 },
  { city: "Thiruvananthapuram", state: "Kerala", country: "India", lat: 8.5241, lng: 76.9366 },
  // Madhya Pradesh
  { city: "Indore", state: "Madhya Pradesh", country: "India", lat: 22.7196, lng: 75.8577 },
  { city: "Bhopal", state: "Madhya Pradesh", country: "India", lat: 23.2599, lng: 77.4126 },
  // East / North-East / North
  { city: "Bhubaneswar", state: "Odisha", country: "India", lat: 20.2961, lng: 85.8245 },
  { city: "Guwahati", state: "Assam", country: "India", lat: 26.1445, lng: 91.7362 },
  { city: "Chandigarh", state: "Chandigarh", country: "India", lat: 30.7333, lng: 76.7794 },
  { city: "Amritsar", state: "Punjab", country: "India", lat: 31.634, lng: 74.8723 },
  { city: "Patna", state: "Bihar", country: "India", lat: 25.5941, lng: 85.1376 },
  { city: "Ranchi", state: "Jharkhand", country: "India", lat: 23.3441, lng: 85.3096 },
  { city: "Raipur", state: "Chhattisgarh", country: "India", lat: 21.2514, lng: 81.6296 },
  { city: "Dehradun", state: "Uttarakhand", country: "India", lat: 30.3165, lng: 78.0322 },
  { city: "Panaji", state: "Goa", country: "India", lat: 15.4909, lng: 73.8278 },
];

export const OVERSEAS_CITY_CENTROIDS: CityCentroid[] = [
  { city: "Singapore", state: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198 },
  { city: "London", state: "Greater London", country: "United Kingdom", lat: 51.5072, lng: -0.1276 },
  { city: "San Francisco", state: "California", country: "United States", lat: 37.7749, lng: -122.4194 },
  { city: "New York", state: "New York", country: "United States", lat: 40.7128, lng: -74.006 },
  { city: "Dubai", state: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708 },
  { city: "Toronto", state: "Ontario", country: "Canada", lat: 43.6532, lng: -79.3832 },
  { city: "Berlin", state: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  { city: "Sydney", state: "NSW", country: "Australia", lat: -33.8688, lng: 151.2093 },
];

export const INITIAL_STATE_ALLOCATIONS: StateAllocation[] = [
  { state: "West Bengal", primaryOwner: "Siddharth Bose", sharedOwners: ["Ishita Chatterjee"] },
  { state: "Maharashtra", primaryOwner: "Meera Deshmukh", sharedOwners: ["Ananya Sharma"] },
  { state: "Karnataka", primaryOwner: "Ananya Sharma", sharedOwners: ["Arjun Nair"] },
  { state: "Telangana", primaryOwner: "Karthik Reddy", sharedOwners: ["Kavya Menon"] },
  { state: "Delhi", primaryOwner: "Neha Kapoor", sharedOwners: ["Rohan Varma"] },
  { state: "Haryana", primaryOwner: "Neha Kapoor", sharedOwners: [] },
  { state: "Tamil Nadu", primaryOwner: "Arjun Nair", sharedOwners: [] },
  { state: "Gujarat", primaryOwner: "Rohan Varma", sharedOwners: ["Meera Deshmukh"] },
  { state: "Rajasthan", primaryOwner: "Kavya Menon", sharedOwners: [] },
  { state: "Uttar Pradesh", primaryOwner: "Devansh Gupta", sharedOwners: [] },
  { state: "Odisha", primaryOwner: "Vikram Das", sharedOwners: [] },
  { state: "Assam", primaryOwner: "Ishita Chatterjee", sharedOwners: [] },
  { state: "Kerala", primaryOwner: "Pooja Krishnan", sharedOwners: [] },
  { state: "Madhya Pradesh", primaryOwner: "Aditya Joshi", sharedOwners: [] },
  { state: "Chandigarh", primaryOwner: "Pradyumna Sakinala", sharedOwners: [] },
  { state: "Punjab", primaryOwner: "Pradyumna Sakinala", sharedOwners: [] },
  { state: "Bihar", primaryOwner: "Sneha Patel", sharedOwners: [] },
  { state: "Uttarakhand", primaryOwner: "Devansh Gupta", sharedOwners: [] },
  { state: "Goa", primaryOwner: "Meera Deshmukh", sharedOwners: [] },
  // Intentionally unallocated states for interactive allocation
  { state: "Andhra Pradesh", primaryOwner: "", sharedOwners: [] },
  { state: "Jharkhand", primaryOwner: "", sharedOwners: [] },
  { state: "Chhattisgarh", primaryOwner: "", sharedOwners: [] },
];

const FIRST_NAMES = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Reyansh", "Sai", "Rohan", "Kabir", "Ishaan",
  "Ananya", "Diya", "Saanvi", "Aadhya", "Kavya", "Riya", "Meera", "Niharika", "Shruti", "Priya",
  "Subhajit", "Anindita", "Debashish", "Roshni", "Arko", "Siddhant", "Pranav", "Divya", "Surya", "Omkar",
  "Nikhil", "Varun", "Karan", "Tanvi", "Aayush", "Tarun", "Harsh", "Simran", "Pooja", "Manish",
];

const LAST_NAMES = [
  "Sen", "Mukherjee", "Roy", "Chatterjee", "Bhattacharya", "Deshpande", "Kulkarni", "Joshi", "Sharma", "Varma",
  "Menon", "Nair", "Reddy", "Rao", "Goud", "Patel", "Shah", "Mehta", "Parekh", "Kapoor",
  "Khanna", "Gupta", "Agarwal", "Banerjee", "Das", "Bose", "Iyer", "Narayanan", "Krishnan", "Malhotra",
];

const DEPARTMENTS = [
  "Computer Science",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Electronics & Comm.",
  "Chemical Engineering",
  "Civil Engineering",
  "Aerospace Engineering",
  "Economics",
  "Design & Media",
  "Management (MBA)",
];

const COMPANIES = [
  { name: "Razorpay", industry: "Fintech" },
  { name: "Zepto", industry: "Quick Commerce" },
  { name: "CRED", industry: "Consumer Fintech" },
  { name: "Swiggy", industry: "Food & Delivery" },
  { name: "Zomato", industry: "Food & Mobility" },
  { name: "Groww", industry: "WealthTech" },
  { name: "Nykaa", industry: "D2C Beauty" },
  { name: "Tata Neu", industry: "Enterprise Retail" },
  { name: "HDFC Bank", industry: "BFSI" },
  { name: "ITC Limited", industry: "FMCG" },
  { name: "Boat Lifestyle", industry: "Consumer Electronics" },
  { name: "Freshworks", industry: "SaaS" },
  { name: "Darwinbox", industry: "HR Tech" },
  { name: "Ather Energy", industry: "EV & Mobility" },
  { name: "Postman", industry: "Developer Platforms" },
  { name: "PhonePe", industry: "Payments" },
  { name: "Zoho Corp", industry: "Enterprise SaaS" },
  { name: "Bajaj Auto", industry: "Automotive" },
  { name: "Ultratech Cement", industry: "Manufacturing" },
  { name: "Torrent Power", industry: "Energy" },
  { name: "Meesho", industry: "E-Commerce" },
  { name: "Lenskart", industry: "Omnichannel Retail" },
  { name: "Infosys", industry: "IT Consulting" },
  { name: "PwC India", industry: "Advisory" },
  { name: "Scaler Academy", industry: "EdTech" },
];

const DESIGNATIONS = [
  "VP Growth & Marketing",
  "Brand Partnerships Lead",
  "Principal Product Manager",
  "Director of Engineering",
  "Head of Campus Relations",
  "Senior Marketing Manager",
  "Founding Engineer",
  "Associate Director - Strategy",
  "Regional Sales Head",
  "Product Marketing Lead",
];

const VERBATIM_REPLIES_CONVERTED = [
  "Happy to sponsor the hackathon track for ₹1,00,000. Share invoice and GST details.",
  "Our alumni chapter can contribute ₹75,000 towards CampusFest hospitality.",
  "Confirming ₹1,50,000 bronze alumni package via our brand budget.",
  "Let's close at ₹50,000 for the alumni lounge banner; processing transfer.",
  "Approved internally for ₹2,00,000 cash sponsorship. Send MoU.",
];

const VERBATIM_REPLIES_FOLLOWUP = [
  "In leadership offsites this week — please call me back on Friday after 4 PM.",
  "Need to check with my Marketing VP before committing numbers. Follow up next Tuesday.",
  "Interested in mentoring + prize pool contribution. Send last year's brochure first.",
  "Traveling this week, ping me on WhatsApp next Monday morning.",
  "Budget cycle opens March 1st; schedule a follow-up call then.",
];

const VERBATIM_REPLIES_PENDING = [
  "Procurement vendor code creation submitted; waiting on Finance sign-off.",
  "Soft commitment for ₹75,000 shared verbally; invoice approval in queue.",
  "CSR committee reviewing request this Thursday.",
];

const CHANNELS = ["Phone Call", "WhatsApp", "Email", "In-person Meet"];

export function generateDemoAlumniDataset(): AlumniRecord[] {
  const rng = createRng(20250328);
  const records: AlumniRecord[] = [];
  let seq = 1;

  const stateOwnerMap = new Map(
    INITIAL_STATE_ALLOCATIONS.map((s) => [s.state, s.primaryOwner])
  );

  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];

  const createCityRecords = (
    centroid: CityCentroid,
    count: number,
    isIndian: boolean
  ) => {
    const primaryOwner = isIndian
      ? stateOwnerMap.get(centroid.state) ?? ""
      : pick(["Siddharth Bose", "Pradyumna Sakinala", "Ananya Sharma", "Vikram Das"]);

    for (let i = 0; i < count; i++) {
      const id = `ALM-${String(seq).padStart(3, "0")}`;
      const first = pick(FIRST_NAMES);
      const last = pick(LAST_NAMES);
      const name = `${first} ${last}`;
      const email = `${first.toLowerCase()}.${last.toLowerCase()}.${String(seq).padStart(
        3,
        "0"
      )}@example.com`;
      const phone = isIndian
        ? `+91 90000 ${String(10000 + seq).slice(-5)}`
        : `+00 000 ${String(100000 + seq).slice(-6)}`;

      const comp = pick(COMPANIES);
      const department = pick(DEPARTMENTS);
      const graduationYear = 2011 + Math.floor(rng() * 12);
      const designation = pick(DESIGNATIONS);

      // Clean slight dispersion around city hub so multiple alumni in one city don't overlap on the exact same pixel
      const angle = rng() * Math.PI * 2;
      const dist = 0.008 + rng() * 0.032;
      const lat = Number((centroid.lat + Math.sin(angle) * dist).toFixed(4));
      const lng = Number((centroid.lng + Math.cos(angle) * dist).toFixed(4));

      // Leave a realistic portion unassigned in unallocated states + ~6% across allocated cities
      const assignedTo =
        primaryOwner === "" ? "" : rng() < 0.07 ? "" : primaryOwner;

      const roll = rng();
      let approached = true;
      let callingApproach: CallingApproach = "No Response";
      let agreedAmount = 0;
      let amountReceived = 0;
      let exactResponse: string | null = null;
      let responseDate: string | undefined;
      let responseChannel: string | undefined;
      let nextFollowUpDate: string | undefined;
      let lastInteractionDate: string | undefined;

      if (roll < 0.24) {
        approached = false;
        callingApproach = "No Response";
      } else if (roll < 0.44) {
        callingApproach = "No Response";
        lastInteractionDate = "2025-02-22";
        nextFollowUpDate = "2025-02-28";
      } else if (roll < 0.62) {
        callingApproach = "Call Me Later";
        exactResponse = pick(VERBATIM_REPLIES_FOLLOWUP);
        responseDate = "2025-02-24";
        responseChannel = pick(CHANNELS);
        lastInteractionDate = "2025-02-24";
        nextFollowUpDate = rng() < 0.65 ? "2025-02-27" : "2025-03-02";
      } else if (roll < 0.77) {
        callingApproach = "Schedule Follow-up";
        exactResponse = pick(VERBATIM_REPLIES_FOLLOWUP);
        responseDate = "2025-02-25";
        responseChannel = pick(CHANNELS);
        lastInteractionDate = "2025-02-25";
        nextFollowUpDate = rng() < 0.6 ? "2025-02-26" : "2025-03-01";
      } else if (roll < 0.87) {
        callingApproach = "Pending";
        agreedAmount = pick([50000, 75000, 100000]);
        exactResponse = pick(VERBATIM_REPLIES_PENDING);
        responseDate = "2025-02-25";
        responseChannel = pick(CHANNELS);
        lastInteractionDate = "2025-02-25";
        nextFollowUpDate = "2025-03-03";
      } else {
        callingApproach = "Converted";
        agreedAmount = pick([50000, 75000, 100000, 150000, 200000]);
        exactResponse = pick(VERBATIM_REPLIES_CONVERTED);
        responseDate = "2025-02-23";
        responseChannel = pick(CHANNELS);
        lastInteractionDate = "2025-02-26";

        const payRoll = rng();
        if (payRoll < 0.58) {
          amountReceived = agreedAmount;
        } else if (payRoll < 0.8) {
          amountReceived = Math.round(agreedAmount * 0.5);
        } else {
          amountReceived = 0;
        }
      }

      const paymentEntries =
        amountReceived > 0
          ? [
              {
                id: `APMT-${seq}`,
                amount: amountReceived,
                date: "2025-02-26",
                mode: (rng() < 0.5 ? "NEFT" : "UPI") as "NEFT" | "UPI",
                reference: `DEMO-UTR-${100000 + seq}`,
                recordedBy: assignedTo || "Sneha Patel",
              },
            ]
          : [];

      const amountOutstanding = Math.max(0, agreedAmount - amountReceived);
      const response = computeValidResponse(callingApproach, agreedAmount, amountReceived);

      const activityTimeline = [];
      if (approached) {
        activityTimeline.push({
          id: `ACT-${seq}-1`,
          timestamp: lastInteractionDate || "2025-02-24",
          actor: assignedTo || "Meridian Outreach Team",
          action: "Initial Call & Outreach",
          details: `Approached ${name} (${centroid.city}) regarding CampusFest alumni sponsorship.`,
        });
      }
      if (exactResponse) {
        activityTimeline.unshift({
          id: `ACT-${seq}-2`,
          timestamp: responseDate || "2025-02-25",
          actor: name,
          action: "Response Logged",
          details: `Replied via ${responseChannel || "Phone Call"}: "${exactResponse}"`,
        });
      }
      if (amountReceived > 0) {
        activityTimeline.unshift({
          id: `ACT-${seq}-3`,
          timestamp: "2025-02-26",
          actor: assignedTo || "Sneha Patel",
          action: "Payment Recorded",
          details: `Received ₹${amountReceived.toLocaleString("en-IN")} (${response}).`,
        });
      }

      records.push({
        id,
        name,
        email,
        phone,
        department,
        graduationYear,
        companyName: comp.name,
        designation,
        industry: comp.industry,
        city: centroid.city,
        state: centroid.state,
        country: centroid.country,
        lat,
        lng,
        assignedTo,
        approached,
        callingApproach,
        response,
        agreedAmount,
        amountReceived,
        amountOutstanding,
        paymentEntries,
        exactResponse,
        responseDate,
        responseChannel,
        lastInteractionDate,
        nextFollowUpDate,
        activityTimeline,
        notes:
          assignedTo === ""
            ? "Unassigned alumni record — ready for regional team owner allocation."
            : `Synthetic demo outreach record (${centroid.city}, ${centroid.state}).`,
        data_origin: "SYNTHETIC_DEMO",
      });

      seq += 1;
    }
  };

  // 40 Indian cities × 11 alumni = 440 Indian records (incl. Vadodara, Surat, Ahmedabad, Rajkot, etc.)
  for (const c of INDIAN_CITY_CENTROIDS) {
    createCityRecords(c, 11, true);
  }

  // 8 Overseas cities × 5 alumni = 40 overseas records -> 480 total deterministic SYNTHETIC_DEMO records
  for (const c of OVERSEAS_CITY_CENTROIDS) {
    createCityRecords(c, 5, false);
  }

  return records;
}

export const INITIAL_DEMO_ALUMNI: AlumniRecord[] = generateDemoAlumniDataset();

export const INITIAL_CITY_DRIVES: CityOutreachDrive[] = [
  {
    id: "DRV-KOL",
    city: "Kolkata",
    driveName: "Kolkata & East India Alumni Drive",
    assignedMembers: ["Siddharth Bose", "Ishita Chatterjee"],
    owner: "Siddharth Bose",
    targetCount: 15,
    startDate: "2025-02-15",
    deadline: "2025-03-07",
    status: "ACTIVE",
    notes: "Prioritize senior ITC, PwC, and founder alumni across Kolkata & Siliguri.",
  },
  {
    id: "DRV-GUJ",
    city: "Vadodara",
    driveName: "Gujarat Industrial Corridor (Vadodara / Surat / Ahmedabad)",
    assignedMembers: ["Rohan Varma", "Meera Deshmukh"],
    owner: "Rohan Varma",
    targetCount: 44,
    startDate: "2025-02-18",
    deadline: "2025-03-09",
    status: "ACTIVE",
    notes: "Coordinate outreach across Vadodara, Surat, Ahmedabad & Rajkot hubs.",
  },
  {
    id: "DRV-BLR",
    city: "Bengaluru",
    driveName: "Bengaluru Tech & Founder Sprint",
    assignedMembers: ["Ananya Sharma", "Arjun Nair"],
    owner: "Ananya Sharma",
    targetCount: 25,
    startDate: "2025-02-14",
    deadline: "2025-03-05",
    status: "ACTIVE",
    notes: "Host-city sprint targeting Razorpay, CRED, Zepto & Swiggy alumni.",
  },
  {
    id: "DRV-BOM",
    city: "Mumbai",
    driveName: "Mumbai BFSI & D2C Drive",
    assignedMembers: ["Meera Deshmukh", "Ananya Sharma"],
    owner: "Meera Deshmukh",
    targetCount: 20,
    startDate: "2025-02-16",
    deadline: "2025-03-08",
    status: "ACTIVE",
    notes: "Target Tata Neu, HDFC Bank, and Nykaa brand leadership.",
  },
];
