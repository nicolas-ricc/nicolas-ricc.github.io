/** The fair's Ferris wheel (#516): its animated solid and its static support (A-frames, boarding platform, ticket booth, motor box, hub sign). */
import type { Accent } from "../iso/accent";
import { v3, type Vec3 } from "../iso/geometry";
import { isBehind, overlaps, screenBounds } from "../iso/depth";
import { bounds, isFlat, wheelPoint, type Solid } from "../iso/solids";
import type { AccentColor } from "../map/palette-iso";
import { prism, rotBox, sign } from "./fair-kit";

/** On the southeast beach, between the carousel and the boardwalk: 20 u radius so it reads from the cover. Position chosen so nothing static ends up in front of it on screen (the test's rule). */
export const WHEEL = { x: 232, y: -78, r: 20, hub: 23, sides: 20, innerRim: 16, width: 1.2 } as const;
export function wheelSolid(angle: number): Solid {
  return {
    kind: "wheel", at: v3(WHEEL.x, WHEEL.y, WHEEL.hub), r: WHEEL.r, width: WHEEL.width, mat: "steel", sides: WHEEL.sides, angle, innerRim: WHEEL.innerRim,
    gondolas: { mat: "signal", w: 1.6, d: 1.2, h: 1.4, n: 12, mats: ["signal", "safety", "livery"], roof: "whitewash" },
  };
}

/** 40 rim lights (20 per rim, one per section, at the section joints so none lands on a gondola's hang point) on the drawn wheel; each light step swaps the colours of neighbouring sections, so the marquee chases along both rims. */
export function wheelLightPoints(axis: Vec3, angle: number, step: number): Accent[] {
  const lights = (radius: number, even: AccentColor, odd: AccentColor): Accent[] =>
    Array.from({ length: WHEEL.sides }, (_, k) => ({ kind: "dot" as const, at: wheelPoint(axis, angle + (2 * Math.PI * k) / WHEEL.sides, radius), r: 0.35, color: (k + step) % 2 === 0 ? even : odd }));
  return [...lights(WHEEL.r - WHEEL.width / 2, "magenta", "cyan"), ...lights(WHEEL.innerRim - WHEEL.width / 2, "amber", "magenta")];
}

const wheelBox = bounds(wheelSolid(0)), wheelScreen = screenBounds(wheelBox);
/** True when a raised solid draws in front of the wheel on screen (the rule of fair-moves.test.ts, #513). */
export const standsInFront = (s: Solid): boolean => {
  if (isFlat(s)) return false;
  const sb = bounds(s);
  return overlaps(wheelScreen, screenBounds(sb)) && isBehind(wheelBox, sb);
};

const S = Math.SQRT1_2, ALONG_U = -Math.PI / 4;
/** World point of the wheel frame: `u` along the wheel's plane (1, −1), `n` along its normal (1, 1), towards the camera. */
const P = (u: number, n: number) => ({ x: WHEEL.x + S * (u + n), y: WHEEL.y + S * (n - u) });
const FOOT = 13, FOOT_Z = 0.4, BRACE_Z = 11.5;

/** Static support: two A-frames (one each side of the plane), axle, boarding platform with steps and railing, ticket booth, motor box and a hub sign. */
export function wheelSupport(out: Solid[], accents: Accent[]): void {
  const hub = WHEEL.hub, beam = (a: { x: number; y: number }, za: number, b: { x: number; y: number }, zb: number, w: number): Solid => ({ kind: "beam", from: v3(a.x, a.y, za), to: v3(b.x, b.y, zb), w, h: w, mat: "steel" });
  const braceU = (FOOT * (hub - BRACE_Z)) / (hub - FOOT_Z);
  for (const n of [-2.4, 2.4]) {
    for (const u of [-FOOT, FOOT]) {
      const f = P(u, n);
      out.push(prism(f.x - 0.8, f.y - 0.8, 0, 1.6, 1.6, FOOT_Z, "concrete"), beam(f, FOOT_Z, P(0, n), hub, 0.5));
    }
    out.push(beam(P(-braceU, n), BRACE_Z, P(braceU, n), BRACE_Z, 0.3));
  }
  out.push(beam(P(0, -2.9), hub, P(0, 2.9), hub, 0.6));

  // boarding platform, stairs towards −u (the wheel's walk) and a railing open at the front and at the stairs
  const c = P(0, 0);
  out.push(rotBox(c.x, c.y, 8, 4, ALONG_U, 0, 1.2, "deck"));
  [0.9, 0.6, 0.3].forEach((h, k) => { const p = P(-4.3 - 0.6 * k, 0); out.push(rotBox(p.x, p.y, 0.6, 2, ALONG_U, 0, h, "deck")); });
  const back = P(0, -1.9), end = P(3.9, 0);
  out.push(rotBox(back.x, back.y, 8, 0.12, ALONG_U, 2, 0.12, "steel"), rotBox(end.x, end.y, 0.12, 4, ALONG_U, 2, 0.12, "steel"));
  for (const [u, n] of [[-3.9, -1.9], [0, -1.9], [3.9, -1.9], [3.9, 0], [3.9, 1.9]] as const) { const p = P(u, n); out.push(rotBox(p.x, p.y, 0.12, 0.12, ALONG_U, 1.2, 0.8, "steel")); }

  out.push(prism(217.5, -68.5, 0, 2, 2, 2.4, "whitewash")); // ticket booth, wholly behind the wheel's plane
  accents.push(sign(217.8, 219.2, -66.48, 1.4, 2.1, "amber"));
  out.push(prism(236.6, -90.4, 0, 1.6, 1.2, 1, "rust")); // motor box beside the back frame's +u foot
  accents.push(sign(231.6, 234.4, -77, 22.2, 23.8, "magenta")); // hub sign, 1.4 in front of the plane
}
