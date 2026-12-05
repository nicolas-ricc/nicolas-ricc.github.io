import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import { spotOf } from "../iso/spot-fixtures";
import { createRng } from "../map/seed";
import { BUMPER_TRACK, CAR_MATS, bumperCars } from "./fair-bumper";
import { FAIR_MATS, LOTS } from "./fair-kit";

const LOT = LOTS.find((l) => l.name === "bumper")!;
const EPS = 1e-6;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;
const inLot = (b: Bounds) => b.min.x >= LOT.x0 - EPS && b.max.x <= LOT.x1 + EPS && b.min.y >= LOT.y0 - EPS && b.max.y <= LOT.y1 + EPS;
const build = (seed = 7) => { const out: Solid[] = [], accents: Accent[] = []; bumperCars(out, accents, createRng(seed)); return { out, accents }; };
const prisms = (ss: Solid[]) => ss.filter((s): s is Solid & { kind: "prism" } => s.kind === "prism");
const polys = (ss: Solid[]) => ss.filter((s): s is Solid & { kind: "poly" } => s.kind === "poly");
const cars = (ss: Solid[]) => polys(ss).filter((s) => near(s.z, 0.3) && near(s.h, 0.6) && CAR_MATS.includes(s.mat));
const centre = (s: Solid & { kind: "poly" }) => ({ x: s.footprint.reduce((t, p) => t + p.x, 0) / s.footprint.length, y: s.footprint.reduce((t, p) => t + p.y, 0) / s.footprint.length });
const poles = (ss: Solid[]) => ss.filter((s): s is Solid & { kind: "cylinder" } => s.kind === "cylinder" && s.mat === "steel" && near(s.r, 0.1));

describe("fair-bumper (#518)", () => {
  it("the track is the lot's north 20 × 14", () => {
    expect(BUMPER_TRACK).toEqual({ x0: 143, y0: -70, x1: 163, y1: -56 });
    expect(LOT).toMatchObject({ x0: 143, y0: -70, x1: 163, y1: -54 });
  });

  it("every solid and accent lies inside the bumper lot, for seeds 1..50", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { out, accents } = build(seed);
      for (const s of out) expect(inLot(bounds(s)), `seed ${seed} ${s.kind}/${s.mat}`).toBe(true);
      for (const a of accents) for (const p of a.kind === "dot" ? [a.at] : a.pts) expect(inLot({ min: p, max: p })).toBe(true);
    }
  });

  it("at most 70 raised solids, no dot, two amber spots on the board", () => {
    const { out, accents } = build();
    expect(out.filter((s) => !isFlat(s)).length).toBeLessThanOrEqual(70);
    expect(out.filter((s) => !isFlat(s))).toHaveLength(68);
    expect(accents.filter((a) => a.kind === "dot")).toEqual([]);
    expect(accents).toHaveLength(2);
    for (const a of accents) {
      const s = spotOf(a);
      expect(s).not.toBeNull();
      expect(s!.color).toBe("amber");
      expect(s!.r).toBeCloseTo(0.6, 6);
      expect(s!.at.y).toBeCloseTo(-55.85, 6);
      expect(s!.at.z).toBeCloseTo(6.8, 6);
    }
  });

  it("every material is a fair material", () => {
    for (const s of build().out) expect(FAIR_MATS).toContain(s.mat);
  });

  it("asphalt track 20 × 14 with 8 rust rubber pieces 0.6 × 0.6 and a flat safety line", () => {
    const ps = prisms(build().out);
    const track = ps.filter((s) => s.mat === "asphalt");
    expect(track).toHaveLength(1);
    expect(track[0]).toMatchObject({ at: { x: 143, y: -70, z: 0 }, w: 20, d: 14 });
    const rubber = ps.filter((s) => s.mat === "rust");
    expect(rubber).toHaveLength(8);
    for (const r of rubber) { expect(Math.min(r.w, r.d)).toBeCloseTo(0.6, 6); expect(r.h).toBeCloseTo(0.6, 6); expect(r.at.z).toBeCloseTo(0.3, 6); }
    const line = ps.filter((s) => s.mat === "safety" && near(s.h, 0.02));
    expect(line).toHaveLength(4);
    for (const l of line) { expect(l.at.z).toBeCloseTo(0.3, 6); expect(Math.min(l.w, l.d)).toBeCloseTo(0.15, 6); }
  });

  it("six steel posts up to the mesh, 11 beams at z 5, copper roof on top", () => {
    const ps = prisms(build().out);
    const posts = ps.filter((s) => s.mat === "steel" && near(s.w, 0.4) && near(s.d, 0.4));
    expect(posts).toHaveLength(6);
    for (const p of posts) expect(p.at.z + p.h).toBeCloseTo(5, 6);
    const beams = ps.filter((s) => s.mat === "steel" && near(s.at.z, 5) && near(s.h, 0.3));
    expect(beams).toHaveLength(11);
    expect(beams.filter((b) => near(b.w, 20))).toHaveLength(5);
    expect(beams.filter((b) => near(b.d, 14))).toHaveLength(6);
    const roof = ps.filter((s) => s.mat === "copper");
    expect(roof).toHaveLength(1);
    expect(roof[0]).toMatchObject({ w: 20, d: 14 });
    expect(roof[0]!.at.z).toBeCloseTo(5.3, 6);
    expect(roof[0]!.h).toBeCloseTo(0.3, 6);
  });

  it("sign: safety board on the south face with relief letters ≤ 0.3", () => {
    const ps = prisms(build().out);
    const board = ps.filter((s) => s.mat === "safety" && s.h >= 1);
    expect(board).toHaveLength(1);
    expect(board[0]!.d).toBeLessThanOrEqual(0.3);
    const letters = ps.filter((s) => s.mat === "whitewash" && s.at.z >= 5.3 - EPS);
    expect(letters).toHaveLength(6);
    for (const l of letters) { expect(l.d).toBeLessThanOrEqual(0.3 + EPS); expect(l.at.y).toBeGreaterThanOrEqual(board[0]!.at.y + board[0]!.d - EPS); }
  });

  it("8 cars in 3 colours, each with a seat and a pole that reaches the mesh", () => {
    const { out } = build();
    const cs = cars(out);
    expect(cs).toHaveLength(8);
    expect(new Set(cs.map((c) => c.mat)).size).toBe(3);
    expect(polys(out).filter((s) => s.mat === "navy")).toHaveLength(8);
    const ps = poles(out);
    expect(ps).toHaveLength(8);
    for (const p of ps) { expect(p.at.z + p.h).toBeGreaterThanOrEqual(5 - EPS); expect(p.at.z + p.h).toBeLessThanOrEqual(5.3); }
    const seats = polys(out).filter((s) => s.mat === "navy").map(centre);
    for (const c of cs) {
      const m = centre(c);
      expect(seats.filter((q) => Math.hypot(q.x - m.x, q.y - m.y) <= 0.3)).toHaveLength(1); // its own seat, 0.2 behind the centre
      expect(ps.filter((p) => Math.hypot(p.at.x - m.x, p.at.y - m.y) <= 0.7)).toHaveLength(1); // its own pole, 0.6 behind the centre
    }
  });

  it("cars stay inside the rubber ring and apart for seeds 1..50", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const cs = cars(build(seed).out);
      expect(cs).toHaveLength(8);
      for (const c of cs) for (const p of c.footprint) {
        expect(p.x >= 143.6 && p.x <= 162.4 && p.y >= -69.4 && p.y <= -56.6, `seed ${seed} (${p.x}, ${p.y})`).toBe(true);
      }
      const ms = cs.map(centre);
      for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) expect(Math.hypot(ms[i]!.x - ms[j]!.x, ms[i]!.y - ms[j]!.y)).toBeGreaterThanOrEqual(2);
    }
  });

  it("headings come from the rng", () => {
    expect(JSON.stringify(cars(build(7).out))).not.toBe(JSON.stringify(cars(build(8).out)));
    expect(JSON.stringify(build(7))).toBe(JSON.stringify(build(7)));
  });

  it("queue: 3 steel rails 0.2 × 1, 2 steps and a 1.5 × 1.5 × 2.2 booth south of the track", () => {
    const ps = prisms(build().out);
    const rails = ps.filter((s) => s.mat === "steel" && near(s.d, 0.2) && near(s.h, 1));
    expect(rails).toHaveLength(3);
    for (const r of rails) expect(r.at.y).toBeGreaterThanOrEqual(BUMPER_TRACK.y1 - EPS);
    const steps = ps.filter((s) => s.mat === "concrete");
    expect(steps).toHaveLength(2);
    for (const s of steps) { expect(s.at.y).toBeGreaterThanOrEqual(BUMPER_TRACK.y1 - EPS); expect(s.h).toBeLessThan(0.3); }
    const booth = ps.filter((s) => s.mat === "whitewash" && s.at.z === 0);
    expect(booth).toHaveLength(1);
    expect(booth[0]).toMatchObject({ w: 1.5, d: 1.5, h: 2.2 });
    expect(booth[0]!.at.y).toBeGreaterThanOrEqual(BUMPER_TRACK.y1 - EPS);
  });
});
