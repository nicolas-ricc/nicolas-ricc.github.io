import { v3 } from "../iso/geometry";
import type { Scene } from "./shipyard";

/** What a tick moved: only the trolley (#403: the trolley lamp and welding sparks were dots, removed). */
export interface AnimChanges { trolley: boolean }
export interface ShipyardAnim {
  tick(dtMs: number): AnimChanges;
}

export const TROLLEY_CYCLE_MS = 14000;
export const TROLLEY_PAUSE_MS = 2000;
const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Position 0..1 of the trolley within the cycle: pause, outbound, pause, return. */
function trolleyPhase(ms: number): number {
  const move = (TROLLEY_CYCLE_MS - 2 * TROLLEY_PAUSE_MS) / 2;
  const t = ms % TROLLEY_CYCLE_MS;
  if (t < TROLLEY_PAUSE_MS) return 0;
  if (t < TROLLEY_PAUSE_MS + move) return easeInOut((t - TROLLEY_PAUSE_MS) / move);
  if (t < 2 * TROLLEY_PAUSE_MS + move) return 1;
  return 1 - easeInOut((t - 2 * TROLLEY_PAUSE_MS - move) / move);
}

/** Gantry trolley along its beam. Frozen with reduced motion; a non-finite or non-positive dt changes nothing. */
export function createShipyardAnim(scene: Scene, opts: { reducedMotion: boolean }): ShipyardAnim {
  const [y0, y1] = scene.trolleyRange;
  let clock = 0;

  return {
    tick(dtMs) {
      if (opts.reducedMotion || !Number.isFinite(dtMs) || dtMs <= 0) return { trolley: false };
      clock += dtMs;
      const y = y0 + (y1 - y0) * trolleyPhase(clock);
      if (y === scene.trolley.at.y) return { trolley: false };
      // New object, not a mutation. Solids are immutable once tessellated (#555 cache keyed by identity).
      scene.trolley = { ...scene.trolley, at: v3(scene.trolley.at.x, y, scene.trolley.at.z) };
      return { trolley: true };
    },
  };
}
