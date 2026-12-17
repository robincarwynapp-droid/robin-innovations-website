import { sample, type Estimate } from "./lib/store";
import { storeEstimateDraft, validateEstimate } from "./lib/estimate";
import { quickQuotePricing } from "./lib/pricing";
import { closeJob, scheduleEstimate, sessionsFor } from "./lib/jobs";
import { invoiceFor } from "./lib/finance";
import { buildInvoiceLines } from "./lib/invoice-pdf";

// Each projection starts with the original fictional records. No writes to the store.
export const client = sample.clients[0]!;
export function saveClient() {
  const state = structuredClone(sample);
  state.clients = state.clients.filter((c) => c.id !== client.id);
  const [first, last] = client.name.split(" ");
  const createdClient = { ...client, firstName: first!, lastName: last! };
  if (!state.clients.some((c) => c.id === createdClient.id)) state.clients.push(createdClient);
  return state;
}
export const job = sample.jobs[0]!;
export function prepareEstimate(quick = false, state = saveClient()) {
  const customer = state.clients.find((c) => c.id === client.id)!;
  const original = state.estimates.find((e) => e.id === job.estimateId)!;
  const input: Estimate = quick
    ? {
        ...original,
        id: "q1",
        groupId: "quote",
        title: "Door repaint",
        kind: "quick_quote",
        pricing: quickQuotePricing(undefined, 225),
        trades: [],
        measurements: [],
        supplies: [],
        crew: [],
      }
    : original;
  const draft = storeEstimateDraft(state, {
    ...input,
    clientId: customer.id,
    serviceAddress: customer.address,
    serviceAddressParts: customer.addressParts,
  });
  validateEstimate(draft);
  return draft;
}

export function approveJob() {
  const state = saveClient();
  const estimate = prepareEstimate(false, state);
  const approved = scheduleEstimate(state, estimate, sessionsFor(job), job.crew);
  return { state, approved, estimate };
}
export function generateInvoice() {
  const { state, approved, estimate } = approveJob();
  closeJob(state, approved.id, "completed");
  const invoice = invoiceFor(state, approved);
  return { ...invoice, lines: buildInvoiceLines(estimate, approved, invoice.total) };
}
