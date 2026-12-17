import { isFloorPlanLocation, planLocations } from "./floor-plan";
import Decimal from "decimal.js";
import { tr, type Lang } from "./i18n";
import {
  calculatePricing,
  defaultPricing,
  newPricing,
  pricingPreview,
  sumPricingCosts,
  usesGrossPricing,
  type PricingOptions,
} from "./pricing";
import type { ProfessionalCrew } from "./professional-assignments";
import type { Estimate, Member, State } from "./store";
import { matchesTeamMember } from "./team-search";
export interface Measurement {
  id: string;
  label: string;
  length: number;
  width: number;
}
export interface SupplyLine {
  id: string;
  name: string;
  qty: number;
  cost: number;
}
export interface CrewLine {
  id: string;
  memberId?: string;
  name: string;
  hours: number;
  rate: number;
  paymentType?: "hour" | "job";
  jobAmount?: number;
  leader?: boolean;
  assignments?: { locationId: string; services: string[] }[];
}

export const TRADES = [
  "Painting",
  "Drywall",
  "Flooring",
  "Roofing",
  "Plumbing",
  "Electrical",
  "Carpentry",
  "Landscaping",
  "Concrete",
  "HVAC",
  "Tile",
  "Siding",
] as const;

/** Specialty trades awaiting dedicated estimate forms and calculation rules.
 * Keep them in TRADES for historical records and employee skill compatibility. */
export const DEFERRED_CONTRACTOR_TRADES = ["Electrical", "Plumbing", "HVAC", "Roofing"] as const;
export const CONTRACTOR_ESTIMATE_TRADES = TRADES.filter(
  (trade) => !(DEFERRED_CONTRACTOR_TRADES as readonly string[]).includes(trade),
);

export function area(ms: Measurement[]) {
  return sumPricingCosts(ms.map((m) => [m.length || 0, m.width || 0])).toNumber();
}
const distinctBy = <T>(rows: T[], key: (row: T) => string) => {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const id = key(row);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};
const pricedSupplies = (rows: SupplyLine[], current?: boolean) =>
  current ? distinctBy(rows, (row) => row.id) : rows;
const pricedCrew = (rows: CrewLine[], current?: boolean) =>
  current
    ? distinctBy(rows, (row) => (row.memberId ? "member:" + row.memberId : "line:" + row.id))
    : rows;
const supplyFactors = ({ qty, cost }: SupplyLine) => [qty || 0, cost || 0] as const;
const crewFactors = ({ paymentType, jobAmount, hours, rate }: CrewLine) =>
  paymentType === "job" ? ([1, jobAmount || 0] as const) : ([hours || 0, rate || 0] as const);

const materialCost = (rows: SupplyLine[]) => sumPricingCosts(rows.map(supplyFactors));
const laborCost = (rows: CrewLine[]) => sumPricingCosts(rows.map(crewFactors));

export const supplyLineTotal = (line: SupplyLine) => materialCost([line]).toNumber();
export const crewLineTotal = (line: CrewLine) => laborCost([line]).toNumber();
export const materialsTotal = (rows: SupplyLine[], current?: boolean) =>
  materialCost(pricedSupplies(rows, current)).toNumber();
export const laborTotal = (rows: CrewLine[], current?: boolean) =>
  laborCost(pricedCrew(rows, current)).toNumber();

export function estimateCosts(
  supplies: SupplyLine[],
  crew: CrewLine[],
  current?: boolean,
  professional: ProfessionalCrew = [],
) {
  const supplyLines = pricedSupplies(supplies, current);
  const crewLines = pricedCrew(crew, current);
  const materials = materialCost(supplyLines);
  const individual = distinctBy(professional, (row) => row.recipient);
  const professionalLabor = sumPricingCosts(
    individual.map(({ terms }) =>
      terms.type === "job" ? [1, terms.amount] : [terms.hours, terms.rate],
    ),
  );
  const labor = laborCost(crewLines).plus(professionalLabor);
  return {
    supplyLines,
    crewLines,
    materials: materials.toNumber(),
    labor: labor.toNumber(),
    professionalLabor: professionalLabor.toNumber(),
    professionalLines: individual,
    total: materials.plus(labor),
  };
}
export type EstimateCosts = ReturnType<typeof estimateCosts>;

export function estimatePricingCost(supplies: SupplyLine[], crew: CrewLine[], current?: boolean) {
  return estimateCosts(supplies, crew, current).total;
}

export function estimateRecordCosts(
  supplies: SupplyLine[],
  crew: CrewLine[],
  pricing?: PricingOptions,
  professional?: ProfessionalCrew,
) {
  return estimateCosts(
    supplies,
    crew,
    usesGrossPricing(pricing),
    pricing?.calculation === "gross-v3" ? professional : undefined,
  );
}

export function crewLineForMember(member: Member, id: string): CrewLine {
  return {
    id,
    memberId: member.id,
    name: member.name,
    hours: 8,
    rate: member.rate,
    paymentType: member.payType ?? "job",
    jobAmount: member.jobRate ?? 0,
  };
}

/** Price so that margin% of the price is profit. Margin clamped 0–90. */
export function priceWithMargin(cost: number, marginPct: number) {
  const margin = Math.min(90, Math.max(0, marginPct));
  return calculatePricing(cost, margin, defaultPricing()).calculatedBase;
}
export const money = (n: number, lang: Lang = "en") =>
  n.toLocaleString(lang === "es" ? "es-US" : "en-US", { style: "currency", currency: "USD" });

/** Delete only work that has never been scheduled. Keep all job-linked records
 * (including cancelled jobs) as part of the contractor's work history. */
export function deleteUnscheduledEstimate(state: State, estimateId: string): void {
  if (state.jobs.some((job) => job.estimateId === estimateId))
    throw Error("This estimate has been scheduled and cannot be deleted.");
  if (
    !state.estimates.some((record) => record.id === estimateId) &&
    !(state.estimateDrafts ?? []).some((record) => record.id === estimateId)
  )
    throw Error("Estimate or Quick Quote was not found.");
  state.estimates = state.estimates.filter((record) => record.id !== estimateId);
  state.estimateDrafts = (state.estimateDrafts ?? []).filter((record) => record.id !== estimateId);
  state.estimateHistory = (state.estimateHistory ?? []).filter(
    (record) => record.id !== estimateId,
  );
}

export function areaDisplayName(area: { id: string; name: string }, lang: Lang) {
  return area.id.endsWith("-work") && area.name === "Job-wide supplies"
    ? tr(lang, "Job-wide supplies")
    : area.name;
}

export function locationsFor(e: Estimate): NonNullable<Estimate["locations"]> {
  if (e.locations) return e.locations;
  // Historical estimates did not scope supplies to a measurement.
  const rows = e.measurements.map((m) => ({
    id: m.id,
    name: m.label,
    services: [...e.trades],
    measurements: [m],
    supplies: [] as SupplyLine[],
  }));
  if (e.supplies.length || !rows.length) {
    rows.push({
      id: `${e.id}-work`,
      name: e.supplies.length && rows.length ? "Job-wide supplies" : "Work area",
      services: rows.length ? [] : [...e.trades],
      measurements: [],
      supplies: structuredClone(e.supplies),
    });
  }
  return rows;
}

export function helpersMatchingSearch(helpers: Member[], search: string): Member[] {
  return [...helpers]
    .filter((member) => matchesTeamMember(member, search))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Hide completed source documents and their unscheduled copies from the client work list. */
export function completedClientEstimateIds(
  state: Pick<State, "estimates" | "estimateDrafts" | "estimateHistory" | "jobs">,
  clientId: string,
) {
  const clientJobs = state.jobs.filter((job) => job.clientId === clientId && job.estimateId);
  const completed = new Set(
    clientJobs.filter((job) => job.status === "completed").map((job) => job.estimateId),
  );
  const retained = new Set(
    clientJobs.filter((job) => job.status !== "completed").map((job) => job.estimateId),
  );
  const records = [
    ...state.estimates,
    ...(state.estimateDrafts ?? []),
    ...(state.estimateHistory ?? []),
  ].filter((record) => record.clientId === clientId);
  const completedGroups = new Set(
    records.filter((record) => completed.has(record.id)).map((record) => record.groupId),
  );
  for (const record of records) {
    if (record.groupId && completedGroups.has(record.groupId) && !retained.has(record.id))
      completed.add(record.id);
  }
  return completed;
}

/** Drafts retain incomplete form fields without changing an approved estimate or job. */
export function storeEstimateDraft(state: State, input: Estimate): Estimate {
  if (!state.clients.some((client) => client.id === input.clientId))
    throw Error("Select a client before saving an estimate draft.");
  if (state.jobs.some((job) => job.estimateId === input.id && job.status === "completed"))
    throw Error("Completed jobs cannot be edited.");
  const record = structuredClone(input);
  record.locations = [
    ...locationsFor(record).filter((location) => !isFloorPlanLocation(location.id)),
    ...planLocations(record.floorPlan),
  ];
  record.measurements = record.locations.flatMap((location) => location.measurements);
  record.supplies = record.locations.flatMap((location) => location.supplies);
  record.pricing ??= state.estimates.some((saved) => saved.id === input.id)
    ? defaultPricing()
    : newPricing();
  record.kind ??= "estimate";
  record.createdAt ||= new Date().toISOString();
  record.total = pricingPreview(
    estimateRecordCosts(record.supplies, record.crew, record.pricing, record.professionalCrew)
      .total,
    record.margin,
    record.pricing,
  ).total;
  state.estimateDrafts ??= [];
  const index = state.estimateDrafts.findIndex((draft) => draft.id === record.id);
  if (index < 0) state.estimateDrafts.push(record);
  else state.estimateDrafts[index] = record;
  return record;
}

export function validateEstimate(e: Estimate) {
  if (!e.title.trim() || !e.clientId) throw Error("Client and job label are required.");
  if (
    !Number.isFinite(e.total) ||
    e.total <= 0 ||
    !Number.isFinite(e.margin) ||
    e.margin < 0 ||
    e.margin > 90
  )
    throw Error("Enter a positive price and a margin between 0 and 90.");
  if (
    e.kind === "quick_quote" &&
    (!usesGrossPricing(e.pricing) || e.pricing?.adjustment.value !== 0)
  )
    throw Error("Quick Quote revisions cannot include a saved price adjustment.");
  if (e.pricing) {
    const current = usesGrossPricing(e.pricing);
    if (current) {
      const matches = <T>(rows: T[], key: (item: T) => string, terms: (item: T) => unknown) => {
        const values = new Map<string, string>();
        return rows.every((item) => {
          const id = key(item);
          const value = JSON.stringify(terms(item));
          if (values.has(id)) return values.get(id) === value;
          values.set(id, value);
          return true;
        });
      };
      if (
        !matches(
          e.supplies,
          (row) => row.id,
          (row) => [row.qty, row.cost],
        ) ||
        !matches(
          e.crew,
          (row) => (row.memberId ? "member:" + row.memberId : "line:" + row.id),
          (row) =>
            row.paymentType === "job" ? ["job", row.jobAmount ?? 0] : ["hour", row.hours, row.rate],
        )
      )
        throw Error("Resolve conflicting costs for duplicate materials or employees.");
    }
    if (e.pricing.calculation === "gross-v3") {
      const recipients = new Set<string>();
      for (const { recipient, terms } of e.professionalCrew ?? []) {
        if (recipients.has(recipient)) throw Error("Select each worker only once");
        recipients.add(recipient);
        const amount = new Decimal(terms.type === "job" ? terms.amount : terms.rate);
        if (
          !amount.isFinite() ||
          amount.lt(0) ||
          amount.gt(999999999) ||
          amount.decimalPlaces() > 2 ||
          (terms.type === "hour" &&
            (!Number.isFinite(terms.hours) ||
              terms.hours < 0 ||
              terms.hours > 100000 ||
              amount.times(terms.hours).gt(999999999)))
        )
          throw Error("Enter valid individual compensation.");
      }
    }
    const cost = estimateRecordCosts(e.supplies, e.crew, e.pricing, e.professionalCrew).total;
    const result = calculatePricing(cost, e.margin, e.pricing);
    if (result.total !== e.total) throw Error("Saved price does not match its pricing breakdown.");
  }
  const valid = (n: number) => Number.isFinite(n) && n >= 0;
  const locations = locationsFor(e);
  if (
    [...e.measurements, ...locations.flatMap((l) => l.measurements)].some(
      (m) => !valid(m.length) || !valid(m.width),
    ) ||
    [...e.supplies, ...locations.flatMap((l) => l.supplies)].some(
      (x) => !valid(x.qty) || !valid(x.cost),
    ) ||
    e.crew.some(
      (c) =>
        !valid(c.hours) || !valid(c.rate) || (c.jobAmount !== undefined && !valid(c.jobAmount)),
    )
  )
    throw Error("Measurements, quantities, costs and labor must be finite, nonnegative numbers.");
}
