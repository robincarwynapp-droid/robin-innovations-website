import { NoteText } from "@/components/robin/Note";
import { areaDisplayName, locationsFor, money } from "@/lib/estimate";
import { localeFor, tr, tradeLabel, type Lang } from "@/lib/i18n";
import type { Client, Estimate } from "@/lib/store";
import type { PriceUnit } from "@/lib/pricing";

export function SavedEstimateDetails({
  estimate,
  client,
  lang,
}: {
  estimate: Estimate;
  client: Client;
  lang: Lang;
}) {
  const pricing = estimate.pricing;
  const { locations: savedLocations, ...legacyEstimate } = estimate;
  const locations = savedLocations?.length ? savedLocations : locationsFor(legacyEstimate);
  const quote = estimate.kind === "quick_quote" || (!estimate.kind && !estimate.trades.length);
  const formatValue = (value: number, unit: PriceUnit) =>
    unit === "amount"
      ? money(value, lang)
      : `${value.toLocaleString(localeFor(lang), { maximumFractionDigits: 20 })}%`;
  const displayTrades = (trades: string[]) =>
    trades.map((trade) => tradeLabel(lang, trade)).join(", ");
  return (
    <details open className="my-2 rounded-lg border border-border text-sm">
      <summary className="min-h-11 cursor-pointer px-3 py-3 font-semibold underline underline-offset-2">
        {tr(lang, "View Details")}
      </summary>
      <div className="space-y-4 border-t border-border p-3 break-words">
        <section className="space-y-1">
          <h3 className="font-bold">
            {tr(lang, quote ? "Quick Quote" : "Estimate")} {tr(lang, "· v")}
            {estimate.version}
          </h3>
          <p>
            <strong>{tr(lang, "Client:")}</strong> {client.name}
          </p>
          <p>
            <strong>{tr(lang, "Service Address:")}</strong>{" "}
            {estimate.serviceAddress || tr(lang, "Not provided")}
          </p>
          <p>
            <strong>{tr(lang, "Services:")}</strong>{" "}
            {displayTrades(estimate.trades) || tr(lang, "Custom quote")}
          </p>
        </section>
        {estimate.scopeOfWork && (
          <section className="space-y-2">
            <h3 className="font-bold">{tr(lang, "Scope of Work")}</h3>
            <p className="whitespace-pre-wrap">{estimate.scopeOfWork}</p>
          </section>
        )}
        {!!(savedLocations?.length || estimate.measurements.length || estimate.supplies.length) && (
          <section className="space-y-3">
            <h3 className="font-bold">{tr(lang, "Work areas")}</h3>
            {locations.map((location) => (
              <div key={location.id} className="space-y-1">
                <h4 className="font-semibold">
                  {areaDisplayName(location, lang) || tr(lang, "Work area")}
                </h4>
                {location.description && (
                  <p className="whitespace-pre-wrap">{location.description}</p>
                )}
                {!!location.services.length && <p>{displayTrades(location.services)}</p>}
                {location.measurements.map((measurement) => (
                  <p key={measurement.id}>
                    {measurement.label && <>{measurement.label} · </>}
                    {measurement.length} × {measurement.width} {tr(lang, "ft")}
                  </p>
                ))}
                {location.supplies.map((supply) => (
                  <p key={supply.id}>
                    {supply.name} · {supply.qty} × {money(supply.cost, lang)}
                  </p>
                ))}
              </div>
            ))}
          </section>
        )}
        {!!estimate.crew.length && (
          <section className="space-y-1">
            <h3 className="font-bold">{tr(lang, "Assigned crew:")}</h3>
            {estimate.crew.map((member) => (
              <div key={member.id}>
                <p>
                  {member.name} ·{" "}
                  {member.paymentType === "job"
                    ? `${money(member.jobAmount ?? 0, lang)} · ${tr(lang, "Per job")}`
                    : `${member.hours} ${tr(lang, "hours")} × ${money(member.rate, lang)}`}
                  {member.leader && <> · {tr(lang, "Crew leader")}</>}
                </p>
                {member.assignments?.map((assignment) => (
                  <p key={assignment.locationId}>
                    {locations.find((location) => location.id === assignment.locationId)?.name} ·{" "}
                    {displayTrades(assignment.services)}
                  </p>
                ))}
              </div>
            ))}
          </section>
        )}
        <section className="space-y-1">
          <h3 className="font-bold">{tr(lang, "Customer pricing")}</h3>
          {pricing && (
            <>
              <p>
                {tr(lang, "Pricing method")}:{" "}
                {tr(lang, pricing.method === "custom" ? "Custom Price" : "Calculated price")}
              </p>
              {pricing.method === "custom" && (
                <p>
                  {tr(lang, "Base price")}: {money(pricing.customPrice, lang)}
                </p>
              )}
              <p>
                {tr(lang, "Price adjustment")}:{" "}
                {formatValue(pricing.adjustment.value, pricing.adjustment.unit)}
              </p>
              {pricing.discount.enabled && (
                <p>
                  {tr(lang, "Discount")}:{" "}
                  {formatValue(pricing.discount.value, pricing.discount.unit)}
                </p>
              )}
              {pricing.notes && (
                <NoteText>
                  <strong>{tr(lang, "Pricing notes")}:</strong> {pricing.notes}
                </NoteText>
              )}
            </>
          )}
          {pricing?.method !== "custom" && (
            <p>
              {tr(lang, "Base profit margin (%)")}: {formatValue(estimate.margin, "percent")}
            </p>
          )}
          <p className="font-bold">
            {tr(lang, "Customer total")}: {money(estimate.total, lang)}
          </p>
        </section>
      </div>
    </details>
  );
}
