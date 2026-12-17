/** No credentials or project identifiers are needed to import the source. */
export function deploymentMode(value: unknown): "setup" | "demo" | "supabase" | "cloud" {
  return value === "demo"
    ? "demo"
    : value === "supabase"
      ? "supabase"
      : value === "cloud"
        ? "cloud"
        : "setup";
}
export const unavailableServices = [
  "Authenticated accounts and business membership",
  "Shared database and private attachment storage",
  "Cross-device messages and notifications",
  "Billing, card processing and email/push delivery",
] as const;
