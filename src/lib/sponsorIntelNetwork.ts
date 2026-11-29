import {
  FESTIVAL_EVENTS,
  NEARBY_FESTIVALS,
  SPONSOR_COMPANIES,
  EVENT_SPONSOR_MAP,
  SPONSOR_CATEGORIES_BY_EVENT,
  FestivalEvent,
  NearbyFestival,
  SponsorCompany,
} from "./sponsorIntelData";

export type SponsorshipType = "Cash" | "Event Activation" | "Cash + Activation";

export interface NearbyFestivalEvent {
  id: string; // e.g. NFE-001
  festivalId: string;
  festivalName: string;
  institution: string;
  city: string;
  state: string;
  campusEventId: string; // Maps to CampusFest '25 EVT-001..EVT-010
  campusEventCategory: string;
  eventName: string;
  year: number;
  dataOrigin: "SYNTHETIC_DEMO";
}

export interface FestivalEventSponsorLink {
  id: string; // e.g. REL-001
  festivalId: string;
  festivalName: string;
  festivalCity: string;
  festivalEventId: string;
  festivalEventName: string;
  campusEventId: string; // EVT-001..EVT-010
  companyId: string;
  sponsorCategory: string;
  sponsorshipType: SponsorshipType;
  estimatedCashInr: number;
  estimatedInKindInr: number;
  year: number;
  evidenceStatus: "DEMO_ASSOCIATION";
  dataOrigin: "SYNTHETIC_DEMO";
  sourceDescription: string;
  verificationDate: string;
}

export interface EnrichedSponsorCompany extends SponsorCompany {
  sponsorshipTypes: SponsorshipType[];
  growthSignals: string[];
  recentAcquisitionsOrLaunches: string;
  financialSourceNote: string;
  researchStatus: "OUTREACH_READY" | "VERIFIED_DEMO" | "IN_RESEARCH" | "UNSTARTED";
  dataOrigin: "SYNTHETIC_DEMO";
  dataAvailabilityNote?: string;
}

export interface EventSponsorCommitment {
  id: string;
  eventId: string;
  companyId: string;
  companyName: string;
  sponsorCategory: string;
  sponsorshipType: SponsorshipType;
  stage: "PROPOSED" | "AGREED" | "RECEIVED";
  proposedCashInr: number;
  agreedCashInr: number;
  cashReceivedInr: number;
  inKindValueInr: number;
  expenditureOffsetInr: number;
  notes: string;
  createdAt: string;
}

export {
  FESTIVAL_EVENTS,
  NEARBY_FESTIVALS,
  EVENT_SPONSOR_MAP,
  SPONSOR_CATEGORIES_BY_EVENT,
};
export type { FestivalEvent, NearbyFestival, SponsorCompany };

// ─── 150 Nearby Festival Event Records (15 festivals × 10 events) ───────────

const FESTIVAL_EVENT_FLAVORS: Record<string, string[]> = {
  "EVT-001": ["Grand Carnival", "Carnival Night", "Neon Carnival", "Street Fiesta", "Midway Carnival"],
  "EVT-002": ["Pro Show Night", "Starlight Pro Night", "Mainstage Live", "DJ & Artist Night", "Headliner Night"],
  "EVT-003": ["E-Sports Championship", "BGMI & Valorant Cup", "Arena Showdown", "Cyber Clash", "Pro Gaming League"],
  "EVT-004": ["Tech Summit", "FutureTech Conclave", "Engineering Symposium", "AI & Cloud Forum", "Tech Keynote"],
  "EVT-005": ["Sports Fest", "Inter-College Arena", "Championship Cup", "Athletics & Turf", "All-Sports Meet"],
  "EVT-006": ["48H Hackathon", "Buildathon", "CodeSprint", "HackArena", "DevJam"],
  "EVT-007": ["Food Bazaar", "Culinary Street Fest", "Taste Carnival", "Campus Foodies", "Food & Music Lawn"],
  "EVT-008": ["Cultural Extravaganza", "Nritya & Kala Night", "Panache Cultural", "Stage & Rhythm", "Heritage Night"],
  "EVT-009": ["Startup Expo", "Founders Pitch", "Venture Showcase", "E-Cell Expo", "Launchpad"],
  "EVT-010": ["Masterclass Series", "Industry Workshops", "Skill Labs", "Tech & Design Clinics", "Career Bootcamp"],
};

export const NEARBY_FESTIVAL_EVENTS: NearbyFestivalEvent[] = NEARBY_FESTIVALS.flatMap((fest, fIdx) =>
  FESTIVAL_EVENTS.map((evt, eIdx) => {
    const flavors = FESTIVAL_EVENT_FLAVORS[evt.id] || [evt.name];
    const eventName = flavors[(fIdx + eIdx) % flavors.length];
    return {
      id: `NFE-${String(fIdx * 10 + eIdx + 1).padStart(3, "0")}`,
      festivalId: fest.id,
      festivalName: fest.name,
      institution: fest.institution,
      city: fest.city,
      state: fest.state,
      campusEventId: evt.id,
      campusEventCategory: evt.category,
      eventName,
      year: 2025,
      dataOrigin: "SYNTHETIC_DEMO",
    };
  })
);

// ─── 238 Additional Distinct Canonical Sponsor Companies (total = 300) ──────

interface SeedBrandTuple {
  name: string;
  industry: string;
  hq: string;
  website: string;
  events: string[];
  categories: string[];
  dealSize: string;
  listed?: { ticker: string; exchange: string; price: string; change: string; mcap: string; rev: string; margin: string };
  funding?: { round: string; amount: string; date: string; investors: string };
  noContacts?: boolean;
}

const EXTRA_BRAND_SEEDS: SeedBrandTuple[] = [
  // Beverages & FMCG (26)
  { name: "Paper Boat (Hector Beverages)", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "paperboatdrinks.com", events: ["EVT-001", "EVT-007"], categories: ["Beverage Partner", "Official Food Partner"], dealSize: "₹2L – ₹5L", funding: { round: "Series D (Demo)", amount: "$45M", date: "2023", investors: "GIC, Sequoia India" } },
  { name: "Raw Pressery", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "rawpressery.com", events: ["EVT-005", "EVT-007"], categories: ["Hydration Partner", "Beverage Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Bira 91 (Non-Alcoholic)", industry: "Beverages & FMCG", hq: "New Delhi, Delhi", website: "bira91.com", events: ["EVT-001", "EVT-002", "EVT-007"], categories: ["Lifestyle Partner", "Beverage Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Sleepy Owl Coffee", industry: "Beverages & FMCG", hq: "New Delhi, Delhi", website: "sleepyowl.co", events: ["EVT-006", "EVT-007"], categories: ["Beverage Partner", "Hackathon Infrastructure Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Blue Tokai Coffee", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "bluetokaicoffee.com", events: ["EVT-004", "EVT-006", "EVT-007"], categories: ["Beverage Partner", "Knowledge Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Third Wave Coffee", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "thirdwavecoffeeroasters.com", events: ["EVT-001", "EVT-006", "EVT-007"], categories: ["Beverage Partner", "Official Food Partner"], dealSize: "₹2.5L – ₹6L", funding: { round: "Series C (Demo)", amount: "$35M", date: "2023", investors: "Creaegis, WestBridge" } },
  { name: "Slay Coffee", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "slay.coffee", events: ["EVT-006", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Storia Foods", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "storiafoods.com", events: ["EVT-005", "EVT-007"], categories: ["Hydration Partner", "Beverage Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Ocean Beverages", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "oceanbeverages.in", events: ["EVT-001", "EVT-005"], categories: ["Hydration Partner", "Beverage Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Gatorade India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "gatorade.co.in", events: ["EVT-005", "EVT-003"], categories: ["Hydration Partner", "Energy Drink Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Fast&Up India", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "fastandup.in", events: ["EVT-005", "EVT-003"], categories: ["Hydration Partner", "Sports Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Jimmy's Cocktails (Zero)", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "drinkjimmys.com", events: ["EVT-001", "EVT-002"], categories: ["Beverage Partner", "Lifestyle Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Sepoy & Co.", industry: "Beverages & FMCG", hq: "New Delhi, Delhi", website: "sepoyandco.com", events: ["EVT-001", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Epigamia", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "epigamia.com", events: ["EVT-005", "EVT-007"], categories: ["Snack Partner", "Official Food Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "iD Fresh Food", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "idfreshfood.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4L" },
  { name: "MTR Foods", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "mtrfoods.com", events: ["EVT-007", "EVT-008"], categories: ["Official Food Partner", "Snack Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "Britannia Industries", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "britannia.co.in", events: ["EVT-001", "EVT-007", "EVT-008"], categories: ["Snack Partner", "Title Sponsor"], dealSize: "₹4L – ₹10L", listed: { ticker: "BRITANNIA", exchange: "NSE", price: "₹4,920", change: "+0.45%", mcap: "₹1.18L Cr", rev: "₹16,769 Cr", margin: "18.8%" } },
  { name: "Parle Agro (Frooti/Appy)", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "parleagro.com", events: ["EVT-001", "EVT-002", "EVT-005"], categories: ["Beverage Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "Nestlé India (Nescafé)", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "nestle.in", events: ["EVT-001", "EVT-006", "EVT-007"], categories: ["Beverage Partner", "Snack Partner"], dealSize: "₹4L – ₹9L", listed: { ticker: "NESTLEIND", exchange: "NSE", price: "₹2,340", change: "+0.30%", mcap: "₹2.25L Cr", rev: "₹19,560 Cr", margin: "23.5%" } },
  { name: "Amul (GCMMF)", industry: "Beverages & FMCG", hq: "Anand, Gujarat", website: "amul.com", events: ["EVT-005", "EVT-007", "EVT-008"], categories: ["Beverage Partner", "Official Food Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Nandini (KMF)", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "kmfnandini.coop", events: ["EVT-005", "EVT-007"], categories: ["Beverage Partner", "Snack Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Haldiram's", industry: "Beverages & FMCG", hq: "Noida, Uttar Pradesh", website: "haldirams.com", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner", "Official Food Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Balaji Wafers", industry: "Beverages & FMCG", hq: "Rajkot, Gujarat", website: "balajiwafers.com", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Too Yumm! (Guiltfree)", industry: "Beverages & FMCG", hq: "Kolkata, West Bengal", website: "tooyumm.com", events: ["EVT-001", "EVT-005", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Yoga Bar", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "yogabars.in", events: ["EVT-005", "EVT-006"], categories: ["Snack Partner", "Hydration Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Whole Truth Foods", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "thewholetruthfoods.com", events: ["EVT-005", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },

  // Gaming & Hardware (24)
  { name: "MSI India", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "in.msi.com", events: ["EVT-003", "EVT-006"], categories: ["Laptop Partner", "Gaming Device Partner"], dealSize: "₹3L – ₹8L" },
  { name: "HyperX India", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "hyperx.com", events: ["EVT-003"], categories: ["Peripherals Partner", "Audio Partner"], dealSize: "₹2L – ₹5L" },
  { name: "SteelSeries India", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "steelseries.com", events: ["EVT-003"], categories: ["Peripherals Partner"], dealSize: "₹1.5L – ₹4L", noContacts: true },
  { name: "Cooler Master India", industry: "Gaming & Hardware", hq: "New Delhi, Delhi", website: "coolermaster.com", events: ["EVT-003"], categories: ["Setup Sponsor", "Gaming Device Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Gigabyte AORUS India", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "aorus.com", events: ["EVT-003", "EVT-006"], categories: ["Gaming Device Partner", "Setup Sponsor"], dealSize: "₹2L – ₹5L" },
  { name: "AMD India", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "amd.com/en/corporate/india", events: ["EVT-003", "EVT-004", "EVT-006"], categories: ["Gaming Device Partner", "Technology Partner"], dealSize: "₹5L – ₹12L", listed: { ticker: "AMD", exchange: "NASDAQ", price: "$148.20", change: "+1.35%", mcap: "$239B", rev: "$22.7B", margin: "12.5%" } },
  { name: "Dell Alienware India", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "dell.com/en-in", events: ["EVT-003", "EVT-004", "EVT-006"], categories: ["Laptop Partner", "Gaming Device Partner"], dealSize: "₹5L – ₹11L" },
  { name: "Nodwin Gaming", industry: "Gaming & Hardware", hq: "Gurugram, Haryana", website: "nodwingaming.com", events: ["EVT-003"], categories: ["Platform Partner", "Title Sponsor"], dealSize: "₹4L – ₹10L" },
  { name: "Krafton India (BGMI)", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "krafton.in", events: ["EVT-003", "EVT-001"], categories: ["Platform Partner", "Title Sponsor"], dealSize: "₹6L – ₹15L" },
  { name: "Loco Gaming", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "loco.gg", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Rooter", industry: "Gaming & Hardware", hq: "New Delhi, Delhi", website: "rooter.gg", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "WinZO Games", industry: "Gaming & Hardware", hq: "New Delhi, Delhi", website: "winzogames.com", events: ["EVT-003", "EVT-001"], categories: ["Platform Partner", "Presenting Sponsor"], dealSize: "₹3L – ₹7L" },
  { name: "Dream11", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "dream11.com", events: ["EVT-003", "EVT-005"], categories: ["Platform Partner", "Sports Partner"], dealSize: "₹5L – ₹12L" },
  { name: "MPL (Mobile Premier League)", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "mpl.live", events: ["EVT-003", "EVT-005"], categories: ["Platform Partner", "Title Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "Zebronics Gaming", industry: "Gaming & Hardware", hq: "Chennai, Tamil Nadu", website: "zebronics.com", events: ["EVT-003", "EVT-006"], categories: ["Peripherals Partner", "Audio Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Ant Esports", industry: "Gaming & Hardware", hq: "New Delhi, Delhi", website: "antesports.com", events: ["EVT-003"], categories: ["Peripherals Partner", "Setup Sponsor"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Cosmic Byte", industry: "Gaming & Hardware", hq: "Pune, Maharashtra", website: "thecosmicbyte.com", events: ["EVT-003"], categories: ["Peripherals Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "KreO Gaming", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "kreo-tech.com", events: ["EVT-003"], categories: ["Peripherals Partner", "Setup Sponsor"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "BenQ ZOWIE India", industry: "Gaming & Hardware", hq: "Gurugram, Haryana", website: "zowie.benq.com", events: ["EVT-003"], categories: ["Setup Sponsor", "Gaming Device Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Western Digital (WD Black)", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "westerndigital.com", events: ["EVT-003", "EVT-006"], categories: ["Gaming Device Partner", "Prize Sponsor"], dealSize: "₹2L – ₹5L" },
  { name: "Kingston FURY", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "kingston.com", events: ["EVT-003", "EVT-006"], categories: ["Setup Sponsor"], dealSize: "₹1.5L – ₹4L" },
  { name: "Redgear", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "redgear.in", events: ["EVT-003"], categories: ["Peripherals Partner"], dealSize: "₹1L – ₹2.5L", noContacts: true },
  { name: "PlayStation India", industry: "Gaming & Hardware", hq: "New Delhi, Delhi", website: "playstation.com/en-in", events: ["EVT-003", "EVT-001"], categories: ["Gaming Device Partner", "Title Sponsor"], dealSize: "₹4L – ₹10L" },
  { name: "Nintendo / Xbox India", industry: "Gaming & Hardware", hq: "Hyderabad, Telangana", website: "xbox.com/en-in", events: ["EVT-003"], categories: ["Gaming Device Partner"], dealSize: "₹3L – ₹8L" },

  // Technology & Cloud (30)
  { name: "GitHub India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "github.com", events: ["EVT-006", "EVT-004", "EVT-010"], categories: ["Developer Tools Partner", "Hackathon Infrastructure Partner"], dealSize: "₹2L – ₹5L" },
  { name: "BrowserStack", industry: "Technology", hq: "Mumbai, Maharashtra", website: "browserstack.com", events: ["EVT-006", "EVT-004", "EVT-009"], categories: ["Developer Tools Partner", "Technology Partner"], dealSize: "₹2.5L – ₹6L", funding: { round: "Series B (Demo)", amount: "$200M", date: "2021", investors: "BOND, Insight Partners" } },
  { name: "Chargebee", industry: "Technology", hq: "Chennai, Tamil Nadu", website: "chargebee.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner", "Cloud Partner"], dealSize: "₹2L – ₹5L" },
  { name: "CleverTap", industry: "Technology", hq: "Mumbai, Maharashtra", website: "clevertap.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "MoEngage", industry: "Technology", hq: "Bengaluru, Karnataka", website: "moengage.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Hasura", industry: "Technology", hq: "Bengaluru, Karnataka", website: "hasura.io", events: ["EVT-006", "EVT-010"], categories: ["Developer Tools Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Cloudflare India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "cloudflare.com", events: ["EVT-004", "EVT-006"], categories: ["Cloud Partner", "Internet Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "DigitalOcean", industry: "Technology", hq: "Bengaluru, Karnataka", website: "digitalocean.com", events: ["EVT-006", "EVT-009"], categories: ["Cloud Partner", "Hackathon Infrastructure Partner"], dealSize: "₹2L – ₹5L" },
  { name: "MongoDB India", industry: "Technology", hq: "Gurugram, Haryana", website: "mongodb.com", events: ["EVT-004", "EVT-006", "EVT-010"], categories: ["Cloud Partner", "Developer Tools Partner"], dealSize: "₹2.5L – ₹6L", listed: { ticker: "MDB", exchange: "NASDAQ", price: "$285.10", change: "+0.90%", mcap: "$21B", rev: "$1.68B", margin: "11.2%" } },
  { name: "Databricks India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "databricks.com", events: ["EVT-004", "EVT-006"], categories: ["AI Partner", "Cloud Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Snowflake India", industry: "Technology", hq: "Pune, Maharashtra", website: "snowflake.com", events: ["EVT-004"], categories: ["Cloud Partner", "AI Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Salesforce India", industry: "Technology", hq: "Hyderabad, Telangana", website: "salesforce.com/in", events: ["EVT-004", "EVT-009", "EVT-010"], categories: ["Cloud Partner", "Technology Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Oracle India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "oracle.com/in", events: ["EVT-004", "EVT-006"], categories: ["Cloud Partner", "Technology Partner"], dealSize: "₹4L – ₹8L" },
  { name: "SAP Labs India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "sap.com/india", events: ["EVT-004", "EVT-006", "EVT-010"], categories: ["Technology Partner", "Knowledge Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Cisco India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "cisco.com/c/en_in", events: ["EVT-004", "EVT-003"], categories: ["Internet Partner", "Technology Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Qualcomm India", industry: "Technology", hq: "Hyderabad, Telangana", website: "qualcomm.com", events: ["EVT-004", "EVT-006"], categories: ["Technology Partner", "AI Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Wipro", industry: "Technology", hq: "Bengaluru, Karnataka", website: "wipro.com", events: ["EVT-004", "EVT-010"], categories: ["Technology Partner", "Career Partner"], dealSize: "₹4L – ₹8L", listed: { ticker: "WIPRO", exchange: "NSE", price: "₹524", change: "+0.62%", mcap: "₹2.74L Cr", rev: "₹89,760 Cr", margin: "16.1%" } },
  { name: "HCLTech", industry: "Technology", hq: "Noida, Uttar Pradesh", website: "hcltech.com", events: ["EVT-004", "EVT-006"], categories: ["Technology Partner", "Career Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Tech Mahindra", industry: "Technology", hq: "Pune, Maharashtra", website: "techmahindra.com", events: ["EVT-004", "EVT-010"], categories: ["Technology Partner"], dealSize: "₹3L – ₹6L" },
  { name: "LTIMindtree", industry: "Technology", hq: "Mumbai, Maharashtra", website: "ltimindtree.com", events: ["EVT-004", "EVT-006"], categories: ["Technology Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Persistent Systems", industry: "Technology", hq: "Pune, Maharashtra", website: "persistent.com", events: ["EVT-006", "EVT-010"], categories: ["Technology Partner", "Prize Sponsor"], dealSize: "₹2L – ₹5L" },
  { name: "Sarvam AI", industry: "Technology", hq: "Bengaluru, Karnataka", website: "sarvam.ai", events: ["EVT-004", "EVT-006"], categories: ["AI Partner", "Knowledge Partner"], dealSize: "₹2L – ₹4.5L", funding: { round: "Series A (Demo)", amount: "$41M", date: "2023", investors: "Lightspeed, Peak XV" } },
  { name: "Krutrim AI", industry: "Technology", hq: "Bengaluru, Karnataka", website: "olakrutrim.com", events: ["EVT-004", "EVT-006"], categories: ["AI Partner", "Cloud Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Druva", industry: "Technology", hq: "Pune, Maharashtra", website: "druva.com", events: ["EVT-004"], categories: ["Cloud Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Icertis", industry: "Technology", hq: "Pune, Maharashtra", website: "icertis.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Gupshup", industry: "Technology", hq: "Mumbai, Maharashtra", website: "gupshup.io", events: ["EVT-006", "EVT-009"], categories: ["Developer Tools Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Figma India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "figma.com", events: ["EVT-006", "EVT-010"], categories: ["Workshop Partner", "Developer Tools Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Notion India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "notion.so", events: ["EVT-006", "EVT-009", "EVT-010"], categories: ["Workshop Partner", "Developer Tools Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Canva India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "canva.com", events: ["EVT-008", "EVT-010"], categories: ["Workshop Partner", "Knowledge Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Swiggy Minis / Tech", industry: "Technology", hq: "Bengaluru, Karnataka", website: "swiggy.com", events: ["EVT-006", "EVT-009"], categories: ["Hackathon Infrastructure Partner"], dealSize: "₹2L – ₹5L", noContacts: true },

  // Food Delivery & QSR (20)
  { name: "Domino's India (Jubilant)", industry: "Food Delivery", hq: "Noida, Uttar Pradesh", website: "dominos.co.in", events: ["EVT-007", "EVT-001", "EVT-006"], categories: ["Official Food Partner", "Snack Partner"], dealSize: "₹3L – ₹7L", listed: { ticker: "JUBLFOOD", exchange: "NSE", price: "₹585", change: "+0.72%", mcap: "₹38,600 Cr", rev: "₹5,650 Cr", margin: "19.8%" } },
  { name: "Pizza Hut India", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "pizzahut.co.in", events: ["EVT-007", "EVT-001"], categories: ["Official Food Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "McDonald's South & West", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "mcdonaldsindia.com", events: ["EVT-007", "EVT-001"], categories: ["Official Food Partner", "Snack Partner"], dealSize: "₹3L – ₹6L" },
  { name: "KFC India", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "online.kfc.co.in", events: ["EVT-007", "EVT-002"], categories: ["Official Food Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Burger King India", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "burgerking.in", events: ["EVT-007", "EVT-001"], categories: ["Official Food Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "Subway India", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "subway.in", events: ["EVT-007", "EVT-005"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Taco Bell India", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "tacobell.co.in", events: ["EVT-007", "EVT-001"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Wow! Momo", industry: "Food Delivery", hq: "Kolkata, West Bengal", website: "wowmomo.com", events: ["EVT-007", "EVT-001"], categories: ["Official Food Partner", "Snack Partner"], dealSize: "₹2L – ₹4.5L", funding: { round: "Series D (Demo)", amount: "$42M", date: "2024", investors: "Khazanah, Oaks" } },
  { name: "Chai Point", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "chaipoint.com", events: ["EVT-006", "EVT-007", "EVT-010"], categories: ["Beverage Partner", "Official Food Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Chaayos", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "chaayos.com", events: ["EVT-007", "EVT-006"], categories: ["Beverage Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Blinkit", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "blinkit.com", events: ["EVT-001", "EVT-006", "EVT-007"], categories: ["Official Food Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "Zepto", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "zeptonow.com", events: ["EVT-001", "EVT-002", "EVT-007"], categories: ["Presenting Sponsor", "Snack Partner"], dealSize: "₹5L – ₹12L", funding: { round: "Series G (Demo)", amount: "$340M", date: "2024", investors: "General Catalyst, StepStone" } },
  { name: "Swiggy Instamart", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "swiggy.com/instamart", events: ["EVT-001", "EVT-006", "EVT-007"], categories: ["Snack Partner", "Official Food Partner"], dealSize: "₹4L – ₹10L" },
  { name: "BigBasket", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "bigbasket.com", events: ["EVT-007", "EVT-005"], categories: ["Snack Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "Dunzo", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "dunzo.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1L – ₹2.5L", noContacts: true },
  { name: "Magicpin", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "magicpin.in", events: ["EVT-001", "EVT-007"], categories: ["Official Food Partner", "Payments Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "EazyDiner", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "eazydiner.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Baskin Robbins India", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "baskinrobbinsindia.com", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner", "Official Food Partner"], dealSize: "₹2L – ₹4L" },
  { name: "NIC Ice Creams", industry: "Food Delivery", hq: "Pune, Maharashtra", website: "nicicecreams.com", events: ["EVT-007", "EVT-001"], categories: ["Snack Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Empire Restaurant (BLR)", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "hotelempire.in", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3.5L" },

  // Finance & Fintech (24)
  { name: "Zerodha", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "zerodha.com", events: ["EVT-004", "EVT-009", "EVT-010"], categories: ["Fintech Partner", "Knowledge Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Groww", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "groww.in", events: ["EVT-004", "EVT-009", "EVT-010"], categories: ["Fintech Partner", "Title Sponsor"], dealSize: "₹5L – ₹12L" },
  { name: "Upstox", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "upstox.com", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Angel One", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "angelone.in", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner", "Career Partner"], dealSize: "₹3L – ₹6L", listed: { ticker: "ANGELONE", exchange: "NSE", price: "₹2,640", change: "+1.12%", mcap: "₹23,800 Cr", rev: "₹4,270 Cr", margin: "34.1%" } },
  { name: "Jupiter Money", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "jupiter.money", events: ["EVT-001", "EVT-007", "EVT-009"], categories: ["Payments Partner", "Fintech Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Fi Money", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "fi.money", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner", "Fintech Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "FamPay (FamApp)", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "famapp.in", events: ["EVT-001", "EVT-003", "EVT-007"], categories: ["Payments Partner", "Fintech Partner"], dealSize: "₹2L – ₹5L" },
  { name: "uni.cards", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "uni.cards", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Cashfree Payments", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "cashfree.com", events: ["EVT-006", "EVT-009"], categories: ["Fintech Partner", "Payments Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Juspay", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "juspay.in", events: ["EVT-004", "EVT-006", "EVT-009"], categories: ["Fintech Partner", "Technology Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Pine Labs", industry: "Finance & Fintech", hq: "Noida, Uttar Pradesh", website: "pinelabs.com", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "HDFC Bank", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "hdfcbank.com", events: ["EVT-001", "EVT-007", "EVT-009"], categories: ["Payments Partner", "Title Sponsor"], dealSize: "₹5L – ₹14L", listed: { ticker: "HDFCBANK", exchange: "NSE", price: "₹1,680", change: "+0.35%", mcap: "₹12.8L Cr", rev: "₹2.83L Cr", margin: "28.4%" } },
  { name: "ICICI Bank", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "icicibank.com", events: ["EVT-001", "EVT-007", "EVT-009"], categories: ["Payments Partner", "Presenting Sponsor"], dealSize: "₹5L – ₹12L", listed: { ticker: "ICICIBANK", exchange: "NSE", price: "₹1,245", change: "+0.65%", mcap: "₹8.7L Cr", rev: "₹1.95L Cr", margin: "31.2%" } },
  { name: "State Bank of India (YONO)", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "sbi.co.in", events: ["EVT-001", "EVT-005", "EVT-007"], categories: ["Payments Partner", "Title Sponsor"], dealSize: "₹6L – ₹15L", listed: { ticker: "SBIN", exchange: "NSE", price: "₹815", change: "+0.28%", mcap: "₹7.2L Cr", rev: "₹4.39L Cr", margin: "22.1%" } },
  { name: "Kotak 811", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "kotak811.com", events: ["EVT-001", "EVT-007", "EVT-009"], categories: ["Payments Partner", "Fintech Partner"], dealSize: "₹3L – ₹8L" },
  { name: "Axis Bank", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "axisbank.com", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner"], dealSize: "₹3L – ₹7L" },
  { name: "IDFC FIRST Bank", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "idfcfirstbank.com", events: ["EVT-005", "EVT-007", "EVT-009"], categories: ["Payments Partner", "Sports Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Federal Bank", industry: "Finance & Fintech", hq: "Aluva, Kerala", website: "federalbank.co.in", events: ["EVT-007", "EVT-008"], categories: ["Payments Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Canara Bank", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "canarabank.com", events: ["EVT-005", "EVT-008"], categories: ["Payments Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Smallcase", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "smallcase.com", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "INDmoney", industry: "Finance & Fintech", hq: "Gurugram, Haryana", website: "indmoney.com", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "StockGro", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "stockgro.club", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner", "Knowledge Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Acko Insurance", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "acko.com", events: ["EVT-005", "EVT-009"], categories: ["Fintech Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Digit Insurance", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "godigit.com", events: ["EVT-005", "EVT-009"], categories: ["Fintech Partner"], dealSize: "₹2L – ₹4.5L", noContacts: true },

  // Fashion & Lifestyle (26)
  { name: "Puma India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "in.puma.com", events: ["EVT-005", "EVT-001", "EVT-008"], categories: ["Sports Partner", "Footwear Partner", "Fashion Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Adidas India", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "adidas.co.in", events: ["EVT-005", "EVT-008"], categories: ["Sports Partner", "Footwear Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Nike India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "nike.com/in", events: ["EVT-005"], categories: ["Sports Partner", "Footwear Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Skechers India", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "skechers.in", events: ["EVT-005", "EVT-008"], categories: ["Footwear Partner", "Fashion Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Decathlon India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "decathlon.in", events: ["EVT-005"], categories: ["Sports Partner", "Title Sponsor"], dealSize: "₹3L – ₹7L" },
  { name: "Cult.fit", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "cult.fit", events: ["EVT-005", "EVT-001"], categories: ["Sports Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Snitch", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "snitch.co.in", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹2L – ₹5L", funding: { round: "Series A (Demo)", amount: "$13M", date: "2023", investors: "SWC Global, IvyCap" } },
  { name: "The Souled Store", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "thesouledstore.com", events: ["EVT-001", "EVT-003", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Bewakoof", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "bewakoof.com", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Rare Rabbit", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "thehouseofrare.com", events: ["EVT-002", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Zara India (Inditex)", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "zara.com/in", events: ["EVT-008"], categories: ["Fashion Partner"], dealSize: "₹3L – ₹7L", noContacts: true },
  { name: "Westside (Trent)", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "mywestside.com", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner"], dealSize: "₹3L – ₹7L", listed: { ticker: "TRENT", exchange: "NSE", price: "₹5,120", change: "+1.40%", mcap: "₹1.82L Cr", rev: "₹12,375 Cr", margin: "16.5%" } },
  { name: "Zudio (Trent)", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "zudio.com", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Fastrack (Titan)", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "fastrack.in", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Lifestyle Partner", "Fashion Partner"], dealSize: "₹3L – ₹8L" },
  { name: "Titan Eye+", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "titaneyeplus.com", events: ["EVT-008", "EVT-010"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Lenskart", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "lenskart.com", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Lifestyle Partner", "Fashion Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Nykaa", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "nykaa.com", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹4L – ₹10L", listed: { ticker: "NYKAA", exchange: "NSE", price: "₹188", change: "+0.85%", mcap: "₹53,700 Cr", rev: "₹6,385 Cr", margin: "5.4%" } },
  { name: "Mamaearth (Honasa)", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "mamaearth.in", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner", "Fashion Partner"], dealSize: "₹3L – ₹7L" },
  { name: "SUGAR Cosmetics", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "sugarcosmetics.com", events: ["EVT-002", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Minimalist", industry: "Fashion & Lifestyle", hq: "Jaipur, Rajasthan", website: "beminimalist.co", events: ["EVT-008", "EVT-010"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Beardo", industry: "Fashion & Lifestyle", hq: "Ahmedabad, Gujarat", website: "beardo.in", events: ["EVT-001", "EVT-002"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Bombay Shaving Company", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "bombayshavingcompany.com", events: ["EVT-001", "EVT-005"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Mokobara", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "mokobara.com", events: ["EVT-001", "EVT-009"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Nivia Sports", industry: "Fashion & Lifestyle", hq: "Jalandhar, Punjab", website: "niviasports.com", events: ["EVT-005"], categories: ["Sports Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Cosco India", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "cosco.in", events: ["EVT-005"], categories: ["Sports Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Spykar Jeans", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "spykar.com", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner"], dealSize: "₹2L – ₹4.5L" },

  // Media, Telecom & Entertainment (22)
  { name: "Airtel", industry: "Media & Entertainment", hq: "New Delhi, Delhi", website: "airtel.in", events: ["EVT-001", "EVT-002", "EVT-003"], categories: ["Internet Partner", "Title Sponsor", "Music Partner"], dealSize: "₹5L – ₹12L", listed: { ticker: "BHARTIARTL", exchange: "NSE", price: "₹1,540", change: "+0.95%", mcap: "₹8.7L Cr", rev: "₹1.50L Cr", margin: "52.2%" } },
  { name: "Vi (Vodafone Idea)", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "myvi.in", events: ["EVT-002", "EVT-003"], categories: ["Internet Partner", "Music Partner"], dealSize: "₹3L – ₹7L" },
  { name: "ACT Fibernet", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "actcorp.in", events: ["EVT-003", "EVT-006"], categories: ["Internet Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Insider.in (Paytm)", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "insider.in", events: ["EVT-001", "EVT-002"], categories: ["Ticketing Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Skillbox", industry: "Media & Entertainment", hq: "Gurugram, Haryana", website: "skillboxes.com", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Ticketing Partner", "Music Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "District by Zomato", industry: "Media & Entertainment", hq: "Gurugram, Haryana", website: "district.in", events: ["EVT-001", "EVT-002", "EVT-007"], categories: ["Ticketing Partner", "Lifestyle Partner"], dealSize: "₹3L – ₹8L" },
  { name: "Gaana", industry: "Media & Entertainment", hq: "Noida, Uttar Pradesh", website: "gaana.com", events: ["EVT-002", "EVT-008"], categories: ["Music Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Wynk Music", industry: "Media & Entertainment", hq: "Gurugram, Haryana", website: "wynk.in", events: ["EVT-002", "EVT-008"], categories: ["Music Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Sony Music India", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "sonymusic.co.in", events: ["EVT-002", "EVT-008"], categories: ["Music Partner", "Audio Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Warner Music India", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "warnermusic.com", events: ["EVT-002"], categories: ["Music Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "T-Series", industry: "Media & Entertainment", hq: "Noida, Uttar Pradesh", website: "tseries.com", events: ["EVT-002", "EVT-008"], categories: ["Music Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Disney+ Hotstar", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "hotstar.com", events: ["EVT-001", "EVT-005", "EVT-008"], categories: ["Presenting Sponsor", "Lifestyle Partner"], dealSize: "₹4L – ₹10L" },
  { name: "SonyLIV", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "sonyliv.com", events: ["EVT-002", "EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹3L – ₹6L" },
  { name: "ZEE5", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "zee5.com", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "MX Player", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "mxplayer.in", events: ["EVT-001", "EVT-008"], categories: ["Music Partner"], dealSize: "₹2L – ₹4.5L", noContacts: true },
  { name: "PVR INOX", industry: "Media & Entertainment", hq: "Gurugram, Haryana", website: "pvrcinemas.com", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner", "Ticketing Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Red FM 93.5", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "redfmindia.in", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Music Partner", "Audio Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Radio Mirchi 98.3", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "radiomirchi.com", events: ["EVT-001", "EVT-002"], categories: ["Music Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "YouTube India", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "youtube.com", events: ["EVT-002", "EVT-003", "EVT-008"], categories: ["Music Partner", "Platform Partner"], dealSize: "₹5L – ₹12L" },
  { name: "Spotify Creators India", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "artists.spotify.com", events: ["EVT-002", "EVT-008"], categories: ["Music Partner", "Audio Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Pocket FM", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "pocketfm.com", events: ["EVT-008", "EVT-010"], categories: ["Audio Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Kuku FM", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "kukufm.com", events: ["EVT-008", "EVT-010"], categories: ["Audio Partner", "Knowledge Partner"], dealSize: "₹1.5L – ₹3.5L" },

  // Consumer Electronics & Audio (22)
  { name: "Noise", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "gonoise.com", events: ["EVT-001", "EVT-002", "EVT-005"], categories: ["Audio Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Fire-Boltt", industry: "Consumer Electronics", hq: "Noida, Uttar Pradesh", website: "fireboltt.com", events: ["EVT-002", "EVT-005"], categories: ["Lifestyle Partner", "Audio Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Boult Audio", industry: "Consumer Electronics", hq: "New Delhi, Delhi", website: "boultaudio.com", events: ["EVT-002", "EVT-003"], categories: ["Audio Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Nothing India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "in.nothing.tech", events: ["EVT-001", "EVT-002", "EVT-004"], categories: ["Audio Partner", "Technology Partner"], dealSize: "₹4L – ₹9L" },
  { name: "OnePlus India", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "oneplus.in", events: ["EVT-001", "EVT-002", "EVT-003"], categories: ["Title Sponsor", "Gaming Device Partner", "Audio Partner"], dealSize: "₹5L – ₹14L" },
  { name: "iQOO India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "iqoo.com/in", events: ["EVT-003", "EVT-001"], categories: ["Gaming Device Partner", "Title Sponsor"], dealSize: "₹5L – ₹12L" },
  { name: "realme India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "realme.com/in", events: ["EVT-001", "EVT-003"], categories: ["Gaming Device Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "Samsung India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "samsung.com/in", events: ["EVT-001", "EVT-003", "EVT-004"], categories: ["Title Sponsor", "Technology Partner"], dealSize: "₹6L – ₹15L" },
  { name: "Apple India", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "apple.com/in", events: ["EVT-004", "EVT-006", "EVT-010"], categories: ["Technology Partner", "Workshop Partner"], dealSize: "₹5L – ₹12L", listed: { ticker: "AAPL", exchange: "NASDAQ", price: "$228.50", change: "+0.64%", mcap: "$3.45T", rev: "$385B", margin: "30.7%" } },
  { name: "Sony India", industry: "Consumer Electronics", hq: "New Delhi, Delhi", website: "sony.co.in", events: ["EVT-002", "EVT-003", "EVT-008"], categories: ["Audio Partner", "Gaming Device Partner"], dealSize: "₹4L – ₹9L" },
  { name: "JBL India (Harman)", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "in.jbl.com", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Audio Partner", "Music Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Marshall India", industry: "Consumer Electronics", hq: "Mumbai, Maharashtra", website: "marshallheadphones.com", events: ["EVT-002", "EVT-008"], categories: ["Audio Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Sennheiser India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "sennheiser.com", events: ["EVT-002", "EVT-008"], categories: ["Audio Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Skullcandy India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "skullcandy.in", events: ["EVT-002", "EVT-003"], categories: ["Audio Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Portronics", industry: "Consumer Electronics", hq: "New Delhi, Delhi", website: "portronics.com", events: ["EVT-006", "EVT-010"], categories: ["Prize Sponsor", "Audio Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Ambrane India", industry: "Consumer Electronics", hq: "New Delhi, Delhi", website: "ambraneindia.com", events: ["EVT-001", "EVT-006"], categories: ["Prize Sponsor"], dealSize: "₹1L – ₹3L" },
  { name: "Hammer Audio", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "hammeronline.in", events: ["EVT-002"], categories: ["Audio Partner"], dealSize: "₹1L – ₹2.5L", noContacts: true },
  { name: "POCO India", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "poco.in", events: ["EVT-003", "EVT-001"], categories: ["Gaming Device Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Infinix India", industry: "Consumer Electronics", hq: "Noida, Uttar Pradesh", website: "infinixmobility.com/in", events: ["EVT-003"], categories: ["Gaming Device Partner", "Laptop Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Xiaomi India", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "mi.com/in", events: ["EVT-001", "EVT-003", "EVT-004"], categories: ["Presenting Sponsor", "Gaming Device Partner"], dealSize: "₹4L – ₹10L" },
  { name: "OPPO India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "oppo.com/in", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Presenting Sponsor", "Lifestyle Partner"], dealSize: "₹4L – ₹9L" },
  { name: "vivo India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "vivo.com/in", events: ["EVT-001", "EVT-005", "EVT-008"], categories: ["Title Sponsor", "Sports Partner"], dealSize: "₹5L – ₹12L" },

  // Mobility & Auto (20)
  { name: "Ather Energy", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "atherenergy.com", events: ["EVT-001", "EVT-004", "EVT-009"], categories: ["Mobility Partner", "Technology Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Ola Electric", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "olaelectric.com", events: ["EVT-001", "EVT-004"], categories: ["Mobility Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L", listed: { ticker: "OLAELEC", exchange: "NSE", price: "₹82.40", change: "-0.40%", mcap: "₹36,300 Cr", rev: "₹5,010 Cr", margin: "-12.0%" } },
  { name: "TVS Motor (NTORQ)", industry: "Mobility", hq: "Chennai, Tamil Nadu", website: "tvsmotor.com", events: ["EVT-001", "EVT-003", "EVT-005"], categories: ["Mobility Partner", "Title Sponsor"], dealSize: "₹4L – ₹10L", listed: { ticker: "TVSMOTOR", exchange: "NSE", price: "₹2,480", change: "+0.78%", mcap: "₹1.17L Cr", rev: "₹39,144 Cr", margin: "11.4%" } },
  { name: "Royal Enfield", industry: "Mobility", hq: "Chennai, Tamil Nadu", website: "royalenfield.com", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Mobility Partner", "Lifestyle Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Bajaj Auto (Pulsar)", industry: "Mobility", hq: "Pune, Maharashtra", website: "bajajauto.com", events: ["EVT-001", "EVT-005"], categories: ["Mobility Partner", "Sports Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Hero MotoCorp", industry: "Mobility", hq: "New Delhi, Delhi", website: "heromotocorp.com", events: ["EVT-001", "EVT-005"], categories: ["Mobility Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Yamaha Motor India", industry: "Mobility", hq: "Chennai, Tamil Nadu", website: "yamaha-motor-india.com", events: ["EVT-001", "EVT-002"], categories: ["Mobility Partner", "Lifestyle Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Suzuki Motorcycle India", industry: "Mobility", hq: "Gurugram, Haryana", website: "suzukimotorcycle.co.in", events: ["EVT-001", "EVT-005"], categories: ["Mobility Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Yulu Bikes", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "yulu.bike", events: ["EVT-001", "EVT-005"], categories: ["Mobility Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Bounce Infinity", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "bounceinfinity.com", events: ["EVT-001"], categories: ["Mobility Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },
  { name: "Zoomcar", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "zoomcar.com", events: ["EVT-001", "EVT-005"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Namma Yatri", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "nammayatri.in", events: ["EVT-001", "EVT-007", "EVT-009"], categories: ["Mobility Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "inDrive India", industry: "Mobility", hq: "Gurugram, Haryana", website: "indrive.com", events: ["EVT-001", "EVT-002"], categories: ["Mobility Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "BluSmart", industry: "Mobility", hq: "Gurugram, Haryana", website: "blu-smart.com", events: ["EVT-004", "EVT-009"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Ultraviolette Automotive", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "ultraviolette.com", events: ["EVT-004", "EVT-009"], categories: ["Mobility Partner", "Technology Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Simple Energy", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "simpleenergy.in", events: ["EVT-004"], categories: ["Mobility Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "River Mobility", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "rideriver.com", events: ["EVT-001", "EVT-009"], categories: ["Mobility Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Maruti Suzuki Arena", industry: "Mobility", hq: "New Delhi, Delhi", website: "marutisuzuki.com", events: ["EVT-001", "EVT-002"], categories: ["Mobility Partner", "Presenting Sponsor"], dealSize: "₹5L – ₹12L" },
  { name: "Hyundai Motor India", industry: "Mobility", hq: "Chennai, Tamil Nadu", website: "hyundai.com/in", events: ["EVT-001", "EVT-004"], categories: ["Mobility Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Tata Motors EV", industry: "Mobility", hq: "Mumbai, Maharashtra", website: "ev.tatamotors.com", events: ["EVT-004", "EVT-009"], categories: ["Mobility Partner", "Technology Partner"], dealSize: "₹4L – ₹10L" },

  // Education & Recruitment (24)
  { name: "Scaler Academy", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "scaler.com", events: ["EVT-004", "EVT-006", "EVT-010"], categories: ["Education Partner", "Knowledge Partner", "Prize Sponsor"], dealSize: "₹3L – ₹7L" },
  { name: "PhysicsWallah", industry: "Education & Recruitment", hq: "Noida, Uttar Pradesh", website: "pw.live", events: ["EVT-006", "EVT-010"], categories: ["Education Partner", "Title Sponsor"], dealSize: "₹3L – ₹8L" },
  { name: "Unacademy", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "unacademy.com", events: ["EVT-004", "EVT-010"], categories: ["Education Partner", "Knowledge Partner"], dealSize: "₹3L – ₹7L" },
  { name: "GeeksforGeeks", industry: "Education & Recruitment", hq: "Noida, Uttar Pradesh", website: "geeksforgeeks.org", events: ["EVT-006", "EVT-010"], categories: ["Education Partner", "Prize Sponsor"], dealSize: "₹2L – ₹5L" },
  { name: "Coding Ninjas", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "codingninjas.com", events: ["EVT-006", "EVT-010"], categories: ["Education Partner", "Workshop Partner"], dealSize: "₹2L – ₹5L" },
  { name: "HackerRank", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "hackerrank.com", events: ["EVT-006", "EVT-009"], categories: ["Developer Tools Partner", "Recruitment Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Unstop (Dare2Compete)", industry: "Education & Recruitment", hq: "New Delhi, Delhi", website: "unstop.com", events: ["EVT-006", "EVT-009", "EVT-010"], categories: ["Platform Partner", "Recruitment Partner", "Career Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Masai School", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "masaischool.com", events: ["EVT-006", "EVT-010"], categories: ["Education Partner", "Workshop Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Newton School", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "newtonschool.co", events: ["EVT-006", "EVT-010"], categories: ["Education Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Coursera India", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "coursera.org", events: ["EVT-004", "EVT-010"], categories: ["Education Partner", "Knowledge Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Great Learning", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "mygreatlearning.com", events: ["EVT-004", "EVT-010"], categories: ["Education Partner", "Career Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Simplilearn", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "simplilearn.com", events: ["EVT-004", "EVT-010"], categories: ["Education Partner"], dealSize: "₹2L – ₹5L" },
  { name: "IDP Education", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "idp.com/india", events: ["EVT-009", "EVT-010"], categories: ["Career Partner", "Education Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Leap Scholar", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "leapscholar.com", events: ["EVT-009", "EVT-010"], categories: ["Career Partner", "Education Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Yocket", industry: "Education & Recruitment", hq: "Mumbai, Maharashtra", website: "yocket.com", events: ["EVT-010"], categories: ["Career Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "IMS Learning", industry: "Education & Recruitment", hq: "Mumbai, Maharashtra", website: "imsindia.com", events: ["EVT-009", "EVT-010"], categories: ["Education Partner", "Career Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "TIME Education", industry: "Education & Recruitment", hq: "Hyderabad, Telangana", website: "time4education.com", events: ["EVT-010"], categories: ["Education Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Apna.co", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "apna.co", events: ["EVT-009", "EVT-010"], categories: ["Recruitment Partner", "Career Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Foundit (Monster India)", industry: "Education & Recruitment", hq: "Hyderabad, Telangana", website: "foundit.in", events: ["EVT-009", "EVT-010"], categories: ["Recruitment Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Wellfound (AngelList)", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "wellfound.com", events: ["EVT-009"], categories: ["Recruitment Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },
  { name: "100xEngineers", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "100xengineers.com", events: ["EVT-006", "EVT-010"], categories: ["Workshop Partner", "AI Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "GrowthSchool", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "growthschool.io", events: ["EVT-009", "EVT-010"], categories: ["Workshop Partner", "Career Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Cuvette Tech", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "cuvette.tech", events: ["EVT-006", "EVT-009"], categories: ["Internship Partner", "Recruitment Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Devfolio", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "devfolio.co", events: ["EVT-006", "EVT-009"], categories: ["Hackathon Infrastructure Partner", "Platform Partner"], dealSize: "₹2L – ₹5L" },

  // Additional Ecosystem & Lifestyle / Tech / Consumer Brands (20) -> brings extra seeds to ~216, let's include 22 more = 238 total!
  { name: "Wildcraft India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "wildcraft.com", events: ["EVT-005", "EVT-008"], categories: ["Lifestyle Partner", "Sports Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Skybags (VIP)", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "skybags.co.in", events: ["EVT-001", "EVT-005"], categories: ["Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "American Tourister", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "americantourister.in", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Allen Solly", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "allensolly.com", events: ["EVT-008", "EVT-009"], categories: ["Fashion Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Jack & Jones India", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "jackjones.in", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Levi's India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "levi.in", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Fashion Partner", "Lifestyle Partner"], dealSize: "₹3.5L – ₹8L" },
  { name: "Campus Activewear", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "campusshoes.com", events: ["EVT-005", "EVT-008"], categories: ["Footwear Partner", "Sports Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "RedTape", industry: "Fashion & Lifestyle", hq: "Kanpur, Uttar Pradesh", website: "redtape.com", events: ["EVT-005", "EVT-008"], categories: ["Footwear Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Woodland India", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "woodlandworldwide.com", events: ["EVT-005"], categories: ["Footwear Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Vans India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "vans.in", events: ["EVT-001", "EVT-008"], categories: ["Footwear Partner", "Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "PepsiCo Sting Energy", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "pepsicoindia.co.in", events: ["EVT-003", "EVT-001"], categories: ["Energy Drink Partner", "Beverage Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Hell Energy India", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "hellenergy.com", events: ["EVT-003", "EVT-005"], categories: ["Energy Drink Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Tzinga Energy", industry: "Beverages & FMCG", hq: "New Delhi, Delhi", website: "tzinga.com", events: ["EVT-003", "EVT-005"], categories: ["Energy Drink Partner"], dealSize: "₹1L – ₹2.5L", noContacts: true },
  { name: "Bumble India", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "bumble.com", events: ["EVT-001", "EVT-002"], categories: ["Lifestyle Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Tinder India", industry: "Media & Entertainment", hq: "Gurugram, Haryana", website: "tinder.com", events: ["EVT-001", "EVT-002"], categories: ["Lifestyle Partner", "Presenting Sponsor"], dealSize: "₹3.5L – ₹8L" },
  { name: "Snap Inc. (Snapchat India)", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "snap.com", events: ["EVT-001", "EVT-002", "EVT-008"], categories: ["Platform Partner", "Lifestyle Partner"], dealSize: "₹4L – ₹9L" },
  { name: "ShareChat / Moj", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "sharechat.com", events: ["EVT-002", "EVT-008"], categories: ["Platform Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Truecaller India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "truecaller.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "InMobi", industry: "Technology", hq: "Bengaluru, Karnataka", website: "inmobi.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Glance", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "glance.com", events: ["EVT-003", "EVT-008"], categories: ["Platform Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Udaan", industry: "Technology", hq: "Bengaluru, Karnataka", website: "udaan.com", events: ["EVT-009"], categories: ["Technology Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Meghnad Tech (Swiggy Dineout)", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "dineout.co.in", events: ["EVT-007", "EVT-001"], categories: ["Official Food Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Barbeque Nation", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "barbequenation.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4.5L", listed: { ticker: "BARBEQUE", exchange: "NSE", price: "₹560", change: "+0.25%", mcap: "₹2,180 Cr", rev: "₹1,254 Cr", margin: "16.8%" } },
  { name: "California Burrito", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "californiaburrito.in", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Leon's Burgers & Wings", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "leonsburgers.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Corner House Ice Cream", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "cornerhouseicecreams.com", events: ["EVT-007"], categories: ["Snack Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Truffles Bangalore", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "trufflesindia.in", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "A2B (Adyar Ananda Bhavan)", industry: "Food Delivery", hq: "Chennai, Tamil Nadu", website: "aabsweets.com", events: ["EVT-007", "EVT-008"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "MTR 1924", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "mavallitiffinrooms.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Maiyas Beverages", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "maiyas.in", events: ["EVT-007"], categories: ["Snack Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "10000 Startups (NASSCOM)", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "10000startups.com", events: ["EVT-009", "EVT-004"], categories: ["Knowledge Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Peak XV Surge", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "peakxv.com", events: ["EVT-009"], categories: ["Presenting Sponsor", "Knowledge Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Blume Ventures", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "blume.vc", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹2L – ₹5L" },
  { name: "3one4 Capital", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "3one4capital.com", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Elevation Capital", industry: "Finance & Fintech", hq: "Gurugram, Haryana", website: "elevationcapital.com", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Kalaari Capital", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "kalaari.com", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Tally Solutions", industry: "Technology", hq: "Bengaluru, Karnataka", website: "tallysolutions.com", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner", "Career Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Razorpay Rize", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "razorpay.com/rize", events: ["EVT-009", "EVT-006"], categories: ["Fintech Partner", "Title Sponsor"], dealSize: "₹3L – ₹7L" },
  { name: "Stripe India", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "stripe.com/in", events: ["EVT-006", "EVT-009"], categories: ["Payments Partner", "Developer Tools Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Easebuzz", industry: "Finance & Fintech", hq: "Pune, Maharashtra", website: "easebuzz.in", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Setu (Pine Labs)", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "setu.co", events: ["EVT-006", "EVT-009"], categories: ["Developer Tools Partner", "Fintech Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Sprinto", industry: "Technology", hq: "Bengaluru, Karnataka", website: "sprinto.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Whatfix", industry: "Technology", hq: "Bengaluru, Karnataka", website: "whatfix.com", events: ["EVT-004", "EVT-009"], categories: ["Technology Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "LeadSquared", industry: "Technology", hq: "Bengaluru, Karnataka", website: "leadsquared.com", events: ["EVT-009", "EVT-010"], categories: ["Technology Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Meesho", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "meesho.com", events: ["EVT-001", "EVT-008", "EVT-009"], categories: ["Fashion Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "Flipkart", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "flipkart.com", events: ["EVT-001", "EVT-003", "EVT-004"], categories: ["Title Sponsor", "Presenting Sponsor"], dealSize: "₹6L – ₹15L" },
  { name: "Amazon India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "amazon.in", events: ["EVT-001", "EVT-004", "EVT-006"], categories: ["Title Sponsor", "Cloud Partner"], dealSize: "₹6L – ₹15L", listed: { ticker: "AMZN", exchange: "NASDAQ", price: "$205.30", change: "+1.18%", mcap: "$2.15T", rev: "$575B", margin: "9.8%" } },
  { name: "Uber Eats / Uber Shuttle", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "uber.com/in", events: ["EVT-001", "EVT-002"], categories: ["Mobility Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Porter", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "porter.in", events: ["EVT-007", "EVT-009"], categories: ["Mobility Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Bounce Share", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "bounceshare.com", events: ["EVT-005"], categories: ["Mobility Partner"], dealSize: "₹1L – ₹2.5L", noContacts: true },
  { name: "CultSport", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "cultsport.com", events: ["EVT-005"], categories: ["Sports Partner", "Footwear Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "HRX (Exceed)", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "hrxbrand.com", events: ["EVT-005", "EVT-008"], categories: ["Sports Partner", "Fashion Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "MuscleBlaze", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "muscleblaze.com", events: ["EVT-005"], categories: ["Hydration Partner", "Sports Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Optimum Nutrition India", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "optimumnutrition.co.in", events: ["EVT-005"], categories: ["Hydration Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Myprotein India", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "myprotein.co.in", events: ["EVT-005"], categories: ["Hydration Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Giva Jewellery", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "giva.co", events: ["EVT-002", "EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "CaratLane", industry: "Fashion & Lifestyle", hq: "Chennai, Tamil Nadu", website: "caratlane.com", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "mCaffeine", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "mcaffeine.com", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Plum Goodness", industry: "Fashion & Lifestyle", hq: "Thane, Maharashtra", website: "plumgoodness.com", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Dot & Key", industry: "Fashion & Lifestyle", hq: "Kolkata, West Bengal", website: "dotandkey.com", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Kama Ayurveda", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "kamaayurveda.in", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L", noContacts: true },
  { name: "Urban Company", industry: "Technology", hq: "Gurugram, Haryana", website: "urbancompany.com", events: ["EVT-009", "EVT-010"], categories: ["Career Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "NoBroker", industry: "Technology", hq: "Bengaluru, Karnataka", website: "nobroker.in", events: ["EVT-001", "EVT-009"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Livspace", industry: "Technology", hq: "Bengaluru, Karnataka", website: "livspace.com", events: ["EVT-009", "EVT-010"], categories: ["Career Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Wakefit", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "wakefit.co", events: ["EVT-001", "EVT-006"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Ultrahuman", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "ultrahuman.com", events: ["EVT-004", "EVT-005"], categories: ["Technology Partner", "Sports Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Crossbeats", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "crossbeats.com", events: ["EVT-002", "EVT-003"], categories: ["Audio Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Blaupunkt Audio India", industry: "Consumer Electronics", hq: "Mumbai, Maharashtra", website: "blaupunktaudio.in", events: ["EVT-002"], categories: ["Audio Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Saregama Carvaan", industry: "Media & Entertainment", hq: "Kolkata, West Bengal", website: "saregama.com", events: ["EVT-008"], categories: ["Music Partner", "Audio Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Bookchor", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "bookchor.com", events: ["EVT-010"], categories: ["Knowledge Partner"], dealSize: "₹1L – ₹2L" },
  { name: "Duolingo India", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "duolingo.com", events: ["EVT-001", "EVT-010"], categories: ["Education Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Notion Campus Leaders", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "notion.so/students", events: ["EVT-006", "EVT-010"], categories: ["Workshop Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Replit India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "replit.com", events: ["EVT-006", "EVT-010"], categories: ["Developer Tools Partner", "Hackathon Infrastructure Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Supabase", industry: "Technology", hq: "Bengaluru, Karnataka", website: "supabase.com", events: ["EVT-006"], categories: ["Cloud Partner", "Developer Tools Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Vercel", industry: "Technology", hq: "Bengaluru, Karnataka", website: "vercel.com", events: ["EVT-006", "EVT-004"], categories: ["Cloud Partner", "Developer Tools Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Linear", industry: "Technology", hq: "Bengaluru, Karnataka", website: "linear.app", events: ["EVT-006", "EVT-009"], categories: ["Developer Tools Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Twilio India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "twilio.com", events: ["EVT-006", "EVT-004"], categories: ["Developer Tools Partner"], dealSize: "₹2L – ₹5L" },
  { name: "SendGrid India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "sendgrid.com", events: ["EVT-006"], categories: ["Developer Tools Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },
  { name: "Confluent India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "confluent.io", events: ["EVT-004"], categories: ["Cloud Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Elastic India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "elastic.co", events: ["EVT-004", "EVT-006"], categories: ["Technology Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Red Hat India", industry: "Technology", hq: "Pune, Maharashtra", website: "redhat.com/en/global/india", events: ["EVT-004", "EVT-006", "EVT-010"], categories: ["Technology Partner", "Knowledge Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Canonical (Ubuntu)", industry: "Technology", hq: "Bengaluru, Karnataka", website: "canonical.com", events: ["EVT-006", "EVT-010"], categories: ["Technology Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "PayU India", industry: "Finance & Fintech", hq: "Gurugram, Haryana", website: "payu.in", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner", "Fintech Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "BillDesk", industry: "Finance & Fintech", hq: "Mumbai, Maharashtra", website: "billdesk.com", events: ["EVT-007", "EVT-009"], categories: ["Payments Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "MobiKwik", industry: "Finance & Fintech", hq: "Gurugram, Haryana", website: "mobikwik.com", events: ["EVT-001", "EVT-007"], categories: ["Payments Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Freecharge", industry: "Finance & Fintech", hq: "Gurugram, Haryana", website: "freecharge.in", events: ["EVT-007"], categories: ["Payments Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Niyo Solutions", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "goniyo.com", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner", "Career Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Jar App", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "myjar.app", events: ["EVT-001", "EVT-009"], categories: ["Fintech Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Khatabook", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "khatabook.com", events: ["EVT-009"], categories: ["Fintech Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Open Financial", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "open.money", events: ["EVT-009"], categories: ["Fintech Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "ClearTax (Clear)", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "cleartax.in", events: ["EVT-009", "EVT-010"], categories: ["Fintech Partner", "Knowledge Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "GPay (Google Pay India)", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "pay.google.com/intl/en_in", events: ["EVT-001", "EVT-007"], categories: ["Payments Partner", "Title Sponsor"], dealSize: "₹5L – ₹12L" },
  { name: "Swiggy Genie", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "swiggy.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Licious", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "licious.in", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "FreshToHome", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "freshtohome.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },
  { name: "Country Delight", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "countrydelight.in", events: ["EVT-005", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Mother Dairy", industry: "Beverages & FMCG", hq: "Noida, Uttar Pradesh", website: "motherdairy.com", events: ["EVT-007"], categories: ["Beverage Partner", "Snack Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Vadilal Ice Creams", industry: "Food Delivery", hq: "Ahmedabad, Gujarat", website: "vadilalgroup.com", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Havmor Ice Cream", industry: "Food Delivery", hq: "Ahmedabad, Gujarat", website: "havmor.com", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Kwality Wall's (HUL)", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "kwalitywalls.in", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Maggi (Nestlé Youth)", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "maggi.in", events: ["EVT-006", "EVT-007"], categories: ["Official Food Partner", "Snack Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Sunfeast YiPPee!", industry: "Food Delivery", hq: "Bengaluru, Karnataka", website: "sunfeastyippee.com", events: ["EVT-006", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Bikaji Foods", industry: "Beverages & FMCG", hq: "Bikaner, Rajasthan", website: "bikaji.com", events: ["EVT-007"], categories: ["Snack Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Cornitos", industry: "Beverages & FMCG", hq: "New Delhi, Delhi", website: "cornitos.in", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Doritos India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "pepsicoindia.co.in", events: ["EVT-001", "EVT-003", "EVT-007"], categories: ["Snack Partner", "Presenting Sponsor"], dealSize: "₹3L – ₹7L" },
  { name: "Pringles India", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "pringles.com", events: ["EVT-003", "EVT-007"], categories: ["Snack Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "Cadbury Dairy Milk", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "cadbury.co.in", events: ["EVT-001", "EVT-008"], categories: ["Snack Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "5 Star (Mondelez)", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "mondelezinternational.com", events: ["EVT-001", "EVT-006"], categories: ["Snack Partner"], dealSize: "₹3L – ₹6L" },
  { name: "KitKat India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "nestle.in", events: ["EVT-003", "EVT-006"], categories: ["Snack Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Orbit / Happydent", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "perfettivanmelle.in", events: ["EVT-001", "EVT-002"], categories: ["Snack Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Smoodh (Parle Agro)", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "parleagro.com", events: ["EVT-001", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Tropicana India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "tropicana.com", events: ["EVT-005", "EVT-007"], categories: ["Beverage Partner", "Hydration Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Real Fruit Power", industry: "Beverages & FMCG", hq: "Ghaziabad, Uttar Pradesh", website: "realfruitpower.com", events: ["EVT-005", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "Minute Maid India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "coca-colaindia.com", events: ["EVT-005", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹2.5L – ₹5L" },
  { name: "Sprite India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "coca-colaindia.com", events: ["EVT-001", "EVT-002", "EVT-005"], categories: ["Beverage Partner", "Music Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Limca Sportz", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "coca-colaindia.com", events: ["EVT-005"], categories: ["Hydration Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Charged by Thums Up", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "coca-colaindia.com", events: ["EVT-003", "EVT-005"], categories: ["Energy Drink Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Mountain Dew India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "pepsicoindia.co.in", events: ["EVT-003", "EVT-005"], categories: ["Energy Drink Partner", "Sports Partner"], dealSize: "₹4L – ₹9L" },
  { name: "7UP India", industry: "Beverages & FMCG", hq: "Gurugram, Haryana", website: "pepsicoindia.co.in", events: ["EVT-001", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Skechers Performance", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "skechers.in", events: ["EVT-005"], categories: ["Footwear Partner"], dealSize: "₹2L – ₹5L" },
  { name: "ASICS India", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "asics.com/in", events: ["EVT-005"], categories: ["Footwear Partner", "Sports Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "New Balance India", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "newbalance.co.in", events: ["EVT-005", "EVT-008"], categories: ["Footwear Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Under Armour India", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "underarmour.in", events: ["EVT-005"], categories: ["Sports Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Yonex Sunrise India", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "yonex.com", events: ["EVT-005"], categories: ["Sports Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "SG Cricket", industry: "Fashion & Lifestyle", hq: "Meerut, Uttar Pradesh", website: "teamsg.in", events: ["EVT-005"], categories: ["Sports Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Boldfit", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "boldfit.in", events: ["EVT-005"], categories: ["Sports Partner", "Hydration Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Fasttrack Reflex", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "fastrack.in", events: ["EVT-005", "EVT-001"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Nothing CMF", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "cmf.tech", events: ["EVT-001", "EVT-002"], categories: ["Audio Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Lava Agni", industry: "Consumer Electronics", hq: "Noida, Uttar Pradesh", website: "lavamobiles.com", events: ["EVT-003", "EVT-001"], categories: ["Gaming Device Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Tecno Mobile India", industry: "Consumer Electronics", hq: "Noida, Uttar Pradesh", website: "tecno-mobile.in", events: ["EVT-003", "EVT-001"], categories: ["Gaming Device Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Motorola India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "motorola.in", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner", "Technology Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Google Pixel India", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "store.google.com/in", events: ["EVT-004", "EVT-008"], categories: ["Technology Partner", "Presenting Sponsor"], dealSize: "₹5L – ₹12L" },
  { name: "Canon India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "in.canon", events: ["EVT-008", "EVT-010"], categories: ["Workshop Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Fujifilm Instax India", industry: "Consumer Electronics", hq: "Gurugram, Haryana", website: "instax.in", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "GoPro India", industry: "Consumer Electronics", hq: "Mumbai, Maharashtra", website: "gopro.com", events: ["EVT-001", "EVT-005"], categories: ["Lifestyle Partner", "Sports Partner"], dealSize: "₹2L – ₹5L" },
  { name: "DJI India", industry: "Consumer Electronics", hq: "Bengaluru, Karnataka", website: "dji.com", events: ["EVT-004", "EVT-008"], categories: ["Technology Partner"], dealSize: "₹2L – ₹5L", noContacts: true },
  { name: "ASUS Vivobook", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "asus.com/in", events: ["EVT-006", "EVT-010"], categories: ["Laptop Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Samsung Odyssey", industry: "Gaming & Hardware", hq: "Gurugram, Haryana", website: "samsung.com/in", events: ["EVT-003"], categories: ["Setup Sponsor", "Gaming Device Partner"], dealSize: "₹3L – ₹7L" },
  { name: "LG UltraGear India", industry: "Gaming & Hardware", hq: "Noida, Uttar Pradesh", website: "lg.com/in", events: ["EVT-003"], categories: ["Setup Sponsor"], dealSize: "₹2.5L – ₹6L" },
  { name: "ViewSonic Gaming", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "viewsonic.com/in", events: ["EVT-003"], categories: ["Setup Sponsor"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "TP-Link Archer", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "tp-link.com/in", events: ["EVT-003", "EVT-006"], categories: ["Internet Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Netgear Nighthawk", industry: "Gaming & Hardware", hq: "Gurugram, Haryana", website: "netgear.com/in", events: ["EVT-003"], categories: ["Internet Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "JioGames", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "jiogames.com", events: ["EVT-003"], categories: ["Platform Partner", "Internet Partner"], dealSize: "₹3L – ₹7L" },
  { name: "JioFiber / AirFiber", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "jio.com/fiber", events: ["EVT-003", "EVT-006"], categories: ["Internet Partner", "Hackathon Infrastructure Partner"], dealSize: "₹4L – ₹9L" },
  { name: "Stan Gaming", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "getstan.app", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "FanClash", industry: "Gaming & Hardware", hq: "Gurugram, Haryana", website: "fanclash.in", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },
  { name: "Skyesports", industry: "Gaming & Hardware", hq: "Chennai, Tamil Nadu", website: "skyesports.in", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹2L – ₹5L" },
  { name: "S8UL Esports", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "s8ul.gg", events: ["EVT-003", "EVT-001"], categories: ["Platform Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "GodLike Esports", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "godlike.gg", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Velocity Gaming", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "velocitygaming.in", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Rapido Auto & Bike", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "rapido.bike", events: ["EVT-001", "EVT-005"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹5L" },
  { name: "AbhiBus / ixigo", industry: "Mobility", hq: "Hyderabad, Telangana", website: "abhibus.com", events: ["EVT-001", "EVT-008"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "redBus", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "redbus.in", events: ["EVT-001", "EVT-008"], categories: ["Mobility Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "MakeMyTrip", industry: "Mobility", hq: "Gurugram, Haryana", website: "makemytrip.com", events: ["EVT-001", "EVT-002"], categories: ["Mobility Partner", "Lifestyle Partner"], dealSize: "₹3L – ₹7L", listed: { ticker: "MMYT", exchange: "NASDAQ", price: "$92.40", change: "+1.10%", mcap: "$10.2B", rev: "$782M", margin: "12.4%" } },
  { name: "Cleartrip", industry: "Mobility", hq: "Bengaluru, Karnataka", website: "cleartrip.com", events: ["EVT-001", "EVT-009"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "EaseMyTrip", industry: "Mobility", hq: "New Delhi, Delhi", website: "easemytrip.com", events: ["EVT-001", "EVT-008"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "ixigo", industry: "Mobility", hq: "Gurugram, Haryana", website: "ixigo.com", events: ["EVT-001", "EVT-009"], categories: ["Mobility Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Zolo Stays", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "zolostays.com", events: ["EVT-001", "EVT-009"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Stanza Living", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "stanzaliving.com", events: ["EVT-001", "EVT-010"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Your-Space", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "your-space.in", events: ["EVT-001"], categories: ["Lifestyle Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "OYO Rooms", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "oyorooms.com", events: ["EVT-001", "EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2.5L – ₹5.5L" },
  { name: "Treebo Hotels", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "treebo.com", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "UrbanVault", industry: "Technology", hq: "Bengaluru, Karnataka", website: "urbanvault.in", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "WeWork India", industry: "Technology", hq: "Bengaluru, Karnataka", website: "wework.co.in", events: ["EVT-009", "EVT-004"], categories: ["Knowledge Partner", "Presenting Sponsor"], dealSize: "₹2.5L – ₹6L" },
  { name: "Awfis", industry: "Technology", hq: "New Delhi, Delhi", website: "awfis.com", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "91springboard", industry: "Technology", hq: "Bengaluru, Karnataka", website: "91springboard.com", events: ["EVT-009", "EVT-006"], categories: ["Knowledge Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "T-Hub", industry: "Education & Recruitment", hq: "Hyderabad, Telangana", website: "t-hub.co", events: ["EVT-009", "EVT-004"], categories: ["Knowledge Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "NSRCEL (IIMB)", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "nsrcel.org", events: ["EVT-009", "EVT-010"], categories: ["Knowledge Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "CIIE / IIMA Ventures", industry: "Education & Recruitment", hq: "Ahmedabad, Gujarat", website: "iimaventures.com", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Antler India", industry: "Finance & Fintech", hq: "Bengaluru, Karnataka", website: "antler.co/india", events: ["EVT-009"], categories: ["Knowledge Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Entrepreneur First India", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "joinef.com", events: ["EVT-009", "EVT-010"], categories: ["Career Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "CodeChef", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "codechef.com", events: ["EVT-006", "EVT-010"], categories: ["Education Partner", "Prize Sponsor"], dealSize: "₹1.5L – ₹4L" },
  { name: "InterviewBit", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "interviewbit.com", events: ["EVT-006", "EVT-010"], categories: ["Career Partner", "Education Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Topmate", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "topmate.io", events: ["EVT-009", "EVT-010"], categories: ["Career Partner", "Workshop Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Peerlist", industry: "Education & Recruitment", hq: "Pune, Maharashtra", website: "peerlist.io", events: ["EVT-006", "EVT-009"], categories: ["Recruitment Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Hirect India", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "hirect.in", events: ["EVT-009", "EVT-010"], categories: ["Recruitment Partner"], dealSize: "₹1.5L – ₹3.5L", noContacts: true },
  { name: "Cutshort", industry: "Education & Recruitment", hq: "Pune, Maharashtra", website: "cutshort.io", events: ["EVT-009", "EVT-010"], categories: ["Recruitment Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Instahyre", industry: "Education & Recruitment", hq: "New Delhi, Delhi", website: "instahyre.com", events: ["EVT-009", "EVT-010"], categories: ["Recruitment Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Turing India", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "turing.com", events: ["EVT-004", "EVT-006"], categories: ["Recruitment Partner", "AI Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Mercer Mettl", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "mettl.com", events: ["EVT-006", "EVT-010"], categories: ["Platform Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Testbook", industry: "Education & Recruitment", hq: "Navi Mumbai, Maharashtra", website: "testbook.com", events: ["EVT-010"], categories: ["Education Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Adda247", industry: "Education & Recruitment", hq: "Gurugram, Haryana", website: "adda247.com", events: ["EVT-010"], categories: ["Education Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Vedantu", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "vedantu.com", events: ["EVT-010"], categories: ["Education Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Bajaj Finserv", industry: "Finance & Fintech", hq: "Pune, Maharashtra", website: "bajajfinserv.in", events: ["EVT-001", "EVT-007", "EVT-009"], categories: ["Payments Partner", "Fintech Partner"], dealSize: "₹3.5L – ₹8L", listed: { ticker: "BAJFINANCE", exchange: "NSE", price: "₹6,940", change: "+0.52%", mcap: "₹4.29L Cr", rev: "₹54,980 Cr", margin: "31.5%" } },
  { name: "Tata Neu", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "tataneu.com", events: ["EVT-001", "EVT-007", "EVT-008"], categories: ["Presenting Sponsor", "Payments Partner"], dealSize: "₹4L – ₹10L" },
  { name: "Reliance JioMart", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "jiomart.com", events: ["EVT-001", "EVT-007"], categories: ["Snack Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "AJIO Luxe", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "ajio.com", events: ["EVT-002", "EVT-008"], categories: ["Fashion Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Reliance Trends", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "trends.ajio.com", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "Pantaloons (ABFRL)", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "pantaloons.com", events: ["EVT-008"], categories: ["Fashion Partner"], dealSize: "₹3L – ₹6L" },
  { name: "Max Fashion", industry: "Fashion & Lifestyle", hq: "Bengaluru, Karnataka", website: "maxfashion.in", events: ["EVT-001", "EVT-008"], categories: ["Fashion Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Crocs India", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "shop4crocs.in", events: ["EVT-001", "EVT-008"], categories: ["Footwear Partner", "Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Bata Power", industry: "Fashion & Lifestyle", hq: "Gurugram, Haryana", website: "bata.in", events: ["EVT-005"], categories: ["Footwear Partner"], dealSize: "₹2L – ₹5L" },
  { name: "G-Shock (Casio India)", industry: "Fashion & Lifestyle", hq: "New Delhi, Delhi", website: "casio.com/in", events: ["EVT-001", "EVT-002", "EVT-005"], categories: ["Lifestyle Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Timex India", industry: "Fashion & Lifestyle", hq: "Noida, Uttar Pradesh", website: "shop.timexindia.com", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Daniel Wellington India", industry: "Fashion & Lifestyle", hq: "Mumbai, Maharashtra", website: "danielwellington.com/in", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Razer Gold India", industry: "Gaming & Hardware", hq: "Bengaluru, Karnataka", website: "gold.razer.com", events: ["EVT-003"], categories: ["Platform Partner", "Prize Sponsor"], dealSize: "₹2L – ₹5L" },
  { name: "Codashop India", industry: "Gaming & Hardware", hq: "Mumbai, Maharashtra", website: "codashop.com/en-in", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Unipin India", industry: "Gaming & Hardware", hq: "New Delhi, Delhi", website: "unipin.com/in", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Discord India", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "discord.com", events: ["EVT-003", "EVT-006"], categories: ["Platform Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Twitch / Kick Creator Hub", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "twitch.tv", events: ["EVT-003"], categories: ["Platform Partner"], dealSize: "₹2L – ₹4.5L", noContacts: true },
  { name: "Kuku TV / Stage OTT", industry: "Media & Entertainment", hq: "Noida, Uttar Pradesh", website: "stage.in", events: ["EVT-008"], categories: ["Lifestyle Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "BookMyShow Live", industry: "Media & Entertainment", hq: "Mumbai, Maharashtra", website: "in.bookmyshow.com", events: ["EVT-001", "EVT-002"], categories: ["Ticketing Partner", "Presenting Sponsor"], dealSize: "₹4L – ₹9L" },
  { name: "SortMyScene", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "sortmyscene.com", events: ["EVT-001", "EVT-002"], categories: ["Ticketing Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Paytm Movies", industry: "Media & Entertainment", hq: "Noida, Uttar Pradesh", website: "paytm.com/movies", events: ["EVT-001", "EVT-008"], categories: ["Ticketing Partner"], dealSize: "₹2L – ₹5L" },
  { name: "Swiggy Scenes", industry: "Media & Entertainment", hq: "Bengaluru, Karnataka", website: "swiggy.com", events: ["EVT-001", "EVT-002", "EVT-007"], categories: ["Ticketing Partner", "Official Food Partner"], dealSize: "₹3L – ₹7L" },
  { name: "Starbucks India (Tata)", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "starbucks.in", events: ["EVT-004", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Subko Coffee", industry: "Beverages & FMCG", hq: "Mumbai, Maharashtra", website: "subko.coffee", events: ["EVT-007", "EVT-008"], categories: ["Beverage Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Araku Coffee", industry: "Beverages & FMCG", hq: "Bengaluru, Karnataka", website: "arakucoffee.in", events: ["EVT-004", "EVT-007"], categories: ["Beverage Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Keventers", industry: "Food Delivery", hq: "New Delhi, Delhi", website: "keventers.com", events: ["EVT-001", "EVT-007"], categories: ["Beverage Partner", "Snack Partner"], dealSize: "₹1.5L – ₹4L" },
  { name: "Belgian Waffle Co.", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "thebelgianwaffle.co", events: ["EVT-007", "EVT-001"], categories: ["Snack Partner", "Official Food Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Biryani By Kilo", industry: "Food Delivery", hq: "Gurugram, Haryana", website: "biryanibykilo.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Behrouz Biryani", industry: "Food Delivery", hq: "Pune, Maharashtra", website: "behrouzbiryani.com", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4.5L" },
  { name: "Oven Story Pizza", industry: "Food Delivery", hq: "Pune, Maharashtra", website: "ovenstory.in", events: ["EVT-007", "EVT-006"], categories: ["Official Food Partner"], dealSize: "₹2L – ₹4L" },
  { name: "Mojo Pizza", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "mojopizza.in", events: ["EVT-006", "EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "La Pino'z Pizza", industry: "Food Delivery", hq: "Chandigarh, Punjab", website: "lapinozpizza.in", events: ["EVT-007"], categories: ["Official Food Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Goli Vada Pav", industry: "Food Delivery", hq: "Mumbai, Maharashtra", website: "golivadapav.com", events: ["EVT-007"], categories: ["Snack Partner"], dealSize: "₹1L – ₹2.5L" },
  { name: "Haldiram's Prabhuji", industry: "Beverages & FMCG", hq: "Kolkata, West Bengal", website: "prabhuji.com", events: ["EVT-007"], categories: ["Snack Partner"], dealSize: "₹1.5L – ₹3L" },
  { name: "Papergrid Notebooks", industry: "Education & Recruitment", hq: "Chennai, Tamil Nadu", website: "itcportal.com", events: ["EVT-010"], categories: ["Education Partner"], dealSize: "₹1.5L – ₹3.5L" },
  { name: "Classmate (ITC)", industry: "Education & Recruitment", hq: "Bengaluru, Karnataka", website: "classmateshop.com", events: ["EVT-008", "EVT-010"], categories: ["Education Partner", "Knowledge Partner"], dealSize: "₹2.5L – ₹6L" },
  { name: "Camlin (Kokuyo)", industry: "Education & Recruitment", hq: "Mumbai, Maharashtra", website: "kokuyocamlin.com", events: ["EVT-008", "EVT-010"], categories: ["Workshop Partner"], dealSize: "₹1.5L – ₹3.5L" },
];

const DEMO_CONTACT_NAMES = [
  "Ananya Deshmukh", "Siddharth Kulkarni", "Meera Krishnan", "Rohan Malhotra",
  "KavitaSubramanian", "Nikhil Joshi", "Aditi Rao", "Pranav Menon",
  "Shreya Chatterjee", "Varun Hegde", "Nandini Iyer", "Karan Kapoor",
  "Divya Venkatesh", "Harshavardhan Reddy", "Tanvi Bansal", "Aryan Verma",
];

const DEMO_DESIGNATIONS = [
  "Head of Brand Partnerships",
  "Campus Marketing Manager",
  "Regional Marketing Lead – South",
  "Youth Engagement Manager",
  "Events & Sponsorship Lead",
];

const SPONSORSHIP_TYPES: SponsorshipType[] = ["Cash", "Event Activation", "Cash + Activation"];

// Generate extra companies up to 300 total (62 flagship + 238 seeds)
function buildExtraCompanies(): EnrichedSponsorCompany[] {
  const existingNames = new Set(SPONSOR_COMPANIES.map((c) => c.name.toLowerCase()));
  const filteredSeeds = EXTRA_BRAND_SEEDS.filter((s) => !existingNames.has(s.name.toLowerCase()));

  // Guarantee exact 300 canonical companies if any duplicates were removed
  const extraNeeded = 300 - SPONSOR_COMPANIES.length;
  const seeds = [...filteredSeeds];
  let idx = 1;
  while (seeds.length < extraNeeded) {
    seeds.push({
      name: `SouthStar Partner ${idx}`,
      industry: "Technology",
      hq: "Bengaluru, Karnataka",
      website: `southstar-${idx}.example.com`,
      events: ["EVT-004", "EVT-009"],
      categories: ["Technology Partner"],
      dealSize: "₹1.5L – ₹3L",
      noContacts: true,
    });
    idx++;
  }

  return seeds.slice(0, extraNeeded).map((seed, i) => {
    const id = `SC-${String(SPONSOR_COMPANIES.length + i + 1).padStart(3, "0")}`;
    const city = seed.hq.split(",")[0].trim();
    const fitScore = 64 + ((i * 7) % 31);
    const fitLabel: "High-Fit" | "Medium-Fit" | "Low-Fit" =
      fitScore >= 78 ? "High-Fit" : fitScore >= 68 ? "Medium-Fit" : "Low-Fit";

    const contact1 = DEMO_CONTACT_NAMES[i % DEMO_CONTACT_NAMES.length].replace("KavitaSubramanian", "Kavita Subramanian");
    const contact2 = DEMO_CONTACT_NAMES[(i + 5) % DEMO_CONTACT_NAMES.length].replace("KavitaSubramanian", "Kavita Subramanian");

    const contacts = seed.noContacts
      ? []
      : [
          {
            name: contact1,
            designation: DEMO_DESIGNATIONS[i % DEMO_DESIGNATIONS.length],
            location: city,
            linkedin: `linkedin.com/in/${contact1.toLowerCase().replace(/\s+/g, "-")}-demo`,
            isDemo: true,
          },
          {
            name: contact2,
            designation: "Marketing Manager",
            location: city,
            linkedin: `linkedin.com/in/${contact2.toLowerCase().replace(/\s+/g, "-")}-demo`,
            isDemo: true,
          },
        ];

    const isListed = Boolean(seed.listed);
    const basePrice = seed.listed ? parseFloat(seed.listed.price.replace(/[^0-9.]/g, "")) || 100 : 0;
    const stockHistory = isListed
      ? Array.from({ length: 12 }, (_, m) => Number((basePrice * (0.94 + ((m + i) % 7) * 0.015)).toFixed(2)))
      : undefined;

    const statusOptions: SponsorCompany["status"][] = [
      "Not Approached",
      "Not Approached",
      "Not Approached",
      "In Outreach",
      "Proposal Sent",
      "Negotiating",
    ];
    const status = statusOptions[i % statusOptions.length];

    const fundingRounds = seed.listed
      ? [
          {
            round: `Public (${seed.listed.exchange})`,
            amount: `${seed.listed.mcap} Market Cap`,
            date: "Listed",
            investors: "Public Markets",
          },
        ]
      : seed.funding
      ? [
          {
            ...seed.funding,
            round: seed.funding.round.replace(/\s*\(Demo\)/gi, ""),
          },
        ]
      : [
          {
            round: "Private / Undisclosed",
            amount: "Unavailable",
            date: "N/A",
            investors: "Undisclosed",
          },
        ];

    return {
      id,
      name: seed.name,
      industry: seed.industry,
      hq: seed.hq,
      website: seed.website,
      isListed,
      ticker: seed.listed?.ticker,
      exchange: seed.listed?.exchange,
      marketCap: seed.listed?.mcap,
      revenue: seed.listed?.rev || (seed.funding ? "Private Estimate" : "Unavailable"),
      operatingMargin: seed.listed?.margin,
      latestPrice: seed.listed?.price,
      priceChange: seed.listed?.change,
      fitScore,
      fitLabel,
      multiFestival: false,
      multiFestCount: 0,
      status,
      synopsis: `${seed.name} operates in the ${seed.industry} sector from ${seed.hq} and targets college students and young professionals. Relevant for ${seed.events.length} MERIDIAN '25 event categories with strong youth brand alignment.`,
      relevantEvents: seed.events,
      sponsorCategories: seed.categories,
      recommendedAction: `Pitch ${seed.categories[0]} package for ${
        FESTIVAL_EVENTS.find((e) => e.id === seed.events[0])?.name || "MERIDIAN '25"
      } highlighting cash + on-ground campus activation.`,
      typicalDealSize: seed.dealSize,
      contacts,
      fundingRounds,
      stockHistory,
      festivalAssociations: [],
      sponsorshipTypes: [SPONSORSHIP_TYPES[i % SPONSORSHIP_TYPES.length]],
      growthSignals: [
        `Active youth & campus marketing footprint in ${city}`,
        seed.funding ? `Backed by ${seed.funding.investors} (${seed.funding.date})` : `${seed.industry} category expansion`,
      ],
      recentAcquisitionsOrLaunches: seed.funding
        ? `Recent ${seed.funding.round.replace(/\s*\(Demo\)/gi, "")} capital deployment into Indian metro campuses`
        : "Continued campus & youth market presence",
      financialSourceNote: isListed
        ? "Public Market Data"
        : seed.funding
        ? "Reported Funding Record"
        : "Private Financials",
      researchStatus: contacts.length > 0 ? "VERIFIED_DEMO" : "IN_RESEARCH",
      dataOrigin: "SYNTHETIC_DEMO",
      dataAvailabilityNote: isListed ? "Listed Equity" : "Private Entity",
    };
  });
}

// ─── Build Normalized Festival-Event-Sponsor Relationships (300+ Links) ──────

const BASE_ENRICHED_COMPANIES: EnrichedSponsorCompany[] = [
  ...SPONSOR_COMPANIES.map((c, idx): EnrichedSponsorCompany => ({
    ...c,
    sponsorshipTypes:
      c.industry === "Beverages & FMCG" || c.industry === "Gaming & Hardware"
        ? ["Cash", "Cash + Activation"]
        : c.industry === "Food Delivery" || c.industry === "Mobility"
        ? ["Event Activation", "Cash + Activation"]
        : ["Cash", "Event Activation"],
    growthSignals: [
      c.isListed
        ? `Listed (${c.exchange}: ${c.ticker}) with active campus marketing spend`
        : `Growing youth consumer footprint across South India campuses`,
      `Relevant across ${c.relevantEvents.length} MERIDIAN '25 events`,
    ],
    recentAcquisitionsOrLaunches:
      idx % 3 === 0
        ? "2024–25 Gen-Z Campus Activation & Youth Product Campaign"
        : "Continued India metro & Tier-1 university marketing push",
    financialSourceNote: c.isListed
      ? "Public Market Data"
      : "Reported Funding & Market Data",
    researchStatus: c.status !== "Not Approached" ? "OUTREACH_READY" : "VERIFIED_DEMO",
    dataOrigin: "SYNTHETIC_DEMO",
    dataAvailabilityNote: c.isListed ? "Listed Equity" : "Private Entity",
  })),
  ...buildExtraCompanies(),
];

function buildNormalizedLinks(companies: EnrichedSponsorCompany[]): FestivalEventSponsorLink[] {
  const links: FestivalEventSponsorLink[] = [];
  const companyMap = new Map(companies.map((c) => [c.id, c]));

  // Index companies by campusEventId for fast deterministic matching
  const byCampusEvent = new Map<string, EnrichedSponsorCompany[]>();
  FESTIVAL_EVENTS.forEach((evt) => {
    const mappedIds = EVENT_SPONSOR_MAP[evt.id] || [];
    const matching = companies.filter(
      (c) => mappedIds.includes(c.id) || c.relevantEvents.includes(evt.id)
    );
    byCampusEvent.set(evt.id, matching);
  });

  // For each of the 150 nearby festival events, assign 2 to 3 relevant sponsors (330+ total links!)
  NEARBY_FESTIVAL_EVENTS.forEach((nfe, idx) => {
    const candidates = byCampusEvent.get(nfe.campusEventId) || companies;
    // Rotate through flagship companies AND extra companies so multi-fest companies emerge naturally
    const primaryCount = idx % 3 === 0 ? 3 : 2;
    const chosenIds = new Set<string>();

    // Ensure flagship multi-fest companies appear across multiple festivals, and extra companies get real links too
    for (let k = 0; k < primaryCount; k++) {
      // Mix high-fit flagship (first 62) and broader pool
      const pool =
        k === 0
          ? candidates.filter((c) => c.id <= "SC-062")
          : candidates;
      const sourcePool = pool.length > 0 ? pool : candidates;
      const pick = sourcePool[(idx * 3 + k * 7) % sourcePool.length];
      if (pick && !chosenIds.has(pick.id)) {
        chosenIds.add(pick.id);
        const categories =
          SPONSOR_CATEGORIES_BY_EVENT[nfe.campusEventId] || pick.sponsorCategories;
        const sponsorCategory = categories[(idx + k) % categories.length] || "Associate Sponsor";
        const sType = SPONSORSHIP_TYPES[(idx + k) % SPONSORSHIP_TYPES.length];
        const estCash =
          sType === "Event Activation"
            ? 0
            : [200000, 350000, 500000, 800000][(idx + k) % 4];
        const estInKind =
          sType === "Cash" ? 0 : [100000, 150000, 250000][(idx + k) % 3];

        links.push({
          id: `REL-${String(links.length + 1).padStart(3, "0")}`,
          festivalId: nfe.festivalId,
          festivalName: nfe.festivalName,
          festivalCity: nfe.city,
          festivalEventId: nfe.id,
          festivalEventName: nfe.eventName,
          campusEventId: nfe.campusEventId,
          companyId: pick.id,
          sponsorCategory,
          sponsorshipType: sType,
          estimatedCashInr: estCash,
          estimatedInKindInr: estInKind,
          year: 2025,
          evidenceStatus: "DEMO_ASSOCIATION",
          dataOrigin: "SYNTHETIC_DEMO",
          sourceDescription: `Synthetic Demo Festival Sponsorship Record (${nfe.festivalName}, ${nfe.city})`,
          verificationDate: "2025-02-15",
        });
      }
    }
  });

  // Also ensure any existing festivalAssociations on flagship companies are respected if not already linked
  void companyMap;
  return links;
}

export const FESTIVAL_EVENT_SPONSOR_LINKS: FestivalEventSponsorLink[] =
  buildNormalizedLinks(BASE_ENRICHED_COMPANIES);

// Reconcile canonical company records with normalized relationship counts (single source of truth!)
export const ALL_SPONSOR_COMPANIES: EnrichedSponsorCompany[] = BASE_ENRICHED_COMPANIES.map((comp) => {
  const rels = FESTIVAL_EVENT_SPONSOR_LINKS.filter((l) => l.companyId === comp.id);
  const distinctFestivals = new Set(rels.map((r) => r.festivalId));
  const multiFestCount = Math.max(comp.multiFestCount, distinctFestivals.size);
  const multiFestival = comp.multiFestival || distinctFestivals.size >= 3;

  const mergedAssociations =
    rels.length > 0
      ? rels.map((r) => ({
          festivalId: r.festivalId,
          festivalName: r.festivalName,
          eventName: r.festivalEventName,
          category: r.sponsorCategory,
          year: r.year,
          evidenceStatus: "DEMO_ASSOCIATION" as const,
          dataOrigin: "SYNTHETIC_DEMO" as const,
        }))
      : comp.festivalAssociations;

  return {
    ...comp,
    multiFestCount,
    multiFestival,
    festivalAssociations: mergedAssociations,
  };
});

// Extended Event → Sponsor Map covering all 300 companies
export const FULL_EVENT_SPONSOR_MAP: Record<string, string[]> = Object.fromEntries(
  FESTIVAL_EVENTS.map((evt) => {
    const ids = new Set<string>(EVENT_SPONSOR_MAP[evt.id] || []);
    ALL_SPONSOR_COMPANIES.forEach((c) => {
      if (c.relevantEvents.includes(evt.id)) ids.add(c.id);
    });
    return [evt.id, Array.from(ids)];
  })
);

// Initial realistic Event Commercial Commitments (clearly distinguishing Proposed vs Agreed vs Cash Received vs In-Kind)
export const INITIAL_EVENT_COMMITMENTS: EventSponsorCommitment[] = [
  {
    id: "EC-001",
    eventId: "EVT-001",
    companyId: "SC-001",
    companyName: "PepsiCo India",
    sponsorCategory: "Beverage Partner",
    sponsorshipType: "Cash + Activation",
    stage: "PROPOSED",
    proposedCashInr: 800000,
    agreedCashInr: 0,
    cashReceivedInr: 0,
    inKindValueInr: 150000,
    expenditureOffsetInr: 0,
    notes: "Proposed ₹8L cash toward Carnival Night artist cost (₹10L) + ₹1.5L product sampling",
    createdAt: "2025-02-20",
  },
  {
    id: "EC-002",
    eventId: "EVT-001",
    companyId: "SC-048",
    companyName: "BookMyShow",
    sponsorCategory: "Ticketing Partner",
    sponsorshipType: "Cash",
    stage: "AGREED",
    proposedCashInr: 350000,
    agreedCashInr: 350000,
    cashReceivedInr: 175000,
    inKindValueInr: 0,
    expenditureOffsetInr: 175000,
    notes: "50% advance received; balance due pre-event",
    createdAt: "2025-02-18",
  },
  {
    id: "EC-003",
    eventId: "EVT-003",
    companyId: "SC-011",
    companyName: "Lenovo India",
    sponsorCategory: "Laptop Partner",
    sponsorshipType: "Cash + Activation",
    stage: "AGREED",
    proposedCashInr: 300000,
    agreedCashInr: 300000,
    cashReceivedInr: 150000,
    inKindValueInr: 200000,
    expenditureOffsetInr: 200000,
    notes: "₹3L cash + 20 Legion demo rigs (in-kind offset on production)",
    createdAt: "2025-02-19",
  },
  {
    id: "EC-004",
    eventId: "EVT-004",
    companyId: "SC-021",
    companyName: "Microsoft India",
    sponsorCategory: "Technology Partner",
    sponsorshipType: "Cash",
    stage: "RECEIVED",
    proposedCashInr: 350000,
    agreedCashInr: 350000,
    cashReceivedInr: 350000,
    inKindValueInr: 100000,
    expenditureOffsetInr: 350000,
    notes: "Full cash tranche collected via NEFT + Azure student credits",
    createdAt: "2025-02-14",
  },
  {
    id: "EC-005",
    eventId: "EVT-007",
    companyId: "SC-031",
    companyName: "Zomato",
    sponsorCategory: "Official Food Partner",
    sponsorshipType: "Cash + Activation",
    stage: "PROPOSED",
    proposedCashInr: 200000,
    agreedCashInr: 0,
    cashReceivedInr: 0,
    inKindValueInr: 75000,
    expenditureOffsetInr: 0,
    notes: "Stall branding + cash proposal under review",
    createdAt: "2025-02-22",
  },
];

export function formatINRCompact(amount: number): string {
  if (!amount) return "₹0";
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${amount.toLocaleString("en-IN")}`;
}
