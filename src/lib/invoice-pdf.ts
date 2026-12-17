import { estimateRecordCosts } from "./estimate";
import { sumPricingCosts } from "./pricing";
import type { Estimate, Job } from "./store";

export type InvoicePdfLine = {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

/** Allocate the approved customer-facing job total across real estimate
 * materials and labor lines. Do not expose internal profit or markup. */
export function buildInvoiceLines(
  estimate: Estimate | undefined,
  job: Pick<Job, "title">,
  approvedTotal: number,
): InvoicePdfLine[] {
  const inputs: { description: string; quantity: number; factors: [number, number] }[] = [];
  if (estimate) {
    const costs = estimateRecordCosts(
      estimate.supplies,
      estimate.crew,
      estimate.pricing,
      estimate.professionalCrew,
    );
    for (const item of costs.supplyLines) {
      if (item.qty > 0 && item.cost > 0)
        inputs.push({
          description: item.name,
          quantity: item.qty,
          factors: [item.qty, item.cost],
        });
    }
    if (costs.labor > 0)
      inputs.push({
        description: job.title || "Contracted services",
        quantity: 1,
        factors: [1, costs.labor],
      });
  }
  const totalCents = Math.round(Math.max(0, approvedTotal) * 100);
  const weightSum = sumPricingCosts(inputs.map((item) => item.factors));
  if (!inputs.length || weightSum.lte(0))
    return [
      {
        description: job.title || "Contracted services",
        quantity: 1,
        unitPrice: totalCents / 100,
        amount: totalCents / 100,
      },
    ];
  let centsRemaining = totalCents;
  return inputs.map((item, i) => {
    const cents =
      i === inputs.length - 1
        ? centsRemaining
        : Math.min(
            centsRemaining,
            sumPricingCosts([item.factors])
              .times(totalCents)
              .div(weightSum)
              .toDecimalPlaces(0)
              .toNumber(),
          );
    centsRemaining -= cents;
    const price = cents / 100;
    return {
      description: item.description,
      quantity: item.quantity,
      unitPrice: price / item.quantity,
      amount: price,
    };
  });
}
