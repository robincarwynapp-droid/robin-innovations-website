import { z } from "zod";

export const dashboardLayoutSchema = z
  .array(
    z.object({
      id: z
        .string()
        .regex(/^[a-z][a-z-]*$/)
        .max(40),
      span: z.union([z.literal(2), z.literal(4), z.literal(6)]),
    }),
  )
  .max(28)
  .refine((entries) => new Set(entries.map(({ id }) => id)).size === entries.length);

export type DashboardLayout = z.infer<typeof dashboardLayoutSchema>;
export type WidgetSpan = DashboardLayout[number]["span"];

export function arrangeWidgets<T extends { id: string; defaultSpan: number }>(
  widgets: readonly T[],
  layout: DashboardLayout | null | undefined,
) {
  const indexed = new Map(widgets.map((widget) => [widget.id, widget]));
  const ordered = (layout ?? []).flatMap(({ id, span }) => {
    const widget = indexed.get(id);
    if (!widget) return [];
    indexed.delete(id);
    return [{ widget, span }];
  });
  return [
    ...ordered,
    ...[...indexed.values()].map((widget) => ({
      widget,
      span: layout && widget.defaultSpan === 3 ? 4 : widget.defaultSpan,
    })),
  ];
}

export function moveWidget(layout: DashboardLayout, source: string, target: string) {
  if (source === target) return layout;
  const from = layout.findIndex(({ id }) => id === source);
  const to = layout.findIndex(({ id }) => id === target);
  if (from < 0 || to < 0) return layout;
  const next = [...layout];
  const [entry] = next.splice(from, 1);
  next.splice(to, 0, entry!);
  return next;
}
