import { beforeAll, describe, expect, it } from "vitest";
import { v3 } from "../iso/geometry";
import { occluded } from "../iso/project";
import { bounds, type Bounds } from "../iso/solids";
import { inBuildRegion } from "../map/geo";
import { SEED } from "../map/seed";
import { HOTEL_LOT, LAND, axis, inCrossingPlaza, inPlazaMayor } from "../scenes/city-plan";
import { city } from "../scenes/city";
import { zoneRng } from "../scenes/world";
import { AVENUE_CAP, cameraFrame } from "./avenue-cap";
import { builtParcels, fixedParcel } from "./zoning";

/**
 * Issue #557, story criterion 1 (spec 2026-12-08-resume-avenidas-visibles-design.md §6.1): the far strip (v·W = 3.6 u) of each trio avenue is at least 90 % in view.
 * A ground sample is hidden when the camera ray of `occluded` crosses a solid's box. Samples hidden by an exception (spec §4: the hotel,
 * the fixed pieces, furniture, plinths) leave the denominator; the rest is visible when no capped parcel piece hides it.
 * Measured at #557: plaza avenue 100 % (1725), Diagonal Norte 100 % (199), Diagonal Sur 100 % (1152); before the cap 44.6 %, 93.0 %, 43.1 %.
 * The plinths count as exceptions through their bounding boxes, which on the diagonals reach over the road: without the 0.3 u solids the
 * figures are 100 %, 96.0 % (267 / 278) and 97.8 % (1495 / 1529). The Diagonal Norte passes before the cap too (the hotel hides most
 * of its strip), so only the unit tests of avenue-cap.test.ts guard that axis.
 */

interface Tally { kept: number; behindException: number; visible: number }

describe("the trio's far strip is in view (#557)", () => {
  const tally = new Map<string, Tally>();

  beforeAll(() => {
    const scene = city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3));
    const capped = new Set<number>();
    for (const { placed, piece, solidOffset } of scene.placed) {
      if (!placed.parcel || fixedParcel(placed.parcel)) continue;
      for (let i = 0; i < piece.solids.length; i++) capped.add(solidOffset + i);
    }
    const cappable: Bounds[] = [], others: Bounds[] = [];
    scene.solids.forEach((s, i) => (capped.has(i) ? cappable : others).push(bounds(s)));
    const yMax = Math.max(...builtParcels().flatMap((p) => p.poly.map((v) => v.y)));
    const inHotelLot = (x: number, y: number) => x >= HOTEL_LOT.x && x <= HOTEL_LOT.x + HOTEL_LOT.w && y >= HOTEL_LOT.y && y <= HOTEL_LOT.y + HOTEL_LOT.d;
    for (const id of AVENUE_CAP.axes) {
      const a = axis(id), { d, n, L } = cameraFrame(a), t: Tally = { kept: 0, behindException: 0, visible: 0 };
      for (let u = 0.5; u <= L; u += 1) for (const across of [0.5, 1.5, 2.5, 3.5]) {
        const x = a.from.x + u * d.x - n.x * (a.w / 2 - across), y = a.from.y + u * d.y - n.y * (a.w / 2 - across);
        if (!inBuildRegion(x, y) || y < LAND.y0 || inPlazaMayor(x, y) || inCrossingPlaza(x, y) || inHotelLot(x, y) || y > yMax) continue;
        t.kept++;
        const p = v3(x, y, 0);
        if (others.some((b) => occluded(p, b.min, b.max))) t.behindException++;
        else if (!cappable.some((b) => occluded(p, b.min, b.max))) t.visible++;
      }
      tally.set(id, t);
    }
  }, 120000);

  it.each(AVENUE_CAP.axes)("%s: at least 90 % of the far strip in view, over at least 100 samples", (id) => {
    const t = tally.get(id)!, denominator = t.kept - t.behindException;
    console.log(`${id}: ${t.visible} / ${denominator} visible (${((100 * t.visible) / denominator).toFixed(1)} %), ${t.behindException} of ${t.kept} behind an exception`);
    expect(denominator).toBeGreaterThanOrEqual(100);
    expect(t.visible / denominator).toBeGreaterThanOrEqual(0.9);
  });
});
