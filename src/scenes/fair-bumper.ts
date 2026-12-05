/** The fair's bumper cars (#518): asphalt track with a rubber border, steel mesh under a copper roof, front sign with two floodlights, 8 cars on poles, queue and operator booth. */
import { spot, type Accent } from "../iso/accent";
import { v3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Rng } from "../map/seed";
import type { Material } from "../map/palette-iso";
import { LOTS, cyl, prism, rotBox } from "./fair-kit";

const LOT = LOTS.find((l) => l.name === "bumper")!;
/** The track: the lot's north 20 × 14; the 2 u strip south of it (to the lot edge) holds the queue. */
export const BUMPER_TRACK = { x0: LOT.x0, y0: LOT.y0, x1: LOT.x1, y1: LOT.y1 - 2 } as const;
export const CAR_MATS: readonly Material[] = ["signal", "livery", "safety"];

const TOP = 0.3, RUB = 0.6, MESH_Z = 5, ROOF_Z = 5.3, MESH_STEP = 4;

/** Every piece is placed from the track's corners (`x0`, `y0` north-west; `y1` the south edge, where the entrance and the sign are). */
export function bumperCars(out: Solid[], accents: Accent[], rng: Rng): void {
  const { x0, y0, x1, y1 } = BUMPER_TRACK, w = x1 - x0, d = y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  out.push(prism(x0, y0, 0, w, d, TOP, "asphalt"));

  // rubber border along the inner edge, two pieces per side; the 4 u gap in the middle of the south side is the entrance
  const rub = (x: number, y: number, rw: number, rd: number): Solid => prism(x, y, TOP, rw, rd, RUB, "rust");
  out.push(rub(x0, y0, w / 2, RUB), rub(mx, y0, w / 2, RUB), rub(x0, y1 - RUB, w / 2 - 2, RUB), rub(mx + 2, y1 - RUB, w / 2 - 2, RUB));
  for (const x of [x0, x1 - RUB]) out.push(rub(x, y0 + RUB, RUB, d / 2 - RUB), rub(x, my, RUB, d / 2 - RUB));

  // flat paint line inset 0.9 from the track edge (raised but thin: a strip would be drawn under the track)
  const IN = 0.9, LW = 0.15, line = (x: number, y: number, lw: number, ld: number): Solid => prism(x, y, TOP, lw, ld, 0.02, "safety");
  out.push(line(x0 + IN, y0 + IN, w - 2 * IN, LW), line(x0 + IN, y1 - IN - LW, w - 2 * IN, LW));
  for (const x of [x0 + IN, x1 - IN - LW]) out.push(line(x, y0 + IN + LW, LW, d - 2 * (IN + LW)));

  // posts on the rubber (centred 0.3 in from the edge): four corners and the middle of the west and east sides
  for (const px of [x0 + 0.1, x1 - 0.5]) for (const py of [y0 + 0.1, my - 0.2, y1 - 0.5]) out.push(prism(px, py, TOP + RUB, 0.4, 0.4, MESH_Z - TOP - RUB, "steel"));

  // beam mesh every 4 u, clamped inside the track; the south edge closes the grid (14 is not a multiple of 4)
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  for (let x = x0; x <= x1; x += MESH_STEP) out.push(prism(clamp(x - 0.15, x0, x1 - 0.3), y0, MESH_Z, 0.3, d, 0.3, "steel"));
  for (const y of [y0, y0 + 4, y0 + 8, y0 + 12, y1]) out.push(prism(x0, clamp(y - 0.15, y0, y1 - 0.3), MESH_Z, w, 0.3, 0.3, "steel"));
  out.push(prism(x0, y0, ROOF_Z, w, d, 0.3, "copper"));

  // sign flush against the south face of the mesh and roof: board, relief letters, two floodlights on the board's top corners
  const sx = mx - 5;
  out.push(prism(sx, y1, MESH_Z, 10, 0.1, 1.8, "safety"));
  for (let k = 0; k < 6; k++) out.push(prism(sx + 0.5 + 1.5 * k, y1 + 0.1, 5.6, 1, 0.2, 0.9, "whitewash"));
  accents.push(spot(v3(sx + 0.3, y1 + 0.15, 6.8), 0.6, "amber"), spot(v3(sx + 9.7, y1 + 0.15, 6.8), 0.6, "amber"));

  // cars: 4 × 2 grid of slots, each jittered ±0.8, random headings; seat 0.2 and pole 0.6 behind the centre
  for (let k = 0; k < 8; k++) {
    const sx0 = x0 + 3.5 + 4.5 * (k % 4), sy0 = y0 + 4 + 6 * Math.floor(k / 4);
    const cx = sx0 + (rng.next() - 0.5) * 1.6, cy = sy0 + (rng.next() - 0.5) * 1.6, a = rng.next() * 2 * Math.PI;
    const c = Math.cos(a), s = Math.sin(a);
    out.push(rotBox(cx, cy, 1.4, 0.9, a, TOP, 0.6, CAR_MATS[k % 3]!));
    out.push(rotBox(cx - 0.2 * c, cy - 0.2 * s, 0.5, 0.7, a, TOP + 0.6, 0.35, "navy"));
    out.push(cyl(cx - 0.6 * c, cy - 0.6 * s, TOP + 0.6, 0.1, MESH_Z - TOP - 0.6, "steel", 6));
  }

  // queue south of the track, west of the entrance: zigzag rails, two steps in front of the gap, operator booth to the east
  for (const [dx, dy] of [[1.5, 0.3], [0.5, 1], [1.5, 1.7]] as const) out.push(prism(x0 + dx, y1 + dy, 0, 6.5, 0.2, 1, "steel"));
  out.push(prism(mx - 2, y1, 0, 4, 0.5, 0.2, "concrete"), prism(mx - 2, y1 + 0.5, 0, 4, 0.5, 0.1, "concrete"));
  out.push(prism(x1 - 4, y1 + 0.4, 0, 1.5, 1.5, 2.2, "whitewash"));
}
