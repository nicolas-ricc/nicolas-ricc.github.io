import type { Vec2 } from "../iso/geometry";
import { PLAZA_MAYOR } from "../scenes/city-plan";

/** Distance from a point to the Plaza Mayor rectangle (0 inside or on its edge). */
export function plazaDistance(c: Vec2): number {
  const { x, y, w, d } = PLAZA_MAYOR;
  return Math.hypot(Math.max(x - c.x, 0, c.x - (x + w)), Math.max(y - c.y, 0, c.y - (y + d)));
}

export type RingKind = "moderno" | "transicion" | "clasico" | "bajo";
/** Kinds in draw order. */
export const RING_KINDS: readonly RingKind[] = ["moderno", "transicion", "clasico", "bajo"];
/** Rings by outer distance `to` from the plaza, with the weight of each kind. */
export const RINGS: readonly { to: number; w: Record<RingKind, number> }[] = [
  { to: 80, w: { moderno: 0, transicion: 20, clasico: 80, bajo: 0 } },
  { to: 200, w: { moderno: 70, transicion: 25, clasico: 5, bajo: 0 } },
  { to: 300, w: { moderno: 5, transicion: 50, clasico: 45, bajo: 0 } },
  { to: 350, w: { moderno: 0, transicion: 0, clasico: 20, bajo: 80 } },
  { to: Infinity, w: { moderno: 0, transicion: 0, clasico: 15, bajo: 85 } },
];
/** Half-width in u of the blend across each border. */
export const RING_BLEND = 18;
/** Salt of the per-parcel kind draw. */
export const RING_SALT = 8;

/** Index of the ring holding distance `e`; a border belongs to the outer ring. */
export function ringIndex(e: number): number {
  const i = RINGS.findIndex((r) => e < r.to);
  return i < 0 ? RINGS.length - 1 : i;
}

/** Kind weights at distance `e`, blended with the nearer neighbour ring within RING_BLEND of a border. */
export function ringWeights(e: number): Record<RingKind, number> {
  const i = ringIndex(e);
  const own = RINGS[i]!.w;
  const lower = i > 0 ? e - RINGS[i - 1]!.to : Infinity;
  const upper = i < RINGS.length - 1 ? RINGS[i]!.to - e : Infinity;
  const down = lower < upper;
  const dist = down ? lower : upper;
  if (!(dist < RING_BLEND)) return { ...own };
  const t = 0.5 * (1 - dist / RING_BLEND);
  const other = RINGS[down ? i - 1 : i + 1]!.w;
  const w = { ...own };
  for (const k of RING_KINDS) w[k] = (1 - t) * own[k] + t * other[k];
  return w;
}

/** Kind drawn with `u` in [0, 1) from the weights at distance `e`. */
export function ringKind(e: number, u: number): RingKind {
  const w = ringWeights(e);
  let t = u * RING_KINDS.reduce((s, k) => s + w[k], 0);
  for (const k of RING_KINDS) {
    t -= w[k];
    if (t < 0) return k;
  }
  return RING_KINDS[RING_KINDS.length - 1]!;
}
