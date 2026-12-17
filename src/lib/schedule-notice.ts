import { localeFor, tr, type Lang } from "./i18n";
import { formatWorkdayHours } from "./workday-format";

type Workday = { date: string; startTime: string; endTime: string };
export type ScheduleChange = { before?: Workday | undefined; after?: Workday | undefined };

export function describeScheduleChange({ before, after }: ScheduleChange, lang: Lang) {
  const crossedYear = before && after && before.date.slice(0, 4) !== after.date.slice(0, 4);
  const date = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString(localeFor(lang), {
      month: "long",
      day: "numeric",
      ...(crossedYear ? { year: "numeric" as const } : {}),
    });
  const hours = (value: Workday) => formatWorkdayHours(value.startTime, value.endTime, lang);
  const workday = (value: Workday) => ({ date: date(value.date), hours: hours(value) });
  if (!before)
    return after
      ? [tr(lang, "Additional workday scheduled: {date}, {hours}.", workday(after))]
      : [];
  if (!after) return [tr(lang, "Workday cancelled: {date}, {hours}.", workday(before))];
  const messages: string[] = [];
  if (before.date !== after.date) {
    messages.push(
      tr(lang, "Date changed: {previous} → {next}.", {
        previous: date(before.date),
        next: date(after.date),
      }),
    );
  }
  if (before.startTime !== after.startTime || before.endTime !== after.endTime) {
    messages.push(
      tr(lang, "Time changed: {previous} → {next}.", {
        previous: hours(before),
        next: hours(after),
      }),
    );
  }
  return messages;
}

export function scheduleEventTitle(lang: Lang, job: string, changes: ScheduleChange[]) {
  const label = changes.some(({ before, after }) => before && after)
    ? "Job Rescheduled: {title}"
    : changes.some(({ after }) => after)
      ? "Workday added: {title}"
      : "Workday cancelled: {title}";
  return tr(lang, label, { title: job });
}
