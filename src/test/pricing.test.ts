import { describe, it, expect } from "vitest";
import { calculatePricing, defaultPricing, pricingPreview } from "@/lib/pricing";
import { estimatePricingCost, validateEstimate } from "@/lib/estimate";
import { recordPayment, invoiceFor } from "@/lib/finance";
import { syncEstimateToJob } from "@/lib/jobs";
import type { Estimate, State } from "@/lib/store";

describe("Customer pricing adjustments and discounts", () => {
  it("keeps legacy calculated margin pricing when no adjustment is selected", () => {
    expect(calculatePricing(800, 20, defaultPricing())).toMatchObject({
      base: 1000,
      total: 1000,
      profit: 200,
    });
  });
  it("applies a percentage price adjustment, then a percentage discount", () => {
    const p = defaultPricing();
    p.adjustment.value = 10;
    p.discount = { enabled: true, unit: "percent", value: 10 };
    expect(calculatePricing(800, 20, p)).toMatchObject({
      base: 1000,
      adjustmentAmount: 100,
      subtotal: 1100,
      discountAmount: 110,
      total: 990,
      profit: 190,
    });
  });
  it("supports dollar adjustments and dollar discounts", () => {
    const p = defaultPricing();
    p.adjustment = { unit: "amount", value: 50 };
    p.discount = { enabled: true, unit: "amount", value: 20 };
    expect(calculatePricing(800, 20, p).total).toBe(1030);
  });
  it("supports custom price with downward adjustment and a discount", () => {
    const p = defaultPricing("custom", 1500);
    p.adjustment = { unit: "percent", value: -10 };
    p.discount = { enabled: true, unit: "amount", value: 100 };
    expect(calculatePricing(800, 20, p)).toMatchObject({ base: 1500, subtotal: 1350, total: 1250 });
  });
  it("rounds each financial stage to cents without floating-point drift", () => {
    const p = defaultPricing("custom", 19.99);
    p.adjustment.value = 10;
    p.discount = { enabled: true, unit: "percent", value: 10 };
    expect(calculatePricing(0, 0, p)).toMatchObject({
      base: 19.99,
      adjustmentAmount: 2,
      subtotal: 21.99,
      discountAmount: 2.2,
      total: 19.79,
    });
  });
  it.each([
    [1.0049, 0, 0, 0, 1],
    [1.005, 0, 0, 0, 1.01],
    [1.0051, 0, 0, 0, 1.01],
    [0.804, 20, 0, 0, 1.01],
    [1, 0, -0.5, 0.5, 0.99],
  ])(
    "matches server boundary for cost %s and margin %s",
    (cost, margin, adjustment, discount, expected) => {
      const pricing = defaultPricing();
      pricing.adjustment.value = adjustment;
      pricing.discount = { enabled: true, unit: "percent", value: discount };
      expect(calculatePricing(cost, margin, pricing).total).toBe(expected);
    },
  );
  it("sums raw fractional line costs before rounding", () => {
    const cost = estimatePricingCost([{ id: "line", name: "Supply", qty: 0.3, cost: 3.35 }], []);
    expect(calculatePricing(cost, 0, defaultPricing()).total).toBe(1.01);
  });
  it("rejects excessive discounts, below-zero prices and fractional-cent custom prices", () => {
    const p = defaultPricing("custom", 100);
    p.discount = { enabled: true, unit: "amount", value: 101 };
    expect(() => calculatePricing(50, 20, p)).toThrow(/Discount cannot exceed/);
    p.discount.value = 0;
    p.adjustment = { unit: "percent", value: -101 };
    expect(() => calculatePricing(50, 20, p)).toThrow(/below zero/);
    p.adjustment.value = 0;
    p.customPrice = 10.001;
    expect(() => calculatePricing(0, 0, p)).toThrow(/decimal places/);
  });
  it("preserves disabled discount inputs without applying them", () => {
    const p = defaultPricing("custom", 100);
    p.discount = { enabled: false, unit: "amount", value: 1000 };
    expect(calculatePricing(10, 0, p).total).toBe(100);
  });
  it("does not return a usable customer price for nonfinite inputs", () => {
    expect(pricingPreview(20, 25, { ...defaultPricing(), customPrice: Infinity })).toMatchObject({
      error: expect.any(String),
      total: 0,
    });
  });
  it("saves notes and validates the final price rather than only the base", () => {
    const pricing = defaultPricing("custom", 200);
    pricing.notes = "Keep this note verbatim: pintar la sala";
    pricing.discount = { enabled: true, unit: "percent", value: 10 };
    const e = {
      id: "e",
      groupId: "g",
      version: 1,
      clientId: "c",
      title: "Work",
      serviceAddress: "1 Main",
      trades: [],
      locations: [],
      measurements: [],
      supplies: [],
      crew: [],
      margin: 0,
      total: 180,
      createdAt: "2026-11-07",
      pricing,
    } satisfies Estimate;
    expect(() => validateEstimate(e)).not.toThrow();
    expect(() => validateEstimate({ ...e, total: 200 })).toThrow(/breakdown/);
    expect(() => validateEstimate({ ...e, total: 180.001 })).toThrow(/breakdown/);
    expect(structuredClone(e).pricing.notes).toBe(pricing.notes);
  });
  it("protects the final adjusted invoice total after a payment", () => {
    const pricing = defaultPricing("custom", 200);
    pricing.discount = { enabled: true, unit: "percent", value: 10 };
    const e = {
      id: "e",
      groupId: "g",
      version: 1,
      clientId: "c",
      title: "Work",
      serviceAddress: "1 Main",
      trades: [],
      locations: [],
      measurements: [],
      supplies: [],
      crew: [],
      margin: 0,
      total: 180,
      createdAt: "2026-11-07",
      pricing,
    } satisfies Estimate;
    const s = {
      jobs: [
        {
          id: "j",
          estimateId: "e",
          clientId: "c",
          title: "Work",
          address: "1 Main",
          date: "2026-11-09",
          time: "08:00",
          crew: [],
          totalDue: 180,
        },
      ],
      estimates: [e],
      payments: [],
    } as unknown as State;
    expect(() => recordPayment(s, "j", 0.010000001, "Cash")).toThrow(/two decimal places/);
    expect(s.payments).toEqual([]);
    recordPayment(s, "j", 50, "Cash");
    e.pricing.discount.value = 20;
    e.total = 160;
    expect(() => syncEstimateToJob(s, e)).toThrow();
    expect(invoiceFor(s, s.jobs[0]!)).toMatchObject({ total: 180, collected: 50, balance: 130 });
  });
});
