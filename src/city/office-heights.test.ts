import { beforeAll, describe, expect, it } from "vitest";
import { bounds } from "../iso/solids";
import { SEED } from "../map/seed";
import type { Parcel } from "../scenes/city-plan";
import { PLINTH_H } from "../scenes/city-pieces";
import { city, type CityScene } from "../scenes/city";
import { TRAIN_CLEAR } from "../scenes/station";
import { zoneRng } from "../scenes/world";
import { avenueCap } from "./avenue-cap";
import { BARRIO_HEIGHTS, MAX_BUILDING_H, maxHFor } from "./zoning";

// #495, spec 2026-11-26 §7: office city. Ranges are totals above the lot; the top is the cap.
const parcel = (c: { x: number; y: number }, rectY = 230): Parcel => {
  const poly = [{ x: c.x - 12, y: rectY }, { x: c.x + 12, y: rectY }, { x: c.x + 12, y: rectY + 24 }, { x: c.x - 12, y: rectY + 24 }];
  return { poly, c, area: 576, cell: { col: 9999, row: 9999 }, rect: { x: c.x - 12, y: rectY, w: 24, d: 24 } };
};

describe("caps", () => {
  it("BARRIO_HEIGHTS is the issue's table", () => {
    expect(BARRIO_HEIGHTS).toEqual({ bajo: { lo: 6, hi: 8 }, clasico: { lo: 14, hi: 22 }, transicion: { lo: 24, hi: 34 }, moderno: { lo: 40, hi: 50 } });
  });

  it("maxHFor caps each ring kind at the top of its range, wherever the parcel stands", () => {
    // #557: off the trio's reach (was y 250 / 230 and y 330 / 320, inside the plaza avenue's camera plane): here the plaza avenue's D is 56 (cap 50.3 > 50) and the Diagonal Sur is on the far side
    for (const p of [parcel({ x: -100, y: 302 }, 290), parcel({ x: -100, y: 332 }, 320)]) {
      expect(maxHFor("clasico", p)).toBe(22);
      expect(maxHFor("transicion", p)).toBe(34);
      expect(maxHFor("moderno", p)).toBe(50);
      expect(maxHFor("bajo", p)).toBe(8);
      expect(maxHFor("bars", p)).toBe(MAX_BUILDING_H);
    }
  });
});

describe("built city", () => {
  let s: CityScene;
  beforeAll(() => { s = city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3)); }, 60000);
  const onParcels = () => s.placed.filter((q) => q.placed.parcel);
  const pieceTop = (q: CityScene["placed"][number]) => Math.max(...q.piece.solids.map((x) => bounds(x).max.z)) - q.placed.lot.z;
  const BARRIOS = ["clasico", "transicion", "moderno", "bajo"] as const;
  const isBarrio = (n: string): n is (typeof BARRIOS)[number] => (BARRIOS as readonly string[]).includes(n);

  it("every non-fixed clasico, transicion and moderno parcel carries a band: scaled { lo·maxH/hi, maxH } where the avenue cap bites (#557), else { min(lo, maxH), maxH }; bajo and the rest carry none", () => {
    let banded = 0, scaled = 0, lowered = 0;
    for (const q of onParcels()) {
      const n = q.placed.neighborhood, lot = q.placed.lot, p = q.placed.parcel!;
      const fixed = ["civicPalace", "theatre", "library", "constructionSite", "telecom"].includes(q.placed.recipe) || (p.cell.col === 13 && p.cell.row === 291);
      if (n !== "bajo" && isBarrio(n) && !fixed) {
        const { lo, hi } = BARRIO_HEIGHTS[n];
        if (avenueCap(p) < hi) {
          expect(lot.band, `${p.cell.col},${p.cell.row} scaled`).toEqual({ lo: (lo * lot.maxH) / hi, hi: lot.maxH });
          scaled++;
        } else {
          expect(lot.band, `${p.cell.col},${p.cell.row}`).toEqual({ lo: Math.min(lo, lot.maxH), hi: lot.maxH });
          if (lot.maxH < hi) lowered++; // train- or sign-capped away from the trio: the band keeps its lo
        }
        banded++;
      } else expect(lot.band, `${p.cell.col},${p.cell.row} ${n}`).toBeUndefined();
    }
    expect(banded).toBeGreaterThan(50);
    expect(scaled).toBeGreaterThan(20); // measured 46 at #557
    expect(lowered).toBeGreaterThan(0); // measured 8 at #557, all train-capped
  }, 60000);

  it("built heights land in the band: every piece under band.hi, and 90 % of the non-empty ones at band.lo or above", () => {
    const withBand = onParcels().filter((q) => q.placed.lot.band && q.piece.solids.length > 0);
    for (const q of withBand) expect(pieceTop(q), `${q.placed.parcel!.cell.col},${q.placed.parcel!.cell.row} ${q.placed.recipe}`).toBeLessThanOrEqual(q.placed.lot.band!.hi + 1e-6);
    const low = withBand.filter((q) => pieceTop(q) < q.placed.lot.band!.lo - 0.5);
    expect(low.length, low.map((q) => `${q.placed.parcel!.cell.col},${q.placed.parcel!.cell.row} ${q.placed.recipe} ${pieceTop(q).toFixed(1)}`).join("; ")).toBeLessThanOrEqual(Math.floor(withBand.length * 0.1));
  }, 60000);

  it("each barrio reaches its range: moderno to 40 or more, transicion to 24, clasico to 14", () => {
    for (const [n, lo] of [["moderno", 40], ["transicion", 24], ["clasico", 14]] as const) {
      const tops = onParcels().filter((q) => q.placed.neighborhood === n && q.placed.lot.band && q.piece.solids.length).map(pieceTop);
      expect(Math.max(...tops), n).toBeGreaterThanOrEqual(lo);
    }
  }, 60000);

  it("no west-bank parcel solid rises above 50 + PLINTH_H", () => {
    for (const q of onParcels()) for (const x of q.piece.solids) expect(bounds(x).max.z, `${q.placed.parcel!.cell.col},${q.placed.parcel!.cell.row} ${q.placed.recipe}`).toBeLessThanOrEqual(50 + PLINTH_H + 1e-6);
  }, 60000);

  it("train rule over every parcel solid south of the track: y_min − 1.4·z_max ≥ 134.5", () => {
    for (const q of onParcels()) for (const x of q.piece.solids) {
      const b = bounds(x);
      if (b.min.y > TRAIN_CLEAR.y1) expect(b.min.y - 1.4 * b.max.z, `${q.placed.parcel!.cell.col},${q.placed.parcel!.cell.row} ${q.placed.recipe}`).toBeGreaterThanOrEqual(134.5 - 1e-9);
    }
  }, 60000);
});
