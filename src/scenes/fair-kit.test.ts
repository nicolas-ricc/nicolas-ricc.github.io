import { describe, expect, it } from "vitest";
import { v3 } from "../iso/geometry";
import { FAIR_MATS as FROM_FAIR, WHEEL as FAIR_WHEEL, wheelSolid as fairWheelSolid } from "./fair";
import { FAIR_MATS, LOTS, inLot, prism, rotBox, touch } from "./fair-kit";
import { WHEEL, standsInFront, wheelSolid } from "./fair-wheel";
import { fairShoreX } from "./sprawl-grid";

describe("fair-kit", () => {
  it("the kit builds the same solids fair.ts used", () => {
    expect(prism(1, 2, 3, 4, 5, 6, "deck")).toEqual({ kind: "prism", at: v3(1, 2, 3), w: 4, d: 5, h: 6, mat: "deck" });
    const s = rotBox(0, 0, 2, 1, 0, 0, 1, "rail");
    if (s.kind !== "poly") throw new Error("poly expected");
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

// #514: lots, the wheel and the screen rule live in the kit (plan A4, Task 1)
describe("fair-kit lots and wheel (#514)", () => {
  const lot = (name: string) => LOTS.filter((l) => l.name === name).map(({ x0, y0, x1, y1 }) => ({ x0, y0, x1, y1 }));
  it("LOTS holds the issue's boxes", () => {
    expect(lot("coaster")).toEqual([{ x0: 110, y0: -118, x1: 172, y1: -70 }]);
    expect(lot("wheel")).toEqual([{ x0: 217, y0: -93, x1: 247, y1: -63 }]);
    expect(lot("carousel")).toEqual([{ x0: 186, y0: -94, x1: 202, y1: -78 }]);
    expect(lot("drop")).toEqual([{ x0: 160, y0: -144, x1: 172, y1: -132 }]);
    expect(lot("bumper")).toEqual([{ x0: 143, y0: -70, x1: 163, y1: -54 }]);
    expect(lot("arcade")).toEqual([{ x0: 111, y0: -67, x1: 137, y1: -52 }]);
    expect(lot("ghost")).toEqual([{ x0: 112, y0: -134, x1: 136, y1: -116 }]);
    expect(lot("mirrors")).toEqual([{ x0: 138, y0: -134, x1: 158, y1: -118 }]);
    expect(lot("slide")).toEqual([{ x0: 127, y0: -173, x1: 141, y1: -159 }]);
    expect(lot("flume")).toEqual([{ x0: 174, y0: -174, x1: 262, y1: -164 }]);
    expect(lot("food")).toEqual([{ x0: 115, y0: -51, x1: 177, y1: -43 }]);
    expect(lot("pier")).toEqual([{ x0: 247, y0: -120, x1: 293, y1: -110 }]);
    expect(lot("plaza")).toEqual([{ x0: 104, y0: -42, x1: 198, y1: -18 }, { x0: 160, y0: -18, x1: 198, y1: -2 }]);
  });
  it("booth and boardwalk lots are gapless 2 u slices that follow fairShoreX", () => {
    for (const [name, y0, y1, a, b] of [["booths", -168, -84, 22, 18], ["boardwalk", -186, -84, 16, 8]] as const) {
      const ys = lot(name).sort((p, q) => p.y0 - q.y0);
      expect(ys[0]!.y0, name).toBe(y0); expect(ys[ys.length - 1]!.y1, name).toBe(y1);
      ys.slice(1).forEach((s, k) => expect(s.y0, name).toBe(ys[k]!.y1));
      for (let y = y0; y < y1; y += 1) {
        const mid = fairShoreX(y) - (a + b) / 2;
        expect(ys.some((s) => s.y0 <= y && y <= s.y1 && s.x0 <= fairShoreX(y) - a + 1e-9 && fairShoreX(y) - b <= s.x1 + 1e-9 && s.x0 <= mid && mid <= s.x1), `${name} y ${y}`).toBe(true);
      }
    }
  });
  it("inLot ignores the plaza and shared edges", () => {
    const b = (x0: number, y0: number, x1: number, y1: number) => ({ min: v3(x0, y0, 0), max: v3(x1, y1, 1) });
    expect(inLot(b(120, -30, 121, -29))).toBe(false); // plaza
    expect(inLot(b(172, -100, 173, -99))).toBe(false); // shares the coaster's east edge
    expect(inLot(b(171, -100, 173, -99))).toBe(true);
  });
  it("standsInFront: flat never, a post south-east of the wheel yes, one north-west no", () => {
    expect(standsInFront({ kind: "strip", path: [{ x: 240, y: -55 }, { x: 250, y: -55 }], width: 3, z: 0.05, mat: "paving" })).toBe(false);
    expect(standsInFront(prism(240, -55, 0, 0.6, 0.6, 5, "steel"))).toBe(true); // measured
    expect(standsInFront(prism(210, -100, 0, 0.6, 0.6, 5, "steel"))).toBe(false); // measured
  });
  it("WHEEL and wheelSolid are the same from fair.ts", () => {
    expect(FAIR_WHEEL).toBe(WHEEL);
    expect(fairWheelSolid).toBe(wheelSolid);
  });
});
