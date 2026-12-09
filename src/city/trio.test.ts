import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { Vec2 } from "../iso/geometry";
import { fingerprint } from "../iso/fingerprint";
import type { Solid } from "../iso/solids";
import { SEED } from "../map/seed";
import { CRATERS } from "../scenes/city-grid";
import { AXES, HOTEL_LOT, PLAN_BOUNDS, parcels, axis, axisBand, clipHalf, crossingPlazas, intersectionArea, pointInPoly, polyArea, polyCentroid, segX, type Axis } from "../scenes/city-plan";
import { city, type CityScene } from "../scenes/city";
import { southParcels } from "../scenes/sprawl-grid";
import { zoneRng } from "../scenes/world";
import { crosswalks } from "./crossings";
import { axisLampPosts, laneOffsets, streets, trafficLightPosts } from "./streets";
import { FIXED_PARCELS, PLAZA_FRONTS, fixedParcel, isHotelLot, plazaFront, tooSmall } from "./zoning";

/** Issue #556 (story #551): the trio of the Plaza Mayor widened to 18 u. Plan: docs/plans/2026-12-09-556-trio-18u.md. */

const rectPoly = (r: { x: number; y: number; w: number; d: number }): Vec2[] => [
  { x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.d }, { x: r.x, y: r.y + r.d },
];
const box = (p: readonly Vec2[]) => ({
  x0: Math.min(...p.map((q) => q.x)), y0: Math.min(...p.map((q) => q.y)),
  x1: Math.max(...p.map((q) => q.x)), y1: Math.max(...p.map((q) => q.y)),
});
const strictlyInHotel = (p: Vec2): boolean => p.x > HOTEL_LOT.x && p.x < HOTEL_LOT.x + HOTEL_LOT.w && p.y > HOTEL_LOT.y && p.y < HOTEL_LOT.y + HOTEL_LOT.d;
const TRIO = ["plaza", "diagonalNorte", "diagonalSur"] as const;

/** The centre line of `a` shifted by `o` along n = (−u.y, u.x) (the lane lines of `laneOffsets`). */
const shifted = (a: Axis, o: number): [Vec2, Vec2] => {
  const L = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y), n = { x: -(a.to.y - a.from.y) / L, y: (a.to.x - a.from.x) / L };
  return [{ x: a.from.x + n.x * o, y: a.from.y + n.y * o }, { x: a.to.x + n.x * o, y: a.to.y + n.y * o }];
};
/** Convex `a` clipped by convex `b` (both bands are convex quads). */
const clipConvex = (a: Vec2[], b: readonly Vec2[]): Vec2[] => {
  const m = polyCentroid(b);
  let rest = a;
  for (let i = 0; i < b.length && rest.length >= 3; i++) {
    const p = b[i]!, q = b[(i + 1) % b.length]!;
    let A = q.y - p.y, B = -(q.x - p.x), C = A * p.x + B * p.y;
    if (A * m.x + B * m.y > C) { A = -A; B = -B; C = -C; }
    rest = clipHalf(rest, A, B, C);
  }
  return rest;
};
/** Point–segment distance. */
const segDist = (p: Vec2, a: Vec2, b: Vec2): number => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
};

describe("the Plaza Mayor trio is 18 u wide (#551)", () => {
  let world: CityScene;
  beforeAll(() => { world = city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3)); }, 120000);

  it("the three axes are 18 u wide and the plaza axis runs at y 225 (band 216..234)", () => {
    expect(TRIO.map((id) => axis(id).w)).toEqual([18, 18, 18]);
    expect([axis("plaza").from.y, axis("plaza").to.y]).toEqual([225, 225]);
    expect(box(axisBand(axis("plaza")))).toEqual({ x0: -440, y0: 216, x1: 132, y1: 234 });
  });

  it("the Diagonal Sur band clips the hotel lot's south-east corner by 8..9 u²; no other band touches the lot", () => {
    const lot = rectPoly(HOTEL_LOT);
    expect(intersectionArea(lot, axisBand(axis("diagonalSur")))).toBeGreaterThan(8);
    expect(intersectionArea(lot, axisBand(axis("diagonalSur")))).toBeLessThan(9);
    for (const a of AXES) if (a.id !== "diagonalSur") expect(intersectionArea(lot, axisBand(a)), a.id).toBeLessThan(1e-6);
  });

  it("no lamp post, traffic light or crosswalk strip stands inside the hotel lot", () => {
    for (const l of axisLampPosts()) expect(strictlyInHotel(l.at), `lamp ${l.a.id} ${l.at.x},${l.at.y}`).toBe(false);
    for (const p of trafficLightPosts()) expect(strictlyInHotel(p), `light ${p.x},${p.y}`).toBe(false);
    for (const w of crosswalks()) for (const [p, q] of w.strips) for (const t of [0, 0.5, 1]) {
      const m = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
      expect(strictlyInHotel(m), `crosswalk ${w.a.id} ${m.x},${m.y}`).toBe(false);
    }
    const ground: Solid[] = [], solids: Solid[] = [];
    streets(ground, solids, []);
    for (const s of solids) if (s.kind === "prism" && s.mat === "steel") { // every steel post of the streets: a superset of the lamps and lights
      const c = { x: s.at.x + s.w / 2, y: s.at.y + s.d / 2 };
      expect(strictlyInHotel(c), `post ${c.x},${c.y}`).toBe(false);
    }
  });

  it("every plaza front and every fixed parcel builds a piece on a usable lot", () => {
    for (const f of [...PLAZA_FRONTS, ...FIXED_PARCELS]) {
      const hits = world.placed.filter((q) => q.placed.parcel && (plazaFront(q.placed.parcel) === f || fixedParcel(q.placed.parcel) === f));
      const tag = `${f.recipe} ${f.cell.col},${f.cell.row}`;
      expect(hits, tag).toHaveLength(1);
      expect(hits[0]!.piece.solids.length, tag).toBeGreaterThan(0);
      expect(tooSmall(hits[0]!.placed.lot), tag).toBe(false);
    }
  });

  it("the library lot is clear of every crater", () => {
    const lib = world.placed.find((q) => q.placed.recipe === "library")!, lot = lib.placed.lot;
    for (const c of CRATERS) {
      const nx = Math.max(lot.x, Math.min(c.x, lot.x + lot.w)), ny = Math.max(lot.y, Math.min(c.y, lot.y + lot.d));
      expect(Math.hypot(nx - c.x, ny - c.y), `${c.x},${c.y}`).toBeGreaterThan(c.r); // (40, 200) reaches the (43, 201) parcel corner, not its lot (5.15 u)
    }
  });

  it("the crossing plazas hold the crossing points of the widened bands", () => {
    const plazas = crossingPlazas(), at = (x: number, y: number) => plazas.find((p) => { const c = polyCentroid(p); return Math.hypot(c.x - x, c.y - y) < 0.2; })!;
    const cases: { d: string; o: string; oct: Vec2[]; lanes: boolean }[] = [
      { d: "diagonalNorte", o: "bulevar", oct: at(10, 175.7), lanes: true },
      { d: "diagonalSur", o: "bulevar", oct: at(10, 371.05), lanes: true },
      { d: "diagonalSur", o: "sur", oct: at(65.1, 348), lanes: false }, // shallow angle: its lane crossings never fell inside (#551 plan)
    ];
    const coverage: string[] = [];
    for (const k of cases) {
      const d = axis(k.d), o = axis(k.o), tag = `${k.d} × ${k.o}`;
      expect(k.oct, tag).toBeDefined();
      const c = segX(d.from, d.to, o.from, o.to)!;
      expect(pointInPoly(c.x, c.y, k.oct), `${tag} centre`).toBe(true);
      if (k.lanes) for (const a of laneOffsets(d)) for (const b of laneOffsets(o)) {
        const [p1, p2] = shifted(d, a), [p3, p4] = shifted(o, b), x = segX(p1, p2, p3, p4)!;
        expect(x, `${tag} lanes ${a}, ${b}`).not.toBeNull();
        expect(pointInPoly(x.x, x.y, k.oct), `${tag} lanes ${a}, ${b}`).toBe(true);
      }
      const both = clipConvex(axisBand(d), axisBand(o));
      coverage.push(`${tag} ${(intersectionArea(both, k.oct) / polyArea(both)).toFixed(3)}`);
    }
    // Band-intersection area inside the octagon, measured on agent/556-trio-18u: DN × bulevar 0.855, DS × bulevar 0.820, DS × sur 0.433; 0.950, 0.911, 0.647 at the old widths on f03acbb (R stays 11, decision 6).
    expect(coverage).toEqual(["diagonalNorte × bulevar 0.855", "diagonalSur × bulevar 0.820", "diagonalSur × sur 0.433"]);
  });

  it("the sub-6 rule drops the three pieces the 18 u Diagonal Sur reshapes (decision 5)", () => {
    // Without the rule: (−17, 351) 5 x 6 north of the cut; (−47, 381) 15 x 4 and (−137, 411) 16 x 5 south of it (16 x 8 and 17 x 9 on f03acbb). PLAN_BOUNDS 125 → 124 (city-plan.test.ts);
    // southParcels 144 on f03acbb → 140: the DS band eats two pieces and the rule drops these two.
    const all = [...parcels(PLAN_BOUNDS), ...southParcels()];
    for (const p of all) expect(Math.min(p.rect.w, p.rect.d), `${p.cell.col},${p.cell.row}`).toBeGreaterThanOrEqual(6);
    expect(southParcels()).toHaveLength(140);
    for (const [col, row] of [[-47, 381], [-137, 411]]) expect(southParcels().some((p) => p.cell.col === col && p.cell.row === row), `${col},${row}`).toBe(false);
  });

  it("the parcels far from the trio do not change (story criterion 4)", () => {
    // The three centre segments as literals (the #556 values), so f03acbb and this branch select by the same rule.
    const SEGMENTS: [Vec2, Vec2][] = [
      [{ x: 132, y: 225 }, { x: -440, y: 225 }],
      [{ x: 132, y: 210 }, { x: -14, y: 169 }],
      [{ x: 132, y: 320 }, { x: -420, y: 551 }],
    ];
    // "far" counts every placed parcel, plinth-only slivers included (their empty pieces add nothing to the fingerprint)
    const far = world.placed.filter((q) => q.placed.parcel && !isHotelLot(q.placed.parcel)
      && q.placed.parcel.poly.every((v) => SEGMENTS.every(([a, b]) => segDist(v, a, b) > 90)));
    const lines = far.map((q) => `${q.placed.parcel!.cell.col},${q.placed.parcel!.cell.row}:${q.placed.neighborhood}:${q.placed.recipe}`).sort();
    const hash = createHash("sha256").update(lines.join("\n")).digest("hex");
    // measured on f03acbb (origin/main at the branch point) in a git worktree (node_modules symlinked), with this same code: 92 far parcels
    expect([far.length, hash, fingerprint(far.flatMap((q) => q.piece.solids))]).toEqual([92, "628e73d6fbb842879ab71bc2f23795fe4bf678a36b20a1d2ec6a0d65c98b9677", "a2abea7e"]);
  });
});
