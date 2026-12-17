import { z } from "zod";
export const professionalCrew = z
  .array(
    z.object({
      recipient: z.uuid(),
      name: z.string().max(200).optional(),
      trades: z.array(z.string().trim().min(1).max(60)).max(30),
      work: z.string().max(2000),
      terms: z.discriminatedUnion("type", [
        z.object({ type: z.literal("job"), amount: z.number().nonnegative() }),
        z.object({
          type: z.literal("hour"),
          rate: z.number().nonnegative(),
          hours: z.number().nonnegative(),
        }),
      ]),
    }),
  )
  .max(30);
export type ProfessionalCrew = z.infer<typeof professionalCrew>;
export const professionalSchedule = z.object({
  nonce: z.uuid(),
  uncovered: z.array(z.string()),
});
export type ProfessionalSchedule = z.infer<typeof professionalSchedule>;
const person = z.object({
  id: z.uuid(),
  name: z.string(),
  contractor: z.boolean(),
  self: z.boolean(),
  rating: z.number().nullish(),
  trades: z.array(z.string()),
});
export type AssignmentPerson = z.infer<typeof person>;
