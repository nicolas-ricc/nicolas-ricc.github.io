# #512 Fair to the centre (#509) · 3/11: the waterfront fill as land and the launch's new cycle — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the fill polygon `FAIR_FILL` (spec §3) into flat fair sand in the content and the bleed, start the quay wall at `QUAY_Y0 = −40`, and give the fair launch its new route and its ship-like cycle (pause at the pier → out with a fade → offscreen → back with a fade-in), keeping `sea.ferryLights` in `portfolio`.

**Architecture:** One pure predicate `inFairFill` in `src/map/geo.ts` is read by the three classifiers (`bayWater` / `builtAt` in `sprawl-grid.ts`, `shipyardTerrainAt` in `terrain-classify.ts`); `isWaterAt`, `depthAt`, `fairAt` and `bleedTerrainAt` follow from them. `terrain.ts` flattens the vertices of the fill cells. The launch's stateful ping-pong in `createSeaAnim` is replaced by a pure `ferryAt(ms)` (like `shipStateAt`) driven by a cycle clock; the three `sea.ferry*` layers forward its `alpha`.

**Tech Stack:** TypeScript, Vitest, PixiJS v8 (only for the lab capture), `agent-browser`.

**Spec:** issue #512 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §3 (terrain) and §5 (launch), plan comment of #509 (D3, D5, D6).

## Global Constraints

- `FAIR_FILL` = `[(196,−120),(250,−120),(262,−110),(272,−98),(274,−84),(272,−66),(262,−54),(240,−44),(196,−40)]`, a list of `{ x, y }`, exact.
- `FERRY_ROUTE = [{ x: 298, y: -100 }, { x: 420, y: -64 }, { x: 644.1, y: -35.2 }]` (353 u), `FERRY_SPEED 3`, `FERRY_PAUSE_MS 4000`, new `FERRY_OFF_MS = 15000`; the fade reuses `FADE_U` (30). No other times are invented.
- `QUAY_Y0 = -40` exported; bollards from −34; no quay solid has `y < −40.5`.
- `sea.ferryLights` keeps declaring `"portfolio"`; ADR 0001 gets a dated (2026-12) note.
- Code, comments and test names in English (`src/english.test.ts`). No Pixi in `src/scenes` (`pixi-free.test.ts`).
- Only the fill and the launch: no waterfront wall, railing, lamps, fair pieces or pier move (later children).
- `npm test` and `npm run typecheck` green.

## Assumptions (declared)

- **A1. `ferryAt(ms)` is new.** The issue speaks of `ferryAt(ms)`, but today the launch is a stateful ping-pong inside `createSeaAnim` (`src/scenes/sea-anim.ts:146-221`). It becomes a pure exported function, like `shipStateAt`, so the cycle is testable by time; the animator keeps a clock modulo `FERRY_CYCLE_MS`.
- **A2. One pause per cycle.** The issue's cycle (pause → out → offscreen → back → pause) has a single pause, at the pier: `FERRY_CYCLE_MS = FERRY_PAUSE_MS + 2 · (L / FERRY_SPEED) · 1000 + FERRY_OFF_MS` ≈ 254 336 ms. The period test pins that and its comment says so (issue item 6 allows it).
- **A3. Heading at the pier** = heading of the first leg (the launch turns on the spot when it arrives, as today: `ferryDir` flipped at the end, `sea-anim.ts:220`). Offscreen: no frame, the heading is irrelevant (returned as the last leg's).
- **A4. The bulk pier of the hinterland disappears in this child.** Its footprint `(190..208, −100..−66)` lies inside the fill; with `builtAt` → `"fair"` there, `onIndustrial` (`hinterland.ts:34`) fails and `pier()` returns early (measured by prototype: 16 solids, the crane light and the lamp go; `portfolio-accents.test.ts` rule 2 drops from 31 to 29 cyan dots). #509 D8 moves it to (247, −224) in child 4 (#513). The count is rewritten to 29 with the reason in a comment.
- **A5. Flat fill cells.** A vertex gets the small jitter (`JITTER.asphalt`, 0.1) and base z 0 when any of the four cells around it has its center in the fill (the cells are classified by their center). Otherwise a sand cell at the fill's edge would slope down to water at −1, which the existing bleed test «the fair is flat sand in the north bleed» rejects (seen in the prototype). Seam vertices keep `contentBaseZ` (both grids must agree there). Same reasoning as the `inFairBox` row (`terrain.ts:164-169`).
- **A6. Flaky timeouts under load.** In a full parallel run `src/city/lights.test.ts` and `src/scenes/city.test.ts` timed out on this host with the prototype; both pass alone. They do not touch this diff. A full run that fails only there is re-run once; the stage comment records it.
- **A7. Ferry frame heading.** The `sea.ferry` layer still passes no `heading` (`sea-animator.test.ts` checks `undefined`); only `alpha` is added.

## Review Focus

1. A single big tick that crosses several phases (pause → out → offscreen → back) must land where many small ticks land → chunking test in Task 4.
2. The seam `y = WORLD.y0 = −60` cuts the fill: a point just north (bleed classifier) and just south (content classifier) must both be dry → Task 1 test at (250, −61) and (250, −59).
3. Reduced motion: the launch sits at the pier with alpha 1, the layers carry alpha 1, ticks mark nothing → Task 4 test.
4. `depthAt` over the fill is 0 while the route keeps `depthAt ≥ 6` everywhere → Task 1 and Task 4 tests.
5. A launch offscreen must not leave lights (accents keep their own alpha, the empty frame is what hides them) → Task 4 asserts `lights: []` offscreen.

---

### Task 1: the fill is fair land

**Files:**
- Modify: `src/map/geo.ts` (after `pointInPolygon`), `src/scenes/sprawl-grid.ts:37,64`, `src/scenes/terrain-classify.ts:22-29`
- Modify: `src/scenes/portfolio-accents.test.ts:56` (A4)
- Create: `src/scenes/fair-fill.test.ts`

**Interfaces:**
- Produces: `FAIR_FILL: readonly Readonly<Vec2>[]` (or `{ x: number; y: number }`, `geo.ts` has no geometry import) and `inFairFill(x: number, y: number): boolean` in `src/map/geo.ts`.

- [ ] **Step 1: Write the failing tests** in `src/scenes/fair-fill.test.ts`, `describe("fair fill (#512)")`:
  - `FAIR_FILL` toEqual the exact list.
  - `isWaterAt` false at (250, −80), (265, −60), (200, −50), (250, −61), (250, −59); true at (280, −84), (275, −110), (230, −30).
  - `bleedTerrainAt(250, −80) === "fair"`; `shipyardTerrainAt(200, −50) === "east"`; `fairAt(250, −80)` and `fairAt(230, −50)` true; `builtAt(230, −50) === "fair"`.
  - `depthAt` is 0 at (250, −80), (265, −60), (200, −50).
- [ ] **Step 2:** `npx vitest run src/scenes/fair-fill.test.ts` → FAIL (`inFairFill`/`FAIR_FILL` missing).
- [ ] **Step 3: Implement.** `inFairFill` = `pointInPolygon` over the flattened polygon (flatten once at module level). `bayWater` gains `&& !inFairFill(x, y)`; `builtAt` returns `"fair"` on its first line when `inFairFill`; `shipyardTerrainAt` returns `"east"` when `inFairFill`, right before the channel test. Doc comments name #512 and the spec §3.
- [ ] **Step 4:** rewrite `portfolio-accents.test.ts` rule 2 to 29 with a comment (A4).
- [ ] **Step 5:** `npx vitest run src/scenes/fair-fill.test.ts src/scenes/portfolio-accents.test.ts src/scenes/sprawl-grid.test.ts src/scenes/hinterland.test.ts` → PASS.
- [ ] **Step 6: Commit** `feat(#512): the waterfront fill is fair land`.

### Task 2: flat sand over the fill

**Files:**
- Modify: `src/scenes/terrain.ts` (`buildBleed` vertex loop, `buildTerrain` vertex loop)
- Test: `src/scenes/terrain.test.ts` (next to «the fair is flat sand in the north bleed»)

**Interfaces:**
- Consumes: `inFairFill` (Task 1).

- [ ] **Step 1: Write the failing test** «the fill is flat sand in the content and the bleed (#512)»: over `buildTerrain(createRng(7))`, every triangle of the content `east` ground and of the bleed `sand` whose centroid is `inFairFill` has every vertex with `|z| ≤ 0.1`; at least 20 such triangles in the content and 5 in the bleed.
- [ ] **Step 2:** run it → FAIL (content `east` jitter 0.5 and edge vertices at −1).
- [ ] **Step 3: Implement** (A5): a helper `fillVertex(x, y, cell)` = any of the four cell centers `(x ± cell/2, y ± cell/2)` is `inFairFill`. Content loop: non-seam fill vertices → `0 + r · JITTER.asphalt`. Bleed loop: same check next to the `inFairBox` one. The rng is drawn exactly as before (one `rng.next()` per vertex).
- [ ] **Step 4:** `npx vitest run src/scenes/terrain.test.ts` → PASS (including «the fair is flat sand in the north bleed» and the seam test).
- [ ] **Step 5: Commit** `feat(#512): flat sand over the fill`.

### Task 3: the quay wall starts at the fill's south edge

**Files:**
- Modify: `src/scenes/shipyard.ts:59-63`
- Test: `src/scenes/shipyard.test.ts`
- Modify: `src/scenes/__snapshots__/seed-isolation.test.ts.snap` (re-recorded)

**Interfaces:**
- Produces: `export const QUAY_Y0 = -40` in `src/scenes/shipyard.ts`.

- [ ] **Step 1: Write the failing test** «the quay wall starts at QUAY_Y0, south of the fill (#512)»: in `world(7).shipyard.solids`, the solids whose bounds lie within `x ∈ [QUAY_X − 0.5, QUAY_X + QUAY_W + 0.5]` and `y < 0` all have `bounds.min.y ≥ −40.5`; one of them (the wall) has `min.y === QUAY_Y0` and `max.y === BOTTOM`; a steel cylinder (bollard) is centered at y −34 and none at y < −34.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3: Implement:** wall prism from `QUAY_Y0` (depth `BOTTOM − QUAY_Y0`), bollards `for (let y = QUAY_Y0 + 6; …)`.
- [ ] **Step 4:** `npx vitest run src/scenes/shipyard.test.ts src/scenes/seed-isolation.test.ts` → shipyard PASS; if the snapshot fails, re-record it with `npx vitest run src/scenes/seed-isolation.test.ts -u` (changed digests: shipyard by the quay, hinterland by the bulk pier of A4, nothing else; check the diff of the `.snap` names only those scenes).
- [ ] **Step 5: Commit** `feat(#512): the quay wall starts at QUAY_Y0 = −40` with the body «seed-isolation snapshot re-recorded: shipyard (quay from −40) and hinterland (bulk pier on the fill, #509 D8 moves it in #513)».

### Task 4: the launch's new route and cycle

**Files:**
- Modify: `src/scenes/sea-anim.ts:55-82` (route, constants, comments), `:138-150`, `:207-221`
- Modify: `src/scenes/sea-animator.ts:12-15`
- Modify: `docs/adr/0001-veil-lights-follow-their-position.md` (dated note)
- Test: `src/scenes/sea-anim.test.ts` (describes «fair launch» and «fair launch tick chunking»), `src/scenes/sea-animator.test.ts` (zone test, new alpha test)

**Interfaces:**
- Produces, in `src/scenes/sea-anim.ts`:
  - `FERRY_ROUTE` (above), `FERRY_OFF_MS = 15000`, `FERRY_CYCLE_MS: number`.
  - `type FerryLeg = "pier" | "out" | "offscreen" | "back"`; `interface FerryState { leg: FerryLeg; dist: number; heading: number; alpha: number }` (`dist` = distance from `FERRY_ROUTE[0]` along the route, on both legs).
  - `ferryAt(ms: number): FerryState`, `ms` taken modulo `FERRY_CYCLE_MS`. Phases in order: `pier` `[0, PAUSE)` dist 0, alpha 1; `out` dist `= v·t`, alpha `min(1, (L − dist)/FADE_U)`; `offscreen` `FERRY_OFF_MS`, dist L, alpha 0; `back` dist `= L − v·t`, heading = route heading + π, alpha `min(1, (L − dist)/FADE_U)`.
  - `SeaAnim.ferry()` returns `{ solids: [], lights: [], wake: [], alpha: 0 }` offscreen, else the launch at `route.at(dist)` with `ferryAt`'s heading and alpha. `SeaChanges.ferry` is true on the first advancing tick or when leg, dist or heading change (pause and offscreen ticks mark nothing; transitions mark).
  - The three `sea.ferry*` layers carry `alpha: f.alpha`; `sea.ferryLights` keeps `zone: "portfolio"`.

- [ ] **Step 1: Rewrite the tests** of `describe("fair launch")` (issue item 6):
  - `FERRY_ROUTE` toEqual the exact list; `polyline(FERRY_ROUTE).length` within 353 ± 1.
  - the mooring (298, −100): `isWaterAt` true, `depthAt > 0`, `worldZoneAt === "portfolio"`; `inCoverQuad(644.1, −35.2)` false.
  - `ferryAt(0)`: leg `pier`, alpha 1; a fresh `createSeaAnim` `.ferry()` has its hull at (298, −100), alpha 1.
  - `ferryAt(PAUSE + LEG/2)` (`LEG = L / FERRY_SPEED · 1000`): leg `out`, its point `x ∈ (420, 644.1)` (between vertices 1 and 2).
  - `ferryAt(PAUSE + LEG − 1)`: alpha < 0.01; alpha at `dist = L − FADE_U/2` is 0.5 (linear).
  - for `ms` in the offscreen window: leg `offscreen`, alpha 0, and `anim.ferry()` after ticking there is `{ solids: [], lights: [], wake: [], alpha: 0 }`.
  - back leg: for several `d` on each leg, the heading of `ferryAt` at back-dist `d` is the out heading at `d` + π (mod 2π); alpha at back-dist `L − FADE_U/2` is 0.5 and at the start of back is 0.
  - period: `|FERRY_CYCLE_MS − (FERRY_PAUSE_MS + 2 · (353 / 3) · 1000 + FERRY_OFF_MS)| < 1000` with the comment «one pause per cycle, at the pier (#512)»; `ferryAt(ms + FERRY_CYCLE_MS)` equals `ferryAt(ms)`.
  - kept: every 2 u of the route has `depthAt ≥ 6`, and «never behind a static solid» (the existing loop over `world(7)` statics).
- [ ] **Step 2: Rewrite `describe("fair launch tick chunking")`:** one tick of T vs 100 ms chunks gives the same `anim.ferry()` (compare with `toEqual`/close hull, empty frames equal) for T ∈ {5000, 60000, 130000, 600000}; the leftover of the pause is spent moving (kept); ticks inside the offscreen window return `ferry: false`, the out→offscreen and offscreen→back transitions return `ferry: true`; the NaN/Infinity tests kept. Drop «the leftover at an end comes off the next pause» (no far-end pause any more).
- [ ] **Step 3: Rewrite the zone test** in `sea-animator.test.ts` as «the launch's lights declare portfolio for the whole cycle although its route reaches Blog waters (ADR 0001)»: `worldZoneAt(298, −100) === "portfolio"`; over 600 ticks of 500 ms the declared zone set of `sea.ferryLights` is `["portfolio"]` while `accentZone` of its lights includes `"blog"`; ships stay `blog`. New test «the launch layers forward its alpha»: after ticking into the out leg's fade, `sea.ferry`, `sea.ferryWake` and `sea.ferryLights` have `alpha` equal to `createSeaAnim(...).ferry().alpha` at the same time and strictly between 0 and 1; with reduced motion all three carry alpha 1.
- [ ] **Step 4:** `npx vitest run src/scenes/sea-anim.test.ts src/scenes/sea-animator.test.ts` → FAIL.
- [ ] **Step 5: Implement** the interfaces above. Rewrite the comment block above `FERRY_ROUTE` (the controller rulings of the old route) into a short one: mooring by the fair's pier (spec §5, moves with the pier in a later child), leaves to the lower right outside the ships' return lane, fade outside the cover, single pause.
- [ ] **Step 6: ADR 0001:** a `## Note (2026-12, #512)` section: the launch leaves the fair's pier toward the lower-right edge and half its route is Blog water; it keeps `"portfolio"` because a ship keeps one zone for its whole cycle and the launch is the fair's boat.
- [ ] **Step 7:** run the two files → PASS; `npm run typecheck` → clean.
- [ ] **Step 8: Commit** `feat(#512): the launch leaves the fair pier and fades off screen`.

### Task 5: capture and full suite

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/relleno.png`

- [ ] **Step 1:** dev server `npm run dev -- --host --port 5173 --strictPort` (check 5173 is free first); `agent-browser set viewport 1600 900 2`; open `http://localhost:5173/lab/world.html?speed=0&bloom=on`, wait for `[lab] first draw`, press `1`, wait 3 s, screenshot to the path above. Open the PNG and check the sand of the fill between the quay (x 198) and the bay.
- [ ] **Step 2:** `npm test` and `npm run typecheck` → green (A6 for the two load timeouts).
- [ ] **Step 3: Commit** `docs(#512): capture of the fill`.

## Acceptance criteria → where

- `inFairFill` exact polygon, `isWaterAt(250, −80)` false, `isWaterAt(280, −84)` true, `depthAt` 0 on the fill → Task 1.
- No `quay()` solid with `y < −40.5` → Task 3.
- Launch cycle, alpha and empty frame, exact `FERRY_ROUTE` → Task 4.
- `sea.ferryLights` declares `portfolio`, ADR note → Task 4.
- `relleno.png` → Task 5.
- `npm test`, `npm run typecheck`, English → every task, Task 5.
