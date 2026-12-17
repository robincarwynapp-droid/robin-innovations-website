import { z } from "zod";
import { localeFor, type Lang } from "./i18n";

export const invoiceTermsSchema = z.object({
  method: z.enum(["upon_receipt", "custom"]),
  dueDate: z.iso.date().refine((value) => !value.startsWith("0000-")),
});

export type InvoiceTerms = z.infer<typeof invoiceTermsSchema>;

const defaultTimeZone = "America/New_York";

export function invoiceBusinessDate(timeZone = defaultTimeZone, now = new Date()) {
  const partsFor = (zone: string) =>
    new Intl.DateTimeFormat("en", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
  let parts;
  try {
    parts = partsFor(timeZone);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    parts = partsFor(defaultTimeZone);
  }
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function newInvoiceTerms(timeZone?: string, now = new Date()): InvoiceTerms {
  return { method: "upon_receipt", dueDate: invoiceBusinessDate(timeZone, now) };
}

export function formatInvoiceDueDate(dueDate: string, lang: Lang): string {
  return new Date(dueDate + "T00:00:00Z").toLocaleDateString(localeFor(lang), { timeZone: "UTC" });
}

export const invoiceTermsLabel = ({ method }: InvoiceTerms) =>
  method === "upon_receipt" ? "Due upon receipt" : "Due by specified date";
