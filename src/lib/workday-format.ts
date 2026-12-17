import type { Lang } from "./i18n";

export const endOfDay = "24:00";
export const workdayStart = /^([01]\d|2[0-3]):[0-5]\d$/;
export const workdayEnd = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;

export function workdayTimeIssue(start: string, end: string) {
  if (!workdayStart.test(start)) return "Enter a valid start time.";
  if (!workdayEnd.test(end)) return "Enter a valid stop time.";
  if (start >= end) return "Stop time must be after start time. Split overnight work across dates.";
  return undefined;
}

export function workdayMinutes(start: string, end: string) {
  if (workdayTimeIssue(start, end)) return undefined;
  const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
  return minutes(end) - minutes(start);
}

export function formatWorkdayDate(date: string, lang: Lang) {
  const [year, month, day] = date.split("-");
  return lang === "es" ? `${day}/${month}/${year}` : `${month}/${day}/${year}`;
}

function formatWorkdayTime(value: string, lang: Lang) {
  const [hours = "", minutes = "00"] = value.split(":");
  if (!hours) return "";
  const hour = Number(hours) % 24;
  return lang === "es"
    ? `${hours.padStart(2, "0")}:${minutes}`
    : `${hour % 12 || 12}:${minutes} ${hour < 12 ? "AM" : "PM"}`;
}

export function formatWorkdayHours(start: string, end: string | undefined, lang: Lang) {
  const first = formatWorkdayTime(start, lang);
  return end && end !== start ? `${first}–${formatWorkdayTime(end, lang)}` : first;
}

export function hasWorkdayHours(start: string, end: string) {
  const clock = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
  return (
    clock.test(start) &&
    (clock.test(end) || /^24:00(?::00)?$/.test(end)) &&
    start.slice(0, 5) < end.slice(0, 5)
  );
}

export function offsetScheduleDate(date: string, days: number) {
  const calendar = new Date(date + "T12:00:00Z");
  calendar.setUTCDate(calendar.getUTCDate() + days);
  return calendar.toISOString().slice(0, 10);
}

export function scheduleWeekStart(day: string) {
  return offsetScheduleDate(day, -new Date(day + "T12:00:00Z").getUTCDay());
}
