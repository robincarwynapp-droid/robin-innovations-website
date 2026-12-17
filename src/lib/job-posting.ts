import type { Job, State } from "./store";

export const employeePostingMessage = "Clock in to this job before posting.";
export const closedPostingMessage = "Posting is closed for this job.";

export function isSchedulingZone(zone: string) {
  try {
    if (!zone || !/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+$|^UTC$/.test(zone)) return false;
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

export function scheduledStart(date: string, time: string, zone: string) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !isSchedulingZone(zone)
  )
    return undefined;
  const local = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(local)) return undefined;
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const wall = (instant: number) => {
    const { year, month, day, hour, minute } = Object.fromEntries(
      formatter.formatToParts(instant).map(({ type, value }) => [type, value]),
    );
    return `${year}-${month}-${day}T${hour}:${minute}`;
  };
  const possible = [-36, 0, 36]
    .map((hours) => {
      const instant = local + hours * 3_600_000;
      return local - (Date.parse(wall(instant) + ":00Z") - instant);
    })
    .filter((instant) => wall(instant) === `${date}T${time}`);
  // Match Postgres for an ambiguous fall-back time. Reject nonexistent wall times.
  return possible.length ? Math.max(...possible) : undefined;
}

export function postingAccess(
  state: State,
  job: Job,
  now = Date.now(),
): { allowed: boolean; reason: string } {
  if (state.role === "contractor") return { allowed: true, reason: "" };
  if (job.status === "cancelled" || job.status === "completed")
    return { allowed: false, reason: closedPostingMessage };
  const allowed =
    state.role === "employee" &&
    state.team.some((member) => member.id === state.employeeId && member.active !== false) &&
    state.assignments.some(
      (entry) =>
        entry.jobId === job.id &&
        entry.memberId === state.employeeId &&
        entry.status === "accepted",
    ) &&
    (job.timeEntries ?? []).some(
      (entry) => entry.memberId === state.employeeId && Date.parse(entry.checkedInAt) <= now,
    );
  return { allowed, reason: employeePostingMessage };
}

export function requireJobPosting(state: State, job: Job) {
  const access = postingAccess(state, job);
  if (!access.allowed) throw Error(access.reason);
}

export function jobNoteAuthor(state: State) {
  if (state.role === "contractor")
    return state.business.nickname || state.business.owner || state.business.name;
  const member = state.team.find((person) => person.id === state.employeeId);
  return member?.nickname || member?.name || "";
}
