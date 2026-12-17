import type { State, Payment, Job } from "./store";
import { uid } from "./store";
import { invoiceTermsSchema, type InvoiceTerms } from "./invoice-terms";
/** Scheduled job's approved total is a stable invoice snapshot, while drafts use the estimate. */
export const amountDue = (s: State, j: Job) =>
  j.totalDue ?? s.estimates.find((e) => e.id === j.estimateId)?.total ?? 0;
/** Stable, numeric-only invoice numbers. Legacy jobs reserve their original order. */
export function invoiceNumberFor(s: State, job: Job): string {
  if (job.invoiceNumber && /^\d{4,8}$/.test(job.invoiceNumber)) return job.invoiceNumber;
  const legacy = s.jobs.filter(
    (item) => !item.invoiceNumber || !/^\d{4,8}$/.test(item.invoiceNumber),
  );
  const reserved = new Set(
    s.jobs
      .map((item) => item.invoiceNumber)
      .filter((n): n is string => Boolean(n && /^\d{4,8}$/.test(n))),
  );
  let candidate = 1000;
  for (const item of legacy) {
    while (reserved.has(String(candidate))) candidate++;
    if (item.id === job.id) return String(candidate);
    candidate++;
  }
  throw new Error("Invoice number is unavailable.");
}
export function nextInvoiceNumber(s: State): string {
  const used = new Set(s.jobs.map((job) => invoiceNumberFor(s, job)));
  let number = 1000;
  while (used.has(String(number)) && number <= 99999999) number++;
  if (number > 99999999) throw new Error("Invoice number limit reached.");
  return String(number);
}
export const invoiceFor = (s: State, j: Job) => ({
  invoiceId: invoiceNumberFor(s, j),
  terms: j.invoiceTerms,
  jobId: j.id,
  estimateId: j.estimateId,
  clientId: j.clientId,
  jobLabel: j.title,
  serviceAddress: j.address,
  total: amountDue(s, j),
  collected: collected(s, j.id),
  balance: balance(s, j),
  paymentStatus: paymentStatus(s, j),
  jobStatus: j.status ?? "scheduled",
  payments: (s.payments ?? []).filter((p) => p.jobId === j.id),
});
export const collected = (s: State, jobId: string) =>
  (s.payments ?? [])
    .filter((p) => p.jobId === jobId)
    .reduce((n, p) => n + Math.round(p.amount * 100), 0) / 100;
export const balance = (s: State, j: Job) =>
  Math.max(0, (Math.round(amountDue(s, j) * 100) - Math.round(collected(s, j.id) * 100)) / 100);
export const paymentStatus = (s: State, j: Job) => {
  const paid = collected(s, j.id);
  return paid <= 0 ? "UNPAID" : balance(s, j) <= 0 ? "PAID" : "PARTIALLY PAID";
};
export function setInvoiceDueDate(
  s: State,
  jobId: string,
  dueDate: string,
  expected?: InvoiceTerms,
) {
  const job = s.jobs.find((entry) => entry.id === jobId);
  if (s.role !== "contractor" || !job || job.status === "cancelled" || balance(s, job) <= 0)
    throw Error("This invoice is unavailable for payment terms changes.");
  if (
    job.invoiceTerms?.dueDate !== expected?.dueDate ||
    job.invoiceTerms?.method !== expected?.method
  )
    throw Error("Invoice terms changed. Reopen the editor and try again.");
  const parsed = invoiceTermsSchema.safeParse({ method: "custom", dueDate });
  if (!parsed.success) throw Error("Enter a valid invoice due date.");
  job.invoiceTerms = parsed.data;
}

export function recordPayment(
  s: State,
  jobId: string,
  amount: number,
  method: Payment["method"],
  requestId?: string,
) {
  const j = s.jobs.find((x) => x.id === jobId);
  if (!j) throw Error("Job not found");
  if (!["Cash", "Check", "Credit/Debit Card"].includes(method))
    throw Error("Invalid payment method.");
  const cents = Math.round(amount * 100);
  if (
    !Number.isFinite(amount) ||
    !Number.isSafeInteger(cents) ||
    cents <= 0 ||
    amount !== cents / 100
  )
    throw Error("Enter a positive payment with no more than two decimal places.");
  const previous = requestId
    ? (s.payments ?? []).find((p) => p.requestId === requestId)
    : undefined;
  if (previous) {
    if (
      previous.jobId !== jobId ||
      Math.round(previous.amount * 100) !== cents ||
      previous.method !== method
    )
      throw Error("Payment request conflicts with an earlier payment.");
    return j;
  }
  if (j.status === "cancelled") throw Error("Canceled jobs cannot accept payments.");
  if (cents > Math.round(balance(s, j) * 100))
    throw Error("Payment exceeds the remaining balance.");
  s.payments ??= [];
  s.payments.push({
    id: uid(),
    jobId,
    amount: cents / 100,
    method,
    ...(requestId ? { requestId } : {}),
    receivedAt: new Date().toISOString(),
  });
  return j;
}
export const incomeWithin = (s: State, from: Date, to: Date) =>
  (s.payments ?? [])
    .filter((p) => {
      const d = new Date(p.receivedAt);
      return d >= from && d <= to;
    })
    .reduce((v, p) => v + Math.round(p.amount * 100), 0) / 100;
