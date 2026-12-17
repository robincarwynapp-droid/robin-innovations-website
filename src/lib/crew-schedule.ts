import { z } from "zod";

const crewConflict = z.object({
  memberId: z.string(),
  name: z.string(),
  jobId: z.string(),
  job: z.string(),
  date: z.iso.date(),
  startTime: z.string().regex(/^\d{2}:\d{2}(?::\d{2})?$/),
  endTime: z.string().regex(/^\d{2}:\d{2}(?::\d{2})?$/),
  overlaps: z.boolean(),
  hoursKnown: z.boolean().optional(),
});
const reviewedWarning = z.object({
  conflicts: z.array(crewConflict).min(1),
  approval: z.string().regex(/^[0-9a-f]{64}$/),
});
export type CrewConflict = z.infer<typeof crewConflict>;

export function parseCrewScheduleWarning(detail: string) {
  try {
    const parsed = reviewedWarning.safeParse(JSON.parse(detail));
    if (parsed.success) {
      return new CrewScheduleConflict(parsed.data.conflicts, parsed.data.approval);
    }
  } catch {
    // An older backend may send plain text in this field.
  }
  return undefined;
}
export class CrewScheduleConflict extends Error {
  readonly approval: string;
  constructor(
    readonly conflicts: CrewConflict[],
    approval?: string,
  ) {
    super("Crew scheduling conflict.");
    this.approval = approval ?? JSON.stringify(conflicts);
  }
}
