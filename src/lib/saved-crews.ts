import { z } from "zod";

export const savedCrews = z
  .array(
    z.object({
      id: z.uuid(),
      name: z.string().trim().min(1).max(80),
      members: z
        .array(z.string().min(1).max(200))
        .min(1)
        .max(100)
        .refine((ids) => new Set(ids).size === ids.length),
    }),
  )
  .max(100);

export type SavedCrew = z.infer<typeof savedCrews>[number];
