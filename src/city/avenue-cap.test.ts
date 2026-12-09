import { describe, expect, it } from "vitest";
import { LANDMARK_MAX_H } from "../kit/piece";
import { axis, type Parcel } from "../scenes/city-plan";
import { AVENUE_CAP, avenueCap, cameraFrame } from "./avenue-cap";
import { LIBRARY_CELL, builtParcels, maxHFor } from "./zoning";

/** Issue #557 (story #551): the camera plane of the Plaza Mayor trio. Spec 2026-12-08 §2; plan docs/plans/2026-12-09-557-avenue-cap.md. */

const all = builtParcels();
/** The largest built parcel of a cell. */
const cell = (col: number, row: number): Parcel => {
  const p = all.filter((q) => q.cell.col === col && q.cell.row === row).sort((a, b) => b.area - a.area)[0];
  if (!p) throw new Error(`no parcel at ${col},${row}`);
  return p;
};
const kDN = cameraFrame(axis("diagonalNorte")).k, kDS = cameraFrame(axis("diagonalSur")).k;
const FRONT = (18 * 0.8) / 1.4; // W (1 − v) / (Z_SCALE k) with k 1: the plaza avenue's front row

describe("cameraFrame", () => {
  it("k is n.x + n.y: 1 for the plaza avenue, 0.6924 for the Diagonal Norte, 1.3085 for the Diagonal Sur", () => {
    expect(cameraFrame(axis("plaza")).k).toBeCloseTo(1, 3);
    expect(kDN).toBeCloseTo(0.6924, 3);
    expect(kDS).toBeCloseTo(1.3085, 3);
  });

  it("n points toward the camera (n.x + n.y > 0); the plaza avenue's n is (0, 1)", () => {
    for (const id of AVENUE_CAP.axes) { const { n } = cameraFrame(axis(id)); expect(n.x + n.y, id).toBeGreaterThan(0); }
    const { n } = cameraFrame(axis("plaza"));
    expect(n.x).toBeCloseTo(0, 9);
    expect(n.y).toBeCloseTo(1, 9);
  });
});

describe("avenueCap", () => {
  it("front row of each axis: (W (1 − v) + 0) / (1.4 k)", () => {
    expect(avenueCap(cell(43, 231))).toBeCloseTo(FRONT, 3); // also on the Diagonal Norte's camera side (cap ≈ 47.5 there): the minimum wins
    expect(avenueCap(cell(73, 201))).toBeCloseTo(14.4 / (1.4 * kDN), 3);
    expect(avenueCap(cell(73, 351))).toBeCloseTo(14.4 / (1.4 * kDS), 3);
  });

  it("second row: D grows the cap", () => {
    expect(avenueCap(cell(13, 261))).toBeCloseTo((14.4 + 27) / 1.4, 3);
    const p = cell(133, 351), a = axis("diagonalSur"), { n } = cameraFrame(a);
    const D = Math.min(...p.poly.map((v) => n.x * (v.x - a.from.x) + n.y * (v.y - a.from.y))) - a.w / 2;
    expect(D).toBeGreaterThan(20);
    expect(D).toBeLessThan(24);
    const cap = avenueCap(p);
    expect(cap).toBeCloseTo((14.4 + D) / (1.4 * kDS), 3);
    expect(cap).toBeGreaterThan(14.4 / (1.4 * kDS));
    expect(cap).toBeLessThan(22);
  });

  it("out of the segment (the civic palace) and on the far side of all three (the bars): Infinity", () => {
    expect(avenueCap(cell(163, 321))).toBe(Infinity);
    expect(avenueCap(cell(133, 171))).toBe(Infinity);
  });

  it("D is measured to the nearest vertex, not the centroid", () => {
    const poly = [{ x: -112, y: 234 }, { x: -88, y: 234 }, { x: -88, y: 258 }, { x: -112, y: 258 }];
    const p: Parcel = { poly, c: { x: -100, y: 246 }, area: 576, cell: { col: 9999, row: 9999 }, rect: { x: -112, y: 234, w: 24, d: 24 } };
    expect(avenueCap(p)).toBeCloseTo(FRONT, 6);
    expect(avenueCap(p)).not.toBeCloseTo((14.4 + 12) / 1.4, 3);
  });

  it("AVENUE_CAP is v 0.2, floor 5, and no built parcel is capped under the floor", () => {
    expect(AVENUE_CAP.v).toBe(0.2);
    expect(AVENUE_CAP.floor).toBe(5);
    expect(AVENUE_CAP.axes).toEqual(["plaza", "diagonalNorte", "diagonalSur"]);
    for (const p of all) expect(avenueCap(p), `${p.cell.col},${p.cell.row}`).toBeGreaterThanOrEqual(5);
  });
});

describe("maxHFor takes the avenue cap", () => {
  it("a camera-side parcel is capped by it", () => {
    const p = cell(43, 231);
    expect(maxHFor("clasico", p)).toBe(avenueCap(p));
  });

  it("a plaza front takes it too (decision 2): the balconyBlock front (103, 351)", () => {
    const p = cell(103, 351);
    expect(maxHFor("transicion", p)).toBe(avenueCap(p));
    expect(maxHFor("transicion", p)).toBeLessThan(34);
  });

  it("a fixed parcel does not: the library stays at LANDMARK_MAX_H", () => {
    expect(maxHFor("civic", cell(LIBRARY_CELL.col, LIBRARY_CELL.row))).toBe(LANDMARK_MAX_H);
  });
});
