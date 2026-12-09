# #550 The lighthouse on the phone: headland moved south, seawall lengthened — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a portrait phone (360×780, 390×844, 430×932 under `coverView`) the whole lighthouse tower, base to cap, is inside the host with at least 8 px of margin. The headland still rests on the island's east coast, and nothing else in the world regresses.

**Architecture:** The headland is a rigid block (`HEADLAND_SHIFT`, #426). It moves further south (`HEADLAND_SHIFT.y` 172 → 229). The island's straight seawall (`islandEastX` = 344) is extended to a new constant `SEAWALL_END_Y` instead of ending at `WORLD.y1`. The moved headland now crosses `WORLD.y1` (336): its south part, and the lighthouse itself, lie on the bleed. So the bleed learns to draw headland and reef in the 6 u cells of `TIP_BOX`, which grows to hold them.

**Tech Stack:** TypeScript, vitest, agent-browser (screenshots).

**Spec:** issue #550. Context: `CONTEXT.md`, `docs/context/blog.md`, ADR 0003 and ADR 0004, `docs/plans/2026-12-09-548-tres-carteles-telefono.md`.

## Measured facts

Measured on `main` 800fb65 with a prototype (scripts in `.scratch/`, not committed). The first full-suite run used +55 (the issue's number). The 15 failures and the 23 146-triangle count come from that run. The margins, the 2.3 u guard, the per-host lantern margins and the seam check below were re-run at +57, and the affected test files passed except for the pinned values listed in the tasks.

- **Screen geometry.** `project` gives screen x = x − y. A shift of +dy moves the lighthouse dy·scale px to the left. At 360×780 the scale is 1.292.
- **Minimum shift.** For the tower's widest drum (r 3.2) to sit 8 px inside the right edge at 360×780, the shift must be at least +51.1. At 390×844 it is +50.4, and at 430×932 +50.1.
- **Why +57 and not the issue's +55.** With +55 (y 227), the headland's NW vertex (344, 327) sits 1 u from the promenade's SE corner (`PROMENADE`, x 334..344, y 158..326, `src/scenes/city-grid.ts:44`). The world test "#426: … nothing else stands within 2.3 u of it" (`src/scenes/world.test.ts`) then fails on the promenade prism and the parapet (x 334 and 342.5, y 233..326). The smallest shift that clears 2.3 u is +57 (y 229): the north edge (344, 329)–(358, 326) is then 2.9 u from (344, 326). This plan keeps the guard and takes **`HEADLAND_SHIFT.y = 229`**.
- **Margins at +57.** Box of the 17 tower solids (drums, gallery, posts, lantern, cap), projected through `coverView`:
  - 360×780: right margin 13.4 px.
  - 390×844: right margin 14.8 px.
  - 430×932: right margin 16.0 px.
  - The top and bottom margins are all above 150 px.
- **New positions** (old + 57 in y):
  - `LIGHTHOUSE`: (410, 347).
  - `KEEPER`: (386, 337).
  - `HEADLAND`: x 344..414, y 326..363. The base (x = 344) runs from y 329 to y 359.
- **The headland crosses `WORLD.y1` = 336.** Today `bleedTerrainAt` turns anything east of 344 and south of 336 into `sea`, `shore` or `abyss`, so the south half of the headland, the lighthouse rock among it, would be drawn as water. The prototype fix:
  - `BleedTerrain` gains `"headland"` and `"reef"`. `bleedTerrainAt` passes them through from `seaTerrainAt`.
  - Both use the `rock` material.
  - `tipVertexZ` gives headland vertices `headlandZ(x)` plus `JITTER.headland` noise, and reef vertices `BASE_Z.reef` plus `JITTER.reef` noise.
  - `TIP_BOX` grows to `{ x0: 264, y0: 336, x1: 426, y1: 444 }`. Its edges stay on the 18 u bleed grid: x = −402 + 18k, y = −438 + 18k.
  - x1 = 426 holds the reef, which reaches x 420. y1 = 444 holds the new end of the tip.
  - The edge vertices of the box stay water (checked by the existing `TIP_BOX` test in `src/scenes/terrain.test.ts`).
  - The 6 u bleed grid and the content `CELL` grid agree mod 6, so the seam cell x 342..348 exists in both.
- **The seawall.** `islandEastX` is 344 between y 158 and `WORLD.y1`, then a 44 u ellipse (the tip), all water from y 380. **`SEAWALL_END_Y = 393`** (336 + 57: the seawall grows by as much as the headland moved). The tip then runs from 393 to 437, and the minor tip (`bump`, today at y 356 = `WORLD.y1` + 20) goes to `SEAWALL_END_Y + 20`.
  - `islandWestX` on the new stretch: 300.6 at y 336, ~318 at y 390, ~334 at y 435. The island narrows from 43 u to about 26 u at the start of the tip, and no hole opens.
- **Why not move `WORLD.y1`.** It is the south edge of the content grid across the whole width (x −60..570), and many modules read it:
  - `coverQuad` and the camera, `view.ts`.
  - The bleed and `depth-map.ts`.
  - The city plan, sprawl, tech streets, waterfront and hinterland.
  - Moving it would reclassify 54 u of the city's south bleed as content and shift the cover, so every phone measurement of #548 would move. A local constant plus the bleed's fine cells touches only the tip.
- **Prototype test fallout.** The full suite gave 15 failures. All of them come from tests that pin the old coordinates or the old bleed rules, and every one is listed in Task 1 or Task 2 below. Nothing failed in the sign gates (`src/world/signs.test.ts` #548, `src/lab/signs.test.ts` occlusion by the world's solids) or in the lane validator's distances.
  - The sanity point `(380, 288)` inside the headland in `sea-anim.test.ts` must follow the shift.
- **Lantern on every host of `responsive.test.ts` `SIZES` at +57.** Tower box margins (L/R/T/B px), smallest first:
  - 360×780: R 13.
  - 390×844: R 15.
  - 430×932: R 16.
  - 360×740: R 22.
  - 390×750: R 35.
  - Every tablet and desktop host has margins over 120 px. At 1366×657 the margins are L 612, R 739, T 480, B 122.
- **Seam at y 336 at +57.** Across x 342..420, the 14 vertices on y = 336 shared by the content mesh and the bleed have a single z each. `tipVertexZ` returns `contentBaseZ` for any vertex with `inside(x, y)` (y ≤ 336 included, `src/scenes/terrain.ts`, `tipVertexZ`) before the new headland branch.
- **Terrain budget.** The larger `TIP_BOX` adds about 1 050 triangles: 23 146 at +55, against 22 102 on main and a limit of 22 765 (3 %).

## Global Constraints

- The headland moves only through `HEADLAND_SHIFT` (rigid block). `HEADLAND_SHIFT.x` stays 14.
- `WORLD.y1` stays 336.
- `COVER_FOCUS_U`, `PLATFORM_SITES` and the signs do not change. If a #548 criterion breaks, adjust the shift, not the signs (issue #550).
- Tower margin: ≥ 8 px (`M = 8`) at 360×780, 390×844, 430×932.
- Commits are `feat(#550): …` / `test(#550): …` / `docs(#550): …`.

## Review Focus

1. **The lighthouse rock on the bleed is high, not a flat jungle or water patch.** The seam at y 336 must not step: the content vertices and the bleed vertices both use `contentBaseZ` there. Task 2 adds a test that the bleed has rock triangles with z ≥ 4 south of y 336.
2. **Island land that clicks Blog.** The extended seawall shoal and the new land at x < 344, y 336..437, must be Resume (`worldZoneAt`). Task 1 adds a sweep test.
3. **Water between the headland base and the island.** For y in 329..359, the content/bleed cell centred at x 339 must be land, and the one at x 345 must be headland. Task 2 adds this.
4. **Writing's raft on water at the tall site (424, 416).** The reef now reaches y 369. Existing raft-over-water and lane gates cover this; Task 2 runs them.
5. **Wide views.** At 1600×900 the whole headland is inside the host. Task 2 adds a test that every `HEADLAND` vertex projects inside the host at 1366×657, 1600×900 and 1920×1080.

---

### Task 1: The seawall runs to `SEAWALL_END_Y`

**Files:**
- Modify: `src/map/geo.ts` (`islandEastX` and its JSDoc, new `SEAWALL_END_Y`, `TIP_BOX`)
- Test: `src/map/geo.test.ts`, `src/scenes/terrain.test.ts` (classification "bleed: …"), `src/scenes/island-coast.test.ts`

**Interfaces:**
- Produces: `export const SEAWALL_END_Y = 393` in `src/map/geo.ts`, and `TIP_BOX = { x0: 264, y0: 336, x1: 426, y1: 444 }`.

- [ ] **Step 1: Write the failing tests** in `src/map/geo.test.ts` ("island coast"):
  - `for (let y = 158; y <= SEAWALL_END_Y; y += 1) expect(islandEastX(y)).toBe(ZONE_SPLIT_X);`
  - `expect(SEAWALL_END_Y).toBe(393)`
  - `expect(islandEastX(SEAWALL_END_Y + 44)).toBe(-Infinity)`
  - `expect(islandEastX(SEAWALL_END_Y + 22)).toBeGreaterThan(islandWestX(SEAWALL_END_Y + 22))`: the tip is land.
  - Replace `islandEastX(400)` with the above.
  - New test "no land of the island clicks Blog on the new stretch (#550)": for y 336..440 step 1 and x 290..343 step 1, if `!isWaterAt(x, y)` and `!inHeadland(x, y)` then `worldZoneAt(x, y)` is `"cv"`. Put it in `src/scenes/terrain.test.ts`, which already imports both.
- [ ] **Step 2: Run** `npx vitest run src/map/geo.test.ts src/scenes/terrain.test.ts`. Expected: FAIL (`SEAWALL_END_Y` is not exported).
- [ ] **Step 3: Implement.**
  - `islandEastX` returns `ZONE_SPLIT_X` for `158 ≤ y ≤ SEAWALL_END_Y`. Past it, the same ellipse as today with `SEAWALL_END_Y` in place of `WORLD.y1` in all three spots: the start of `s`, the width `estuaryEast(·)`, and the `bump` centre `SEAWALL_END_Y + 20`.
  - Update the JSDoc: the seawall runs between 158 and `SEAWALL_END_Y`, the tip is all water from `SEAWALL_END_Y + 44`, the minor tip is 20 u past the seawall.
  - `TIP_BOX` gets the new values. Its comment keeps "multiples of the bleed grid" and adds "holds the headland and its reef since #550".
- [ ] **Step 4: Fix the pinned values** that the longer seawall changes. Update each one to the new geometry, with a `#550` note where the old comment gave a number.
  - `src/scenes/terrain.test.ts` "bleed: …": the lines at (330, 340), (325, 370), (330, 385), (338, 400) and (346, 400). Re-measure them with `bleedTerrainAt`. Keep one point south of the new tip end (for example (338, 450) → `"river"`).
  - `src/scenes/island-coast.test.ts` budget test: measure the new triangle count n and set the baseline to it. The name becomes "the terrain grows no more than 3 % in polygons (<n> triangles since #550, foam included)". The limit stays `Math.floor(n * 1.03)`.
  - Do this after Task 2 if the count is measured there. The implementer of Task 1 measures with Task 1 alone, and Task 2 re-measures.
  - If the "no straight stretch > 30 u" test fails on x = 342, extend its `promenade` exemption from `y < 330` to `y < SEAWALL_END_Y`, imported. Leave it as is if it passes.
- [ ] **Step 5: Run** `npm test` and `npm run typecheck`. Expected: PASS, except tests that stage 3 wrote for Tasks 2–3, which are still red. The Task 1 state is shippable alone: a longer seawall with nothing on it.
- [ ] **Step 6: Commit** `feat(#550): the seawall runs to SEAWALL_END_Y`.

### Task 2: The headland moves 57 u south and the bleed draws it

**Files:**
- Modify: `src/map/geo.ts` (`HEADLAND_SHIFT`), `src/scenes/terrain-classify.ts` (`BleedTerrain`, `bleedTerrainAt`), `src/scenes/terrain.ts` (`BLEED_MAT`, `landMat`, `tipVertexZ`)
- Test: `src/world/responsive.test.ts` (new tower test), plus the pinned tests listed in Step 4.

**Interfaces:**
- Consumes: `SEAWALL_END_Y`, `TIP_BOX` (Task 1).
- Produces: `HEADLAND_SHIFT = { x: 14, y: 229 }`; `BleedTerrain` includes `"headland" | "reef"`; `LIGHTHOUSE` = (410, 347, 7), derived.

- [ ] **Step 1: Write the failing tests.**
  - `src/world/responsive.test.ts`, new describe "the lighthouse tower fits the phone (#550)", `it.each([[360, 780], [390, 844], [430, 932]])`:
    - Build `sea(createRng(7))`.
    - The tower is the solids whose plan-bounds centre is within 4 u of `LIGHTHOUSE`. Expect exactly 17: 6 drums, the gallery deck, 8 posts, the lantern and the cap (`lighthouse()` in `src/scenes/sea.ts`).
    - Project the 8 corners of each one's `bounds` through `project` and `coverView(w, h)`.
    - Expect min x ≥ 8, max x ≤ w − 8, min y ≥ 8, max y ≤ h − 8.
    - Also project the beam origin `v3(LIGHTHOUSE.x, LIGHTHOUSE.y, LANTERN_Z)` and check the same bounds.
  - Same file: remove the `if (w < 640) return;` early return so the lantern check runs on every host of `SIZES`. Rewrite the `NARROW` JSDoc: since #550 the lantern is required again.
  - Same file, Review Focus 5: `it.each([[1366, 657], [1600, 900], [1920, 1080]])`. Every `HEADLAND` vertex, and every corner of the tower box, projected through `coverView` falls inside [0, w]×[0, h].
  - Same file: the hit test reaches the lighthouse. At 360×780, `pointerToWorld(coverView(w, h), px, py)` at the projected lighthouse base, passed through `worldZoneAt`, gives `"blog"`.
  - `src/scenes/terrain.test.ts`, seam: in `buildTerrain(createRng(7))`, every vertex with y = 336 and 342 ≤ x ≤ 420 has the same z in `ground` and in `bleed`.
  - `src/scenes/terrain.test.ts`, Review Focus 1 and 3:
    - `bleedTerrainAt(LIGHTHOUSE.x, LIGHTHOUSE.y)` is `"headland"`.
    - `bleedTerrainAt(418, LIGHTHOUSE.y)` is `"reef"`.
    - For y 330..358 step 2: `isWaterAt(339, y)` is false and `terrainAt(345, y)` / `bleedTerrainAt(345, y)` (the content classifier for y < 336, the bleed one beyond) is `"headland"`.
    - In `buildTerrain(createRng(7)).bleed`, rock triangles with every vertex z ≥ 4 and y > `WORLD.y1` exist (more than 10).
- [ ] **Step 2: Run** `npx vitest run src/world/responsive.test.ts src/scenes/terrain.test.ts`. Expected: FAIL. The tower is ~52 px past the right edge at 360, and the bleed has no `"headland"` yet.
- [ ] **Step 3: Implement.**
  - `HEADLAND_SHIFT.y = 229`.
  - `BleedTerrain` gains `"headland" | "reef"`. In `bleedTerrainAt`'s `y > WORLD.y1 && x >= ZONE_SPLIT_X` branch, return `t` for `abyss`, `shore`, `headland` and `reef`, and `"sea"` otherwise.
  - In `terrain.ts`:
    - `BLEED_MAT` gains `headland: "rock", reef: "rock"`.
    - `landMat` indexes `BLEED_MAT` for every non-jungle land terrain.
    - `tipVertexZ` gives headland vertices `headlandZ(x) + cellNoise(x, y) * JITTER.headland`, reef vertices `BASE_Z.reef + cellNoise(x, y) * JITTER.reef`, and keeps the rest.
    - Update the `buildBleed` and `TIP_BOX` comments: the box also draws the headland since #550.
  - Fix the comments that quote the old positions:
    - `src/scenes/sea.ts:21` ("y ≈ 290").
    - `src/lab/exhibits.ts:282` ("y ≈ 290").
    - `src/world/view.ts` `COVER_FOCUS_U` JSDoc: since #550 the headland moved 57 u south and the lantern fits on the phones again, 13–16 px from the right edge.
- [ ] **Step 4: Update the tests that pin the old shift.** Each one follows the block: add 57 to the y of each pinned headland point, and keep the intent.
  - `src/map/geo.test.ts`:
    - `HEADLAND_SHIFT` toEqual `{ x: 14, y: 229 }`.
    - The `inHeadland` and `distToHeadland` points, and `worldZoneAt` (410, 290) and (420, 290), get y + 57.
    - The OLD polygon check stays.
  - `src/scenes/sea.test.ts` #426: `LIGHTHOUSE` toEqual `{ x: 410, y: 347, z: 7 }` and `KEEPER` `{ x: 386, y: 337 }`. The base-relative checks stay.
  - `src/scenes/terrain.test.ts`:
    - "sea: point, reef, shore and open sea": (380, 290), (350, 287) and (418, 290) get y + 57. Re-measure (340, 285) → (340, 342), which is now bleed jungle on the island, not the promenade asphalt: assert `bleedTerrainAt(340, 342)` is `"jungle"` and keep a promenade check at (340, 285) → `"asphalt"`.
    - "the point is high…": collect rock from `m.ground` **and** `m.bleed`. The base window becomes `p.x <= 348 && p.y > 325 && p.y < 365`.
    - "the bleed surrounds the content…": the "flat to the south" check exempts points within `SHORE_W` of the headland (`distToHeadland(p.x, p.y) < SHORE_W`). Comment: #550, the headland's south half lies on the bleed.
  - `src/world/veil.test.ts`:
    - "the lighthouse headland and its reef are Blog": (410, 347) and (420, 347) are Blog.
    - `at(341, 284)` stays `"cv"`.
    - The seam claim becomes `at(343, 340)` is Blog, with the comment rewritten: the 6 u cell x 342..348 next to the headland base goes with Blog. Since #550 the base is south of the promenade, so no parapet goes with it.
    - Add `at(343, 300)`, which is `"cv"`: the promenade's seam cell now stays Resume.
  - `src/scenes/seam-90.test.ts:46`: (410, 290) → (410, 347).
  - `src/scenes/sea-anim.test.ts`: the sanity point `{ x: 380, y: 288 }` → `{ x: 380, y: 345 }`.
  - `src/scenes/world.test.ts` "with all zones…": the sea's solids may reach `HEADLAND` max y + `SHORE_W` (they stood inside `WORLD.y1` + 1 until #550). Compute it from `HEADLAND`; do not hard-code.
  - `src/scenes/seed-isolation.test.ts`: the Writing snapshot changes on purpose (the lighthouse block moved). Update only that snapshot (`npx vitest run src/scenes/seed-isolation.test.ts -u`), then check that `git diff` of the `.snap` touches only sea solids near the headland.
  - `src/lab/docs.test.ts` §8 needles: `` `(+${HEADLAND_SHIFT.x}, +${HEADLAND_SHIFT.y})` `` becomes the literal `"(+14, +172)"`, with the comment "the spec records the shift of its time (#550 moved it to +229)", as the lanes did in #511. Drop the `HEADLAND_SHIFT` import if it is no longer used.
  - `src/scenes/island-coast.test.ts` budget: re-measure as in Task 1 Step 4.
- [ ] **Step 5: Run** the full suite, `npm test`, and `npm run typecheck`. Expected: PASS, except the stage-3 eval in `src/docs-glossary.test.ts` (pipeline stage 3 writes the failing evals for every task before implementation), which Task 3 turns green.
- [ ] **Step 6: Commit** `feat(#550): the headland moves 57 u south, the bleed draws it`.

### Task 3: Docs follow the headland

**Files:**
- Modify: `CONTEXT.md` (Veil, Zone, Landmark), `docs/context/blog.md` (intro), `README.md:44`
- Test: `src/docs-glossary.test.ts`

- [ ] **Step 1: Write the failing test.** In `src/docs-glossary.test.ts`, the test "Zone and Landmark follow the moved headland (#426)" becomes "(#426, #550)":
  - `section(glossary, "Landmark")` contains `(410, 347)` and `#550`.
  - The Zone section contains `y 326..363` and `SEAWALL_END_Y`.
  - The Veil section does not contain `promenade parapet`.
- [ ] **Step 2: Run** `npx vitest run src/docs-glossary.test.ts`. Expected: FAIL.
- [ ] **Step 3: Edit the docs.**
  - CONTEXT.md, Zone: "the headland moved to the island's east coast in #426 and 57 u further south in #550, at x 344..414, y 326..363, resting on the seawall, which runs straight to `SEAWALL_END_Y` (393)". Add `SEAWALL_END_Y` to the Zone's `Code:` list for `src/map/geo.ts`.
  - CONTEXT.md, Landmark: "the lighthouse for Blog (at (410, 347) since #550; (410, 290) from #426)".
  - CONTEXT.md, Veil: "the cell x 342..348 next to the lighthouse headland's base goes with Blog; since #550 the base lies south of the promenade, so no parapet goes with it".
  - CONTEXT.md, Bleed: add that `TIP_BOX`'s 6 u cells also draw the headland, whose south half lies on the bleed since #550.
  - `docs/context/blog.md` intro: one sentence that the headland and the lighthouse rest on the seawall south of the promenade and reach into the bleed (#550).
  - `README.md:44`: (410, 290) → (410, 347).
  - `src/lab/docs.test.ts` has no site table that cites the lighthouse position (checked: only the §8 needle, handled in Task 2), so it needs nothing more.
- [ ] **Step 4: Run** `npx vitest run src/docs-glossary.test.ts src/lab/docs.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `docs(#550): the lighthouse at (410, 347)`.

### Task 4: Browser verification and screenshots

Run by the controller, not by a subagent. Follow `.scratch/evals-550.md` (stage 3). The before screenshots are taken in stage 3 from the unmodified dev server, before any implementation commit. Take the after screenshots at 360×780, 390×844 and 1600×900 on the dev server and compare them.
- At 390×844 the whole tower is visible near the right edge.
- At 1600×900 the whole headland is visible, and the three signs keep their labels.

Commit the screenshots under `docs/superpowers/specs/assets/550-faro-movil/` (`antes-` / `despues-` × `360x780`, `390x844`, `1600x900`), so the PR can link them. Precedent: `docs/superpowers/specs/assets/423-composicion-responsive/`.

## Assumptions

- **+57 instead of the issue's "unos +55 u".** The issue allows the departure: "ajustar el desplazamiento, no los carteles". +57 keeps the #426 guard (`world.test.ts`, 2.3 u around the headland) intact. The rejected alternative: +55 and an exemption for the promenade corner.
- **`SEAWALL_END_Y` = 393.** The issue: "extender el tramo recto unos 55 u más (la punta empieza en ~391 y termina en ~435)". The rejected alternative is ending at ~360, which is smaller but contradicts the issue's numbers.
- **Terrain budget re-baselined, about +4.7 % triangles.** The cost is the 6 u cells needed to draw the headland on the bleed. The rejected alternatives:
  - A second fine box only around the headland. It saves about 300 triangles but adds a second subdivision path.
  - Moving `WORLD.y1`.
- **The extended seawall is terrain only.** The promenade (`PROMENADE`, y ≤ 326) is not lengthened, and the new island land is bleed jungle. The issue asks only for the straight coast.
- **No new ADR.** ADR 0004 already records that the headland moves as a rigid block (`HEADLAND_SHIFT`). The bleed already carries content: CONTEXT.md, Bleed: "built margins … live on it".
- **The phone criterion is measured in world→host projection (`coverView`), as the issue's table is.** DOM overlays, safe areas and the URL bar are not modelled. The labels sit over the signs (ADR 0003), and no sign is near the right edge by the tower.

## Grilling

- Rounds: 1 (the revisions added tests and clarified steps; no step or seam changed).
- Questions: 20. Sources:
  - ISSUE: 4 (Q4, Q9, Q15, Q17).
  - CODE: 11 (Q1, Q5, Q6, Q7, Q8, Q10, Q12, Q13, Q14, Q16, Q19).
  - DOC: 2 (Q8, Q18).
  - Technical assumptions: 5 (Q2, Q3, Q11, Q20, plus the ones recorded above).
- Spec ambiguities: none.
- Follow-up issues: none.
