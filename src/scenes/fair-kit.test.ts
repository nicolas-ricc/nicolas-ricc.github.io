import { describe, expect, it } from "vitest";
import { v3 } from "../iso/geometry";
import { FAIR_MATS as FROM_FAIR } from "./fair";
import { FAIR_MATS, prism, rotBox, touch } from "./fair-kit";

describe("fair-kit", () => {
  it("the kit builds the same solids fair.ts used", () => {
    expect(prism(1, 2, 3, 4, 5, 6, "deck")).toEqual({ kind: "prism", at: v3(1, 2, 3), w: 4, d: 5, h: 6, mat: "deck" });
    const s = rotBox(0, 0, 2, 1, 0, 0, 1, "rail");
    if (s.kind !== "poly") throw new Error("poly expected");
    const corners = s.footprint.map((p) => [Math.abs(p.x), Math.abs(p.y)]);
    expect(corners).toEqual([[1, 0.5], [1, 0.5], [1, 0.5], [1, 0.5]]);
    expect(s.footprint.map((p) => `${p.x},${p.y}`).sort()).toEqual(["-1,-0.5", "-1,0.5", "1,-0.5", "1,0.5"]);
  });
  it("touch is strict: a shared edge is not an overlap", () => {
    const b = (x0: number, x1: number) => ({ min: v3(x0, 0, 0), max: v3(x1, 1, 1) });
    expect(touch(b(0, 1), b(1, 2))).toBe(false);
    expect(touch(b(0, 1.5), b(1, 2))).toBe(true);
  });
  it("FAIR_MATS is the same array from fair.ts", () => {
    expect(FROM_FAIR).toBe(FAIR_MATS);
  });
});
