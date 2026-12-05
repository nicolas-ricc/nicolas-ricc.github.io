/** Ground furniture of the fair (#514): waterfront wall, railing and lamps. Deterministic, no rng; `fair()` calls it first so the beach sees its pieces. */
import type { Accent } from "../iso/accent";
import { polyline, v3 } from "../iso/geometry";
import { bounds, type Solid } from "../iso/solids";
import { FAIR_FILL } from "../map/geo";
import { lamp } from "../kit/props";
import { WHEEL_FRONT, inLot, prism, rotBox, standsInFront, touch } from "./fair-kit";

export interface Walk { name: "main" | "carousel" | "wheel" | "pier" | "booths"; x0: number; y0: number; x1: number; y1: number }
/** Walk rectangles (A1, A2): main 4 wide, branches 3 wide, all clear of the lots. Emitted by the walks step. */
export const WALKS: readonly Walk[] = [
  { name: "main", x0: 177, y0: -120, x1: 181, y1: -42 },
  { name: "carousel", x0: 181, y0: -87.5, x1: 186, y1: -84.5 },
  { name: "wheel", x0: 181, y0: -74, x1: 217, y1: -71 },
  { name: "pier", x0: 181, y0: -120, x1: 224, y1: -117 },
  { name: "booths", x0: 177, y0: -146, x1: 180, y1: -120 },
  { name: "booths", x0: 177, y0: -146, x1: 222, y1: -143 },
];

/** Planters (A10): NW corner of a 3 × 3 border at base height `z`. */
export const PLANTERS: readonly { x: number; y: number; z: number }[] = [
  { x: 105, y: -41, z: 0.3 }, { x: 194, y: -41, z: 0.3 }, { x: 105, y: -21, z: 0.3 }, { x: 194, y: -5, z: 0.3 }, { x: 161, y: -5, z: 0.3 }, { x: 182, y: -77.5, z: 0 },
];

/** The fill's east chain, its last point moved along its segment to x 201 so the wall ends clear of the gate fence. */
export const SHORE_CHAIN: readonly { x: number; y: number }[] = (() => {
  const c = FAIR_FILL.slice(1), a = c[c.length - 2]!, b = c[c.length - 1]!, t = (a.x - 201) / (a.x - b.x);
  return [...c.slice(0, -1), { x: 201, y: a.y + (b.y - a.y) * t }];
})();

/** Point inside a convex footprint (wall stretches are boxes). */
const pointInPoly = (x: number, y: number, f: readonly { x: number; y: number }[]): boolean => {
  const sign = f.map((p, k) => { const q = f[(k + 1) % f.length]!; return (q.x - p.x) * (y - p.y) - (q.y - p.y) * (x - p.x); });
  return sign.every((v) => v >= -1e-9) || sign.every((v) => v <= 1e-9);
};
const WALL_OFFSET = 2, LAMP_OFFSET = 3, STRETCH = 6, POST_EVERY = 3, LAMP_EVERY = 12;
const FRONT = { min: { x: WHEEL_FRONT.x0, y: WHEEL_FRONT.y0, z: 0 }, max: { x: WHEEL_FRONT.x1, y: WHEEL_FRONT.y1, z: 0 } };
/** Point `d` landward (left of the direction of travel) of the chain point at `s`. */
const landward = (chain: ReturnType<typeof polyline>, s: number, d: number) => { const p = chain.at(s); return { x: p.x - Math.sin(p.heading) * d, y: p.y + Math.cos(p.heading) * d, heading: p.heading }; };

function waterfront(out: Solid[], accents: Accent[]): void {
  const chain = polyline(SHORE_CHAIN);
  const walls: Solid[] = [], rails: Solid[] = [];
  const piece = (cx: number, cy: number, len: number, heading: number): void => {
    const wall = rotBox(cx, cy, len, 1, heading, -1, 1.6, "concrete");
    if (inLot(bounds(wall))) return;
    if (standsInFront(wall)) {
      const n = Math.ceil(len / 3), step = len / n; // shortened to 3 u; those still in front are dropped
      for (let k = 0; k < n; k++) {
        const off = (k + 0.5) * step - len / 2, sub = rotBox(cx + Math.cos(heading) * off, cy + Math.sin(heading) * off, step, 1, heading, -1, 1.6, "concrete");
        if (!standsInFront(sub)) { walls.push(sub); rails.push(rotBox(cx + Math.cos(heading) * off, cy + Math.sin(heading) * off, step, 0.2, heading, 1.4, 0.2, "steel")); }
      }
      return;
    }
    walls.push(wall);
    rails.push(rotBox(cx, cy, len, 0.2, heading, 1.4, 0.2, "steel"));
  };
  let s0 = 0;
  for (const seg of chain.segs) {
    const n = Math.ceil(seg.len / STRETCH), len = seg.len / n;
    for (let k = 0; k < n; k++) { const m = landward(chain, s0 + (k + 0.5) * len, WALL_OFFSET); piece(m.x, m.y, len, m.heading); }
    s0 += seg.len;
  }
  const posts: Solid[] = [];
  const onWall = (x: number, y: number) => walls.some((w) => w.kind === "poly" && pointInPoly(x, y, w.footprint)); // a post stands on a kept wall stretch
  for (let s = 0; s <= chain.length; s += POST_EVERY) {
    const m = landward(chain, s, WALL_OFFSET), p = prism(m.x - 0.15, m.y - 0.15, 0.6, 0.3, 0.3, 1, "steel");
    if (onWall(m.x, m.y) && !inLot(bounds(p)) && !standsInFront(p)) posts.push(p);
  }
  out.push(...walls, ...rails, ...posts);
  for (let s = 6; s <= chain.length; s += LAMP_EVERY) {
    const m = landward(chain, s, LAMP_OFFSET), l = lamp(v3(m.x - 0.3, m.y - 0.3, 0));
    if (l.solids.some((p) => touch(bounds(p), FRONT) || inLot(bounds(p)) || standsInFront(p))) continue;
    out.push(...l.solids); accents.push(...l.accents);
  }
}

export function fairGround(out: Solid[], accents: Accent[]): void {
  waterfront(out, accents);
}
