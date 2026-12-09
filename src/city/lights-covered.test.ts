import { describe, expect, it } from "vitest";
import { centroid, v3, type Vec3 } from "../iso/geometry";
import type { Bounds } from "../iso/solids";
import { createRng, SEED } from "../map/seed";
import { world } from "../scenes/world";
import { boxGrid, covered, solidBoxes } from "./lights";

const EPS = 1e-6;
/** The full scan `covered` used before the grid (#555). It is the oracle. */
const naive = (c: Vec3, own: number, boxes: Bounds[]): boolean => boxes.some((b, i) => {
  const inXY = b.min.x - EPS <= c.x && c.x <= b.max.x + EPS && b.min.y - EPS <= c.y && c.y <= b.max.y + EPS;
  return i !== own && inXY && b.min.z + EPS < c.z && c.z < b.max.z - EPS;
});
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Bounds => ({ min: v3(x0, y0, z0), max: v3(x1, y1, z1) });

describe("covered() with the grid index (#555)", () => {
  it("finds a box that ends on a cell edge, with EPS contact", () => {
    const g = boxGrid([box(0, 0, 0, 8, 8, 10)], 8);
    expect(covered(v3(8, 4, 5), -1, g)).toBe(true);
    expect(covered(v3(8 + 1e-6, 4, 5), -1, g)).toBe(true);
    expect(covered(v3(4, 8 + 1e-6, 5), -1, g)).toBe(true);
    expect(covered(v3(8 + 2e-6, 4, 5), -1, g)).toBe(false);
  });

  it("finds a box that starts on a cell edge, with EPS contact", () => {
    const g = boxGrid([box(8, 8, 0, 12, 12, 10), box(-20, -20, 0, -19, -19, 1)], 8);
    expect(covered(v3(8 - 1e-6, 10, 5), -1, g)).toBe(true);
    expect(covered(v3(10, 8 - 1e-6, 5), -1, g)).toBe(true);
    expect(covered(v3(8 - 2e-6, 10, 5), -1, g)).toBe(false);
  });

  it("is strict on z", () => {
    const g = boxGrid([box(0, 0, 0, 4, 4, 10)], 8);
    expect(covered(v3(2, 2, 1e-6), -1, g)).toBe(false);
    expect(covered(v3(2, 2, 10 - 1e-6), -1, g)).toBe(false);
    expect(covered(v3(2, 2, 2e-6), -1, g)).toBe(true);
  });

  it("excludes own", () => {
    const two = boxGrid([box(0, 0, 0, 4, 4, 10), box(1, 1, 0, 3, 3, 10)], 8);
    expect(covered(v3(2, 2, 5), 0, two)).toBe(true);
    expect(covered(v3(2, 2, 5), 1, two)).toBe(true);
    expect(covered(v3(2, 2, 5), 0, boxGrid([box(0, 0, 0, 4, 4, 10)], 8))).toBe(false);
  });

  it("returns false for points outside the grid, negative coordinates included", () => {
    const g = boxGrid([box(-30, -30, 0, -10, -10, 10), box(100, 100, 0, 120, 120, 10)], 8);
    expect(covered(v3(-20, -20, 5), -1, g)).toBe(true);
    for (const p of [v3(-1000, -1000, 5), v3(-31, -20, 5), v3(1000, 1000, 5), v3(121, 110, 5), v3(50, 50, 5), v3(NaN, 0, 5)]) expect(covered(p, -1, g)).toBe(false);
  });

  it("handles degenerate and huge boxes", () => {
    const empty = { min: v3(Infinity, Infinity, Infinity), max: v3(-Infinity, -Infinity, -Infinity) };
    const g = boxGrid([empty, box(-1e4, -1e4, 0, 1e4, 1e4, 10), box(0, 0, 0, 1, 1, 1)], 8);
    expect(g.wide).toEqual([0, 1]);
    expect(g.cols * g.rows).toBeLessThanOrEqual(4);
    expect(covered(v3(5000, -5000, 5), -1, g)).toBe(true);
    expect(covered(v3(5000, -5000, 5), 1, g)).toBe(false);
    expect(covered(v3(0, 0, 0.5), 1, g)).toBe(true);
    expect(covered(v3(0, 0, 50), -1, g)).toBe(false);
  });

  it("builds a grid for 300 000 small boxes without overflowing the stack", () => {
    const boxes = Array.from({ length: 300000 }, (_, i) => box(i % 1000, Math.floor(i / 1000), 0, (i % 1000) + 0.5, Math.floor(i / 1000) + 0.5, 10));
    const g = boxGrid(boxes);
    expect(covered(v3(10.25, 20.25, 5), -1, g)).toBe(true);
  });

  it("bounds the cell count when small boxes are far apart", () => {
    for (const d of [1e5, 1e7]) {
      const g = boxGrid([box(0, 0, 0, 1, 1, 10), box(d, d, 0, d + 1, d + 1, 10)], 8);
      expect(g.cols * g.rows).toBeLessThanOrEqual(1 << 20);
      expect(covered(v3(0.5, 0.5, 5), -1, g)).toBe(true);
      expect(covered(v3(d + 0.5, d + 0.5, 5), -1, g)).toBe(true);
      expect(covered(v3(d / 2, d / 2, 5), -1, g)).toBe(false);
    }
  });

  it("an empty grid covers nothing", () => {
    expect(covered(v3(0, 0, 0), -1, boxGrid([]))).toBe(false);
  });

  it("matches the full scan on random boxes and points", () => {
    const rng = createRng(555), boxes: Bounds[] = [];
    for (let i = 0; i < 2000; i++) {
      const snap = rng.chance(0.3), x = snap ? 8 * rng.int(-6, 30) : -50 + rng.next() * 300, y = snap ? 8 * rng.int(-6, 30) : -50 + rng.next() * 300, z = rng.next() * 5;
      const w = snap ? 8 * rng.int(1, 3) : rng.next() * 20, d = snap ? 8 * rng.int(1, 3) : rng.next() * 20;
      boxes.push(box(x, y, z, x + w, y + d, z + 1 + rng.next() * 10));
    }
    const g = boxGrid(boxes);
    const jitter = [0, 1e-6, -1e-6, 2e-6, -2e-6];
    for (let i = 0; i < 5000; i++) {
      const b = boxes[rng.int(0, boxes.length - 1)]!, edge = rng.chance(0.5);
      const p = edge
        ? v3(rng.pick([b.min.x, b.max.x]) + rng.pick(jitter), rng.pick([b.min.y, b.max.y]) + rng.pick(jitter), b.min.z + rng.next() * (b.max.z - b.min.z))
        : v3(-60 + rng.next() * 320, -60 + rng.next() * 320, rng.next() * 16);
      const own = rng.int(-1, boxes.length - 1);
      expect(covered(p, own, g), `point ${i}`).toBe(naive(p, own, boxes));
    }
  });

  it("matches the full scan on every window of the city", () => {
    const ct = world(SEED).city!, { boxes } = solidBoxes(ct.solids), g = boxGrid(boxes);
    let n = 0, hits = 0;
    ct.placed.forEach((p) => p.piece.windows.forEach((w) => {
      const c = centroid(w.pts), own = p.solidOffset + w.building, want = naive(c, own, boxes);
      expect(covered(c, own, g)).toBe(want);
      n++; if (want) hits++;
    }));
    expect(n).toBeGreaterThan(15000); // 17 822 since #551 lowered the trio's camera side (20 000+ before)
    expect(hits).toBeGreaterThan(0);
  });
});
