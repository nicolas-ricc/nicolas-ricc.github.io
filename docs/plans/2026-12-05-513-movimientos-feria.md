# #513 Fair to the centre (#509) · 4/11: zone moves, the fair translated and its entrance — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the fair by (16, 126) onto `x 100..296, y −186..−42`, place its shore pieces from a new land edge `fairShoreX` so nothing lands in water, keep everything static out of the Ferris wheel's way, build the new entrance and plaza, and move the four neighbours (tank yard, material yard, hinterland hall and trucks, workshops) so no zone overlaps another.

**Architecture:** `sprawl-grid.ts` gains `fairShoreX(y)` and the new `FAIR`; `fairAt` and `shipyardTerrainAt` learn the fair's strip inside the content (x 100..`QUAY_X`, y −60..−42). `fair.ts` keeps orchestrating; its shared helpers move to `fair-kit.ts` (with `WHEEL_FRONT`). Every position constant of `fair.ts` is translated; the shore-following pieces read `fairShoreX` instead of `bayShoreX`. The neighbours move by editing their constants in `hinterland.ts`, `shipyard-fill.ts`, `shipyard.ts` and `factory.ts`.

**Tech Stack:** TypeScript, Vitest, PixiJS v8 (lab captures only), `agent-browser`.

**Spec:** issue #513 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §2, plan comment of #509 (D1, D2, D4, D5, D8, D9, D10, D11). The prototype measured below is `.scratch/proto-513.diff` (local, not committed): a reference, not code to paste.

## Global Constraints

- `FAIR = { x0: 100, y0: -186, y1: -42 }`; `PIER = { x0: 247, y: -120, d: 10, len: 46 }`; `WHEEL = { x: 232, y: -78, r: 20, hub: 23, sides: 20 }`; `WHEEL_FRONT = { x0: 246, y0: -108, x1: 280, y1: -64 }` exported from `fair-kit.ts`; `GATE_SIGN = { x0: 147.5, x1: 154.5, y: -41.98, z0: 6.1, z1: 7 }`.
- `fairShoreX(y)`: for `y ∈ [−120, −40]`, linear interpolation over the chain (250,−120), (262,−110), (272,−98), (274,−84), (272,−66), (262,−54), (240,−44), (196,−40); outside, `bayShoreX(y)`.
- Translation (16, 126), exact: `COASTER` x 110..172, y −100..−70; `DROP (166, −138)`; `CAROUSEL (194, −86)`; `ARCADE (112, −66)`; `BUMPER (146, −68)`; `GHOST (114, −132)`; `MIRRORS (140, −132)`; `SLIDE (134, −166)`; `FLUME (176, −170)` (and the private `FLUME_LIFT_X1` 188); `FOOD_COURT` x 116..176, y −50..−44 (trucks, tables, chairs and poles +16/+126); `BOOTH_ROW` y −168..−84 step 6; boardwalk from y −174 in steps of 18 while `y + 18 ≤ −42`; umbrellas `rng.int(−172, −50)` (the flume escape y −291.4 → −165.4); boats at `−158 + 28k`. Each piece keeps its rng draws and its emission order.
- Entrance: `paving` h 0.3 at x 104..198, y −42..−18 and x 160..198, y −18..−2; `stone` pillars 1.5 × 1.5 × 6 at (147, −43.5) and (154, −43.5); `copper` lintel at (146.75, −43.5, z 6), 9 × 1.5 × 1; marquee bulbs at y −41.96, z 7.6; `steel` fence 0.3 deep × 1.2 high at y −42.3 from x 104 to 146 and from 155 to 200. The fence along `FAIR.x0` stays (now x 100, same two runs as today: `[FAIR.y0 + 8, −182]` is empty, `[−172, FAIR.y1]`, the gap is where `fairRoad` arrives).
- Neighbours: `TANKS` at y −264/−236, containment wall 106..184 × −276..−224; halls of x 24 and x −50 at y −134 (forklifts at −132, A17); trucks at x 40/54/70 and the lamp (60, −92) removed; `pier()` at (247, −224); `YARD_X.x1 = 96`; `fairRoad` to x 100 with guard `ok(0, ROAD_Y − 4, 99.9, 7)`; 8 pylons built. `YARD = { x0: 0, y0: -119, x1: 88, y1: -96 }`, rails at −119.5/−95.5, gantry at x 45 (trolley 44.5). `materialYard` translated (−104, −60). `workshops` at y −17, roof gear at −14 and −7. `street()` starts at y −18. Factory `siding` ends at x 100.
- Caps: `fair.test.ts` raised in (250, 1500], accents ≤ 400; `CAPS.fair = 1500` with the comment `// #509 provisional: the fair grows in detail over the next children; the closing child re-measures (× 1.1)`. `CAPS.hinterland` and `CAPS.shipyard` unchanged (the prototype passed `city-budget.test.ts`).
- Code, comments, test names in English (`src/english.test.ts`); exhibit ids in Spanish. No Pixi in `src/scenes`. `npm test` and `npm run typecheck` green at the end.

## Assumptions (declared)

- **A1. Boardwalk screen rule.** Measured in the prototype: with `WHEEL_FRONT` applied, the boardwalk stretch at y −66 (x ≈ 232.8..240.8, y −66..−48, it does not touch `WHEEL_FRONT`) still puts its railing post (240.4, −63), lamp (233.4, −57) and bench (234.8, −62) in front of the wheel by the test's rule. The issue requires the wheel test to pass with the wheel at (232, −78). So a stretch is also not emitted when any raised piece of it would sit in front of the wheel on screen (`overlaps(screenBounds(wheel), screenBounds(b)) && isBehind(wheel, b)`, the test's own rule). Whole stretch, not single pieces: a plank without its lamp would read as a hole.
- **A2. Skipped umbrella** = the same path as today's `!fairAt` rejection: `continue` before the colour draw (one `rng.int` pair burned, the loop tries again; still ≤ 200 tries for 12).
- **A3. Skipped boat candidate** in `boatAt`: a candidate whose bounds touch `WHEEL_FRONT` is rejected like one that is not on sand; the walk goes on.
- **A4. `fairAt`** = `builtAt(x, y) === "fair"` (bleed box and fill) OR the content strip `x ≥ FAIR.x0 && x < QUAY_X && y ≥ WORLD.y0 && y ≤ FAIR.y1`. `inFairBox` keeps `y < WORLD.y0` (only the bleed). The plaza (y −42..−2) is not fair land: it is paving over the shipyard slab (`shipyardTerrainAt` stays `slab` there).
- **A5. Content terrain.** `shipyardTerrainAt` returns `"east"` (renders sand, A8 of #512) for x 100..<`QUAY_X`, y −60..−42, before the `x < QUAY_X` slab branch. `buildTerrain` gives those vertices `r · JITTER.asphalt` (0.1) like the fill vertices (`fillVertex`), seam vertices (y −60) excepted as today.
- **A6. Hinterland lamps.** "sus faroles" of the three trucks = the lamp at (60, −92) (the one beside them; (−40, −92) stays with the trucks at −30/−16). The entries (100, −150), (130, −66) and (190, −104) now fall on the fair and `onIndustrial` already skips them; they are removed from the list as dead entries (same output).
- **A7. Measured in the prototype** (seed `zoneRng(SEED, "portfolio", 3)`): 541 raised, 123 accents, 105 dots; wet centres only on the pier (deck, 4 piles, 13 posts, pavilion cylinder and cone = 20); 0 plan overlaps with hinterland, shipyard and factory of `world(SEED)`; `world-baseline.test.ts` and `city-budget.test.ts` still green. The test seed (`createRng(7)`) gets its own measured numbers.
- **A8. Intermediate red.** The moves are atomic in the issue (#509: "cada estado intermedio solapa zonas"): between Task 2 and Task 3 the hinterland, shipyard and world tests that pin the old neighbours are red. Task 2 verifies `fair*.test.ts`, `sprawl-grid.test.ts`, `terrain*.test.ts`; Task 3 makes the full suite green except the exhibits and the snapshot (Task 4).
- **A9. Exhibit `h`.** Smallest integer that passes `exhibits.test.ts` framing; measured with the test, written in each exhibit's comment.
- **A10. Glossaries.** `docs/context/portfolio.md` and `README.md` carry no fair coordinates; #509 leaves glossary and README to #520. Spec coordinates are not edited.

- **A11. Measured literals.** Tests whose expected value is a count (stretches, dots, booth slots, boats, lamps) or a pinned position are written first with their structural assertions (they fail on the old code because of the moved constants); the literal is then set to the value measured after Green, with a `// measured #513: …` comment. The prototype numbers in A7 are a sanity check, not the source.
- **A12. Boats.** Measured on the prototype over the 42 seeds of the boats test: minimum 2 boats (seed 7: 4, site: 3), 12 umbrellas on every seed. The issue says the boats whose box touches `WHEEL_FRONT` are not emitted, so fewer than four is the issue's outcome; A3's walk keeps as many as fit. The «four» test is rewritten (see Task 2).
- **A13. Neighbours against each other.** The fair-vs-neighbours test is the issue's; Task 3 adds one more (material yard vs hinterland/factory) because the yard lands on old hinterland ground. `world.test.ts` «the shipyard in the north band does not touch the siding, the wagons, the locomotive or the tower crane (#247)» already guards part of it.
- **A14. Intermediate commits.** Tasks 2 and 3 are committed separately for review; the branch is squash-merged into `feature/509-feria-centro`, so only the merged state must be green (A8).
- **A15. fairShoreX ends.** `bayShoreX(-120) = 250` (continuous); `bayShoreX(-40) = 208` vs the chain's 196 (a 12 u step at y −40, outside `FAIR`, whose south edge is −42: no fair piece reads it). The chain is the issue's literal list; `FAIR_FILL` in `geo.ts` holds the same points: a test asserts `fairShoreX` equals the x of each `FAIR_FILL` vertex east of x 196 at its y, so they cannot drift apart.
- **A17. Both hinterland halls move 4 u north.** Found writing the evals: the translated sheet stacks of `materialYard` at (0..10.4, −118..−115.6) overlap the west hall (x −50..10, y −130..−116). The spec moves only the x 24 hall; the x −50 hall goes to y −134 too (forklift −132), so the pair stays aligned and the zones do not overlap (#509 criterion «sin solapes con otras zonas»). Rejected: shrinking or shifting the yard (the spec fixes it at x 0..94).
- **A16. Measured counts for caps** (prototype, `world(SEED)`): hinterland 454 solids (snapshot before: 434; `CAPS.hinterland` 500), shipyard 684 (unchanged, cap 800), fair 541 raised of 543 (cap 1500). No cap other than the fair's changes.

## Review Focus

1. Other seeds: an umbrella, booth or boat drawn in front of the wheel or in the water for a seed other than 7 → Task 2 runs the wheel rule and the water rule over seeds 7, the site's and 8.
2. The seam y = −60: a fair point just north (bleed) and just south (content strip) must both be `fairAt` and flat sand → Task 2 tests at (150, −61) and (150, −59).
3. `fairShoreX` continuity: equal to the chain's vertices at their y, equal to `bayShoreX` just outside [−120, −40] → Task 2 test.
4. The animated layers (`coasterAt`, `flumeAt`, `wheelSolid`, `dropSolids`, `neon`) follow the translation: the train, logs and gondola sit on the moved structures → Task 2 rewrites `fair-anim.test.ts` with translated literals.
5. Lights: `portfolio-lights.ts` still finds the two workshops (by measure) and lights their windows at the new y → Task 3 test.

---

### Task 1: fair kit

**Files:**
- Create: `src/scenes/fair-kit.ts`
- Modify: `src/scenes/fair.ts:55-70,405-410`
- Test: `src/scenes/fair-kit.test.ts`

**Interfaces:**
- Produces (from `fair-kit.ts`): `prism`, `cyl`, `cone`, `dot`, `sign`, `rotBox`, `onFair`, `onSand`, `touch`, `WATER_Z`, `FAIR_MATS`, with today's signatures; exported. `fair.ts` re-exports `FAIR_MATS` (`export { FAIR_MATS } from "./fair-kit"`).

- [ ] **Step 1:** test `fair-kit.test.ts` › "the kit builds the same solids fair.ts used": `prism(1, 2, 3, 4, 5, 6, "deck")` equals `{ kind: "prism", at: {x:1,y:2,z:3}, w: 4, d: 5, h: 6, mat: "deck" }`; `rotBox(0, 0, 2, 1, 0, 0, 1, "rail").footprint` equals the four corners ±1, ±0.5; `touch` is strict (shared edge → false); `FAIR_MATS` from `./fair` is the same array as from `./fair-kit`. Run, see it fail (module missing).
- [ ] **Step 2:** move the helpers, `import` them in `fair.ts`. No behaviour change.
- [ ] **Step 3:** `npx vitest run src/scenes/fair src/scenes/seed-isolation.test.ts src/lab` → all green, snapshot untouched. `npm run typecheck` green.
- [ ] **Step 4:** commit `refactor(#513): fair helpers to fair-kit.ts`.

### Task 2: the fair on its new land

**Files:**
- Modify: `src/scenes/sprawl-grid.ts` (`FAIR`, new `fairShoreX`, `fairAt`, docs of `inFairBox`/`FAIR`), `src/scenes/terrain-classify.ts` (`shipyardTerrainAt`), `src/scenes/terrain.ts` (`buildTerrain` vertex loop)
- Modify: `src/scenes/fair.ts` (every position constant, `bayShoreX` → `fairShoreX`, `pier()` from `PIER.x0`, `gate()` → entrance, `WHEEL_FRONT` filters, A1), `src/scenes/fair-kit.ts` (`WHEEL_FRONT`)
- Test: `src/scenes/fair.test.ts`, `src/scenes/fair-anim.test.ts`, `src/scenes/sprawl-grid.test.ts`, `src/scenes/terrain.test.ts`, `src/scenes/fair-fill.test.ts` if it pins old values

**Interfaces:**
- Consumes: Task 1's kit.
- Produces: `fairShoreX(y: number): number` and `FAIR` in `sprawl-grid.ts`; `WHEEL_FRONT` in `fair-kit.ts`; `PIER.x0`; the constants of Global Constraints.

- [ ] **Step 1: failing tests** (in the files above; names in English):
  - sprawl-grid › "fairShoreX: the fill's east chain in y −120..−40, bayShoreX outside": equals 250, 262, 272, 274, 272, 262, 240, 196 at y −120, −110, −98, −84, −66, −54, −44, −40; 273 at y −91; `bayShoreX(-121)` at −121 and `bayShoreX(-39)` at −39. Equals `FAIR_FILL[i].x` at `FAIR_FILL[i].y` for every vertex with x > 196 or y = −40 (A15). `FAIR` toEqual `{ x0: 100, y0: -186, y1: -42 }`.
  - sprawl-grid › "fairAt: bleed box, content strip, fill": true at (150, −61), (150, −59), (110, −43), (250, −80), (235, −50) (fill, x ≥ `QUAY_X` 198), (120, −180); false at (99, −100), (150, −41), (150, −187), (300, −100).
  - terrain › "the fair's content strip is flat sand": `terrainAt(150, -50)` and `terrainAt(235, -50)` are `"east"`; every content vertex with x in [102, 192], y in (−60, −42] has |z| ≤ 0.1.
  - fair › "the fair moved by (16, 126)": `WHEEL`, `PIER`, `COASTER`, `DROP`, `CAROUSEL`, `ARCADE`, `BUMPER`, `GHOST`, `MIRRORS`, `SLIDE` (x, y), `FLUME` (x0, y), `FOOD_COURT`, `BOOTH_ROW`, `WHEEL_FRONT` equal the Global Constraints values.
  - fair › "no solid centre in water except the pier, its piles and posts, the pavilion and the flume drop" (new, issue item 8): over seeds `createRng(7)`, `zoneRng(SEED, "portfolio", 3)`, `createRng(8)`, `isWaterAt(cx, cy)` is false unless the bounds lie in x `PIER.x0 .. PIER.x0 + PIER.len + 0.5`, y `PIER.y − 0.5 .. PIER.y + PIER.d + 1`, or are the flume drop ramp (`deck`, `min.z ≤ 0.2`, `min.x ≥ FLUME_DROP_X0 − 0.01`).
  - fair › wheel test rewritten: same rule (`overlaps` screen + `isBehind`), skipping `isFlat` solids, over the three seeds; `WHEEL.x + WHEEL.r·√½ + 6 < fairShoreX(WHEEL.y) − 16`; no booth slot, umbrella, boat or plank stretch box touches `WHEEL_FRONT`.
  - fair › entrance: the two `stone` pillars at (147, −43.5) and (154, −43.5); copper lintel at (146.75, −43.5, 6) 9 × 1.5 × 1; the two `paving` h 0.3 slabs with the boxes above; the two `steel` fence runs at y −42.3 (x 104..146, 155..200); `neon.marquee` x = 147.5 + k (k 0..7), y −41.96 (issue: «bombitas del marquee en y −41.96», i.e. `GATE_SIGN.y + 0.02`, in front of the south-facing sign), z 7.6.
  - Rewrite every test pinning `bayShoreX`, `FAIR.y0 −312`, the gate at x 86/93 or old coordinates (list from the prototype run: «is deterministic…» footprint now admits the plaza box x 104..198, y −42..−2; «boardwalk…» stretch count and dot count = measured, with a comment `// measured #513: …`; «all the fair's ground is sand» at translated points; «neon»; «stranded beach boats»: «there are four» becomes «at most four (A12), each entirely on the fair's sand, clear of every other solid and of `WHEEL_FRONT`», the 42 seeds kept, with the measured minimum in a comment; «each boat stays near its spot» uses `−158 + 28k` and pins seed 7's boats re-measured; ghost train, mirror house, slide (footprint x 124..144, y −184..−146), flume, booth row (slot count = measured, y from −168), food court; `fair-anim.test.ts` literals translated; `terrain.test.ts` «the fair is flat sand in the north bleed» and «bleed: built land…» sample points translated; `sprawl-grid.test.ts` «builtAt…» points translated).
  - Run `npx vitest run src/scenes/fair src/scenes/sprawl-grid.test.ts src/scenes/terrain` → the new tests fail.
- [ ] **Step 2:** implement in `sprawl-grid.ts`, `terrain-classify.ts`, `terrain.ts` (A4, A5).
- [ ] **Step 3:** implement in `fair.ts`: translate constants; `bayShoreX` → `fairShoreX` everywhere in `fair.ts`; `pier()` starts at `PIER.x0`; boardwalk loop and the booth row's `onWalk` loop read `y + 18 <= FAIR.y1` from −174 (the flume's `walkY` too); `WHEEL_FRONT` filters on plank stretches, booth slots, umbrellas (A2), boat candidates (A3); A1 screen rule on stretches; `gate()` → the entrance of Global Constraints (keep the fence along `FAIR.x0`). The file doc mentions the move (#513).
- [ ] **Step 4:** `npx vitest run src/scenes/fair src/scenes/sprawl-grid.test.ts src/scenes/terrain src/scenes/fair-fill.test.ts` green; `npm run typecheck` green.
- [ ] **Step 5:** commit `feat(#513): the fair on its new land, translated (16, 126), with its entrance`.

### Task 3: the neighbours move

**Files:**
- Modify: `src/scenes/hinterland.ts`, `src/scenes/shipyard-fill.ts`, `src/scenes/shipyard.ts` (`materialYard`, `workshops`, `street`), `src/scenes/factory.ts` (`siding`)
- Test: `src/scenes/hinterland.test.ts`, `src/scenes/shipyard.test.ts`, `src/scenes/shipyard-fill.test.ts`, `src/scenes/seam-90.test.ts`, `src/scenes/world.test.ts`, `src/scenes/portfolio-accents.test.ts`, `src/scenes/lamps-out.test.ts`, `src/scenes/portfolio-lights.test.ts`, `src/scenes/fair.test.ts` (overlap test), `src/scenes/city-budget.test.ts`, `src/scenes/factory.test.ts` if it pins x 110

**Interfaces:**
- Consumes: `FAIR`, `fairAt` (Task 2).
- Produces: `TANKS`, `YARD_X`, `YARD` new values; `PYLON_N` pylons all built.

- [ ] **Step 1: failing tests:**
  - fair › "no fair solid overlaps in plan a hinterland, shipyard or factory solid of world(SEED)" (issue item 8): strict `touch` of `bounds` between `world(SEED).fair.solids` and each of the three scenes' `solids`; zero hits.
  - shipyard-fill › "the moved material yard touches no hinterland or factory solid of world(SEED)" (A13): every shipyard solid with `max.y < -60` (the yard, its gantry, `materialYard`) against `world(SEED).hinterland.solids` and `.factory.solids`, strict `touch`, zero hits.
  - hinterland: `TANKS` y −264/−236; the containment strip path (106..184 × −276..−224); the x 24 hall at y −134 and its forklift at −132; exactly 2 trucks at y −104 (x −30, −16); the bulk pier slab at (247, −224) 18 × 34; `YARD_X.x1` 96 and no `rail` strip past x 96; the road strip from x 0 to 100; `PYLON_N` pylons (replaces `PYLON_N − 2`, and the cable count follows).
  - shipyard-fill: `YARD` toEqual `{ x0: 0, y0: -119, x1: 88, y1: -96 }`; rails at y −119.5 and −95.5; legs at x 45; trolley at 44.5.
  - shipyard: workshops at y −17 with roof gear at −14 and −7; `materialYard` pieces translated (−104, −60) (rewrite «material yard … moved (+94, −64)»); street strip from y −18; area and north-band bounds now admit the yard (x 0..92, y −120..−94) and say why; «no shipyard rail west of 96» (here and in `seam-90.test.ts`) excludes the yard gantry rails at y −119.5/−95.5.
  - factory: siding strips end at x 100.
  - portfolio-lights: the two workshop owners (24 × 14 × 7 `step`) are found with `at.y === -17`.
  - Counts that move with the lamps (portfolio-accents rule 2, lamps-out) rewritten to measured with a `#513` note.
  - `city-budget.test.ts`: `CAPS.fair = 1500` with the comment of Global Constraints; `fair.test.ts` budget test (250, 1500] and ≤ 400 with the measured numbers in its comment.
- [ ] **Step 2:** implement the Global Constraints neighbour moves (A6 for the lamps).
- [ ] **Step 3:** `npx vitest run src/scenes` green except `seed-isolation` (Task 4); `npm run typecheck` green.
- [ ] **Step 4:** commit `feat(#513): tank yard, material yard, hall, workshops and siding make room for the fair`.

### Task 4: exhibits and snapshot

**Files:**
- Modify: `src/lab/exhibits.ts` (fair group, `muelle` from `PIER.x0`, the four #327 boxes), `src/lab/exhibits.test.ts`, `src/scenes/__snapshots__/seed-isolation.test.ts.snap`
- Test: `src/lab/exhibits.test.ts`, `src/lab/no-dots.test.ts`, `src/lab/lamps-out.test.ts`

**Interfaces:**
- Consumes: the constants of Task 2.

- [ ] **Step 1:** in `exhibits.test.ts` pin `tren-fantasma {112,−134,136,−118}`, `casa-espejos {138,−134,158,−118}`, `tobogan {127,−173,141,−159}`, `tronco-acuatico {174,−174,242,−164}`, `muelle` x0 `247 − M`, x1 `247 + 46 + M`. Run, see them fail.
- [ ] **Step 2:** update the boxes (+16/+126; the constant-derived ones follow by themselves), re-measure each fair `h` (A9) and the `tanques` / `alta-tension` `h` if framing asks; refresh their comments.
- [ ] **Step 3:** `npx vitest run src/lab` green, then `npx vitest run src/scenes/seed-isolation.test.ts -u` and check the diff only touches fair / hinterland / shipyard / factory digests.
- [ ] **Step 4:** `npm test` and `npm run typecheck` green.
- [ ] **Step 5:** commit `test(#513): exhibits follow the fair; re-record seed-isolation (the fair and three neighbours moved)` (the body says which digests changed and why).

### Task 5: captures (controller, agent-browser)

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/movimiento.png`, `noria.png`, `muelle.png`

- [ ] **Step 1:** dev server `npm run dev -- --host --port 5173`; `lab/world.html?speed=0`, key `1`, screenshot → `movimiento.png` (fair between factory and river, plaza facing the street, tanks to the north).
- [ ] **Step 2:** `lab/storybook.html#<id>` for the 11 fair exhibits: each opens and shows its attraction (non-empty canvas, no console error); save `#noria` and `#muelle`.
- [ ] **Step 3:** commit `docs(#513): captures of the move and of the wheel and pier exhibits`.

## Grilling

- Rounds: 1 (griller model: fable). Questions: 20.
- Sources: ISSUE 9 (items 1–9 and the acceptance criteria of #513 map Task 1 → item 1, Task 2 → items 2–5 and 8, Task 3 → items 6, 8, 9 and the criteria «vías hasta x 96, fairRoad hasta x 100, 8 pilones, siding hasta x 100, street desde y −18», Task 4 → items 7, 9, Task 5 → the two capture criteria; fence and gate numbers, marquee y −41.96, water rule by centre with the pier/pavilion/flume exemptions, `WHEEL_FRONT` dropping stretches/booths/umbrellas/boats, `PIER.x0` 247 «la punta en 293 cae sobre la bahía natural», caps 1500/400), CODE 8 (`geo.ts:172` `QUAY_X = 198`; `sprawl-grid.ts` `builtAt` returns `"fair"` on `inFairFill` first; `terrain-classify.ts` `shipyardTerrainAt` returns `"east"` on the fill before the channel; `terrain.ts:222-225` one rng draw per vertex before the fill branch; `fair.ts:337` booth types drawn per slot, so a dropped slot draws nothing; `world.ts:74` the fair takes `zoneRng(seed, "portfolio", 3)`; `seed-isolation.test.ts:14` digests only shipyard, factory, fair, hinterland, sea; `lab/world.ts:12` key `1` = portfolio frame), DOC 2 (CLAUDE.md: viewport 1600 × 900 × 2 and the PixiJS hook for captures; #509 plan comment: «Cierre: … README y glosarios» go to #520), NO SOURCE 6 → technical assumptions A11–A16 (and A1 kept: the issue fixes `WHEEL_FRONT`'s value, so it is not widened to y −48).
- Plan changes: marquee y −41.96 (was wrong), fill samples at x ≥ `QUAY_X`, the boats test rewritten (A12), the material-yard overlap test (A13).
- Spec ambiguities: none. Follow-up issues: none.
