type RecordedStatus = "new" | "pending" | "accepted" | "declined";
export type AssignmentDisplayStatus =
  "pending" | "accepted" | "completed" | "closed" | "declined" | "cancelled";

export const assignmentStatusLabels: Record<AssignmentDisplayStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  completed: "Completed",
  closed: "Pending · Job closed",
  declined: "Declined",
  cancelled: "Cancelled",
};

export function assignmentDisplayStatus(
  status: RecordedStatus,
  jobStatus?: string,
): AssignmentDisplayStatus {
  if (status === "declined") return "declined";
  if (jobStatus === "cancelled") return "cancelled";
  if (jobStatus === "completed") return status === "accepted" ? "completed" : "closed";
  return status === "accepted" ? "accepted" : "pending";
}

export type AssignmentWorkSession = {
  date: string;
  startTime: string;
  endTime: string;
  status?: string;
};

const sessionKey = (session: AssignmentWorkSession) => `${session.date}T${session.startTime}`;

export function assignmentWorkSessions(sessions: readonly AssignmentWorkSession[]) {
  return sessions
    .filter((session) => session.status !== "cancelled" && session.date && session.startTime)
    .sort((a, b) => sessionKey(a).localeCompare(sessionKey(b)));
}

function workdayKey(date: string, minutes: number) {
  return `${date}T${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function upcomingAssignmentSessions(
  sessions: readonly AssignmentWorkSession[],
  date: string,
  minutes: number,
) {
  const now = workdayKey(date, minutes);
  return assignmentWorkSessions(sessions).filter((session) => sessionKey(session) >= now);
}

const groups = [
  { id: "pending", label: "Assigned / Pending" },
  { id: "accepted", label: "Accepted assignments" },
  { id: "completed", label: "Completed assignments" },
  { id: "closed", label: "Closed assignments" },
  { id: "declined", label: "Declined assignments" },
] as const;

export function sortEmployeeAssignments<
  T extends {
    id: string;
    status: RecordedStatus;
    jobStatus?: string | undefined;
    sessions: readonly AssignmentWorkSession[];
  },
>(assignments: readonly T[], date: string, minutes: number) {
  const now = workdayKey(date, minutes);
  const items = assignments.map((assignment) => {
    const status = assignmentDisplayStatus(assignment.status, assignment.jobStatus);
    const sessions = assignmentWorkSessions(assignment.sessions);
    const upcoming = sessions.find((session) => sessionKey(session) >= now);
    const last = sessions.at(-1);
    return {
      assignment,
      status,
      next: upcoming ? sessionKey(upcoming) : "",
      last: last ? sessionKey(last) : "",
    };
  });
  return groups.flatMap((group) => {
    const matches = items.filter(({ status }) =>
      group.id === "closed" ? status === "closed" || status === "cancelled" : status === group.id,
    );
    matches.sort((a, b) => {
      if (group.id === "pending" || group.id === "accepted") {
        if (a.next !== b.next) {
          if (!a.next) return 1;
          if (!b.next) return -1;
          return a.next.localeCompare(b.next);
        }
        if (a.next) return a.assignment.id.localeCompare(b.assignment.id);
      }
      return b.last.localeCompare(a.last) || a.assignment.id.localeCompare(b.assignment.id);
    });
    return matches.length ? [{ ...group, items: matches }] : [];
  });
}

export const assignmentFilterOptions = [
  ["all", "Show All"],
  ["accepted", "Accepted"],
  ["completed", "Completed"],
  ["declined", "Declined"],
  ["pending", "Pending"],
] as const;

export type AssignmentFilterChoice = (typeof assignmentFilterOptions)[number][0];

export function searchAssignment(
  filter: AssignmentFilterChoice,
  search: string,
  status: AssignmentDisplayStatus,
  title: string,
  details: readonly string[],
) {
  return (
    (filter === "all" || filter === status) &&
    [
      title,
      ...(status === "pending" || status === "accepted" || status === "completed" ? details : []),
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );
}
