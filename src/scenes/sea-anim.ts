import { spot, type Accent } from "../iso/accent";
import { polyline, v3, type Polyline, type Vec2, type Vec3 } from "../iso/geometry";
import type { Solid } from "../iso/solids";
import type { SeaScene } from "./sea";
import { chase, flip, pulse } from "./neon";
import { ship as buildShip, shipAt, wake, type ShipKind } from "./ships";

/**
 * Animated Blog, without Pixi: three ships with their own cycle, their wakes and lights, the amber
 * lighthouse beam (warm light, not neon) and the two buoys, plus the neons of the point:
 * the gallery runs opposite to the beam, the coast ripples and the keeper's sign alternates.
 *
 * Two lanes of two straight legs each, between the harbor mouth and the lower-right corner of the cover: the outbound
 * lane (`LANE_OUT`) starts at the harbor mouth (362, −16), runs east-southeast to (600, 30) and then southeast to the sea
 * end (804.3, 234.3); the return lane (`LANE_BACK`) enters at (834.6, 205.4), goes northwest to (640, −8) and west to the
 * harbor mouth (397, −39). Both pass north of Writing's wide site and leave the cover by its bottom edge near the
 * lower-right corner, the return 22 u from it and the outbound about 42 u further left on screen. The ships appear
 * and fade right there (`FADE_U` fade at both ends), with no trip around the bay or turn in place. Each ship
 * rotates `out → offscreen (OFF_MS) → back → offscreen (PORT_MS, "enters port")` at the same speed and ship k at
 * phase k·T/3 of the period T = `CYCLE_MS`. The water itself (split by depth in `terrain.ts`) is not
 * this file's business: `water-animator.ts` animates it. Spec §7; semi-straight lanes in #87, reshaped in #425,
 * sent to the lower-right corner in #511 (spec 2026-12-04-portfolio-feria-design.md §4).
 */
// Outbound lane: the path of the hull's CENTER (see `shipAt` in ships.ts), so the three ship sizes
// share the same lane. Length 531.3 u. It passes north of Writing's wide site (570, 105).
//
// The sea end is outside the 16:9 cover, so the `FADE_U` fade falls in the bleed; the harbor-mouth one is visible,
// on purpose. Validated against water, `depthAt` ≥ 6, `worldZoneAt === "blog"` for x ≥ 380, occlusion by static
// solids (projected freighter hexagon against that of each solid, see sea-anim.test.ts), `coverQuad(16/9)`, the
// launch (> 20 u), the ≥ 14 u to both Writing rafts and to the headland, and the signs not crossed. Do not move
// vertices without revalidating with sea-anim.test.ts.
export const LANE_OUT: readonly Readonly<Vec2>[] = [{ x: 362, y: -16 }, { x: 600, y: 30 }, { x: 804.3, y: 234.3 }];
// Return lane, in the direction of travel (sea → harbor mouth). Length 533.8 u. Like the outbound lane it passes
// north of Writing's wide site. Its separation from the outbound lane keeps the on-screen silhouettes of two
// freighters (about 55 px tall), one per lane, from touching. Validated like the outbound lane and with those
// silhouettes. Do not move vertices without revalidating with sea-anim.test.ts.
export const LANE_BACK: readonly Readonly<Vec2>[] = [{ x: 834.6, y: 205.4 }, { x: 640, y: -8 }, { x: 397, y: -39 }];
export const SHIPS: readonly { kind: ShipKind; phase: number }[] = [{ kind: "cargo", phase: 0 }, { kind: "tug", phase: 1 / 3 }, { kind: "barge", phase: 2 / 3 }];
// Single speed: with different speeds a ship would catch up with the one ahead in the same lane and they would overlap.
export const LANE_SPEED = 1.2;
export const FADE_U = 30, TURN_U = 20;
export const OFF_MS = 15000, PORT_MS = 30000;
export const BEAM_PERIOD_MS = 8000, BEAM_LEN = 24, BEAM_INNER = 12, BEAM_HALF = (7 * Math.PI) / 180;
export const BUOY_PERIOD_MS = 2000;
export const NEON_STEP_MS = 200, COAST_PERIOD_MS = 3000, KEEPER_SIGN_MS = 4000;
const GALLERY_R_DOT = 0.45, GALLERY_LIT = 2;

// Fair launch (#512): moored off the fill, where the fair's pier will stand (spec §5; the pier moves there in #513), it
// leaves to the lower right, outside the ships' return lane. The end of the route is fixed 29.5 u past the edge of the
// cover, so part of the fade is still inside it. One pause per cycle, at the pier.
export const FERRY_ROUTE: readonly Vec2[] = [{ x: 298, y: -100 }, { x: 420, y: -64 }, { x: 644.1, y: -35.2 }];
export const FERRY_SPEED = 3, FERRY_PAUSE_MS = 4000, FERRY_OFF_MS = 15000;

export type Lane = "out" | "back";
const lanes: Record<Lane, Polyline> = { out: polyline(LANE_OUT), back: polyline(LANE_BACK) };
export const laneLength = (lane: Lane): number => lanes[lane].length;

const lerpAngle = (a: number, b: number, t: number): number => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

/** Point and heading at `dist` units from the start of the lane; the heading is interpolated over the TURN_U around each vertex. */
export function laneAt(lane: Lane, dist: number): { x: number; y: number; heading: number } {
  const route = lanes[lane], p = route.at(dist), seg = route.segs, i = p.seg, s = seg[i]!;
  const local = Math.hypot(p.x - s.a.x, p.y - s.a.y); // distance covered within the leg: `at` does not return the accumulated one
  let heading = s.heading;
  if (local < TURN_U / 2 && i > 0) heading = lerpAngle(seg[i - 1]!.heading, s.heading, 0.5 + local / TURN_U);
  else if (s.len - local < TURN_U / 2 && i < seg.length - 1) heading = lerpAngle(s.heading, seg[i + 1]!.heading, (TURN_U / 2 - (s.len - local)) / TURN_U);
  return { x: p.x, y: p.y, heading };
}

export type ShipLane = Lane | "offscreen";
export interface ShipState { lane: ShipLane; dist: number; heading: number }

const OUT_MS = (laneLength("out") / LANE_SPEED) * 1000, BACK_MS = (laneLength("back") / LANE_SPEED) * 1000;
export const CYCLE_MS = OUT_MS + OFF_MS + BACK_MS + PORT_MS;
const OUT_END_HEADING = laneAt("out", laneLength("out")).heading, BACK_END_HEADING = laneAt("back", laneLength("back")).heading;

/** State of a ship at `ms` from the start of its cycle (`0 ≤ ms < CYCLE_MS`): outbound, off camera, return, in port (off camera). */
export function shipStateAt(ms: number): ShipState {
  if (ms < OUT_MS) { const dist = (ms / 1000) * LANE_SPEED; return { lane: "out", dist, heading: laneAt("out", dist).heading }; }
  ms -= OUT_MS;
  if (ms < OFF_MS) return { lane: "offscreen", dist: laneLength("out"), heading: OUT_END_HEADING };
  ms -= OFF_MS;
  if (ms < BACK_MS) { const dist = (ms / 1000) * LANE_SPEED; return { lane: "back", dist, heading: laneAt("back", dist).heading }; }
  return { lane: "offscreen", dist: laneLength("back"), heading: BACK_END_HEADING };
}

/** Fade of FADE_U at both ends of each lane; off camera, 0. */
export function alphaAt(lane: ShipLane, dist: number): number {
  if (lane === "offscreen") return 0;
  return Math.max(0, Math.min(1, dist / FADE_U, (laneLength(lane) - dist) / FADE_U));
}

const ferryLine = polyline(FERRY_ROUTE);
const FERRY_LEN = ferryLine.length, FERRY_LEG_MS = (FERRY_LEN / FERRY_SPEED) * 1000;
export const FERRY_CYCLE_MS = FERRY_PAUSE_MS + 2 * FERRY_LEG_MS + FERRY_OFF_MS;

export type FerryLeg = "pier" | "out" | "offscreen" | "back";
export interface FerryState { leg: FerryLeg; dist: number; heading: number; alpha: number }

/** State of the launch at `ms` of its cycle (taken modulo `FERRY_CYCLE_MS`): pause at the pier, out, off screen, back. `dist` runs from `FERRY_ROUTE[0]` on both legs. */
export function ferryAt(ms: number): FerryState {
  let t = ((ms % FERRY_CYCLE_MS) + FERRY_CYCLE_MS) % FERRY_CYCLE_MS;
  const fade = (dist: number): number => Math.min(1, (FERRY_LEN - dist) / FADE_U);
  if (t < FERRY_PAUSE_MS) return { leg: "pier", dist: 0, heading: ferryLine.at(0).heading, alpha: 1 };
  t -= FERRY_PAUSE_MS;
  if (t < FERRY_LEG_MS) { const dist = (t / 1000) * FERRY_SPEED; return { leg: "out", dist, heading: ferryLine.at(dist).heading, alpha: fade(dist) }; }
  t -= FERRY_LEG_MS;
  if (t < FERRY_OFF_MS) return { leg: "offscreen", dist: FERRY_LEN, heading: ferryLine.at(FERRY_LEN).heading, alpha: 0 };
  t -= FERRY_OFF_MS;
  const dist = FERRY_LEN - (t / 1000) * FERRY_SPEED;
  return { leg: "back", dist, heading: ferryLine.at(dist).heading + Math.PI, alpha: fade(dist) };
}

export interface ShipFrame { solids: Solid[]; lights: Accent[]; wake: Solid[]; alpha: number; heading?: number }
export interface SeaChanges { ships: boolean[]; beam: boolean; buoys: boolean; ferry: boolean; neon: boolean }
export interface SeaAnim {
  ship(k: number): ShipFrame;
  state(k: number): ShipState;
  beam(): Accent[];
  buoys(): Accent[];
  ferry(): ShipFrame;
  neon(): Accent[];
  tick(dtMs: number): SeaChanges;
}

export function createSeaAnim(scene: SeaScene, opts: { reducedMotion: boolean }): SeaAnim {
  let clock = 0, buoyStep = 0, neonStep = 0, first = true;
  const cycle = SHIPS.map((s) => s.phase * CYCLE_MS);
  const states = cycle.map(shipStateAt);

  // The launch turns on the spot at the vertices (no smoothing, unlike the ships): the heading is that of the current leg.
  let ferryClock = 0, ferryState = ferryAt(0);
  const ferryFrame = (): ShipFrame => {
    const f = ferryState;
    if (f.leg === "offscreen") return { solids: [], lights: [], wake: [], alpha: 0 };
    const pt = ferryLine.at(f.dist), p = { x: pt.x, y: pt.y };
    const built = buildShip("ferry", p, f.heading);
    return { solids: built.solids, lights: built.lights, wake: [{ kind: "ground", mat: "foam", tris: wake("ferry", p, f.heading) }], alpha: f.alpha };
  };

  const shipFrame = (k: number): ShipFrame => {
    const s = states[k]!;
    if (s.lane === "offscreen") return { solids: [], lights: [], wake: [], alpha: 0 };
    const p = laneAt(s.lane, s.dist);
    const kind = SHIPS[k]!.kind, at = shipAt(kind, p, s.heading);
    const built = buildShip(kind, at, s.heading);
    const wakeTris = [{ kind: "ground" as const, mat: "foam" as const, tris: wake(kind, at, s.heading) }];
    return { solids: built.solids, lights: built.lights, wake: wakeTris, alpha: alphaAt(s.lane, s.dist), heading: s.heading };
  };

  const angleAt = (t: number): number => (opts.reducedMotion ? 0 : ((t % BEAM_PERIOD_MS) / BEAM_PERIOD_MS) * Math.PI * 2);
  const beamAngle = (): number => angleAt(clock);
  const wedge = (a: number, len: number, color: Accent["color"], alpha: number): Accent => {
    const o: Vec3 = scene.lantern;
    return { kind: "poly", pts: [v3(o.x, o.y, o.z), v3(o.x + len * Math.cos(a - BEAM_HALF), o.y + len * Math.sin(a - BEAM_HALF), o.z), v3(o.x + len * Math.cos(a + BEAM_HALF), o.y + len * Math.sin(a + BEAM_HALF), o.z)], color, alpha };
  };

  const buoyOn = (k: number): boolean => Math.floor((clock + k * (BUOY_PERIOD_MS / 2)) / (BUOY_PERIOD_MS / 2)) % 2 === 0;

  /** Gallery, coast and sign. Step 0 (and reduced motion) = fixed lit state; the gallery runs opposite to the beam. */
  const neon = (): Accent[] => {
    const { gallery, coast, keeperSign } = scene.neon, at = neonStep * NEON_STEP_MS;
    const on = chase(gallery.length, -neonStep, GALLERY_LIT);
    return [
      ...gallery.filter((_, k) => on[k]).map((p): Accent => spot(p, GALLERY_R_DOT, "magenta")),
      ...coast.map((p, k): Accent => ({ kind: "dot", at: p, r: 0.3 + 0.3 * (neonStep === 0 ? 1 : pulse(at, COAST_PERIOD_MS, k / coast.length)), color: "cyan" })),
      { ...keeperSign, color: flip(Math.floor(at / KEEPER_SIGN_MS), "cyan", "magenta") },
    ];
  };

  return {
    ship: shipFrame,
    state: (k) => states[k]!,
    beam: () => {
      const a = beamAngle();
      return [wedge(a, BEAM_LEN, "amberBleed", 0.5), wedge(a, BEAM_INNER, "amber", 0.6)];
    },
    buoys: () => scene.buoys.flatMap((b, k) => (buoyOn(k) ? [{ kind: "dot" as const, at: v3(b.x, b.y, b.z + 0.3), r: 0.8, color: "magentaMid" as const }] : [])),
    ferry: ferryFrame,
    neon,
    tick(dtMs) {
      if (opts.reducedMotion || !Number.isFinite(dtMs) || dtMs <= 0) return { ships: SHIPS.map(() => false), beam: false, buoys: false, ferry: false, neon: false };
      const all = first; first = false;
      const angle = angleAt(clock);
      clock += dtMs;
      // the rounding of `%` can only over-mark the beam, never under-mark it: the frame comes from the same `angleAt(clock)`
      const c: SeaChanges = { ships: [], beam: all || angleAt(clock) !== angle, buoys: all, ferry: all, neon: all };
      for (let k = 0; k < SHIPS.length; k++) {
        const prev = states[k]!;
        cycle[k] = (cycle[k]! + dtMs) % CYCLE_MS; states[k] = shipStateAt(cycle[k]!);
        const next = states[k]!;
        // a state transition always marks (#64), even if dist and heading coincided
        c.ships[k] = all || prev.lane !== next.lane || prev.dist !== next.dist || prev.heading !== next.heading;
      }
      const bs = Math.floor(clock / (BUOY_PERIOD_MS / 2));
      if (bs !== buoyStep) { buoyStep = bs; c.buoys = true; }
      const fp = ferryState;
      ferryClock = (ferryClock + dtMs) % FERRY_CYCLE_MS; ferryState = ferryAt(ferryClock);
      c.ferry = all || fp.leg !== ferryState.leg || fp.dist !== ferryState.dist || fp.heading !== ferryState.heading;
      const ns = Math.floor(clock / NEON_STEP_MS);
      if (ns !== neonStep) { neonStep = ns; c.neon = true; }
      return c;
    },
  };
}
