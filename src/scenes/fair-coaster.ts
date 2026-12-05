import type { Accent } from "../iso/accent";
import { polyline, v3, type PolyPoint, type Vec3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Material } from "../map/palette-iso";
import { rotBox } from "./fair-kit";

/**
 * Roller coaster of the fair (#515): the closed circuit, the five-car train and (Tasks 2-3) the static structure.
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
const curveCy = HELIX_NORTH - 7 + 7 * Math.sin(45 * RAD);
const startX = crestEnd.x - (curveCy - crestEnd.y);
const endX = startX - 7 * Math.cos(45 * RAD);
const dropLen = Math.hypot(startX - crestEnd.x, curveCy - crestEnd.y);
const alongDrop = (d: number, z: number): void => push(crestEnd.x + ((startX - crestEnd.x) * d) / dropLen, crestEnd.y + ((curveCy - crestEnd.y) * d) / dropLen, z);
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

/** Static structure: track, towers, lift walkway and station (Tasks 2-3 of #515). */
export function coasterSolids(_out: Solid[], _accents: Accent[]): void {}
/** Plan arc distances of the emitted towers, sorted (Task 2). */
export const towerSites = (): readonly number[] => [];
