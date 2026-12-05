import type { Accent } from "../iso/accent";
import type { Facade } from "../iso/facade";
import { v3, type Vec2 } from "../iso/geometry";
import type { Bounds, Plate, Solid } from "../iso/solids";
import type { AccentColor, Material } from "../map/palette-iso";
import { fairAt } from "./sprawl-grid";

/** Pure helpers shared by the fair builders (solids, accents, footprint tests). */
export const FAIR_MATS: readonly Material[] = ["shallow", "deck", "whitewash", "rust", "steel", "copper", "stone", "concrete", "plaza", "paving", "sand", "rail", "glass", "hull", "leaf", "leafDark", "signal", "livery", "safety", "awning"];
export const WATER_Z = -1;
/** East-shore ground in front of the wheel (on screen): no plank stretch, booth, umbrella or boat goes there (#513). */
export const WHEEL_FRONT = { x0: 246, y0: -108, x1: 280, y1: -64 } as const;
export const inFront = (x0: number, y0: number, x1: number, y1: number): boolean => x0 < WHEEL_FRONT.x1 && WHEEL_FRONT.x0 < x1 && y0 < WHEEL_FRONT.y1 && WHEEL_FRONT.y0 < y1;

export const prism = (x: number, y: number, z: number, w: number, d: number, h: number, mat: Material, extra: { roof?: "gable"; facade?: Facade; plates?: Plate[] } = {}): Solid => ({ kind: "prism", at: v3(x, y, z), w, d, h, mat, ...extra });
export const cyl = (x: number, y: number, z: number, r: number, h: number, mat: Material, sides = 8): Solid => ({ kind: "cylinder", at: v3(x, y, z), r, h, mat, sides });
export const cone = (x: number, y: number, z: number, r: number, h: number, mat: Material, sides = 8): Solid => ({ kind: "cone", at: v3(x, y, z), r, h, mat, sides });
export const dot = (x: number, y: number, z: number, r: number, color: AccentColor): Accent => ({ kind: "dot", at: v3(x, y, z), r, color });
/** Sign: light poly on a vertical plane parallel to the x axis (south face), from `x0..x1` and `z0..z1`. */
export const sign = (x0: number, x1: number, y: number, z0: number, z1: number, color: AccentColor): Accent => ({ kind: "poly", pts: [v3(x0, y, z0), v3(x1, y, z0), v3(x1, y, z1), v3(x0, y, z1)], color });
/** Box rotated by `heading` centered at (cx, cy): for tracks, beams and train cars. */
export const rotBox = (cx: number, cy: number, len: number, wid: number, heading: number, z: number, h: number, mat: Material): Solid => {
  const c = Math.cos(heading), s = Math.sin(heading), hl = len / 2, hw = wid / 2;
  const p = (dx: number, dy: number): Vec2 => ({ x: cx + dx * c - dy * s, y: cy + dx * s + dy * c });
  return { kind: "poly", footprint: [p(-hl, -hw), p(hl, -hw), p(hl, hw), p(-hl, hw)], z, h, mat };
};
export const onFair = (x: number, y: number, w: number, d: number): boolean => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].every(([px, py]) => fairAt(px!, py!));

/** Footprints (boxes in x and y) that overlap with a non-empty interior. */
export const touch = (a: Bounds, b: Bounds): boolean => a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y;
/** Whole box on the fair's sand: its east and west edges, every 0.5 u in y. `fairAt` already excludes the bay, and the shore is not monotonic (at y −276..−268 it drops to 211 and rises again), so the corners are not enough. */
export const onSand = (b: Bounds): boolean => {
  for (let y = b.min.y; ; y = Math.min(y + 0.5, b.max.y)) { if (!fairAt(b.min.x, y) || !fairAt(b.max.x, y)) return false; if (y === b.max.y) return true; }
};
