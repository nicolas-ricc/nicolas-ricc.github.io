import { beforeAll, describe, expect, it } from "vitest";
import type { FixedLight } from "../city/lights";
import { cars } from "../city/fixed";
import { streets } from "../city/streets";
import { builtParcels, isHotelLot, neighborhoodOfParcel } from "../city/zoning";
import { fingerprint } from "../iso/fingerprint";
import { bounds, type Solid } from "../iso/solids";
import { SEED, createRng } from "../map/seed";
import { city, PLINTH_H, type CityScene } from "./city";
import { COASTAL_CUT_Y, PLAN_BOUNDS, parcels, type Parcel } from "./city-plan";
import { isSouthCore, southParcels, techBlocks } from "./sprawl-grid";
import { tech, type TechScene } from "./tech";
import * as techZoning from "./tech-zoning";
import { ARENA, AUDITORIUM, PLAZAS } from "./tech-zoning";
import { world, zoneRng } from "./world";

// Acceptance criteria of #540: the south of the coastal cut goes to the city; tech keeps the arena, the auditorium, two plazas and the waterfront.
const TECH_CELLS = [ARENA, AUDITORIUM, ...PLAZAS];
const techKeeps = (p: Parcel): boolean => TECH_CELLS.some((c) => c.col === p.cell.col && c.row === p.cell.row);
const cellKey = (p: Parcel): string => `${p.cell.col},${p.cell.row}`;
const worldCity = (west = -Infinity): CityScene => city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3), { west });

describe("the south of the cut goes to the city (#540)", () => {
  let s: CityScene, t: TechScene, placedBy: Map<Parcel, CityScene["placed"][number]>;
  beforeAll(() => {
    s = worldCity();
    t = tech(zoneRng(SEED, "cv", 2));
    placedBy = new Map(s.placed.filter((q) => q.placed.parcel).map((q) => [q.placed.parcel!, q]));
  }, 120000);

  it("tech-zoning exports TECH_CELLS = arena, auditorium and the two plazas", () => {
    expect((techZoning as Record<string, unknown>).TECH_CELLS).toEqual(TECH_CELLS);
  });

  it("the north does not move: city solids north of the cut and the placed north parcels are those of the base branch", () => {
    // recorded on feature/507-anillos-plaza 6b4d5af (before #540): 2 313 solids north of the cut, 128 placed parcels with c.y < 378
    const north = s.solids.filter((x) => bounds(x).max.y < COASTAL_CUT_Y);
    const placed = s.placed.filter((q) => q.placed.parcel && q.placed.parcel.c.y < COASTAL_CUT_Y).map((q) => [q.placed.parcel!.cell.col, q.placed.parcel!.cell.row, q.placed.recipe, q.placed.neighborhood, q.placed.lot]);
    // #556: both pins re-recorded on agent/556-trio-18u: the 18 u trio runs north of the cut. Was [2313, "04606d6e"] and [128, "3c7eec6a"].
    expect([north.length, fingerprint(north)]).toEqual([2141, "85a89f38"]); // #557: re-recorded: the trio's camera side takes the avenue cap (bands scaled). Was [2234, "1bc475cf"].
    expect([placed.length, fingerprint(placed as unknown as Solid[])]).toEqual([123, "211fc0b0"]); // #557: re-recorded: the trio's camera side takes the avenue cap (bands scaled). Was [123, "dc0f95eb"].
  });

  it("the lab cut: the north of city(…, { west: -60 }) does not move either", () => {
    const north = worldCity(-60).solids.filter((x) => bounds(x).max.y < COASTAL_CUT_Y);
    expect([north.length, fingerprint(north)]).toEqual([1363, "1a124b07"]); // recorded on 6b4d5af; #556: re-recorded on agent/556-trio-18u: the trio runs north of the cut. Was [1492, "7e4c704c"]. #557: re-recorded: the trio's camera side takes the avenue cap (bands scaled). Was [1413, "03e22d31"].
  }, 120000);

  it("builtParcels(west) holds the south parcels east of west but the tech cells", () => {
    const south = southParcels();
    expect(builtParcels().filter((p) => p.c.y > COASTAL_CUT_Y)).toEqual(south.filter((p) => !techKeeps(p)));
    const cut = builtParcels(-60);
    expect(cut.filter((p) => p.c.y > COASTAL_CUT_Y)).toEqual(south.filter((p) => p.c.x > -60 && !techKeeps(p)));
    expect(cut.every((p) => p.c.x > -60)).toBe(true);
  });

  it("no parcel unbuilt or double: each one has a city piece xor a tech base on a tech cell", () => {
    const north = parcels(PLAN_BOUNDS).filter((p) => p.c.y < COASTAL_CUT_Y && !isHotelLot(p));
    const techPolys = new Set([...t.solids, ...t.ground].filter((x): x is Solid & { kind: "poly" } => x.kind === "poly").map((x) => JSON.stringify(x.footprint)));
    let cityN = 0, techN = 0;
    for (const p of [...north, ...southParcels()]) {
      const inCity = placedBy.has(p), techBase = techPolys.has(JSON.stringify(p.poly));
      if (techKeeps(p)) { expect([inCity, techBase], `${cellKey(p)} tech cell`).toEqual([false, true]); techN++; }
      else { expect([inCity, techBase], `${cellKey(p)} city parcel`).toEqual([true, false]); cityN++; }
    }
    expect(techN).toBe(4);
    expect(cityN).toBeGreaterThan(128 + 100);
  });

  it("one animator per window: tech has no homes, every city window belongs to a placed piece", () => {
    expect(t.homes).toEqual([]);
    expect(s.lights.windows.length).toBeGreaterThan(0);
    for (const w of s.lights.windows) expect(s.placed[w.owner]?.piece.windows).toContain(w.window);
    // the south windows are the city's: some lit window stands south of the cut
    expect(s.lights.windows.some((w) => w.window.pts.every((q) => q.y > COASTAL_CUT_Y))).toBe(true);
  });

  it("the south follows the rings: every non-tech south parcel has its ring neighborhood; a core moderno piece rises above 34", () => {
    const top = (q: CityScene["placed"][number]) => Math.max(...q.piece.solids.map((x) => bounds(x).max.z)) - q.placed.lot.z;
    for (const p of southParcels().filter((q) => !techKeeps(q))) expect(placedBy.get(p)?.placed.neighborhood, cellKey(p)).toBe(neighborhoodOfParcel(p));
    const tall = southParcels().filter((p) => isSouthCore(p) && !techKeeps(p) && placedBy.get(p)?.placed.neighborhood === "moderno" && placedBy.get(p)!.piece.solids.length > 0 && top(placedBy.get(p)!) > 34);
    expect(tall.length).toBeGreaterThanOrEqual(1);
  });

  // the rest of the city is bounded by city.test.ts «nothing but the hotel's own solids exceeds 21, except banded west-bank parcels (50 + PLINTH_H)» and office-heights.test.ts
  it("no piece on a south parcel rises above 50 + PLINTH_H", () => {
    for (const q of s.placed) if (q.placed.parcel && q.placed.parcel.c.y > COASTAL_CUT_Y) for (const x of q.piece.solids) expect(bounds(x).max.z, cellKey(q.placed.parcel)).toBeLessThanOrEqual(50 + PLINTH_H + 1e-9);
  });

  it("no city car or street post south of the cut", () => {
    const carSolids: Solid[] = [];
    cars(carSolids, createRng(11));
    expect(carSolids.length).toBeGreaterThan(0);
    for (const x of carSolids) expect(bounds(x).max.y).toBeLessThanOrEqual(COASTAL_CUT_Y);
    const ground: Solid[] = [], solids: Solid[] = [], lights: FixedLight[] = [];
    streets(ground, solids, lights);
    for (const x of solids) expect(bounds(x).max.y, JSON.stringify(bounds(x))).toBeLessThanOrEqual(COASTAL_CUT_Y);
    expect(lights.length).toBeGreaterThan(0);
    for (const f of lights) expect(f.at.y, JSON.stringify(f.at)).toBeLessThanOrEqual(COASTAL_CUT_Y);
  });

  it("the zoned world (the lab, no bleed) builds nothing of the city south of the cut", () => {
    const c = world(SEED, { zones: ["portfolio", "cv"] }).city!;
    for (const x of c.solids) expect(bounds(x).max.y, JSON.stringify(bounds(x))).toBeLessThanOrEqual(COASTAL_CUT_Y + 1);
    expect(c.placed.some((q) => q.placed.parcel && q.placed.parcel.c.y > COASTAL_CUT_Y)).toBe(false);
  }, 120000);

  it("tech builds only its cells: techBlocks() are the four TECH_CELLS", () => {
    expect(techBlocks().map((b) => cellKey(b.parcel!)).sort()).toEqual(TECH_CELLS.map((c) => `${c.col},${c.row}`).sort());
  });
});
