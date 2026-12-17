import { z } from "zod";
import type { Estimate } from "./store";

const point = z.object({ x: z.number().finite(), y: z.number().finite() });
const measure = z.number().finite().min(0).max(100000);
const supplies = z
  .array(
    z.object({
      id: z.string(),
      name: z.string().max(200),
      qty: measure,
      cost: measure,
    }),
  )
  .max(100);
const floor = z.object({
  id: z.string(),
  name: z.string().max(100),
  height: measure,
  supplies,
  walls: z
    .array(
      z.object({
        id: z.string(),
        a: point,
        b: point,
        length: measure,
        height: measure,
        supplies,
      }),
    )
    .max(500),
  rooms: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().max(100),
        position: point.nullable(),
        roomName: z.boolean().optional(),
        length: measure,
        width: measure,
        height: measure,
        supplies,
      }),
    )
    .max(100),
  notes: z
    .array(
      z.object({
        id: z.string(),
        position: point,
        name: z.string().max(100),
        roomName: z.boolean().optional(),
      }),
    )
    .max(100),
  verified: z.string().optional(),
});
export const floorPlanSchema = z.object({
  mode: z.enum(["draw", "manual"]),
  active: z.number().int().min(0),
  floors: z.array(floor).min(1).max(20),
});
export type FloorPlan = z.infer<typeof floorPlanSchema>;
export type Floor = z.infer<typeof floor>;
export type Point = z.infer<typeof point>;
export type Wall = Floor["walls"][number];

export const newFloor = (id: string, name = ""): Floor => ({
  id,
  name,
  height: 8,
  walls: [],
  rooms: [],
  notes: [],
  supplies: [],
});

export function planAnnotationPosition(
  position: Point,
  origin: Point,
  pointer: Point,
  camera: Point & { zoom: number },
): Point {
  const x = camera.x + position.x * camera.zoom + pointer.x - origin.x;
  const y = camera.y + position.y * camera.zoom + pointer.y - origin.y;
  return {
    x: (Math.min(318, Math.max(2, x)) - camera.x) / camera.zoom,
    y: (Math.min(357, Math.max(14, y)) - camera.y) / camera.zoom,
  };
}

export function snapToPlan(walls: Wall[], point: Point): Point {
  const corners = walls.flatMap(({ a, b }) => [a, b]);
  const nearest = corners.reduce<{ point?: Point; distance: number }>(
    (best, corner) => {
      const distance = Math.hypot(corner.x - point.x, corner.y - point.y);
      return distance < best.distance ? { point: corner, distance } : best;
    },
    { distance: 12 },
  );
  return nearest.point ?? { x: Math.round(point.x / 16) * 16, y: Math.round(point.y / 16) * 16 };
}

export function nearestPlanWall(walls: Wall[], point: Point, scale: number) {
  return walls.reduce<{ wall?: Wall; distance: number }>(
    (best, wall) => {
      const dx = wall.b.x - wall.a.x,
        dy = wall.b.y - wall.a.y;
      const lengthSquared = dx * dx + dy * dy;
      if (!lengthSquared) return best;
      const fraction = Math.max(
        0,
        Math.min(1, ((point.x - wall.a.x) * dx + (point.y - wall.a.y) * dy) / lengthSquared),
      );
      const distance = Math.hypot(
        point.x - wall.a.x - fraction * dx,
        point.y - wall.a.y - fraction * dy,
      );
      return distance < best.distance ? { wall, distance } : best;
    },
    { distance: 17 / scale },
  ).wall;
}

const bounds = (w: Wall) => ({
  left: Math.min(w.a.x, w.b.x),
  right: Math.max(w.a.x, w.b.x),
  top: Math.min(w.a.y, w.b.y),
  bottom: Math.max(w.a.y, w.b.y),
});

export function measureFloor(floor: Floor) {
  const horizontal = floor.walls.filter((w) => w.a.y === w.b.y).map((w) => ({ w, ...bounds(w) }));
  const vertical = floor.walls.filter((w) => w.a.x === w.b.x).map((w) => ({ w, ...bounds(w) }));
  const near = (a: number, b: number) => Math.abs(a - b) <= 12;
  const measurements: { length: number; width: number; estimated: boolean }[] = [];
  let mismatch = false;
  let incomplete = false;
  const covered = new Set<string>();
  const measuredWalls = floor.walls.filter((w) => w.length > 0);
  const signature = JSON.stringify([
    floor.height,
    floor.walls.map(({ a, b, length, height }) => [a, b, length, height]),
    floor.rooms.map((room) => [room.id, room.length, room.width]),
  ]);
  for (const top of horizontal)
    for (const bottom of horizontal) {
      if (
        bottom.top - top.top < 16 ||
        !near(top.left, bottom.left) ||
        !near(top.right, bottom.right)
      )
        continue;
      const findSide = (x: number) =>
        vertical.find(
          (wall) => near(wall.left, x) && near(wall.top, top.top) && near(wall.bottom, bottom.top),
        );
      const left = findSide(top.left),
        right = findSide(top.right);
      if (!left || !right || left === right) continue;
      const split =
        vertical.some(
          (side) =>
            side.left > left.left + 12 &&
            side.left < right.left - 12 &&
            side.top <= top.top + 12 &&
            side.bottom >= bottom.top - 12,
        ) ||
        horizontal.some(
          (side) =>
            side.top > top.top + 12 &&
            side.top < bottom.top - 12 &&
            side.left <= left.left + 12 &&
            side.right >= right.left - 12,
        );
      if (split) continue;
      const walls = [top.w, bottom.w, left.w, right.w];
      walls.forEach((wall) => covered.add(wall.id));
      if (walls.some((wall) => !wall.length)) {
        incomplete = true;
        continue;
      }
      const x = Math.abs(top.w.length - bottom.w.length),
        y = Math.abs(left.w.length - right.w.length);
      if (x > 0.5 || y > 0.5) mismatch = true;
      const estimated =
        x > 0.001 ||
        y > 0.001 ||
        top.left !== left.left ||
        top.right !== right.left ||
        bottom.left !== left.left ||
        bottom.right !== right.left ||
        left.top !== top.top ||
        right.top !== top.top ||
        left.bottom !== bottom.top ||
        right.bottom !== bottom.top;
      if (!estimated || floor.verified === signature)
        measurements.push({
          length: (top.w.length + bottom.w.length) / 2,
          width: (left.w.length + right.w.length) / 2,
          estimated,
        });
      else incomplete = true;
    }
  const manual = floor.rooms
    .filter((room) => room.position === null && room.length > 0 && room.width > 0)
    .map((room) => ({ length: room.length, width: room.width, estimated: false }));
  const all = [...measurements, ...manual];
  return {
    signature,
    mismatch,
    incomplete: incomplete || floor.walls.some((wall) => !covered.has(wall.id)),
    missing: measuredWalls.length !== floor.walls.length,
    linear: measuredWalls.reduce((sum, wall) => sum + wall.length, 0),
    wallArea: measuredWalls.reduce(
      (sum, wall) => sum + wall.length * (wall.height || floor.height),
      0,
    ),
    area: all.length ? all.reduce((sum, item) => sum + item.length * item.width, 0) : undefined,
    estimated: measurements.some((item) => item.estimated),
    measurements: all,
  };
}

export function confirmPlanMeasurements(plan: FloorPlan | undefined) {
  if (!plan) return;
  const next = structuredClone(plan);
  let needsConfirmation = false;
  for (const floor of next.floors) {
    const result = measureFloor(floor);
    const missingRoom = floor.rooms.some(
      (room) => !room.position && (room.length <= 0 || room.width <= 0),
    );
    const { signature } = result;
    if (
      (result.incomplete || result.missing || result.mismatch || missingRoom) &&
      floor.verified !== signature
    ) {
      needsConfirmation = true;
      floor.verified = signature;
    }
  }
  return needsConfirmation ? next : undefined;
}

export const isFloorPlanLocation = (id: string) => id.startsWith("robin-plan:");
export function planLocations(plan?: FloorPlan): NonNullable<Estimate["locations"]> {
  return (
    plan?.floors.flatMap((floor) => {
      const { incomplete, measurements } = measureFloor(floor);
      const supplies = [
        ...floor.supplies,
        ...floor.rooms.flatMap((room) => room.supplies),
        ...floor.walls.flatMap((wall) => wall.supplies),
      ];
      if (!supplies.length && (!measurements.length || incomplete)) return [];
      const id = "robin-plan:" + floor.id;
      return [
        {
          id,
          name: floor.name,
          services: [],
          supplies,
          measurements: incomplete
            ? []
            : measurements.map((entry, position) => ({
                ...entry,
                id: id + ":" + position,
                label: floor.name,
              })),
        },
      ];
    }) ?? []
  );
}
