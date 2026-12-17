import Decimal from "decimal.js";

const PriceDecimal = Decimal.clone({ precision: 80 });

export const DEFAULT_PROFIT_MARGIN = 25;

export type PriceUnit = "amount" | "percent";
export interface PricingOptions {
  calculation?: "gross-v2" | "gross-v3";
  method: "calculated" | "custom";
  customPrice: number;
  adjustment: { unit: PriceUnit; value: number };
  discount: { enabled: boolean; unit: PriceUnit; value: number };
  notes: string;
}
export const defaultPricing = (
  method: PricingOptions["method"] = "calculated",
  customPrice = 0,
): PricingOptions => ({
  method,
  customPrice,
  adjustment: { unit: "percent", value: 0 },
  discount: { enabled: false, unit: "percent", value: 0 },
  notes: "",
});
export const usesGrossPricing = (pricing?: PricingOptions) =>
  pricing?.calculation === "gross-v2" || pricing?.calculation === "gross-v3";

export function withProfessionalPricing(pricing: PricingOptions): PricingOptions {
  return { ...quickQuotePricing(pricing), calculation: "gross-v3" };
}

export const newPricing = (
  method: PricingOptions["method"] = "calculated",
  customPrice = 0,
): PricingOptions => ({ ...defaultPricing(method, customPrice), calculation: "gross-v2" });

/** Use existing approved terms as a starting point, excluding obsolete adjustments. */
export function quickQuotePricing(saved?: PricingOptions, savedTotal?: number): PricingOptions {
  if (!saved) return savedTotal === undefined ? newPricing() : newPricing("custom", savedTotal);
  return {
    ...saved,
    calculation: saved.calculation === "gross-v3" ? "gross-v3" : "gross-v2",
    adjustment: { unit: "percent", value: 0 },
  };
}

export interface PriceBreakdown {
  calculatedBase: number;
  baseProfit: number;
  base: number;
  adjustmentAmount: number;
  subtotal: number;
  discountAmount: number;
  total: number;
  profit: number;
}
function roundedCents(value: Decimal) {
  const rounded = value.toDecimalPlaces(0, Decimal.ROUND_HALF_CEIL).toNumber();
  if (!Number.isSafeInteger(rounded))
    throw Error("Enter a finite price within the supported currency range.");
  return rounded;
}
function dollarCents(value: number) {
  const scaled = new PriceDecimal(value).times(100);
  if (scaled.isFinite() && !scaled.isInteger())
    throw Error("Dollar amounts can have at most two decimal places.");
  return roundedCents(scaled);
}
export function sumPricingCosts(lines: ReadonlyArray<readonly [number, number]>): Decimal {
  return lines.reduce(
    (total, [quantity, price]) => total.plus(new PriceDecimal(quantity).times(price)),
    new PriceDecimal(0),
  );
}
export function calculatePricing(
  cost: number | Decimal,
  margin: number,
  pricing: PricingOptions,
): PriceBreakdown {
  const exactCost = new PriceDecimal(cost);
  if (
    !exactCost.isFinite() ||
    exactCost.lt(0) ||
    !Number.isFinite(margin) ||
    margin < 0 ||
    margin > 90
  )
    throw Error("Costs must be nonnegative and the base margin must be between 0 and 90.");
  if (usesGrossPricing(pricing) && (!Number.isInteger(margin) || pricing.adjustment.value !== 0))
    throw Error("Use a whole-number base margin and a zero price adjustment.");
  if (
    !["calculated", "custom"].includes(pricing.method) ||
    !["amount", "percent"].includes(pricing.adjustment.unit) ||
    !["amount", "percent"].includes(pricing.discount.unit)
  )
    throw Error("Choose a valid pricing method and adjustment unit.");
  const calculatedBase = roundedCents(
    exactCost.times(10000).div(new PriceDecimal(100).minus(margin)),
  );
  const custom = dollarCents(pricing.customPrice);
  if (custom < 0) throw Error("Custom price cannot be negative.");
  const base = pricing.method === "custom" ? custom : calculatedBase;
  if (!Number.isFinite(pricing.adjustment.value)) throw Error("Enter a finite price adjustment.");
  const adjustment =
    pricing.adjustment.unit === "percent"
      ? roundedCents(new PriceDecimal(base).times(pricing.adjustment.value).div(100))
      : dollarCents(pricing.adjustment.value);
  const subtotal = base + adjustment;
  if (!Number.isSafeInteger(subtotal) || subtotal < 0)
    throw Error("The price adjustment cannot reduce the subtotal below zero.");
  let discount = 0;
  if (pricing.discount.enabled) {
    if (
      usesGrossPricing(pricing) &&
      pricing.discount.unit === "percent" &&
      !Number.isInteger(pricing.discount.value)
    )
      throw Error("Use a whole-number percentage.");
    if (
      !Number.isFinite(pricing.discount.value) ||
      pricing.discount.value < 0 ||
      (pricing.discount.unit === "percent" && pricing.discount.value > 100)
    )
      throw Error("Enter a nonnegative discount; percentage discounts cannot exceed 100%.");
    discount =
      pricing.discount.unit === "percent"
        ? roundedCents(new PriceDecimal(subtotal).times(pricing.discount.value).div(100))
        : dollarCents(pricing.discount.value);
    if (discount > subtotal) throw Error("Discount cannot exceed the adjusted subtotal.");
  }
  const total = subtotal - discount;
  if (!Number.isSafeInteger(total))
    throw Error("Enter a finite price within the supported currency range.");
  const costCents = roundedCents(exactCost.times(100));
  return {
    calculatedBase: calculatedBase / 100,
    baseProfit: (calculatedBase - costCents) / 100,
    base: base / 100,
    adjustmentAmount: adjustment / 100,
    subtotal: subtotal / 100,
    discountAmount: discount / 100,
    total: total / 100,
    profit: (total - costCents) / 100,
  };
}
export function pricingPreview(
  cost: number | Decimal,
  margin: number,
  pricing: PricingOptions,
): PriceBreakdown & { error: string | null } {
  try {
    return { ...calculatePricing(cost, margin, pricing), error: null };
  } catch (error) {
    return {
      calculatedBase: 0,
      baseProfit: 0,
      base: 0,
      adjustmentAmount: 0,
      subtotal: 0,
      discountAmount: 0,
      total: 0,
      profit: 0,
      error: error instanceof Error ? error.message : "Unable to calculate price.",
    };
  }
}
