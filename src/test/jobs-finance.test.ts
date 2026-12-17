import { describe, it, expect } from "vitest";
import {
  scheduleEstimate,
  jobsOnDate,
  isVisibleToEmployee,
  syncEstimateToJob,
  jobForEstimate,
} from "@/lib/jobs";
import {
  recordPayment,
  paymentStatus,
  balance,
  collected,
  amountDue,
  invoiceFor,
} from "@/lib/finance";
import type { Estimate, State } from "@/lib/store";
const example = () => {
  const e: Estimate = {
    id: "e1",
    groupId: "g1",
    version: 1,
    clientId: "c1",
    title: "Deck Repair",
    kind: "estimate",
    trades: ["Carpentry"],
    measurements: [],
    supplies: [],
    crew: [],
    locations: [
      {
        id: "l1",
        name: "Deck",
        description: "Replace damaged boards",
        services: ["Carpentry"],
        measurements: [],
        supplies: [],
      },
    ],
    total: 2500,
    margin: 0,
    createdAt: "2026-11-06",
    serviceAddress: "123 Oak Street, Boston, MA 02109",
    serviceAddressParts: {
      line1: "123 Oak Street",
      line2: "",
      city: "Boston",
      state: "MA",
      zip: "02109",
    },
  };
  const s = {
    clients: [{ id: "c1" }],
    team: [{ id: "m1", active: true }],
    estimates: [e],
    jobs: [],
    assignments: [],
    updates: [],
    payments: [],
  } as unknown as State;
  return { s, e };
};
const slots = [
  { date: "2026-11-09", startTime: "08:00", endTime: "12:00" },
  { date: "2026-11-11", startTime: "10:00", endTime: "15:00" },
  { date: "2026-11-13", startTime: "09:00", endTime: "13:00" },
];
describe("Connected estimate → scheduling → ticket → invoice workflow", () => {
  it("reuses a unique job ID when adding sessions", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, ["m1"]);
    scheduleEstimate(s, e, slots, ["m1"]);
    expect(s.jobs).toHaveLength(1);
    expect(j.sessions).toHaveLength(3);
    expect(s.assignments).toHaveLength(1);
    expect(jobForEstimate(s, e.id)?.id).toBe(j.id);
  });
  it("keeps address and location-specific details on ticket", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    expect(j.address).toBe(e.serviceAddress);
    expect(j.details).toContain("Replace damaged boards");
    expect(j.totalDue).toBe(2500);
  });
  it("shows accepted but not pending employees on their calendar", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, ["m1"]);
    expect(isVisibleToEmployee(s, j, "m1")).toBe(false);
    expect(jobsOnDate(s, slots[1]!.date, "m1")).toHaveLength(0);
    s.assignments[0]!.status = "accepted";
    expect(jobsOnDate(s, slots[1]!.date, "m1")).toHaveLength(1);
  });
  it("synchronizes estimate changes before payment while preserving the ticket and sessions", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    e.title = "New Deck Repair";
    e.serviceAddress = "456 Elm";
    e.total = 2600;
    syncEstimateToJob(s, e);
    expect(j.id).toBe(s.jobs[0]!.id);
    expect(j.sessions).toHaveLength(3);
    expect(j.title).toBe("New Deck Repair");
    expect(j.address).toBe("123 Oak Street, Boston, MA 02109");
    expect(amountDue(s, j)).toBe(2600);
  });
  it("freezes invoice total after receiving money", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    recordPayment(s, j.id, 1000, "Cash");
    e.total = 2700;
    expect(() => syncEstimateToJob(s, e)).toThrow();
    expect(invoiceFor(s, j).total).toBe(2500);
    expect(invoiceFor(s, j).balance).toBe(1500);
  });
  it("tracks one invoice and real transactions through partial and final payments", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    recordPayment(s, j.id, 1000, "Cash");
    expect(invoiceFor(s, j)).toMatchObject({
      jobId: j.id,
      clientId: "c1",
      total: 2500,
      collected: 1000,
      balance: 1500,
      paymentStatus: "PARTIALLY PAID",
    });
    expect(j.status).toBe("scheduled");
    j.status = "completed";
    expect(invoiceFor(s, j).jobStatus).toBe("completed");
    recordPayment(s, j.id, 1500, "Check");
    expect(invoiceFor(s, j)).toMatchObject({
      total: 2500,
      collected: 2500,
      balance: 0,
      paymentStatus: "PAID",
    });
    expect(s.payments).toHaveLength(2);
  });
  it("never counts an unpaid invoice as collected income", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    expect(balance(s, j)).toBe(2500);
    expect(collected(s, j.id)).toBe(0);
    expect(paymentStatus(s, j)).toBe("UNPAID");
    expect(() => recordPayment(s, j.id, 0, "Cash")).toThrow();
  });
  it("deduplicates payment retries by request ID", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    recordPayment(s, j.id, 100, "Cash", "unique-intent");
    recordPayment(s, j.id, 100, "Cash", "unique-intent");
    expect(collected(s, j.id)).toBe(100);
    expect(s.payments).toHaveLength(1);
  });
  it("rejects overpayments and canceled jobs", () => {
    const { s, e } = example();
    const j = scheduleEstimate(s, e, slots, []);
    expect(() => recordPayment(s, j.id, 3000, "Cash")).toThrow();
    j.status = "cancelled";
    expect(() => recordPayment(s, j.id, 100, "Cash")).toThrow();
  });
});
