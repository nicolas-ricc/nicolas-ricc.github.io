import { describe, expect, it } from "vitest";
import { isBehind, overlaps, screenBounds } from "../iso/depth";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import { FAIR_FILL } from "../map/geo";
import { createRng, SEED } from "../map/seed";
import { ARCADE, BOOTH_ROW, CAROUSEL, COASTER_PATH, DROP, FLUME, FLUME_DROP_X0, FOOD_COURT, GHOST, MIRRORS, PIER, SLIDE, WHEEL, fair, wheelSolid } from "./fair";
import { BUMPER_TRACK } from "./fair-bumper";
import { WHEEL_FRONT } from "./fair-kit";
import { PYLON_N, PYLON_H, ROAD_Y, TANKS, YARD_X, hinterland } from "./hinterland";
import { YARD } from "./shipyard-fill";
import { FAIR, bayShoreX, fairAt, fairShoreX } from "./sprawl-grid";
import { isWaterAt } from "./terrain-classify";
import { world, zoneRng } from "./world";

/**
 * Acceptance of #513 (story #509, spec 2026-12-04 §2): the fair moved by (16, 126) onto x 100..296, y −186..−42, its shore pieces
 * placed from `fairShoreX`, nothing static in front of the wheel, the new entrance, and the neighbours that make room for it.
 */
const touch = (a: Bounds, b: Bounds): boolean => a.min.x < b.max.x && b.min.x < a.max.x && a.min.y < b.max.y && b.min.y < a.max.y;
const seeds = () => [createRng(7), zoneRng(SEED, "portfolio", 3), createRng(8)];
const prisms = (ss: Solid[]) => ss.filter((s): s is Solid & { kind: "prism" } => s.kind === "prism");
const strips = (ss: Solid[]) => ss.filter((s): s is Solid & { kind: "strip" } => s.kind === "strip");

describe("fair moves (#513): values", () => {
  it("FAIR, PIER, WHEEL, WHEEL_FRONT and the translated attractions", () => {
    expect(FAIR).toEqual({ x0: 100, y0: -186, y1: -42 });
    expect(PIER).toEqual({ x0: 247, y: -120, d: 10, len: 46 });
    expect(WHEEL).toEqual({ x: 232, y: -78, r: 20, hub: 23, sides: 20, innerRim: 16, width: 1.2 });
    expect(WHEEL_FRONT).toEqual({ x0: 246, y0: -108, x1: 280, y1: -64 });
    COASTER_PATH.forEach((p, i) => { // the circuit and its rails inside the coaster lot (#515)
      const inside = p.x - 0.85 >= 110 && p.x + 0.85 <= 172 && p.y - 0.85 >= -118 && p.y + 0.85 <= -70;
      expect(inside, `coaster vertex ${i} (${p.x}, ${p.y}) outside the lot`).toBe(true);
    });
    expect(DROP).toMatchObject({ x: 166, y: -138 });
    expect(CAROUSEL).toEqual({ x: 194, y: -86 });
    expect(ARCADE).toEqual({ x: 112, y: -66 });
    expect(BUMPER_TRACK).toEqual({ x0: 143, y0: -70, x1: 163, y1: -56 });
    expect(GHOST).toMatchObject({ x: 114, y: -132 });
    expect(MIRRORS).toMatchObject({ x: 140, y: -132 });
    expect(SLIDE).toMatchObject({ x: 134, y: -166 });
    expect(FLUME).toMatchObject({ x0: 176, y: -170 });
    expect(FOOD_COURT).toEqual({ x0: 116, x1: 176, y0: -50, y1: -44 });
    expect(BOOTH_ROW).toEqual({ y0: -168, y1: -84, step: 6 });
  });

  it("fairShoreX: the fill's east chain in y −120..−40, bayShoreX outside", () => {
    const chain = [[250, -120], [262, -110], [272, -98], [274, -84], [272, -66], [262, -54], [240, -44], [196, -40]] as const;
    for (const [x, y] of chain) expect(fairShoreX(y)).toBeCloseTo(x, 9);
    expect(fairShoreX(-91)).toBeCloseTo(273, 9);
    for (const y of [-121, -150, -186, -39]) expect(fairShoreX(y)).toBe(bayShoreX(y));
    for (const p of FAIR_FILL) if (p.x > 196 || p.y === -40) expect(fairShoreX(p.y)).toBeCloseTo(p.x, 9); // the chain cannot drift from the fill
  });

  it("fairAt: the bleed box, the content strip and the fill", () => {
    for (const [x, y] of [[150, -61], [150, -59], [110, -43], [250, -80], [235, -50], [120, -180]] as const) expect(fairAt(x, y), `(${x}, ${y})`).toBe(true);
    for (const [x, y] of [[99, -100], [150, -41], [150, -187], [300, -100]] as const) expect(fairAt(x, y), `(${x}, ${y})`).toBe(false);
  });
});

describe("fair moves (#513): the fair on dry land and out of the wheel's way", () => {
  it("no solid centre in water except the pier, its piles and posts, the pavilion and the flume drop", () => {
    for (const rng of seeds()) for (const s of fair(rng).solids) {
      const b = bounds(s), cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
      const pier = b.min.x >= PIER.x0 - 0.5 && b.max.x <= PIER.x0 + PIER.len + 0.5 && b.min.y >= PIER.y - 0.5 && b.max.y <= PIER.y + PIER.d + 1;
      const flumeDrop = s.mat === "deck" && b.min.z <= 0.2 && b.min.x >= FLUME_DROP_X0 - 0.01 && b.min.y >= FLUME.y - 0.01 && b.max.y <= FLUME.y + FLUME.w + 0.01;
      if (!pier && !flumeDrop) expect(isWaterAt(cx, cy), `${s.kind}/${s.mat} at (${cx.toFixed(1)}, ${cy.toFixed(1)})`).toBe(false);
    }
  });

  it("nothing static and raised ends up in front of the wheel at (232, −78), for three seeds", () => {
    const wb = bounds(wheelSolid(0));
    for (const rng of seeds()) for (const s of fair(rng).solids) {
      if (isFlat(s)) continue;
      const sb = bounds(s);
      if (overlaps(screenBounds(wb), screenBounds(sb))) expect(isBehind(wb, sb), `${s.kind}/${s.mat} at (${sb.min.x.toFixed(1)}, ${sb.min.y.toFixed(1)})`).toBe(false);
    }
  });

  it("no plank stretch, umbrella or boat touches WHEEL_FRONT", () => {
    const front: Bounds = { min: { x: WHEEL_FRONT.x0, y: WHEEL_FRONT.y0, z: 0 }, max: { x: WHEEL_FRONT.x1, y: WHEEL_FRONT.y1, z: 0 } };
    for (const rng of seeds()) for (const s of fair(rng).solids) {
      const plank = s.kind === "prism" && s.mat === "deck" && s.d === 18 && s.h === 0.6, umbrella = s.kind === "cone" && s.r === 1.6;
      if (plank || umbrella || s.kind === "hull") expect(touch(bounds(s), front)).toBe(false);
    }
  });

  it("entrance: pillars, lintel, two paving slabs, the south fence and the marquee in front of the sign", () => {
    const s = fair(createRng(7)), ps = prisms(s.solids);
    const has = (x: number, y: number, z: number, w: number, d: number, h: number, mat: string) => ps.some((p) => p.at.x === x && p.at.y === y && p.at.z === z && p.w === w && p.d === d && p.h === h && p.mat === mat);
    expect(has(147, -43.5, 0, 1.5, 1.5, 6, "stone")).toBe(true);
    expect(has(154, -43.5, 0, 1.5, 1.5, 6, "stone")).toBe(true);
    expect(has(146.75, -43.5, 6, 9, 1.5, 1, "copper")).toBe(true);
    expect(has(104, -42, 0, 94, 24, 0.3, "paving")).toBe(true);
    expect(has(160, -18, 0, 38, 16, 0.3, "paving")).toBe(true);
    expect(has(104, -42.3, 0, 42, 0.3, 1.2, "steel")).toBe(true);
    expect(has(155, -42.3, 0, 22, 0.3, 1.2, "steel")).toBe(true); // #514: the gate fence opens x 177..181 for the main walk
    expect(has(181, -42.3, 0, 19, 0.3, 1.2, "steel")).toBe(true);
    expect(s.neon.marquee.map((p) => p.x)).toEqual([147.5, 148.5, 149.5, 150.5, 151.5, 152.5, 153.5, 154.5]);
    for (const p of s.neon.marquee) { expect(p.y).toBeCloseTo(-41.96, 9); expect(p.z).toBe(7.6); }
  });

  it("budget: raised in (250, 1300], accents ≤ 200", () => {
    const s = fair(zoneRng(SEED, "portfolio", 3)), raised = s.solids.filter((x) => !isFlat(x)).length;
    expect(raised).toBeGreaterThan(250); expect(raised).toBeLessThanOrEqual(1300); // measured 2026-12-05 (#509 closing, #520): world's fair 1 171 raised × 1.1 = 1 288.1 → 1 300, 164 accents × 1.1 = 180.4 → 200. before: 1 500 / 400 (#509 provisional)
    expect(s.accents.length).toBeLessThanOrEqual(200);
  });
});

describe("fair moves (#513): the neighbours make room", () => {
  const w = world(SEED);

  it("no fair solid overlaps in plan a hinterland, shipyard or factory solid of world(SEED)", () => {
    const fb = w.fair!.solids.map(bounds);
    for (const name of ["hinterland", "shipyard", "factory"] as const) {
      const hits = w[name]!.solids.map(bounds).filter((ob) => fb.some((b) => touch(ob, b)));
      expect(hits, name).toHaveLength(0);
    }
  });

  it("the moved material yard touches no hinterland or factory solid", () => {
    const yard = w.shipyard!.solids.map(bounds).filter((b) => b.max.y < -60);
    expect(yard.length).toBeGreaterThan(0);
    for (const name of ["hinterland", "factory"] as const) {
      const other = w[name]!.solids.map(bounds);
      expect(yard.filter((b) => other.some((o) => touch(b, o))), name).toHaveLength(0);
    }
  });

  it("hinterland: tanks to the north, hall 4 u north, two trucks, bulk pier on the bay, tracks to x 86, road to x 100, 8 pylons", () => {
    expect(TANKS.map((t) => t.y)).toEqual([-264, -264, -264, -236, -236, -236]);
    expect(YARD_X).toEqual({ x0: -200, x1: 86 }); // #571: the yard stops short of the new avenue along the fair
    const h = hinterland(createRng(7)), ps = prisms(h.solids);
    expect(h.solids.filter((x) => x.kind === "cylinder" && x.r >= 7 && x.sides === 12)).toHaveLength(TANKS.length);
    for (const x of [-50, 24]) { // both halls 4 u north: the x 24 one by the spec, the x −50 one because the translated sheets (x 0..10.4) reach under it (#513 A17)
      expect(ps.some((p) => p.at.x === x && p.at.y === -134 && p.w === 60 && p.d === 14 && p.roof === "gable")).toBe(true);
      expect(ps.some((p) => p.at.x === x + 52 && p.at.y === -132 && p.mat === "rust")).toBe(true); // its forklift
    }
    expect(ps.filter((p) => p.at.y === -104 && p.w === 6 && p.mat === "rust").map((p) => p.at.x).sort((a, b) => a - b)).toEqual([-30, -16]);
    expect(ps.some((p) => p.at.x === 247 && p.at.y === -224 && p.w === 18 && p.d === 34 && p.mat === "concrete")).toBe(true);
    expect(ps.filter((p) => p.h === PYLON_H && p.w === 1)).toHaveLength(PYLON_N);
    const rails = strips(h.ground).filter((s) => s.mat === "rail" && s.path.every((p) => p.y <= -70 && p.y >= -90));
    expect(rails.length).toBeGreaterThan(0);
    for (const r of rails) expect(Math.max(...r.path.map((p) => p.x))).toBe(86);
    const road = strips(h.ground).find((s) => s.mat === "road" && s.path.every((p) => p.y === ROAD_Y))!;
    expect(road.path.map((p) => p.x)).toEqual([0, 100]);
    const wall = strips(h.ground).find((s) => s.mat === "concrete" && s.path.length === 5)!;
    expect(wall.path).toEqual([{ x: 106, y: -276 }, { x: 184, y: -276 }, { x: 184, y: -224 }, { x: 106, y: -224 }, { x: 106, y: -276 }]);
  });

  it("a zone-filtered world (no bleed terrain) drops the material yard; the whole world keeps it", () => {
    const zoned = world(SEED, { zones: ["portfolio"] }).shipyard!;
    expect([...zoned.solids, ...zoned.ground].filter((s) => bounds(s).max.y <= -60)).toHaveLength(0);
    expect(zoned.fill.yard).toHaveLength(0);
    expect(w.shipyard!.solids.filter((s) => bounds(s).max.y <= -60).length).toBeGreaterThan(0);
  });

  it("of the two workshops only the west one stands over the street, 2 u over its east edge (issue literals, #513)", () => {
    const roads = strips(w.shipyard!.ground).filter((s) => s.mat === "road").map(bounds);
    const over = w.shipyard!.solids.filter((s) => !isFlat(s) && roads.some((r) => touch(bounds(s), r)));
    const shops = over.filter((s) => s.kind === "prism" && s.roof === "step" && s.w === 24 && s.d === 14);
    expect(shops.map((s) => [bounds(s).min.x, bounds(s).min.y])).toEqual([[106, -17]]);
  });

  it("shipyard: material yard and gantry west, workshops 16 u south, street from y −18; factory siding to x 100", () => {
    expect(YARD).toEqual({ x0: 0, y0: -119, x1: 88, y1: -96 });
    const sy = w.shipyard!, ps = prisms(sy.solids);
    for (const y of [-119.5, -95.5]) expect(strips(sy.ground).some((s) => s.mat === "rail" && s.path.every((p) => p.y === y) && s.path[0]!.x === 0 && s.path[1]!.x === 88)).toBe(true);
    expect(ps.filter((p) => p.at.x === 45 && p.h === 9 && p.w === 1)).toHaveLength(2);
    const shops = ps.filter((p) => p.roof === "step" && p.w === 24 && p.d === 14 && p.h === 7);
    expect(shops.map((p) => [p.at.x, p.at.y])).toEqual([[106, -17], [134, -17]]);
    for (const x of [106, 134]) { expect(ps.some((p) => p.at.x === x + 3 && p.at.y === -14 && p.at.z === 7)).toBe(true); expect(ps.some((p) => p.at.x === x + 18 && p.at.y === -7 && p.at.z === 7)).toBe(true); }
    const sheets = ps.filter((p) => p.mat === "steel" && p.w === 10 && p.d === 2 && p.at.z === 0).map((p) => [p.at.x, p.at.y]);
    expect(sheets).toEqual(expect.arrayContaining([[0, -118], [14, -118], [0, -110], [14, -110], [28, -116]])); // materialYard (−104, −60); yardFill may add its own sheet stacks
    const street = strips(sy.ground).find((s) => s.mat === "road" && s.path[0]!.x === s.path[1]!.x && s.path[0]!.x === 104)!;
    expect(street.path[0]!.y).toBe(-18);
    const siding = strips(w.factory!.ground).filter((s) => s.mat === "steel" && s.path.length === 2 && s.path[0]!.y === s.path[1]!.y && s.path[0]!.y > -10 && s.path[0]!.y < -6);
    expect(siding).toHaveLength(2);
    for (const s of siding) expect(Math.max(...s.path.map((p) => p.x))).toBe(100);
  });
});
