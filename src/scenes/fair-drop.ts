/** The fair's drop tower (#517): striped mast, machine house with a red light, seat ring with backrests (animated), perimeter fence with a gate, and a cabin. */
import { spot, type Accent } from "../iso/accent";
import { v3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import { cyl, prism, sign } from "./fair-kit";

export const DROP = { x: 166, y: -138, h: 24 } as const;

const FENCE = 5.5, GATE = 1; // fence half-side; half-width of the gate gap on the east side

/** Gondola of the drop tower at height `z`: `rust` ring, then eight seats, each followed by its backrest (nearer the axis, taller, rising from the seat's top so the two boxes never overlap). */
export function dropSolids(z: number): Solid[] {
  const out: Solid[] = [cyl(DROP.x, DROP.y, z, 2.4, 1.4, "rust")];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    out.push(prism(DROP.x + 3.05 * c - 0.3, DROP.y + 3.05 * s - 0.3, z + 0.5, 0.6, 0.6, 0.25, k % 2 ? "safety" : "signal"));
    out.push(prism(DROP.x + 2.55 * c - 0.2, DROP.y + 2.55 * s - 0.2, z + 0.75, 0.4, 0.4, 1.15, "steel"));
  }
  return out;
}

export function dropTower(out: Solid[], accents: Accent[]): void {
  const { x, y, h } = DROP;
  out.push(prism(x - 3, y - 3, 0, 6, 6, 0.5, "concrete"));
  for (let k = 0, z = 0.5; z < h; k++, z += 3) out.push(prism(x - 1.2, y - 1.2, z, 2.4, 2.4, Math.min(3, h - z), k % 2 ? "whitewash" : "signal"));
  out.push(prism(x - 1.5, y - 1.5, h, 3, 3, 2, "rust"), prism(x + 1 - 0.075, y + 1 - 0.075, h + 2, 0.15, 0.15, 3, "steel"));
  accents.push(spot(v3(x + 1, y + 1, h + 5.2), 0.5, "magenta")); // red light on the antenna tip: the palette has no red, magenta is the nearest

  // perimeter fence, gate on the east side between two posts
  const x0 = x - FENCE, x1 = x + FENCE, y0 = y - FENCE, y1 = y + FENCE, t = 0.15;
  const along = (xa: number, xb: number, ya: number): void => { out.push(prism(xa, ya, 0, xb - xa, t, 1, "steel")); }; // piece along x
  const down = (xa: number, ya: number, yb: number): void => { out.push(prism(xa, ya, 0, t, yb - ya, 1, "steel")); }; // piece along y
  along(x0, x, y0); along(x, x1, y0); // north
  along(x0, x, y1 - t); along(x, x1, y1 - t); // south
  down(x0, y0, y); down(x0, y, y1); // west
  down(x1 - t, y0, y - GATE); down(x1 - t, y + GATE, y1); // east, around the gap
  for (const gy of [y - GATE, y + GATE - 0.2]) out.push(prism(x1 - 0.2, gy, 0, 0.2, 0.2, 1.4, "steel")); // gate posts inside the gap

  out.push(prism(x + 3.2, y + 2.6, 0, 2, 2, 2.4, "whitewash")); // cabin beside the gate
  accents.push(sign(x + 3.4, x + 5, y + 4.62, 1.5, 2.2, "amber"));
}
