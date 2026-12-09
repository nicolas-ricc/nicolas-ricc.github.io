import { Z_SCALE } from "../iso/project";
import { isBehind, overlaps, screenBounds } from "../iso/depth";
import { v3, type Vec2 } from "../iso/geometry";
import { bounds, type Bounds } from "../iso/solids";
import { RECIPES } from "../kit/index";
import { LANDMARK_MAX_H } from "../kit/piece";
import { chamferPoly, insetPoly } from "../kit/polygon";
import type { Lot, Side, StyleId } from "../kit/types";
import { inCore } from "../map/geo";
import { RING_KINDS, RING_SALT, plazaDistance, ringKind, type RingKind } from "./rings";
import { createRng, type Rng } from "../map/seed";
import { avenueCap } from "./avenue-cap";
import { PLINTH_H } from "../scenes/city-pieces";
import { AVENUE, BLOCK_W, EAST_COLS, FREIGHT_ROW, ROWS, SIDEWALK, STREET, WEST_QUAY, blocks, estuaryEast, type Block, type Rect } from "../scenes/city-grid";
import { isSouthCore, southParcels } from "../scenes/sprawl-grid";
import { isTechCell } from "../scenes/tech-zoning";
import { SIGN_BACKING } from "../scenes/hotel-plan";
import { TRAIN_CLEAR } from "../scenes/station";
import { COASTAL_CUT_Y, HOTEL_LOT, PLAN_BOUNDS, inCrossingPlaza, inPlazaMayor, onAxis, parcels, polyBox, type Parcel } from "../scenes/city-plan";

/**
 * Resume zoning: which neighborhood each block belongs to, which recipes
 * and lights it carries, which buildings are fixed and how its lot is built. Pure module
 * (no scene): city.ts assigns with `assign` and pours; fixed.ts draws the fixed pieces.
 * It does not import city.ts (avoids the cycle).
 */
export type Neighborhood = StyleId;

export const MAX_BUILDING_H = 18;

/** Neighborhood of a block: freight lots, row 92 warehouses, harbor (the two east blocks beside the dock inlet), east bank (collapse included: fixed.ts draws it) and the rest residential. The west bank is zoned by parcel (`neighborhoodOfParcel`). */
export function neighborhoodOf(b: Block): Neighborhood {
  if (b.kind === "freight") return "freight";
  if (b.y === ROWS[0]) return "warehouses";
  if (b.bank === "east" && b.row === -1) return "harbor";
  if (b.bank === "east") return "riverside";
  return "residential";
}

interface Catalogue { recipes: readonly { name: string; weight: number }[]; style: StyleId; lights: { on: number; warm: number } }

/** Recipes with weight, style and lights policy (lit fraction and warm fraction) per neighborhood. Civic does not draw: it only carries fixed pieces. */
export const CATALOGUE = {
  downtown: { recipes: [{ name: "podiumTower", weight: 30 }, { name: "decoStepped", weight: 20 }, { name: "chamfer", weight: 20 }, { name: "classic", weight: 15 }, { name: "cylinderTower", weight: 15 }], style: "downtown", lights: { on: 0.45, warm: 0.3 } },
  bars: { recipes: [{ name: "shopRow", weight: 50 }, { name: "gallery", weight: 20 }, { name: "patioResidential", weight: 20 }, { name: "courtyardO", weight: 10 }, { name: "portalBase", weight: 30 }], style: "bars", lights: { on: 0.7, warm: 0.9 } },
  residential: { recipes: [{ name: "patioResidential", weight: 40 }, { name: "courtyardO", weight: 20 }, { name: "courtyardU", weight: 15 }, { name: "rowHouses", weight: 15 }, { name: "eatenRuin", weight: 10 }], style: "residential", lights: { on: 0.55, warm: 0.95 } },
  civic: { recipes: [], style: "civic", lights: { on: 0.6, warm: 0.7 } },
  riverside: { recipes: [{ name: "classic", weight: 30 }, { name: "lTower", weight: 30 }, { name: "eatenRuin", weight: 40 }], style: "riverside", lights: { on: 0.25, warm: 0.5 } },
  district: { recipes: [{ name: "glassTower", weight: 30 }, { name: "twinTowers", weight: 20 }, { name: "classic", weight: 20 }, { name: "campus", weight: 20 }, { name: "cylinderTower", weight: 10 }], style: "district", lights: { on: 0.4, warm: 0.15 } },
  industrial: { recipes: [], style: "industrial", lights: { on: 0.3, warm: 0 } },
  warehouses: { recipes: [{ name: "loftHall", weight: 30 }, { name: "vaultLoft", weight: 20 }, { name: "brewery", weight: 25 }, { name: "sheetLoft", weight: 15 }, { name: "derelictHall", weight: 10 }], style: "warehouses", lights: { on: 0.6, warm: 0.8 } },
  freight: { recipes: [{ name: "freightShed", weight: 60 }, { name: "openDock", weight: 40 }], style: "freight", lights: { on: 0.3, warm: 0.2 } },
  harbor: { recipes: [], style: "harbor", lights: { on: 0.6, warm: 0.85 } },
  clasico: { recipes: [{ name: "cornerCupola", weight: 30 }, { name: "mansard", weight: 25 }, { name: "classic", weight: 20 }, { name: "portalBase", weight: 15 }, { name: "chamfer", weight: 10 }], style: "clasico", lights: { on: 0.5, warm: 0.95 } },
  transicion: { recipes: [{ name: "balconyBlock", weight: 35 }, { name: "decoStepped", weight: 25 }, { name: "chamfer", weight: 20 }, { name: "courtyardO", weight: 20 }], style: "transicion", lights: { on: 0.5, warm: 0.6 } },
  moderno: { recipes: [{ name: "podiumTower", weight: 45 }, { name: "glassTower", weight: 30 }, { name: "twinTowers", weight: 25 }], style: "moderno", lights: { on: 0.4, warm: 0.15 } },
  bajo: { recipes: [{ name: "scatterHouses", weight: 100 }], style: "bajo", lights: { on: 0.55, warm: 0.95 } },
} as const satisfies Record<Neighborhood, Catalogue>;

/** Covered market block: fixed, its front toward the station street (east). */
export const COVERED_MARKET_BLOCK = { x: 72, y: ROWS[0] } as const;
/** Blocks with a fixed recipe: the east bank markets, the fish market, the food hall and the covered market. */
export const FIXED: readonly { x: number; y: number; recipe: string }[] = [
  { x: 280, y: 188, recipe: "market" }, { x: 280, y: 116, recipe: "fishMarket" }, { x: 280, y: 140, recipe: "foodHall" }, { ...COVERED_MARKET_BLOCK, recipe: "coveredMarket" },
];

/** Harbor block with no fixed recipe: it gets only the plinth (city.ts), no building. */
export const isBare = (b: Block): boolean => neighborhoodOf(b) === "harbor" && !FIXED.some((f) => f.x === b.x && f.y === b.y);

/** Cap of a parcel in front of the roof sign: a rect whose box `r × [0, top + PLINTH_H]` overlaps the plate's screen bounds while standing in front of it is cut so its screen top stays at the plate's bottom (floored at 0); anywhere else `top`. */
export function maxHeightFor(r: Rect, top = MAX_BUILDING_H): number {
  const box: Bounds = { min: v3(r.x, r.y, 0), max: v3(r.x + r.w, r.y + r.d, top + PLINTH_H) }, plate = bounds(SIGN_BACKING), plateScreen = screenBounds(plate);
  if (!overlaps(screenBounds(box), plateScreen) || !isBehind(plate, box)) return top;
  return Math.min(top, Math.max(0, ((r.x + r.y) / 2 - plateScreen.maxY) / Z_SCALE - PLINTH_H));
}

/** Sides of the block that face an open space (avenue, dock or east bank): there the recipe may open courtyards and shop windows. */
export function openSides(b: Block): Side[] {
  const out: Side[] = [];
  if (b.y + b.d === AVENUE.y0) out.push("s");
  if (b.y === AVENUE.y1) out.push("n");
  if (b.x === COVERED_MARKET_BLOCK.x && b.y === COVERED_MARKET_BLOCK.y) out.push("e"); // covered market: front toward the station street
  if (b.y === ROWS[0] && !out.includes("s")) out.push("s");                                  // row 92 faces the freight lots and the main line
  if (b.x === EAST_COLS[0] && b.y === FREIGHT_ROW.y && !out.includes("n")) out.push("n");   // east block at the north end of the strip
  if (b.kind === "freight" && !out.includes("s")) out.push("s");                             // freight lots face the main line
  if (b.x + b.w + STREET === WEST_QUAY.x0) out.push("e");
  if (b.bank === "east" && b.x === EAST_COLS[0]) out.push("w");
  return out;
}

/** Weighted recipe with a single draw from `rng`. */
export function pick(rng: Rng, recipes: readonly { name: string; weight: number }[]): string {
  if (recipes.length === 0) throw new Error("empty catalogue");
  const total = recipes.reduce((s, r) => s + r.weight, 0);
  let t = rng.next() * total;
  for (const r of recipes) { t -= r.weight; if (t < 0) return r.name; }
  return recipes[recipes.length - 1]!.name;
}
const BLOCK_D = 18; // depth of the strip and east blocks (city-grid keeps it private)
const adjacent = (a: Block, b: Block): boolean => Math.abs(a.x - b.x) <= BLOCK_W + STREET && Math.abs(a.y - b.y) <= BLOCK_D + STREET;
/** Two rects are adjacent when the gap between them is at most one street on both axes. */
export const rectsAdjacent = (a: Rect, b: Rect): boolean => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), 0) <= STREET && Math.max(a.y - (b.y + b.d), b.y - (a.y + a.d), 0) <= STREET;

/** The four ring kinds of the west bank (`rings.ts`). */
export type CityBarrio = RingKind;
const isCityBarrio = (n: Neighborhood): n is CityBarrio => (RING_KINDS as readonly string[]).includes(n);
/** Height range per barrio, the issue's table: totals above the lot (plinth excluded); the top is the cap (#495). */
export const BARRIO_HEIGHTS: Record<CityBarrio, { lo: number; hi: number }> = { bajo: { lo: 6, hi: 8 }, clasico: { lo: 14, hi: 22 }, transicion: { lo: 24, hi: 34 }, moderno: { lo: 40, hi: 50 } };
/** The cell of the water tower host (`patioResidential`, the tower on its courtyard) and of the library (#556: the 18 u bands leave the (73, 201) wedge too small, so the library moves to (43, 201), the nearest parcel that fronts the plaza avenue from the north; lot 20 x 12). */
export const WATER_TOWER_CELL = { col: 13, row: 291 } as const;
export const LIBRARY_CELL = { col: 43, row: 201 } as const;
/** The cell of the telecommunications tower: a parcel of the west (its neighborhood is its ring draw, #539); `city()` builds it (`fixed.ts`, `telecom`), it is no kit recipe. */
export const TELECOM_CELL = { col: -107, row: 231 } as const;
/** Parcels with `c.x` below this are "the west" (#479): they come after the east in `builtParcels`. */
export const WEST_DISTRICT_X = -54;
/** Singular pieces by grid cell; `civic` ones take the `civic` neighborhood. */
export const FIXED_PARCELS: readonly { cell: { col: number; row: number }; recipe: string; civic?: true }[] = [
  { cell: { col: 163, row: 321 }, recipe: "civicPalace", civic: true },
  { cell: { col: 133, row: 321 }, recipe: "theatre", civic: true },
  { cell: LIBRARY_CELL, recipe: "library", civic: true },
  { cell: { col: 43, row: 261 }, recipe: "constructionSite" },
  { cell: WATER_TOWER_CELL, recipe: "patioResidential" },
  { cell: TELECOM_CELL, recipe: "telecom" },
];
/** Plaza fronts: the cells whose recipe and neighborhood the world seed gave them before the rings, pinned (#539). Ordinary parcels otherwise.
 * #556: with the 18 u trio (103, 201) has no parcel at all (the Diagonal Norte band eats it) and (103, 321) is left as a small non-front wedge (rect 12 x 6). The mansard moves to (73, 171), which fronts the Diagonal Norte from the north (lot 21 x 7); the balconyBlock to (103, 351), the same column as the old cell (lot 21 x 17; the only other parcel on the Diagonal Sur there, (43, 321), has an 8 x 8 lot). */
export const PLAZA_FRONTS: readonly { cell: { col: number; row: number }; recipe: string; neighborhood: Neighborhood }[] = [
  { cell: { col: 103, row: 171 }, recipe: "chamfer", neighborhood: "transicion" },
  { cell: { col: 73, row: 171 }, recipe: "mansard", neighborhood: "clasico" },
  { cell: { col: 103, row: 351 }, recipe: "balconyBlock", neighborhood: "transicion" },
];
const cellKey = (c: { col: number; row: number }): string => `${c.col},${c.row}`;
let largestArea: Map<string, number> | undefined; // area of the largest built parcel per cell, computed once (`builtParcels()` never changes)
/** The table entry of a parcel's cell; of two parcels in one cell the largest by area gets it. */
function largestInCell<T extends { cell: { col: number; row: number } }>(table: readonly T[], p: Parcel): T | undefined {
  const f = table.find((e) => e.cell.col === p.cell.col && e.cell.row === p.cell.row);
  if (!f) return undefined;
  if (!largestArea) { largestArea = new Map(); for (const q of builtParcels()) largestArea.set(cellKey(q.cell), Math.max(largestArea.get(cellKey(q.cell)) ?? 0, q.area)); }
  return p.area >= (largestArea.get(cellKey(p.cell)) ?? 0) ? f : undefined;
}
/** The `FIXED_PARCELS` entry of a parcel (its cell). */
export const fixedParcel = (p: Parcel): (typeof FIXED_PARCELS)[number] | undefined => largestInCell(FIXED_PARCELS, p);
/** The `PLAZA_FRONTS` entry of a parcel (its cell). */
export const plazaFront = (p: Parcel): (typeof PLAZA_FRONTS)[number] | undefined => largestInCell(PLAZA_FRONTS, p);
/** The two parcels north of the plaza are bars. */
export const isBarsParcel = (p: Parcel): boolean => p.c.y < 206 && p.rect.x + p.rect.w >= 157;

/** Cap of a neighborhood's buildings on a parcel (the sign rule `maxHeightFor` still applies on top). Fixed pieces: `LANDMARK_MAX_H`. Third minimum: the camera-plane avenue cap (`avenue-cap.ts`, spec 2026-12-08-resume-avenidas-visibles-design.md §2); fixed parcels are exempt (spec §4), `PLAZA_FRONTS` take it (#557). */
export function maxHFor(n: Neighborhood, p: Parcel): number {
  return Math.min(neighborhoodCap(n, p), trainCap(p), fixedParcel(p) ? Infinity : avenueCap(p));
}
/** Train rule (station.ts): south of the track a solid needs `y_min - 1.4 z_max >= 134.5`, so a parcel there is capped at `(y - 134.5) / 1.4` minus the plinth and 1 u for the roof props that rise above the lot cap. */
const trainCap = (p: Parcel): number => p.rect.y > TRAIN_CLEAR.y1 ? (p.rect.y - 134.5) / 1.4 - PLINTH_H - 1 : Infinity;
function neighborhoodCap(n: Neighborhood, p: Parcel): number {
  if (fixedParcel(p)) return LANDMARK_MAX_H;
  return isCityBarrio(n) ? BARRIO_HEIGHTS[n].hi : MAX_BUILDING_H;
}

/** Neighborhood of a parcel: bars, civic (`FIXED_PARCELS`), a plaza front's, else the ring kind drawn from the parcel's own stream (`RING_SALT`) at its distance to the plaza. */
export function neighborhoodOfParcel(p: Parcel): Neighborhood {
  if (isBarsParcel(p)) return "bars";
  if (fixedParcel(p)?.civic) return "civic";
  return plazaFront(p)?.neighborhood ?? ringKind(plazaDistance(p.c), parcelRng(p, RING_SALT).next());
}

/** Smallest lot side the kit recipes are safe on (below it courtyards and chamfers spill past the lot or give NaN); on a smaller lot city.ts keeps the plinth and builds nothing. */
export const MIN_LOT_SIDE = 7;
export const tooSmall = (lot: Lot): boolean => Math.min(lot.w, lot.d) < MIN_LOT_SIDE;

/** The strip (#496): a parcel outside the core (the cover plus `COVER_MARGIN`), built because a pan shows it. It comes after the core parcels in `builtParcels`. */
export const isStrip = (p: Parcel): boolean => p.c.y > COASTAL_CUT_Y ? !isSouthCore(p) : !inCore(p.c.x, p.c.y);
/** Rng of one parcel: a 32-bit mix of its cell, its rect origin and `salt` (0 recipe and tone, 1 seat, 2 tech strip, `RING_SALT` kind). City and south parcels come from one grid, so cell + rect identify a parcel. */
export function parcelRng(p: Parcel, salt: number): Rng {
  let h = 2654435769 ^ salt;
  for (const v of [p.cell.col, p.cell.row, Math.round(8 * p.rect.x), Math.round(8 * p.rect.y), salt]) h = Math.imul(h ^ v, 2246822507) ^ (h >>> 15);
  return createRng(h >>> 0);
}

/** The parcels of the city north of `COASTAL_CUT_Y` (378) that get a building: those of `PLAN_BOUNDS` with `c.x > west` (default: all), the hotel lot excluded (plinth only). The core east (`c.x >= WEST_DISTRICT_X`) comes first in `parcels()` order, then the core west, then the strip (#496) in the same order. Memoized per `west`. #540: it is what `builtParcels` was before the south went to the city. */
const northCache = new Map<number, Parcel[]>();
export function northParcels(west = -Infinity): Parcel[] {
  let out = northCache.get(west);
  if (!out) {
    const ps = parcels(PLAN_BOUNDS).filter((p) => p.c.x > west && p.c.y < COASTAL_CUT_Y && !isHotelLot(p)), core = ps.filter((p) => !isStrip(p));
    out = [...core.filter((p) => p.c.x >= WEST_DISTRICT_X), ...core.filter((p) => p.c.x < WEST_DISTRICT_X), ...ps.filter(isStrip)];
    northCache.set(west, out);
  }
  return out;
}

/** The parcels that get a building: `northParcels(west)` followed by the south of the cut (#540: `southParcels()` with `c.x > west`) except the tech cells (`TECH_CELLS`: arena, auditorium and two plazas, which `tech()` builds). Memoized per `west`. */
const builtCache = new Map<number, Parcel[]>();
export function builtParcels(west = -Infinity): Parcel[] {
  let out = builtCache.get(west);
  if (!out) {
    out = [...northParcels(west), ...southParcels().filter((p) => p.c.x > west && !isTechCell(p))];
    builtCache.set(west, out);
  }
  return out;
}
/** The parcel that holds the hotel (plinth only, no building). */
export const isHotelLot = (p: Parcel): boolean => p.rect.x === HOTEL_LOT.x && p.rect.y === HOTEL_LOT.y && p.rect.w === HOTEL_LOT.w && p.rect.d === HOTEL_LOT.d;

/** How far outside a parcel's edge `parcelOpenSides` looks: 0.5 for an axis band or a crossing plaza; 1.1 for the Plaza Mayor (#493: it ends at y 320 and the grid row of the palace and the theatre starts at 321, a 1 u gap). */
const OPEN_PROBE = 0.5, PLAZA_PROBE = 1.1;
/** Sides of a parcel's bounding box that face an open space (axis band, Plaza Mayor or crossing plaza): a point `OPEN_PROBE` (`PLAZA_PROBE` for the Plaza Mayor) outside the edge, at 1/4, 1/2 or 3/4, is in one. */
export function parcelOpenSides(p: Parcel): Side[] {
  const b = polyBox(p.poly), out: Side[] = [];
  // the edge point and its outward direction: open if the near probe meets a band or a crossing plaza, or the far one meets the Plaza Mayor
  const open = (x: number, y: number, dx: number, dy: number): boolean => {
    const nx = x + dx * OPEN_PROBE, ny = y + dy * OPEN_PROBE;
    return onAxis(nx, ny) || inCrossingPlaza(nx, ny) || inPlazaMayor(x + dx * PLAZA_PROBE, y + dy * PLAZA_PROBE);
  };
  for (const t of [0.25, 0.5, 0.75]) {
    const x = b.x + b.w * t, y = b.y + b.d * t;
    if (open(x, b.y, 0, -1) && !out.includes("n")) out.push("n");
    if (open(x, b.y + b.d, 0, 1) && !out.includes("s")) out.push("s");
    if (open(b.x, y, -1, 0) && !out.includes("w")) out.push("w");
    if (open(b.x + b.w, y, 1, 0) && !out.includes("e")) out.push("e");
  }
  return out;
}

/** Ochava of the casco (clasico) and the transition (transicion): the cut `k` of their corners, and a second pass at 2 for the corners whose edges are too short for `k`. */
export const OCHAVA: Partial<Record<Neighborhood, number>> = { clasico: 2.4, transicion: 2 };
export const ochava = (poly: Vec2[], k: number): Vec2[] => chamferPoly(chamferPoly(poly, k), 2);

/** A parcel with a side that is neither horizontal nor vertical (a wedge cut by a diagonal). */
export const isOblique = (p: Parcel): boolean => p.poly.some((a, i) => { const b = p.poly[(i + 1) % p.poly.length]!; return Math.abs(a.x - b.x) > 1e-6 && Math.abs(a.y - b.y) > 1e-6; });

/** Lot of a parcel (z 0): a poly-aware recipe on an oblique parcel takes the inset polygon (lot = its bounding box; if the inset degenerates, `rect` minus `SIDEWALK`); other recipes `rect` minus `SIDEWALK`. Non-fixed clasico and transicion lots with a poly-aware recipe then get the ochava. */
export function parcelLot(p: Parcel, n: Neighborhood, recipe: string, fixed: boolean, open: Side[], maxH: number): Lot {
  const aware = RECIPES.find((r) => r.name === recipe)?.poly === true;
  const inset = aware && isOblique(p) ? insetPoly(p.poly, SIDEWALK) : null;
  const box = inset ? polyBox(inset) : { x: p.rect.x + SIDEWALK, y: p.rect.y + SIDEWALK, w: p.rect.w - 2 * SIDEWALK, d: p.rect.d - 2 * SIDEWALK };
  const k = OCHAVA[n];
  const poly = aware && !fixed && k !== undefined ? ochava(inset ?? [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }, { x: box.x + box.w, y: box.y + box.d }, { x: box.x, y: box.y + box.d }], k) : inset ?? undefined;
  return { x: box.x, y: box.y, w: box.w, d: box.d, z: 0, open, maxH, ...(poly ? { poly } : {}) };
}

/** Recipe of a ring-kind wedge whose rect lot is too small for the drawn recipe (#539: a `moderno` draw has no poly-aware tower): `chamfer` builds on the inset polygon. */
export const WEDGE_RECIPE = "chamfer";

/** A block (or parcel: `parcel` set, `block` is its rect) with its neighborhood, recipe, assembled lot and tone. */
export interface Placed { parcel?: Parcel; block: Block; neighborhood: Neighborhood; recipe: string; lot: Lot; tone: number }

/**
 * Assigns a recipe to each block in the order of `blocks()`. Skips the
 * collapse (fixed.ts draws it) and the bare blocks (`isBare`: city.ts gives them only a plinth). Fixed ones take their recipe without drawing; the
 * district draws with `districtRng` (its sequence doesn't change if another neighborhood's does) and the
 * rest with `rng`. Residential retries up to 5 times if it repeats the recipe
 * of an already assigned adjacent block. Then every parcel of the uncut `builtParcels()` in its order (#539): neighborhood by `neighborhoodOfParcel`,
 * a `FIXED_PARCELS` or `PLAZA_FRONTS` recipe or one drawn from the catalogue, all from the parcel's own `parcelRng(p, 0)` (`rng` and `districtRng` are not consumed);
 * clasico and transicion retry up to 5 times while an already placed adjacent block or parcel has the same recipe; cap `maxHFor`, lot `parcelLot`, tone last.
 * A parcel that is not fixed and is clasico, transicion or moderno gets `lot.band` (#495): `{ lo * maxH / hi, maxH }` when the avenue cap is below the kind's `hi` (bands scaled, #557), else `{ min(lo, maxH), maxH }`; the kind's recipes build within it; `band.hi` is the final cap.
 * `west` cuts after zoning (the lab's): only the parcels with `c.x > west` are returned, and the cut-off ones still count for retries.
 * The lot is at street level (`z: 0`):
 * `city()` seats it (`seat`), lifting it onto the plinth unless the piece brings `ground`.
 */
export function assign(rng: Rng, districtRng: Rng, west = -Infinity): Placed[] {
  const out: Placed[] = [];
  for (const b of blocks()) {
    if (b.kind === "collapsed" || isBare(b)) continue;
    const neighborhood = neighborhoodOf(b), fixed = FIXED.find((f) => f.x === b.x && f.y === b.y);
    const r = neighborhood === "district" ? districtRng : rng;
    let recipe = fixed?.recipe ?? pick(r, CATALOGUE[neighborhood].recipes);
    if (!fixed && neighborhood === "residential") {
      for (let i = 0; i < 5 && out.some((p) => adjacent(p.block, b) && p.recipe === recipe); i++) recipe = pick(r, CATALOGUE[neighborhood].recipes);
    }
    const top = fixed || neighborhood === "district" ? LANDMARK_MAX_H : MAX_BUILDING_H;
    const lot: Lot = {
      x: b.x + SIDEWALK, y: b.y + SIDEWALK, w: b.w - 2 * SIDEWALK, d: b.d - 2 * SIDEWALK,
      z: 0, open: openSides(b),
      maxH: top,
    };
    out.push({ block: b, neighborhood, recipe, lot, tone: rng.int(-1, 1) });
  }
  const all = builtParcels();
  for (const f of FIXED_PARCELS) if (!all.some((p) => fixedParcel(p) === f)) throw new Error(`missing fixed parcel ${f.cell.col},${f.cell.row}`);
  for (const f of PLAZA_FRONTS) if (!all.some((p) => plazaFront(p) === f)) throw new Error(`missing plaza front ${f.cell.col},${f.cell.row}`);
  for (const p of all) {
    const neighborhood = neighborhoodOfParcel(p), own = parcelRng(p, 0), fixed = fixedParcel(p), front = plazaFront(p), cat = CATALOGUE[neighborhood].recipes;
    let recipe = fixed?.recipe ?? front?.recipe ?? pick(own, cat);
    if (!fixed && !front && (neighborhood === "clasico" || neighborhood === "transicion")) {
      for (let k = 0; k < 5 && out.some((q) => rectsAdjacent(q.block, p.rect) && q.recipe === recipe); k++) recipe = pick(own, cat);
    }
    const top = maxHFor(neighborhood, p), maxH = Math.min(top, maxHeightFor(p.rect, top));
    let lot = parcelLot(p, neighborhood, recipe, fixed !== undefined, parcelOpenSides(p), maxH);
    if (!fixed && !front && tooSmall(lot) && isOblique(p) && neighborhood !== "bajo" && isCityBarrio(neighborhood)) {
      recipe = WEDGE_RECIPE; // a wedge too thin for the drawn recipe's rect lot: the poly-aware recipe fits its polygon (no draw, so the tone stays)
      lot = parcelLot(p, neighborhood, recipe, false, parcelOpenSides(p), maxH);
    }
    if (!fixed && neighborhood !== "bajo" && isCityBarrio(neighborhood)) {
      const { lo, hi } = BARRIO_HEIGHTS[neighborhood];
      lot.band = avenueCap(p) < hi ? { lo: lo * maxH / hi, hi: maxH } : { lo: Math.min(lo, maxH), hi: maxH };
    }
    out.push({ parcel: p, block: { ...p.rect, bank: "west", row: -2, kind: "parcel" }, neighborhood, recipe, lot, tone: own.int(-1, 1) });
  }
  return out.filter((q) => !q.parcel || q.parcel.c.x > west);
}

/** Square lot (minimum 5) centered in the courtyard; with a courtyard smaller than 5 the tower grazes the walls. */
export function waterTowerLot(court: Rect, z: number): Lot {
  const s = Math.max(5, Math.min(court.w, court.d));
  return { x: court.x + (court.w - s) / 2, y: court.y + (court.d - s) / 2, w: s, d: s, z, open: [], maxH: LANDMARK_MAX_H };
}
/** Footbridge: from the west bank to a step past the east bank, so it rests on land. */
export const FOOTBRIDGE_LOT: Lot = { x: WEST_QUAY.x1, y: 174, w: Math.ceil(estuaryEast(176)) + 1 - WEST_QUAY.x1, d: 4, z: -1, open: [], maxH: LANDMARK_MAX_H };
