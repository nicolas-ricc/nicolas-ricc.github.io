# #517 Fair to the centre (#509) · 8/11: carousel and drop tower with detail — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The carousel and the drop tower read at the level of the reference images. Carousel: deck platform with a perimeter step and two access handrails, 12 horses on poles in three colours, two benches, a central column, a striped gored roof with a scalloped skirt and bulbs, a pennant on the finial, an operator booth. Drop tower: striped mast, a seat ring with eight seats with backrests (still animated by `fair.drop`), a machine house with antenna and red light on top, a concrete base, a perimeter fence with a gate, an operator cabin and a flat sign.

**Architecture:** Two new modules, `src/scenes/fair-carousel.ts` (`CAROUSEL`, `carousel(out, accents)`) and `src/scenes/fair-drop.ts` (`DROP`, `dropSolids(z)`, `dropTower(out, accents)`), built on the kit (`fair-kit.ts`), as `fair-wheel.ts` was in #516. `fair.ts` calls them where it called its own builders and re-exports `CAROUSEL`, `DROP`, `dropSolids`, `carousel` and `dropTower`, so `fair-anim.ts`, `fair-moves.test.ts` and `src/lab/exhibits.ts` keep importing from `./fair`. The engine's `cone` solid (`src/iso/solids.ts`) gains an opt-in `alt` material for alternating gores, the same contract `dome` already has.

**Tech Stack:** TypeScript, Vitest, PixiJS v8 (lab capture only), `agent-browser`.

**Spec:** issue #517 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §6 «Calesita» and «Torre de caída», #509 plan comment (D10 modules, D11 budgets «calesita ≤ 80, torre ≤ 50», D12 lots).

## Global Constraints

- Code, comments and test names in English (`src/english.test.ts`). No Pixi in `src/scenes` (`pixi-free.test.ts`). Materials are `ISO_TONES` keys present in `FAIR_MATS` (`fair-kit.ts:9`); every material used below (`deck`, `concrete`, `steel`, `signal`, `safety`, `livery`, `whitewash`, `copper`, `rust`) is already there.
- Every static solid and static accent `carousel()` emits lies inside `LOTS.carousel` (x 186..202, y −94..−78); every static solid and accent of `dropTower()` and every solid of `dropSolids(z)` for z in [1, 21] lies inside `LOTS.drop` (x 160..172, y −144..−132).
- `carousel()` ≤ 80 raised (non-`isFlat`) solids and ≤ 24 accents; `dropTower()` ≤ 50 raised solids.
- No non-slender static solid above z 18.5 (`slender` of `fair.test.ts:16`). The tower's tall pieces are 2.4 × 2.4 and 3 × 3 prisms and a thin antenna: slender by that rule.
- `dropSolids(z)` returns ≥ 16 solids; every one's `min.z` rises strictly with `z`. `fair.drop` keeps animating: frames at the base and at the top differ.
- Fair totals stay ≤ 1 500 raised / ≤ 400 accents (`fair.test.ts`). «Nothing static in front of the wheel» stays green (both pieces are far west of the wheel).
- Engine: without `alt` the cone tessellation is byte-identical to today.
- `npm test` and `npm run typecheck` green at the end of every task.

## Review Focus

1. **Neon column vs the wider mast.** The column of six neon dots sits today at `(DROP.x, DROP.y + 0.8)`, inside a 1 × 1 mast. With a 2.4 × 2.4 mast it would be inside the steel. It moves to the mast's south face, `DROP.y + 1.25` (still inside the ring's octagon, inradius 2.4·cos 22.5° ≈ 2.22, so the plan-position shortcut of `gondolaHides` in `fair-anim.ts:51` stays valid). The #396 tests that pin `+ 0.8` and the "halfway up" hidden index are re-measured, not loosened.
2. **#396 ray cross-check.** `fair-anim.test.ts` `rayHits` models the seats as `dropSolids(z).slice(1).map(bounds)`. Seats and backrests stay axis-aligned prisms so that AABB = geometry and the projection/ray equivalence keeps holding.
3. **Cone `alt` and the snapshot.** The engine change is opt-in; the snapshot of `seed-isolation.test.ts.snap` changes only on the `fair` digest line.
4. **Footprint vs ground fences.** `fair-ground.ts` fences run 0.5 u outside each lot; the new tower fence is inside the lot (±5.5), so they never meet.

## Acceptance criteria → tasks

| Issue item / criterion | Task |
| --- | --- |
| Cone with alternating gores (`alt`) — needed by item 1, the engine only has it on `dome` | 1 |
| 1 `fair-carousel.ts`: platform, step, handrails, 12 horses on poles, 2 benches, column, striped roof, skirt of 12 plates, ≤ 24 bulbs, mast and pennant, operator booth | 2 |
| 2 `fair-drop.ts`: striped mast, seat ring with 8 seats with backrest (animated), machine house, antenna and red light, base, fence with gate, cabin, flat sign | 3 |
| 3 Tests `fair-carousel.test.ts`, `fair-drop.test.ts`: in lot; ≤ 80 / ≤ 50 raised; nothing non-slender above 18.5; `dropSolids` ≥ 16 rising with z | 2, 3 |
| 4 Exhibits `carrusel`, `torre-caida`: `h` re-measured | 2, 3 |
| `fair.drop` still animates (frames at z 0 and top differ) | 3 |
| Captures `despues/storybook-carrusel.png`, `despues/storybook-torre-caida.png`; eight §6 items ticked | 4 (controller, browser) |
| `npm test`, `npm run typecheck`, budget 1 500 / 400 green | every task |

## Assumptions (declared)

- **A1. Cone `alt`.** The issue says `cone`/`dome` take `alt`, but only `dome` does (`src/iso/solids.ts:26-27`, `:222-247`). `cone` gains `alt?: Material`; with it, side face `i` takes `alt` when `i` is odd (the dome's rule); the base face keeps `mat`. Without `alt`, the faces are exactly today's.
- **A2. Carousel geometry** (centre `C = (194, −86)`, `CAROUSEL` unchanged, now exported from `fair-carousel.ts`):
  - Step: `cyl` r 7.6, z 0, h 0.3, `concrete`, 16 sides. Platform: `cyl` r 7, z 0, h 0.6, `deck`, 16 sides.
  - Access on the west (the `carousel` walk arrives at x 186, y −87.5..−84.5, `fair-ground.ts:14`). Two handrails at y −87.4 and −84.6 (each: rail `prism` x 186.2..187.82, 0.12 thick, z 1.1, h 0.12, `steel`; an outer post 0.12 × 0.12 at x 186.2 standing on the ground, z 0, h 1.1 — outside the step, whose edge at that y is x ≈ 186.5; an inner post at x 187.7 standing on the platform, z 0.6, h 0.5 — the platform's edge at that y is x ≈ 187.3). Every post rests on the ground (z 0) or on the platform top (z 0.6) where its plan point is inside the platform (grilling Q12).
  - 12 poles `cyl` r 0.15, 6 sides, `steel`, at r 5, angle `2πk/12 + π/12`, z 0.6 → roof base 3.6 (h 3). 12 horses: `rotBox` 1 (tangential) × 0.5 (radial), z 1.3, h 0.7, centred on each pole, materials `["livery", "safety", "whitewash"][k % 3]`.
  - 2 benches: `rotBox` 1.6 (tangential) × 0.6, z 0.6, h 0.5, `copper`, at r 3, angles 0 and π. Central column: `cyl` r 1, z 0.6, h 3, `whitewash`, 8 sides.
  - Roof: `cone` r 7, z 3.6, h 3, 12 sides, `signal` with `alt: "whitewash"`. Skirt: 12 `poly` plates, one per roof edge between `regular` vertices of r 7, 12 sides (start angle π/12), 0.1 thick inward, z 3.0, h 0.6, alternating `whitewash` / `signal` (opposite to the gore above). «Festooned» is read as the alternating plates with a bulb at each scallop: an extruded `poly` cannot have a curved lower edge.
  - Bulbs: 24 amber `dot` r 0.3: 12 at the skirt's vertices (r 7.05, z 3.0) and 12 at the plates' midpoints (r 6.85, z 3.2).
  - Finial: `cone` r 1.2, z 6.6, h 1.5, `copper` (as today). Mast: `prism` 0.15 × 0.15 from z 8.1, h 2, `steel`, at C. Pennant: `poly` thin rectangle 1.2 (x) × 0.06 (y) from the mast's east face, z 9.3, h 0.7, `signal`. A `poly` is a vertical extrusion of a plan footprint, so the pennant is rectangular in elevation.
  - Operator booth: `prism` 1.5 × 1.5 × 2, `whitewash`, at x 186.2..187.7, y −79.7..−78.2 (SW corner of the lot, beside the entrance; its nearest corner is 8.9 from C, clear of the step r 7.6).
  - Raised count: 2 + 6 + 12 + 12 + 2 + 1 + 1 + 12 + 1 + 1 + 1 + 1 = **52** (cap 80). Accents: 24.
- **A3. Drop tower geometry** (`DROP = { x: 166, y: −138, h: 24 }` unchanged, now exported from `fair-drop.ts`):
  - Base: `prism` 6 × 6 × 0.5, `concrete`, x 163..169, y −141..−135.
  - Mast (issue: «prismas 2.4 × 2.4 apilados alternando `signal`/`whitewash` cada 3 u hasta z 24»): 8 `prism` 2.4 × 2.4 centred on DROP, from z 0.5 in 3 u pieces (`[0.5, 3.5]`, …, `[21.5, 24]`, the last 2.5 high), alternating `signal` (first) / `whitewash`.
  - Machine house: `prism` 3 × 3 × 2, `rust`, centred, z 24..26. Antenna: `prism` 0.15 × 0.15, `steel`, z 26, h 3, at (DROP.x + 1, DROP.y + 1). Red light: the palette has no red accent (`ACCENT_COLORS`, `src/map/palette-iso.ts:119`; spec §6 «la paleta sigue siendo la del mapa»), so it is `spot(at, 0.5, "magenta")` (`src/iso/accent.ts:14`: a haloless diamond `poly` of half-size 0.25, the functional-light helper, CONTEXT.md «Accent») centred 0.2 above the antenna tip (z 29.2) so the diamond sits on the tip instead of half inside it. Magenta is the warmest red-ish accent of the map's palette (`magenta: 0xff5ee0`); the parent #509 says «La paleta sigue siendo la del mapa». The old cyan top dot goes.
  - Fence with a gate: `steel` prisms 0.15 thick, 1 high, on the square ±5.5 around DROP (x 160.5..171.5, y −143.5..−132.5), each side split in pieces ≤ 6 u. The gate is on the **east side**, facing the main walk (x 177..181, `fair-ground.ts:13`): a 2 u gap centred on y −138 with two gate posts `prism` 0.2 × 0.2 × 1.4. The ground fence of #514 (`fair-ground.ts:100-125`, 0.5 u outside the lot) stays closed on that side: no walk reaches the drop lot (`WALKS`, `fair-ground.ts:12-19`). The inner fence is the ride's own enclosure the issue asks for («vallado perimetral con puerta»); the outer one is the lot's low boundary fence. Opening the outer fence and adding a walk is ground work of #514's module, not asked here (grilling Q1). Pieces: west 2, north 2, south 2, east 2 (around the gap), posts 2 = 10.
  - Cabin: `prism` 2 × 2 × 2.4, `whitewash`, x 169.2..171.2, y −135.4..−133.4 (inside the fence, SE, beside the gate). Flat sign: the kit's `sign(x0, x1, y, z0, z1, color)` (`fair-kit.ts:20`, an accent `poly` on a vertical plane parallel to x, the south face, i.e. facing the camera) `sign(169.4, 171, −133.38, 1.5, 2.2, "amber")`. The kit's `sign` only draws south faces, which is why it is not on the east face (grilling Q6).
  - Seat ring (`dropSolids(z)`, animated by `fair.drop`): ring `cyl` r 2.4, h 1.4, `rust`, 8 sides at z (first, as today); then for k 0..7, angle `a = 2πk/8`: seat `prism` 0.6 × 0.6 × 0.25 centred at r 3.0, z + 0.5, material `["signal", "safety"][k % 2]`; backrest `prism` 0.4 × 0.4 × 1.4 centred at r 2.55, z + 0.5, `steel`. 17 solids; top at z + 1.9, so at z 21 the top is 22.9 < 24 (machine house base).
  - Raised count: 1 + 8 + 1 + 1 + 10 + 1 = **22** (cap 50). Accents: 2 (sign, red light).
- **A4b. Gondola range.** `fair-anim.ts:58,65` passes z from `scene.drop.at.z` (1, `fair.ts:405`) to `DROP.h − 3` (21); the issue's «frames a z 0 y a z máximo» is read as the animator's rest frame (clock 0, z 1) and its top frame. Tests sample the whole range: z 1, 11, 21 and every `DROP_STEP_MS` of a cycle for the in-lot check (grilling Q4).
- **A4. Neon column** moves to `DROP.y + 1.25` (Review Focus 1); `x`, the z range and the count stay.
- **A5. Exhibits.** `carrusel` box stays `C ± 9`; `torre-caida` box becomes `DROP ± 6` (the lot: the fence at ±5.5 would be cut by ±5). Each `h` is the smallest integer that passes `exhibits.test.ts` «framing», measured after Green, with a `// h N: smallest integer that passes; …` comment.
- **A6. Measured literals** (`fair.test.ts` static `dot` count and raised comment, exhibit `h`, the #396 halfway-up index list, seed snapshot) are set after Green with a `// measured #517: …` comment. Each task that changes `fair()` re-records `seed-isolation.test.ts.snap` (`npx vitest run src/scenes/seed-isolation.test.ts -u`; the diff shows only the `fair` digest line).
- **A7. City budget guard.** If `city-budget.test.ts` polygon or accent guard fails, add `GROWTH_517 = { polygons, accents }` measured against the base with a `// #517: before → after` comment and subtract it in both assertions, as `GROWTH_515` does; never loosen the literal caps.
- **A8. Out of scope:** README, glossaries, «after» frame time and budgets: closing child #520.

---

### Task 1: Cone gores in the engine

**Files:** Modify `src/iso/solids.ts` (type `kind: "cone"`, `cone()`, `facesOf`); test `src/iso/solids.test.ts`.

- [ ] **Step 0: Pin today's output first**: add «cone without alt keeps today's faces», an inline snapshot (`toMatchInlineSnapshot`) of the materials and rounded points of `tessellateAll` of a 6-sided cone, recorded on the unchanged code and committed with the tests. `cone()` builds its base from `regular()` (`solids.ts:129-135`, start angle π/sides) and emits the base face first, then side `i` from vertex `i` to `i + 1` (`solids.ts:222-231`).
- [ ] **Step 1: Failing tests** (new `describe("cone alternating gores (#517)")`): with `alt`, a 12-sided cone has its base (face 0) in `mat` and side face `i` (face `i + 1`) in `alt` when `i` is odd, otherwise in `mat`.
- [ ] **Step 2: Run** `npx vitest run src/iso/solids.test.ts` — the `alt` test fails at runtime (Vitest does not type-check; `npm run typecheck` fails too until the type has `alt`).
- [ ] **Step 3: Implement** A1.
- [ ] **Step 4: Run** `npx vitest run src/iso` and `npm run typecheck` — green.
- [ ] **Step 5: Commit** `feat(#517): cone with alternating gores in the engine`.

### Task 2: Module `fair-carousel.ts`

**Files:** Create `src/scenes/fair-carousel.ts`, `src/scenes/fair-carousel.test.ts`. Modify `src/scenes/fair.ts` (remove `carousel()` and `CAROUSEL`, import and re-export them), `src/scenes/fair.test.ts` (carousel line 55: the roof is now `signal` with `alt` `whitewash`; static `dot` count), `src/lab/exhibits.ts` (`carrusel` `h`), the seed snapshot, possibly `city-budget.test.ts` (A7).

- [ ] **Step 1: Failing tests** in `fair-carousel.test.ts` (build with `carousel(out, accents)`): every solid and accent inside `LOTS.carousel`; ≤ 80 raised (`= 52`, measured comment) and ≤ 24 accents; nothing non-slender above 18.5 (same `slender` as `fair.test.ts`); 12 horses (`poly`, h 0.7, footprint sides 1 and 0.5) in three materials, consecutive ones different and `k`, `k + 3` equal, each centred on a pole (`cyl` r 0.15) at r 5 whose top reaches the roof base; deck platform r 7 h 0.6 and a wider step; two handrails west of the platform within y −88..−84; two benches and the central column inside r 4; the roof cone r 7 with `alt` different from `mat`; 12 skirt plates (`poly`, h ≤ 1, top at the roof base) alternating materials, plate `k` (under roof side `k`, from vertex `k` to `k + 1` of the 12-gon of r 7, start angle π/12) in a material different from that side's gore; every handrail post rests at z 0 or z 0.6; a pennant `poly` above the finial's tip; an operator booth 1.5 × 1.5 × 2 outside the step's radius; `fair` re-exports `CAROUSEL` and `carousel` from the module (`toBe`).
- [ ] **Step 2: Run** — fails.
- [ ] **Step 3: Implement** A2; re-record the snapshot (A6); re-measure `carrusel` `h` (A5) and the `fair.test.ts` literals.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` — green.
- [ ] **Step 5: Commit** `feat(#517): carousel with striped roof, skirt, horses, benches, handrails and booth`.

### Task 3: Module `fair-drop.ts`

**Files:** Create `src/scenes/fair-drop.ts`, `src/scenes/fair-drop.test.ts`. Modify `src/scenes/fair.ts` (remove `DROP`, `dropSolids`, `dropTower`, import and re-export; `neon()` column at `DROP.y + 1.25`), `src/scenes/fair.test.ts` (drop test length, column y), `src/scenes/fair-anim.test.ts` (`toHaveLength(9)` → 17; column y; #396 halfway-up index list re-measured), `src/lab/exhibits.ts` (`torre-caida` box and `h`), the seed snapshot, possibly `city-budget.test.ts`.

- [ ] **Step 1: Failing tests** in `fair-drop.test.ts`: static solids and accents inside `LOTS.drop`; `dropSolids(z)` inside the lot for z 1 and 21; ≤ 50 raised (`= 22`, measured); nothing non-slender above 18.5; 8 mast prisms 2.4 × 2.4 stacked without gaps from 0.5 to 24, alternating `signal`/`whitewash`; `concrete` base 6 × 6 × 0.5; `rust` machine house 3 × 3 × 2 on the mast's top, an antenna above it and a magenta accent at its tip; fence pieces (h 1, ≤ 6 long) on the ±5.5 square with a gap on the east side and two posts; cabin 2 × 2 × 2.4 inside the fence; one amber `poly` accent (the kit's `sign`) on the cabin's south face; `dropSolids(z)` has ≥ 16 solids, its first is the ring, 8 seats and 8 backrests (backrest taller and nearer the axis than its seat), and for z1 < z2 every solid's `min.z` is greater at z2; the gondola at the top stays under the machine house (max z ≤ 24); `createFairAnim(fair(rng), …)` `drop()` at clock 0 and after `DROP_RISE_MS` differ (`JSON.stringify`); `fair` re-exports `DROP`, `dropSolids`, `dropTower` (`toBe`).
- [ ] **Step 2: Run** — fails.
- [ ] **Step 3: Implement** A3, A4; re-record the snapshot; re-measure the #396 halfway-up list, `torre-caida` `h` and the `fair.test.ts` literals.
- [ ] **Step 4: Run** `npm test`, `npm run typecheck` — green.
- [ ] **Step 5: Commit** `feat(#517): drop tower with striped mast, seat ring with backrests, machine house, fence and cabin`.

### Task 4: Captures and spec ticks (controller)

- [ ] Dev server; `agent-browser` on `/lab/storybook.html#carrusel` and `#torre-caida` at 1600 × 900; save `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/despues/storybook-carrusel.png` and `storybook-torre-caida.png`.
- [ ] Tick the eight items «Calesita» and «Torre de caída» in §6 of the spec, each with a pointer to its capture.
- [ ] Commit `docs(#517): storybook captures and spec §6 ticks`.

## Grilling

- Rounds: 1 (the revisions were local: no task added or removed, same seams). Griller model: fable. Questions: 20.
- Sources: ISSUE 7 (Q3 mast/house/base sizes, Q5 «esbelto, w ≤ 3», Q19 horses «prisma 1 × 0.5 × 0.7», «12 placas poly», «banderín (poly)», Q6 «cartel plano», Q7 #509 «La paleta sigue siendo la del mapa»); CODE 14 (Q2 `fair-anim.ts:44-53` lo/hi over all parts, backrests included in `slice(1)` of `rayHits`; Q4 `fair-anim.ts:58,65`; Q5 `fair.test.ts:16`; Q6 `fair-kit.ts:20`; Q8 `solids.ts:129-135,222-231`; Q10 `fair.test.ts:23` 1014 raised today, `fair.ts:121-126,243-246` old carousel 15 raised + 12 dots, old tower 2 raised + 1 dot, `dropTower` emits no gondola; Q11 `city-budget.test.ts:15-16`; Q14 `fair-kit.ts:15-26`, `rotBox` returns a `poly`; Q15 `LOTS` in `fair-kit.ts:47`, `fair.ts:13` re-exports `fair-wheel`; Q16 `CAROUSEL` used only by `fair-moves.test.ts:34` and `exhibits.ts:177`, no test reads the old cyan dot; Q1 `fair-ground.ts:12-19,100-125`); DOC 3 (Q13 CONTEXT.md «Accent»: accents drawn on top of everything; Q18 CONTEXT.md «Exhibit»: id is the URL hash, spec §6 lines 165-175 list the eight items; Q20 #520's title «cierre: inventario, capturas «después», presupuesto y docs»).
- Assumptions added or sharpened: A3 fence (outer ground fence stays closed), A3 sign on the south face (kit limitation), A3 red light as magenta `spot`, A4b gondola range, A2 grounded handrail posts, Task 1 pins today's cone output before the change. Q13 (interpenetration and sort): the depth sort is `sortByDepth` (`src/iso/depth.ts`); interpenetrating poles and cones already exist in the old carousel; judged in the Task 4 capture. Q17: snapshot changes are expected; unintended changes are caught by the other fair tests (counts, lots, the wheel's front rule); recovery from a half-done task is `git checkout -- .` back to the last commit. Q18: capture at rest (`?speed=0`, gondola at the base), judged against the spec's §6 items; a defect loops back as a fix commit on the branch. Q20: no ADR covers engine changes; #516 changed the engine the same way (opt-in option, unchanged default output).
- Spec ambiguities: none. Follow-up issues: none.
