import { WORLD } from "../map/geo";
import type { Rng } from "../map/seed";
import { ROWS, type Rect } from "./city-grid";
import type { SprawlBlock } from "./sprawl-grid";
import { COASTAL_CUT_Y, type Parcel } from "./city-plan";

/** Zoning of the tech district: decides the kind of each block in a pre-pass, before building anything. */
export type Kind = "monoblock" | "houses" | "plaza" | "school" | "club" | "arena" | "auditorium" | "low";

/** Distance radius: monoblocks up to `MONOBLOCK_D` from the content, houses after that. */
export const MONOBLOCK_D = 130;
/** Fixed parcels of the neighborhood, by cell of the city plan. */
export const ARENA = { col: 103, row: 411 } as const;
export const AUDITORIUM = { col: 43, row: 381 } as const;
export const SCHOOL = { col: 103, row: 501 } as const, CLUB = { col: 133, row: 531 } as const;
export const PLAZAS = [{ col: 133, row: 471 }, { col: 73, row: 441 }] as const;
/** The cells tech keeps (#540): the arena, the auditorium and the two plazas; every other south parcel is the city's. */
export const TECH_CELLS: readonly { col: number; row: number }[] = [ARENA, AUDITORIUM, ...PLAZAS];
/** Is the parcel one of the `TECH_CELLS` (by cell)? */
export const isTechCell = (p: Parcel): boolean => TECH_CELLS.some((c) => c.col === p.cell.col && c.row === p.cell.row);

/** Is the block a south parcel of the neighborhood (centroid south of the coastal cut, `COASTAL_CUT_Y`)? */
export const inNeighborhood = (b: SprawlBlock): boolean => b.parcel !== undefined && b.parcel.c.y > COASTAL_CUT_Y;
/** Checkerboard parity of the block: a parcel by its cell, a west block by the old grid; immediate neighbors alternate 0/1. */
export const blockParity = (b: SprawlBlock | Rect): 0 | 1 => {
  const p = "parcel" in b ? b.parcel : undefined;
  return (p ? ((p.cell.col - 13) / 30 + (p.cell.row - 21) / 30) & 1 : (Math.round((b.x + 84) / 30) + rowStep(b.y)) & 1) as 0 | 1;
};
/** Row step of a plain rect (no parcel): every 24 from 328 to the south; in the city rows (`ROWS`, with steps of 24 and 30) it counts rows backwards from 328, so the checkerboard also alternates there. */
const rowStep = (y: number): number => { const k = ROWS.indexOf(y as (typeof ROWS)[number]); return y < 328 && k >= 0 ? k - ROWS.length : Math.round((y - 328) / 24); };

/** Is the block the south parcel of this cell? */
export const isCell = (b: SprawlBlock, c: { col: number; row: number }): boolean => b.parcel !== undefined && b.parcel.cell.col === c.col && b.parcel.cell.row === c.row;

/** Kind of a fixed block (a parcel by cell), or null. */
const fixedKind = (b: SprawlBlock): Kind | null => {
  if (isCell(b, ARENA)) return "arena";
  if (isCell(b, AUDITORIUM)) return "auditorium";
  if (isCell(b, SCHOOL)) return "school";
  if (isCell(b, CLUB)) return "club";
  return PLAZAS.some((c) => isCell(b, c)) ? "plaza" : null;
};

/** One kind per block, in the order received; the fixed ones consume no rng, the rest a single `chance(0.12)` roll. */
export function zoneKinds(rng: Rng, blocks: readonly SprawlBlock[]): Kind[] {
  return blocks.map((b): Kind => {
    const fixed = fixedKind(b);
    if (fixed) return fixed;
    const draw = rng.chance(0.12), p = b.parcel;
    if (!p) return "houses"; // every tech block is a south parcel; the draw is taken all the same
    if (Math.min(b.w, b.d) < 20) return "low"; // too narrow for the pieces (≥ 20 × 20), plaza included; the draw is already taken
    if (draw) return "plaza";
    return p.area >= 450 && blockParity(b) === 0 && p.c.y < WORLD.y1 + MONOBLOCK_D ? "monoblock" : "houses";
  });
}
