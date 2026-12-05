import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { isBehind } from "../iso/depth";
import { convexHull, type Vec3 } from "../iso/geometry";
import { Z_SCALE, project } from "../iso/project";
import { bounds, tessellateAll, wheelPoint, type Solid } from "../iso/solids";
import { pointInPolygon } from "../map/geo";
import { createRng } from "../map/seed";
import { DROP, FLUME_PATH, WHEEL, coasterAt, coasterLength, dropSolids, fair, flume, flumeAt, flumeLength } from "./fair";
import { DROP_CYCLE_MS, DROP_RISE_MS, DROP_STEP_MS, LOG_DROP_SPEED, LOG_LIFT_SPEED, LOG_SPEED, NEON_OFF_R, NEON_R, NEON_STEP_MS, WHEEL_LIGHT_STEP_MS, WHEEL_PERIOD_MS, WHEEL_STEP_MS, createFairAnim } from "./fair-anim";

const setup = (reducedMotion = false) => createFairAnim(fair(createRng(7)), { reducedMotion });

describe("fair-anim", () => {
  it("the wheel turns once in 40 s and redraws every 250 ms; its lights run along both rims", () => {
    const a = setup();
    expect(a.angle()).toBe(0);
    expect(a.tick(WHEEL_STEP_MS).wheel).toBe(true); expect(a.tick(50).wheel).toBe(false);
    // The clock stays between 300 ms and 40 000 ms: it never completes the turn.
    for (let t = WHEEL_STEP_MS + 50; t + 500 < WHEEL_PERIOD_MS; t += 500) a.tick(500);
    expect(a.angle()).toBeGreaterThan(6.2); expect(a.angle()).toBeLessThan(2 * Math.PI);
    expect(a.wheelLights().length).toBeLessThanOrEqual(40);
    // The lights run more often than the wheel (150 ms versus 250 ms): after a light step without a wheel
    // step, the wheel on screen is still the one drawn before (`drawn`), so the lights have to
    // land on its rims, i.e. read the wheel's quantized angle and not the continuous clock.
    const drawn = a.wheel()[0]!;
    if (drawn.kind !== "wheel") throw new Error("the wheel is not kind wheel");
    const before = a.wheelLights();
    expect(a.tick(WHEEL_LIGHT_STEP_MS).wheel).toBe(false);
    const lights = a.wheelLights();
    const rim = (rho: number) => Array.from({ length: WHEEL.sides }, (_, k) => wheelPoint(drawn.at, drawn.angle + (2 * Math.PI * k) / WHEEL.sides, rho));
    const outer = rim(WHEEL.r - WHEEL.width / 2), inner = rim(WHEEL.innerRim - WHEEL.width / 2);
    const slot = (l: Accent, pts: Vec3[]) => pts.findIndex((s) => l.kind === "dot" && Math.hypot(s.x - l.at.x, s.y - l.at.y, s.z - l.at.z) < 1e-9);
    expect(lights).toHaveLength(40);
    for (const l of lights) { expect(l.kind).toBe("dot"); expect(slot(l, outer) >= 0 || slot(l, inner) >= 0).toBe(true); }
    for (const pts of [outer, inner]) {
      const on = lights.filter((l) => slot(l, pts) >= 0);
      expect(on).toHaveLength(WHEEL.sides); // one per section of the rim
      const color = (k: number) => on.find((l) => slot(l, pts) === k)!.color;
      for (let k = 0; k < WHEEL.sides; k++) expect(color(k)).not.toBe(color((k + 1) % WHEEL.sides)); // neighbouring sections alternate
      const prev = (k: number) => before.find((l) => slot(l, pts) === k)!.color;
      for (let k = 0; k < WHEEL.sides; k++) expect(prev(k)).toBe(color((k + 1) % WHEEL.sides)); // one light step moves the pattern one section
    }
  });
  it("the train never leaves the track, climbs slowly and descends fast", () => {
    const a = setup();
    const L = coasterLength();
    let prev = a.trainDist(), prevSeg = coasterAt(prev).seg;
    for (let t = 0; t < 60; t++) {
      a.tick(1000);
      const d = a.trainDist(), p = coasterAt(d);
      const moved = ((d - prev) % L + L) % L; prev = d;
      expect(moved).toBeGreaterThan(0); expect(moved).toBeLessThanOrEqual(9.01);
      if (prevSeg < 6 && p.seg < 6) expect(moved).toBeLessThanOrEqual(3.01); // the speed is decided at the start of the tick
      prevSeg = p.seg;
      // each car's body rides its own track point (#515): plan centre within the bogie chord's offset (≤ 1.1 × sine of 11.25° ≈ 0.215 at a 22.5° helix vertex) of coasterAt(d − 2.6i); the exact midpoint is pinned in fair-coaster.test.ts
      a.train().filter((_, k) => k % 3 === 0).forEach((s, i) => { const b = bounds(s), q = coasterAt(d - 2.6 * i); expect(Math.hypot((b.min.x + b.max.x) / 2 - q.x, (b.min.y + b.max.y) / 2 - q.y)).toBeLessThan(0.25); });
    }
  });
  it("the gondola rises for 6 s, waits 1 s, falls in 0.6 s and returns to the base at the end of the cycle", () => {
    const a = setup();
    expect(a.dropZ()).toBe(1);
    for (let t = 0; t < 6000; t += 100) a.tick(100);
    expect(a.dropZ()).toBeCloseTo(DROP.h - 3, 1);
    a.tick(1000); expect(a.dropZ()).toBeCloseTo(DROP.h - 3, 1);
    a.tick(600); expect(a.dropZ()).toBeCloseTo(1, 1);
    a.tick(DROP_CYCLE_MS - 7600); expect(a.dropZ()).toBeCloseTo(1, 1);
    expect(a.drop()).toHaveLength(17);
  });
  it("the hall's signs alternate every 500 ms; with reduced-motion nothing changes and the wheel has its 40 fixed lights", () => {
    const a = setup();
    const s0 = a.signs()[0]!.color; a.tick(500); expect(a.signs()[0]!.color).not.toBe(s0);
    const r = setup(true);
    expect(r.tick(1000)).toEqual({ wheel: false, lights: false, train: false, drop: false, signs: false, neon: false, logs: false });
    expect(r.wheelLights()).toHaveLength(40); expect(r.angle()).toBe(0);
  });
});

const dots = (a: Accent[]) => a.flatMap((x) => (x.kind === "dot" ? [x] : []));
const on = (pts: Vec3[], a: Accent[]) => dots(a).filter((d) => pts.some((p) => p.x === d.at.x && p.y === d.at.y && p.z === d.at.z));

describe("fair-anim neon", () => {
  it("frame 0 and reduced motion: 4 marquee, 2 climb, the column at rest in magentaBleed (except the light inside the gondola); only cyan/magenta", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false }), r = createFairAnim(s, { reducedMotion: true });
    const f0 = a.neon();
    expect(on(s.neon.marquee, f0)).toHaveLength(4);
    expect(on(s.neon.lift, f0)).toHaveLength(2);
    // the lowest light (z 3) is above the gondola at the base (z 1, backrests top at 2.9) and on the mast's south face: no longer hidden
    // measured #517: 6 lights at rest (5 with the old 1 × 1 mast, whose seats reached z 3.2 and hid the lowest one)
    expect(on(s.neon.column, f0).map((d) => [d.color, d.r])).toEqual(Array(6).fill(["magentaBleed", 0.25]));
    for (const x of f0) expect(x.color).toMatch(/^(cyan|magenta)/);
    expect(r.neon()).toEqual(f0);
    expect(r.tick(1000).neon).toBe(false);
    expect(r.neon()).toEqual(f0);
  });
  it("the marquee runs every 200 ms and each position keeps its color (even cyan, odd magenta)", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    const m0 = on(s.neon.marquee, a.neon());
    expect(a.tick(NEON_STEP_MS).neon).toBe(true);
    const m1 = on(s.neon.marquee, a.neon());
    expect(m1).toHaveLength(4); expect(m1).not.toEqual(m0);
    for (let t = 0; t < 16; t++) {
      for (const d of on(s.neon.marquee, a.neon())) {
        const k = s.neon.marquee.findIndex((p) => p.x === d.at.x);
        expect(d.color).toBe(k % 2 === 0 ? "cyan" : "magenta"); expect(d.r).toBe(0.35);
      }
      a.tick(NEON_STEP_MS);
    }
  });
  it("the column redraws on every gondola step, even if the neon step does not change", () => {
    const a = createFairAnim(fair(createRng(7)), { reducedMotion: false });
    const c = a.tick(100);
    expect(c.drop).toBe(true); expect(c.neon).toBe(true);
  });
  it("the climb runs upward with two cyanMid lights", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    const idx = () => on(s.neon.lift, a.neon()).map((d) => s.neon.lift.findIndex((p) => p.x === d.at.x && p.y === d.at.y && p.z === d.at.z)).sort((x, y) => x - y);
    expect(idx()).toEqual([0, 1]);
    a.tick(NEON_STEP_MS); expect(idx()).toEqual([1, 2]);
    for (const d of on(s.neon.lift, a.neon())) expect(d.color).toBe("cyanMid");
  });
  it("the column rises with the gondola: at the top the five lower ones in magenta, at the base none", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    for (let t = 0; t < DROP_RISE_MS + 500; t += 100) a.tick(100);
    // the gondola reaches DROP.h − 3 = 21 and the last light is at drop.h − 2 = 22: inside the gondola, hidden (#396)
    expect(on(s.neon.column, a.neon()).map((d) => d.color)).toEqual(Array(5).fill("magenta"));
    for (let t = 0; t < DROP_CYCLE_MS - DROP_RISE_MS - 500 + 100; t += 100) a.tick(100);
    expect(on(s.neon.column, a.neon()).every((d) => d.color === "magentaBleed")).toBe(true);
    const b = createFairAnim(s, { reducedMotion: false });
    for (let t = 0; t < DROP_RISE_MS / 2; t += 100) b.tick(100);
    expect(new Set(on(s.neon.column, b.neon()).map((d) => d.color))).toEqual(new Set(["magenta", "magentaBleed"]));
  });
});

describe("fair-anim #327: ghost and mirror neons", () => {
  it("ghost: four of 8 lit at frame 0, magenta/magentaMid by position, runs with the clock; still under reduced motion", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false }), r = createFairAnim(s, { reducedMotion: true });
    const g0 = on(s.neon.ghost, a.neon());
    expect(g0).toHaveLength(4);
    for (const d of g0) { const k = s.neon.ghost.findIndex((p) => p.x === d.at.x); expect(d.color).toBe(k % 2 === 0 ? "magenta" : "magentaMid"); }
    expect(on(s.neon.ghost, r.neon())).toEqual(g0);
    a.tick(NEON_STEP_MS);
    expect(on(s.neon.ghost, a.neon())).not.toEqual(g0);
  });
  it("mirror: chase of 2 cyan lights over 6", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    const idx = () => on(s.neon.mirror, a.neon()).map((d) => s.neon.mirror.findIndex((p) => p.x === d.at.x)).sort((x, y) => x - y);
    expect(idx()).toEqual([0, 1]);
    a.tick(NEON_STEP_MS); expect(idx()).toEqual([1, 2]);
    for (const d of on(s.neon.mirror, a.neon())) expect(d.color).toBe("cyan");
  });
});

describe("fair-anim #327: logs", () => {
  const L = flumeLength();
  it("frame 0 at the start; tick(1000) moves logDist by 2 on the lift and marks the layer", () => {
    const a = setup();
    expect(a.logDist()).toBe(0);
    const head = a.logs()[0]!;
    expect(head.kind === "hull" && head.at).toEqual(FLUME_PATH[0]);
    const c = a.tick(1000);
    expect(c.logs).toBe(true);
    expect(a.logDist()).toBeCloseTo(LOG_LIFT_SPEED, 9);
  });
  it("4 u/s on the flat, 12 on the drop, and back to the start after the bay", () => {
    expect([LOG_SPEED, LOG_LIFT_SPEED, LOG_DROP_SPEED]).toEqual([4, 2, 12]);
    const a = setup();
    let prev = a.logDist(), wrapped = false;
    // 400 steps (200 before #513): the channel is longer on its new land (the shore is farther east), so a lap takes more than 20 s
    for (let t = 0; t < 400; t++) {
      const seg = flumeAt(prev).seg;
      a.tick(100);
      const d = a.logDist(), moved = (((d - prev) % L) + L) % L;
      expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThan(L);
      expect(moved).toBeCloseTo([LOG_LIFT_SPEED, LOG_SPEED, LOG_DROP_SPEED][seg]! / 10, 6);
      if (d < prev) wrapped = true;
      prev = d;
    }
    expect(wrapped).toBe(true);
    const b = setup(); b.tick(5000); b.tick(5000); expect(b.logDist()).toBeLessThan(L);
  });
  it("reduced motion: logs stay at the start and the layer is never marked", () => {
    const r = setup(true);
    const l0 = r.logs();
    expect(r.tick(1000).logs).toBe(false);
    expect(r.logDist()).toBe(0); expect(r.logs()).toEqual(l0);
  });
  it("logs never cross a foreign static solid (only the flume's and the boardwalk they ride over)", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    const own: Solid[] = []; flume(own, []);
    const ownB = own.map(bounds);
    const same = (b: ReturnType<typeof bounds>) => ownB.some((o) => o.min.x === b.min.x && o.min.y === b.min.y && o.max.x === b.max.x && o.max.y === b.max.y && o.min.z === b.min.z);
    const foreign = s.solids.map(bounds).filter((b) => !same(b));
    for (let t = 0; t < 60; t++) {
      for (const l of a.logs()) { const lb = bounds(l); for (const f of foreign) { const hit = lb.min.x < f.max.x && f.min.x < lb.max.x && lb.min.y < f.max.y && f.min.y < lb.max.y && lb.min.z < f.max.z && f.min.z < lb.max.z; expect(hit).toBe(false); } }
      a.tick(500);
    }
  });
});

/** Oracle of #396: inside the gondola's z span, or projected inside the silhouette of one of its solids while behind it. */
function hidden(at: Vec3, gondola: Solid[]): boolean {
  const bs = gondola.map(bounds);
  if (Math.min(...bs.map((b) => b.min.z)) <= at.z && at.z <= Math.max(...bs.map((b) => b.max.z))) return true;
  return byProjection(at, gondola);
}
function byProjection(at: Vec3, gondola: Solid[]): boolean {
  const p = project(at);
  return gondola.some((s) => {
    const hull = convexHull(tessellateAll(s).flatMap((f) => f.pts.map(project)));
    return isBehind({ min: at, max: at }, bounds(s)) && pointInPolygon(p.x, p.y, hull.flatMap((q) => [q.x, q.y]));
  });
}

/** Independent cross-check: march the ray toward the camera (Z_SCALE, Z_SCALE, 1) through the ring octagon in plan and the seat boxes, with no projection or hull. */
function rayHits(at: Vec3, z: number): boolean {
  const ring = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return [DROP.x + 2.4 * Math.cos(a), DROP.y + 2.4 * Math.sin(a)]; }).flat();
  const seats = dropSolids(z).slice(1).map(bounds);
  for (let t = 1e-3; t < 6; t += 2e-3) {
    const q = { x: at.x + Z_SCALE * t, y: at.y + Z_SCALE * t, z: at.z + t };
    if (q.z > z && q.z < z + 1.4 && pointInPolygon(q.x, q.y, ring)) return true;
    if (seats.some((b) => b.min.x < q.x && q.x < b.max.x && b.min.y < q.y && q.y < b.max.y && b.min.z < q.z && q.z < b.max.z)) return true;
  }
  return false;
}

describe("fair-anim #396: the gondola hides the column lights", () => {
  it("over the whole cycle no column dot is emitted inside or behind the gondola silhouette, and the rest still are", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    for (const p of s.neon.column) { expect(p.x).toBe(DROP.x); expect(p.y).toBe(DROP.y + 1.25); }
    let projOnly = 0, any = 0;
    for (let t = 0; t < DROP_CYCLE_MS; t += DROP_STEP_MS) {
      const z = a.dropZ(), g = dropSolids(z), col = on(s.neon.column, a.neon());
      for (const d of col) expect(hidden(d.at, g)).toBe(false);
      expect(col).toEqual(s.neon.column.filter((p) => !hidden(p, g)).map((p) => (p.z <= z ? { kind: "dot", at: p, r: NEON_R, color: "magenta" } : { kind: "dot", at: p, r: NEON_OFF_R, color: "magentaBleed" })));
      if (s.neon.column.some((p) => hidden(p, g))) any++;
      if (s.neon.column.some((p) => (p.z < z || p.z > z + 2.2) && byProjection(p, g))) projOnly++;
      for (const p of s.neon.column) if (p.z < z || p.z > z + 2.2) expect(byProjection(p, g)).toBe(rayHits(p, z));
      a.tick(DROP_STEP_MS);
    }
    expect(any).toBeGreaterThan(0);
    expect(projOnly).toBeGreaterThan(0);
  });
  it("halfway up (3000 ms, z = 11) only the 10.6 dot is hidden, by projection", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false });
    for (let t = 0; t < 3000; t += 100) a.tick(100);
    expect(a.dropZ()).toBeCloseTo(11, 9);
    // measured #517: same list with the new 2.4 mast, the column on its south face (DROP.y + 1.25) and the backrest ring; the 10.6 dot is still the only one behind the ring
    // ray from (150, −263.2, 10.6) toward the camera reaches z 11 at (0.56, 1.36) from the axis: 1.47 < 2.22, inside the ring
    const idx = on(s.neon.column, a.neon()).map((d) => [s.neon.column.findIndex((p) => p.z === d.at.z), d.color]);
    expect(idx).toEqual([[0, "magenta"], [1, "magenta"], [3, "magentaBleed"], [4, "magentaBleed"], [5, "magentaBleed"]]);
  });
  it("reduced motion: same as today, with no dot hidden at the base (measured #517)", () => {
    const s = fair(createRng(7)), a = createFairAnim(s, { reducedMotion: false }), r = createFairAnim(s, { reducedMotion: true });
    expect(on(s.neon.column, r.neon())).toEqual(s.neon.column.map((at) => ({ kind: "dot", at, r: NEON_OFF_R, color: "magentaBleed" })));
    const rest = (x: Accent[]) => x.filter((d) => !on(s.neon.column, [d]).length);
    expect(rest(r.neon())).toEqual(rest(a.neon()));
    expect(on(s.neon.marquee, r.neon())).toHaveLength(4); expect(on(s.neon.lift, r.neon())).toHaveLength(2);
    expect(on(s.neon.ghost, r.neon())).toHaveLength(4); expect(on(s.neon.mirror, r.neon())).toHaveLength(2);
  });
});
