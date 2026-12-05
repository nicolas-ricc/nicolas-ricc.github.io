import type { Accent } from "../iso/accent";
import { polyline, v3, type PolyPoint, type Vec3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Material } from "../map/palette-iso";
import { dot, prism, rotBox } from "./fair-kit";

/**
 * Roller coaster of the fair (#515): the closed circuit, the five-car train and the static structure (track, towers, lights, station).
 * The circuit is a list of world literals inside the `coaster` lot (`LOTS`, fair-kit.ts); distances are plan arc length.
 */

const RAD = Math.PI / 180;
/** Segments of the straight lift, from the station northwards. */
export const LIFT_SEGMENTS = 6;

const pts: Vec3[] = [];
const push = (x: number, y: number, z: number): void => { pts.push(v3(x, y, z)); };
/** `n` equal steps along the arc of centre (cx, cy) and radius r from angle a0 to a1 (degrees, y grows south); z goes linearly from z0 to z1. The start point is not emitted. */
function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number, z0: number, z1: number): void {
  for (let k = 1; k <= n; k++) {
    const a = (a0 + ((a1 - a0) * k) / n) * RAD;
    push(cx + r * Math.cos(a), cy + r * Math.sin(a), z0 + ((z1 - z0) * k) / n);
  }
}

const STATION_X = 164, STATION_Y = -87.5, LIFT_Y = -109, Z_STATION = 4, Z_CREST = 16;
for (let k = 0; k <= LIFT_SEGMENTS; k++) push(STATION_X, STATION_Y + ((LIFT_Y - STATION_Y) * k) / LIFT_SEGMENTS, Z_STATION + ((Z_CREST - Z_STATION) * k) / LIFT_SEGMENTS);
// crest: 135 degrees to the left in 15 degree steps, radius 7
arc(STATION_X - 7, LIFT_Y, 7, 0, -135, 9, Z_CREST, Z_CREST);
const crestEnd = pts[pts.length - 1]!;
// diagonal drop (heading south-west) to the start S of a 45 degree curve whose end is the helix's north point
const HELIX_R = 6, HELIX_CY = -78.5, HELIX_NORTH = HELIX_CY - HELIX_R, Z_HELIX_TOP = 10, Z_HELIX_BOTTOM = 4;
const startY = HELIX_NORTH - 7 + 7 * Math.sin(45 * RAD);
const startX = crestEnd.x - (startY - crestEnd.y);
const endX = startX - 7 * Math.cos(45 * RAD);
const dropLen = Math.hypot(startX - crestEnd.x, startY - crestEnd.y);
const alongDrop = (d: number, z: number): void => push(crestEnd.x + ((startX - crestEnd.x) * d) / dropLen, crestEnd.y + ((startY - crestEnd.y) * d) / dropLen, z);
alongDrop(8, 11.5); alongDrop(18, 4.5); alongDrop(dropLen, Z_HELIX_TOP);
arc(endX, HELIX_NORTH - 7, 7, 45, 90, 3, Z_HELIX_TOP, Z_HELIX_TOP);
// 1 u lead-in heading west: the curve's last half-step and the helix's first one must not cancel at a shared vertex
const helixX = endX - 1;
push(helixX, HELIX_NORTH, Z_HELIX_TOP);
// helix: 540 degrees in 22.5 degree steps, dropping 6
arc(helixX, HELIX_CY, HELIX_R, -90, -630, 24, Z_HELIX_TOP, Z_HELIX_BOTTOM);
// return run east along the south edge, then the station curve turning north
const returnY = HELIX_CY + HELIX_R;
push((helixX + 158) / 2, returnY, Z_STATION);
push(158, returnY, Z_STATION);
arc(158, returnY - 6, 6, 90, 0, 6, Z_STATION, Z_STATION);

/** Vertices of the closed circuit (the last one links back to the first): 55. */
export const COASTER_PATH: readonly Vec3[] = pts;
/** Copy of the circuit. */
export const coasterPath = (): Vec3[] => [...COASTER_PATH];

// Constant: computed once, the animator calls `coasterAt`/`trainSolids` every frame. The first point goes again at the end: `polyline` is open.
const LINE = polyline([...COASTER_PATH, COASTER_PATH[0]!]);
/** Plan length of the circuit. */
export const coasterLength = (): number => LINE.length;
/** Point and heading at plan distance `dist` from vertex 0 (interpolated z, `.seg` = segment index); the train loops, so any finite distance wraps. */
export function coasterAt(dist: number): PolyPoint {
  return LINE.at(((dist % LINE.length) + LINE.length) % LINE.length);
}

const CAR_SPACING = 2.6, BOGIE = 1.1;
const CARS: readonly Material[] = ["signal", "safety", "livery", "signal", "safety"];
/**
 * Five cars of three solids (body, seat, safety bar) at `dist`, `dist - 2.6`, ...
 * A car stands on the chord between its two bogie points (1.1 ahead and behind): aligned with the segment under its centre it would stick out of the rails on the 15-22.5 degree steps.
 * Its base is a level box above the highest of the three track points, which clears the spine and chain on the slopes.
 */
export function trainSolids(dist: number): Solid[] {
  return CARS.flatMap((mat, i) => {
    const d = dist - i * CAR_SPACING, f = coasterAt(d + BOGIE), r = coasterAt(d - BOGIE);
    const x = (f.x + r.x) / 2, y = (f.y + r.y) / 2, h = Math.atan2(f.y - r.y, f.x - r.x), c = Math.cos(h), s = Math.sin(h);
    const z = Math.max(coasterAt(d).z, f.z, r.z) + 0.25;
    return [
      rotBox(x, y, 2.2, 0.8, h, z, 0.8, mat),
      rotBox(x - 0.2 * c, y - 0.2 * s, 1.2, 0.6, h, z + 0.8, 0.5, "navy"),
      rotBox(x + 0.5 * c, y + 0.5 * s, 0.2, 0.7, h, z + 1.3, 0.3, "steel"),
    ];
  });
}

const P = COASTER_PATH, N = P.length;
const GAUGE = 0.7, BANK = 0.4, SLEEPER_STEP = 4, TOWER_GAP = 10, BAY = 4, FOOT = 1.6;

const beam = (from: Vec3, to: Vec3, w: number, h: number, mat: Material): Solid => ({ kind: "beam", from, to, w, h, mat });
const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const at = (i: number): Vec3 => P[((i % N) + N) % N]!;
/** Heading of the segment that leaves vertex `i`. */
const heading = (i: number): number => { const a = at(i), b = at(i + 1); return Math.atan2(b.y - a.y, b.x - a.x); };
/** Signed turn at vertex `i` (positive = towards +y in plan). */
const turn = (i: number): number => wrapAngle(heading(i) - heading(i - 1));
const slope = (i: number): number => { const a = at(i), b = at(i + 1); return (b.z - a.z) / Math.hypot(b.x - a.x, b.y - a.y); };

/** Plan arc distance of each vertex, and the closing total. */
const CUM: number[] = [0];
for (let i = 0; i < N; i++) CUM.push(CUM[i]! + Math.hypot(at(i + 1).x - at(i).x, at(i + 1).y - at(i).y));

/** Arc distance below which a part of the circuit is the site's own track, not a pass beneath it. */
const OWN_TRACK = 6;

/** Among the parts lower than `zMax` and at least OWN_TRACK along the circuit from arc distance `site`: the lowest z within `reach` of (x, y) in plan, or Infinity. */
function lowerTrackZ(x: number, y: number, zMax: number, reach: number, site: number): number {
  let lowest = Infinity;
  for (let j = 0; j < N; j++) {
    const a = at(j), b = at(j + 1), dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    const z = a.z + (b.z - a.z) * t;
    const gap = Math.abs(CUM[j]! + t * Math.sqrt(dx * dx + dy * dy) - site);
    if (z < zMax && Math.min(gap, CUM[N]! - gap) >= OWN_TRACK && Math.hypot(a.x + dx * t - x, a.y + dy * t - y) < reach) lowest = Math.min(lowest, z);
  }
  return lowest;
}

interface Tower {
  /** Plan arc distance of the site. */
  d: number;
  /** Track point at the site. */
  q: PolyPoint;
  /** Half the leg spacing: 0.65 under the rails, 1.15 when it straddles a lower pass. */
  off: number;
  /** Z of the leg tops. */
  top: number;
  /** Lowest z of the track passing underneath, or Infinity. */
  below: number;
}

/**
 * Tower sites: the even vertices plus equally spaced extra sites so no gap between consecutive ones exceeds 10 u.
 * A site over a lower pass of the track straddles it (legs at 1.15, a cap under the track); when a leg would land on that lower track the site gets no tower.
 */
function planTowers(): Tower[] {
  const anchors = [...Array(N).keys()].filter((i) => i % 2 === 0).map((i) => CUM[i]!);
  anchors.push(CUM[N]!);
  const towers: Tower[] = [];
  for (let k = 0; k + 1 < anchors.length; k++) {
    const a = anchors[k]!, b = anchors[k + 1]!, parts = Math.ceil((b - a) / TOWER_GAP - 1e-9);
    for (let j = 0; j < parts; j++) {
      const d = a + ((b - a) * j) / parts, q = coasterAt(d);
      const below = lowerTrackZ(q.x, q.y, q.z - 1.5, 2.5, d), straddle = below < Infinity, off = straddle ? 1.15 : GAUGE - 0.05;
      const m = { x: -Math.sin(q.heading), y: Math.cos(q.heading) };
      if (straddle && [-1, 1].some((s) => lowerTrackZ(q.x + m.x * off * s, q.y + m.y * off * s, q.z - 1.5, 0.95, d) < Infinity)) continue;
      towers.push({ d, q, off, top: straddle ? q.z - 0.75 : q.z, below });
    }
  }
  return towers;
}
const TOWERS = planTowers();

/** Plan arc distances of the emitted towers, sorted. */
export const towerSites = (): readonly number[] => TOWERS.map((t) => t.d);

/** Rails, spine and sleepers. Rails sit at the miter offset of each vertex; the outer rail of a turn is raised 0.4 (bank). */
function track(out: Solid[]): void {
  const miter = P.map((_, i) => {
    const h0 = heading(i - 1), half = turn(i) / 2, hm = h0 + half;
    return { x: -Math.sin(hm) / Math.cos(half), y: Math.cos(hm) / Math.cos(half) };
  });
  // the outer rail is on the side opposite to the turn; no bank next to a reversal (the 1 u helix lead-in), where it would flip sides within 1 u
  const sign = (i: number): number => (Math.abs(turn(i)) > 1e-6 ? Math.sign(turn(i)) : 0);
  const outer = P.map((_, i) => (sign(i) !== 0 && sign(i - 1) !== -sign(i) && sign(i + 1) !== -sign(i) ? -sign(i) : 0));
  const rail = (i: number, side: number): Vec3 => {
    const p = P[i]!;
    return v3(p.x + miter[i]!.x * GAUGE * side, p.y + miter[i]!.y * GAUGE * side, p.z + (outer[i] === side ? BANK : 0) + 0.125);
  };
  // consecutive segments with the same heading and slope and no turn between them make one run
  const runs: [number, number][] = [];
  let first = 0;
  for (let i = 1; i <= N; i++) {
    if (i < N && Math.abs(turn(i)) < 1e-9 && Math.abs(slope(i) - slope(i - 1)) < 1e-9) continue;
    runs.push([first, i % N]);
    first = i;
  }
  for (const [a, b] of runs) {
    for (const side of [-1, 1]) out.push(beam(rail(a, side), rail(b, side), 0.2, 0.25, "steel"));
    out.push(beam(v3(at(a).x, at(a).y, at(a).z - 0.35), v3(at(b).x, at(b).y, at(b).z - 0.35), 0.35, 0.4, "steel"));
  }
  for (let d = SLEEPER_STEP / 2; d < CUM[N]!; d += SLEEPER_STEP) {
    let i = 0;
    while (CUM[i + 1]! < d) i++;
    const a = at(i), b = at(i + 1), t = (d - CUM[i]!) / (CUM[i + 1]! - CUM[i]!);
    out.push(rotBox(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 0.3, 1.8, heading(i), a.z + (b.z - a.z) * t - 0.25, 0.15, "rust"));
  }
}

/** Lattice towers: two legs, a footing (one per leg when straddling, with a cap under the track) and X braces every 4 u of height. */
function towers(out: Solid[]): void {
  const feet: { x: number; y: number }[] = [];
  // a footing that would overlap an emitted one is skipped: on the stacked helix the leg stands on the existing one
  const footing = (x: number, y: number): void => {
    if (feet.some((f) => Math.abs(f.x - x) < FOOT && Math.abs(f.y - y) < FOOT)) return;
    feet.push({ x, y });
    out.push(prism(x - FOOT / 2, y - FOOT / 2, 0, FOOT, FOOT, 0.4, "concrete"));
  };
  for (const { q, off, top, below } of TOWERS) {
    const m = { x: -Math.sin(q.heading), y: Math.cos(q.heading) }, straddle = below < Infinity;
    for (const s of [-1, 1]) {
      const lx = q.x + m.x * off * s, ly = q.y + m.y * off * s;
      out.push(prism(lx - 0.15, ly - 0.15, 0.4, 0.3, 0.3, top - 0.4, "steel"));
      if (straddle) footing(lx, ly);
    }
    if (straddle) out.push(rotBox(q.x, q.y, 0.3, 2 * off + 0.3, q.heading, top, 0.2, "steel"));
    else footing(q.x, q.y);
    // the car stack above a lower pass is 1.6 tall: braces start 3 above it
    const z0 = straddle ? below + 3 : 0.4, bays = Math.floor((top - z0) / BAY + 1e-9);
    for (let k = 0; k < bays; k++) {
      const z = z0 + k * BAY;
      for (const s of [-1, 1]) out.push(beam(v3(q.x - m.x * off * s, q.y - m.y * off * s, z), v3(q.x + m.x * off * s, q.y + m.y * off * s, z + BAY), 0.15, 0.15, "steel"));
    }
  }
}

/**
 * Station west of the station straight (x 164, y -87.5..-78.5): the camera looks from +x, +y, so the train, drawn over the
 * static layer, stays in front of everything here. Platform, four posts, a two-slope copper roof over the platform (ridge
 * along y, 1.2 above the eaves), railings on the west edge and the north end, zigzag queue south-east on the ground and a
 * control cabin with its window on the south face, the one the camera sees.
 */
function station(out: Solid[]): void {
  out.push(prism(159.1, -88.5, 0, 4, 10, 3.5, "concrete"), prism(159.1, -88.5, 3.5, 4, 10, 0.4, "deck"));
  for (const [x, y] of [[158.8, -88.8], [162.8, -88.8], [158.8, -78.5], [162.8, -78.5]] as const) out.push(prism(x, y, 0, 0.3, 0.3, 7.6, "steel"));
  out.push({ kind: "ramp", at: v3(158.6, -88.9, 7.6), w: 2.25, d: 10.8, h: 1.2, mat: "copper", dir: "w" }, { kind: "ramp", at: v3(160.85, -88.9, 7.6), w: 2.25, d: 10.8, h: 1.2, mat: "copper", dir: "e" });
  // west edge and north end; the platform stays open towards the track
  out.push(prism(159.1, -88.5, 3.9, 0.15, 10, 1, "steel"), prism(159.25, -88.5, 3.9, 3.85, 0.15, 1, "steel"));
  for (let k = 0; k < 4; k++) out.push(prism(k % 2 ? 167.2 : 166.4, -76.4 + 1.4 * k, 0, 4.4, 0.2, 1, "steel"));
  out.push(prism(159.4, -80.6, 3.9, 2, 2, 2.5, "whitewash"), prism(159.8, -78.6, 5, 1.2, 0.06, 0.9, "glass"));
}

/** Static structure: track, towers, amber tower lights, lift walkway and chain, station. */
export function coasterSolids(out: Solid[], accents: Accent[]): void {
  track(out);
  towers(out);
  // amber lights outside the rail, on the first ten towers that reach z 11.5
  for (const { q } of TOWERS.filter((t) => t.q.z >= 11.5).slice(0, 10)) {
    accents.push(dot(q.x - Math.sin(q.heading) * 1.05, q.y + Math.cos(q.heading) * 1.05, q.z + 0.2, 0.3, "amber"));
  }
  // lift: service walkway beside it (1.6 east, clear of the station) and the chain on the axis
  const foot = P[0]!, crest = P[LIFT_SEGMENTS]!;
  out.push(beam(v3(foot.x + 1.6, foot.y, foot.z - 0.3), v3(crest.x + 1.6, crest.y, crest.z - 0.3), 0.8, 0.15, "deck"));
  out.push(beam(v3(foot.x, foot.y, foot.z + 0.15), v3(crest.x, crest.y, crest.z + 0.15), 0.12, 0.12, "rust"));
  station(out);
}
