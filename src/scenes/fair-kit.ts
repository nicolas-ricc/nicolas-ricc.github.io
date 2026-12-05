/** Pure helpers shared by the fair builders (solids, accents, footprint tests). */
import type { Accent } from "../iso/accent";
import type { Facade } from "../iso/facade";
import { v3, type Vec2 } from "../iso/geometry";
import { isBehind, overlaps, screenBounds } from "../iso/depth";
import { bounds, isFlat, type Bounds, type Plate, type Solid } from "../iso/solids";
import type { AccentColor, Material } from "../map/palette-iso";
import { fairAt, fairShoreX } from "./sprawl-grid";

export const FAIR_MATS: readonly Material[] = ["shallow", "deck", "whitewash", "rust", "steel", "copper", "stone", "concrete", "plaza", "paving", "sand", "rail", "glass", "hull", "leaf", "leafDark", "signal", "livery", "safety", "awning", "navy"];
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
/** Whole box on the fair's sand: its east and west edges, every 0.5 u in y. `fairAt` already excludes the bay, and the shore is not monotonic (it bends in and out along the bay), so the corners are not enough. */
export const onSand = (b: Bounds): boolean => {
  for (let y = b.min.y; ; y = Math.min(y + 0.5, b.max.y)) { if (!fairAt(b.min.x, y) || !fairAt(b.max.x, y)) return false; if (y === b.max.y) return true; }
};

/** On the southeast beach, between the carousel and the boardwalk: 20 u radius so it reads from the cover. Position chosen so nothing static ends up in front of it on screen (the test's rule). */
export const WHEEL = { x: 232, y: -78, r: 20, hub: 23, sides: 20 } as const;
export function wheelSolid(angle: number): Solid {
  return { kind: "wheel", at: v3(WHEEL.x, WHEEL.y, WHEEL.hub), r: WHEEL.r, width: 1.2, mat: "steel", sides: WHEEL.sides, angle, gondolas: { mat: "rust", w: 1.6, d: 1.2, h: 1.4 } };
}

const wheelBox = bounds(wheelSolid(0)), wheelScreen = screenBounds(wheelBox);
/** True when a raised solid draws in front of the wheel on screen (the rule of fair-moves.test.ts, #513). */
export const standsInFront = (s: Solid): boolean => {
  if (isFlat(s)) return false;
  const sb = bounds(s);
  return overlaps(wheelScreen, screenBounds(sb)) && isBehind(wheelBox, sb);
};

export type LotName = "coaster" | "wheel" | "carousel" | "drop" | "bumper" | "arcade" | "ghost" | "mirrors" | "slide" | "flume" | "food" | "booths" | "boardwalk" | "pier" | "plaza";
export interface Lot { name: LotName; x0: number; y0: number; x1: number; y1: number }
const lot = (name: LotName, x0: number, y0: number, x1: number, y1: number): Lot => ({ name, x0, y0, x1, y1 });
/** Shore bands as 2 u slices in y: x spans `fairShoreX(y) − a` (west) to `fairShoreX(y) − b` (east) over the slice, sampled every 0.5 u. */
const shoreSlices = (name: LotName, y0: number, y1: number, a: number, b: number): Lot[] => {
  const out: Lot[] = [];
  for (let y = y0; y < y1; y += 2) {
    let x0 = Infinity, x1 = -Infinity;
    for (let t = y; t <= y + 2; t += 0.5) { x0 = Math.min(x0, fairShoreX(t) - a); x1 = Math.max(x1, fairShoreX(t) - b); }
    out.push(lot(name, x0, y, x1, y + 2));
  }
  return out;
};
/** Footprint boxes of the fair's attractions and shore bands (#514); the plaza is listed but is not a lot for the "nothing inside" rules. */
export const LOTS: readonly Lot[] = [
  lot("coaster", 110, -118, 172, -70), lot("wheel", 217, -93, 247, -63), lot("carousel", 186, -94, 202, -78), lot("drop", 160, -144, 172, -132),
  lot("bumper", 143, -70, 163, -54), lot("arcade", 111, -67, 137, -52), lot("ghost", 112, -134, 136, -116), lot("mirrors", 138, -134, 158, -118),
  lot("slide", 127, -173, 141, -159), lot("flume", 174, -174, 262, -164), lot("food", 115, -51, 177, -43), lot("pier", 247, -120, 293, -110),
  ...shoreSlices("booths", -168, -84, 22, 18), ...shoreSlices("boardwalk", -186, -84, 16, 8),
  lot("plaza", 104, -42, 198, -18), lot("plaza", 160, -18, 198, -2),
];
/** True when `b` strictly overlaps a lot other than the plaza. */
export const inLot = (b: Bounds): boolean => LOTS.some((l) => l.name !== "plaza" && b.min.x < l.x1 && l.x0 < b.max.x && b.min.y < l.y1 && l.y0 < b.max.y);
