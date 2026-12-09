import { describe, expect, it } from "vitest";
import { v3 } from "../iso/geometry";
import { project } from "../iso/project";
import { bounds } from "../iso/solids";
import { HEADLAND, worldZoneAt } from "../map/geo";
import { createRng } from "../map/seed";
import { LANTERN_Z, LIGHTHOUSE, sea } from "../scenes/sea";
import { labelLayout, signBox, writingSite, zoneSigns, type ScreenBox } from "./signs";
import { coverView, pointerToWorld, type View } from "./view";

/** The 14 hosts of spec 2026-11-18 §5.1, from desktop to phone. */
const SIZES: [number, number][] = [
  [1920, 955], [1600, 900], [1440, 900], [1366, 1024], [1280, 900], [1180, 820], [1024, 768],
  [1000, 1000], [900, 1000], [820, 1180], [768, 1024], [430, 932], [390, 750], [360, 740],
];
const toHost = (b: ScreenBox, v: View): ScreenBox =>
  ({ minX: b.minX * v.scale + v.x, minY: b.minY * v.scale + v.y, maxX: b.maxX * v.scale + v.x, maxY: b.maxY * v.scale + v.y });

/** The three phones of the list, below 640 px: until #548 RESUME did not fit beside PORTFOLIO there (D10 of #471); since #548 it is whole and on its sign. #548 dropped the lantern there; #550 moved the headland south and the lantern is required again. */
const NARROW = new Set(["430×932", "390×750", "360×740"]);
const PAD = { hw: 50, hh: 20 };
const M = 8; // px of margin to the host edge

describe("the cover shows the three signs and the lighthouse (#428, #474)", () => {
  it.each(SIZES)("%i×%i: the three signs, Writing at writingSite, and the lantern fall inside the host", (w, h) => {
    const v = coverView(w, h), signs = zoneSigns(writingSite(w, h));
    for (const [id, s] of Object.entries(signs)) { // since #548 RESUME too, on every host of the list
      const b = toHost(signBox(s), v);
      expect(b.minX, `${id} left`).toBeGreaterThanOrEqual(0);
      expect(b.maxX, `${id} right`).toBeLessThanOrEqual(w);
      expect(b.minY, `${id} top`).toBeGreaterThanOrEqual(0);
      expect(b.maxY, `${id} bottom`).toBeLessThanOrEqual(h);
    }
    const l = project(v3(LIGHTHOUSE.x, LIGHTHOUSE.y, LANTERN_Z));
    const lx = l.x * v.scale + v.x, ly = l.y * v.scale + v.y;
    expect(lx).toBeGreaterThanOrEqual(0); expect(lx).toBeLessThanOrEqual(w);
    expect(ly).toBeGreaterThanOrEqual(0); expect(ly).toBeLessThanOrEqual(h);
  });

  it.each(SIZES.filter(([w]) => w >= 640))("%i×%i: RESUME is whole, 8 px inside the host", (w, h) => {
    const b = toHost(signBox(zoneSigns(writingSite(w, h)).cv), coverView(w, h));
    expect(b.minX).toBeGreaterThanOrEqual(M); expect(b.maxX).toBeLessThanOrEqual(w - M);
    expect(b.minY).toBeGreaterThanOrEqual(M); expect(b.maxY).toBeLessThanOrEqual(h - M);
  });

  it.each(SIZES.filter(([w, h]) => NARROW.has(`${w}×${h}`)))("%i×%i: RESUME is whole, M inside the host, and its label is on the sign (#548)", (w, h) => {
    const v = coverView(w, h), raw = signBox(zoneSigns(writingSite(w, h)).cv), b = toHost(raw, v);
    expect(b.minX).toBeGreaterThanOrEqual(M); expect(b.maxX).toBeLessThanOrEqual(w - M);
    expect(b.minY).toBeGreaterThanOrEqual(M); expect(b.maxY).toBeLessThanOrEqual(h - M);
    expect(labelLayout(raw, v, { w, h }, PAD).mode).toBe("sign");
  });

  it("the narrow hosts are the only ones below 640 px in the list", () => {
    expect(SIZES.filter(([w]) => w < 640).map(([w, h]) => `${w}×${h}`)).toEqual([...NARROW]);
  });

  it.each(SIZES)("%i×%i: Writing's word center is low and right, never in the middle", (w, h) => {
    const b = toHost(signBox(zoneSigns(writingSite(w, h)).blog), coverView(w, h));
    const cx = (b.minX + b.maxX) / 2 / w, cy = (b.minY + b.maxY) / 2 / h;
    expect(cx).toBeGreaterThanOrEqual(w / h < 16 / 9 ? 0.48 : 0.52); // #548: 0.49–0.50 at 1180×820 and 1280×900
    expect(cy).toBeGreaterThanOrEqual(0.68);
    if (w / h >= 16 / 9) {
      expect(cx).toBeGreaterThanOrEqual(0.7);
      expect(cx).toBeLessThanOrEqual(0.88);
    }
  });
});

describe("writingSite (#428)", () => {
  it.each([[1600, 900], [1920, 955], [2100, 900], [2700, 900]])("%i×%i (≥ 16:9) is wide", (w, h) => {
    expect(writingSite(w, h)).toBe("wide");
  });
  it.each([[900, 1000], [820, 1180], [390, 750]])("%i×%i (aspect < 1) is tall", (w, h) => {
    expect(writingSite(w, h)).toBe("tall");
  });
  it("at 900 px high, sweeping the width 700..1700 by 1 px, the site changes exactly once, tall to wide", () => {
    const seq: string[] = [];
    for (let w = 700; w <= 1700; w++) seq.push(writingSite(w, 900));
    const changes = seq.filter((s, i) => i > 0 && s !== seq[i - 1]).length;
    expect(changes).toBe(1);
    expect(seq[0]).toBe("tall");
    expect(seq.at(-1)).toBe("wide");
  });
  it("writingSite(0, 0) is tall and does not throw", () => {
    expect(writingSite(0, 0)).toBe("tall");
  });
});

/** Host box of the lighthouse tower (#550): the 17 solids of `lighthouse()` (6 drums, gallery deck, 8 posts, lantern, cap), every corner of their bounds. */
function towerBox(v: View): ScreenBox {
  const tower = sea(createRng(7)).solids.filter((s) => { const b = bounds(s); return Math.hypot((b.min.x + b.max.x) / 2 - LIGHTHOUSE.x, (b.min.y + b.max.y) / 2 - LIGHTHOUSE.y) < 4; });
  expect(tower).toHaveLength(17);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of tower) {
    const b = bounds(s);
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
      const p = project(v3(x, y, z)), hx = p.x * v.scale + v.x, hy = p.y * v.scale + v.y;
      minX = Math.min(minX, hx); maxX = Math.max(maxX, hx); minY = Math.min(minY, hy); maxY = Math.max(maxY, hy);
    }
  }
  return { minX, minY, maxX, maxY };
}

describe("the lighthouse tower fits the phone (#550)", () => {
  it.each([[360, 780], [390, 844], [430, 932]])("%i×%i: the whole tower, base to cap, and the beam origin are M px inside the host", (w, h) => {
    const v = coverView(w, h), b = towerBox(v);
    expect(b.minX).toBeGreaterThanOrEqual(M); expect(b.maxX).toBeLessThanOrEqual(w - M);
    expect(b.minY).toBeGreaterThanOrEqual(M); expect(b.maxY).toBeLessThanOrEqual(h - M);
    const l = project(v3(LIGHTHOUSE.x, LIGHTHOUSE.y, LANTERN_Z)), lx = l.x * v.scale + v.x, ly = l.y * v.scale + v.y;
    expect(lx).toBeGreaterThanOrEqual(M); expect(lx).toBeLessThanOrEqual(w - M);
    expect(ly).toBeGreaterThanOrEqual(M); expect(ly).toBeLessThanOrEqual(h - M);
  });

  it.each([[1366, 657], [1600, 900], [1920, 1080]])("%i×%i: the whole headland and the tower are inside the wide host", (w, h) => {
    const v = coverView(w, h);
    for (const [x, y] of HEADLAND) {
      const p = project(v3(x, y, 0)), hx = p.x * v.scale + v.x, hy = p.y * v.scale + v.y;
      expect(hx).toBeGreaterThanOrEqual(0); expect(hx).toBeLessThanOrEqual(w);
      expect(hy).toBeGreaterThanOrEqual(0); expect(hy).toBeLessThanOrEqual(h);
    }
    const b = towerBox(v);
    expect(b.minX).toBeGreaterThanOrEqual(0); expect(b.maxX).toBeLessThanOrEqual(w);
    expect(b.minY).toBeGreaterThanOrEqual(0); expect(b.maxY).toBeLessThanOrEqual(h);
  });

  it("360×780: a tap on the lighthouse base hits Blog", () => {
    const v = coverView(360, 780), p = project(v3(LIGHTHOUSE.x, LIGHTHOUSE.y, 0));
    const px = p.x * v.scale + v.x, py = p.y * v.scale + v.y;
    expect(px).toBeLessThanOrEqual(360 - M);
    const w = pointerToWorld(v, px, py);
    expect(worldZoneAt(w.x, w.y)).toBe("blog");
  });
});
