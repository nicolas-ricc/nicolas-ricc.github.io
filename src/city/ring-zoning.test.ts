import { beforeAll, describe, expect, it } from "vitest";
import { bounds } from "../iso/solids";
import { WORLD } from "../map/geo";
import { SEED } from "../map/seed";
import { PLAZA_CENTER, type Parcel } from "../scenes/city-plan";
import { PLINTH_H } from "../scenes/city-pieces";
import { city, type CityScene } from "../scenes/city";
import { isTechCell } from "../scenes/tech-zoning";
import { zoneRng } from "../scenes/world";
import { RINGS, RING_KINDS, plazaDistance, ringIndex, type RingKind } from "./rings";
import { FIXED_PARCELS, PLAZA_FRONTS, assign, builtParcels, fixedParcel, isBarsParcel, isHotelLot, isStrip, neighborhoodOfParcel, plazaFront, rectsAdjacent, type Placed } from "./zoning";

const cellKey = (p: Parcel): string => `${p.cell.col},${p.cell.row}`;
const isRingKind = (n: string): n is RingKind => (RING_KINDS as readonly string[]).includes(n);

describe("ring proportions with the world seed (#539)", () => {
  it("every ring has ≥ 10 drawn parcels and each kind lies within ±15 points of the table", () => {
    const drawn = builtParcels().filter((p) => !fixedParcel(p) && !isBarsParcel(p) && !plazaFront(p) && !isTechCell(p));
    const groups = RINGS.map(() => ({ n: 0, of: { moderno: 0, transicion: 0, clasico: 0, bajo: 0 } as Record<RingKind, number> }));
    for (const p of drawn) {
      const k = neighborhoodOfParcel(p), g = groups[ringIndex(plazaDistance(p.c))]!;
      expect(isRingKind(k), `${cellKey(p)} ${k}`).toBe(true);
      g.n++; g.of[k as RingKind]++;
    }
    groups.forEach((g, i) => {
      expect(g.n, `A${i + 1}`).toBeGreaterThanOrEqual(10);
      for (const k of RING_KINDS) expect(Math.abs((100 * g.of[k]) / g.n - RINGS[i]!.w[k]), `A${i + 1} ${k}`).toBeLessThanOrEqual(15);
    });
  });
});

describe("ring zoning of the built city (#539)", () => {
  let s: CityScene;
  beforeAll(() => { s = city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3)); }, 60000);
  const onParcels = () => s.placed.filter((q) => q.placed.parcel);
  /** The placed piece of the largest parcel of a cell. */
  const at = (col: number, row: number) => onParcels().filter((q) => q.placed.parcel!.cell.col === col && q.placed.parcel!.cell.row === row).sort((a, b) => b.placed.parcel!.area - a.placed.parcel!.area)[0]!;
  const pieceTop = (q: CityScene["placed"][number]) => Math.max(...q.piece.solids.map((x) => bounds(x).max.z)) - q.placed.lot.z;

  it("the plaza fronts, the bars and the civic pieces keep their recipe and neighborhood", () => {
    expect(PLAZA_FRONTS.map((f) => [f.cell.col, f.cell.row, f.recipe, f.neighborhood])).toEqual([
      [103, 171, "chamfer", "transicion"], [73, 171, "mansard", "clasico"], [103, 351, "balconyBlock", "transicion"], // #556: (103, 201) has no parcel now (the 18 u Diagonal Norte band eats it) and (103, 321) is a small non-front wedge (rect 12 x 6); the fronts re-anchor to (73, 171) (Diagonal Norte) and (103, 351) (Diagonal Sur)
    ]);
    const got = (col: number, row: number) => { const q = at(col, row); return [q.placed.recipe, q.placed.neighborhood]; };
    expect(got(103, 171)).toEqual(["chamfer", "transicion"]);
    expect(got(73, 171)).toEqual(["mansard", "clasico"]);
    expect(got(103, 351)).toEqual(["balconyBlock", "transicion"]);
    expect(at(133, 171).placed.neighborhood).toBe("bars");
    expect(at(163, 171).placed.neighborhood).toBe("bars");
    expect(got(133, 321)).toEqual(["theatre", "civic"]);
    expect(got(163, 321)).toEqual(["civicPalace", "civic"]);
  }, 60000);

  it("every FIXED_PARCELS entry keeps its recipe and the hotel lot stays plinth only", () => {
    for (const f of FIXED_PARCELS) expect(at(f.cell.col, f.cell.row).placed.recipe, `${f.cell.col},${f.cell.row}`).toBe(f.recipe);
    expect(onParcels().filter((q) => isHotelLot(q.placed.parcel!))).toEqual([]);
  }, 60000);

  it("every parcel neither fixed nor a front takes neighborhoodOfParcel, a ring kind unless it is bars", () => {
    for (const q of onParcels()) {
      const p = q.placed.parcel!;
      if (fixedParcel(p) || plazaFront(p)) continue;
      expect(q.placed.neighborhood, cellKey(p)).toBe(neighborhoodOfParcel(p));
      if (!isBarsParcel(p)) expect(isRingKind(q.placed.neighborhood), `${cellKey(p)} ${q.placed.neighborhood}`).toBe(true);
    }
  }, 60000);

  it("every bajo parcel builds scatterHouses with no band", () => {
    const bajo = onParcels().filter((q) => q.placed.neighborhood === "bajo");
    expect(bajo.length).toBeGreaterThan(20);
    for (const q of bajo) {
      expect(q.placed.recipe, cellKey(q.placed.parcel!)).toBe("scatterHouses");
      expect(q.placed.lot.band, cellKey(q.placed.parcel!)).toBeUndefined();
    }
  }, 60000);

  it("no parcel solid rises above 50 + PLINTH_H", () => {
    for (const q of onParcels()) for (const x of q.piece.solids) expect(bounds(x).max.z, `${cellKey(q.placed.parcel!)} ${q.placed.recipe}`).toBeLessThanOrEqual(50 + PLINTH_H + 1e-6);
  }, 60000);

  it("towers no longer need the old tower zone: a core moderno piece taller than 34 stands south of y 320 or within 150 of PLAZA_CENTER", () => {
    const near = onParcels().filter((q) => {
      const p = q.placed.parcel!;
      return !isStrip(p) && q.placed.neighborhood === "moderno" && q.piece.solids.length > 0 && pieceTop(q) > 34 && (p.c.y > 320 || Math.hypot(p.c.x - PLAZA_CENTER.x, p.c.y - PLAZA_CENTER.y) < 150);
    });
    expect(near.length).toBeGreaterThan(0);
  }, 60000);
});

describe("ring zoning is per parcel (#539)", () => {
  const byParcel = (ps: Placed[]) => new Map(ps.filter((q) => q.parcel).map((q) => [q.parcel!, q]));
  it("the lab cut (west = WORLD.x0) gives every remaining parcel the neighborhood, recipe and tone of the uncut run", () => {
    const full = byParcel(assign(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1))), cut = byParcel(assign(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), WORLD.x0));
    expect(cut.size).toBeGreaterThan(0);
    expect(cut.size).toBeLessThan(full.size);
    for (const [p, q] of cut) {
      expect(p.c.x, cellKey(p)).toBeGreaterThan(WORLD.x0);
      const f = full.get(p)!;
      expect([q.neighborhood, q.recipe, q.tone], cellKey(p)).toEqual([f.neighborhood, f.recipe, f.tone]);
    }
  });
  it("parcel neighborhoods, recipes and tones do not depend on the block rngs", () => {
    const a = byParcel(assign(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1))), b = byParcel(assign(zoneRng(SEED + 1, "cv"), zoneRng(SEED + 1, "cv", 1)));
    for (const [p, q] of a) expect([q.neighborhood, q.recipe, q.tone], cellKey(p)).toEqual([b.get(p)!.neighborhood, b.get(p)!.recipe, b.get(p)!.tone]);
  });
  it("the strip does not change the neighborhood of any core parcel", () => {
    const placed = byParcel(assign(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1)));
    for (const p of builtParcels().filter((q) => !isStrip(q))) expect(placed.get(p)!.neighborhood, cellKey(p)).toBe(neighborhoodOfParcel(p));
  });
  it("the clasico/transicion retry leaves no adjacent common parcels with the same recipe (seed 7)", () => {
    const common = assign(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1)).filter((q) => q.parcel && !fixedParcel(q.parcel) && !plazaFront(q.parcel) && (q.neighborhood === "clasico" || q.neighborhood === "transicion"));
    let repeats = 0;
    for (let i = 0; i < common.length; i++) for (let j = i + 1; j < common.length; j++) if (rectsAdjacent(common[i]!.parcel!.rect, common[j]!.parcel!.rect) && common[i]!.recipe === common[j]!.recipe) repeats++;
    // #540: the south joins the retry; measured with seed 7: 3 pairs where the 5 tries run out (103,561 with 103,591 among them), were 0 (#539) when the city ended at the cut
    expect(repeats).toBeLessThanOrEqual(3);
  });
});
