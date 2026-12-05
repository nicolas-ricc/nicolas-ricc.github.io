# Height rings (#507) · 2/4: rings.ts and ring zoning of every parcel — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every west-bank parcel (core and strip, east and west, plus the south strip that tech still builds) takes its neighborhood from a weighted, per-parcel draw over concentric rings around the Plaza Mayor, replacing `barrioAt`'s bands, the tower zone, the one-step rule and the strip mixing field.

**Architecture:** A new pure module `src/city/rings.ts` (distance to the `PLAZA_MAYOR` rectangle, ring table, blended weights, weighted draw). `src/city/zoning.ts` resolves a parcel's neighborhood as bars → civic → `PLAZA_FRONTS` → `ringKind(plazaDistance(p.c), parcelRng(p, RING_SALT).next())`, and every parcel draws recipe, retries and tone from `parcelRng(p, 0)`; `city.ts` seats every parcel with `parcelRng(p, 1)`. `city-plan.ts` loses `barrioAt`, `Barrio`, `Parcel.barrio` and `Parcel.d`; `strip-mix.ts` is deleted.

**Tech Stack:** TypeScript, Vitest (`npm test`), `tsc --noEmit` (`npm run typecheck`), PixiJS scene (not touched directly).

**Spec:** issue #539 (binding: its "Decisiones de diseño" 1–9 and "Criterios de aceptación"), `docs/superpowers/specs/2026-12-03-resume-anillos-design.md` §2, §3, §4, §5; reference blend `weightsAt` in `docs/superpowers/specs/assets/2026-12-03-resume-anillos/plano.html`.

## Global Constraints

- Code, comments and tests in English (`src/english.test.ts`); the ids `barrio`, `bajo`, `residencial`, `clasico`, `transicion`, `moderno` stay (data ids, allowed per file through `ALLOW`).
- `rings.ts` imports only `PLAZA_MAYOR` (from `src/scenes/city-plan.ts`) and types: no scene, no zoning.
- Ring table, verbatim: `to` = 80, 200, 300, 350, `Infinity`; weights `{ moderno, transicion, clasico, bajo }` = A1 0/20/80/0, A2 70/25/5/0, A3 5/50/45/0, A4 0/0/20/80, A5 0/0/15/85. `RING_BLEND = 18`. `RING_SALT = 8`.
- `parcelRng` salts: 0 recipe, retries and tone; 1 seat (`city.ts`); 2 tech strip; 8 ring draw.
- `BARRIO_HEIGHTS` unchanged (`bajo` 6–8, `clasico` 14–22, `transicion` 24–34, `moderno` 40–50); `maxHeightFor` (sign), `trainCap` and the 50 maximum keep applying on top.
- `builtParcels`, `isStrip`, `parcelRng`, `WEST_DISTRICT_X`, `FIXED_PARCELS`, `fixedParcel`, `BARRIO_HEIGHTS` are kept (other modules import them).
- Budget caps (`src/scenes/city-budget.test.ts`, `src/scenes/tech-budget.ts`): if exceeded, rewrite to measured × 1.1 with the file's rounding and a dated comment naming #539 and «#507»; the FPS comparison is #541's.
- Docs beyond what the deletions force (CONTEXT.md Parcel/Strip lines, the docs-glossary needle) are #541's: no ADR, no README rewrite here.

## Review Focus

1. **The lab cut (`city(…, { west: WORLD.x0 })`)**: a remaining parcel next to a cut-off one must keep neighborhood, recipe and tone. The recipe retry against adjacent parcels makes this order-dependent unless `assign` zones the uncut set and filters afterwards → Task 2 determinism test.
2. **A distance exactly on a ring border (80, 200, 300, 350)** belongs to the outer ring and blends 50/50 → Task 1 border test.
3. **`u` at the ends of `[0, 1)`**: `u = 0` returns the first kind with non-zero weight (A1 → `transicion`, not `moderno`); `u → 1` returns the kind whose cumulative weight reaches the total; if float residue leaves `t ≥ 0` after the loop, the last kind of `RING_KINDS` (`bajo`) is returned, as the issue states («el último si ninguno») → Task 1.
4. **A cell with two parcels** (a wedge and a larger piece): only the largest is pinned by `PLAZA_FRONTS`/`FIXED_PARCELS`; the other one draws from the rings → Task 2 uses the shared "largest in cell" helper; test: the front test reads the largest parcel of each cell.
5. **Towers now possible on row 171 and behind the sign**: no parcel solid above `50 + PLINTH_H`, the train rule (`office-heights.test.ts`) and the sign/station tests of `city.test.ts` must stay green with no rule change → Task 2 runs them as-is.

---

### Task 1: `src/city/rings.ts`

**Files:**
- Create: `src/city/rings.ts`
- Test: `src/city/rings.test.ts` (written in stage 3, failing)

**Interfaces:**
- Consumes: `PLAZA_MAYOR: Rect` from `src/scenes/city-plan.ts` (132..186 × 206..320); `Vec2` from `src/iso/geometry`.
- Produces:
  - `plazaDistance(c: Vec2): number`
  - `type RingKind = "moderno" | "transicion" | "clasico" | "bajo"`
  - `RING_KINDS: readonly RingKind[]` = `["moderno", "transicion", "clasico", "bajo"]` (draw order)
  - `RINGS: readonly { to: number; w: Record<RingKind, number> }[]`
  - `RING_BLEND = 18`, `RING_SALT = 8`
  - `ringIndex(e: number): number`, `ringWeights(e: number): Record<RingKind, number>`, `ringKind(e: number, u: number): RingKind`

- [ ] **Step 1: Tests (already in `rings.test.ts`)**
  - `plazaDistance`: 0 at `(159, 263)`, at `(132, 206)` and on an edge; 10 at `(122, 263)` (west), `(196, 263)` (east), `(159, 196)` (north), `(159, 330)` (south); `hypot(3, 4) = 5` at `(129, 202)` and `5` at `(189, 324)`.
  - `ringIndex`: 79.9 → 0, 80 → 1, 199.9 → 1, 200 → 2, 300 → 3, 350 → 4, 1e6 → 4.
  - `ringWeights` equals the table exactly (`toEqual`) at e = 40, 140, 250, 325, 500, and at 18 u from the nearest border (e = 98, 182, 218, 282, 368, 62 → own table).
  - On each border b ∈ {80, 200, 300, 350}: every kind is `(below + above) / 2` (`toBeCloseTo`, 9).
  - At 9 u from a border: e = 89 → `0.75·A2 + 0.25·A1`; e = 71 → `0.75·A1 + 0.25·A2`; same for 209/191, 309/291, 359/341.
  - `ringKind`: 10 000 `u = (k + 0.5) / 10000` per centre (40, 140, 250, 325, 500): share of each kind within ±1 point of the table; `ringKind(40, 0) === "transicion"`, `ringKind(140, 0) === "moderno"`, `ringKind(325, 0) === "clasico"`; `ringKind(e, 0.999999)` returns `"bajo"` at 500 and `"clasico"` at 40.
- [ ] **Step 2:** `npx vitest run src/city/rings.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement.** `plazaDistance` = `hypot(max(x0 − cx, 0, cx − x1), max(y0 − cy, 0, cy − y1))`. `ringIndex` = first `i` with `e < RINGS[i].to`. `ringWeights`: own ring `i`; neighbour candidates are the lower border (`e − RINGS[i−1].to`, if `i > 0`) and the upper border (`RINGS[i].to − e`, if `i < 4`); take the nearer one; if its distance `dist < RING_BLEND`, `t = 0.5 · (1 − dist / RING_BLEND)` and `w = (1 − t) · own + t · neighbour`, else the own table (a fresh object, never the table itself). `ringKind`: `t = u · Σw`, subtract in `RING_KINDS` order, first with `t < 0` wins, last kind if none.
- [ ] **Step 4:** `npx vitest run src/city/rings.test.ts` → PASS; `npm run typecheck` → clean.
- [ ] **Step 5:** commit `feat(#539): rings.ts`.

### Task 2: Ring zoning in `zoning.ts`, `city.ts`, `tech.ts`; delete the old rules

**Files:**
- Modify: `src/city/zoning.ts`, `src/scenes/city.ts`, `src/scenes/tech.ts`
- Delete: `src/city/strip-mix.ts`, `src/city/strip-mix.test.ts`
- Test: `src/city/ring-zoning.test.ts` (written in stage 3, failing); rewrite `src/city/zoning.test.ts`, `src/city/strip.test.ts`, `src/city/office-heights.test.ts`, `src/scenes/tech-strip.test.ts`

**Interfaces:**
- Consumes: Task 1 (`plazaDistance`, `ringKind`, `RING_SALT`, `RingKind`).
- Produces (zoning.ts):
  - `PLAZA_FRONTS: readonly { cell: { col: number; row: number }; recipe: string; neighborhood: Neighborhood }[]` = (103,171) `chamfer`/`transicion`; (103,201) `mansard`/`clasico`; (103,321) `balconyBlock`/`transicion`.
  - `plazaFront(p: Parcel): (typeof PLAZA_FRONTS)[number] | undefined` — the largest built parcel of the cell, as `fixedParcel` (share one private "largest in cell" helper).
  - `isBarsParcel(p: Parcel): boolean` — `p.c.y < 206 && p.rect.x + p.rect.w >= 157` (the current rule, extracted so tests can exclude bars).
  - `neighborhoodOfParcel(p)`: bars → `civic` (`fixedParcel(p)?.civic`) → `plazaFront(p).neighborhood` → `ringKind(plazaDistance(p.c), parcelRng(p, RING_SALT).next())`.
  - `type CityBarrio = RingKind` (alias), `BARRIO_HEIGHTS` unchanged.
  - `maxHFor(n, p) = min(cap, trainCap(p))`, cap = `LANDMARK_MAX_H` if `fixedParcel(p)`, `BARRIO_HEIGHTS[n].hi` for the four ring kinds, `MAX_BUILDING_H` otherwise.
  - `CATALOGUE.bajo.recipes = [{ name: "scatterHouses", weight: 100 }]` (style and lights unchanged).
  - `assign(rng, districtRng, west = -Infinity)`: blocks as today; then over **`builtParcels()` (uncut)** in its order: neighborhood = `neighborhoodOfParcel(p)`; `own = parcelRng(p, 0)`; recipe = `fixedParcel(p)?.recipe ?? plazaFront(p)?.recipe ?? pick(own, CATALOGUE[n].recipes)`; for a non-fixed, non-front `clasico`/`transicion` parcel up to 5 retries from `own` while an already placed block or parcel `rectsAdjacent` to it has the same recipe; cap and lot as today (`maxHFor`, `maxHeightFor`, `parcelLot`); `lot.band = { lo: min(BARRIO_HEIGHTS[n].lo, maxH), hi: maxH }` for non-fixed `clasico`/`transicion`/`moderno` (fronts included; `bajo` none); tone `own.int(-1, 1)`. Only the parcels with `c.x > west` are pushed to the output (the cut is applied after zoning, so cut-off neighbours still count for retries).
- Deleted from zoning.ts: `towerZone`, `TOWER_FREE_H`, `MODERNO_SLAB`, `catalogueFor`, `BARRIO_STEP`, `isCityBarrio` (replace by a `RING_KINDS.includes` check), `parcelNeighborhoods`, `stripNeighborhoods`, `stripZoning`, `stripRecipe`, `nearParcels`/`boxOf`/step helpers that only they use.
- `city.ts`: seat rng = `p.parcel ? parcelRng(p.parcel, 1) : p.neighborhood === "district" ? districtRng : rng`.
- `tech.ts`: `stripBlock(ctx, b, n)` draws `pick(ctx.rng, CATALOGUE[n].recipes)` (import `pick`); the strip loop passes `neighborhoodOfParcel(b.parcel!)`; docstrings stop naming `catalogueFor`/`stripRecipe`/`stripZoning`.

- [ ] **Step 1: Tests (already in `ring-zoning.test.ts`)**, seed 7 = `city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3))`:
  - **proportions:** over `builtParcels() ∪ southParcels()` minus `fixedParcel`, `isBarsParcel`, `plazaFront`, and the cells `ARENA`, `AUDITORIUM`, `PLAZAS` (`src/scenes/tech-zoning.ts`), grouped by `ringIndex(plazaDistance(p.c))`: every ring has ≥ 10 parcels and every kind `|observed % − table| ≤ 15`.
  - **fronts:** the largest placed parcel of (103,171) is `chamfer`/`transicion`, (103,201) `mansard`/`clasico`, (103,321) `balconyBlock`/`transicion`; (133,171) and (163,171) `bars`; (133,321) `theatre` and (163,321) `civicPalace` `civic`; every `FIXED_PARCELS` entry keeps its recipe; no placed parcel `isHotelLot`.
  - **draw:** every placed parcel neither fixed nor front has `placed.neighborhood === neighborhoodOfParcel(parcel)`; every `bajo` placed parcel has recipe `scatterHouses` and no `lot.band`; no parcel solid has `max.z > 50 + PLINTH_H`.
  - **towers near the plaza:** some core (`!isStrip`) `moderno` parcel with a piece taller than 34 above its lot has `c.y > 320` or `hypot(c − PLAZA_CENTER) < 150`.
  - **determinism:** `assign(r1, r2, WORLD.x0)` vs `assign(r1', r2')` (fresh rngs of the same seed): every parcel of the cut run has the same neighborhood, recipe and tone as in the uncut run; `neighborhoodOfParcel` of every core parcel equals its neighborhood in both runs (the strip does not move the core).
  - **rings drive the module:** `neighborhoodOfParcel` of every parcel that is not fixed, not `isBarsParcel` and not a front is a `RingKind` (fixed non-civic pieces — obra, tank, telecom — also take a ring kind, issue decision 2).
  - The **proportions** test reads `neighborhoodOfParcel(p)` (the pure zoning), not what tech builds: south core parcels are still built by `zoneKinds` in this child (#540 moves them); the criterion asks for the zoning's proportions over that set.
- [ ] **Step 2:** `npx vitest run src/city/ring-zoning.test.ts` → FAIL.
- [ ] **Step 3:** implement the Interfaces above.
- [ ] **Step 4: Rewrite the coupled tests.** Delete: `zoning.test.ts` blocks «the west does not move the east (#479)» (keep its train-rule test, `builtParcels(west)` cut test and "the west comes after the east" ordering test by moving them into «zoning over parcels»), «the strip does not move the core (#496)», and in «barrios (#477)» the step-rule tests ("no two neighbouring parcels differ by more than one barrio step", "the neighbour rule only lowers…", "towers only north of y 320"), "maxHFor and catalogueFor follow the table and the tower zone" (replace by `maxHFor` per kind + `LANDMARK_MAX_H` for fixed), "barrio → neighborhood" (replace by the neighborhood set `{bars, civic, moderno, transicion, clasico, bajo}`), the districtRng tone test (replace: tones come from `parcelRng(p, 0)`, independent of `rng`/`districtRng`: two `assign` with different block rngs give the same parcel tones). `strip.test.ts`: delete «the strip's zoning (#496)»; keep the build/cut tests, dropping `stripZoning` references. `office-heights.test.ts`: delete `towerZone` and `barrioAt` tests and the "moderno draws towers only in the tower zone" test; keep the band, range, 50 and train tests (the band test: every non-fixed `clasico`/`transicion`/`moderno` parcel carries the band; `bajo` and the rest none). `tech-strip.test.ts`: pick the bajo/non-bajo parcels with `neighborhoodOfParcel`.
- [ ] **Step 5:** `npx vitest run src/city src/scenes/tech-strip.test.ts src/scenes/city.test.ts` → PASS; `npm run typecheck` → clean (`Parcel.barrio` still exists until Task 3, so nothing breaks the types). Other suites (exhibits, budget, lights) may stay red until Task 4.
- [ ] **Step 6:** commit `feat(#539): ring zoning of every parcel`.

### Task 3: `city-plan.ts` loses the bands; tech-zoning and the plan tests follow

**Files:**
- Modify: `src/scenes/city-plan.ts`, `src/scenes/tech-zoning.ts`, `src/scenes/city-plan.test.ts`, `src/scenes/layout-493.test.ts`, `src/scenes/tech-zoning.test.ts`, `src/scenes/tech-south.test.ts`

**Interfaces:**
- Produces: `Parcel = { poly; c; area; cell; rect }` (no `barrio`, no `d`); no `Barrio`, no `barrioAt`.

- [ ] **Step 1:** Remove `Barrio`, `barrioAt`, `Parcel.barrio`, `Parcel.d` (and the "barrios" section header). Remove `if (p.barrio === "bajo") return "low";` from `zoneKinds` (no south parcel met it: all have `c.y > 380`).
- [ ] **Step 2: Tests.** `city-plan.test.ts`: delete «city-plan barrios (#472)»; "parcels come in row, then column order" no longer checks barrio/distance. `layout-493.test.ts`: "the city builds a row of clásico blocks between y 348 and 378" → "the city builds every parcel of the 348..378 row" (each has a placed parcel; no neighborhood pinned); delete the `barrioAt` test. `tech-zoning.test.ts` / `tech-south.test.ts`: the "bajo parcels are low" tests drop the `p.barrio` branches (keep: every non-fixed south core kind is houses, monoblock, plaza or low); the "variety" test of `tech-south.test.ts` filters south core parcels without `p.barrio`.
- [ ] **Step 3:** `npm run typecheck` → clean; `npx vitest run src/scenes/city-plan.test.ts src/scenes/layout-493.test.ts src/scenes/tech-zoning.test.ts src/scenes/tech-south.test.ts` → PASS.
- [ ] **Step 4:** commit `refactor(#539): parcels carry no barrio`.

### Task 4: Lab exhibits, vocabulary guards, budget and the full suite

**Files:**
- Modify: `src/lab/exhibits.ts`, `src/lab/exhibits.test.ts`, `src/english.test.ts`, `src/docs-glossary.test.ts`, `CONTEXT.md` (Parcel and Strip entries only), and whatever else the full suite flags (`src/scenes/city-budget.test.ts`, `src/scenes/tech-budget.ts`, `src/city/lights.test.ts`, region `h` values).

- [ ] **Step 1: Exhibits.** Ring kinds of the candidates measured with seed 7 in stage 2 (all 24 × 24 rectangles): (−197,261) clasico e 317, (−167,291) clasico e 287, (43,291) transicion e 77, (−47,291) transicion e 167, (−107,261) transicion e 227, (−47,261) moderno e 167, (−77,261) moderno e 197. If a candidate's recipe after Task 2 disqualifies it, take the next candidate; if none qualifies, the nearest non-fixed, rectangular core parcel of the required kind (and for `torres` two adjacent `moderno` parcels with tower recipes). `manzana-casco` → the first of (−197,261), (−167,291) that is `clasico`, rectangular (`!isOblique`) and not fixed with seed 7; `manzana-transicion` → first `transicion` of (43,291), (−47,291), (−107,261); `torres` → `union(parcelBox(-47, 261), parcelBox(-77, 261))` if both are `moderno` with a tower recipe (`podiumTower`, `glassTower`, `twinTowers`). `h` of each: the smallest integer that passes `measure` in `exhibits.test.ts` (framing + neighbours). Comments state the parcel, recipe, ring and measured value with «#539». The «barrio exhibits (#477)» test pins `[neighborhood, recipe]` of the new casco and transicion parcels and `torres` frames two `moderno` parcels. `TOWER_PARCEL`'s comment stops naming the tower zone.
- [ ] **Step 2: Vocabulary.** `english.test.ts` `ALLOW`: drop entries whose identifiers no longer exist (`BARRIO_STEP`, `isCityBarrio`, `barrioAt`) and the `strip.test.ts` entry if it no longer needs one; keep `CityBarrio`, `BARRIO_HEIGHTS`. `docs-glossary.test.ts`: the Parcel needle `barrioAt` → `plazaDistance`. `CONTEXT.md`: Parcel says the neighborhood comes from the rings (`src/city/rings.ts` (`plazaDistance`, `ringKind`) in its Code line instead of `barrioAt`); Strip drops the mixing field and the step rule and its `strip-mix.ts`/`stripNeighborhoods`/`stripZoning`/`stripRecipe` refs.
- [ ] **Step 3: Grep gate.** `grep -rnE "barrioAt|towerZone|TOWER_FREE_H|MODERNO_SLAB|BARRIO_STEP|parcelNeighborhoods|stripNeighborhoods|stripZoning|stripRecipe|strip-mix|urbanity|fieldKind|\.barrio\b" src` → empty.
- [ ] **Step 4: Full suite.** `npm test`. For each failure caused by the new zoning: budget caps → measured × 1.1 per the file's rule with dated «#507»/#539 comment; exhibit `h` → smallest passing integer; tests that pinned seed-7 recipes or counts that rings legitimately move → re-measure and update with a «#539» comment. A failure in a rule (sign, station, train, 50) is a bug in Tasks 2–3, not a number to update.
- [ ] **Step 5:** `npm test` and `npm run typecheck` → green. Commit `test(#539): exhibits, vocabulary and budget follow the rings`.

## Assumptions

- **A1 — the lab cut is applied after zoning.** `assign` zones the uncut `builtParcels()` and keeps `c.x > west` at the end. Rejected: zoning `builtParcels(west)` directly (a remaining parcel's recipe retry could then depend on whether its cut-off neighbour exists, breaking the determinism criterion). Cost: the lab zones ~the whole plan once per scene; `builtParcels()` is memoized and no test bounds lab assembly time.
- **A2 — retries compare against every earlier placed block or parcel** (`rectsAdjacent`), strip and core alike, in `builtParcels()` order. Measured with seed 7: no grid block is adjacent to a built parcel, so parcel recipes and tones do not depend on the block rngs. Rejected: strip-only retries (the old #496 split no longer exists: there is one stream per parcel).
- **A3 — `PLAZA_FRONTS` shares the "largest parcel of the cell" helper with `fixedParcel`.**
- **A4 — commits inside stage 4 may leave suites outside the task red until Task 4**; typecheck is green after every task. Only the final branch state is pushed and gated by CI (stage 8).
- **A5 — CONTEXT.md is touched only where the deletions break `docs-glossary.test.ts` or make a Code: line name a deleted identifier**; the Ring entry, README and ADR 0006 are #541's (issue #507 plan, child 4). No ADR in `docs/adr/` (0001–0005) mentions the deleted rules (grep).

## Grilling

- Rounds: 1 (the revision clarified tests and added a fallback; no steps added or removed, same seams, so no second round).
- Questions: 20. Sources: ISSUE 9 (decisions 1, 2, 4, 5, 8, 9; criteria; «Qué hacer» 4), CODE 9 (`zoning.ts` `parcelRng`, `assign`, `CATALOGUE.bajo`, `maxHFor`/`trainCap`; `tech.ts:129`; `exhibits.ts` `torres` comment; `city-plan.ts` `PLAZA_CENTER`; `composite.test.ts` podiumTower at maxH 10), DOC 1 (spec §2–§3), measured with a scratch script 3 (salt-8 proportions, block/parcel adjacency 0, candidate ring kinds); NO SOURCE → technical assumption 3 (A1, A2/A4, A5).
- Spec ambiguities: none. Follow-up issues opened: none.
