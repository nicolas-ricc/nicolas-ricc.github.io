import { Z_SCALE } from "../iso/project";
import type { Vec2 } from "../iso/geometry";
import { axis, type Axis, type Parcel } from "../scenes/city-plan";

/** Camera-plane cap (issue #557, spec 2026-12-08-resume-avenidas-visibles-design.md §2): the plaza avenue and both diagonals keep their asphalt visible. `v` is the visible fraction of the road, `floor` the lowest cap. */
export const AVENUE_CAP = { axes: ["plaza", "diagonalNorte", "diagonalSur"], v: 0.2, floor: 5 } as const;

/** Frame of an axis, as the lab's `frame()`: unit direction `d`, unit normal `n` toward the camera (`n.x + n.y > 0`), `k = n.x + n.y`, length `L`. */
export function cameraFrame(a: Axis): { d: Vec2; n: Vec2; k: number; L: number } {
  const dx = a.to.x - a.from.x, dy = a.to.y - a.from.y, L = Math.hypot(dx, dy), d = { x: dx / L, y: dy / L };
  let n = { x: -d.y, y: d.x };
  if (n.x + n.y < 0) n = { x: -n.x, y: -n.y };
  return { d, n, k: n.x + n.y, L };
}

/** Max height of a parcel on the camera side of an avenue: `(W (1 − v) + D) / (Z_SCALE k)`, D the gap from the road edge to the nearest vertex. Infinity when no avenue covers it. */
export function avenueCap(p: Parcel): number {
  let best = Infinity;
  for (const id of AVENUE_CAP.axes) {
    const a = axis(id), { d, n, k, L } = cameraFrame(a), rx = p.c.x - a.from.x, ry = p.c.y - a.from.y;
    const s = n.x * rx + n.y * ry, u = d.x * rx + d.y * ry;
    if (s <= 0 || u < 0 || u > L) continue;
    const D = Math.max(0, Math.min(...p.poly.map((q) => n.x * (q.x - a.from.x) + n.y * (q.y - a.from.y))) - a.w / 2);
    best = Math.min(best, Math.max(AVENUE_CAP.floor, (a.w * (1 - AVENUE_CAP.v) + D) / (Z_SCALE * k)));
  }
  return best;
}
