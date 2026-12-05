import { describe, expect, it } from "vitest";
import { bounds, isFlat, type Solid } from "../iso/solids";
import { COVER_MARGIN, WORLD, inBuildRegion, inCoverQuad } from "../map/geo";
import { createRng, SEED } from "../map/seed";
import { isStrip } from "../city/zoning";
import { fingerprint } from "../iso/fingerprint";
import type { Box } from "../world/frame";
import { WATERFRONT_RECT, blockRect, insideInflated } from "./tech-budget";
import { EXHIBITS } from "../lab/exhibits";
import { CITY_EDGE } from "./city-grid";
import { axis, axisBand, onAxis, pointInPoly, type Parcel } from "./city-plan";
import { newCtx, blockAt } from "./neighborhood-fixtures";
import { plaza } from "./neighborhood-plaza";
import { GREEN_BELT, parcelBlock, southParcels, techBlocks, urbanAt, type SprawlBlock } from "./sprawl-grid";
import { tech } from "./tech";
import { southStreets } from "./tech-streets";
import { ARENA, AUDITORIUM, PLAZAS, TECH_CELLS, blockParity, isCell, isTechCell, zoneKinds, type Kind } from "./tech-zoning";
import { zoneRng } from "./world";
import { bleedTerrainAt, terrainAt } from "./terrain";

// Acceptance criteria of #478 (the coastal neighborhood on the city-plan grid south of the Avenida del Sur).

const scene = tech(zoneRng(SEED, "cv", 2));
// #540: tech zones its four cells, by cell and with no rng (was the core of the south, with an rng draw)
const blocks = techBlocks(), kinds = zoneKinds(blocks);
const south = blocks.map((b, i) => ({ b, k: kinds[i]!, p: b.parcel })).filter((x): x is { b: SprawlBlock; k: Kind; p: Parcel } => x.p !== undefined);
const rectCorners = (r: { x: number; y: number; w: number; d: number }) => [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.d], [r.x, r.y + r.d]] as const;
const southUrban = (x: number, y: number) => urbanAt(x, Math.max(y, CITY_EDGE.south));
const within = (s: Solid, r: { x: number; y: number; w: number; d: number }, m: number) => { const q = bounds(s); return q.min.x >= r.x - m && q.max.x <= r.x + r.w + m && q.min.y >= r.y - m && q.max.y <= r.y + r.d + m; };
/** Every solid of the scene that is not street furniture (multiset subtraction of `southStreets()`). */
const furniture = southStreets();
const minus = (solids: readonly Solid[], drop: readonly Solid[]): Solid[] => {
  const left = new Map<string, number>();
  for (const s of drop) { const k = JSON.stringify(s); left.set(k, (left.get(k) ?? 0) + 1); }
  return solids.filter((s) => { const k = JSON.stringify(s), n = left.get(k) ?? 0; if (n > 0) { left.set(k, n - 1); return false; } return true; });
};
const pieces = minus([...scene.solids, ...scene.ground], [...furniture.solids, ...furniture.ground]);
const own = (p: Parcel, m = 2.5) => pieces.filter((s) => within(s, p.rect, m));
const fixedOf = (c: { col: number; row: number }) => { const xs = south.filter((x) => isCell(x.b, c)); expect(xs, JSON.stringify(c)).toHaveLength(1); return xs[0]!; };
const neighbors = (a: Parcel, b: Parcel) => (a.cell.row === b.cell.row && Math.abs(a.cell.col - b.cell.col) === 30) || (a.cell.col === b.cell.col && Math.abs(a.cell.row - b.cell.row) === 30);

describe("south parcels (#478)", () => {
  it("southParcels(): more than 40 parcels, all south of the coastal cut (y 378) on urban land inside the cover", () => {
    const ps = southParcels();
    expect(ps.length).toBeGreaterThan(40);
    for (const p of ps) {
      expect(p.c.y).toBeGreaterThan(378); // #493: the cut moved from 318 to COASTAL_CUT_Y
      expect(southUrban(p.c.x, p.c.y)).toBe(true);
      for (const [x, y] of rectCorners(p.rect)) expect(southUrban(x, y), `${p.cell.col},${p.cell.row}`).toBe(true);
      expect(isStrip(p) ? inBuildRegion(p.c.x, p.c.y) : inCoverQuad(p.c.x, p.c.y, 16 / 9, COVER_MARGIN)).toBe(true); // #496: core parcels inside the cover, strip ones in the build region
    }
  });
  it("the row right south of the Avenida del Barrio (the cut, y 378) is built", () => {
    // #493: was the row 321 south of the Avenida del Sur; that row is now city
    for (const col of [103, 133, 163]) expect(southParcels().some((p) => p.cell.col === col && p.cell.row === 381), `${col}`).toBe(true);
  });
  it("techBlocks(): one block per TECH_CELLS parcel, in southParcels() order", () => {
    // #540: was one block per south parcel
    expect(techBlocks()).toEqual(southParcels().filter(isTechCell).map(parcelBlock));
    expect(techBlocks().map((b) => `${b.parcel!.cell.col},${b.parcel!.cell.row}`).sort()).toEqual(TECH_CELLS.map((c) => `${c.col},${c.row}`).sort());
  });
});

describe("zoning of the south (#478)", () => {
  it("the fixed ones fall on their cell: arena, auditorium and the two plazas (#540: no rng, was any seed)", () => {
    const at = (c: { col: number; row: number }) => kinds[blocks.findIndex((b) => isCell(b, c))];
    expect(at(ARENA)).toBe("arena"); expect(at(AUDITORIUM)).toBe("auditorium");
    for (const p of PLAZAS) expect(at(p)).toBe("plaza");
  });
  it("blockParity uses the cell and alternates between neighboring parcels", () => {
    for (const { b, p } of south) expect(blockParity(b)).toBe((((p.cell.col - 13) / 30 + (p.cell.row - 21) / 30) & 1));
    const all = southParcels().map(parcelBlock);
    for (const a of all) for (const c of all) if (neighbors(a.parcel!, c.parcel!)) expect(blockParity(a)).not.toBe(blockParity(c));
  });
});

describe("tech on the south parcels (#478)", () => {
  it("tech builds only parcels south of the city: nothing of tech east of the city's west edge reaches north of y 318", () => {
    for (const s of scene.solids) {
      const q = bounds(s);
      if (q.min.x >= CITY_EDGE.west) expect(q.min.y, JSON.stringify(q)).toBeGreaterThanOrEqual(318); // #493: the waterfront (quay from 324, its first bollard at 323.75) is the northmost; the parcels start past the Avenida del Sur (y 348)
    }
    for (const { p } of south) expect(p.c.y).toBeGreaterThan(378); // #493: the cut moved from 318 to COASTAL_CUT_Y
  });

  it("the base of every tech parcel follows its polygon", () => {
    for (const { k, p } of south) {
      const base = pieces.find((s) => s.kind === "poly" && JSON.stringify(s.footprint) === JSON.stringify(p.poly));
      expect(base, `${k} ${p.cell.col},${p.cell.row}`).toBeDefined();
    }
  });

  it("the tech parcels are the arena, the auditorium and two plazas (#540: was also school, club, monoblocks, houses and low)", () => {
    expect(south.map((x) => x.k).sort()).toEqual(["arena", "auditorium", "plaza", "plaza"]);
    for (const c of PLAZAS) expect(fixedOf(c).k).toBe("plaza");
  });

  it("auditorium and arena sit on parcels, not on an axis", () => {
    for (const c of [ARENA, AUDITORIUM]) {
      const { p } = fixedOf(c), mine = own(p, 0.5).filter((s) => !isFlat(s));
      expect(mine.length).toBeGreaterThan(3);
      // #540: the neighbors are the city's, so tech's own pieces within 6 of the parcel stand inside it
      for (const s of pieces.filter((s) => !isFlat(s) && within(s, p.rect, 6))) expect(within(s, p.rect, 0.5), JSON.stringify(bounds(s))).toBe(true);
      expect(onAxis(p.rect.x + p.rect.w / 2, p.rect.y + p.rect.d / 2)).toBe(false);
    }
    expect(pieces.some((s) => s.kind === "cylinder" && s.mat === "curtain" && within(s, fixedOf(AUDITORIUM).p.rect, 0.5))).toBe(true);
    expect(pieces.filter((s) => s.kind === "prism" && s.mat === "steel" && s.h === 12 && within(s, fixedOf(ARENA).p.rect, 0.5))).toHaveLength(4);
  });

  it("nothing of the south rests on water", () => {
    const groundAt = (x: number, y: number) => (x >= WORLD.x0 && x < WORLD.x1 && y >= WORLD.y0 && y < WORLD.y1 ? terrainAt(x, y) : bleedTerrainAt(x, y));
    for (const s of scene.solids) { const q = bounds(s); if (s.kind !== "cone" && q.min.y > 318) expect(["water", "river", "sea", "shore", "abyss"], JSON.stringify(q)).not.toContain(groundAt(q.min.x, q.min.y)); }
  });

  it("homes: tech has none (#540: every window is the city's; was windows per kind, low ones grouped per parcel)", () => {
    expect(scene.homes).toEqual([]);
  });
});

describe("south avenues (#478)", () => {
  const all = [...scene.ground, ...scene.solids];
  const strips = (pred: (s: Solid & { kind: "strip" }) => boolean) => all.filter((s): s is Solid & { kind: "strip" } => s.kind === "strip" && pred(s));
  const onBand = (id: string, x: number, y: number) => pointInPoly(x, y, axisBand(axis(id)));
  const lamps = all.filter((s): s is Solid & { kind: "prism" } => s.kind === "prism" && s.mat === "steel" && s.w === 0.6 && s.d === 0.6 && s.h === 5);

  it("the Avenida del Barrio, the Diagonal Sur, the costanera and the bulevar continue inside the barrio", () => {
    for (const id of ["barrio", "diagonalSur"]) {
      const dashes = strips((s) => s.mat === "paving" && s.width === 0.4 && s.path.every((q) => q.y > 330 && onBand(id, q.x, q.y)));
      expect(dashes.length, `${id} lanes`).toBeGreaterThan(5);
    }
    const planter = all.filter((s) => s.kind === "prism" && s.mat === "leafDark" && s.w === 4 && s.h === 0.3 && s.at.y > 330 && onBand("bulevar", s.at.x + 2, s.at.y + 1));
    expect(planter.length, "bulevar planter").toBeGreaterThanOrEqual(2);
    expect(all.some((s) => s.kind === "cone" && s.at.y > 330 && Math.abs(s.at.x - 10) < 2), "bulevar trees").toBe(true);
    for (const id of ["barrio", "diagonalSur", "bulevar"]) expect(lamps.some((l) => l.at.y > 330 && onBand(id, l.at.x + 0.3, l.at.y + 0.3)), `${id} lamps`).toBe(true);
    // the costanera south of 324 is the waterfront: its promenade inside the band and its lamps
    expect(strips((s) => s.path.every((q) => q.x >= 184 && q.x <= 192) && Math.max(...s.path.map((q) => q.y)) > 600).length, "costanera promenade").toBeGreaterThan(0);
    expect(all.filter((s) => s.kind === "prism" && s.mat === "steel" && s.h === 6.5 && s.at.y > 330).length, "costanera lamps").toBeGreaterThan(10);
  });

  it("crossing plaza (10, 371.05) with tiles and one lamp; crosswalks and traffic lights at Avenida del Barrio", () => {
    expect(furniture.ground.concat(furniture.solids).some((s) => s.kind === "poly" && s.mat === "plaza" && pointInPoly(10, 371.05, s.footprint))).toBe(true);
    expect(lamps.some((l) => Math.hypot(l.at.x + 0.3 - 10, l.at.y + 0.3 - 371.05) < 1)).toBe(true);
    const zebra = furniture.ground.filter((s): s is Solid & { kind: "strip" } => s.kind === "strip" && s.width === 0.8 && s.path.every((q) => Math.hypot(q.x - 10, q.y - 378) < 25));
    // #493: the Barrio × Bulevar crossing (10, 378) is inside the crossing plaza (10, 371.05), which has no zebras of its own (was ≥ 6): the two within 25 u (x 21.6 and 23.2) are the Barrio × Diagonal Sur crosswalks
    expect(zebra.length).toBeGreaterThanOrEqual(2);
  });

  it("south street furniture stays off the lots and on urban ground", () => {
    const lots = southParcels().map((p) => ({ x: p.rect.x + 1.5, y: p.rect.y + 1.5, w: p.rect.w - 3, d: p.rect.d - 3 }));
    for (const s of [...furniture.solids, ...furniture.ground]) {
      const q = bounds(s), cx = (q.min.x + q.max.x) / 2, cy = (q.min.y + q.max.y) / 2;
      expect(q.min.y, JSON.stringify(q)).toBeGreaterThan(318);
      expect(southUrban(cx, cy), JSON.stringify(q)).toBe(true);
      if (s.kind !== "strip" && !(s.kind === "poly" && s.mat === "plaza")) for (const r of lots) expect(cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.d, JSON.stringify(q)).toBe(false);
    }
  });

  it("southStreets() is pure", () => expect(JSON.stringify(southStreets())).toBe(JSON.stringify(furniture)));
});

describe("pieces on any rect ≥ 20 × 20 (#478)", () => {
  const rects = [{ x: 103, y: 441, w: 24, d: 24 }, { x: 163, y: 441, w: 21, d: 24 }, { x: 103, y: 441, w: 20, d: 20 }];
  for (const r of rects) for (const seed of [1, 7, 11]) {
    it(`plaza on ${r.w} × ${r.d}, seed ${seed}: everything inside rect ± 2.5`, () => {
      const ctx = newCtx(createRng(seed));
      plaza(ctx, { ...r, dist: 200 });
      for (const s of [...ctx.solids, ...ctx.ground]) expect(within(s, r, 2.5), JSON.stringify(bounds(s))).toBe(true);
    });
  }
  it("blockAt(col, row) finds the fixed parcels", () => {
    for (const c of [ARENA, ...PLAZAS]) { const b = blockAt(c.col, c.row); expect(b.parcel?.cell).toEqual(c); expect([b.w, b.d]).toEqual([24, 24]); }
  });
});

describe("exhibits of the south (#478)", () => {
  const box = (id: string) => { const e = EXHIBITS.find((x) => x.id === id)!; return e.kind === "region" ? e.box : null; };
  it("arena, auditorio and plaza-barrio frame their parcel", () => {
    for (const [id, c] of [["arena", ARENA], ["auditorio", AUDITORIUM], ["plaza-barrio", PLAZAS[0]]] as const) {
      const r = fixedOf(c).p.rect, b = box(id)!;
      expect(b.x0, id).toBeLessThanOrEqual(r.x); expect(b.y0, id).toBeLessThanOrEqual(r.y); expect(b.x1, id).toBeGreaterThanOrEqual(r.x + r.w); expect(b.y1, id).toBeGreaterThanOrEqual(r.y + r.d);
      expect(b.x1 - b.x0, id).toBeLessThan(r.w + 12); expect(b.y1 - b.y0, id).toBeLessThan(r.d + 12);
    }
  });
});

describe("tech keeps the geometry of its cells, the jungle and the waterfront (#540)", () => {
  // #540: the snapshots were regenerated (was "the strip does not move the core", #496): the 68 core blocks went to the city, the jungle and the waterfront draw from other rng positions
  it("the four blocks keep their cell, rect and kind", () => {
    expect(blocks).toHaveLength(4);
    expect(blocks.map((b, i) => `${b.parcel!.cell.col},${b.parcel!.cell.row} ${b.x},${b.y},${b.w},${b.d} ${kinds[i]}`)).toMatchSnapshot();
  });
  // one fingerprint per tech block (solids + ground inside its rect), the green-belt cones and the waterfront
  it("tech() keeps the geometry of each block, the green-belt jungle and the waterfront", () => {
    const all = [...scene.solids, ...scene.ground], inside = (r: Box) => all.filter((x) => insideInflated(x, r));
    const perBlock = Object.fromEntries(blocks.map((b) => [`${b.parcel!.cell.col},${b.parcel!.cell.row}`, fingerprint(inside(blockRect(b)))]));
    const belt = scene.solids.filter((x) => x.kind === "cone" && x.at.x < WORLD.x0 && x.at.y >= GREEN_BELT.y0 && x.at.y < GREEN_BELT.y1);
    expect({ perBlock, belt: [belt.length, fingerprint(belt)], waterfront: fingerprint(inside(WATERFRONT_RECT)) }).toMatchSnapshot();
  });
});
