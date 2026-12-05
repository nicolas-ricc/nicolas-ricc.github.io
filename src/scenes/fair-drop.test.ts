import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import { createRng } from "../map/seed";
import * as fairModule from "./fair";
import { DROP_CYCLE_MS, DROP_RISE_MS, DROP_STEP_MS, createFairAnim } from "./fair-anim";
import { DROP, dropSolids, dropTower } from "./fair-drop";
import { LOTS } from "./fair-kit";
import { slender } from "./fair-fixtures";

const LOT = LOTS.find((l) => l.name === "drop")!;
const EPS = 1e-6, FENCE = 5.5;
const inLot = (b: Bounds) => b.min.x >= LOT.x0 - EPS && b.max.x <= LOT.x1 + EPS && b.min.y >= LOT.y0 - EPS && b.max.y <= LOT.y1 + EPS;
const build = () => { const out: Solid[] = [], accents: Accent[] = []; dropTower(out, accents); return { out, accents }; };
const prisms = (out: Solid[]) => out.flatMap((s) => (s.kind === "prism" ? [s] : []));
const radius = (b: Bounds) => Math.hypot((b.min.x + b.max.x) / 2 - DROP.x, (b.min.y + b.max.y) / 2 - DROP.y);

describe("fair-drop (#517): the static tower", () => {
  it("every solid and accent lies inside the drop lot", () => {
    const { out, accents } = build();
    for (const s of out) expect(inLot(bounds(s)), `${s.kind}/${s.mat}`).toBe(true);
    for (const a of accents) for (const p of a.kind === "dot" ? [a.at] : a.pts) expect(inLot({ min: p, max: p })).toBe(true);
  });

  it("at most 50 raised solids; nothing non-slender above 18.5", () => {
    const { out } = build();
    expect(out.filter((s) => !isFlat(s)).length).toBeLessThanOrEqual(50);
    expect(out.filter((s) => !isFlat(s))).toHaveLength(22); // measured #517
    for (const s of out) if (!slender(s)) expect(bounds(s).max.z).toBeLessThanOrEqual(18.5);
  });

  it("concrete base 6 × 6 × 0.5 centred on the tower", () => {
    const base = prisms(build().out).find((s) => s.mat === "concrete" && s.w === 6 && s.d === 6 && s.h === 0.5);
    expect(base).toBeDefined();
    expect(base!.at).toEqual({ x: DROP.x - 3, y: DROP.y - 3, z: 0 });
  });

  it("striped mast: 2.4 × 2.4 prisms stacked without gaps from 0.5 to 24, alternating signal and whitewash", () => {
    const mast = prisms(build().out).filter((s) => s.w === 2.4 && s.d === 2.4).sort((a, b) => a.at.z - b.at.z);
    expect(mast).toHaveLength(8);
    expect(mast[0]!.at.z).toBe(0.5);
    mast.forEach((m, k) => {
      expect(m.at.x).toBeCloseTo(DROP.x - 1.2, 9); expect(m.at.y).toBeCloseTo(DROP.y - 1.2, 9);
      expect(m.mat).toBe(k % 2 ? "whitewash" : "signal");
      expect(m.h).toBeLessThanOrEqual(3);
      if (k > 0) expect(m.at.z).toBeCloseTo(mast[k - 1]!.at.z + mast[k - 1]!.h, 9);
    });
    expect(mast[7]!.at.z + mast[7]!.h).toBeCloseTo(DROP.h, 9);
  });

  it("rust machine house 3 × 3 × 2 on top, an antenna above it and a magenta light at its tip", () => {
    const { out, accents } = build();
    const house = prisms(out).find((s) => s.mat === "rust" && s.w === 3 && s.d === 3 && s.h === 2);
    expect(house).toBeDefined();
    expect(house!.at.z).toBe(DROP.h);
    const antenna = prisms(out).find((s) => s.mat === "steel" && s.at.z === DROP.h + 2 && s.w <= 0.2);
    expect(antenna).toBeDefined();
    const tip = antenna!.at.z + antenna!.h;
    const light = accents.find((a) => a.color === "magenta");
    expect(light).toBeDefined();
    const pts = light!.kind === "dot" ? [light!.at] : light!.pts;
    const cz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
    expect(cz).toBeGreaterThanOrEqual(tip); expect(cz).toBeLessThanOrEqual(tip + 0.5);
    expect(accents.some((a) => a.kind === "dot" && a.color === "cyan")).toBe(false); // the old top dot went
  });

  it("perimeter fence on the ±5.5 square, pieces ≤ 6 u, with a gate gap on the east side between two posts", () => {
    const { out } = build();
    const fence = prisms(out).filter((s) => s.mat === "steel" && s.h === 1 && (s.w === 0.15 || s.d === 0.15));
    expect(fence.length).toBeGreaterThanOrEqual(8);
    for (const f of fence) {
      const b = bounds(f);
      expect(Math.max(b.max.x - b.min.x, b.max.y - b.min.y)).toBeLessThanOrEqual(6 + EPS);
      const onSide = [b.min.x - (DROP.x - FENCE), b.max.x - (DROP.x + FENCE), b.min.y - (DROP.y - FENCE), b.max.y - (DROP.y + FENCE)].some((d) => Math.abs(d) < EPS);
      expect(onSide, `fence at ${b.min.x},${b.min.y}`).toBe(true);
    }
    const east = fence.filter((f) => Math.abs(bounds(f).max.x - (DROP.x + FENCE)) < EPS && f.w === 0.15);
    const covered = (y: number) => east.some((f) => bounds(f).min.y < y && y < bounds(f).max.y);
    expect(covered(DROP.y)).toBe(false);
    expect(covered(DROP.y - 3)).toBe(true); expect(covered(DROP.y + 3)).toBe(true);
    const posts = prisms(out).filter((s) => s.w === 0.2 && s.d === 0.2 && s.h === 1.4);
    expect(posts).toHaveLength(2);
    for (const p of posts) expect(Math.abs(p.at.x + 0.1 - (DROP.x + FENCE))).toBeLessThan(0.3);
  });

  it("cabin 2 × 2 × 2.4 inside the fence with an amber flat sign on its south face", () => {
    const { out, accents } = build();
    const cabin = prisms(out).find((s) => s.w === 2 && s.d === 2 && s.h === 2.4);
    expect(cabin).toBeDefined();
    const b = bounds(cabin!);
    expect(b.min.x).toBeGreaterThan(DROP.x - FENCE); expect(b.max.x).toBeLessThan(DROP.x + FENCE);
    expect(b.min.y).toBeGreaterThan(DROP.y - FENCE); expect(b.max.y).toBeLessThan(DROP.y + FENCE);
    const sign = accents.find((a) => a.kind === "poly" && a.color === "amber");
    expect(sign).toBeDefined();
    if (sign?.kind !== "poly") return;
    for (const p of sign.pts) { expect(p.y).toBeGreaterThanOrEqual(b.max.y); expect(p.y).toBeLessThan(b.max.y + 0.1); expect(p.x).toBeGreaterThanOrEqual(b.min.x); expect(p.x).toBeLessThanOrEqual(b.max.x); }
  });

  it("fair re-exports the module's DROP, dropSolids and dropTower", () => {
    expect(fairModule.DROP).toBe(DROP);
    expect(fairModule.dropSolids).toBe(dropSolids);
    expect((fairModule as Record<string, unknown>).dropTower).toBe(dropTower);
    expect(DROP).toEqual({ x: 166, y: -138, h: 24 });
  });
});

describe("fair-drop (#517): the seat ring", () => {
  it("ring plus 8 seats and 8 backrests: ≥ 16 solids; each backrest taller than its seat and nearer the axis", () => {
    const g = dropSolids(1);
    expect(g.length).toBeGreaterThanOrEqual(16);
    expect(g[0]).toMatchObject({ kind: "cylinder", mat: "rust" });
    const rest = g.slice(1).map(bounds);
    expect(rest).toHaveLength(16);
    for (let k = 0; k < 8; k++) {
      const seat = rest[2 * k]!, back = rest[2 * k + 1]!;
      expect(back.max.z).toBeGreaterThan(seat.max.z);
      expect(radius(back)).toBeLessThan(radius(seat));
    }
  });

  it("each backrest rises from its seat's top: the two boxes never overlap", () => {
    const rest = dropSolids(1).slice(1).map(bounds);
    for (let k = 0; k < 8; k++) {
      const seat = rest[2 * k]!, back = rest[2 * k + 1]!;
      const overlap = Math.min(seat.max.x, back.max.x) > Math.max(seat.min.x, back.min.x) && Math.min(seat.max.y, back.max.y) > Math.max(seat.min.y, back.min.y) && Math.min(seat.max.z, back.max.z) > Math.max(seat.min.z, back.min.z) + EPS;
      expect(overlap, `seat ${k}`).toBe(false);
    }
  });

  it("every solid's z rises with the argument", () => {
    for (const [a, b] of [[1, 2], [1, 21], [10, 10.5]] as const) {
      const lo = dropSolids(a).map(bounds), hi = dropSolids(b).map(bounds);
      lo.forEach((l, i) => expect(hi[i]!.min.z).toBeGreaterThan(l.min.z));
    }
  });

  it("inside the lot and under the machine house over the whole cycle", () => {
    const a = createFairAnim(fairModule.fair(createRng(7)), { reducedMotion: false });
    for (let t = 0; t < DROP_CYCLE_MS; t += DROP_STEP_MS) {
      for (const s of a.drop()) { const b = bounds(s); expect(inLot(b)).toBe(true); expect(b.max.z).toBeLessThanOrEqual(DROP.h); expect(b.min.z).toBeGreaterThanOrEqual(0.5); }
      a.tick(DROP_STEP_MS);
    }
  });

  it("fair.drop keeps animating: the rest frame and the top frame differ", () => {
    const a = createFairAnim(fairModule.fair(createRng(7)), { reducedMotion: false });
    const rest = JSON.stringify(a.drop());
    for (let t = 0; t < DROP_RISE_MS; t += DROP_STEP_MS) a.tick(DROP_STEP_MS);
    expect(JSON.stringify(a.drop())).not.toBe(rest);
    expect(bounds(a.drop()[0]!).min.z).toBeCloseTo(DROP.h - 3, 6);
  });
});
