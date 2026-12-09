import { describe, expect, it } from "vitest";
import { ESTUARY_Y0, HEADLAND, HEADLAND_SHIFT, MOUTH_Y, RIVER_HALF, SHORE_W, WORLD, ZONE_SPLIT_X, ZONE_SPLIT_Y, abyssX, distToHeadland, estuaryEast, estuaryInset, eastBank, inHeadland, inMouth, inStationLand, islandEastX, islandWestX, northCoastY, pointInPolygon, riverCenter, SEAM_CY, SEAWALL_END_Y, shoreWidth, worldZoneAt } from "./geo";

describe("world", () => {
  it("the content has a negative origin and sides that are multiples of 18", () => {
    expect(WORLD).toEqual({ x0: -60, y0: -60, x1: 570, y1: 336 });
    expect([ZONE_SPLIT_X, ZONE_SPLIT_Y]).toEqual([344, 90]);
    expect((WORLD.x1 - WORLD.x0) % 18).toBe(0);
    expect((WORLD.y1 - WORLD.y0) % 18).toBe(0);
  });

  it("clickable zone: the moved headland, its reef and shore are Blog, the promenade and the seawall shore Resume, the open sea Blog", () => {
    expect(worldZoneAt(10, 10)).toBe("portfolio");
    expect(worldZoneAt(-30, -30)).toBe("portfolio");   // factory band
    expect(worldZoneAt(10, 200)).toBe("cv");
    expect(worldZoneAt(-30, 300)).toBe("cv");          // district
    expect(worldZoneAt(410, 347)).toBe("blog");        // headland (#426: moved to the east coast, Blog)
    expect(worldZoneAt(386, 337)).toBe("blog");        // headland, the keeper's house
    expect(worldZoneAt(420, 347)).toBe("blog");        // reef
    expect(worldZoneAt(424, 357)).toBe("blog");        // headland shore
    expect(worldZoneAt(340, 285)).toBe("cv");          // promenade, west of the headland base
    expect(worldZoneAt(343.9, 285)).toBe("cv");        // promenade parapet, on the base's edge
    expect(worldZoneAt(350, 100)).toBe("cv");          // jungle of the old site (ADR 0002)
    expect(worldZoneAt(380, 118)).toBe("blog");        // the old site is open sea
    expect(worldZoneAt(350, 200)).toBe("cv");          // seawall shore
    expect(worldZoneAt(500, 200)).toBe("blog");
    expect(worldZoneAt(100, 80)).toBe("portfolio");    // shipyard, north of the seam
    expect(worldZoneAt(150, 130)).toBe("portfolio");   // station land
    expect(worldZoneAt(100, 95)).toBe("portfolio");    // station land, first row
    expect(worldZoneAt(98, 120)).toBe("portfolio");    // station strip x 96..100
    expect(worldZoneAt(300, 120)).toBe("cv");          // east of the station land
    expect(worldZoneAt(60, 95)).toBe("cv");            // new strip west of the station
    expect(worldZoneAt(-30, 100)).toBe("cv");
    expect(worldZoneAt(290, 100)).toBe("cv");
    expect(worldZoneAt(400, 10)).toBe("blog");
    expect(worldZoneAt(400, 260)).toBe("blog");
    // the seawall shore is never Blog, except where the moved headland's own shore (Blog, #426) takes it
    for (let y = -60; y < 336; y += 6) {
      const x = ZONE_SPLIT_X + shoreWidth(y) - 0.5;
      if (!inHeadland(x, y) && distToHeadland(x, y) >= SHORE_W) expect(worldZoneAt(x, y), `${x},${y}`).not.toBe("blog");
      else expect(worldZoneAt(x, y), `${x},${y}`).toBe("blog");
    }
  });

  it("the trench starts at x ≈ 392 in the north, more than 30 u from the headland, and opens east toward the south", () => {
    expect(abyssX(-60)).toBeCloseTo(392 + 6 * Math.sin(-60 / 17), 6);
    const [tipX, tipY] = HEADLAND.reduce((a, b) => (b[0] > a[0] ? b : a));
    expect(abyssX(tipY) - tipX).toBeGreaterThan(30); // from the moved headland's tip (#426)
    expect(abyssX(336)).toBeGreaterThan(abyssX(-60) + 90);
    expect(shoreWidth(0)).toBeGreaterThan(4);
  });

  it("the mouth reaches the north coast of the island", () => {
    expect(MOUTH_Y).toBe(24);
    for (let x = 280; x <= 360; x += 4) {
      const c = northCoastY(x);
      expect(inMouth(x, c - 1)).toBe(true);  // one step north of the coast: mouth water
      expect(inMouth(x, c + 1)).toBe(false); // one step south: already land
    }
    expect(inMouth(riverCenter(0) - RIVER_HALF - 1, 0)).toBe(false); // west of the river there is no mouth
  });

  it("the headland is the old polygon moved by HEADLAND_SHIFT, resting on the island's east coast (#426)", () => {
    const OLD = [[330, 100], [344, 97], [372, 104], [400, 114], [400, 122], [372, 132], [344, 134], [330, 130]];
    expect(HEADLAND_SHIFT).toEqual({ x: 14, y: 229 });
    expect(HEADLAND.map(([x, y]) => [x - HEADLAND_SHIFT.x, y - HEADLAND_SHIFT.y])).toEqual(OLD);
    expect(inHeadland(410, 347)).toBe(true);
    expect(inHeadland(350, 344)).toBe(true);
    expect(inHeadland(380, 118)).toBe(false);
    expect(inHeadland(340, 342)).toBe(false);
    expect(Math.max(...HEADLAND.map(([x]) => x))).toBe(414);
    expect(Math.min(...HEADLAND.map(([x]) => x))).toBe(ZONE_SPLIT_X); // the base sits on the straight coast, islandEastX = 344
  });

  it("distToHeadland is 0 inside and grows outside", () => {
    expect(distToHeadland(380, 347)).toBe(0);
    expect(distToHeadland(414, 347)).toBe(0);
    expect(distToHeadland(424, 347)).toBeCloseTo(10, 1);
    expect(distToHeadland(380, 309)).toBeGreaterThan(20);
  });

  it("pointInPolygon lives in geo", () => {
    expect(pointInPolygon(1, 1, [0, 0, 4, 0, 4, 4, 0, 4])).toBe(true);
    expect(pointInPolygon(5, 1, [0, 0, 4, 0, 4, 4, 0, 4])).toBe(false);
  });
});

describe("island coast", () => {
  it("#550: the seawall runs straight to SEAWALL_END_Y (393), then the 44 u tip closes", () => {
    expect(SEAWALL_END_Y).toBe(393);
    for (let y = 158; y <= SEAWALL_END_Y; y++) expect(islandEastX(y), `y ${y}`).toBe(ZONE_SPLIT_X);
    expect(islandEastX(SEAWALL_END_Y + 22)).toBeGreaterThan(islandWestX(SEAWALL_END_Y + 22)); // the tip is land
    expect(islandEastX(SEAWALL_END_Y + 44)).toBe(-Infinity);
    for (let y = SEAWALL_END_Y; y < SEAWALL_END_Y + 44; y += 0.5) expect(islandEastX(y)).toBeLessThanOrEqual(ZONE_SPLIT_X); // the tip stays west of the seawall line (#550 review)
  });

  it("islandEastX stays between the split and the edge of the shore; the seawall is straight; the south tip closes", () => {
    for (let y = 0; y <= 145; y++) {
      expect(islandEastX(y)).toBeGreaterThan(330);
      expect(islandEastX(y)).toBeLessThanOrEqual(ZONE_SPLIT_X + shoreWidth(y) - 1.5 + 1e-9);
    }
  });

  it("islandEastX changes scale in the north: it varies by at least two cells", () => {
    const xs = Array.from({ length: 146 }, (_, y) => islandEastX(y));
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThanOrEqual(12);
  });

  it("in front of the sheds the north coast stays at y ≤ 21", () => {
    for (let x = 303; x <= 327; x += 6) expect(northCoastY(x)).toBeLessThanOrEqual(21);
  });

  it("northCoastY: the cove at the NW drops below y 24 and the point at the NE rises north of y 12", () => {
    expect(northCoastY(286)).toBeGreaterThan(26);
    let min = Infinity;
    for (let x = 330; x <= 350; x++) min = Math.min(min, northCoastY(x));
    expect(min).toBeLessThan(12);
  });

  it("estuaryInset: in [0, 10], zero at the seam and under the collapsed block; islandWestX does not pass the riverside", () => {
    for (let y = 146; y <= 336; y++) {
      expect(estuaryInset(y)).toBeGreaterThanOrEqual(0);
      expect(estuaryInset(y)).toBeLessThanOrEqual(10);
    }
    expect(estuaryInset(150)).toBe(0);
    for (let y = 196; y <= 222; y += 2) expect(estuaryInset(y)).toBe(0); // bridge (y 207..217) and avenue
    for (let y = 238; y <= 262; y += 2) expect(estuaryInset(y)).toBe(0); // collapsed block: ramp and sunken slabs
    expect(estuaryInset(230)).toBeGreaterThan(2);                        // between the bridge and the collapse the riverside also reaches in
    for (let y = 146; y <= 400; y++) expect(islandWestX(y)).toBeLessThanOrEqual(estuaryEast(y));
  });
});

describe("estuary anchor and station land", () => {
  it("the estuary is anchored at ESTUARY_Y0, independent of the zone seam", () => {
    expect(ESTUARY_Y0).toBe(146);
    expect(SEAM_CY).toBe(141);
    expect(estuaryEast(ESTUARY_Y0)).toBe(eastBank(SEAM_CY));
    expect(estuaryEast(200)).toBeCloseTo(259.9, 9); // value measured on main before the change
  });

  it("inStationLand is half-open on x 96..198, y 90..146", () => {
    expect(inStationLand(96, 90)).toBe(true);
    expect(inStationLand(95.9, 90)).toBe(false);
    expect(inStationLand(150, 146)).toBe(false);
    expect(inStationLand(198, 120)).toBe(false);
  });
});
