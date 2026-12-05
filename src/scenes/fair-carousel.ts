/** The fair's carousel (#517): striped roof over a festooned skirt, horses on poles, benches, access handrails, operator booth and a pennant. */
import type { Accent } from "../iso/accent";
import type { Vec2 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Material } from "../map/palette-iso";
import { cone, cyl, dot, prism, rotBox } from "./fair-kit";

export const CAROUSEL = { x: 194, y: -86 } as const;

const SIDES = 12, ROOF_Z = 3.6, SKIRT_R = 7, HORSE_MATS: readonly Material[] = ["livery", "safety", "whitewash"];
const ang = (k: number): number => (2 * Math.PI * k) / SIDES + Math.PI / SIDES; // start angle of the engine's `regular` polygon

export function carousel(out: Solid[], accents: Accent[]): void {
  const { x, y } = CAROUSEL, at = (r: number, a: number): Vec2 => ({ x: x + r * Math.cos(a), y: y + r * Math.sin(a) });
  out.push(cyl(x, y, 0, 7.6, 0.3, "concrete", 16), cyl(x, y, 0, 7, 0.6, "deck", 16));

  // west access: two handrails, each with an outer post on the ground and an inner post on the platform
  for (const ry of [y - 1.4, y + 1.4]) {
    out.push(prism(x - 7.8, ry - 0.06, 1.1, 1.62, 0.12, 0.12, "steel"));
    out.push(prism(x - 7.8, ry - 0.06, 0, 0.12, 0.12, 1.1, "steel"), prism(x - 6.3, ry - 0.06, 0.6, 0.12, 0.12, 0.5, "steel"));
  }

  for (let k = 0; k < SIDES; k++) {
    const a = ang(k), p = at(5, a);
    out.push(cyl(p.x, p.y, 0.6, 0.15, ROOF_Z - 0.6, "steel", 6));
    out.push(rotBox(p.x, p.y, 1, 0.5, a + Math.PI / 2, 1.3, 0.7, HORSE_MATS[k % 3]!));
  }
  for (const a of [0, Math.PI]) { const p = at(3, a); out.push(rotBox(p.x, p.y, 1.6, 0.6, a + Math.PI / 2, 0.6, 0.5, "copper")); }
  out.push(cyl(x, y, 0.6, 1, ROOF_Z - 0.6, "whitewash", 8));

  // roof with alternating gores; below each gore a skirt plate of the opposite colour, one bulb at each vertex and one at each plate's middle
  out.push({ kind: "cone", at: { x, y, z: ROOF_Z }, r: 7, h: 3, mat: "signal", alt: "whitewash", sides: SIDES });
  for (let k = 0; k < SIDES; k++) {
    const a = at(SKIRT_R, ang(k)), b = at(SKIRT_R, ang(k + 1)), m = ang(k) + Math.PI / SIDES, n = { x: Math.cos(m) * 0.1, y: Math.sin(m) * 0.1 }; // n: 0.1 inward thickness
    out.push({ kind: "poly", footprint: [a, b, { x: b.x - n.x, y: b.y - n.y }, { x: a.x - n.x, y: a.y - n.y }], z: ROOF_Z - 0.6, h: 0.6, mat: k % 2 ? "signal" : "whitewash" });
    const v = at(7.05, ang(k)), mid = at(6.85, m);
    accents.push(dot(v.x, v.y, ROOF_Z - 0.6, 0.3, "amber"), dot(mid.x, mid.y, ROOF_Z - 0.4, 0.3, "amber"));
  }

  // finial, mast and pennant
  out.push(cone(x, y, 6.6, 1.2, 1.5, "copper", 8), prism(x - 0.075, y - 0.075, 8.1, 0.15, 0.15, 2, "steel"));
  out.push({ kind: "poly", footprint: [{ x: x + 0.075, y: y - 0.03 }, { x: x + 1.275, y: y - 0.03 }, { x: x + 1.275, y: y + 0.03 }, { x: x + 0.075, y: y + 0.03 }], z: 9.3, h: 0.7, mat: "signal" });

  out.push(prism(x - 7.8, y + 6.3, 0, 1.5, 1.5, 2, "whitewash")); // operator booth, in the lot's SW corner
}
