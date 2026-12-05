import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { occluded } from "../iso/project";
import { bounds, type Bounds, type Solid } from "../iso/solids";
import { COASTER_PATH, LIFT_SEGMENTS, coasterAt, coasterLength, coasterSolids, towerSites, trainSolids } from "./fair-coaster";
import { FAIR_MATS, LOTS } from "./fair-kit";

type V = { x: number; y: number };
const LOT = LOTS.find((l) => l.name === "coaster")!;
const P = COASTER_PATH, n = P.length, L = coasterLength(), EPS = 1e-6;
const build = () => { const out: Solid[] = [], accents: Accent[] = []; coasterSolids(out, accents); return { out, accents }; };
const inLot = (b: Bounds) => b.min.x >= LOT.x0 - EPS && b.max.x <= LOT.x1 + EPS && b.min.y >= LOT.y0 - EPS && b.max.y <= LOT.y1 + EPS;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const heading = (i: number) => { const a = P[((i % n) + n) % n]!, b = P[(((i + 1) % n) + n) % n]!; return Math.atan2(b.y - a.y, b.x - a.x); };
const turn = (i: number) => wrap(heading(i) - heading(i - 1));
const segLen = (i: number) => { const a = P[i]!, b = P[(i + 1) % n]!; return Math.hypot(b.x - a.x, b.y - a.y); };
/** Distance in plan from (x, y) to the closed centreline. */
const toLine = (x: number, y: number) => {
  let m = Infinity;
  for (let j = 0; j < n; j++) {
    const a = P[j]!, b = P[(j + 1) % n]!, dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    m = Math.min(m, Math.hypot(a.x + dx * t - x, a.y + dy * t - y));
  }
  return m;
};
/** Plan polygon of a solid: poly footprint, beam plan quad, otherwise its box. */
const plan = (s: Solid): V[] => {
  if (s.kind === "poly") return s.footprint;
  if (s.kind === "beam") {
    const dx = s.to.x - s.from.x, dy = s.to.y - s.from.y, l = Math.hypot(dx, dy);
    if (l > 1e-9) { const nx = (-dy / l) * s.w / 2, ny = (dx / l) * s.w / 2; return [{ x: s.from.x + nx, y: s.from.y + ny }, { x: s.to.x + nx, y: s.to.y + ny }, { x: s.to.x - nx, y: s.to.y - ny }, { x: s.from.x - nx, y: s.from.y - ny }]; }
  }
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
/** z range of a solid over the plan polygon `over`: for a beam, only the part of its axis under `over`. */
const zRange = (s: Solid, over: V[]): [number, number] => {
  const b = bounds(s);
  if (s.kind !== "beam") return [b.min.z, b.max.z];
  const dx = s.to.x - s.from.x, dy = s.to.y - s.from.y, l2 = dx * dx + dy * dy;
  if (l2 < 1e-12) return [b.min.z, b.max.z];
  const ts = over.map((v) => ((v.x - s.from.x) * dx + (v.y - s.from.y) * dy) / l2);
  const t0 = Math.max(0, Math.min(...ts)), t1 = Math.min(1, Math.max(...ts));
  const za = s.from.z + (s.to.z - s.from.z) * t0, zb = s.from.z + (s.to.z - s.from.z) * t1, half = (s.h / 2) * Math.hypot(1, (s.to.z - s.from.z) / Math.sqrt(l2));
  return [Math.min(za, zb) - half, Math.max(za, zb) + half];
};
/** Maximal runs of same-sign turns over the closed path: total turn, per-step radii, vertex indices. */
const curves = () => {
  const out: { sum: number; radii: number[]; steps: number[]; idx: number[] }[] = [];
  let start = 0; while (Math.abs(turn(start)) > EPS) start++; // begin on a straight vertex
  let cur: (typeof out)[number] | null = null, sign = 0;
  for (let k = 1; k <= n; k++) {
    const i = (start + k) % n, t = turn(i);
    if (Math.abs(t) > EPS && (cur === null || Math.sign(t) === sign)) {
      if (!cur) { cur = { sum: 0, radii: [], steps: [], idx: [] }; sign = Math.sign(t); }
      cur.sum += Math.abs(t); cur.steps.push(Math.abs(t)); cur.idx.push(i);
      cur.radii.push(Math.min(segLen((i - 1 + n) % n), segLen(i)) / (2 * Math.sin(Math.abs(t) / 2)));
    } else {
      if (cur) out.push(cur);
      cur = Math.abs(t) > EPS ? { sum: Math.abs(t), radii: [Math.min(segLen((i - 1 + n) % n), segLen(i)) / (2 * Math.sin(Math.abs(t) / 2))], steps: [Math.abs(t)], idx: [i] } : null;
      sign = Math.sign(t);
    }
  }
  if (cur) out.push(cur);
  return out;
};
const DEG = Math.PI / 180;
const distances = (k: number, from = 0, to = L) => Array.from({ length: k }, (_, i) => from + ((to - from) * i) / k);

describe("roller coaster path (#515)", () => {
  it("the path stays inside the coaster lot with the rails' half-width", () => {
    for (const p of P) { expect(p.x).toBeGreaterThanOrEqual(LOT.x0 + 0.85); expect(p.x).toBeLessThanOrEqual(LOT.x1 - 0.85); expect(p.y).toBeGreaterThanOrEqual(LOT.y0 + 0.85); expect(p.y).toBeLessThanOrEqual(LOT.y1 - 0.85); }
  });

  it("the path tops out at 18.5 or lower, starts at z 4 and the lift reaches 15", () => {
    expect(Math.max(...P.map((p) => p.z))).toBeLessThanOrEqual(18.5);
    expect(P[0]!.z).toBe(4);
    expect(P[LIFT_SEGMENTS]!.z).toBeGreaterThanOrEqual(15);
  });

  it("the first LIFT_SEGMENTS segments climb straight north", () => {
    for (let k = 0; k < LIFT_SEGMENTS; k++) {
      const a = P[k]!, b = P[k + 1]!;
      expect(b.z).toBeGreaterThan(a.z); expect(b.x).toBeCloseTo(a.x, 9); expect(b.y).toBeLessThan(a.y);
    }
  });

  it("at least two banked curves of 90° or more, radius 6 or more, in steps of 15° or less", () => {
    const ok = curves().filter((c) => c.sum >= 90 * DEG - EPS && c.sum < 540 * DEG && c.steps.every((s) => s <= 15 * DEG + 1e-9) && c.radii.every((r) => r >= 6 - EPS));
    expect(ok.length).toBeGreaterThanOrEqual(2);
  });

  it("a helix of 540° or more, radius 5 to 7, dropping 6 or more", () => {
    const helix = curves().find((c) => c.sum >= 540 * DEG - EPS);
    expect(helix).toBeDefined();
    const pts = helix!.idx.map((i) => P[i]!);
    for (let k = 0; k + 2 < pts.length; k++) { // circumradius of each three consecutive vertices
      const a = pts[k]!, b = pts[k + 1]!, c = pts[k + 2]!, ab = Math.hypot(b.x - a.x, b.y - a.y), bc = Math.hypot(c.x - b.x, c.y - b.y), ca = Math.hypot(a.x - c.x, a.y - c.y);
      const r = (ab * bc * ca) / (2 * Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)));
      expect(r).toBeGreaterThanOrEqual(5); expect(r).toBeLessThanOrEqual(7);
    }
    expect(pts[0]!.z - pts[pts.length - 1]!.z).toBeGreaterThanOrEqual(6 - EPS);
  });

  it("coasterAt interpolates position and heading, wraps and keeps the segment index", () => {
    const a = coasterAt(0);
    expect(a.seg).toBe(0); expect(a.x).toBeCloseTo(P[0]!.x, 9); expect(a.y).toBeCloseTo(P[0]!.y, 9); expect(a.z).toBeCloseTo(P[0]!.z, 9);
    const w = coasterAt(L); expect(w.x).toBeCloseTo(P[0]!.x, 9); expect(w.y).toBeCloseTo(P[0]!.y, 9);
    const before = Array.from({ length: 3 }, (_, i) => segLen(i)).reduce((s, x) => s + x, 0), m = coasterAt(before + segLen(3) / 2);
    expect(m.seg).toBe(3); expect(m.z).toBeCloseTo((P[3]!.z + P[4]!.z) / 2, 9); expect(m.heading).toBeCloseTo(heading(3), 9);
    const neg = coasterAt(-1), pos = coasterAt(L - 1); expect(neg.x).toBeCloseTo(pos.x, 9); expect(neg.y).toBeCloseTo(pos.y, 9);
  });
});

describe("roller coaster train (#515)", () => {
  it("five cars of three solids, on the bogie chord, inside the lot, with fair materials", () => {
    for (const d of distances(400, -20, L + 20)) {
      const t = trainSolids(d);
      expect(t).toHaveLength(15);
      for (const s of t) { expect(FAIR_MATS).toContain(s.mat); const b = bounds(s); expect(inLot(b)).toBe(true); expect(Number.isFinite(b.min.x + b.min.z)).toBe(true); }
      for (let i = 0; i < 5; i++) {
        const body = t[3 * i]!, di = d - 2.6 * i, f = coasterAt(di + 1.1), r = coasterAt(di - 1.1), p = coasterAt(di);
        if (body.kind !== "poly") throw new Error("car body is a rotBox");
        const cx = body.footprint.reduce((s, v) => s + v.x, 0) / 4, cy = body.footprint.reduce((s, v) => s + v.y, 0) / 4;
        expect(Math.hypot(cx - (f.x + r.x) / 2, cy - (f.y + r.y) / 2)).toBeLessThan(EPS);
        expect(body.z).toBeCloseTo(Math.max(p.z, f.z, r.z) + 0.25, 9);
        for (const c of body.footprint) expect(toLine(c.x, c.y)).toBeLessThanOrEqual(0.45 + EPS);
      }
    }
  });
});

describe("roller coaster structure (#515)", () => {
  const { out, accents } = build();
  const beams = out.filter((s): s is Solid & { kind: "beam" } => s.kind === "beam");

  it("two steel rails 1.4 apart, sleepers every 4 u and a central spine", () => {
    const rails = beams.filter((s) => s.mat === "steel" && s.h === 0.25), spine = beams.filter((s) => s.mat === "steel" && s.h === 0.4);
    expect(rails).toHaveLength(98); expect(spine).toHaveLength(49);
    expect(out.filter((s) => s.kind === "poly" && s.mat === "rust")).toHaveLength(Math.ceil((L - 2) / 4));
    const lift = rails.filter((s) => Math.abs(s.from.y - P[0]!.y) < 1 && Math.abs(s.to.y - P[LIFT_SEGMENTS]!.y) < 1);
    expect(lift).toHaveLength(2);
    expect(Math.hypot(lift[0]!.from.x - lift[1]!.from.x, lift[0]!.from.y - lift[1]!.from.y)).toBeCloseTo(1.4, 9);
  });

  it("banked curves raise the outer rail by 0.4, on both turn directions; the helix lead-in is not banked", () => {
    const rails = beams.filter((s) => s.mat === "steel" && s.h === 0.25);
    const at = (i: number) => rails.filter((s) => Math.hypot(s.from.x - P[i]!.x, s.from.y - P[i]!.y) < 1 && Math.abs(s.from.z - P[i]!.z) < 1);
    const raised = (i: number, cx: number, cy: number) => {
      const [near, far] = [...at(i)].sort((a, b) => Math.hypot(a.from.x - cx, a.from.y - cy) - Math.hypot(b.from.x - cx, b.from.y - cy));
      return far!.from.z - near!.from.z;
    };
    expect(at(10)).toHaveLength(2);
    expect(raised(10, 157, -109)).toBeCloseTo(0.4, 9); // crest
    expect(raised(51, 158, -78.5)).toBeCloseTo(0.4, 9); // station curve
    const helix = curves().find((c) => c.sum >= 540 * DEG - EPS)!, mid = helix.idx[8]!, a = P[helix.idx[7]!]!, b = P[mid]!, c = P[helix.idx[9]!]!;
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)), ux = ((a.x ** 2 + a.y ** 2) * (b.y - c.y) + (b.x ** 2 + b.y ** 2) * (c.y - a.y) + (c.x ** 2 + c.y ** 2) * (a.y - b.y)) / d, uy = ((a.x ** 2 + a.y ** 2) * (c.x - b.x) + (b.x ** 2 + b.y ** 2) * (a.x - c.x) + (c.x ** 2 + c.y ** 2) * (b.x - a.x)) / d;
    expect(raised(mid, ux, uy)).toBeCloseTo(0.4, 9); // helix, turning the other way from the 45° curve
    for (const i of [helix.idx[0]! - 1, helix.idx[0]!]) { const [r0, r1] = at(i); expect(r0!.from.z).toBeCloseTo(r1!.from.z, 9); } // lead-in: the bank does not flip within 1 u
  });

  it("at least six lattice towers whose legs stand on concrete footings, X braces in 4 u bays", () => {
    const legs = out.filter((s): s is Solid & { kind: "prism" } => s.kind === "prism" && s.mat === "steel" && s.w === 0.3 && s.d === 0.3 && s.at.z === 0.4);
    const feet = out.filter((s): s is Solid & { kind: "prism" } => s.kind === "prism" && s.mat === "concrete" && s.w === 1.6 && s.d === 1.6 && s.h === 0.4 && s.at.z === 0);
    expect(towerSites().length).toBeGreaterThanOrEqual(6);
    expect(legs.length).toBeGreaterThanOrEqual(12);
    for (const l of legs) expect(feet.some((f) => f.at.x <= l.at.x + EPS && l.at.x + 0.3 <= f.at.x + 1.6 + EPS && f.at.y <= l.at.y + EPS && l.at.y + 0.3 <= f.at.y + 1.6 + EPS)).toBe(true);
    for (let i = 0; i < feet.length; i++) for (let j = i + 1; j < feet.length; j++) {
      const a = feet[i]!, b = feet[j]!;
      expect(Math.abs(a.at.x - b.at.x) >= 1.6 - EPS || Math.abs(a.at.y - b.at.y) >= 1.6 - EPS).toBe(true);
    }
    const braces = beams.filter((s) => s.mat === "steel" && s.w === 0.15);
    expect(braces.length).toBeGreaterThan(0);
    for (const b of braces) expect(Math.abs(b.to.z - b.from.z)).toBeCloseTo(4, 9);
  });

  it("towers stand every 10 u or less along the track", () => {
    const s = [...towerSites()].sort((a, b) => a - b);
    s.forEach((d, i) => expect((i + 1 < s.length ? s[i + 1]! : s[0]! + L) - d).toBeLessThanOrEqual(10 + EPS));
  });

  it("lift walkway and chain", () => {
    const y0 = P[0]!.y, y1 = P[LIFT_SEGMENTS]!.y;
    const along = (s: Solid & { kind: "beam" }) => Math.abs(s.from.y - y0) < 1 && Math.abs(s.to.y - y1) < 1;
    const walk = beams.filter((s) => s.mat === "deck" && s.w === 0.8 && along(s)), chain = beams.filter((s) => s.mat === "rust" && s.w === 0.12 && along(s));
    expect(walk).toHaveLength(1); expect(chain).toHaveLength(1);
    const posts = out.filter((s) => s.kind === "prism" && s.mat === "steel" && s.w === 0.3 && s.h === 7.6);
    for (const p of posts) expect(separated(plan(walk[0]!), plan(p))).toBe(true);
  });

  it("amber lights beside the highest towers, ten at most", () => {
    const amber = accents.filter((a): a is Accent & { kind: "dot" } => a.kind === "dot" && a.color === "amber");
    expect(amber.length).toBe(accents.length);
    expect(amber.length).toBeGreaterThanOrEqual(1); expect(amber.length).toBeLessThanOrEqual(10);
    for (const a of amber) { expect(a.at.z).toBeGreaterThanOrEqual(11.7); expect(toLine(a.at.x, a.at.y)).toBeCloseTo(1.05, 1); }
  });

  it("every straddle cap has another part of the track, 6 u or more away along the circuit, passing beneath it", () => {
    const caps = out.filter((s): s is Solid & { kind: "poly" } => s.kind === "poly" && s.mat === "steel");
    expect(caps.length).toBeGreaterThan(0);
    const cum = [0]; for (let i = 0; i < n; i++) cum.push(cum[i]! + segLen(i));
    for (const cap of caps) {
      const b = bounds(cap), cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2;
      const site = towerSites().find((d) => Math.hypot(coasterAt(d).x - cx, coasterAt(d).y - cy) < 1e-6);
      expect(site).toBeDefined();
      let found = false;
      for (let j = 0; j < n && !found; j++) {
        const a = P[j]!, e = P[(j + 1) % n]!, dx = e.x - a.x, dy = e.y - a.y, t = Math.max(0, Math.min(1, ((cx - a.x) * dx + (cy - a.y) * dy) / (dx * dx + dy * dy)));
        const arc = cum[j]! + t * segLen(j), gap = Math.abs(arc - site!), z = a.z + (e.z - a.z) * t;
        if (Math.min(gap, L - gap) >= 6 && Math.hypot(a.x + dx * t - cx, a.y + dy * t - cy) <= 2.5 && z <= b.min.z - 1.5 + EPS) found = true;
      }
      expect(found).toBe(true);
    }
  });

  it("station: deck platform 10 × 4 west of the track under a pitched copper roof on four posts, railings, zigzag queue and a cabin with a visible window", () => {
    const prisms = out.filter((s): s is Solid & { kind: "prism" } => s.kind === "prism");
    const deck = prisms.filter((s) => s.mat === "deck" && s.w === 4 && s.d === 10);
    expect(deck).toHaveLength(1);
    const dk = deck[0]!;
    expect(dk.at.x + dk.w).toBeLessThanOrEqual(P[0]!.x - 0.85); // west of the station straight: the camera looks from +x, +y, so the train stays in front of it
    const roof = out.filter((s): s is Solid & { kind: "ramp" } => s.kind === "ramp" && s.mat === "copper");
    expect(roof.map((r) => r.dir).sort()).toEqual(["e", "w"]); // two slopes meeting at a ridge along y
    const west = roof.find((r) => r.dir === "w")!, east = roof.find((r) => r.dir === "e")!;
    expect(west.at.x + west.w).toBeCloseTo(east.at.x, 9);
    expect(west.h).toBeGreaterThanOrEqual(1); expect(east.h).toBeCloseTo(west.h, 9); expect(east.at.z).toBeCloseTo(west.at.z, 9);
    expect(west.at.x).toBeLessThanOrEqual(dk.at.x + EPS); expect(east.at.x + east.w).toBeGreaterThanOrEqual(dk.at.x + dk.w - EPS);
    for (const r of roof) { expect(r.at.y).toBeLessThanOrEqual(dk.at.y + EPS); expect(r.at.y + r.d).toBeGreaterThanOrEqual(dk.at.y + dk.d - EPS); }
    const posts = prisms.filter((s) => s.mat === "steel" && s.w === 0.3 && s.d === 0.3 && s.at.z === 0 && Math.abs(s.h - west.at.z) < EPS);
    expect(posts).toHaveLength(4);
    expect(prisms.filter((s) => s.mat === "steel" && s.h === 1 && Math.abs(s.at.z - (dk.at.z + dk.h)) < EPS)).toHaveLength(2);
    const queue = prisms.filter((s) => s.mat === "steel" && s.d === 0.2 && s.h === 1 && s.at.z === 0).sort((a, b) => a.at.y - b.at.y);
    expect(queue).toHaveLength(4);
    for (let k = 1; k < queue.length; k++) expect(queue[k]!.at.x).not.toBe(queue[k - 1]!.at.x); // zigzag
    const cabin = prisms.filter((s) => s.mat === "whitewash" && s.w === 2 && s.d === 2 && s.h === 2.5);
    expect(cabin).toHaveLength(1);
    const c = cabin[0]!, glass = prisms.filter((s) => s.mat === "glass");
    expect(glass).toHaveLength(1);
    const g = glass[0]!; // on the south face, which the camera sees
    expect(g.at.y).toBeCloseTo(c.at.y + c.d, 9);
    expect(g.at.x).toBeGreaterThanOrEqual(c.at.x); expect(g.at.x + g.w).toBeLessThanOrEqual(c.at.x + c.w);
    expect(g.at.z).toBeGreaterThanOrEqual(c.at.z); expect(g.at.z + g.h).toBeLessThanOrEqual(c.at.z + c.h);
  });

  it("at rest the train is not hidden by any static coaster solid", () => {
    // beams are left out: a long sloped beam's box (the lift's spine and chain) contains the cars it carries, and beams are thin track members under the train
    const fixed = out.filter((s) => s.kind !== "beam").map(bounds);
    const t = trainSolids(0);
    for (let i = 0; i < 5; i++) {
      const body = bounds(t[3 * i]!), top = { x: (body.min.x + body.max.x) / 2, y: (body.min.y + body.max.y) / 2, z: body.max.z };
      for (const b of fixed) expect(occluded(top, b.min, b.max), `car ${i}`).toBe(false);
    }
  });

  it("everything inside the lot and clear of the ghost train and the mirror house, at most 400 raised, fair materials, tops at 18.5 or lower", () => {
    expect(out.length).toBeLessThanOrEqual(400);
    const others = LOTS.filter((l) => l.name === "ghost" || l.name === "mirrors");
    for (const s of out) {
      const b = bounds(s);
      expect(FAIR_MATS).toContain(s.mat); expect(inLot(b)).toBe(true); expect(b.max.z).toBeLessThanOrEqual(18.5);
      for (const o of others) expect(b.min.x < o.x1 && o.x0 < b.max.x && b.min.y < o.y1 && o.y0 < b.max.y).toBe(false);
    }
  });

  it("the train never intersects a static coaster solid", () => {
    const fixed = out.map((s) => ({ s, b: bounds(s), p: plan(s) }));
    const hits: string[] = [];
    for (let d = 0; d < L; d += 0.5) for (const t of trainSolids(d)) {
      const tb = bounds(t), tp = plan(t);
      for (const { s, b, p } of fixed) {
        if (tb.max.x <= b.min.x || b.max.x <= tb.min.x || tb.max.y <= b.min.y || b.max.y <= tb.min.y || tb.max.z <= b.min.z || b.max.z <= tb.min.z) continue;
        if (separated(tp, p)) continue;
        const [a0, a1] = zRange(t, p), [b0, b1] = zRange(s, tp);
        if (a0 < b1 - EPS && b0 < a1 - EPS) hits.push(`d ${d} ${s.kind}/${s.mat} at ${JSON.stringify(b.min)}`);
      }
    }
    expect(hits).toEqual([]);
  });
});
