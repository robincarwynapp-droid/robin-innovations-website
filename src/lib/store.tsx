import { formatAddress } from "./address";
import { newInvoiceTerms } from "./invoice-terms";
import type { Lang } from "./i18n";
import type { DashboardLayout } from "./dashboard-preferences";
import type { SavedCrew } from "./saved-crews";
import type { Address, SavedCity } from "./address";
import type { PricingOptions } from "./pricing";
import type { ProfessionalCrew, ProfessionalSchedule } from "./professional-assignments";
import type { ThemeId } from "./themes";
import type { CrewLine, Measurement, SupplyLine } from "./estimate";

export type Role = "contractor" | "employee";
export interface Payment {
  id: string;
  jobId: string;
  amount: number;
  method: "Cash" | "Check" | "Credit/Debit Card";
  receivedAt: string;
  requestId?: string;
}
export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  firstName?: string;
  lastName?: string;
  nickname?: string;
  suite?: string;
  addressParts?: Address | undefined;
  serviceAddresses?: { id: string; name: string; address: string; parts?: Address | undefined }[];
}
export interface Estimate {
  floorPlan?: import("./floor-plan").FloorPlan;
  pricing?: PricingOptions;
  id: string;
  groupId: string;
  version: number;
  clientId: string;
  title: string;
  trades: string[];
  measurements: Measurement[];
  supplies: SupplyLine[];
  crew: CrewLine[];
  margin: number;
  total: number;
  createdAt: string;
  serviceAddress?: string;
  serviceAddressParts?: Address | undefined;
  scopeOfWork?: string;
  locations?: {
    id: string;
    name: string;
    description?: string;
    services: string[];
    measurements: Measurement[];
    supplies: SupplyLine[];
  }[];
  scheduled?: boolean;
  kind?: "estimate" | "quick_quote";
  professionalCrew?: ProfessionalCrew;
}
export interface JobSession {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status?: "scheduled" | "cancelled";
}
export interface TimeEntry {
  id: string;
  memberId: string;
  checkedInAt: string;
  checkedOutAt?: string;
  sessionId?: string;
}
export type JobPhoto = {
  id: string;
  memberId: string;
  at: string;
  sourceName?: string;
  authorName?: string;
  caption?: string;
} & ({ dataUrl: string; blobKey?: never } | { blobKey: string; dataUrl?: never });
export type JobNote = { id: string; body: string; authorName: string; createdAt: string };
export interface Job {
  id: string;
  clientId: string;
  title: string;
  date: string;
  time: string;
  address: string;
  addressParts?: Address | undefined;
  scopeOfWork?: string;
  crew: string[];
  estimateId?: string;
  details?: string;
  sessions?: JobSession[];
  cancelledWorkdayIds?: string[];
  professionalSchedule?: ProfessionalSchedule;
  status?: "scheduled" | "in_progress" | "completed" | "cancelled";
  notes?: string;
  trades?: string[];
  totalDue?: number;
  invoiceNumber?: string;
  invoiceTerms?: import("./invoice-terms").InvoiceTerms;
  crewLeaderId?: string;
  professionalCrewLeaderId?: string;
  demoSelfAssignment?: ProfessionalCrew[number];
  demoProfessionalCrew?: ProfessionalCrew;
  timeEntries?: TimeEntry[];
  photos?: JobPhoto[];
  noteEntries?: JobNote[];
  compensation?: Record<string, import("./job-compensation").CompensationRevision[]>;
}
export interface Member {
  id: string;
  name: string;
  role: string;
  rate: number;
  phone: string;
  firstName?: string;
  lastName?: string;
  nickname?: string;
  businessName?: string;
  email?: string;
  manualContact?: boolean;
  skills?: string[];
  payType?: "hour" | "job";
  jobRate?: number;
  verified?: boolean;
  active?: boolean;
  qrCode?: string;
  billingPending?: boolean;
}
export interface Assignment {
  id: string;
  jobId: string;
  memberId: string;
  status: "new" | "accepted" | "declined";
  declinedReason?: string;
  declineHistory?: string[];
}
export interface Message {
  id: string;
  from: string;
  role: Role;
  text: string;
  at: string;
  readBy: Role[];
  threadId?: string;
  photo?: string;
  deliveryStatus?: "pending_verification";
}
export interface Update {
  event?: {
    kind: "assignment_accepted" | "assignment_declined" | "clock_in" | "clock_out";
    employee: string;
    title: string;
    reason?: string;
  };
  jobTitle?: string;
  scheduleChanges?: import("./schedule-notice").ScheduleChange[];
  id: string;
  text: string;
  at: string;
  read: boolean;
  jobId?: string;
  recipientId?: string;
}
export interface Supply {
  id: string;
  name: string;
  unit: string;
  cost: number;
  trade?: string;
  trades?: string[];
}
export interface RoleSettings {
  dashboardLayout?: DashboardLayout | null | undefined;
  measurementMode?: "draw" | "manual" | undefined;
  theme: ThemeId;
  premium: boolean;
}
export interface Business {
  name: string;
  schedulingTimeZone?: string;
  website?: string;
  logoDataUrl?: string;
  owner: string;
  firstName: string;
  phone: string;
  email: string;
  license: string;
  address: string;
  addressParts?: Address | undefined;
  ownerFirst?: string;
  ownerLast?: string;
  nickname?: string;
  pushNotifications?: boolean;
  trades?: string[];
}

export interface State {
  savedCrews?: SavedCrew[];
  addressCities?: SavedCity[];
  role: Role | null;
  tourStep?: number | null;
  lang: Lang;
  simMonth: number | null;
  settings: Record<Role, RoleSettings> & { employeeById?: Record<string, RoleSettings> };
  business: Business;
  employeeId: string;
  photoWorkspaceId?: string;
  clients: Client[];
  estimates: Estimate[];
  jobs: Job[];
  team: Member[];
  assignments: Assignment[];
  messages: Message[];
  conversationUnread?: Partial<Record<Role, string[]>>;
  updates: Update[];
  supplies: Supply[];
  payments?: Payment[];
  estimateHistory?: Estimate[];
  estimateDrafts?: Estimate[];
}

export const uid = () => crypto.randomUUID();
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

function seed(): State {
  const now = new Date().toISOString();
  return {
    role: "contractor",
    tourStep: null,
    lang: "en",
    simMonth: null,
    settings: {
      contractor: { theme: "prime", premium: false },
      employee: { theme: "prime", premium: false },
    },
    business: {
      name: "Robin Renovations",
      schedulingTimeZone: "America/New_York",
      owner: "Robin Hayes",
      firstName: "Robin",
      phone: "(555) 201-4410",
      email: "robin@example.com",
      license: "LIC-48213",
      address: "120 Oak St, Springfield",
      trades: [],
    },
    employeeId: "m1",
    payments: [],
    clients: [
      {
        id: "c1",
        name: "Dana Whitfield",
        phone: "(555) 310-2231",
        email: "dana@example.com",
        address: "44 Maple Ave",
        notes: "Prefers morning starts.",
      },
      {
        id: "c2",
        name: "Luis Ortega",
        phone: "(555) 772-9012",
        email: "luis@example.com",
        address: "9 Birch Ct",
        notes: "Spanish speaking.",
      },
      {
        id: "c3",
        name: "Carla Nguyen",
        phone: "(555) 448-1180",
        email: "carla@example.com",
        address: "780 Pine Rd",
        notes: "",
      },
    ],
    team: [
      {
        id: "m1",
        name: "Marcus Lee",
        role: "Lead carpenter",
        rate: 32,
        phone: "(555) 600-1001",
        verified: true,
        skills: ["Carpentry"],
      },
      { id: "m2", name: "Ana Torres", role: "Painter", rate: 26, phone: "(555) 600-1002" },
      { id: "m3", name: "Jake Miller", role: "Helper", rate: 20, phone: "(555) 600-1003" },
    ],
    estimates: [
      {
        id: "e1",
        groupId: "g1",
        version: 1,
        clientId: "c1",
        title: "Kitchen repaint",
        trades: ["Painting", "Drywall"],
        measurements: [{ id: "x1", label: "Kitchen walls", length: 14, width: 9 }],
        supplies: [{ id: "s1", name: "Interior paint (gal)", qty: 4, cost: 42 }],
        crew: [{ id: "k1", name: "Ana Torres", hours: 16, rate: 26 }],
        margin: 30,
        total: 834.29,
        createdAt: now,
      },
    ],
    jobs: [
      {
        id: "j1",
        clientId: "c1",
        title: "Kitchen repaint",
        date: inDays(1),
        time: "08:00",
        address: "44 Maple Ave",
        crew: ["m1", "m2"],
        estimateId: "e1",
        totalDue: 834.29,
        trades: ["Painting", "Drywall"],
      },
      {
        id: "j2",
        clientId: "c2",
        title: "Deck repair",
        date: inDays(3),
        time: "09:30",
        address: "9 Birch Ct",
        crew: ["m1", "m3"],
      },
      {
        id: "j3",
        clientId: "c3",
        title: "Tile backsplash",
        date: inDays(6),
        time: "10:00",
        address: "780 Pine Rd",
        crew: ["m2"],
      },
    ],
    assignments: [
      { id: "a1", jobId: "j1", memberId: "m1", status: "accepted" },
      { id: "a2", jobId: "j2", memberId: "m1", status: "new" },
      { id: "a3", jobId: "j1", memberId: "m2", status: "accepted" },
      { id: "a4", jobId: "j2", memberId: "m3", status: "new" },
      { id: "a5", jobId: "j3", memberId: "m2", status: "new" },
    ],
    messages: [
      {
        id: "g1",
        from: "Robin Hayes",
        role: "contractor",
        text: "Materials for the deck job arrive Thursday.",
        at: now,
        readBy: ["contractor"],
      },
      {
        id: "g2",
        from: "Marcus Lee",
        role: "employee",
        text: "Got it, I'll bring the miter saw.",
        at: now,
        readBy: ["employee"],
      },
    ],
    updates: [
      {
        id: "u1",
        recipientId: "contractor",
        text: "Deck repair added to your schedule.",
        at: now,
        read: false,
      },
      {
        id: "u2",
        recipientId: "contractor",
        text: "Safety meeting moved to Friday 7:30am.",
        at: now,
        read: false,
      },
    ],
    supplies: [
      { id: "p1", name: "Interior paint", trade: "Painting", unit: "gal", cost: 42 },
      { id: "p2", name: "Drywall sheet 4x8", trade: "Drywall", unit: "sheet", cost: 16 },
      { id: "p3", name: "Wood screws", trade: "Carpentry", unit: "box", cost: 9.5 },
      { id: "p4", name: "Thinset mortar", trade: "Tile", unit: "bag", cost: 24 },
    ],
  };
}

// The public app has no persistence, credentials or write API.
function freeze(value: object) {
  Object.freeze(value);
  for (const item of Object.values(value))
    if (item && typeof item === "object" && !Object.isFrozen(item)) freeze(item);
}
export const sample = seed();
sample.jobs.forEach((j) => {
  j.sessions = [
    { id: j.id + "-visit", date: j.date, startTime: j.time, endTime: "17:00", status: "scheduled" },
  ];
});
const dana = sample.clients[0]!;
dana.addressParts = {
  line1: dana.address,
  line2: "",
  city: "Springfield",
  state: "MA",
  zip: "01103",
};
dana.address = formatAddress(dana.addressParts);
sample.jobs[0]!.address = dana.address;
sample.jobs[0]!.invoiceTerms = newInvoiceTerms(sample.business.schedulingTimeZone);
freeze(sample);
export function useStore() {
  return { s: sample, theme: sample.settings.contractor.theme };
}
