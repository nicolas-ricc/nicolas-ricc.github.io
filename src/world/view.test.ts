import { describe, expect, it } from "vitest";
import { v3 } from "../iso/geometry";
import { project } from "../iso/project";
import { BLEED, WORLD, ZONE_SPLIT_X, inCoverQuad, type WorldZone } from "../map/geo";
import { boxFrame, coverFrame, fitTransform, zoneFrame, type Frame } from "./frame";
import { BLOG_SIGNS, type WritingSite } from "../scenes/sign-platform";
import { RESUME_SIGN } from "../scenes/sign-hotel";
import { signBox, writingSite } from "./signs";
import { COVER_FOCUS_U, VIEW_INSET, ZONE_MIN_ZOOM, clampToBleed, clampToCover, coverView, panView, pointerToWorld, sameView, unproject, viewCorners, zoneView, type View } from "./view";

const X0 = WORLD.x0 - BLEED.x, X1 = WORLD.x1 + BLEED.x, Y0 = WORLD.y0 - BLEED.y, Y1 = WORLD.y1 + BLEED.y;
const insideBleed = (p: { x: number; y: number }, inset = 0, tol = 1e-6) =>
  p.x >= X0 + inset - tol && p.x <= X1 - inset + tol && p.y >= Y0 + inset - tol && p.y <= Y1 - inset + tol;
const SIZES: [number, number][] = [[1600, 900], [1200, 900], [390, 693], [2100, 900], [640, 900], [390, 338]];
const COVER_SIZES: [number, number][] = [...SIZES, [390, 750], [820, 1180], [900, 900], [1280, 900], [50, 900]];
const ZONE_SIZES: [number, number][] = [...COVER_SIZES, [768, 955], [390, 300], [1920, 955]];
const A = 16 / 9;
const NARROW = COVER_SIZES.filter(([w, h]) => w / h < A);
// projected box of the 16:9 cover: axis-aligned on screen
const QPTS = coverFrame(A)[0]!.pts;
const QXS = QPTS.filter((_, i) => i % 2 === 0), QYS = QPTS.filter((_, i) => i % 2 === 1);
const QX0 = Math.min(...QXS), QX1 = Math.max(...QXS), QY0 = Math.min(...QYS), QY1 = Math.max(...QYS);
/** The 16:9 cover covers the host on each axis: its projected box spans [0, w] and [0, h] on screen. */
const coversX = (v: View, w: number) => QX0 * v.scale + v.x <= 1e-6 && QX1 * v.scale + v.x >= w - 1e-6;
const coversY = (v: View, h: number) => QY0 * v.scale + v.y <= 1e-6 && QY1 * v.scale + v.y >= h - 1e-6;

describe("unproject", () => {
  it("inverts project at z 0", () => {
    for (const [x, y] of [[0, 0], [150, 50], [-402, 714], [912, -438]] as const) {
      const s = project(v3(x, y, 0));
      const w = unproject(s.x, s.y);
      expect(w.x).toBeCloseTo(x, 9); expect(w.y).toBeCloseTo(y, 9);
    }
  });
  it("pointerToWorld inverts the camera", () => {
    const v = { x: 123, y: -45, scale: 1.7 };
    const s = project(v3(129, 227, 0));
    const w = pointerToWorld(v, s.x * v.scale + v.x, s.y * v.scale + v.y);
    expect(w.x).toBeCloseTo(129, 9); expect(w.y).toBeCloseTo(227, 9);
  });
});

describe("coverView", () => {
  it.each(COVER_SIZES)("%i×%i: corners inside the bleed, and inside the 16:9 cover when the host is not wider", (w, h) => {
    const v = coverView(w, h);
    expect(v.scale).toBeGreaterThan(0);
    for (const c of viewCorners(v, w, h)) {
      expect(insideBleed(c)).toBe(true);
      if (w / h <= A + 1e-9) expect(inCoverQuad(c.x, c.y, A, 1e-6)).toBe(true);
    }
  });
  it("16:9 is continuous with the old rule", () => {
    const v = coverView(1600, 900), f = fitTransform(coverFrame(A), 1600, 900, 0);
    expect(v.x).toBeCloseTo(f.x, 6); expect(v.y).toBeCloseTo(f.y, 6); expect(v.scale).toBeCloseTo(f.scale, 6);
    // just under 16:9 the narrow rule takes over without a jump
    const n = coverView(1919, 1080), old = fitTransform(coverFrame(1919 / 1080), 1919, 1080, 0);
    expect(Math.abs(n.scale / old.scale - 1)).toBeLessThan(1e-3);
    expect(Math.abs(n.x - old.x)).toBeLessThan(1); expect(Math.abs(n.y - old.y)).toBeLessThan(1);
  });
  it.each([[2100, 900], [1920, 955]])("%i×%i: wider than 16:9 is unchanged", (w, h) => {
    expect(coverView(w, h)).toEqual(fitTransform(coverFrame(w / h), w, h, 0));
  });
  it("COVER_FOCUS_U is 0.3925: the phone window is centered on the column of signs (#428), nudged right for the larger PORTFOLIO (#521)", () => {
    expect(COVER_FOCUS_U).toBe(0.3925);
  });
  // since #428 the focus (0.3925 since #521) centers the phone window on the column of signs: PORTFOLIO, RESUME and Writing fit
  it("390×750 centers on COVER_FOCUS_U of the 16:9 cover", () => {
    const v = coverView(390, 750);
    expect((QX0 + COVER_FOCUS_U * (QX1 - QX0)) * v.scale + v.x).toBeCloseTo(195, 6);
  });
  it("the 16:9 cover fills the height on narrow hosts", () => {
    const v = coverView(390, 750);
    expect((QY1 - QY0) * v.scale).toBeCloseTo(750, 6);
  });
  it("1280×900 is clamped to a cover edge", () => {
    // 4:3 shows 80 % of the cover, so its center is clamped to [0.40, 0.60] (valid while COVER_FOCUS_U ≤ 0.40)
    const v = coverView(1280, 900);
    const left = QX0 * v.scale + v.x, right = QX1 * v.scale + v.x;
    expect(Math.abs(left) < 1e-6 || Math.abs(right - 1280) < 1e-6).toBe(true);
    expect(coversX(v, 1280)).toBe(true);
  });
  it.each(NARROW)("%i×%i: never zooms out compared with the old rule", (w, h) => {
    expect(coverView(w, h).scale).toBeGreaterThanOrEqual(fitTransform(coverFrame(w / h), w, h, 0).scale - 1e-9);
  });
  it("16:9 is the same framing as the lab's key 4 (coverFrame 16/9 without margin)", () => {
    const v = coverView(1600, 900);
    // the projected cover rectangle is exactly 1600 wide at this scale
    const corners = viewCorners(v, 1600, 900);
    const sx = corners.map((c) => project(v3(c.x, c.y, 0)).x);
    expect((Math.max(...sx) - Math.min(...sx)) * v.scale).toBeCloseTo(1600, 6);
  });
});

describe("clampToBleed", () => {
  it("leaves a view that is already inside untouched", () => {
    const v = coverView(1600, 900);
    // the center of the cover at double scale: the viewport is half the cover, centered; it stays inside
    const z = { x: v.x * 2 - 800, y: v.y * 2 - 450, scale: v.scale * 2 };
    for (const p of viewCorners(z, 1600, 900)) expect(insideBleed(p, VIEW_INSET)).toBe(true);
    expect(clampToBleed(z, 1600, 900)).toEqual(z);
  });
  it("shifts a view that sticks out, is idempotent and the result ends up inside with VIEW_INSET", () => {
    const v = coverView(1600, 900);
    const out = { x: v.x + 5000, y: v.y - 3000, scale: v.scale * 2 };
    const c = clampToBleed(out, 1600, 900);
    expect(c.scale).toBe(out.scale);
    for (const p of viewCorners(c, 1600, 900)) expect(insideBleed(p, VIEW_INSET)).toBe(true);
    expect(clampToBleed(c, 1600, 900)).toEqual(c);
  });
  it("if the viewport does not fit at that scale it returns coverView", () => {
    const v = coverView(1600, 900);
    expect(clampToBleed({ x: 0, y: 0, scale: v.scale / 2 }, 1600, 900)).toEqual(v);
  });
});

describe("clampToCover", () => {
  it("leaves a view already inside the cover untouched", () => {
    const v = coverView(1600, 900);
    const z = { x: v.x * 2 - 800, y: v.y * 2 - 450, scale: v.scale * 2 };
    expect(clampToCover(z, 1600, 900)).toEqual(z);
    const n = coverView(390, 750);
    expect(clampToCover(n, 390, 750)).toEqual(n);
  });
  it("is idempotent and the cover ends up covering the host", () => {
    const v = coverView(1600, 900);
    const out = { x: v.x + 5000, y: v.y - 3000, scale: v.scale * 2 };
    const c = clampToCover(out, 1600, 900);
    expect(c.scale).toBe(out.scale);
    expect(coversX(c, 1600)).toBe(true); expect(coversY(c, 900)).toBe(true);
    expect(clampToCover(c, 1600, 900)).toEqual(c);
  });
  it("only clamps the axes where the cover fits", () => {
    // the cover spans the height of 2100×900 at this scale, not its width
    const s = 900 / (QY1 - QY0);
    const c = clampToCover({ x: 12345, y: 6789, scale: s }, 2100, 900);
    expect(c.x).toBe(12345);
    expect(coversY(c, 900)).toBe(true);
  });
});

describe("zoneView", () => {
  const zones: WorldZone[] = ["portfolio", "cv", "blog"];
  it.each(ZONE_SIZES)("%i×%i: inside the bleed, and inside the 16:9 cover on each axis it covers", (w, h) => {
    for (const z of zones) {
      const v = zoneView(z, w, h);
      for (const p of viewCorners(v, w, h)) expect(insideBleed(p, VIEW_INSET)).toBe(true);
      if ((QX1 - QX0) * v.scale >= w) expect(coversX(v, w)).toBe(true);
      if ((QY1 - QY0) * v.scale >= h) expect(coversY(v, h)).toBe(true);
    }
  });
  it.each(SIZES)("%i×%i: never below cover and always inside the bleed", (w, h) => {
    const cover = coverView(w, h);
    for (const z of zones) {
      const v = zoneView(z, w, h);
      expect(v.scale).toBeGreaterThanOrEqual(cover.scale);
      for (const p of viewCorners(v, w, h)) expect(insideBleed(p, VIEW_INSET)).toBe(true);
    }
  });
  it("on mobile (390×338) the whole zone fits: the scale exceeds the cover", () => {
    expect(zoneView("portfolio", 390, 338).scale).toBeGreaterThan(coverView(390, 338).scale * 1.05);
  });
  it("in the narrow column (640×900) the zone's landmark stays visible", () => {
    const v = zoneView("cv", 640, 900);
    const s = project(v3(100, 259.5, 0)); // the hotel (#474)
    const px = s.x * v.scale + v.x, py = s.y * v.scale + v.y;
    expect(px).toBeGreaterThan(0); expect(px).toBeLessThan(640);
    expect(py).toBeGreaterThan(0); expect(py).toBeLessThan(900);
  });
});

describe("zoneView('cv') and the hotel's RESUME sign (#474)", () => {
  // 50×900 is narrower than the word (≈ 86 screen u) at any zone scale: no view can hold it
  it.each(ZONE_SIZES.filter(([w]) => w > 50))("%i×%i: the whole sign, 8 px inside the host", (w, h) => {
    const v = zoneView("cv", w, h), b = signBox(RESUME_SIGN);
    expect(b.minX * v.scale + v.x).toBeGreaterThanOrEqual(8);
    expect(b.maxX * v.scale + v.x).toBeLessThanOrEqual(w - 8);
    expect(b.minY * v.scale + v.y).toBeGreaterThanOrEqual(8);
    expect(b.maxY * v.scale + v.y).toBeLessThanOrEqual(h - 8);
  });
});

describe("zoneFrame and zoneView with the Writing site (#428)", () => {
  const SITES: WritingSite[] = ["wide", "tall"];
  it("Blog's tall frame reaches y 450 (#454: the raft reaches y ≈ 442); every other frame, and the wide one, is unchanged", () => {
    expect(zoneFrame("blog", "tall")).toEqual(boxFrame({ x0: ZONE_SPLIT_X, y0: WORLD.y0, x1: WORLD.x1, y1: 450 }));
    expect(zoneFrame("blog", "wide")).toEqual(zoneFrame("blog"));
    for (const f of ["all", "cover", "portfolio", "cv"] as Frame[]) for (const site of SITES) expect(zoneFrame(f, site), `${f} ${site}`).toEqual(zoneFrame(f));
  });
  it.each([[1920, 955], [768, 955], [390, 300]])("%i×%i: zoneView('blog', w, h, writingSite(w, h)) shows the whole Writing box", (w, h) => {
    const site = writingSite(w, h), v = zoneView("blog", w, h, site), b = signBox(BLOG_SIGNS[site]);
    expect(b.minX * v.scale + v.x).toBeGreaterThanOrEqual(0);
    expect(b.maxX * v.scale + v.x).toBeLessThanOrEqual(w);
    expect(b.minY * v.scale + v.y).toBeGreaterThanOrEqual(0);
    expect(b.maxY * v.scale + v.y).toBeLessThanOrEqual(h);
  });
  it.each(ZONE_SIZES)("%i×%i: Blog at either site stays inside the bleed, and inside the 16:9 cover on each axis it covers", (w, h) => {
    for (const site of SITES) {
      const v = zoneView("blog", w, h, site);
      for (const p of viewCorners(v, w, h)) expect(insideBleed(p, VIEW_INSET), site).toBe(true);
      if ((QX1 - QX0) * v.scale >= w) expect(coversX(v, w), site).toBe(true);
      if ((QY1 - QY0) * v.scale >= h) expect(coversY(v, h), site).toBe(true);
    }
  });
  // where the wide sign already fits, the sign rule does not move the desktop camera
  it.each([[1920, 955], [1600, 900]])("%i×%i: zoneView('blog', w, h, 'wide') is the plain zone fit", (w, h) => {
    const floor = coverView(w, h).scale * ZONE_MIN_ZOOM, fit = fitTransform(zoneFrame("blog"), w, h, 0.04);
    expect(fit.scale).toBeGreaterThanOrEqual(floor);
    expect(zoneView("blog", w, h, "wide")).toEqual(clampToBleed(clampToCover(fit, w, h), w, h));
  });
});

describe("panView (#438)", () => {
  const PAN_SIZES: [number, number][] = [[390, 750], [820, 1180], [1600, 900]];
  const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const inside = (v: View, w: number, h: number) => viewCorners(v, w, h).every((c) => insideBleed(c, VIEW_INSET));

  it.each(PAN_SIZES)("%i×%i: no sequence of drags leaves a corner outside the bleed", (w, h) => {
    let seed = 438;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32) * 2 - 1;
    const cover = coverView(w, h);
    let v = cover;
    for (let i = 0; i < 200; i++) {
      v = panView(v, rnd() * 0.6 * w, rnd() * 0.6 * h, w, h);
      expect(inside(v, w, h)).toBe(true);
      expect(v.scale).toBe(cover.scale);
    }
  });

  it.each(PAN_SIZES)("%i×%i: a large drag stops at the edge", (w, h) => {
    for (const [ux, uy] of DIRS) {
      const once = panView(coverView(w, h), ux * 1e5, uy * 1e5, w, h);
      expect(inside(once, w, h)).toBe(true);
      expect(panView(once, ux * 1e5, uy * 1e5, w, h)).toEqual(once);
    }
  });

  it.each(PAN_SIZES)("%i×%i: every edge of the bleed is reachable", (w, h) => {
    const corners = DIRS.flatMap(([ux, uy]) => viewCorners(panView(coverView(w, h), ux * 1e5, uy * 1e5, w, h), w, h));
    const touches = (k: "x" | "y", edge: number) => corners.some((c) => Math.abs(c[k] - edge) < 1e-6);
    expect(touches("x", X0 + VIEW_INSET)).toBe(true);
    expect(touches("x", X1 - VIEW_INSET)).toBe(true);
    expect(touches("y", Y0 + VIEW_INSET)).toBe(true);
    expect(touches("y", Y1 - VIEW_INSET)).toBe(true);
  });

  it("panView(v, 0, 0) returns v when it is already inside", () => {
    for (const [w, h] of PAN_SIZES) {
      const v = coverView(w, h);
      expect(panView(v, 0, 0, w, h)).toEqual(v);
    }
  });

  it("a moved view stays inside after the host shrinks", () => {
    const v = panView(coverView(1600, 900), 4000, 4000, 1600, 900);
    expect(inside(clampToBleed(v, 1200, 900), 1200, 900)).toBe(true);
  });
});

describe("sameView (#438)", () => {
  const v = coverView(390, 750);
  it("is true for the same view and within 0.5 px", () => {
    expect(sameView(v, { ...v })).toBe(true);
    expect(sameView({ ...v, x: v.x + 0.4 }, v)).toBe(true);
  });
  it("is false past 0.5 px or with another scale", () => {
    expect(sameView({ ...v, x: v.x + 0.6 }, v)).toBe(false);
    expect(sameView({ ...v, y: v.y + 0.6 }, v)).toBe(false);
    expect(sameView({ ...v, scale: v.scale * (1 + 1e-6) }, v)).toBe(false);
  });
});
