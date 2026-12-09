import { describe, expect, it } from "vitest";
import { v3, type Vec3 } from "./geometry";
import type { Plate } from "./plate";
import { bounds, releaseFaces, tessellate, tessellateAll, type Bounds, type Solid } from "./solids";

const plate: Plate = { wall: 0, shape: "rect", u0: 0.25, u1: 0.75, z0: 0.2, z1: 2, mat: "glass", toneOffset: 1 };
const prismOf = (extra: Partial<Solid & { kind: "prism" }> = {}): Solid => ({ kind: "prism", at: v3(1, 2, 0), w: 4, d: 3, h: 5, mat: "brick", ...extra });
/** The box `bounds` has always meant: every vertex of the solid's faces without its plates. */
const boxOf = (s: Solid): Bounds => {
  const pts: Vec3[] = tessellateAll({ ...s, plates: undefined } as Solid).flatMap((f) => f.pts);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), zs = pts.map((p) => p.z);
  return { min: v3(Math.min(...xs), Math.min(...ys), Math.min(...zs)), max: v3(Math.max(...xs), Math.max(...ys), Math.max(...zs)) };
};

describe("per-solid tessellation cache (#555)", () => {
  it("tessellateAll returns the same array on the second call", () => {
    const cyl: Solid = { kind: "cylinder", at: v3(0, 0, 0), r: 2, h: 6, mat: "concrete", plates: [plate] };
    for (const s of [prismOf(), prismOf({ tone: 1 }), cyl]) expect(tessellateAll(s)).toBe(tessellateAll(s));
  });

  it("bounds returns the same object on the second call, plates included", () => {
    for (const s of [prismOf(), prismOf({ plates: [plate] })]) expect(bounds(s)).toBe(bounds(s));
  });

  it("bounds of a solid with plates ignores the plates, as before", () => {
    const s = prismOf({ plates: [plate], facade: { floors: 2, cols: 3 } });
    expect(bounds(s)).toEqual(boxOf(s));
    expect(bounds(s)).toEqual(bounds({ ...s, plates: undefined } as Solid));
    expect(bounds(prismOf({ plates: [plate], roof: "gable" }))).toEqual(boxOf(prismOf({ roof: "gable" })));
  });

  it("caching tessellateAll does not leak plate faces into bounds", () => {
    const s = prismOf({ plates: [plate] });
    tessellateAll(s);
    expect(bounds(s)).toEqual(boxOf(s));
  });

  it("ground solids are not cached: mutated tris show up in the faces", () => {
    const tri = { pts: [v3(0, 0, 0), v3(1, 0, 0), v3(0, 1, 0)] as [Vec3, Vec3, Vec3], toneOffset: 0 };
    const s: Solid & { kind: "ground" } = { kind: "ground", mat: "concrete", tris: [tri] };
    expect(tessellate(s)[0]!.toneOffset).toBe(0);
    tri.toneOffset = 2;
    expect(tessellate(s)[0]!.toneOffset).toBe(2);
    s.tris = [tri, { pts: [v3(5, 5, 0), v3(6, 5, 0), v3(5, 6, 0)], toneOffset: -1 }];
    expect(tessellateAll(s)).toHaveLength(2);
    expect(bounds(s).max.x).toBe(6);
  });

  it("two equal solids are cached independently", () => {
    const a = prismOf(), b = prismOf();
    expect(tessellateAll(a)).not.toBe(tessellateAll(b));
    expect(tessellateAll(a)).toEqual(tessellateAll(b));
    expect(bounds(a)).not.toBe(bounds(b));
  });

  it("releaseFaces drops the cached faces, bounds stay", () => {
    const s = prismOf({ tone: 1 });
    const a = tessellateAll(s), b = bounds(s);
    releaseFaces();
    expect(tessellateAll(s)).not.toBe(a);
    expect(tessellateAll(s)).toEqual(a);
    expect(bounds(s)).toBe(b);
  });
});
