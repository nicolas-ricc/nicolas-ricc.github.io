import { ROWS, type Rect } from "./city-grid";
import type { SprawlBlock } from "./sprawl-grid";
import type { Parcel } from "./city-plan";

/** Zoning of the tech district: the kind of each of its blocks, by cell (#540: tech keeps only its landmarks and plazas). */
export type Kind = "arena" | "auditorium" | "plaza";

/** Fixed parcels of the neighborhood, by cell of the city plan. */
export const ARENA = { col: 103, row: 411 } as const;
export const AUDITORIUM = { col: 43, row: 381 } as const;
export const PLAZAS = [{ col: 133, row: 471 }, { col: 73, row: 441 }] as const;
/** The cells tech keeps (#540): the arena, the auditorium and the two plazas; every other south parcel is the city's. */
export const TECH_CELLS: readonly { col: number; row: number }[] = [ARENA, AUDITORIUM, ...PLAZAS];
/** Is the parcel one of the `TECH_CELLS` (by cell)? */
export const isTechCell = (p: Parcel): boolean => TECH_CELLS.some((c) => c.col === p.cell.col && c.row === p.cell.row);

/** Checkerboard parity of the block: a parcel by its cell, a west block by the old grid; immediate neighbors alternate 0/1. */
export const blockParity = (b: SprawlBlock | Rect): 0 | 1 => {
  const p = "parcel" in b ? b.parcel : undefined;
  return (p ? ((p.cell.col - 13) / 30 + (p.cell.row - 21) / 30) & 1 : (Math.round((b.x + 84) / 30) + rowStep(b.y)) & 1) as 0 | 1;
};
/** Row step of a plain rect (no parcel): every 24 from 328 to the south; in the city rows (`ROWS`, with steps of 24 and 30) it counts rows backwards from 328, so the checkerboard also alternates there. */
const rowStep = (y: number): number => { const k = ROWS.indexOf(y as (typeof ROWS)[number]); return y < 328 && k >= 0 ? k - ROWS.length : Math.round((y - 328) / 24); };

/** Is the block the south parcel of this cell? */
export const isCell = (b: SprawlBlock, c: { col: number; row: number }): boolean => b.parcel !== undefined && b.parcel.cell.col === c.col && b.parcel.cell.row === c.row;

/** One kind per block, in the order received, by cell and with no rng; a block that is not a tech cell throws. */
export function zoneKinds(blocks: readonly SprawlBlock[]): Kind[] {
  return blocks.map((b): Kind => {
    if (isCell(b, ARENA)) return "arena";
    if (isCell(b, AUDITORIUM)) return "auditorium";
    if (PLAZAS.some((c) => isCell(b, c))) return "plaza";
    throw new Error(`not a tech cell: ${b.parcel ? `${b.parcel.cell.col},${b.parcel.cell.row}` : "no parcel"}`);
  });
}
