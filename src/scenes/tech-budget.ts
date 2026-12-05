import { bounds, tessellate, type Solid } from "../iso/solids";
import type { Box } from "../world/frame";
import type { Rect } from "./city-grid";

/** The solid falls entirely (its `bounds` in plan) inside `r` inflated 0.5 per side. */
export function insideInflated(s: Solid, r: Box): boolean {
  const { min, max } = bounds(s);
  return min.x >= r.x0 - 0.5 && min.y >= r.y0 - 0.5 && max.x <= r.x1 + 0.5 && max.y <= r.y1 + 0.5;
}

/** Visible faces of the solids that fall entirely inside `r` inflated 0.5 per side. */
export function facesIn(solids: readonly Solid[], r: Box): number {
  return solids.reduce((n, s) => n + (insideInflated(s, r) ? tessellate(s).length : 0), 0);
}

/** The block plus 2 of sidewalk per side. */
export const blockRect = (b: Rect): Box => ({ x0: b.x - 2, y0: b.y - 2, x1: b.x + b.w + 2, y1: b.y + b.d + 2 });

export const NEIGHBORHOOD_REGION: Box = { x0: 43, y0: 441, x1: 186, y1: 620 };
export const WATERFRONT_RECT: Box = { x0: 186, y0: 324, x1: 198.5, y1: 714 }; // #493: to the south edge of the bleed

// measured 2026-11-23 (#480) with tech(zoneRng(SEED, "cv", 2)): solids + ground, facesIn. before: 5 245 and 1 444 (#479)
// The district and region checks count the whole scene, street furniture included.
// measured 2026-11-27 (#496, the strip west and south of the cover, on main 1188e7d: 3 788): the whole district 9 314 (region 1 527, unchanged cap). before: 5 245
// measured 2026-12-05 (#539, #507: the south strip parcels (`stripBlock`) take their neighborhood from the rings and their recipe from `parcelRng(p, 2)`, so more transicion/moderno blocks instead of houses; the south core is still zoned by `zoneKinds`): the whole district 10 799; the test adds the +10 % (11 878). before: 9 314
export const TECH_FACES_BEFORE = 10799; // the whole district
// measured 2026-12-05 (#539, #507): NEIGHBORHOOD_REGION 2 062 (6 south strip parcels inside it now follow the rings: (43,531) moderno, (43,561) transicion, (73,561) moderno, (43,591), (73,591), (103,591) transicion; the core is still `zoneKinds`); the test adds the +25 % (2 577). before: 1 444
export const REGION_FACES_BEFORE = 2062; // NEIGHBORHOOD_REGION

// measured 2026-11-23 (#480), max facesIn(withoutFurniture, blockRect(b)) per kind over the world's tech blocks, × 1.1 rounded to the nearest ten (up if below the figure):
// low 98 → 107.8 → 110; houses 61 → 67.1 → 70 (neighborhood-houses.test.ts asserts it with the furniture in: 62 → 68.2 → 70, same cap); plaza 58 → 63.8 → 60; school 86 → 94.6 → 90; club 80 → 88 → 90; waterfront (facesIn WATERFRONT_RECT) 331 → 364.1 → 360;
// #493: measured 2026-11-26, waterfront (facesIn WATERFRONT_RECT, y to 714) 405 × 1.1 = 445.5 → 450. before: 360
// monoblock stays 115: generation limit read by neighborhood-monoblock.ts, measured 105 (× 1.1 = 115.5).
// before: monoblock 115, houses 64, plaza 60, school 120, club 150, waterfront 350, low 120
export const FACE_CAPS: Record<"monoblock" | "houses" | "plaza" | "school" | "club" | "waterfront" | "low", number> = { monoblock: 115, houses: 70, plaza: 60, school: 90, club: 90, waterfront: 450, low: 110 };
// measured 2026-11-27 (#496, the strip's windows, on main 1188e7d: 368), ACCENT_CAP's sum (tech.ts): 1 763 × 1.1 = 1 939.3 → 1 900. before: 600 (#480: 568 × 1.1)
export const ACCENT_CAP = 1900;
