# Height rings (#507) · 3/4: the south of the cut goes to the city — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every south parcel that is not a tech landmark or open space is built by `city()` like any other parcel (ring neighborhood, recipe, plinth, lights); `tech()` keeps only the arena, the auditorium, the two plazas, the waterfront, `southStreets()` and the green-belt jungle; the coastal-neighborhood modules, exhibits and constants die.

**Architecture:** `builtParcels(west)` (`src/city/zoning.ts`) becomes `northParcels(west)` (today's list, unchanged) followed by `southParcels()` with `c.x > west` minus `TECH_CELLS` (new in `src/scenes/tech-zoning.ts`). `assign` and `city()` need no new logic: parcels are already drawn from their own `parcelRng`, so the north does not move. `cars()` and `BAR_FRONTS` switch to `northParcels`. `techBlocks()` returns only the `TECH_CELLS` blocks and `zoneKinds` loses its rng.

**Tech Stack:** TypeScript, Vitest (`npm test`), `tsc --noEmit` (`npm run typecheck`), `vite build` (`npm run build`).

**Spec:** issue #540 (binding: "Decisiones de diseño" 1–7 and "Criterios de aceptación"), `docs/superpowers/specs/2026-12-03-resume-anillos-design.md` §4, §5, §6.

## Global Constraints

- Code, comments and tests in English (`src/english.test.ts`). Data ids (`barrio`, `bajo`, `clasico`, `transicion`, `moderno`, exhibit ids) stay.
- World seed `SEED` (7); the tech rng is `zoneRng(SEED, "cv", 2)`; the city is `city(zoneRng(SEED, "cv"), zoneRng(SEED, "cv", 1), zoneRng(SEED, "cv", 3))`.
- `TECH_CELLS = [ARENA, AUDITORIUM, ...PLAZAS]` = (103, 411), (43, 381), (133, 471), (73, 441). Nothing else is tech's.
- `tech(rng: Rng): TechScene` keeps its signature and its `homes` field; the `tech.homes` animator layer stays (empty in the world).
- `inParcel` (city-plan), `southStreets()`, `waterfront`, `southParcels()`, `isSouthCore`, `blockParity`, `neighborhood-plaza.ts`, `neighborhood-fixtures.ts` (used by plaza, waterfront and neighborhood tests) stay.
- Historical specs under `docs/superpowers/specs/` are never edited; the `docs.test.ts` needles that read them are not touched.
- Budget caps: measured × 1.1 with the file's rounding and a comment dated 2026-12-05 naming «#540» and «#507»; never raise a cap without a measurement. The FPS comparison against `main` is #541's. CONTEXT.md, the Resume glossary and the ADR are #541's.
- Known red between tasks: the stage-3 evals of a later task (the tech half of «no parcel unbuilt or double» and «one animator per window» until Task 2; the README/`tech.ts` needles of `docs.test.ts` and the deleted exhibit ids until Task 3); the budget tests (`city-budget.test.ts`, `tech.test.ts` «face and accent budget», `tech-budget.ts` consumers) until Task 4; the exhibit framing heights until Task 3; between Tasks 1 and 2 any test that sees both scenes build the same south parcels (overlap/world tests). Each task leaves every other test green. Only the PR head is gated (checks run on the PR).

## Review Focus

1. **The north must not move.** Adding parcels after the north ones must not change a single north solid: `assign` draws per parcel, but `cars()` consumes the shared rng per lot, so south lots there would shift every later draw → Task 1 "north does not move" fingerprint test (recorded on the base branch) and `cars()` on `northParcels`.
2. **The lab cut** (`city(…, { west: WORLD.x0 })`): south parcels with `c.x ≤ west` are cut like north ones and `builtParcels(west)` stays memoized per `west` → Task 1 test `builtParcels(-60)` has no south parcel with `c.x ≤ -60`.
3. **Two parcels in one south cell** (a wedge next to a larger piece): `TECH_CELLS` matches by cell, so both are tech's, and the "exactly one of two" test must count every parcel of `southParcels()`, not one per cell → Task 1/2 acceptance test iterates parcels.
4. **City windows south of the cut**: every `LitWindow` must belong to a city `placed` and `tech.homes` must be empty, so no window is animated twice → Task 2 acceptance test.
5. **The landmarks keep their neighbors' light and lamps clear**: the `auditorium and arena sit on parcels` test checks no foreign raised solid within 6 u of their rect except corner lamps; city pieces now stand on the neighbor parcels → Task 2 keeps that test (on tech's own pieces) green.

---

### Task 1: the south goes to the city (`builtParcels`, `cars`, `BAR_FRONTS`)

**Files:**
- Modify: `src/scenes/tech-zoning.ts` (add `TECH_CELLS`, `isTechCell`)
- Modify: `src/city/zoning.ts` (`northParcels`, `builtParcels`, docstrings)
- Modify: `src/city/fixed.ts:176` (`cars` on `northParcels`)
- Modify: `src/city/streets.ts:227` (`BAR_FRONTS` on `northParcels`)
- Test: `src/scenes/south-to-city.test.ts` (stage-3 evals, city half), and rewrite the coupled tests: `src/scenes/layout-493.test.ts` («the city builds nothing south of the cut…»), `src/scenes/city.test.ts` (`b.max.y ≤ COASTAL_CUT_Y + 1` becomes the bleed's south edge `WORLD.y1 + BLEED.y + 1`), `src/scenes/world.test.ts:33` (same bound for city solids), `src/city/zoning.test.ts` («builtParcels order and cut», the `c.y < COASTAL_CUT_Y` block at line ~225), `src/city/strip.test.ts`, `src/city/ring-zoning.test.ts` (use `TECH_CELLS`/`isTechCell` instead of its local copy), `src/scenes/city-plan.test.ts` only if counts change.

**Interfaces:**
- Produces (tech-zoning.ts): `export const TECH_CELLS: readonly { col: number; row: number }[]` = `[ARENA, AUDITORIUM, ...PLAZAS]`; `export const isTechCell = (p: Parcel): boolean` (cell match).
- Produces (zoning.ts): `export function northParcels(west = -Infinity): Parcel[]` (exactly today's `builtParcels` body, memoized per `west`); `builtParcels(west)` = `[...northParcels(west), ...southParcels().filter((p) => p.c.x > west && !isTechCell(p))]`, memoized per `west`.

- [ ] **Step 1:** The stage-3 tests in `src/scenes/south-to-city.test.ts` for this task are already committed and failing: «the north does not move» (`fingerprint` of the `city()` solids with `bounds.max.y < COASTAL_CUT_Y`, plus the `[cell, recipe, neighborhood, lot]` list of every placed parcel with `c.y < COASTAL_CUT_Y`, both recorded on `origin/feature/507-anillos-plaza` 6b4d5af; `fingerprint` rounds to 1e-6 and is order-sensitive, and south pieces never fall north of 378 since the first south row starts at 381), «no parcel unbuilt or double» (city half), «the south follows the rings», «no city car or post south of 378», «no city solid above 50 + PLINTH_H». Run `npx vitest run src/scenes/south-to-city.test.ts` → they fail (the city places no south parcel).
- [ ] **Step 2:** Implement the interfaces above. `zoning.ts` already imports `isSouthCore` from `sprawl-grid`; import `southParcels` too and `isTechCell` from `tech-zoning` (check no import cycle: `tech-zoning` must not import `zoning`). `cars()` and `BAR_FRONTS` use `northParcels(west)` / `northParcels()`.
- [ ] **Step 3:** Run the new test file → the city-side tests pass («no parcel unbuilt or double» still fails on the tech half until Task 2: tech still builds the south).
- [ ] **Step 4:** Rewrite the coupled tests listed under Files so they state the new rule (e.g. layout-493: «the city builds every south parcel but the tech cells; nothing of the city lies on a tech cell»). `npm test` → green except the known-red budget/exhibit/tech-side tests listed in Global Constraints and the tech half of the acceptance test; `npm run typecheck` green.
- [ ] **Step 5:** Commit `feat(#540): the south of the cut goes to the city`.

### Task 2: tech keeps its landmarks and open spaces; the neighborhood modules die

**Files:**
- Modify: `src/scenes/tech-zoning.ts` (`Kind = "arena" | "auditorium" | "plaza"`, `zoneKinds(blocks)` without rng; delete `MONOBLOCK_D`, `SCHOOL`, `CLUB`, `inNeighborhood` if unused, the `low` rule)
- Modify: `src/scenes/sprawl-grid.ts` (`techBlocks()` = `southParcels().filter(isTechCell).map(parcelBlock)`; docstring)
- Modify: `src/scenes/tech.ts` (delete `low`, `LOW_RECIPES`, `LOW_MAX_H`, `stripBlock`, the strip loop and the houses/monoblock/school/club cases; docstring per decision 6 of the issue)
- Modify: `src/scenes/neighborhood.ts` (delete `ALWAYS_LIT`; delete `wallWindow`/`homeWindow` if nothing but deleted modules and their tests use them), `src/scenes/tech-anim.ts` (no `ALWAYS_LIT`: every group flips)
- Delete: `src/scenes/neighborhood-houses.ts`, `neighborhood-monoblock.ts`, `neighborhood-school.ts`, `neighborhood-club.ts` and their `.test.ts`
- Test: rewrite `src/scenes/tech.test.ts`, `tech-zoning.test.ts`, `tech-south.test.ts`, `tech-strip.test.ts` (delete what only described the neighborhood/strip; keep the south-streets, south-parcels, landmarks, jungle, «tech without the west» tests), `tech-anim.test.ts` (the `homes` tests on a synthetic scene `{ ...tech(createRng(7)), homes: [...] }` with ≥ 3 groups; delete «the school staircase and the club gym never turn off»), `neighborhood.test.ts` (no `ALWAYS_LIT`), `neighborhood-plaza.test.ts` (2 plazas, the `PLAZAS` cells; `zoneKinds` without rng), the `tech-south.test.ts` snapshots (delete obsolete ones with `-u` only after checking the remaining snapshot keys are the ones the rewritten tests produce).

**Interfaces:**
- Consumes: `TECH_CELLS`, `isTechCell` (Task 1).
- Produces: `export type Kind = "arena" | "auditorium" | "plaza"`; `export function zoneKinds(blocks: readonly SprawlBlock[]): Kind[]` (by cell, throws on a block that is not a tech cell); `techBlocks(): SprawlBlock[]` (4 blocks, in `southParcels()` order); `tech(rng)` unchanged signature, `homes` always `[]`.

- [ ] **Step 1:** The stage-3 tests are committed and failing: «no parcel unbuilt or double» (tech half: a south parcel outside `TECH_CELLS` must have no `poly` solid in `tech()` whose footprint equals its polygon; each `TECH_CELLS` parcel must have one), «one animator per window» (`tech(zoneRng(SEED, "cv", 2)).homes` is `[]`; every `city().lights.windows[i].owner` indexes a `city().placed` entry), «tech builds nothing but its cells» (`techBlocks()` cells are exactly `TECH_CELLS`). Run them → fail.
- [ ] **Step 2:** Implement. `tech()` keeps calling `rng` for the plazas, arena/auditorium pieces, `waterfront(ctx)` and `jungle` in that order (the jungle and the waterfront move, which is expected).
- [ ] **Step 3:** `grep -rnE "\b(stripBlock|LOW_RECIPES|LOW_MAX_H|MONOBLOCK_D|SCHOOL|CLUB|ALWAYS_LIT|inNeighborhood|neighborhood-(houses|monoblock|school|club))\b" src lab` → only `src/lab/exhibits.ts` (Task 3) and `src/english.test.ts` ALLOW entries (Task 3) remain.
- [ ] **Step 4:** Rewrite the tests listed under Files. `npm test` → green except budgets and exhibits (known red); `npm run typecheck` green.
- [ ] **Step 5:** Commit `feat(#540): tech keeps arena, auditorium, plazas and waterfront`.

### Task 3: lab exhibits, English allow-list, README and the `tech.ts` docs needles

**Files:**
- Modify: `src/lab/exhibits.ts` (delete `monoblock`, `casas`, `escuela`, `club`; the `SCHOOL`/`CLUB` import), `src/lab/exhibits.test.ts` (the `tech` list → `["mastil", "arena", "auditorio", "torres", "plaza-barrio", "costanera", "barrio"]`), `src/scenes/tech-south.test.ts` «exhibits of the south» (only arena, auditorio, plaza-barrio)
- Modify: `src/english.test.ts` (drop the ALLOW entries of deleted files; `src/lab/no-dots.test.ts` likewise if it names deleted ids)
- Modify: `README.md` (the paragraph naming `tech.ts`), `src/lab/docs.test.ts` (the README and `tech.ts` docstring needles of «coastal neighborhood documentation (#256)» only)

- [ ] **Step 1:** Stage-3 test in `docs.test.ts` already rewritten and failing: the world paragraph matches `/builds every parcel of the plan/`, `/north and south of the Avenida del Barrio/`, `/rings around the Plaza Mayor/`, `/`tech\.ts` keeps the arena, the auditorium, two plazas and the illuminated waterfront/`, `/the city itself reaches the edge of the view/`, and no longer matches `/monoblocks/`, `/houses with tile roofs/`, `/school/`, `/club/`; the `tech.ts` docstring matches the same four first needles in prose (the `tech.ts` wording may say "keeps the arena, the auditorium, two plazas and the illuminated waterfront on the estuary") and still contains `docs/superpowers/specs/2026-10-27-barrio-costero-design.md`. Exhibits test: no `monoblock`, `casas`, `escuela`, `club` in `EXHIBITS`.
- [ ] **Step 2:** Edit README, the `tech.ts` docstring (if Task 2 has not already), `exhibits.ts`, `english.test.ts`.
- [ ] **Step 3:** Re-measure every `tech` group exhibit `h` the exhibits test rejects (now city towers stand next to `arena`, `auditorio`, `plaza-barrio` and inside `barrio`): the smallest integer that passes `measure`, with a comment `#540: h N (was M): measured inside X, cut neighbor Y`.
- [ ] **Step 4:** `npm test` green except budgets; `npm run typecheck` green. `grep` of the four deleted exhibit ids in `src/lab/` empty.
- [ ] **Step 5:** Commit `docs(#540): README, tech.ts docstring and lab exhibits follow the move`.

### Task 4: budget

**Files:**
- Modify: `src/scenes/tech-budget.ts` (`FACE_CAPS` loses `monoblock`, `houses`, `school`, `club`, `low`; `TECH_FACES_BEFORE`, `REGION_FACES_BEFORE`, `ACCENT_CAP` rewritten to measured; `NEIGHBORHOOD_REGION` stays as a region box)
- Modify: `src/scenes/tech.test.ts` «face and accent budget» (per-kind caps only for `plaza` and `waterfront`)
- Modify: `src/scenes/city-budget.test.ts` (Resume level 2: raised solids, strip, static accents; static polygons; world accents; per-scene `city` and `tech`; «budget moved, not raised» with the new measured sum; the #427 drop tests get a `GROWTH_540` record if the world grows)

- [ ] **Step 1:** Measure with a throwaway script (not committed) every figure each test asserts, on this branch after Task 3; record before/after.
- [ ] **Step 2:** Rewrite each cap whose measured value changed to measured × 1.1 with the file's rounding and a dated `#540`/`#507` comment keeping the history line («before: N»). Caps of `tech` go down to measured × 1.1 too (the issue: «se reescriben a medido × 1.1»).
- [ ] **Step 3:** `npm test`, `npm run typecheck`, `npm run build` all green.
- [ ] **Step 4:** Commit `test(#540): budget caps rewritten to measured × 1.1`.

## Assumptions

Technical decisions taken from the code, not the issue (to list in the PR):

1. Only `cars()` iterates `builtParcels` with a shared rng (`src/city/fixed.ts:176`); `assign` draws parcels from `parcelRng` only (`src/city/zoning.ts`, `assign` docstring) and `city()` seats parcels from `parcelRng(p, 1)` (`src/scenes/city.ts:56`). `lights()` (`lightsRng`) iterates every placed piece: the south windows enter its per-barrio quotas, so which north windows are on or animable may change. That is decision 1 («sus ventanas entran en `lights()` como las demás»), so the north check pins solids and placed parcels, not window states. Rejected: freezing north window states (it would need a second light pass).
2. City lamp posts never reach the south: the city's street domain ends at `CITY_BOUNDS.y1` 348 (`src/city/streets.ts:71,99`), and only `BAR_FRONTS` reads `builtParcels` there. The test calls `cars([], rng, west)` and `streets(...)` directly and asserts every solid has `max.y ≤ 378`.
3. Each of the four `TECH_CELLS` holds exactly one south parcel, and `tech()` gives each exactly one `poly` base on its polygon (measured on 6b4d5af with a probe). No south parcel reaches the waterfront (`rect.x + rect.w ≤ 184`, `WATERFRONT_RECT.x0` = 186). The jungle lives in `GREEN_BELT` (y 116..158), far north of the cut.
4. `isTechCell` compares `Parcel.cell` (`{ col, row }`, `src/scenes/city-plan.ts`), the same unit as `ARENA`, `AUDITORIUM` and `PLAZAS` (`src/scenes/tech-zoning.ts`). `tech-zoning.ts` imports only `map/geo`, `map/seed` (type), `city-grid`, `sprawl-grid` (type) and `city-plan`, so `zoning → tech-zoning` makes no cycle; `zoning.ts` already imports from `../scenes/*`.
5. Today `tech()` builds 10 plazas: the 2 `PLAZAS` plus 8 drawn by `zoneKinds` (`neighborhood-plaza.test.ts:176`). The 8 drawn ones go to the city (decision 2 keeps «las dos plazas (`PLAZAS`)»). `arena()` and `auditorium()` draw no rng (`src/scenes/tech.ts`), so the landmarks do not move; the plazas' contents, the waterfront and the jungle do (decision 2: «la firma `tech(rng)` se mantiene porque la selva y la costanera consumen rng»). The `tech-south.test.ts` snapshots are rewritten.
6. The «auditorium and arena sit on parcels» test reads tech's own pieces (`tech()` minus `southStreets()`). City neighbors stay on their lots (`rect` minus `SIDEWALK`) across a street, as everywhere in the city; no new clearance rule.
7. Intermediate commits may leave the later tasks' evals red; only the PR head is gated.
8. «After» captures and FPS are #541's (parent #507, children list: «4. Cierre: FPS contra `main`, topes definitivos, capturas «después»»). The browser check of this issue's «Cómo probar» is the stage-3 agent-browser script.

## Grilling

- Rounds: 1 (the plan did not change substantially: no step added or removed).
- Questions: 20. Sources: ISSUE 9 (decisions 1–4, 7, «Cómo probar», parent's children list), CODE 14 (zoning.ts, fixed.ts, streets.ts, city.ts, tech.ts, tech-zoning.ts, fingerprint.ts, neighborhood-plaza.test.ts, a probe on 6b4d5af), DOC 0. Several answers cite both.
- NO SOURCE → technical assumptions 1, 6, 7 above (intermediate red commits; the arena clearance reads tech's own pieces; north window states may change under decision 1). Spec ambiguities: none. Out of scope: none, so no follow-up issues.
