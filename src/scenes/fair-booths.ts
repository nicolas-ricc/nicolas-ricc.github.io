import type { Accent } from "../iso/accent";
import { chair, foodTruck, garland, place, table } from "../kit/props";
import { v3, type Vec2 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Material } from "../map/palette-iso";
import type { Rng } from "../map/seed";
import { cone, cyl, dot, prism, sign } from "./fair-kit";

/** Food-truck court at the entrance, south of the arcade: poles at the corners and the middle are centers, 0.65 u outside the box. */
export const FOOD_COURT = { x0: 116, x1: 176, y0: -50, y1: -44 } as const;

export type BoothType = "food" | "foodTruck" | "shooting" | "cottonCandy" | "fortune" | "tickets" | "rings" | "popcorn";
export const BOOTH_TYPES: readonly BoothType[] = ["food", "foodTruck", "shooting", "cottonCandy", "fortune", "tickets", "rings", "popcorn"];
export const BOOTH_WEIGHTS: Readonly<Record<BoothType, number>> = { food: 30, foodTruck: 20, shooting: 15, cottonCandy: 10, fortune: 10, tickets: 10, rings: 5, popcorn: 10 };
/** Types every row must hold (the spec's shooting gallery and popcorn cart have to be visible for any seed), in the order they are enforced. */
export const MUST_HAVE: readonly BoothType[] = ["shooting", "popcorn"];
export const BOOTH_TONES: readonly Material[] = ["whitewash", "rust", "copper"];
export const TRUCK_TONES: readonly Material[] = ["signal", "copper", "whitewash", "rust", "livery"];

/**
 * One type per slot: weighted draw; a repeat of the previous one is redrawn up to 5 times, then the next in the catalog. Then each `MUST_HAVE` type
 * absent from the row replaces the last occurrence of the most frequent other type (ties: catalog order); no extra rng draw, and no neighbour repeats
 * (the missing type was nowhere). A row too short to hold them simply lacks them.
 */
export function boothTypes(rng: Rng, n: number): BoothType[] {
  const total = BOOTH_TYPES.reduce((a, t) => a + BOOTH_WEIGHTS[t], 0);
  const draw = (): BoothType => { let r = rng.next() * total; for (const t of BOOTH_TYPES) { r -= BOOTH_WEIGHTS[t]; if (r < 0) return t; } return BOOTH_TYPES[BOOTH_TYPES.length - 1]!; };
  const out: BoothType[] = [];
  for (let i = 0; i < n; i++) {
    let t = draw();
    for (let tries = 0; tries < 5 && t === out[i - 1]; tries++) t = draw();
    if (t === out[i - 1]) t = BOOTH_TYPES[(BOOTH_TYPES.indexOf(t) + 1) % BOOTH_TYPES.length]!;
    out.push(t);
  }
  for (const m of MUST_HAVE) {
    if (out.includes(m)) continue;
    let best: BoothType | null = null, bestN = 0;
    for (const t of BOOTH_TYPES) {
      if (MUST_HAVE.includes(t)) continue;
      const c = out.filter((x) => x === t).length;
      if (c > bestN) { best = t; bestN = c; }
    }
    if (best) out[out.lastIndexOf(best)] = m;
  }
  return out;
}

/** Row of varied booths along the shore. `types` (one per slot) replaces the draw; the tones always come from `rng`. */
export function boothRow(out: Solid[], accents: Accent[], rng: Rng, slots: readonly Vec2[], types: BoothType[] = boothTypes(rng, slots.length)): void {
  if (types.length !== slots.length) throw new Error(`boothRow: ${types.length} types for ${slots.length} slots`);
  slots.forEach(({ x, y }, k) => {
    const type = types[k]!, cx = x + 2, cy = y + 1.5;
    // south face where the sign hangs, its half width and height band
    let face = y + 3, signX = cx, half = 1.2, z0 = 1.2, z1 = 2;
    switch (type) {
      case "food": {
        out.push(prism(x, y, 0, 4, 3, 2.8, rng.pick(BOOTH_TONES), { roof: "gable" }));
        const first = rng.chance(0.5);
        for (let i = 0; i < 2; i++) out.push({ kind: "ramp", at: v3(x + i * 2, y + 3, 1.8), w: 2, d: 0.8, h: 0.4, mat: (i === 0) === first ? "signal" : "whitewash", dir: "s" });
        z0 = 1; z1 = 1.7; // under the awning (z 1.8)
        break;
      }
      case "foodTruck": {
        const t = foodTruck(v3(x + 1, y - 1, 0), rng.pick(TRUCK_TONES), "e");
        out.push(...t.solids); accents.push(...t.accents); face = y + 4; signX = x + 2.1; half = 1;
        break;
      }
      case "shooting": // rust stall 4×3×2.6 open to the east: back (west) wall, north and south walls, roof; prizes hanging under the roof
        out.push(prism(x, y, 0, 4, 0.3, 2.6, "rust"), prism(x, y + 2.7, 0, 4, 0.3, 2.6, "rust"), prism(x, y + 0.3, 0, 0.3, 2.4, 2.6, "rust"), prism(x, y, 2.6, 4, 3, 0.2, "rust"));
        for (let i = 0; i < 4; i++) out.push(prism(x + 0.9 + i * 0.75, y + 1.3, 2.2, 0.4, 0.4, 0.4, i % 2 === 0 ? "safety" : "whitewash"));
        break;
      case "cottonCandy":
        out.push(cyl(cx, cy, 0, 1.5, 2.5, "whitewash"), cone(cx, cy, 2.5, 1.8, 1, "signal"));
        break;
      case "fortune":
        out.push(cyl(cx, cy, 0, 2, 1.5, "copper"), cone(cx, cy, 1.5, 2, 3.5, "copper")); face = cy + 2; z0 = 0.4; z1 = 1.2; // sign on the drum
        accents.push(dot(cx, cy, 5.2, 0.4, "magenta")); // the tent's tip
        break;
      case "tickets":
        out.push(prism(x + 1, y + 0.5, 0, 2, 2, 2.8, rng.pick(BOOTH_TONES), { roof: "gable" })); face = y + 2.5; half = 0.8;
        break;
      case "rings":
        out.push(prism(x, y, 0, 4, 3, 0.8, "deck"));
        for (let i = 0; i < 6; i++) out.push(cyl(x + 0.5 + i * 0.6, y + 0.8, 0.8, 0.15, 0.8, "steel"));
        for (let i = 0; i < 3; i++) out.push(cyl(x + 0.8 + i * 1.2, y + 1.9, 0.8, 0.5, 0.3, "rust"));
        z0 = 0.1; z1 = 0.7; // on the table's south face
        break;
    }
    accents.push(sign(signX - half, signX + half, face + 0.02, z0, z1, "amber"));
    accents.push(dot(signX, face + 0.2, z1 + 0.9, 0.4, k % 3 === 2 ? "magenta" : "cyan"));
  });
}

/** Food-truck court: five trucks facing south, 8 tables with 2 chairs each, three poles with a bulb garland at z 3. */
export function foodCourt(out: Solid[], accents: Accent[]): void {
  TRUCK_TONES.forEach((mat, k) => place(out, accents, foodTruck(v3(118 + 12 * k, -50, 0), mat, "s")));
  for (let k = 0; k < 8; k++) {
    const x = 119 + 7.5 * k;
    out.push(...table(v3(x, -46.5, 0)), ...chair(v3(x - 0.7, -46.25, 0)), ...chair(v3(x + 1.2, -46.25, 0)));
  }
  const poles = [v3(116, -50.5, 3), v3(146, -44.5, 3), v3(176, -50.5, 3)];
  for (const p of poles) out.push(prism(p.x - 0.15, p.y - 0.15, 0, 0.3, 0.3, 3, "steel"));
  accents.push(...garland(poles));
}
