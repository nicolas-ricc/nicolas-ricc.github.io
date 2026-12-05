import { describe, expect, it } from "vitest";
import type { Vec2 } from "../iso/geometry";
import { polygonDistance } from "../kit/lettering";
import { PAN_REACH_SX, inCoverQuad, inPanReach } from "../map/geo";
import { SEED, createRng } from "../map/seed";
import { PLINTH_H } from "../scenes/city-pieces";
import { COASTAL_CUT_Y, CITY_BOUNDS, GRID_ORIGIN, BLOCK, LAND, PITCH, inCrossingPlaza, inPlazaMayor, onAxis, parcels } from "../scenes/city-plan";
import { GREEN_BELT } from "../scenes/sprawl-grid";
import { TRAIN_CLEAR } from "../scenes/station";
import { zoneRng } from "../scenes/world";
import { CATALOGUE, assign, builtParcels, fixedParcel, isStrip, neighborhoodOfParcel, northParcels } from "./zoning";

// #496: the city builds the strip a pan shows west of the cover; #539: it is zoned by rings like the core.
const world = () => assign(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1));
const dot = (p: Vec2): Vec2[] => [{ x: p.x - 0.05, y: p.y - 0.05 }, { x: p.x + 0.05, y: p.y - 0.05 }, { x: p.x + 0.05, y: p.y + 0.05 }, { x: p.x - 0.05, y: p.y + 0.05 }];
const cellCentres = (y0: number, y1: number): Vec2[] => {
  const out: Vec2[] = [];
  for (let j = -10; j < 30; j++) for (let i = -20; i < 10; i++) {
    const c = { x: GRID_ORIGIN.x + PITCH * i + BLOCK / 2, y: GRID_ORIGIN.y + PITCH * j + BLOCK / 2 };
    if (c.y >= y0 && c.y <= y1) out.push(c);
  }
  return out;
};

describe("the city builds the strip north of the coastal cut (#496)", () => {
  it("the strip comes after the core and lies outside the cover", () => {
    const ps = northParcels(), first = ps.findIndex(isStrip);
    expect(first).toBeGreaterThan(0);
    for (const [i, p] of ps.entries()) expect(isStrip(p), `${i}`).toBe(i >= first);
    for (const p of ps.filter(isStrip)) expect(inCoverQuad(p.c.x, p.c.y, 16 / 9, 30), `${p.cell.col},${p.cell.row}`).toBe(false);
    expect(ps.filter(isStrip).length).toBeGreaterThanOrEqual(20);
  });

  it("the city reaches the pan reach", () => {
    const built = [...builtParcels(), ...parcels(CITY_BOUNDS)];
    for (const c of cellCentres(176, 366)) {
      if (!inPanReach(c.x, c.y) || c.x - c.y < PAN_REACH_SX + 15 || c.x > LAND.x1 || c.y < Math.max(LAND.y0, GREEN_BELT.y1)) continue;
      if (onAxis(c.x, c.y) || inPlazaMayor(c.x, c.y) || inCrossingPlaza(c.x, c.y)) continue;
      expect(built.some((p) => polygonDistance(p.poly, dot(c)) <= 20), `${c.x},${c.y}`).toBe(true);
    }
  });

  it("a strip parcel draws only from its own stream", () => {
    const strip = (xs: ReturnType<typeof world>) => xs.filter((p) => p.parcel && isStrip(p.parcel)).map((p) => `${p.parcel!.cell.col},${p.parcel!.cell.row} ${p.recipe} ${p.tone}`);
    const a = strip(world()), b = strip(assign(zoneRng(SEED, "cv"), createRng(99)));
    expect(a.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
  });

  it("the lab cut still works: it drops the strip", () => {
    const cut = assign(createRng(1), createRng(2), -60);
    expect(cut.some((p) => p.parcel && p.parcel.c.y < COASTAL_CUT_Y && isStrip(p.parcel))).toBe(false); // #540: the north strip (the south's `isStrip` parcels are the cut's own)
  });
});

describe("the strip is zoned like the core (#539)", () => {
  const strip = builtParcels().filter(isStrip);

  it("strip lots respect trainCap", () => {
    const placed = world().filter((p) => p.parcel && isStrip(p.parcel) && p.parcel.rect.y > TRAIN_CLEAR.y1);
    expect(placed.length).toBeGreaterThan(0);
    for (const p of placed) expect(p.lot.maxH, `${p.parcel!.cell.col},${p.parcel!.cell.row}`).toBeLessThanOrEqual((p.parcel!.rect.y - 134.5) / 1.4 - PLINTH_H);
  });

  it("strip parcels take neighborhoodOfParcel; bajo ones build scatterHouses, the rest their catalogue", () => {
    const placed = world().filter((p) => p.parcel && isStrip(p.parcel));
    expect(placed.length).toBeGreaterThan(0);
    for (const p of placed) {
      expect(p.neighborhood).toBe(neighborhoodOfParcel(p.parcel!));
      if (p.neighborhood === "bajo") expect(p.recipe).toBe("scatterHouses");
      else expect(CATALOGUE[p.neighborhood].recipes.map((r) => r.name)).toContain(p.recipe);
    }
  });

  it("no strip parcel is bars, civic or fixed", () => {
    for (const p of strip) { expect(fixedParcel(p)).toBeUndefined(); expect(["bars", "civic"]).not.toContain(neighborhoodOfParcel(p)); }
  });
});
