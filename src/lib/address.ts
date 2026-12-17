export type Address = { line1: string; line2: string; city: string; state: string; zip: string };
export type SavedCity = Pick<Address, "city" | "state">;

export const US_STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );
export const emptyAddress = (): Address => ({ line1: "", line2: "", city: "", state: "", zip: "" });
export const cityKey = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();
export const addressLabels: Record<keyof Address, string> = {
  line1: "Address Line 1",
  line2: "Address Line 2",
  city: "City",
  state: "State",
  zip: "ZIP Code",
};

export function missingAddressFields(address?: Address) {
  return (["line1", "city", "state", "zip"] as const).filter((key) => {
    const value = address?.[key].trim() ?? "";
    if (key === "zip") return !/^\d{5}(-\d{4})?$/.test(value);
    if (key === "state") return !US_STATES.includes(value);
    return !value;
  });
}

export function formatAddress(value: Address) {
  const city = [value.city.trim(), value.state.trim()].filter(Boolean).join(", ");
  const area = [city, value.zip.trim()].filter(Boolean).join(" ");
  return [value.line1.trim(), value.line2.trim(), area].filter(Boolean).join(", ");
}

export const addressText = (parts: Address | undefined, legacy = "") =>
  parts ? formatAddress(parts) : legacy;

export function rememberCity(rows: SavedCity[], value: SavedCity) {
  const city = value.city.trim().replace(/\s+/g, " ");
  const state = value.state.trim();
  if (!city || city.length > 120 || (state && !US_STATES.includes(state))) return;
  const key = cityKey(city);
  if (rows.some((row) => cityKey(row.city) === key && (row.state === state || !state))) return;
  if (state) {
    const pending = rows.find((row) => cityKey(row.city) === key && !row.state);
    if (pending) {
      pending.state = state;
      return;
    }
  }
  rows.push({ city, state });
}
