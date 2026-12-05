import { describe, expect, it } from "vitest";
import { bounds } from "../iso/solids";
import { FAIR_FILL, inFairFill } from "../map/geo";
import { depthAt } from "./depth-map";
import { builtAt, fairAt } from "./sprawl-grid";
import { bleedTerrainAt, isWaterAt, shipyardTerrainAt } from "./terrain-classify";
import { world } from "./world";

/** The waterfront fill (#512, spec 2026-12-04 §3): land won from the river and the bay for the south half of the fair. */
describe("fair fill (#512)", () => {
  it("is the spec's polygon", () => {
    expect(FAIR_FILL).toEqual([{ x: 196, y: -120 }, { x: 250, y: -120 }, { x: 262, y: -110 }, { x: 272, y: -98 }, { x: 274, y: -84 }, { x: 272, y: -66 }, { x: 262, y: -54 }, { x: 240, y: -44 }, { x: 196, y: -40 }]);
    expect(inFairFill(250, -80)).toBe(true);
    expect(inFairFill(280, -84)).toBe(false);
  });

  it("is dry inside, in the bleed and in the content (across the seam at y −60); the water around it stays water", () => {
    for (const [x, y] of [[250, -80], [265, -60], [200, -50], [250, -61], [250, -59]] as const) expect(isWaterAt(x, y), `${x},${y}`).toBe(false);
    for (const [x, y] of [[280, -84], [275, -110], [230, -30]] as const) expect(isWaterAt(x, y), `${x},${y}`).toBe(true);
  });

  it("is fair sand: the bleed classifies it fair, the content east sand", () => {
    expect(bleedTerrainAt(250, -80)).toBe("fair");
    expect(shipyardTerrainAt(200, -50)).toBe("east");
    expect(builtAt(230, -50)).toBe("fair");
    expect(fairAt(250, -80)).toBe(true);
    expect(fairAt(230, -50)).toBe(true);
  });

  it("has no water depth", () => {
    for (const [x, y] of [[250, -80], [265, -60], [200, -50]] as const) expect(depthAt(x, y), `${x},${y}`).toBe(0);
  });

  it("leaves nothing of the hinterland on it: the bulk pier at (190, −100) is gone whole until #513 moves it (#509 D8)", () => {
    const on = world(7).hinterland!.solids.map(bounds).filter((b) => inFairFill((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2));
    expect(on).toEqual([]);
  });
});
