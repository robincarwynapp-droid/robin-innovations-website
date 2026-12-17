import { isDemoContractor, demoSelfAssignment } from "./demo-self-assignment";
import { formatAddress, missingAddressFields, type Address } from "./address";
import {
  compensationTerms,
  validateCompensation,
  type CompensationTerms,
} from "./job-compensation";
import { requireJobPosting } from "./job-posting";
import { hasWorkdayHours, workdayTimeIssue } from "./workday-format";
import type { Estimate, Job, JobSession, Member, State, Update } from "./store";
import { isoDate, uid } from "./store";
import { validateEstimate } from "./estimate";
import { CrewScheduleConflict, type CrewConflict } from "./crew-schedule";
import type { ScheduleChange } from "./schedule-notice";
import { nextInvoiceNumber } from "./finance";
import { newInvoiceTerms } from "./invoice-terms";

export function sessionsFor(job: Job): JobSession[] {
  return (
    job.sessions ?? [
      {
        id: `${job.id}-legacy`,
        date: job.date,
        startTime: job.time,
        endTime: job.time,
        status: "scheduled",
      },
    ]
  );
}
export function sessionsOnDate(job: Job, date: string) {
  if (job.status === "cancelled") return [];
  return sessionsFor(job)
    .filter((session) => session.date === date && session.status !== "cancelled")
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}
export function nextSession(job: Job, today = isoDate(new Date())) {
  const active = sessionsFor(job)
    .filter((x) => x.status !== "cancelled")
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  return active.find((x) => x.date >= today) ?? active[0];
}
export function refreshSchedule(job: Job) {
  job.sessions = sessionsFor(job).sort((a, b) =>
    (a.date + a.startTime).localeCompare(b.date + b.startTime),
  );
  const first = job.sessions.find((x) => x.status !== "cancelled");
  job.date = first?.date ?? "";
  job.time = first?.startTime ?? "";
}
export const isVisibleToEmployee = (s: State, j: Job, id: string) =>
  j.status !== "cancelled" &&
  s.team.some((m) => m.id === id && m.active !== false) &&
  s.assignments.some((a) => a.jobId === j.id && a.memberId === id && a.status === "accepted");
export const jobsOnDate = (s: State, date: string, id?: string) =>
  s.jobs.filter(
    (j) =>
      j.status !== "cancelled" &&
      (!id || isVisibleToEmployee(s, j, id)) &&
      sessionsFor(j).some((x) => x.date === date && x.status !== "cancelled"),
  );
export const jobForEstimate = (s: State, id: string) =>
  s.jobs.find((j) => j.estimateId === id && j.status !== "cancelled");
export function notify(
  s: State,
  j: Job,
  text: string,
  recipients?: string[],
  scheduleChanges?: ScheduleChange[],
  event?: Update["event"],
  at = new Date().toISOString(),
) {
  for (const recipientId of new Set(recipients ?? ["contractor", ...j.crew]))
    s.updates.unshift({
      id: uid(),
      jobId: j.id,
      jobTitle: j.title,
      text,
      at,
      read: false,
      recipientId,
      ...(scheduleChanges?.length ? { scheduleChanges } : {}),
      ...(event ? { event } : {}),
    });
}
export function syncEstimateToJob(s: State, e: Estimate) {
  const j = jobForEstimate(s, e.id);
  if (!j) return;
  if (j.status === "completed") throw Error("Completed jobs cannot be edited.");
  const paid = (s.payments ?? []).some((p) => p.jobId === j.id);
  if (paid && Math.round((j.totalDue ?? e.total) * 100) !== Math.round(e.total * 100))
    throw Error("This invoice has payments. Its approved total cannot be changed.");
  if (e.clientId !== j.clientId)
    throw Error("A scheduled estimate cannot be moved to another client.");
  j.title = e.title;
  if (e.scopeOfWork !== undefined) j.scopeOfWork = e.scopeOfWork;
  j.trades = [...e.trades];
  j.details = workSummary(e);
  if (!paid) j.totalDue = e.total;
  return j;
}
export function workSummary(e: Estimate) {
  return (
    (e.locations ?? [])
      .filter((l) => !(l.id.endsWith("-work") && l.name === "Job-wide supplies"))
      .map((l) => [l.name, l.description, l.services.join(", ")].filter(Boolean).join(" — "))
      .join("; ") ||
    e.measurements
      .map((m) => m.label)
      .filter(Boolean)
      .join("; ") ||
    e.trades.join(", ") ||
    "Custom quote"
  );
}
export function validateSlot(x: Omit<JobSession, "id">) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(x.date) ||
    !Number.isFinite(Date.parse(x.date + "T00:00:00Z")) ||
    new Date(x.date + "T00:00:00Z").toISOString().slice(0, 10) !== x.date
  )
    throw Error("Enter a valid workday date.");
  const issue = workdayTimeIssue(x.startTime, x.endTime);
  if (issue) throw Error(issue);
}
const overlap = (a: JobSession, b: JobSession) =>
  a.status !== "cancelled" &&
  b.status !== "cancelled" &&
  a.date === b.date &&
  a.startTime < b.endTime &&
  b.startTime < a.endTime;
function validateWorkdayOverlaps(j: Job) {
  const slots = sessionsFor(j);
  for (let i = 0; i < slots.length; i++)
    for (let k = i + 1; k < slots.length; k++)
      if (overlap(slots[i]!, slots[k]!)) throw Error("Job sessions overlap.");
}

function validateConflicts(s: State, j: Job) {
  validateWorkdayOverlaps(j);
  const slots = sessionsFor(j);
  for (const other of s.jobs)
    if (
      other.id !== j.id &&
      other.status !== "cancelled" &&
      other.status !== "completed" &&
      other.crew.some(
        (id) =>
          j.crew.includes(id) &&
          !s.assignments.some(
            (assignment) =>
              assignment.jobId === other.id &&
              assignment.memberId === id &&
              assignment.status === "declined",
          ),
      ) &&
      slots.some((a) => sessionsFor(other).some((b) => overlap(a, b)))
    )
      throw Error(`Crew scheduling conflict with ${other.title}.`);
}
/** The workspace contains only the current contractor's jobs and member IDs. */
function requireCrewScheduleConfirmation(
  state: State,
  jobId: string,
  crew: readonly string[],
  workdays: readonly Pick<JobSession, "date" | "startTime" | "endTime" | "status">[],
  approval?: string,
) {
  const activeDays = workdays.filter((day) => day.status !== "cancelled");
  const conflicts: CrewConflict[] = [];
  for (const job of state.jobs) {
    if (job.id === jobId || job.status === "cancelled" || job.status === "completed") continue;
    const members = state.team.filter(
      (member) =>
        member.active !== false &&
        crew.includes(member.id) &&
        job.crew.includes(member.id) &&
        !state.assignments.some(
          (assignment) =>
            assignment.jobId === job.id &&
            assignment.memberId === member.id &&
            assignment.status === "declined",
        ),
    );
    for (const { date, startTime, endTime, status } of sessionsFor(job)) {
      if (status === "cancelled") continue;
      const sameDay = activeDays.filter((candidate) => candidate.date === date);
      if (sameDay.length === 0) continue;
      const known = hasWorkdayHours(startTime, endTime);
      const overlaps =
        known &&
        sameDay.some(
          (day) =>
            hasWorkdayHours(day.startTime, day.endTime) &&
            startTime.slice(0, 5) < day.endTime.slice(0, 5) &&
            day.startTime.slice(0, 5) < endTime.slice(0, 5),
        );
      const hoursKnown =
        known && sameDay.every((day) => hasWorkdayHours(day.startTime, day.endTime));
      for (const member of members) {
        conflicts.push({
          memberId: member.id,
          name: member.name,
          jobId: job.id,
          job: job.title,
          date,
          startTime,
          endTime,
          overlaps,
          hoursKnown,
        });
      }
    }
  }
  if (!conflicts.length) return;
  const warning = new CrewScheduleConflict(
    conflicts.sort((a, b) =>
      (a.date + a.startTime + a.jobId + a.memberId).localeCompare(
        b.date + b.startTime + b.jobId + b.memberId,
      ),
    ),
  );
  if (approval !== warning.approval) throw warning;
}

function snapshotJobCompensation(job: Job, estimate: Estimate | undefined, memberId: string) {
  const line = estimate?.crew.find((item) => item.memberId === memberId);
  if (!line || job.compensation?.[memberId]?.length) return;
  (job.compensation ??= {})[memberId] = [
    {
      id: uid(),
      terms: compensationTerms(line),
      createdAt: new Date().toISOString(),
    },
  ];
}

export function scheduleEstimate(
  s: State,
  e: Estimate,
  slots: Omit<JobSession, "id">[],
  crew: string[],
  leader?: string,
  approval?: string,
  snapshotCompensation = true,
  serviceAddress?: Address,
  professionalLeader?: string,
): Job {
  validateEstimate(e);
  if (!slots.length) throw Error("Add at least one session.");
  slots.forEach(validateSlot);
  if (!s.clients.some((c) => c.id === e.clientId)) throw Error("Client not found.");
  const ids = [...new Set(crew)];
  if (ids.some((id) => !s.team.some((m) => m.id === id && m.active !== false)))
    throw Error("Choose active team members.");
  if (
    (leader && !ids.includes(leader)) ||
    (professionalLeader &&
      (leader || !e.professionalCrew?.some((entry) => entry.recipient === professionalLeader)))
  )
    throw Error("Crew leader must be in the selected crew.");
  const original = jobForEstimate(s, e.id);
  if (original?.status === "completed") throw Error("Completed jobs cannot be scheduled again.");
  const address = serviceAddress ?? e.serviceAddressParts;
  if ((!original || serviceAddress) && missingAddressFields(address).length)
    throw Error("Complete the required service address before scheduling.");
  const first = slots[0]!;
  const job: Job = original
    ? structuredClone(original)
    : {
        id: uid(),
        clientId: e.clientId,
        title: e.title,
        date: first.date,
        time: first.startTime,
        address: formatAddress(address!),
        addressParts: address,
        crew: ids,
        estimateId: e.id,
        totalDue: e.total,
        invoiceNumber: nextInvoiceNumber(s),
        invoiceTerms: newInvoiceTerms(s.business?.schedulingTimeZone),
        status: "scheduled",
        sessions: [],
        timeEntries: [],
        photos: [],
      };
  if (original && serviceAddress) {
    job.address = formatAddress(serviceAddress);
    job.addressParts = serviceAddress;
  }
  const existing = [...sessionsFor(job)];
  const addedWorkdays: ScheduleChange[] = [];
  for (const x of slots)
    if (
      !existing.some(
        (a) =>
          a.status !== "cancelled" &&
          a.date === x.date &&
          a.startTime === x.startTime &&
          a.endTime === x.endTime,
      )
    ) {
      existing.push({ ...x, id: uid(), status: "scheduled" });
      const { date, startTime, endTime } = x;
      addedWorkdays.push({ after: { date, startTime, endTime } });
    }
  job.sessions = existing;
  job.crew = ids;
  if (isDemoContractor(s.role)) {
    job.demoProfessionalCrew = structuredClone(e.professionalCrew ?? []);
    const own = demoSelfAssignment(e.professionalCrew);
    if (own) job.demoSelfAssignment = structuredClone(own);
    else delete job.demoSelfAssignment;
  }
  if (leader) job.crewLeaderId = leader;
  else delete job.crewLeaderId;
  if (professionalLeader) job.professionalCrewLeaderId = professionalLeader;
  else delete job.professionalCrewLeaderId;
  if ((job.timeEntries ?? []).some((t) => !t.checkedOutAt && !ids.includes(t.memberId)))
    throw Error("Check out a crew member before unassigning them.");
  const trial = { ...s, jobs: s.jobs.filter((j) => j.id !== job.id).concat(job) };
  syncEstimateToJob(trial, e);
  validateWorkdayOverlaps(job);
  const addedCrew = ids.filter(
    (id) =>
      !original?.crew.includes(id) ||
      s.assignments.some((a) => a.jobId === job.id && a.memberId === id && a.status === "declined"),
  );
  requireCrewScheduleConfirmation(
    s,
    job.id,
    ids,
    addedCrew.length
      ? job.sessions
      : addedWorkdays.flatMap((change) => (change.after ? [change.after] : [])),
    approval,
  );
  refreshSchedule(job);
  const index = s.jobs.findIndex((j) => j.id === job.id);
  if (index < 0) s.jobs.push(job);
  else s.jobs[index] = job;
  s.assignments = s.assignments.filter(
    (a) => a.jobId !== job.id || ids.includes(a.memberId) || a.status === "declined",
  );
  for (const memberId of ids) {
    const a = s.assignments.find((a) => a.jobId === job.id && a.memberId === memberId);
    if (a?.status === "declined") {
      reopenDeclinedAssignment(s, job, a);
    } else if (!a) s.assignments.push({ id: uid(), jobId: job.id, memberId, status: "new" });
  }
  if (snapshotCompensation) {
    for (const memberId of ids) snapshotJobCompensation(job, e, memberId);
  }
  e.scheduled = true;
  if (!original || addedWorkdays.length) {
    notify(
      s,
      job,
      `Schedule updated: ${job.title}`,
      ["contractor", ...ids],
      original ? addedWorkdays : undefined,
    );
  }
  if (original && job.address !== original.address)
    notify(s, job, `The job service address has changed. ${job.title}`, ["contractor", ...ids]);
  const removed = (original?.crew ?? []).filter(
    (id) =>
      !ids.includes(id) &&
      !s.assignments.some(
        (a) => a.jobId === job.id && a.memberId === id && a.status === "declined",
      ),
  );
  if (removed.length) notify(s, job, `Assignment cancelled: ${job.title}`, removed);
  return job;
}
function reopenDeclinedAssignment(s: State, job: Job, assignment: State["assignments"][number]) {
  assignment.declineHistory = [
    ...(assignment.declineHistory ?? []),
    assignment.declinedReason ?? "",
  ];
  assignment.status = "new";
  delete assignment.declinedReason;
  notify(s, job, `Reassignment: ${job.title}`, [assignment.memberId]);
}

/**
 * Owner-side crew changes for an existing job ticket.
 * Preserve accepted assignments for retained members; new and formerly
 * declined assignments become pending. Never unassign someone on the clock.
 */
export function reassignJobCrew(
  s: State,
  jobId: string,
  selected: string[],
  leader?: string,
  approval?: string,
  snapshotCompensation = true,
) {
  if (s.role !== "contractor") throw Error("Only the contractor can manage job crew.");
  const j = s.jobs.find((job) => job.id === jobId);
  if (!j || j.status === "completed" || j.status === "cancelled")
    throw Error("Closed jobs cannot have their crew reassigned.");
  const ids = [...new Set(selected)];
  if (ids.some((memberId) => !s.team.some((m) => m.id === memberId && m.active !== false)))
    throw Error("Choose only active team members.");
  const historical = s.assignments.filter(
    (a) => a.jobId === jobId && a.status === "declined" && !ids.includes(a.memberId),
  );
  const retained = [...new Set([...ids, ...historical.map((a) => a.memberId)])];
  if (leader && !ids.includes(leader) && !(leader === j.crewLeaderId && retained.includes(leader)))
    throw Error("Crew leader must be in the selected crew.");
  if (j.timeEntries?.some((entry) => !entry.checkedOutAt && !ids.includes(entry.memberId)))
    throw Error("A checked-in employee must check out before being removed.");
  const prior = [...j.crew];
  if (
    leader === j.crewLeaderId &&
    prior.length === retained.length &&
    prior.every((memberId) => retained.includes(memberId)) &&
    !s.assignments.some(
      (entry) =>
        entry.jobId === jobId && entry.status === "declined" && ids.includes(entry.memberId),
    )
  )
    return;
  const draft: Job = { ...j, crew: ids };
  if (leader) {
    draft.crewLeaderId = leader;
    delete draft.professionalCrewLeaderId;
  } else delete draft.crewLeaderId;
  validateWorkdayOverlaps(draft);
  requireCrewScheduleConfirmation(
    s,
    jobId,
    ids.filter(
      (id) =>
        !prior.includes(id) ||
        s.assignments.some(
          (entry) => entry.jobId === jobId && entry.memberId === id && entry.status === "declined",
        ),
    ),
    sessionsFor(j),
    approval,
  );
  j.crew = retained;
  if (leader) {
    j.crewLeaderId = leader;
    delete j.professionalCrewLeaderId;
  } else delete j.crewLeaderId;
  s.assignments = s.assignments.filter((a) => a.jobId !== jobId || retained.includes(a.memberId));
  const reissued: string[] = [];
  const estimate = s.estimates.find((entry) => entry.id === j.estimateId);
  for (const memberId of ids) {
    const current = s.assignments.find((a) => a.jobId === jobId && a.memberId === memberId);
    if (!current) s.assignments.push({ id: uid(), jobId, memberId, status: "new" });
    else if (current.status === "declined") {
      reopenDeclinedAssignment(s, j, current);
      reissued.push(memberId);
    }
    if (snapshotCompensation && (!current || reissued.includes(memberId)))
      snapshotJobCompensation(j, estimate, memberId);
  }
  const removed = prior.filter((id) => !retained.includes(id));
  if (removed.length) notify(s, j, `Assignment cancelled: ${j.title}`, removed);
  notify(s, j, `Crew assignment updated: ${j.title}`, [
    "contractor",
    ...ids.filter((id) => !reissued.includes(id) && !historical.some((a) => a.memberId === id)),
  ]);
  return j;
}
/** Append one person without reissuing any of the retained assignments. */
export function addJobCrewMember(s: State, jobId: string, member: Member) {
  if (s.role !== "contractor") throw Error("Only the contractor can manage job crew.");
  const job = editableJob(s, jobId);
  if (member.active === false) throw Error("Choose only active team members.");
  if (job.crew.includes(member.id)) return;
  validateConflicts(s, { ...job, crew: [member.id] });
  job.crew.push(member.id);
  if (!s.assignments.some((a) => a.jobId === jobId && a.memberId === member.id)) {
    s.assignments.push({ id: uid(), jobId, memberId: member.id, status: "new" });
  }
  notify(s, job, `Crew assignment updated: ${job.title}`, ["contractor", member.id]);
}

function editableJob(s: State, id: string) {
  const j = s.jobs.find((j) => j.id === id);
  if (!j) throw Error("Job not found.");
  if (j.status === "completed" || j.status === "cancelled")
    throw Error("Closed jobs cannot be changed.");
  return j;
}
export function editSession(
  s: State,
  id: string,
  sessionId: string,
  change: Partial<JobSession>,
  approval?: string,
) {
  if (s.role !== "contractor") throw Error("Only the contractor can change job dates.");
  const j = editableJob(s, id);
  const copy = structuredClone(j);
  copy.sessions = sessionsFor(copy);
  const x = copy.sessions.find((x) => x.id === sessionId);
  if (!x) throw Error("Session not found.");
  if (x.status === "cancelled") throw Error("That workday is already cancelled.");
  const cancelling = change.status === "cancelled";
  if (
    cancelling &&
    j.timeEntries?.some(
      (entry) => !entry.checkedOutAt && (!entry.sessionId || entry.sessionId === x.id),
    )
  )
    throw Error("Crew must check out before cancelling this workday.");
  const before = { date: x.date, startTime: x.startTime, endTime: x.endTime };
  Object.assign(x, change, { id: sessionId });
  if (
    !cancelling &&
    x.date === before.date &&
    x.startTime === before.startTime &&
    x.endTime === before.endTime
  )
    return;
  if (!cancelling) {
    validateSlot(x);
    const crew = j.crew.filter(
      (memberId) =>
        !s.assignments.some(
          (entry) =>
            entry.jobId === id && entry.memberId === memberId && entry.status === "declined",
        ),
    );
    requireCrewScheduleConfirmation(s, id, crew, [x], approval);
  }
  validateWorkdayOverlaps(copy);
  if (!copy.sessions.some((x) => x.status !== "cancelled"))
    throw Error("Use Cancel Entire Job to cancel the last workday.");
  if (!j.sessions && !j.timeEntries?.some((entry) => entry.sessionId === x.id)) x.id = uid();
  refreshSchedule(copy);
  Object.assign(j, copy);
  const { date, startTime, endTime } = x;
  const recipients = s.assignments
    .filter(
      (entry) =>
        entry.jobId === j.id &&
        entry.status !== "declined" &&
        j.crew.includes(entry.memberId) &&
        s.team.some((member) => member.id === entry.memberId && member.active !== false),
    )
    .map((entry) => entry.memberId);
  notify(
    s,
    j,
    `Schedule updated: ${j.title}`,
    ["contractor", ...recipients],
    [
      {
        before,
        ...(!cancelling ? { after: { date, startTime, endTime } } : {}),
      },
    ],
  );
}
export function proposeJobCompensation(
  s: State,
  jobId: string,
  memberId: string,
  terms: CompensationTerms,
) {
  if (s.role !== "contractor") throw Error("Only the contractor can manage job compensation.");
  const job = editableJob(s, jobId);
  const assignment = s.assignments.find(
    (a) => a.jobId === jobId && a.memberId === memberId && a.status !== "declined",
  );
  if (!assignment) throw Error("Choose an assigned employee.");
  validateCompensation(terms);
  const revisions = ((job.compensation ??= {})[memberId] ??= []);
  if (JSON.stringify(revisions.at(-1)?.terms) === JSON.stringify(terms)) return;
  revisions.push({ id: uid(), terms, createdAt: new Date().toISOString() });
  if (assignment.status === "accepted")
    notify(s, job, `Compensation terms changed: ${job.title}`, [memberId]);
}

export function confirmJobCompensation(s: State, jobId: string, revisionId: string) {
  const job = editableJob(s, jobId);
  if (s.role !== "employee" || !isVisibleToEmployee(s, job, s.employeeId))
    throw Error("Only the assigned employee can confirm compensation.");
  const revision = job.compensation?.[s.employeeId]?.at(-1);
  if (!revision || revision.id !== revisionId)
    throw Error("Compensation changed. Review the latest terms.");
  revision.confirmedAt ??= new Date().toISOString();
}

export function editJobNotes(s: State, id: string, edit: (job: Job) => void) {
  const job = s.jobs.find((entry) => entry.id === id);
  if (!job) throw Error("Job not found.");
  if (
    s.role !== "contractor" &&
    !(s.role === "employee" && isVisibleToEmployee(s, job, s.employeeId))
  )
    throw Error("An active accepted assignment is required.");
  requireJobPosting(s, job);
  edit(job);
}
export function closeJob(s: State, id: string, status: "completed" | "cancelled") {
  if (s.role !== "contractor") throw Error("Only the contractor can close a job.");
  const j = editableJob(s, id);
  if (j.timeEntries?.some((t) => !t.checkedOutAt))
    throw Error("All crew members must check out before closing this job.");
  j.status = status;
  if (status === "cancelled") {
    const sessions = sessionsFor(j);
    j.cancelledWorkdayIds = sessions
      .filter((slot) => slot.status !== "cancelled")
      .map((slot) => slot.id);
    j.sessions = sessions.map((x) => ({ ...x, status: "cancelled" }));
    const e = s.estimates.find((e) => e.id === j.estimateId);
    if (e) e.scheduled = false;
  }
  if (status === "completed") {
    notify(s, j, `Completed: ${j.title}`);
  } else {
    notify(s, j, `Cancelled: ${j.title}`, ["contractor"]);
    const affected = s.assignments
      .filter(
        (entry) =>
          entry.jobId === id && entry.status !== "declined" && j.crew.includes(entry.memberId),
      )
      .map((entry) => entry.memberId);
    notify(s, j, `Assignment cancelled: ${j.title}`, affected);
  }
}
export function jobScheduleVersion(job: Job) {
  return JSON.stringify([
    job.status ?? "scheduled",
    sessionsFor(job).map(({ id, date, startTime, endTime, status }) => [
      id,
      date,
      startTime,
      endTime,
      status ?? "scheduled",
    ]),
    job.cancelledWorkdayIds,
  ]);
}

export function reopenJob(
  s: State,
  id: string,
  workdays: JobSession[],
  today = isoDate(new Date()),
) {
  if (s.role !== "contractor") throw Error("Only the contractor can reopen a job.");
  const job = s.jobs.find((record) => record.id === id);
  if (job?.status !== "cancelled") throw Error("Only cancelled jobs can be reopened.");
  if (job.timeEntries?.some((entry) => !entry.checkedOutAt))
    throw Error("All crew members must check out before reopening this job.");
  if (
    job.estimateId &&
    s.jobs.some(
      (other) =>
        other.id !== id && other.estimateId === job.estimateId && other.status !== "cancelled",
    )
  )
    throw Error("Another job already uses this estimate.");
  if (!workdays.length) throw Error("Choose at least one workday before reopening.");
  const chosen = new Map(workdays.map((entry) => [entry.id, entry]));
  if (chosen.size !== workdays.length) throw Error("Each workday must have a unique identifier.");
  const archived = job.sessions ?? [];
  const replacement = new Map<string, JobSession>();
  for (const entry of workdays) {
    validateSlot(entry);
    if (entry.date < today) throw Error("Choose today's date or a future date to reopen.");
    const old = archived.find((slot) => slot.id === entry.id);
    if (old && job.cancelledWorkdayIds && !job.cancelledWorkdayIds.includes(old.id))
      throw Error("A previously cancelled workday cannot be restored.");
    if (
      old &&
      job.timeEntries?.some((time) => time.sessionId === old.id) &&
      (old.date !== entry.date ||
        old.startTime !== entry.startTime ||
        old.endTime !== entry.endTime)
    )
      throw Error("Workdays with recorded hours must keep their original dates and times.");
    replacement.set(entry.id, {
      id: entry.id,
      date: entry.date,
      startTime: entry.startTime,
      endTime: entry.endTime,
      status: "scheduled",
    });
  }
  const sessions = [
    ...archived.map(
      (slot) => replacement.get(slot.id) ?? { ...slot, status: "cancelled" as const },
    ),
    ...[...replacement.values()].filter((slot) => !archived.some((old) => old.id === slot.id)),
  ];
  const recipients = s.assignments
    .filter(
      (a) =>
        a.jobId === id &&
        a.status !== "declined" &&
        job.crew.includes(a.memberId) &&
        s.team.some((member) => member.id === a.memberId && member.active !== false),
    )
    .map((a) => a.memberId);
  const reopened: Job = { ...job, sessions, status: "scheduled" };
  validateConflicts(s, { ...reopened, crew: recipients });
  refreshSchedule(reopened);
  Object.assign(job, reopened);
  delete job.cancelledWorkdayIds;
  const estimate = s.estimates.find((record) => record.id === job.estimateId);
  if (estimate) estimate.scheduled = true;
  notify(s, job, `Job reopened: ${job.title}`, ["contractor", ...recipients]);
}

export function clockJob(s: State, id: string, memberId: string, now = new Date()) {
  const j = s.jobs.find((j) => j.id === id);
  if (!j || !isVisibleToEmployee(s, j, memberId))
    throw Error("An active accepted assignment is required.");
  if (s.role !== "employee" || s.employeeId !== memberId)
    throw Error("Only the assigned employee can record their time.");
  const employee = s.team.find((member) => member.id === memberId)?.name;
  const event = (kind: "clock_in" | "clock_out") => {
    const label = kind === "clock_in" ? "Clocked In" : "Clocked Out";
    notify(
      s,
      j,
      employee ? `${label}: ${j.title}: ${employee}` : `${label}: ${j.title}`,
      ["contractor"],
      undefined,
      employee ? { kind, employee, title: j.title } : undefined,
      now.toISOString(),
    );
  };
  const open = j.timeEntries?.find((t) => t.memberId === memberId && !t.checkedOutAt);
  if (open) {
    open.checkedOutAt = now.toISOString();
    event("clock_out");
    return;
  }
  editableJob(s, id);
  if (s.jobs.some((j) => j.timeEntries?.some((t) => t.memberId === memberId && !t.checkedOutAt)))
    throw Error("Check out of the current job first.");
  const session = sessionsFor(j).find((x) => x.status !== "cancelled" && x.date === isoDate(now));
  if (!session) throw Error("Check-in is available on a scheduled work date.");
  j.timeEntries ??= [];
  j.timeEntries.push({
    id: uid(),
    memberId,
    sessionId: session.id,
    checkedInAt: now.toISOString(),
  });
  j.status = "in_progress";
  event("clock_in");
}
export function respondAssignment(
  s: State,
  id: string,
  status: "accepted" | "declined",
  reason = "",
  revisionId?: string,
) {
  const a = s.assignments.find((a) => a.id === id && a.memberId === s.employeeId);
  if (!a || a.status !== "new") throw Error("Assignment is no longer pending.");
  const j = editableJob(s, a.jobId);
  const member = s.team.find((m) => m.id === s.employeeId && m.active !== false);
  if (!member) throw Error("Inactive team members cannot accept assignments.");
  const revision = j.compensation?.[a.memberId]?.at(-1);
  if (status === "accepted" && revision?.id !== revisionId)
    throw Error("Compensation changed. Review the latest terms.");
  a.status = status;
  if (status === "accepted" && revision) revision.confirmedAt ??= new Date().toISOString();
  if (status === "declined") a.declinedReason = reason.trim();
  notify(
    s,
    j,
    status === "declined"
      ? `${member.name} declined assignment: ${j.title}`
      : `Assignment accepted: ${j.title}`,
    ["contractor"],
    undefined,
    {
      kind: status === "declined" ? "assignment_declined" : "assignment_accepted",
      employee: member.name,
      title: j.title,
      ...(status === "declined" ? { reason: reason.trim() } : {}),
    },
  );
}
