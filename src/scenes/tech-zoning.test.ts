import { describe, expect, it } from "vitest";
import { southParcels, techBlocks, parcelBlock, type SprawlBlock } from "./sprawl-grid";
import { ARENA, AUDITORIUM, PLAZAS, TECH_CELLS, blockParity, isCell, isTechCell, zoneKinds } from "./tech-zoning";

// #540: tech builds only its four cells (was every south parcel, zoned with an rng draw)
const blocks = techBlocks();
const cellIndex = (c: { col: number; row: number }) => blocks.findIndex((b) => isCell(b, c));
const neighbors = (a: SprawlBlock, b: SprawlBlock) => {
  const p = a.parcel!.cell, q = b.parcel!.cell; return (p.row === q.row && Math.abs(p.col - q.col) === 30) || (p.col === q.col && Math.abs(p.row - q.row) === 30);
};

describe("zoneKinds", () => {
  it("one kind per block, by cell: arena, auditorium and the two plazas", () => {
    const kinds = zoneKinds(blocks);
    expect(kinds).toHaveLength(blocks.length);
    expect(kinds[cellIndex(ARENA)]).toBe("arena");
    expect(kinds[cellIndex(AUDITORIUM)]).toBe("auditorium");
    for (const p of PLAZAS) expect(kinds[cellIndex(p)]).toBe("plaza");
    expect([...kinds].sort()).toEqual(["arena", "auditorium", "plaza", "plaza"]);
  });

  it("every TECH_CELLS cell is exactly one tech block", () => {
    for (const c of TECH_CELLS) expect(blocks.filter((b) => isCell(b, c)), JSON.stringify(c)).toHaveLength(1);
    expect(blocks.every((b) => isTechCell(b.parcel!))).toBe(true);
  });

  it("a block that is not a tech cell throws", () => {
    const other = southParcels().find((p) => !isTechCell(p))!;
    expect(() => zoneKinds([parcelBlock(other)])).toThrow(/not a tech cell/);
  });

  it("takes no rng: the signature is the blocks alone", () => {
    expect(zoneKinds.length).toBe(1);
    expect(zoneKinds(blocks)).toEqual(zoneKinds(blocks));
  });

  it("blockParity alternates between neighboring parcels, by cell", () => {
    for (const b of blocks) expect(blockParity(b)).toBe((((b.parcel!.cell.col - 13) / 30 + (b.parcel!.cell.row - 21) / 30) & 1));
    const all = southParcels().map(parcelBlock);
    all.forEach((a) => all.forEach((b) => { if (neighbors(a, b)) expect(blockParity(a), `${a.x},${a.y} → ${b.x},${b.y}`).not.toBe(blockParity(b)); }));
  });
});
