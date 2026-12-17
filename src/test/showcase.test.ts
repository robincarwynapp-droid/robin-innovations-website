import { describe, it, expect } from "vitest";
import { sample } from "@/lib/store";
import { client, saveClient, prepareEstimate, generateInvoice } from "@/workflow";

describe("Public showcase", () => {
  it("keeps all source records immutable", () => {
    expect(() => {
      sample.clients[0]!.name = "Visitor";
    }).toThrow();
    expect(() => sample.jobs.pop()).toThrow();
    expect(() => sample.estimates[0]!.crew.splice(0, 1)).toThrow();
  });
  it("carries one client and the approved price through completion", () => {
    const original = JSON.stringify(sample);
    expect(saveClient().clients.filter((c) => c.id === client.id)).toHaveLength(1);
    const estimate = prepareEstimate();
    const invoice = generateInvoice();
    expect(invoice).toMatchObject({
      clientId: client.id,
      estimateId: estimate.id,
      jobStatus: "completed",
      serviceAddress: client.address,
      balance: 834.29,
      total: estimate.total,
    });
    expect(invoice.lines.reduce((n, line) => n + Math.round(line.amount * 100), 0)).toBe(83429);
    expect(JSON.stringify(sample)).toBe(original);
  });
  it("keeps the fixed quote independent of the detailed estimate", () => {
    expect(prepareEstimate(true)).toMatchObject({
      total: 225,
      kind: "quick_quote",
      clientId: client.id,
    });
    expect(prepareEstimate().total).toBe(834.29);
  });
});
