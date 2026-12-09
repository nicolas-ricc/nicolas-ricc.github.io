import { describe, expect, it } from "vitest";
import { SEED } from "../map/seed";
import { world } from "../scenes/world";
import type { CityLights } from "./lights";

/** FNV-1a over a string: a short, stable digest of a long fingerprint. */
const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
};
const pt = (p: { x: number; y: number; z: number }): string => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;

/** Every window and neon `lights()` publishes, by owner and geometry, with its state. */
function fingerprint(l: CityLights): { windows: number; on: number; warm: number; animable: number; neons: number; flicker: number | null; windowsHash: string; neonsHash: string } {
  const ws = l.windows.map((w) => `${w.owner}|${w.window.pts.map(pt).join(";")}|${w.on ? 1 : 0}|${w.color}|${w.animable ? 1 : 0}`);
  const ns = l.neons.map((n) => `${n.owner}|${n.slot.shop}|${n.slot.pts.map(pt).join(";")}|${n.color}|${n.accents.length}`);
  return {
    windows: l.windows.length,
    on: l.windows.filter((w) => w.on).length,
    warm: l.windows.filter((w) => w.color === "windowWarm").length,
    animable: l.windows.filter((w) => w.animable).length,
    neons: l.neons.length,
    flicker: l.flicker,
    windowsHash: fnv(ws.join("\n")),
    neonsHash: fnv(ns.join("\n")),
  };
}

describe("lights() on the world (#555)", () => {
  // Pinned on main before the covered() grid index and the tessellation cache: both must leave lights() unchanged.
  it("publishes the same windows and neons as before the index", () => {
    expect(fingerprint(world(SEED).city!.lights)).toEqual(PINNED);
  });
});

// Re-pinned for story #551 (visible avenues: the trio's camera side is lower, so fewer windows), 2026-12-09: the same fingerprint
// on feature/551-avenidas-visibles c0c6aca without the grid index and after merging it from main. Was main @ f03acbb: windows 9625, on 4559, warm 5771, hashes 35b8ded5 / 9d59af0d.
const PINNED = { windows: 8455, on: 4029, warm: 5188, animable: 40, neons: 4, flicker: 0, windowsHash: "91703fdd", neonsHash: "39c6e7fd" };
