import { describe, expect, it } from "vitest";
import { bounds, isFlat, type Solid } from "../iso/solids";
import { createRng, SEED } from "../map/seed";
import { WEST_TRACKS_X, YARD_TRACKS_Y, YARD_X, hinterland } from "./hinterland";
import { PORTFOLIO_ROADS } from "./portfolio-roads";
import { world } from "./world";

type Strip = Solid & { kind: "strip" };
const isStrip = (s: Solid): s is Strip => s.kind === "strip";
const samePath = (s: Strip, pts: readonly { x: number; y: number }[]) => JSON.stringify(s.path) === JSON.stringify(pts);

/** The approved export of #569 (the issue's JSON `roads`), verbatim. */
const TABLE = [
  { name: "Avenida de la Feria", w: 8, pts: [{ x: 94, y: -186 }, { x: 94, y: -65.5 }] },
  { name: "Calle de las Vías", w: 6, pts: [{ x: -112, y: -65.5 }, { x: 94, y: -65.5 }] },
  { name: "Calle de los Silos", w: 8, pts: [{ x: -62, y: -141 }, { x: 94, y: -141 }] },
  { name: "Calle del Ferrocarril", w: 8, pts: [{ x: -90, y: -62 }, { x: -90, y: 51 }] },
  { name: "Calle de la Feria Norte", w: 8, pts: [{ x: 94, y: -186 }, { x: 198, y: -186 }] },
  { name: "Avenida del Puerto Norte", w: 10, pts: [{ x: 198, y: -330 }, { x: 198, y: -186 }] },
  { name: "Calle Norte", w: 8, pts: [{ x: 6, y: -217 }, { x: 240, y: -217 }] },
  { name: "Calle del Playón", w: 8, pts: [{ x: 72, y: -285 }, { x: 210, y: -285 }] },
];

describe("Portfolio streets (#571)", () => {
  const h = hinterland(createRng(7)), ground = h.ground;
  const find = (mat: "road" | "paving", width: number, pts: readonly { x: number; y: number }[]) =>
    ground.findIndex((s) => isStrip(s) && s.mat === mat && s.width === width && samePath(s, pts));

  it("PORTFOLIO_ROADS is the approved table", () => {
    expect(PORTFOLIO_ROADS).toEqual(TABLE);
  });

  it("each road is a road strip of width w at z 0.1 over a paving strip of width w + 4 at z 0.05", () => {
    for (const r of TABLE) {
      const road = find("road", r.w, r.pts), paving = find("paving", r.w + 4, r.pts);
      expect(road, r.name).toBeGreaterThanOrEqual(0);
      expect(paving, r.name).toBeGreaterThanOrEqual(0);
      expect((ground[road] as Strip).z, r.name).toBe(0.1);
      expect((ground[paving] as Strip).z, r.name).toBe(0.05);
      expect(paving, r.name).toBeLessThan(road);
    }
  });

  it("every sidewalk is painted before every street, so no sidewalk crosses another street's carriageway", () => {
    const pavings = TABLE.map((r) => find("paving", r.w + 4, r.pts)), roads = TABLE.map((r) => find("road", r.w, r.pts));
    expect(Math.max(...pavings)).toBeLessThan(Math.min(...roads));
  });

  it("level crossing: the west track rails paint over Calle de las Vías", () => {
    const vias = TABLE[1]!;
    const last = Math.max(find("road", vias.w, vias.pts), find("paving", vias.w + 4, vias.pts));
    expect(last).toBeGreaterThanOrEqual(0);
    const rails = ground.map((s, i) => [s, i] as const).filter(([s]) => isStrip(s) && s.mat === "rail" && s.path.every((p) => WEST_TRACKS_X.some((x) => Math.abs(p.x - x) <= 0.8)));
    expect(rails.length).toBe(2 * WEST_TRACKS_X.length);
    for (const [, i] of rails) expect(i).toBeGreaterThan(last);
  });

  it("every axis is clear of raised solids of world(SEED) by w / 2 + 2", () => {
    // The issue allows the WEST_TRACKS_X rails at the level crossing; they are flat strips, skipped below like every flat piece.
    const raised = world(SEED).solids.filter((s) => !isFlat(s) && bounds(s).max.z > 0.35 && !(s.kind === "strip" && s.mat === "road")).map(bounds);
    const hits: string[] = [];
    for (const r of TABLE) {
      const [a, b] = r.pts as [{ x: number; y: number }, { x: number; y: number }];
      const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(len / 0.5), clear = r.w / 2 + 2;
      for (const bb of raised) {
        for (let i = 0; i <= n; i++) {
          const x = a.x + ((b.x - a.x) * i) / n, y = a.y + ((b.y - a.y) * i) / n;
          const dx = Math.max(bb.min.x - x, 0, x - bb.max.x), dy = Math.max(bb.min.y - y, 0, y - bb.max.y);
          if (Math.hypot(dx, dy) < clear) { hits.push(`${r.name}: ${JSON.stringify(bb)}`); break; }
        }
      }
    }
    expect(hits).toEqual([]);
  });

  it("the marshalling yard ends at x 86 with a buffer stop per track and no wagon past it", () => {
    expect(YARD_X.x1).toBe(86);
    const rails = h.ground.filter((s): s is Strip => isStrip(s) && s.mat === "rail" && s.path.every((p) => p.y <= -70 && p.y >= -90));
    expect(rails).toHaveLength(2 * YARD_TRACKS_Y.length);
    for (const r of rails) expect(Math.max(...r.path.map((p) => p.x))).toBe(86);
    const stops = h.solids.filter((s) => s.kind === "prism" && s.mat === "rust" && s.at.x === 86 && s.w === 1 && s.d === 2 && s.h === 1);
    expect(stops.map((s) => s.kind === "prism" && s.at.y).sort((a, b) => Number(a) - Number(b))).toEqual(YARD_TRACKS_Y.map((y) => y - 1).sort((a, b) => a - b));
    const wagons = h.solids.filter((s) => s.kind === "prism" && s.w === 8 && s.d === 2.4 && s.h === 3);
    expect(wagons.length).toBeGreaterThanOrEqual(12);
    for (const wg of wagons) expect(bounds(wg).max.x).toBeLessThanOrEqual(86);
  });
});
