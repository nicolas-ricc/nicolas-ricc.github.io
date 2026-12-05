import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { v3, type Vec3 } from "../iso/geometry";
import { bounds, isFlat, tessellate, tessellateAll, wheelPoint, type Bounds, type Solid } from "../iso/solids";
import * as fairModule from "./fair";
import * as kit from "./fair-kit";
import { LOTS } from "./fair-kit";
import { WHEEL, standsInFront, wheelLightPoints, wheelSolid, wheelSupport } from "./fair-wheel";

type V = { x: number; y: number };
const LOT = LOTS.find((l) => l.name === "wheel")!;
const EPS = 1e-6, S = Math.SQRT1_2, MATS = ["signal", "safety", "livery"];
/** World point of the wheel frame: `u` along the plane (1, −1), `n` along its normal (1, 1). */
const P = (u: number, n: number): V => ({ x: WHEEL.x + S * (u + n), y: WHEEL.y + S * (n - u) });
const inLot = (b: Bounds) => b.min.x >= LOT.x0 - EPS && b.max.x <= LOT.x1 + EPS && b.min.y >= LOT.y0 - EPS && b.max.y <= LOT.y1 + EPS;
const build = () => { const out: Solid[] = [], accents: Accent[] = []; wheelSupport(out, accents); return { out, accents }; };
const near = (a: V, b: V, tol = 1e-6) => Math.hypot(a.x - b.x, a.y - b.y) <= tol;
/** Distance from `p` to the segment from a to b in 3D. */
const toSegment = (p: Vec3, a: Vec3, b: Vec3) => {
  const d = v3(b.x - a.x, b.y - a.y, b.z - a.z), l2 = d.x * d.x + d.y * d.y + d.z * d.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.y - a.y) * d.y + (p.z - a.z) * d.z) / l2));
  return Math.hypot(a.x + d.x * t - p.x, a.y + d.y * t - p.y, a.z + d.z * t - p.z);
};
/** Plan polygon of a solid: poly footprint, otherwise its box. */
const plan = (s: Solid): V[] => {
  if (s.kind === "poly") return s.footprint;
  const b = bounds(s);
  return [{ x: b.min.x, y: b.min.y }, { x: b.max.x, y: b.min.y }, { x: b.max.x, y: b.max.y }, { x: b.min.x, y: b.max.y }];
};
/** Separating axis test for convex plan polygons (touching counts as separated). */
const separated = (a: V[], b: V[]) => {
  for (const poly of [a, b]) for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!, q = poly[(i + 1) % poly.length]!, ax = -(q.y - p.y), ay = q.x - p.x;
    const pa = a.map((v) => v.x * ax + v.y * ay), pb = b.map((v) => v.x * ax + v.y * ay);
    if (Math.max(...pa) <= Math.min(...pb) + EPS || Math.max(...pb) <= Math.min(...pa) + EPS) return true;
  }
  return false;
};
const sides = (s: Solid) => { if (s.kind !== "poly") return []; const f = s.footprint; return f.map((p, i) => Math.hypot(f[(i + 1) % f.length]!.x - p.x, f[(i + 1) % f.length]!.y - p.y)).sort((a, b) => a - b); };
const angles = Array.from({ length: 72 }, (_, k) => (2 * Math.PI * k) / 72);

describe("fair-wheel (#516): the wheel", () => {
  it("wheelSolid: 12 gondolas in signal/safety/livery with whitewash roofs and an inner rim at 16", () => {
    expect(WHEEL).toMatchObject({ x: 232, y: -78, r: 20, hub: 23, sides: 20, innerRim: 16, width: 1.2 });
    expect(wheelSolid(0.3)).toMatchObject({ kind: "wheel", at: { x: 232, y: -78, z: 23 }, r: 20, width: 1.2, mat: "steel", sides: 20, angle: 0.3, innerRim: 16,
      gondolas: { w: 1.6, d: 1.2, h: 1.4, n: 12, mats: MATS, roof: "whitewash" } });
    const f = tessellateAll(wheelSolid(0)).filter((x) => x.mat !== "steel");
    const groups = Array.from({ length: f.length / 12 }, (_, k) => f.slice(k * 12, k * 12 + 6));
    expect(groups).toHaveLength(12);
    for (let i = 0; i < 12; i++) expect(groups[i]![0]!.mat).toBe(MATS[i % 3]);
    for (let i = 0; i + 3 < 12; i++) expect(groups[i]![0]!.mat).toBe(groups[i + 3]![0]!.mat);
  });

  it("the animated wheel stays inside the wheel lot at every angle", () => {
    for (const a of angles) expect(inLot(bounds(wheelSolid(a))), `angle ${a.toFixed(3)}`).toBe(true);
  });

  it("the wheel tessellates to ≤ 400 faces", () => {
    expect(tessellate(wheelSolid(0)).length).toBeLessThanOrEqual(400);
  });

  it("the wheel module is the only home of the wheel: the kit exports no WHEEL, wheelSolid or standsInFront", () => {
    expect("WHEEL" in kit).toBe(false); expect("wheelSolid" in kit).toBe(false); expect("standsInFront" in kit).toBe(false);
  });

  it("fair re-exports the module's WHEEL, wheelSolid and wheelSupport", () => {
    expect(fairModule.WHEEL).toBe(WHEEL); expect(fairModule.wheelSolid).toBe(wheelSolid); expect(fairModule.wheelSupport).toBe(wheelSupport);
  });
});

describe("fair-wheel (#516): the support", () => {
  it("every support solid and accent lies inside the wheel lot", () => {
    const { out, accents } = build();
    for (const s of out) expect(inLot(bounds(s)), `${s.kind}/${s.mat}`).toBe(true);
    for (const a of accents) for (const p of a.kind === "dot" ? [a.at] : a.pts) expect(inLot({ min: p, max: p })).toBe(true);
  });

  it("at most 60 raised solids; no dot", () => {
    const { out, accents } = build();
    expect(out.filter((s) => !isFlat(s)).length).toBeLessThanOrEqual(60);
    expect(out.filter((s) => !isFlat(s))).toHaveLength(24); // measured #516: plan A11
    expect(accents.length).toBeGreaterThan(0);
    expect(accents.every((a) => a.kind === "poly")).toBe(true);
  });

  it("no support solid stands in front of the wheel", () => {
    for (const s of build().out) expect(standsInFront(s), `${s.kind}/${s.mat}`).toBe(false);
  });

  it("the static pieces on the camera side of the wheel's plane are the declared ones (plan A16): the front frame, its footings and one rail post", () => {
    // These are painted under the animated wheel (static solids go below animated ones); the AABB rule lets them through
    // because they sit inside the wheel's box. Anything new on this side has to be added here on purpose.
    const centreN = (s: Solid) => { const b = bounds(s); return S * ((b.min.x + b.max.x) / 2 - WHEEL.x + (b.min.y + b.max.y) / 2 - WHEEL.y); };
    const front = build().out.filter((s) => centreN(s) > 0.5);
    expect(front.map((s) => `${s.kind}/${s.mat}/${centreN(s).toFixed(1)}`).sort()).toEqual(["beam/steel/2.4", "beam/steel/2.4", "beam/steel/2.4", "poly/steel/1.9", "prism/concrete/2.4", "prism/concrete/2.4"]);
  });

  it("no rim light lands on a gondola's hang point", () => {
    const w = wheelSolid(0.37);
    if (w.kind !== "wheel" || !w.gondolas?.n) throw new Error("wheel with gondolas expected");
    const n = w.gondolas.n, hangs = Array.from({ length: n }, (_, k) => wheelPoint(w.at, w.angle + (2 * Math.PI * (k + 0.5)) / n, w.r - w.width / 2));
    for (const l of wheelLightPoints(w.at, w.angle, 0)) if (l.kind === "dot") for (const h of hangs) expect(Math.hypot(l.at.x - h.x, l.at.y - h.y, l.at.z - h.z)).toBeGreaterThan(1); // beyond the roof's half width (0.8 + 0.2); measured #516: the closest is 1.02
  });

  it("an A-frame on each side: two sloping steel legs from footings to the axle, a brace at mid height", () => {
    const { out } = build();
    const beams = out.filter((s): s is Extract<Solid, { kind: "beam" }> => s.kind === "beam" && s.mat === "steel");
    const footings = out.filter((s) => s.kind === "prism" && s.mat === "concrete" && s.w === 1.6 && s.d === 1.6 && s.h === 0.4);
    expect(footings).toHaveLength(4);
    for (const n of [-2.4, 2.4]) {
      const legs = beams.filter((b) => near(b.to, P(0, n)) && Math.abs(b.to.z - 23) < EPS && Math.abs(b.from.z - 0.4) < EPS);
      expect(legs, `frame n ${n}`).toHaveLength(2);
      for (const u of [-13, 13]) {
        const leg = legs.find((b) => near(b.from, P(u, n)));
        expect(leg, `leg u ${u} n ${n}`).toBeDefined();
        expect(footings.some((f) => { const b = bounds(f); return near({ x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2 }, P(u, n)); })).toBe(true);
      }
      const brace = beams.find((b) => Math.abs(b.from.z - 11.5) < EPS && Math.abs(b.to.z - 11.5) < EPS && legs.every((l) => Math.min(toSegment(b.from, l.from, l.to), toSegment(b.to, l.from, l.to)) < 1e-6));
      expect(brace, `brace n ${n}`).toBeDefined();
    }
  });

  it("boarding platform 8 × 4 with 3 steps and a railing; every gondola clears it", () => {
    const { out } = build();
    const deck = out.filter((s) => s.kind === "poly" && s.mat === "deck");
    const platform = deck.filter((s) => s.kind === "poly" && s.h === 1.2);
    expect(platform).toHaveLength(1);
    const sd = sides(platform[0]!);
    expect(sd[0]).toBeCloseTo(4, 6); expect(sd[3]).toBeCloseTo(8, 6);
    const steps = deck.filter((s) => s.kind === "poly" && s.h < 1.2).map((s) => ({ s, u: (() => { const b = bounds(s), cx = (b.min.x + b.max.x) / 2 - WHEEL.x, cy = (b.min.y + b.max.y) / 2 - WHEEL.y; return S * (cx - cy); })() }));
    expect(steps).toHaveLength(3);
    steps.sort((a, b) => b.u - a.u); // from the platform towards −u
    for (let k = 1; k < 3; k++) { expect(steps[k]!.u).toBeLessThan(steps[k - 1]!.u); expect((steps[k]!.s as { h: number }).h).toBeLessThan((steps[k - 1]!.s as { h: number }).h); }
    expect(steps[0]!.u).toBeLessThan(-4 + EPS);
    const rails = out.filter((s) => s.kind === "poly" && s.mat === "steel" && s.z === 2);
    expect(rails.length).toBeGreaterThanOrEqual(2);
    const railTop = Math.max(...out.filter((s) => s.kind === "poly" && s.mat === "steel").map((s) => bounds(s).max.z));
    expect(railTop).toBeCloseTo(2.12, 6);
    for (const a of angles) for (const f of tessellateAll(wheelSolid(a))) for (const p of f.pts) expect(p.z, `angle ${a.toFixed(3)}`).toBeGreaterThan(railTop);
  });

  it("support pieces do not overlap in plan", () => {
    const { out } = build();
    const pieces = out.filter((s) => (s.kind === "prism" && (s.mat === "concrete" || s.mat === "whitewash" || s.mat === "rust")) || (s.kind === "poly" && s.mat === "deck"));
    expect(pieces.length).toBe(4 + 1 + 3 + 1 + 1); // footings, platform, steps, booth, motor
    for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) expect(separated(plan(pieces[i]!), plan(pieces[j]!)), `${pieces[i]!.mat} × ${pieces[j]!.mat}`).toBe(true);
  });

  it("ticket booth 2 × 2 × 2.4 with a flat sign; motor box rust 1.6 × 1.2 × 1 beside a leg; hub sign", () => {
    const { out, accents } = build();
    const booth = out.find((s) => s.kind === "prism" && s.mat === "whitewash");
    expect(booth).toMatchObject({ at: { x: 217.5, y: -68.5, z: 0 }, w: 2, d: 2, h: 2.4 });
    const bb = bounds(booth!);
    expect(bb.max.x + bb.max.y).toBeLessThan(WHEEL.x + WHEEL.y); // behind the wheel's plane
    const signs = accents.filter((a) => a.kind === "poly");
    expect(signs.some((a) => a.kind === "poly" && a.pts.every((p) => Math.abs(p.y - (bb.max.y + 0.02)) < EPS && p.x > bb.min.x && p.x < bb.max.x && p.z > 0 && p.z < 2.4))).toBe(true);
    const motor = out.filter((s) => s.kind === "prism" && s.mat === "rust");
    expect(motor).toHaveLength(1);
    expect(motor[0]).toMatchObject({ w: 1.6, d: 1.2, h: 1 });
    const mb = bounds(motor[0]!), mc = { x: (mb.min.x + mb.max.x) / 2, y: (mb.min.y + mb.max.y) / 2 };
    expect([-2.4, 2.4].some((n) => [-13, 13].some((u) => Math.hypot(P(u, n).x - mc.x, P(u, n).y - mc.y) <= 3))).toBe(true);
    const hub = signs.find((a) => a.kind === "poly" && a.pts.every((p) => Math.abs(p.z - WHEEL.hub) <= 1));
    expect(hub).toBeDefined();
    if (hub?.kind === "poly") {
      const mid = hub.pts.reduce((m, p) => ({ x: m.x + p.x / 4, y: m.y + p.y / 4 }), { x: 0, y: 0 });
      expect(mid.x - mid.y).toBeCloseTo(WHEEL.x - WHEEL.y, 6); // centred on the hub on screen
      expect(mid.x + mid.y).toBeGreaterThan(WHEEL.x + WHEEL.y); // in front of the plane
    }
  });
});
