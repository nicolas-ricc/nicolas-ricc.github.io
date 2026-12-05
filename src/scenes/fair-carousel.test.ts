import { describe, expect, it } from "vitest";
import type { Accent } from "../iso/accent";
import { bounds, isFlat, type Bounds, type Solid } from "../iso/solids";
import * as fairModule from "./fair";
import { CAROUSEL, carousel } from "./fair-carousel";
import { LOTS } from "./fair-kit";

const LOT = LOTS.find((l) => l.name === "carousel")!;
const EPS = 1e-6, ROOF_Z = 3.6;
const inLot = (b: Bounds) => b.min.x >= LOT.x0 - EPS && b.max.x <= LOT.x1 + EPS && b.min.y >= LOT.y0 - EPS && b.max.y <= LOT.y1 + EPS;
const slender = (s: Solid) => (s.kind === "cylinder" && s.r <= 3) || (s.kind === "prism" && ((s.w <= 3 && s.d <= 3) || s.h <= 1)) || (s.kind === "poly" && s.h <= 1) || (s.kind === "beam" && s.w <= 1 && s.h <= 1);
const build = () => { const out: Solid[] = [], accents: Accent[] = []; carousel(out, accents); return { out, accents }; };
const centre = (b: Bounds) => ({ x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2 });
const radius = (p: { x: number; y: number }) => Math.hypot(p.x - CAROUSEL.x, p.y - CAROUSEL.y);
const sides = (s: Solid) => { if (s.kind !== "poly") return []; const f = s.footprint; return f.map((p, i) => Math.hypot(f[(i + 1) % f.length]!.x - p.x, f[(i + 1) % f.length]!.y - p.y)).sort((a, b) => a - b); };
const isHorse = (s: Solid) => s.kind === "poly" && Math.abs(s.h - 0.7) < EPS && s.z < ROOF_Z;
const isPlate = (s: Solid) => s.kind === "poly" && Math.abs(s.z + s.h - ROOF_Z) < EPS;
const isPole = (s: Solid) => s.kind === "cylinder" && s.r === 0.15;

describe("fair-carousel (#517)", () => {
  it("every solid and accent lies inside the carousel lot", () => {
    const { out, accents } = build();
    for (const s of out) expect(inLot(bounds(s)), `${s.kind}/${s.mat}`).toBe(true);
    for (const a of accents) for (const p of a.kind === "dot" ? [a.at] : a.pts) expect(inLot({ min: p, max: p })).toBe(true);
  });

  it("at most 80 raised solids and 24 accents; nothing non-slender above 18.5", () => {
    const { out, accents } = build();
    expect(out.filter((s) => !isFlat(s)).length).toBeLessThanOrEqual(80);
    expect(accents.length).toBeLessThanOrEqual(24);
    for (const s of out) if (!slender(s)) expect(bounds(s).max.z).toBeLessThanOrEqual(18.5);
  });

  it("deck platform r 7 h 0.6 on a wider perimeter step", () => {
    const { out } = build();
    expect(out.some((s) => s.kind === "cylinder" && s.mat === "deck" && s.r === 7 && s.h === 0.6 && s.at.z === 0)).toBe(true);
    expect(out.some((s) => s.kind === "cylinder" && s.r > 7 && s.h < 0.6 && s.at.z === 0)).toBe(true);
  });

  it("12 horses 1 × 0.5 × 0.7 in three alternating materials, each on a pole at r 5 that reaches the roof", () => {
    const { out } = build();
    const horses = out.filter(isHorse), poles = out.filter(isPole);
    expect(horses).toHaveLength(12); expect(poles).toHaveLength(12);
    for (const h of horses) { const sd = sides(h); expect(sd[0]).toBeCloseTo(0.5, 6); expect(sd[3]).toBeCloseTo(1, 6); }
    expect(new Set(horses.map((h) => h.mat)).size).toBe(3);
    for (let k = 0; k < 12; k++) {
      expect(horses[k]!.mat).not.toBe(horses[(k + 1) % 12]!.mat);
      expect(horses[k]!.mat).toBe(horses[(k + 3) % 12]!.mat);
    }
    for (const p of poles) { const b = bounds(p); expect(radius(centre(b))).toBeCloseTo(5, 6); expect(b.max.z).toBeCloseTo(ROOF_Z, 6); }
    for (const h of horses) expect(poles.some((p) => Math.hypot(centre(bounds(p)).x - centre(bounds(h)).x, centre(bounds(p)).y - centre(bounds(h)).y) < 1e-6)).toBe(true);
  });

  it("two handrails at the west access; every post rests on the ground or on the platform", () => {
    const { out } = build();
    const rails = out.filter((s) => s.kind === "prism" && s.mat === "steel" && s.h === 0.12 && s.at.z === 1.1);
    expect(rails).toHaveLength(2);
    for (const r of rails) { const b = bounds(r); expect(b.max.x).toBeLessThan(CAROUSEL.x - 6); expect(b.min.y).toBeGreaterThanOrEqual(-88); expect(b.max.y).toBeLessThanOrEqual(-84); }
    const posts = out.filter((s) => s.kind === "prism" && s.mat === "steel" && s.w === 0.12 && s.d === 0.12);
    expect(posts).toHaveLength(4);
    for (const p of posts) {
      const b = bounds(p), r = radius(centre(b));
      if (b.min.z === 0) expect(r).toBeGreaterThan(7.6); else { expect(b.min.z).toBe(0.6); expect(r).toBeLessThan(7 * Math.cos(Math.PI / 16)); }
    }
  });

  it("two benches and a central column inside r 4", () => {
    const { out } = build();
    const benches = out.filter((s) => s.kind === "poly" && Math.abs(s.h - 0.5) < EPS && s.z === 0.6);
    expect(benches).toHaveLength(2);
    for (const b of benches) expect(radius(centre(bounds(b)))).toBeLessThan(4);
    expect(out.some((s) => s.kind === "cylinder" && s.at.x === CAROUSEL.x && s.at.y === CAROUSEL.y && s.at.z === 0.6 && s.r >= 0.5 && s.at.z + s.h === ROOF_Z)).toBe(true);
  });

  it("roof: cone r 7 with alternating gores; 12 skirt plates hang from its edge, plate k opposite in colour to gore k", () => {
    const { out } = build();
    const roof = out.find((s) => s.kind === "cone" && s.r === 7);
    expect(roof).toBeDefined();
    if (roof?.kind !== "cone") return;
    expect(roof.at.z).toBe(ROOF_Z); expect(roof.sides).toBe(12);
    expect(roof.alt).toBeDefined(); expect(roof.alt).not.toBe(roof.mat);
    const plates = out.filter(isPlate);
    expect(plates).toHaveLength(12);
    plates.forEach((p, k) => {
      expect(p.kind === "poly" && p.h).toBeLessThanOrEqual(1);
      const gore = k % 2 ? roof.alt : roof.mat;
      expect(p.mat, `plate ${k}`).not.toBe(gore);
      const a = (2 * Math.PI * k) / 12 + Math.PI / 12, b = (2 * Math.PI * (k + 1)) / 12 + Math.PI / 12, c = centre(bounds(p));
      const mid = { x: CAROUSEL.x + 7 * Math.cos((a + b) / 2) * Math.cos(Math.PI / 12), y: CAROUSEL.y + 7 * Math.sin((a + b) / 2) * Math.cos(Math.PI / 12) };
      expect(Math.hypot(c.x - mid.x, c.y - mid.y), `plate ${k} under side ${k}`).toBeLessThan(0.15);
    });
  });

  it("bulbs: at most 24 dots, around the skirt", () => {
    const { accents } = build();
    const dots = accents.filter((a) => a.kind === "dot");
    expect(dots.length).toBeGreaterThanOrEqual(12); expect(dots.length).toBeLessThanOrEqual(24);
    for (const d of dots) if (d.kind === "dot") { expect(radius(d.at)).toBeGreaterThan(6.5); expect(d.at.z).toBeLessThanOrEqual(ROOF_Z); }
  });

  it("a pennant (poly) on a mast above the finial's tip", () => {
    const { out } = build();
    const finial = out.find((s) => s.kind === "cone" && s.mat === "copper")!;
    const tip = bounds(finial).max.z;
    const pennant = out.find((s) => s.kind === "poly" && s.z > tip);
    expect(pennant).toBeDefined();
    expect(out.some((s) => s.kind === "prism" && s.mat === "steel" && s.at.z >= tip - EPS && s.at.z + s.h >= (pennant as { z: number }).z)).toBe(true);
  });

  it("an operator booth 1.5 × 1.5 × 2 at the edge, outside the step", () => {
    const { out } = build();
    const booth = out.find((s) => s.kind === "prism" && s.w === 1.5 && s.d === 1.5 && s.h === 2);
    expect(booth).toBeDefined();
    const b = bounds(booth!);
    const near = Math.hypot(Math.max(b.min.x - CAROUSEL.x, 0, CAROUSEL.x - b.max.x), Math.max(b.min.y - CAROUSEL.y, 0, CAROUSEL.y - b.max.y));
    expect(near).toBeGreaterThan(7.6);
  });

  it("fair re-exports the module's CAROUSEL and carousel", () => {
    expect(fairModule.CAROUSEL).toBe(CAROUSEL);
    expect((fairModule as Record<string, unknown>).carousel).toBe(carousel);
    expect(CAROUSEL).toEqual({ x: 194, y: -86 });
  });
});
