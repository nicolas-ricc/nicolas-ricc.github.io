import type { Accent } from "../iso/accent";
import { chair, foodTruck, garland, patioTree, place, table } from "../kit/props";
import { v3, type Vec2 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { Material } from "../map/palette-iso";
import type { Rng } from "../map/seed";
import { cone, cyl, dot, prism } from "./fair-kit";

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

/**
 * Row of booths along the shore, facing east (the boardwalk): casilla 3 × 4 × 2.6, deck counter in front, awning of 4 inclined stripes
 * (the booth's colour, `signal` or `livery` by slot parity, alternating with `whitewash`), a safety sign on the lip and 3 bulbs; each type adds
 * its accessories. `types` (one per slot) replaces the draw; the tones always come from `rng`.
 */
export function boothRow(out: Solid[], accents: Accent[], rng: Rng, slots: readonly Vec2[], types: BoothType[] = boothTypes(rng, slots.length)): void {
  if (types.length !== slots.length) throw new Error(`boothRow: ${types.length} types for ${slots.length} slots`);
  const stripes = (x: number, y: number, z: number, w: number, d: number, h: number, a: Material, b: Material): Solid[] =>
    [0, 1, 2, 3].map((j) => ({ kind: "ramp", at: v3(x, y + d * j, z), w, d, h, mat: j % 2 === 0 ? a : b, dir: "e" }));
  const bulbs = ["amber", "cyan", "magenta"] as const;
  slots.forEach(({ x, y }, k) => {
    const type = types[k]!;
    const body = (): Solid => prism(x, y, 0, 3, 4, 2.6, rng.pick(BOOTH_TONES));
    if (type === "foodTruck") {
      const t = foodTruck(v3(x + 0.8, y, 0), rng.pick(TRUCK_TONES), "e");
      out.push(...t.solids.filter((s) => s.mat !== "awning"));
    } else if (type === "popcorn") {
      out.push(prism(x, y, 0, 3, 2, 2.6, rng.pick(BOOTH_TONES)), prism(x + 0.8, y + 2.3, 0.4, 1.4, 1.4, 0.4, "signal"), prism(x + 1, y + 2.5, 0.8, 1, 1, 1.2, "glass"),
        ...stripes(x + 0.8, y + 2.3, 2, 1.4, 0.35, 0.2, "signal", "whitewash"));
      for (const a of [0, 1]) for (const b of [0, 1]) out.push(cyl(x + 1 + a, y + 2.5 + b, 0, 0.2, 0.4, "steel", 6));
    } else out.push(body());
    out.push(prism(x + 3, y, 0, 0.8, 4, 1, "deck"), ...stripes(x + 3, y, 2.2, 0.9, 1, 0.4, k % 2 === 0 ? "signal" : "livery", "whitewash"), prism(x + 3.9, y + 0.5, 2.2, 0.1, 3, 0.6, "safety"));
    for (let i = 0; i < 3; i++) accents.push(dot(x + 3.8, y + 0.5 + 1.5 * i, 2.95, 0.2, bulbs[(k + i) % 3]!));
    switch (type) {
      case "food":
        out.push(prism(x + 3.1, y + 0.8, 1, 0.6, 1.6, 0.1, "steel"), prism(x + 3.05, y + 0.7, 1.8, 0.7, 1.8, 0.3, "steel"));
        break;
      case "shooting": // target on the roof, prizes under the awning
        out.push(cyl(x + 1.5, y + 2, 2.6, 1.2, 0.05, "signal", 12), cyl(x + 1.5, y + 2, 2.65, 0.8, 0.05, "whitewash", 12), cyl(x + 1.5, y + 2, 2.7, 0.4, 0.05, "signal", 12));
        for (let i = 0; i < 4; i++) out.push(prism(x + 3.2, y + 0.4 + 0.9 * i, 1.6, 0.4, 0.4, 0.4, (["signal", "livery", "safety", "whitewash"] as const)[i]!));
        break;
      case "rings":
        for (let i = 0; i < 6; i++) out.push(cyl(x + 3.4, y + 0.5 + 0.6 * i, 1, 0.15, 0.6, "glass", 6));
        break;
      case "fortune":
        out.push(cone(x + 1.5, y + 2, 2.6, 1.5, 1.6, "copper"), { kind: "dome", at: v3(x + 3.4, y + 2, 1), r: 0.3, h: 0.3, mat: "glass" });
        break;
      case "cottonCandy":
        out.push(cone(x + 1.5, y + 2, 2.6, 1, 1, "signal"), cyl(x + 3.4, y + 2, 1, 0.35, 0.3, "steel"));
        break;
      case "tickets": // window with a grille on the body's east face
        out.push(prism(x + 3, y + 1, 1, 0.05, 2, 1.2, "glass"));
        for (let i = 0; i < 4; i++) out.push(prism(x + 3.05, y + 1.2 + 0.5 * i, 1, 0.08, 0.08, 1.2, "steel"));
        break;
    }
  });
}

/** Food-truck court: two trucks facing south at the ends, 4 tables with 4 chairs each, 2 patio trees, three poles with a bulb garland at z 3. */
export function foodCourt(out: Solid[], accents: Accent[]): void {
  [117, 170].forEach((x, k) => place(out, accents, foodTruck(v3(x, -50, 0), TRUCK_TONES[k]!, "s")));
  for (const tx of [126, 134, 158, 166]) {
    const ty = -47.5;
    out.push(...table(v3(tx, ty, 0)));
    for (const [cx, cy] of [[tx + 0.25, ty - 0.7], [tx + 0.25, ty + 1.2], [tx - 0.7, ty + 0.25], [tx + 1.2, ty + 0.25]] as const) out.push(...chair(v3(cx, cy, 0)));
  }
  for (const x of [141, 151]) out.push(...patioTree(v3(x, -47, 0)));
  const poles = [v3(116, -50.5, 3), v3(146, -44.5, 3), v3(176, -50.5, 3)];
  for (const p of poles) out.push(prism(p.x - 0.15, p.y - 0.15, 0, 0.3, 0.3, 3, "steel"));
  accents.push(...garland(poles));
}
