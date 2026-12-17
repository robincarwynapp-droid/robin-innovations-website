import Decimal from "decimal.js";
import { money, type CrewLine } from "./estimate";
import { tr, type Lang } from "./i18n";
import type { Job, State } from "./store";

export type CompensationTerms =
  { type: "job"; amount: number } | { type: "hour"; rate: number; hours: number };

export type CompensationRevision = {
  id: string;
  terms: CompensationTerms;
  createdAt: string;
  confirmedAt?: string | undefined;
};

export function compensationTerms(
  line: Pick<CrewLine, "paymentType" | "jobAmount" | "rate" | "hours">,
): CompensationTerms {
  const terms: CompensationTerms =
    line.paymentType === "job"
      ? { type: "job", amount: line.jobAmount ?? 0 }
      : { type: "hour", rate: line.rate, hours: line.hours };
  validateCompensation(terms);
  return terms;
}

export function compensationTotal(terms: CompensationTerms) {
  return terms.type === "job"
    ? terms.amount
    : new Decimal(terms.rate).times(terms.hours).toDecimalPlaces(2).toNumber();
}

export function validateCompensation(terms: CompensationTerms) {
  const amount = terms.type === "job" ? terms.amount : terms.rate;
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    amount > 999999999 ||
    new Decimal(amount).decimalPlaces() > 2 ||
    (terms.type === "hour" &&
      (!Number.isFinite(terms.hours) ||
        terms.hours < 0 ||
        terms.hours > 100000 ||
        compensationTotal(terms) > 999999999))
  )
    throw Error("Enter valid nonnegative job compensation.");
}

export function compensationLabel(terms: CompensationTerms, lang: Lang) {
  return tr(lang, terms.type === "job" ? "{amount}/job" : "{amount}/hr", {
    amount: money(terms.type === "job" ? terms.amount : terms.rate, lang),
  });
}

export function visibleCompensation(s: State, job: Job, member: string) {
  if (
    s.role !== "contractor" &&
    (s.role !== "employee" ||
      member !== s.employeeId ||
      !s.team.some((person) => person.id === member && person.active !== false) ||
      !s.assignments.some(
        (a) => a.jobId === job.id && a.memberId === member && a.status !== "declined",
      ))
  )
    return [];
  return job.compensation?.[member] ?? [];
}
