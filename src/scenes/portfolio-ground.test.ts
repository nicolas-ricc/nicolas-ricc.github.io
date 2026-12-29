import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Solid, Tri } from "../iso/solids";
import { BLEED, MOUTH_Y, WORLD, inCoverQuad, inFairFill, worldZoneAt } from "../map/geo";
import { createRng } from "../map/seed";
import { fairAt } from "./sprawl-grid";
import { bleedTerrainAt, buildTerrain, groundMatAt, shipyardTerrainAt, terrainAt } from "./terrain";

/** #569 / #570: Portfolio's ground is asphalt, the fair plaza; no slab or sand is left inside the 16:9 cover. */
const tris = (s: Solid): Tri[] => (s.kind === "ground" ? s.tris : []);
const inPortfolioCover = (x: number, y: number): boolean => worldZoneAt(x, y) === "portfolio" && inCoverQuad(x, y, 16 / 9);
const inContent = (x: number, y: number): boolean => x >= WORLD.x0 && x < WORLD.x1 && y >= WORLD.y0 && y < WORLD.y1;
const centroid = (t: Tri): [number, number] => [t.pts.reduce((a, p) => a + p.x, 0) / 3, t.pts.reduce((a, p) => a + p.y, 0) / 3];

const samples: [number, number][] = [];
for (let y = WORLD.y0 - BLEED.y + 3; y < WORLD.y1 + BLEED.y; y += 6) for (let x = WORLD.x0 - BLEED.x + 3; x < WORLD.x1 + BLEED.x; x += 6) if (inPortfolioCover(x, y)) samples.push([x, y]);

const BUILT_CONTENT = new Set(["slab", "east", "asphalt"]);
const BUILT_BLEED = new Set(["industrial", "urban"]);
const WATER_CONTENT = new Set(["water", "sea", "shore", "abyss", "dock"]);
const WATER_BLEED = new Set(["sea", "shore", "abyss", "river"]);

describe("Portfolio ground materials (#570)", () => {
  it("samples enough of Portfolio's cover", () => {
    expect(samples.length).toBeGreaterThan(2000);
  });

  // The sliver x 196..198 of `FAIR_FILL` west of `QUAY_X` stays class `slab` (under the quay); no 6 u sample nor cell centre lands on it.
  it("no slab or sand; plaza exactly on the fair; asphalt on the rest of the built land; jungle leafDark or rock; water and dock null", () => {
    const bad: string[] = [];
    for (const [x, y] of samples) {
      const mat = groundMatAt(x, y);
      const t = inContent(x, y) ? terrainAt(x, y) : bleedTerrainAt(x, y);
      const fair = fairAt(x, y) || inFairFill(x, y);
      const at = `${x},${y} ${t} → ${mat}`;
      if (mat === "slab" || mat === "sand") bad.push(`orange ${at}`);
      if ((mat === "plaza") !== fair) bad.push(`plaza≠fair ${at}`);
      if (fair) continue;
      if (inContent(x, y) ? BUILT_CONTENT.has(t) : BUILT_BLEED.has(t)) { if (mat !== "asphalt") bad.push(`built ${at}`); }
      else if (t === "jungle") { if (mat !== "leafDark" && mat !== "rock") bad.push(`jungle ${at}`); }
      else if (inContent(x, y) ? WATER_CONTENT.has(t) : WATER_BLEED.has(t)) { if (mat !== null) bad.push(`water ${at}`); }
    }
    expect(bad).toEqual([]);
  });

  it("the jungle and the water inside the cover do not change (measured on 0ec967b: 97 leafDark, 1186 water triangles)", () => {
    const m = buildTerrain(createRng(7));
    const count = (ss: Solid[]) => ss.flatMap(tris).filter((t) => inPortfolioCover(...centroid(t))).length;
    expect(count([...m.ground, ...m.bleed].filter((s) => s.kind === "ground" && s.mat === "leafDark"))).toBe(97);
    expect(count(m.water)).toBe(1186);
  });

  it("classes: the fair is `fair`, the east bank stays `east`, the shipyard `slab`", () => {
    expect(terrainAt(150, -50)).toBe("fair");
    expect(terrainAt(235, -50)).toBe("fair");
    expect(shipyardTerrainAt(200, -50)).toBe("fair");
    expect(terrainAt(300, 18)).toBe("east");
    expect(shipyardTerrainAt(300, MOUTH_Y + 2)).toBe("east");
    expect(terrainAt(150, 100)).toBe("slab");
  });

  it("ground and bleed materials, and the geometry unchanged (sorted triangles' sha256 measured on 0ec967b)", () => {
    const m = buildTerrain(createRng(7));
    const plaza = [...m.ground, ...m.bleed].filter((s) => s.kind === "ground" && s.mat === "plaza").flatMap(tris);
    expect(plaza.length).toBeGreaterThan(200);
    // a cell is classified by its centre, which is the centre of either triangle's bounding box
    const cellCentre = (t: Tri): [number, number] => { const xs = t.pts.map((p) => p.x), ys = t.pts.map((p) => p.y); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
    for (const t of plaza) expect(fairAt(...cellCentre(t)) || inFairFill(...cellCentre(t)), `${cellCentre(t)}`).toBe(true);
    expect(m.ground.map((s) => s.kind === "ground" && s.mat)).toEqual(["asphalt", "asphalt", "leafDark", "asphalt", "rock", "rock", "plaza"]);
    for (const s of m.bleed) expect(["leafDark", "rock", "asphalt", "plaza"]).toContain(s.kind === "ground" && s.mat);
    const pts = [...m.ground, ...m.bleed].flatMap(tris).map((t) => JSON.stringify(t.pts)).sort();
    expect(pts.length).toBe(7042 + 3864);
    expect(createHash("sha256").update(pts.join("\n")).digest("hex")).toBe("f0e5c7d20ea77fb450baa385fc91d3de34193649e4de6ec8e03487d1925f968d");
  });
});
