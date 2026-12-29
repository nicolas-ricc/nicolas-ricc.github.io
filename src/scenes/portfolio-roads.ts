import type { Vec2 } from "../iso/geometry";
import type { Solid } from "../iso/solids";

/**
 * The streets of Portfolio's industrial bleed (#569, approved plan). Each has its axis in world units and its road width `w`.
 * They lie on the bleed, so they exist only with the whole world, as the hinterland does.
 */
export const PORTFOLIO_ROADS: readonly { name: string; w: number; pts: readonly [Vec2, Vec2] }[] = [
  { name: "Avenida de la Feria", w: 8, pts: [{ x: 94, y: -186 }, { x: 94, y: -65.5 }] },
  { name: "Calle de las Vías", w: 6, pts: [{ x: -112, y: -65.5 }, { x: 94, y: -65.5 }] },
  { name: "Calle de los Silos", w: 8, pts: [{ x: -62, y: -141 }, { x: 94, y: -141 }] },
  { name: "Calle del Ferrocarril", w: 8, pts: [{ x: -90, y: -62 }, { x: -90, y: 51 }] },
  { name: "Calle de la Feria Norte", w: 8, pts: [{ x: 94, y: -186 }, { x: 198, y: -186 }] },
  { name: "Avenida del Puerto Norte", w: 10, pts: [{ x: 198, y: -330 }, { x: 198, y: -186 }] },
  { name: "Calle Norte", w: 8, pts: [{ x: 6, y: -217 }, { x: 240, y: -217 }] },
  { name: "Calle del Playón", w: 8, pts: [{ x: 72, y: -285 }, { x: 210, y: -285 }] },
];

/**
 * Every `paving` sidewalk (2 u wider on each side) first, then every `road` over them. Ground paints in insertion order,
 * so a sidewalk never crosses another street's carriageway at a junction. Strips pushed later paint over all of these.
 */
export function portfolioRoads(out: Solid[]): void {
  for (const { w, pts } of PORTFOLIO_ROADS) out.push({ kind: "strip", path: [...pts], width: w + 4, z: 0.05, mat: "paving" });
  for (const { w, pts } of PORTFOLIO_ROADS) out.push({ kind: "strip", path: [...pts], width: w, z: 0.1, mat: "road" });
}
