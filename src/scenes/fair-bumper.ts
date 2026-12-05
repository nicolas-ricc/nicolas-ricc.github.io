/** The fair's bumper cars (#518): asphalt track with a rubber border, steel mesh under a copper roof, front sign with two floodlights, 8 cars on poles, queue and operator booth. */
import { spot, type Accent } from "../iso/accent";
import { v3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Rng } from "../map/seed";
import type { Material } from "../map/palette-iso";
import { cyl, prism, rotBox } from "./fair-kit";

export const BUMPER_TRACK = { x0: 143, y0: -70, x1: 163, y1: -56 } as const;
export const CAR_MATS: readonly Material[] = ["signal", "livery", "safety"];

const TOP = 0.3, MESH_Z = 5, ROOF_Z = 5.3, SLOT_X = [146.5, 151, 155.5, 160], SLOT_Y = [-66, -60];
const POSTS: readonly (readonly [number, number])[] = [[143.1, -69.9], [162.5, -69.9], [143.1, -63.2], [162.5, -63.2], [143.1, -56.5], [162.5, -56.5]]; // corners and west/east middles

export function bumperCars(out: Solid[], accents: Accent[], rng: Rng): void {
  const { x0, y0, x1, y1 } = BUMPER_TRACK, w = x1 - x0, d = y1 - y0;
  out.push(prism(x0, y0, 0, w, d, TOP, "asphalt"));

  // rubber border along the inner edge, two pieces per side; the south gap x 151..155 is the entrance
  const rub = (x: number, y: number, rw: number, rd: number): Solid => prism(x, y, TOP, rw, rd, 0.6, "rust");
  out.push(rub(143, -70, 10, 0.6), rub(153, -70, 10, 0.6), rub(143, -56.6, 8, 0.6), rub(155, -56.6, 8, 0.6));
  for (const x of [143, 162.4]) out.push(rub(x, -69.4, 0.6, 6.4), rub(x, -63, 0.6, 6.4));

  // flat paint line inset 0.9 from the track edge (raised-but-thin: a strip would be drawn under the track)
  const line = (x: number, y: number, lw: number, ld: number): Solid => prism(x, y, TOP, lw, ld, 0.02, "safety");
  out.push(line(143.9, -69.1, 18.2, 0.15), line(143.9, -57.05, 18.2, 0.15), line(143.9, -68.95, 0.15, 11.9), line(161.95, -68.95, 0.15, 11.9));

  // posts on the rubber: four corners and the middle of the west and east sides
  for (const [px, py] of POSTS) out.push(prism(px, py, TOP + 0.6, 0.4, 0.4, MESH_Z - TOP - 0.6, "steel"));

  // beam mesh every 4 u, clamped inside the track
  for (const x of [143, 147, 151, 155, 159, 163]) out.push(prism(Math.min(Math.max(x - 0.15, x0), x1 - 0.3), y0, MESH_Z, 0.3, d, 0.3, "steel"));
  for (const y of [-70, -66, -62, -58, -56]) out.push(prism(x0, Math.min(Math.max(y - 0.15, y0), y1 - 0.3), MESH_Z, w, 0.3, 0.3, "steel"));
  out.push(prism(x0, y0, ROOF_Z, w, d, 0.3, "copper"));

  // sign flush against the south face of the mesh and roof: board, relief letters, two floodlights on the board's top corners
  out.push(prism(148, -56, MESH_Z, 10, 0.1, 1.8, "safety"));
  for (let k = 0; k < 6; k++) out.push(prism(148.5 + 1.5 * k, -55.9, 5.6, 1, 0.2, 0.9, "whitewash"));
  accents.push(spot(v3(148.3, -55.85, 6.8), 0.6, "amber"), spot(v3(157.7, -55.85, 6.8), 0.6, "amber"));

  // cars: jittered 4 × 2 grid, random headings; seat 0.2 and pole 0.6 behind the centre
  for (let k = 0; k < 8; k++) {
    const cx = SLOT_X[k % 4]! + (rng.next() - 0.5) * 1.6, cy = SLOT_Y[Math.floor(k / 4)]! + (rng.next() - 0.5) * 1.6, a = rng.next() * 2 * Math.PI;
    const c = Math.cos(a), s = Math.sin(a);
    out.push(rotBox(cx, cy, 1.4, 0.9, a, TOP, 0.6, CAR_MATS[k % 3]!));
    out.push(rotBox(cx - 0.2 * c, cy - 0.2 * s, 0.5, 0.7, a, TOP + 0.6, 0.35, "navy"));
    out.push(cyl(cx - 0.6 * c, cy - 0.6 * s, TOP + 0.6, 0.1, MESH_Z - TOP - 0.6, "steel", 6));
  }

  // queue south of the track: zigzag rails, two steps in front of the gap, operator booth
  out.push(prism(144.5, -55.7, 0, 6.5, 0.2, 1, "steel"), prism(143.5, -55, 0, 6.5, 0.2, 1, "steel"), prism(144.5, -54.3, 0, 6.5, 0.2, 1, "steel"));
  out.push(prism(151, -56, 0, 4, 0.5, 0.2, "concrete"), prism(151, -55.5, 0, 4, 0.5, 0.1, "concrete"));
  out.push(prism(159, -55.6, 0, 1.5, 1.5, 2.2, "whitewash"));
}
