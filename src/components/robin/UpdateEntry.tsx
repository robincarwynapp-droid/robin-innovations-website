import type { ReactNode } from "react";
import { localeFor, tr, type Lang } from "@/lib/i18n";
import type { ScheduleChange } from "@/lib/schedule-notice";
import { Card } from "./ui";
import { formatWorkdayDate, formatWorkdayHours, hasWorkdayHours } from "@/lib/workday-format";

export function UpdateEntry({
  title,
  lang,
  at,
  unread,
  reason,
  schedule,
  children,
  selection,
  readAction,
  ticketAction,
}: {
  title: string;
  lang: Lang;
  at?: string;
  unread?: boolean;
  reason?: string | undefined;
  schedule?: ScheduleChange[] | undefined;
  children?: ReactNode;
  selection?: ReactNode;
  readAction?: ReactNode;
  ticketAction?: ReactNode;
}) {
  return (
    <Card className="space-y-2">
      <div className="flex items-center gap-2">
        {selection}
        <p className="min-w-0 break-words font-bold">
          {unread && <span aria-label={tr(lang, "Unread")}>● </span>}
          {title}
        </p>
      </div>
      {reason !== undefined && (
        <p className="whitespace-pre-wrap break-words">
          <strong>{tr(lang, "Reason:")}</strong> {reason || tr(lang, "No reason provided")}
        </p>
      )}
      {(["before", "after"] as const).map((side) => {
        const days = schedule?.flatMap((change) => change[side] ?? []) ?? [];
        if (!days.length) return null;
        return (
          <div key={side}>
            <strong>{tr(lang, side === "before" ? "Previous Schedule:" : "New Schedule:")}</strong>
            <ul className="space-y-1">
              {days.map((day, index) => (
                <li key={index} className="flex flex-wrap gap-x-2">
                  <span>
                    {day.date ? formatWorkdayDate(day.date, lang) : tr(lang, "Date unavailable")}
                  </span>
                  <span aria-hidden="true">|</span>
                  <span>
                    {hasWorkdayHours(day.startTime, day.endTime)
                      ? formatWorkdayHours(day.startTime, day.endTime, lang)
                      : tr(lang, "Hours are incomplete.")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {children}
      {at && (
        <time className="block text-xs text-muted-foreground" dateTime={at}>
          {new Date(at).toLocaleString(localeFor(lang))}
        </time>
      )}
      {(readAction || ticketAction) && (
        <footer className="grid grid-cols-2 items-center gap-2 [&>*]:min-w-0">
          <div>{readAction}</div>
          <div className="flex justify-end text-right">{ticketAction}</div>
        </footer>
      )}
    </Card>
  );
}
