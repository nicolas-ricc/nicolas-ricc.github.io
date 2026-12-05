import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import { createRng, SEED } from "../map/seed";
import { fair } from "./fair";
import { LOTS, WHEEL_FRONT, inLot, touch } from "./fair-kit";
import { standsInFront } from "./fair-wheel";
import { FENCE_LOT, PLANTERS, SHORE_CHAIN, WALKS, fairGround } from "./fair-ground";
import { isLampPost, unpairedLampParts } from "./lamp-fixtures";
import { fairAt } from "./sprawl-grid";
import { zoneRng } from "./world";

/** Acceptance of #514 (story #509, spec 2026-12-04 §3 edge and §6 "Suelo y equipamiento"); plan docs/plans/2026-12-05-514-costanera-suelo-feria.md. */
const build = (): { solids: Solid[]; accents: Accent[] } => { const solids: Solid[] = [], accents: Accent[] = []; fairGround(solids, accents); return { solids, accents }; };
const g = build();
const box = (x0: number, y0: number, x1: number, y1: number): Bounds => ({ min: { x: x0, y: y0, z: 0 }, max: { x: x1, y: y1, z: 0 } });
const FRONT = box(WHEEL_FRONT.x0, WHEEL_FRONT.y0, WHEEL_FRONT.x1, WHEEL_FRONT.y1);
const isWall = (s: Solid) => s.kind === "poly" && s.mat === "concrete" && s.z === -1 && s.h === 1.6;
const isRail = (s: Solid) => s.kind === "poly" && s.mat === "steel" && s.z === 1.4 && s.h === 0.2;
const isPost = (s: Solid) => s.kind === "prism" && s.mat === "steel" && s.w === 0.3 && s.d === 0.3 && s.h === 1 && s.at.z === 0.6;
const isFence = (s: Solid) => s.kind === "prism" && s.mat === "steel" && s.h === 1 && s.at.z === 0 && (s.w === 0.2 || s.d === 0.2);
const isBench = (s: Solid) => s.kind === "prism" && s.mat === "paving" && s.w === 2 && s.d === 0.6 && s.h === 0.5;
const isBin = (s: Solid) => s.kind === "prism" && s.mat === "steel" && s.w === 0.6 && s.d === 0.6 && s.h === 0.9;
const isTree = (s: Solid) => s.kind === "cone" && s.mat === "leaf" && (s.r === 1.5 || s.r === 1);
const isBorder = (s: Solid) => s.kind === "prism" && s.mat === "concrete" && s.w === 3 && s.d === 3 && s.h === 0.4;
const isFill = (s: Solid) => s.kind === "prism" && (s.mat === "leaf" || s.mat === "leafDark") && s.w === 2.4 && s.d === 2.4;
const walkStrips = (ss: Solid[]) => ss.filter((s): s is Solid & { kind: "strip" } => s.kind === "strip" && s.mat === "paving");
/** Longest side of a poly footprint. */
const longest = (s: Solid) => { if (s.kind !== "poly") throw new Error("poly"); const f = s.footprint; return Math.max(...f.map((p, k) => { const q = f[(k + 1) % f.length]!; return Math.hypot(q.x - p.x, q.y - p.y); })); };
const longestSide = (s: Solid) => (s.kind === "prism" ? Math.max(s.w, s.d) : 0);
const PER_LOT = { coaster: 24, bumper: 8, carousel: 13, drop: 12, wheel: 12 }; // measured #514; bumper has 2 fewer fences for its walk (#531)
const lampPosts = g.solids.filter(isLampPost);

describe("fair ground (#514): waterfront edge", () => {
  it("the shore chain is FAIR_FILL's east chain, clipped at x 201", () => {
    expect(SHORE_CHAIN[0]).toEqual({ x: 250, y: -120 });
    expect(SHORE_CHAIN[SHORE_CHAIN.length - 1]!.x).toBeCloseTo(201, 9);
  });

  it("wall: ≥ 10 stretches, each ≤ 6 u long, centre on fair land", () => {
    const walls = g.solids.filter(isWall);
    expect(walls.length).toBeGreaterThanOrEqual(10);
    for (const w of walls) {
      expect(longest(w)).toBeLessThanOrEqual(6 + 1e-9);
      const b = bounds(w);
      expect(fairAt((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2)).toBe(true);
    }
  });

  it("railing: posts 0.3 × 0.3 × 1 on the wall top (z 0.6), rails ≤ 6 u at z 1.4 h 0.2", () => {
    expect(g.solids.filter(isPost).length).toBeGreaterThanOrEqual(30);
    const rails = g.solids.filter(isRail);
    expect(rails.length).toBeGreaterThanOrEqual(10);
    for (const r of rails) expect(longest(r)).toBeLessThanOrEqual(6 + 1e-9);
  });

  it("waterfront lamps: ≥ 6 near the edge, none on WHEEL_FRONT; every lamp post has its bulb", () => {
    const near = lampPosts.filter((p) => SHORE_CHAIN.some((q, k) => { const r = SHORE_CHAIN[k + 1]; if (!r) return false; const dx = r.x - q.x, dy = r.y - q.y, t = Math.max(0, Math.min(1, ((p.at.x + 0.3 - q.x) * dx + (p.at.y + 0.3 - q.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(q.x + t * dx - p.at.x - 0.3, q.y + t * dy - p.at.y - 0.3) < 3.5; }));
    expect(near.length).toBeGreaterThanOrEqual(6);
    for (const p of lampPosts) expect(touch(bounds(p), FRONT)).toBe(false);
    expect(unpairedLampParts(g.solids, g.accents)).toEqual([]);
  });

  it("only wall and railing touch WHEEL_FRONT", () => {
    for (const s of g.solids) if (touch(bounds(s), FRONT)) expect(isWall(s) || isRail(s) || isPost(s), `${s.kind}/${s.mat}`).toBe(true);
  });

  it("nothing raised in front of the wheel", () => {
    for (const s of g.solids) expect(standsInFront(s), `${s.kind}/${s.mat} at ${JSON.stringify(bounds(s).min)}`).toBe(false);
  });
});

describe("fair ground (#514): walks and furniture", () => {
  it("walks: flat paving strips, main 4 wide at x 177..181 from −120 to −42, branches 3 wide; none touches a lot or WHEEL_FRONT", () => {
    const main = WALKS.find((w) => w.name === "main")!;
    expect(main).toMatchObject({ x0: 177, y0: -120, x1: 181, y1: -42 });
    for (const w of WALKS) if (w.name !== "main") expect(Math.min(w.x1 - w.x0, w.y1 - w.y0), w.name).toBe(3);
    expect(new Set(WALKS.map((w) => w.name))).toEqual(new Set(["main", "carousel", "wheel", "pier", "booths", "bumper"]));
    const strips = walkStrips(g.solids);
    expect(strips.length).toBe(WALKS.length);
    for (const s of strips) {
      expect(isFlat(s)).toBe(true);
      const b = bounds(s);
      expect(inLot(b), JSON.stringify(b.min)).toBe(false);
      expect(touch(b, FRONT)).toBe(false);
    }
  });

  it("planters at the plaza corners and the main crossing: concrete border 0.4 high, leaf/leafDark fill", () => {
    expect(PLANTERS).toHaveLength(6);
    expect(g.solids.filter(isBorder)).toHaveLength(6);
    const fills = g.solids.filter(isFill);
    expect(fills).toHaveLength(6);
    expect(new Set(fills.map((f) => f.mat))).toEqual(new Set(["leaf", "leafDark"]));
  });

  it("benches every ~12 u (≥ 8), a bin every two benches, 6 to 10 trees", () => {
    const benches = g.solids.filter(isBench).length;
    expect(benches).toBeGreaterThanOrEqual(8);
    expect(g.solids.filter(isBin)).toHaveLength(Math.floor(benches / 2));
    const trees = g.solids.filter(isTree).length;
    expect(trees).toBeGreaterThanOrEqual(6); expect(trees).toBeLessThanOrEqual(10);
  });

  it("walk lamps (≥ 8, so ≥ 14 lamps in all) and none in the autitos-chocadores box", () => {
    expect(lampPosts.length).toBeGreaterThanOrEqual(14);
    const lot = LOTS.find((l) => l.name === "bumper")!;
    for (const a of g.accents) if (a.kind === "dot") expect(a.at.x >= lot.x0 && a.at.x <= lot.x1 && a.at.y >= lot.y0 && a.at.y <= lot.y1).toBe(false);
  });

  it("no fence, bench, tree, bin or lamp inside a lot (the plaza excepted)", () => {
    for (const s of g.solids) if (isFence(s) || isBench(s) || isTree(s) || isBin(s) || isLampPost(s)) expect(inLot(bounds(s)), `${s.kind}/${s.mat} at ${JSON.stringify(bounds(s).min)}`).toBe(false);
  });

  it("no raised ground piece stands on any walk", () => {
    for (const s of g.solids) {
      if (isFlat(s)) continue;
      const b = bounds(s);
      for (const x of WALKS) expect(touch(b, box(x.x0, x.y0, x.x1, x.y1)), `${s.kind}/${s.mat} at ${JSON.stringify(b.min)} on ${x.name}`).toBe(false);
    }
  });

  it("the gate fence leaves the main walk open", () => {
    const gate = fair(createRng(7)).solids.filter((s) => s.kind === "prism" && s.mat === "steel" && s.at.y === -42.3);
    expect(gate.length).toBeGreaterThanOrEqual(2);
    for (const s of gate) expect(touch(bounds(s), box(177, -43, 181, -41))).toBe(false);
  });
});

describe("fair ground (#514): fences", () => {
  const fences = g.solids.filter(isFence);
  const lotBox = (name: string) => LOTS.find((l) => l.name === name)!;
  it("fences around coaster, bumper, carousel, drop and wheel; none on WHEEL_FRONT; none on the wheel lot's east side", () => {
    for (const name of ["coaster", "bumper", "carousel", "drop", "wheel"]) {
      const l = lotBox(name);
      expect(fences.filter((f) => touch(bounds(f), box(l.x0 - 1, l.y0 - 1, l.x1 + 1, l.y1 + 1))).length, name).toBeGreaterThanOrEqual(1);
    }
    for (const f of fences) expect(touch(bounds(f), FRONT)).toBe(false);
    const w = lotBox("wheel");
    expect(fences.filter((f) => { const b = bounds(f); return b.min.x >= w.x1 && b.max.x <= w.x1 + 1 && b.min.y >= w.y0 - 1 && b.max.y <= w.y1 + 1; })).toEqual([]);
  });

  it("fence piece count is pinned", () => {
    const per: Record<string, number> = {};
    for (const f of fences) per[FENCE_LOT.get(f)!] = (per[FENCE_LOT.get(f)!] ?? 0) + 1;
    expect(per).toEqual(PER_LOT);
    expect(fences).toHaveLength(69);
    for (const f of fences) expect(longestSide(f)).toBeLessThanOrEqual(6 + 1e-9);
  });

  it("a 3 u gap where the carousel and wheel branches arrive", () => {
    for (const name of ["carousel", "wheel"] as const) {
      const w = WALKS.find((x) => x.name === name)!;
      const span = box(w.x1 - 1, w.y0, w.x1 + 1, w.y1); // the fence line just west of the lot, over the branch's span
      expect(fences.filter((f) => touch(bounds(f), span)), name).toEqual([]);
      expect(fences.filter((f) => touch(bounds(f), box(w.x1 - 1, w.y0 - 6, w.x1 + 1, w.y0))).length, `${name} fenced north of the gap`).toBeGreaterThan(0);
    }
  });

  it("no raised ground solid overlaps a raised attraction solid in 3D, and no walk overlaps one in plan", () => {
    const mine = new Set(g.solids.map((s) => JSON.stringify(s)));
    const others = fair(createRng(7)).solids.filter((s) => !mine.has(JSON.stringify(s)) && !isFlat(s) && !(s.kind === "prism" && s.mat === "paving" && s.h === 0.3)); // the plaza paving carries the planters
    const ob = others.map(bounds);
    for (const s of g.solids) {
      const b = bounds(s);
      for (const o of ob) {
        const hit = isFlat(s) ? touch(b, o) : touch(b, o) && b.min.z < o.max.z && o.min.z < b.max.z;
        expect(hit, `${s.kind}/${s.mat} at ${JSON.stringify(b.min)} vs ${JSON.stringify(o.min)}`).toBe(false);
      }
    }
  });

  it("module budget: raised ≤ 260", () => {
    expect(g.solids.filter((s) => !isFlat(s)).length).toBeLessThanOrEqual(260);
  });
});

describe("fair ground (#531): bumper walk", () => {
  const lot = (name: string) => LOTS.find((l) => l.name === name)!;
  const bumper = lot("bumper"), food = lot("food"), main = WALKS.find((w) => w.name === "main")!;
  const ours = WALKS.filter((w) => w.name === "bumper");
  const w = ours[0]!;
  const bumperFences = g.solids.filter((s) => isFence(s) && FENCE_LOT.get(s) === "bumper");

  it("one bumper walk reaches the lot's south side over the entrance x 151..155", () => {
    expect(ours).toHaveLength(1);
    expect(w.y0).toBe(bumper.y1);
    expect(w.x0).toBeLessThanOrEqual(151); expect(w.x1).toBeGreaterThanOrEqual(155);
    expect(w.x0).toBeGreaterThanOrEqual(bumper.x0);
  });

  it("it is joined to the main walk", () => {
    expect(w.x1).toBe(main.x0);
    expect(main.y0 <= w.y0 && w.y1 <= main.y1).toBe(true);
  });

  it("it stays clear of the food court and every lot", () => {
    expect(inLot(box(w.x0, w.y0, w.x1, w.y1))).toBe(false);
    expect(w.y1).toBeLessThanOrEqual(food.y0);
  });

  it("the bumper fence opens over the walk and stays closed from the SW corner to it, on the west side and on the east side down to it", () => {
    expect(bumperFences.filter((f) => touch(bounds(f), box(w.x0, w.y0, w.x1, w.y1)))).toEqual([]);
    const south = bumperFences.map(bounds).filter((b) => b.min.y >= bumper.y1 && b.max.y <= bumper.y1 + 1);
    expect(Math.min(...south.map((b) => b.min.x)), "south run starts at the SW corner").toBeCloseTo(bumper.x0 - 0.7, 9);
    expect(Math.max(...south.map((b) => b.max.x)), "south run ends at the walk").toBeCloseTo(w.x0, 9);
    expect(south.reduce((n, b) => n + b.max.x - b.min.x, 0), "south run has no hole").toBeCloseTo(w.x0 - bumper.x0 + 0.7, 9);
    const east = bumperFences.map(bounds).filter((b) => b.min.x >= bumper.x1 && b.max.x <= bumper.x1 + 1);
    expect(Math.max(...east.map((b) => b.max.y)), "east side ends at the walk").toBeCloseTo(w.y0, 9);
    expect(bumperFences.filter((f) => touch(bounds(f), box(bumper.x0 - 1, bumper.y0, bumper.x0, bumper.y1))).length, "west").toBeGreaterThan(0);
    expect(bumperFences.filter((f) => touch(bounds(f), box(bumper.x1, bumper.y0, bumper.x1 + 1, bumper.y1))).length, "east").toBeGreaterThan(0);
  });
});

describe("fair ground (#514): the rng-placed pieces keep off it", () => {
  const scenes = [fair(createRng(7)), fair(zoneRng(SEED, "portfolio", 3)), ...Array.from({ length: 40 }, (_, i) => fair(createRng(i + 8)))];
  const ground = g.solids.filter((s) => !isFlat(s) || s.kind === "strip").map(bounds);
  it("no umbrella or hull touches a ground piece over the boats' 42 seeds", () => {
    scenes.forEach((s, k) => {
      for (const x of s.solids) {
        const umbrella = (x.kind === "cone" && x.r === 1.6) || (x.kind === "prism" && x.w === 0.25 && x.d === 0.25 && x.h === 2);
        if (!umbrella && x.kind !== "hull") continue;
        const b = bounds(x);
        expect(ground.some((o) => touch(b, o)), `scene ${k} ${x.kind} at ${JSON.stringify(b.min)}`).toBe(false);
      }
    });
  });
  it("no rng-placed solid (booths included) overlaps a ground piece over the same 42 seeds", () => {
    expect(JSON.stringify(scenes[0]!.solids.slice(0, g.solids.length))).toBe(JSON.stringify(g.solids)); // the slice below is the ground
    const gb = g.solids.map((x) => [x, bounds(x)] as const);
    scenes.forEach((s, k) => {
      for (const o of s.solids.slice(g.solids.length)) { // fair() emits the ground first
        if (isFlat(o) || (o.kind === "prism" && o.mat === "paving" && o.h === 0.3)) continue; // the plaza paving carries the planters
        const ob = bounds(o);
        for (const [x, b] of gb) {
          const hit = isFlat(x) ? touch(b, ob) : touch(b, ob) && b.min.z < ob.max.z && ob.min.z < b.max.z;
          if (hit) expect.fail(`scene ${k} ${o.kind}/${o.mat} at ${JSON.stringify(ob.min)} vs ${x.kind}/${x.mat}`);
        }
      }
    });
  }, 60_000);
});
