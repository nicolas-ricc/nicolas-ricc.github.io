# #518 Fair to the centre (#509) · 9/11: bumper cars with track, roof and queue — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The bumper cars read at the level of the reference images: an `asphalt` track 20 × 14 with a rubber border and a flat `safety` line (four 0.02-high strips), six posts holding a `steel` beam mesh at z 5 under a flat `copper` roof, a front sign with relief letters and two `spot` floodlights, eight cars in three colours with a pole up to the mesh, and a zigzag queue with two steps and an operator booth on the south side.

**Architecture:** New module `src/scenes/fair-bumper.ts` (`BUMPER_TRACK`, `CAR_MATS`, `bumperCars(out, accents, rng)`), built on the kit (`fair-kit.ts`), as `fair-carousel.ts` was in #517. `fair.ts` drops its own `bumperCars` and `BUMPER`, and calls the module after `boothRow`, so the rng draws of the beach, the boats and the booths do not move. The exhibit `autitos-chocadores` takes the lot as its box.

**Tech Stack:** TypeScript, Vitest, PixiJS v8 (lab capture only), `agent-browser`.

**Spec:** issue #518 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §6 «Autitos chocadores», #509 plan comment (D10 modules and «no new `dot` inside the `autitos-chocadores` box», D11 «chocadores ≤ 70», D12 lot x 143..163, y −70..−54).

## Global Constraints

- Code, comments and test names in English (`src/english.test.ts`). No Pixi in `src/scenes` (`pixi-free.test.ts`).
- Materials are `ISO_TONES` keys present in `FAIR_MATS` (`fair-kit.ts:9`). `asphalt` is not there yet: Task 1 adds it. Everything else used below (`rust`, `safety`, `steel`, `copper`, `whitewash`, `signal`, `livery`, `navy`, `concrete`) is already there.
- Every solid and accent of `bumperCars()` lies inside `LOTS.bumper` (x 143..163, y −70..−54), for any seed.
- ≤ 70 raised (non-`isFlat`) solids; zero `dot` accents; the sign's lights are `spot` (`src/iso/accent.ts:14`).
- Fair totals stay ≤ 1 500 raised / ≤ 400 accents (`fair.test.ts`, `CAPS.fair` in `city-budget.test.ts`).
- `src/lab/no-dots.test.ts` and `src/scenes/lamps-out.test.ts` stay green.
- `npm test` and `npm run typecheck` green at the end of every task.

## Review Focus

1. **Other seeds.** `fair(rng)` takes any rng; the cars must stay on the track inside the rubber ring and clear of each other for any seed, not just 7. Task 1 tests seeds 1..50.
2. **The rest of the fair's rng.** Drawing car angles before the beach would move every umbrella, boat and booth pinned by `fair.test.ts`. `bumperCars` is called after `boothRow` (Task 2); the existing pinned-boat tests stay green unchanged.
3. **Wider exhibit box, ground lamps.** The box grows from x 143..163, y −68.5..−55 to the full lot y −70..−54; a walk lamp of `fair-ground.ts` with its `dot` inside the new strip would fail the no-dots gate. `fair-ground.test.ts` ("none in the autitos-chocadores box") is re-pointed to the lot (Task 2).
4. **The world's spot census.** `no-dots.test.ts` "the only spots of the world are the replaced lights" lists every non-sign spot; the two floodlights must be added there (Task 2), not slip in as unexplained spots.
5. **Pole versus roof.** A pole that ends above z 5.3 would pierce the `copper` roof. Poles end exactly at z 5 (the mesh's underside); the test pins `5 − 1e-6 ≤ top ≤ 5.3`.

Float comparisons in the tests (z, heights, tops) use `toBeCloseTo(v, 6)` or an EPS of 1e-6; counts are exact.

## Acceptance criteria → tasks

| Issue item / criterion | Task |
| --- | --- |
| 1 Track `asphalt` 20 × 14, rubber border 8 `rust` 0.6 × 0.6 pieces, flat `safety` line | 1 |
| 2 Roof: 6 `steel` posts, `steel` beam mesh 0.3 high every 4 u at z 5, flat `copper` roof h 0.3 on the mesh | 1 |
| 3 Front sign: flat `safety` board on the south face, relief letters ≤ 0.3, two `spot` floodlights, no neon | 1 |
| 4 8 cars in 3 colours, 2 solids each (body 1.4 × 0.9 × 0.6 `rotBox` at rng angles, seat), `steel` pole r 0.1 to the mesh | 1 |
| 5 Queue: 3 zigzag `steel` rails 0.2 × 1, 2 steps, operator booth 1.5 × 1.5 × 2.2 | 1 |
| 6 Tests `fair-bumper.test.ts`: in lot; ≤ 70 raised; zero `dot`; 8 cars with pole top ≥ 5 | 1 |
| 7 Exhibit `autitos-chocadores`: box = lot, `h` re-measured; `no-dots`, `lamps-out` green | 2 |
| Capture `despues/storybook-autitos-chocadores.png`; four §6 items ticked | 3 (controller, browser) |
| `npm test`, `npm run typecheck`, budget 1 500 / 400 | every task |

## Assumptions (declared)

All coordinates are world units; `T = BUMPER_TRACK = { x0: 143, y0: −70, x1: 163, y1: −56 }`; south is +y (the face `sign()` in `fair-kit.ts:19` calls south). The lot is 20 × 16, the track 20 × 14 at its north edge, which leaves the strip y −56..−54 for the queue.

- **A1. Track.** `prism(143, −70, 0, 20, 14, 0.3, "asphalt")` (raised: `isFlat` is only `strip`/`ground`, `solids.ts:54`). Track top `TOP = 0.3`.
- **A2. Rubber border.** 8 `rust` prisms, 0.6 wide, 0.6 high, at z `TOP`, along the inner edge of the track, two per side: north x 143..153 and 153..163 (y −70..−69.4); south x 143..151 and 155..163 (y −56.6..−56), leaving the entrance gap x 151..155; west y −69.4..−63 and −63..−56.6 (x 143..143.6); east the same at x 162.4..163.
- **A3. Safety line.** Four `safety` prisms 0.15 wide and 0.02 high at z `TOP`, along the rectangle inset 0.9 from the track edge (outer corners (143.9, −69.1) and (162.1, −56.9)): north and south x 143.9..162.1, west and east between them. Not a `strip`: flat solids are drawn in the ground pass before every raised solid (`src/iso/render-list.ts:37`), so the raised track would cover a strip. 0.02 high reads as paint.
- **A4. Posts.** 6 `steel` prisms 0.4 × 0.4 standing on the rubber (z `TOP + 0.6` = 0.9, up to z 5), centred on the rubber band (0.3 in from the track edge): the four corners and the middle of the west and east sides (y −63). The long sides have no middle post, so the south gap stays free for the entrance.
- **A5. Mesh.** `steel` prisms 0.3 wide, 0.3 high, z 5..5.3: 6 beams along y (x lines 143, 147, 151, 155, 159, 163) and 5 along x (y lines −70, −66, −62, −58, −56), each centred on its line and clamped inside `T` (edge beams flush with the track edge). 11 beams. Crossing beams interpenetrate at the nodes, as the coaster's lattice does.
- **A6. Roof.** `prism(143, −70, 5.3, 20, 14, 0.3, "copper")`, over the whole mesh, as the issue says («techo plano `copper` h 0.3 sobre la malla»). The iso camera still sees the cars, the poles and the mesh's edge beams along the south and east sides under it; the Task 3 capture judges it.
- **A7. Sign.** Board: `prism(148, −56, 5, 10, 0.1, 1.8, "safety")` flush against the south face of the edge beam and the roof (y −56..−55.9, z 5..6.8; task review: on the beam it interpenetrated the full roof). Letters: 6 `whitewash` prisms 1 × 0.2 × 0.9 at x `148.5 + 1.5k` (k 0..5), y −55.9..−55.7, z 5.6..6.5 (relief 0.2 ≤ 0.3, on the board's south face). Floodlights: `spot(v3(148.3, −55.85, 6.8), 0.6, "amber")` and `spot(v3(157.7, −55.85, 6.8), 0.6, "amber")`, on the board's top corners (`spot` is a diamond of half-size 0.3 in plan, `accent.ts:14-17`, inside the lot). No neon (the fair's `neon` animator draws `dot`s).
- **A8. Cars.** `CAR_MATS = ["signal", "livery", "safety"]`, car `k` (0..7) takes `CAR_MATS[k % 3]`. Slots: a 4 × 2 grid, centres x 146.5, 151, 155.5, 160 and y −66, −60; each centre is jittered by `(rng.next() − 0.5) · 1.6` in x and then in y, then heading `rng.next() · 2π` (3 draws per car, in car order). Body: `rotBox(cx, cy, 1.4, 0.9, heading, TOP, 0.6, mat)`. Seat: `rotBox` 0.5 long × 0.7 wide × 0.35 high, `navy`, z `TOP + 0.6`, centred 0.2 behind the body centre along the heading. Pole: `cyl` r 0.1, 6 sides, `steel`, centred 0.6 behind the body centre, z `TOP + 0.6` = 0.9, h 4.1 (top exactly 5). Body radius ≈ 0.83, so a jittered car stays ≥ 0.4 from the rubber's inner edge and ≥ 2.8 from its neighbours.
- **A9. Queue** (strip y −56..−54, west of the entrance). 3 `steel` rails 0.2 deep × 1 high, along x, staggered to make the zigzag: x 144.5..151 at y −55.7, x 143.5..150 at y −55.0, x 144.5..151 at y −54.3 (y is the rail's north face). Steps in front of the gap, `concrete`: `prism(151, −56, 0, 4, 0.5, 0.2)` and `prism(151, −55.5, 0, 4, 0.5, 0.1)`. Operator booth `prism(159, −55.6, 0, 1.5, 1.5, 2.2, "whitewash")`.
- **A10. Count.** 1 track + 8 rubber + 6 posts + 11 beams + 1 roof + 1 board + 6 letters + 24 car pieces + 3 rails + 2 steps + 1 booth + 4 safety line strips = **68** raised (cap 70), 2 accents. The old `bumperCars` emitted 17 raised and no accent (`fair.ts:320-326`); the fair goes from 1 071 (`fair.test.ts:23`) to 1 122 raised (cap 1 500), accents +2.
- **A11. Ground fence.** `fair-ground.ts` keeps the closed fence 0.5 u outside the lot (no walk reaches the bumper lot, `WALKS` in `fair-ground.ts:11`). Opening a gate and a walk to the queue is not asked by #518 («todo dentro del lote»): follow-up issue (see Grilling).
- **A13. rng.** The old `bumperCars` drew no rng (`fair.ts:320-326`); after `boothRow` only `gate()` runs, which draws none (`fair.ts:363-370, 386-387`). So the 24 draws at the end move nothing else. The old call was outside the `legacyOnly` guard (`fair.ts:383`); the new one stays outside so the legacy fair keeps its bumper cars.
- **A14. Measured today** (seed 7, `fair(createRng(7))`): inside the new exhibit box x 143..163, y −70..−54 there are only the 17 old bumper solids, no ground piece, fence or accent, so the wider box adds no dot.
- **A12. Constants.** `BUMPER` (`fair.ts:36`, the old floor's corner) goes. Its readers switch: `exhibits.ts` to `LOTS` (box = lot), `lamps-out.test.ts` to `BUMPER_TRACK` (no dot over the track), `fair-ground.test.ts` to the lot (no lamp dot in the exhibit box), `fair-moves.test.ts` pins `BUMPER_TRACK` instead.

---

### Task 1: Module `fair-bumper.ts`

**Files:**
- Create: `src/scenes/fair-bumper.ts`
- Modify: `src/scenes/fair-kit.ts:9` (`FAIR_MATS` gains `"asphalt"`)
- Test: `src/scenes/fair-bumper.test.ts` (written in stage 3, failing)

**Interfaces:**
- Produces: `export const BUMPER_TRACK = { x0: 143, y0: -70, x1: 163, y1: -56 } as const;` `export const CAR_MATS: readonly Material[];` `export function bumperCars(out: Solid[], accents: Accent[], rng: Rng): void`.

- [ ] **Step 1: The stage-3 tests** in `fair-bumper.test.ts` (`describe("fair-bumper (#518)")`), with `build(seed)` = `bumperCars(out, accents, createRng(seed))`:
  - "every solid and accent lies inside the bumper lot" (seed 7; EPS 1e-6; dot point or poly points).
  - "at most 70 raised solids, no dot, two amber spots on the board" — raised ≤ 70 and `toHaveLength(68)` (A10); `accents.filter(dot)` empty; 2 accents, `spotOf` (`src/iso/spot-fixtures.ts`) gives `amber` r 0.6, centres at y −55.85 and z 6.8.
  - "every material is a fair material" (`FAIR_MATS` contains each `mat`).
  - "asphalt track 20 × 14 with 8 rust rubber pieces 0.6 × 0.6 and a flat safety line" — one `asphalt` prism of 20 × 14; 8 `rust` prisms each with min(w, d) 0.6 and h 0.6 (0.6 × 0.6 is the cross-section: «prismas rust 0.6 × 0.6 en 8 tramos por el perímetro»); 4 `safety` prisms with h 0.02 at z 0.3.
  - "six steel posts up to the mesh, 11 beams at z 5, copper roof on top" — 6 `steel` prisms 0.4 × 0.4 with top 5; 11 `steel` prisms with `at.z` 5, h 0.3; one `copper` prism 20 × 14 at z 5.3, h 0.3.
  - "sign: safety board on the south face with relief letters ≤ 0.3" — one `safety` prism with d ≤ 0.3 and h ≥ 1; 6 `whitewash` prisms with d ≤ 0.3, z ≥ 5.3.
  - "8 cars in 3 colours, each with a seat and a pole that reaches the mesh" — 8 polys (`rotBox` returns `kind: "poly"`, `fair-kit.ts:21-25`) of h 0.6 at z 0.3 with mats over 3 distinct `CAR_MATS`; 8 `navy` polys; 8 `steel` cylinders (`cyl` returns `kind: "cylinder"` with `r`, `fair-kit.ts:16`) r 0.1 with `5 − 1e-6 ≤ at.z + h ≤ 5.3`; each pole within 1 u of a car centre (centre = mean of the footprint's 4 points).
  - "cars stay inside the rubber ring and apart for seeds 1..50" — every car footprint point inside x 143.6..162.4, y −69.4..−56.6; car centres ≥ 2 apart.
  - "headings come from the rng" — seeds 7 and 8 give different body footprints.
  - "queue: 3 steel rails 0.2 × 1, 2 steps and a 1.5 × 1.5 × 2.2 booth south of the track" — 3 `steel` prisms d 0.2 h 1 with y ≥ −56; 2 `concrete` prisms; one `whitewash` prism 1.5 × 1.5 × 2.2.
- [ ] **Step 2:** `npx vitest run src/scenes/fair-bumper.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Add `"asphalt"` to `FAIR_MATS`; implement `fair-bumper.ts` per A1–A9 with `prism`, `cyl`, `rotBox` from `fair-kit.ts` and `spot` from `../iso/accent`.
- [ ] **Step 4:** Same command → PASS; `npm run typecheck`.
- [ ] **Step 5:** Commit `feat(#518): bumper-car module with track, roof, sign, cars and queue`.

### Task 2: Wire it into the fair and the exhibit

**Files:**
- Modify: `src/scenes/fair.ts` (remove `BUMPER` and local `bumperCars`; import from `./fair-bumper`; call `bumperCars(solids, accents, rng)` right after the `boothRow` line, outside the `legacyOnly` guard), `src/lab/exhibits.ts:182-183` (box = `LOTS` bumper, `h` re-measured, comment), `src/scenes/lamps-out.test.ts:40-43`, `src/scenes/fair-ground.test.ts:105-107`, `src/scenes/fair-moves.test.ts:36`, `src/lab/no-dots.test.ts` ("the only spots" census: `amber 0.6` × 2), `src/scenes/fair.test.ts:23` (measured comment), `src/scenes/__snapshots__/seed-isolation.test.ts.snap` (re-recorded: the snapshot holds one digest per scene, `shipyard`, `factory`, `fair`, `hinterland`, `sea` (`seed-isolation.test.ts:14`); only the `fair` digest may change, any other line changing is an rng leak and a failure).

**Interfaces:**
- Consumes: `BUMPER_TRACK`, `bumperCars` from Task 1; `LOTS` from `fair-kit.ts`.

- [ ] **Step 1:** Re-point the tests (A12): lamps-out "bumper cars: no dot over the track" over `BUMPER_TRACK`; fair-ground "none in the autitos-chocadores box" over the lot; fair-moves pins `BUMPER_TRACK`; no-dots census (key `` `${color} ${round(r)}` ``, `no-dots.test.ts`) adds `"amber 0.6"` with count 2 and excludes it from the sign-bulb remainder (the tinker bulbs are `amberMid`, `sign-tinker.ts:86`, so the key does not collide). The first three are re-points of tests that stay green; only the census is a red test.
- [ ] **Step 2:** Run `no-dots.test.ts` → FAIL (the two spots are absent before the wiring).
- [ ] **Step 3:** Wire `fair.ts`; exhibit box `{ x0: 143, y0: −70, x1: 163, y1: −54 }` from the lot; find the smallest integer `h` that passes `src/lab/exhibits.test.ts` (start at 7, the sign top is 6.8) and write its comment in the file's style (`h N: smallest integer that passes; inside …`).
- [ ] **Step 4:** `npx vitest run src/scenes src/lab` → PASS, after `npx vitest run src/scenes/seed-isolation.test.ts -u` with the snapshot diff checked to touch only the `fair` digest; update the measured raised count in `fair.test.ts:23`. `npm test`, `npm run typecheck`.
- [ ] **Step 5:** Commit `feat(#518): the fair builds the new bumper cars; exhibit box = lot`.

### Task 3: Capture and spec ticks (controller)

- [ ] Dev server; `agent-browser` on `/lab/storybook.html#autitos-chocadores` at 1600 × 900 (scale 2); save `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/despues/storybook-autitos-chocadores.png`.
- [ ] Tick the four «Autitos chocadores» items in spec §6, each with `#518:` and a pointer to the capture, in the style of the ticked items above them.
- [ ] Commit `docs(#518): storybook capture and spec §6 ticks`.

## Grilling

- Rounds: 1 (revisions were local: no task added or removed, same seams). Griller model: fable. Questions: 20.
- Sources: ISSUE 6 (Q5 «techo plano `copper` h 0.3 sobre la malla» → full roof; Q7 test «pértiga llega a la malla (z top ≥ 5)»; Q16 «prismas `rust` 0.6 × 0.6 en 8 tramos por el perímetro»; Q17 «todo dentro del lote»; Q18 «8 autitos en 3 colores … ángulos del rng»; Q19 spec §6 lines 177-181, four items: rubber border, roof with mesh and sign, cars with pole in several colours, queue rails and steps); CODE 13 (Q1 `fair.ts:320-326, 363-387` old cars draw no rng, only `gate()` after `boothRow`; Q2 `fair-moves.test.ts:36` only pins the constant; Q3 `render-list.ts:37` flats go to the ground pass → line as 0.02 prisms; Q4 `fair.test.ts:23` 1 071, old cars 17; Q6 measured with `fair(createRng(7))`: only the old cars in the new box; Q8 `palette-iso.ts:56` `asphalt` in `ISO_TONES`, `fair-kit.test.ts:20` only checks identity of `FAIR_MATS`; Q9 `no-dots.test.ts` census key, `sign-tinker.ts:86` bulbs are `amberMid`, `lamps-out.test.ts:16-29` checks dots and lamp pairs only; Q10 `accent.ts:14-17` spot geometry; Q12 `fair-kit.ts:15-25` kinds; Q13 only the census is red; Q14 grep of `BUMPER` in `src`, `docs`, `CONTEXT.md`: the four readers plus old plans, `legacyOnly` at `fair.ts:383-386`; Q15 `seed-isolation.test.ts:14` one digest per scene); DOC 1 (Q19 CLAUDE.md: headless page at ~2 fps, a static capture at `?speed=0` is enough).
- Assumptions added or sharpened: A3 safety line as four 0.02-high prisms (flat strips are painted under raised solids); A6 full roof as the issue says (was: north half); A7 floodlights on the board's top corners (were floating); A10 count 68; A13 rng; A14 measured box; float tolerances; Task 2 red step limited to the census; snapshot rule limited to the `fair` digest. Technical choices kept: six relief blocks for the letters (the issue fixes only «letras en relieve (prismas ≤ 0.3)»), `CAR_MATS` as the carousel's horse trio (`fair-carousel.ts:10`), the jittered 4 × 2 grid (the issue puts only the angles on the rng), the closing edge beam at y −56 (14 is not a multiple of 4). Q20: rollback is `git reset --hard` to the previous task's commit; siblings #519/#520 run after this one in the story order.
- Spec ambiguities: none. Follow-up issues: #531 (a gate in the bumper fence and a walk to the queue).
