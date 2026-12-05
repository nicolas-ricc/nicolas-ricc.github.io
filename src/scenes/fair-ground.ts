/** Ground of the fair (#514): waterfront wall, railing and lamps, walks, low fences, planters, trees, benches, bins and walk lamps. Deterministic, no rng; `fair()` calls it first so the beach sees its pieces. */
import type { Accent } from "../iso/accent";
import { polyline, v3 } from "../iso/geometry";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import { FAIR_FILL } from "../map/geo";
import { bench, lamp, patioTree, streetTree } from "../kit/props";
import { LOTS, WHEEL_FRONT, inLot, prism, rotBox, touch } from "./fair-kit";
import { standsInFront } from "./fair-wheel";

export interface Walk { name: "main" | "carousel" | "wheel" | "pier" | "booths" | "bumper"; x0: number; y0: number; x1: number; y1: number }
/** Walk rectangles (A1, A2): main 4 wide, branches 3 wide, all clear of the lots; the bumper branch runs along that lot's south side (#531). */
export const WALKS: readonly Walk[] = [
  { name: "main", x0: 177, y0: -120, x1: 181, y1: -42 },
  { name: "carousel", x0: 181, y0: -87.5, x1: 186, y1: -84.5 },
  { name: "wheel", x0: 181, y0: -74, x1: 217, y1: -71 },
  { name: "pier", x0: 181, y0: -120, x1: 224, y1: -117 },
  { name: "booths", x0: 177, y0: -146, x1: 180, y1: -120 },
  { name: "booths", x0: 177, y0: -146, x1: 222, y1: -143 },
  { name: "bumper", x0: 151, y0: -54, x1: 177, y1: -51 },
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

/** Waterfront bench spots (A11): arc length 12k along the chain, 5 u landward. */
function shoreBenchSpots(): { x: number; y: number }[] {
  const chain = polyline(SHORE_CHAIN), spots: { x: number; y: number }[] = [];
  for (let s = 0; s <= chain.length; s += 12) { const m = landward(chain, s, 5); spots.push({ x: m.x - 1, y: m.y - 0.3 }); }
  return spots;
}

const flatBox = (x0: number, y0: number, x1: number, y1: number): Bounds => ({ min: { x: x0, y: y0, z: 0 }, max: { x: x1, y: y1, z: 0 } });
const walkBox = (w: Walk): Bounds => flatBox(w.x0, w.y0, w.x1, w.y1);

/** Walks (A13): flat paving strips along the long side of each rectangle. */
function walks(out: Solid[]): void {
  for (const w of WALKS) {
    const tall = w.y1 - w.y0 > w.x1 - w.x0, cx = (w.x0 + w.x1) / 2, cy = (w.y0 + w.y1) / 2;
    out.push({ kind: "strip", path: tall ? [{ x: cx, y: w.y0 }, { x: cx, y: w.y1 }] : [{ x: w.x0, y: cy }, { x: w.x1, y: cy }], width: tall ? w.x1 - w.x0 : w.y1 - w.y0, z: 0.05, mat: "paving" });
  }
}

/** Lot each fence piece surrounds (test seam: counts pinned per lot, A19). */
export const FENCE_LOT = new WeakMap<Solid, string>();
/** Fences (A9, A19): 0.2 thick, 1 high, 0.5 u outside five lots; cut where a walk reaches the line, pieces <= 6 u, none in a lot, on WHEEL_FRONT or in front of the wheel. The wheel lot has no east side. */
function fences(out: Solid[]): void {
  const O = 0.5, T = 0.2;
  for (const name of ["coaster", "bumper", "carousel", "drop", "wheel"] as const) {
    const l = LOTS.find((x) => x.name === name)!;
    // where a neighbour lot blocks a horizontal side, the vertical sides pull back 0.5 u: that lot's columns may straddle the shared edge
    const blocked = (y: number) => inLot(flatBox(l.x0 - O - T, y, l.x1 + O + T, y + T));
    const aN = blocked(l.y0 - O - T) ? l.y0 + 0.5 : l.y0 - O - T, bS = blocked(l.y1 + O) ? l.y1 - 0.5 : l.y1 + O + T; // verticals reach the horizontals' outer faces, closing the corners
    const sides = [
      { h: true, a: l.x0 - O - T, b: l.x1 + O + T, at: l.y0 - O - T }, { h: true, a: l.x0 - O - T, b: l.x1 + O + T, at: l.y1 + O },
      { h: false, a: aN, b: bS, at: l.x0 - O - T }, ...(name === "wheel" ? [] : [{ h: false, a: aN, b: bS, at: l.x1 + O }]),
    ];
    for (const sd of sides) {
      const line = sd.h ? flatBox(sd.a, sd.at, sd.b, sd.at + T) : flatBox(sd.at, sd.a, sd.at + T, sd.b);
      const cuts = WALKS.filter((w) => touch(walkBox(w), line)).map((w) => (sd.h ? [w.x0, w.x1] : [w.y0, w.y1]) as [number, number]).sort((p, q) => p[0] - q[0]);
      const runs: [number, number][] = []; let from = sd.a;
      for (const [c0, c1] of cuts) { if (c0 > from) runs.push([from, c0]); from = Math.max(from, c1); }
      if (sd.b > from) runs.push([from, sd.b]);
      for (const [r0, r1] of runs) {
        const n = Math.ceil((r1 - r0) / 6), step = (r1 - r0) / n;
        for (let k = 0; k < n; k++) {
          const a = r0 + k * step, f = sd.h ? prism(a, sd.at, 0, step, T, 1, "steel") : prism(sd.at, a, 0, T, step, 1, "steel");
          const b = bounds(f);
          if (!inLot(b) && !touch(b, FRONT) && !standsInFront(f)) { out.push(f); FENCE_LOT.set(f, name); }
        }
      }
    }
  }
}

/** Gate of furniture (A8): a piece stays out of lots (the plaza excepted), WHEEL_FRONT, walks, raised pieces already emitted and the wheel's front. */
const clear = (out: readonly Solid[], parts: readonly Solid[]): boolean => parts.every((p) => {
  const b = bounds(p);
  return !inLot(b) && !touch(b, FRONT) && !WALKS.some((w) => touch(b, walkBox(w))) && !out.some((e) => !isFlat(e) && touch(b, bounds(e))) && !standsInFront(p);
});

/** Furniture (A10–A12, A17): planters, trees, benches, bins, walk lamps, each gated against everything emitted before it. */
function furniture(out: Solid[], accents: Accent[]): void {
  const planterTrees: Solid[] = [];
  PLANTERS.forEach((p, k) => {
    const tree = patioTree(v3(p.x + 1.5, p.y + 1.5, p.z + 0.5));
    const parts = [prism(p.x, p.y, p.z, 3, 3, 0.4, "concrete"), prism(p.x + 0.3, p.y + 0.3, p.z + 0.4, 2.4, 2.4, 0.1, k % 2 === 0 ? "leaf" : "leafDark"), ...tree];
    if (!clear(out, parts)) return;
    out.push(parts[0]!, parts[1]!); planterTrees.push(...tree);
  });
  out.push(...planterTrees);
  for (const at of [v3(174.6, -66, 0), v3(174.6, -102, 0)]) { const t = streetTree(at); if (clear(out, t)) out.push(...t); }
  const spots = [...shoreBenchSpots(), ...[0, 1, 2, 3, 4, 5, 6].map((k) => ({ x: 174.6, y: -48 - 12 * k }))];
  const placed: { x: number; y: number }[] = [];
  for (const sp of spots) { const b = bench(v3(sp.x, sp.y, 0)); if (clear(out, b)) { out.push(...b); placed.push(sp); } }
  for (let k = 1; k < placed.length; k += 2) { const bin = [prism(placed[k]!.x + 0.7, placed[k]!.y - 1, 0, 0.6, 0.6, 0.9, "steel")]; if (clear(out, bin)) out.push(...bin); }
  const lamps: [number, number][] = [
    ...[-46, -62, -78, -94, -110].map((y): [number, number] => [181.4, y]),
    [197, -70.6], [213, -70.6], [197, -121.6], [213, -121.6], [175.9, -136], [193, -147.6], [209, -147.6],
  ];
  for (const [x, y] of lamps) { const l = lamp(v3(x, y, 0)); if (clear(out, l.solids)) { out.push(...l.solids); accents.push(...l.accents); } }
}

export function fairGround(out: Solid[], accents: Accent[]): void {
  waterfront(out, accents);
  walks(out);
  fences(out);
  furniture(out, accents);
}
