# #514 Fair to the centre (#509) · 5/11: waterfront, ground and fair furniture — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new module `src/scenes/fair-ground.ts`, called by `fair.ts` before the attractions, that emits the waterfront edge (wall, railing, lamps), the paved walks, planters, benches, bins, trees, walk lamps and low fences around five attraction lots, plus two new exhibits (`entrada-feria`, `costanera-feria`).

**Architecture:** `fair-kit.ts` gains the lots (`LOTS`), the wheel (`WHEEL`, `wheelSolid`, moved from `fair.ts`, re-exported there) and one screen rule (`standsInFront`). `fair-ground.ts` exports `fairGround(out, accents)` (no rng: the layout is fixed) and the constants it places from (`SHORE_CHAIN`, `WALKS`, `PLANTERS`). Walks are flat `strip`s (ground layer: never in front of anything, 0 raised). Every raised ground piece passes one gate (`clear`): not in a lot, not on `WHEEL_FRONT` (except wall and railing), not on a walk, not on another ground piece, not in front of the wheel.

**Tech Stack:** TypeScript, Vitest, PixiJS v8 (lab captures only), `agent-browser`.

**Spec:** issue #514 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §3 (edge) and §6 «Suelo y equipamiento», plan comment of #509 (D2, D4, D10, D11, D12, D13). Prototype measured below: `/tmp/s514/proto.ts` (local, not committed): a reference for the numbers, not code to paste.

## Global Constraints

- Code, comments and test names in English (`src/english.test.ts`); exhibit ids in Spanish, added to `EXHIBIT_IDS` (`src/english.test.ts:24`). No Pixi in `src/scenes`. Materials are `ISO_TONES` keys and must be in `FAIR_MATS` (`concrete`, `steel`, `paving`, `leaf`, `leafDark` already are).
- Lots (world boxes, issue literals), exported as `LOTS` from `fair-kit.ts`: coaster x 110..172, y −118..−70 · wheel x 217..247, y −93..−63 · carousel x 186..202, y −94..−78 · drop x 160..172, y −144..−132 · bumper x 143..163, y −70..−54 · arcade x 111..137, y −67..−52 · ghost x 112..136, y −134..−116 · mirrors x 138..158, y −134..−118 · slide x 127..141, y −173..−159 · flume x 174..262, y −174..−164 · food x 115..177, y −51..−43 · booths `fairShoreX − 22 .. − 18`, y −168..−84 · boardwalk `fairShoreX − 16 .. − 8` · pier x 247..293, y −120..−110 · plaza x 104..198, y −42..−18 and x 160..198, y −18..−2. `WHEEL_FRONT` = x 246..280, y −108..−64 (unchanged).
- Waterfront: wall `concrete`, z −1, h 1.6, stretches ≤ 6 u following the chain, 2 u landward of the edge; posts `steel` 0.3 × 0.3 × 1 every 3 u on the wall; rail `steel` 0.2 high between posts in stretches ≤ 6 u; lamps = kit `lamp` every 12 u, 1 u landward of the railing. Inside `WHEEL_FRONT` only wall and railing. A stretch in front of the wheel is shortened to 3 u.
- Walks: `paving`, flat; main walk width 4, branches width 3; none enters a lot.
- Planters: `concrete` border 0.4 high, `leaf`/`leafDark` fill. Bins: `steel` prism 0.6 × 0.6 × 0.9, one every two benches. Trees: kit `streetTree`/`patioTree`, 6 to 10. Fences: `steel` prism 0.2 thick × 1 high.
- Exhibits: `entrada-feria` (x 102..200, y −52..−16, «Fair entrance»), `costanera-feria` (x 236..278, y −112..−60, «Fair waterfront»), group `fair`, kind `region`, `h` = smallest integer that passes `exhibits.test.ts`.
- Caps: module raised ≤ 260; `fair.test.ts` raised ≤ 1 500 and accents ≤ 400 keep passing. «nothing static in front of the wheel» passes with the wheel where it is.
- `npm test` and `npm run typecheck` green at the end.

## Assumptions (declared)

- **A1. Main walk route.** The issue says «width 4 by x 150.5 from y −42 to y −120, skirting the coaster on its east» and «no walk enters a lot», and names the lots «source of truth for fences, walks and redesigns». x 150.5 is the gate's axis, but the food lot (x 115..177, y −51..−43), the bumper lot (x 143..163, y −70..−54) and the coaster lot (x 110..172) cover it at every y from −43 to −118 (measured with an ASCII map of the lots). The lots win (issue's own precedence), and «skirting the coaster on its east» fixes the corridor: the free strip x 172..186 between the coaster/food lots and the carousel lot. Main walk = x 177..181, y −120..−42 (centre x 179). The gate fence (`gate()` in `fair.ts`, today x 155..200 at y −42.3) opens a 4 u gap there: runs `[155, 177]` and `[181, 200]`; `fair-moves.test.ts`'s entrance literal is updated. Rejected: routing through the food court (it would pierce tables and chairs at x 148..158, y −46.5).
- **A2. Branches** (width 3, rectangles, measured clear of lots and of every attraction solid): carousel x 181..186, y −87.5..−84.5 (ends on the carousel lot's west side); wheel x 181..217, y −74..−71 (ends on the wheel lot's west side); pier x 181..224, y −120..−117; booths x 177..180, y −146..−120 and x 177..222, y −146..−143 (an L off the main walk's north end). The pier sits behind the booth row and the boardwalk (both lots, continuous from y −168 to −84 in the issue), so no branch can reach it without entering a lot: the pier branch ends 3.8 u west of the booth at y −120 (booths shift west of the boardwalk up to 10 u from `fairShoreX − 22`, so the band is not where they stand), on the pier's latitude; the booths branch ends 4 u west of the booth at y −144. Flagged in the PR as the issue's literal «to the pier» read through the lots. A1 is flagged in the PR too.
- **A3. The plaza is not an attraction lot for the rules.** The issue puts trees and planters «in the plaza» and walks start «from the plaza»; the «nothing inside a lot» rules apply to every lot except `plaza`. `LOTS` still carries the plaza (named `plaza`).
- **A4. Shore lots as slices.** `booths` and `boardwalk` are bands that follow `fairShoreX`; `LOTS` holds them as 2 u slices in y (`x0 = min`, `x1 = max` of `fairShoreX(y) − a` over the slice, sampled every 0.5 u). The issue gives the booths y −168..−84 and no y range for the boardwalk: the boardwalk lot gets y −186..−84 (north of `WHEEL_FRONT`, where #513 places stretches; south of −84 `fairShoreX − 16` runs along the near-horizontal south edge and would cover the waterfront lamps).
- **A5. Wall geometry.** `SHORE_CHAIN` = `FAIR_FILL.slice(1)` (from (250, −120) to (196, −40)) with the last point moved along its segment to x 201, so the wall ends clear of the gate fence (x ≤ 200, y −42.3..−42). Per chain segment, `n = ceil(L / 6)` equal stretches; each is a `rotBox` 1 u wide, centred 2 u landward (left of the direction of travel: `(x − sin h · 2, y + cos h · 2)`), z −1, h 1.6. A stretch that `standsInFront` is replaced by `ceil(len / 3)` equal pieces, those still in front dropped (measured: no stretch needs it). A stretch whose box touches a lot is skipped: the pier's west half rests on the fill (y −120..−110). Measured: 25 stretches.
- **A6. Railing.** Rail = one `rotBox` per wall stretch, same centre, length and heading, width 0.2, z 1.4, h 0.2 (post tops at 1.6). Posts every 3 u of arc length along the wall centreline from s = 0, corner at centre − 0.15, z 0.6; skipped when in a lot or in front. Measured: 25 rails, 43 posts.
- **A7. Waterfront lamps** at arc length 6 + 12k along the chain, 3 u landward; `lamp(v3(cx − 0.3, cy − 0.3, 0))`; skipped when the post's box touches `WHEEL_FRONT` or a lot or `standsInFront`. Measured: 6 (at ≈ (260.4, −56.8), (250.8, −52.2), (239.9, −47.3), (229.1, −46.0), (217.1, −44.9), (205.2, −43.8)); the one at (252.7, −113.9) falls on the pier lot.
- **A8. One gate for furniture** (`clear(solids, walks)`): every solid of the piece has a box that touches no lot except the plaza (strict, `touch` semantics), not `WHEEL_FRONT`, no walk rectangle, no raised ground piece already emitted, and does not `standsInFront`. A piece failing the gate is skipped whole. This makes «no fence, bench, tree or lamp inside a lot» and «no ground solid but wall and railing touches `WHEEL_FRONT`» hold by construction; the tests check them.
- **A9. Fences.** Around coaster, bumper, carousel, drop and wheel: on each side, a line 0.5 u outside the lot, 0.2 thick (so the outside face is 0.7 u out), h 1, `steel` prism. The 0.5 u keeps the fence clear of today's coaster columns at the lot edge (x 109.75..110.25, measured 3D clear of every attraction solid). Gaps: where a walk rectangle reaches the fence line, the fence is cut over the walk's span (3 u for branches). Each side run between gaps is split into equal pieces ≤ 6 u; a piece touching another lot (not the plaza), `WHEEL_FRONT`, or standing in front of the wheel is dropped. The wheel lot has no east side (water side, `WHEEL_FRONT`). Measured: coaster 26, bumper 8, carousel 13, drop 12, wheel 12 pieces.
- **A10. Planters** (`PLANTERS`, NW corners, 3 × 3): plaza corners (105, −41), (194, −41), (105, −21), (194, −5), (161, −5) at z 0.3 (on the plaza paving, h 0.3), and the main crossing (main walk × wheel branch) at (182, −77.5), z 0. Each = `concrete` prism 3 × 3 × 0.4, fill prism inset 0.3 (2.4 × 2.4 × 0.1) on top, `leaf` for even index and `leafDark` for odd, and a `patioTree` at the centre on the fill (z + 0.5).
- **A11. Benches, bins, trees.** Main walk benches on its west side: `bench(v3(174.6, y, 0))` for y = −48 − 12k, k = 0..6 (measured: −48 skipped by the food lot → 6). Waterfront benches at arc length 12k, 5 u landward, `bench(v3(cx − 1, cy − 0.3, 0))` (measured: 5). Bins: after every second bench placed (placement order index 1, 3, 5…; waterfront first, then the main walk), a prism at (bench.x + 0.7, bench.y − 1, 0) (measured: 5). Trees: the 6 planter `patioTree`s plus `streetTree(v3(174.6, −66, 0))` and `streetTree(v3(174.6, −102, 0))` = 8.
- **A12. Walk lamps** («every ~16 u»), kit `lamp` at the post corner: main walk east side x 181.4, y −46, −62, −78, −94, −110; wheel branch y −70.6 at x 197, 213; pier branch y −121.6 at x 197, 213; booths branch x 175.9 at y −136 and y −147.6 at x 193, 209. Through the gate (A8). Measured: 12. None in the `autitos-chocadores` box (x 143..163, y −68.5..−55): the bumper lot already contains it.
- **A13. Walks are strips** (`kind: "strip"`, `mat: "paving"`, z 0.05, centreline along the long side, width = short side): flat (`isFlat`), drawn in the ground layer, 0 raised and never in front (the issue's «flat, h ≤ 0.3»).
- **A14. Umbrellas and boats.** `fairGround` runs first in `fair()`, so `beach()` sees its pieces: an umbrella spot whose box (x ± 1.6, y ± 1.6) touches a ground piece is rejected by the same path as today's rejected spots (`continue`, no extra draw); boats already avoid `taken`, which now includes the ground. The rng sequence after `beach()` may shift (more tries): boats' pins, booth types and dot counts are re-measured.
- **A15. Measured literals.** Counts and pins (dots in `fair.test.ts`, seed-7 boats, `h` of the exhibits, the snapshot) are set after Green with a `// measured #514: …` comment; the prototype numbers above are a sanity check, not the source.
- **A17. Emission order and the gate's scope** (grilling). `fairGround` emits, in this order: waterfront (wall, rail, posts, lamps), walks, fences, planters, trees, benches, bins, walk lamps. The gate of A8 applies to planters (as a whole: border, fill and tree), trees, benches, bins and walk lamps, each checked against everything emitted before it. Wall, rail and posts are not gated against each other (they are one assembly); they only skip lots (A5, A6). Fences are checked against lots, `WHEEL_FRONT` and the front rule (A9), not against furniture, because they come first; furniture then avoids the fences.
- **A18. Shortening** (grilling). The issue: «si un tramo queda delante de la noria, se acorta a 3 u». A 3 u piece still in front is dropped, because «nothing static in front of the wheel» must pass (issue criterion). Measured: no stretch triggers it at the wheel's position, so this branch is not exercised by the current geometry; the tests assert the outcome (no ground piece `standsInFront`, all wall pieces ≤ 6 u). `standsInFront` uses `wheelSolid(0)` like `fair-moves.test.ts:67-73` (the wheel's bounds come from its radius, not its angle).
- **A19. Partial fences** (grilling). Where two lots share an edge (coaster/ghost, coaster/mirrors, coaster/bumper) the fence line of one lies inside the other and is dropped (the issue: no fence inside a lot). Openings: only where a walk arrives (issue literal «con un hueco de 3 u donde llega la vereda»); coaster, bumper and drop get no walk and no opening. Test per lot: ≥ 1 piece, and the measured count pinned per lot.
- **A20. Test seam for «ground pieces»** (grilling). `fairGround` is deterministic and takes no rng: tests build it alone (`build(fairGround)`) and identify its pieces inside `fair(...)` by `JSON.stringify` identity (a `Set` of the serialized ground solids). Attractions = the other solids.
- **A21. Budget headroom** (grilling). Today (`fair.test.ts:24-25`, measured #513): 525 raised, 123 accents for seed 7. Adding ≈ 218 raised and 18 dots gives ≈ 743 / 141, under 1 500 / 400. Checked in Task 2 and re-checked in every task.
- **A22. Snapshot per task** (grilling). Every task that changes `fair()`'s output (Tasks 2, 3, 4) re-records `seed-isolation.test.ts.snap` (`npx vitest run src/scenes/seed-isolation.test.ts -u`, only the `fair` digest may change), so each commit is green under `npm test`.
- **A23. Out of this ticket** (grilling). «After» frame time and counts (#510 `mediciones.md`) and the glossary belong to #520 (#509 plan: «Cierre: … presupuesto y tiempo de cuadro medidos, … README y glosarios»).
- **A16. Captures.** `lab/storybook.html?speed=0&bloom=on#entrada-feria` and `#costanera-feria`, viewport `1600 900 2`, saved as `storybook-entrada-feria.png` and `storybook-costanera-feria.png` in `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/despues/` (same URLs as #510's `mediciones.md`).

## Review Focus

1. Other seeds: an umbrella or a boat landing on a wall, lamp, bench or walk for a seed other than 7 → Task 2 test over the 42 seeds of the existing boats `describe` (7, the site's `zoneRng(SEED, "portfolio", 3)`, 8..47): no umbrella or hull touches a ground piece.
2. A ground piece piercing an attraction solid (fence through a coaster column, walk under a table) → Task 4 test: no raised ground solid overlaps a raised attraction solid in 3D, and no walk strip overlaps a raised attraction solid in plan.
3. Lamps without their bulb (or bulbs without post) → Task 2 and Task 3 run `unpairedLampParts` on `fairGround`'s output.
4. A ground piece on water or outside Portfolio → the existing `fair.test.ts` and `fair-moves.test.ts` rules cover every fair solid; Task 2 adds: every wall stretch centre is fair land (`fairAt`).
5. The gate's fence gap does not leave the main walk blocked → Task 3 test: no gate fence piece touches the main walk rectangle.

---

### Task 1: lots, wheel and the screen rule in the kit

**Files:**
- Modify: `src/scenes/fair-kit.ts`, `src/scenes/fair.ts` (move `WHEEL`, `wheelSolid`; re-export)
- Test: `src/scenes/fair-kit.test.ts`

**Interfaces:**
- Produces (from `fair-kit.ts`):
  - `export interface Lot { name: LotName; x0: number; y0: number; x1: number; y1: number }`, `type LotName = "coaster" | "wheel" | "carousel" | "drop" | "bumper" | "arcade" | "ghost" | "mirrors" | "slide" | "flume" | "food" | "booths" | "boardwalk" | "pier" | "plaza"`.
  - `export const LOTS: readonly Lot[]` (fixed boxes in the Global Constraints order, then the booth and boardwalk slices of A4).
  - `export const inLot = (b: Bounds): boolean` — true when `b` touches (strict) a lot other than `plaza`.
  - `export const WHEEL`, `export function wheelSolid(angle: number): Solid` (moved verbatim; `fair.ts` re-exports both: `export { FAIR_MATS, WHEEL, wheelSolid } from "./fair-kit"`).
  - `export const standsInFront = (s: Solid): boolean` — `!isFlat(s)` and the screen boxes of `s` and `wheelSolid(0)` overlap and `isBehind(wheelBox, bounds(s))` (the rule of `fair-moves.test.ts`; wheel box computed once).

- [ ] **Step 1: failing tests** in `fair-kit.test.ts`:
  - "LOTS holds the issue's boxes": each fixed lot equals its literal (e.g. `LOTS.find(l => l.name === "coaster")` toEqual `{ name: "coaster", x0: 110, y0: -118, x1: 172, y1: -70 }`; the two plaza boxes); booth slices span y −168..−84 and boardwalk slices y −186..−84 without gaps (sorted y0/y1 chain), and for y in −168..−84 step 1 some booth slice contains x `fairShoreX(y) − 20`.
  - "inLot ignores the plaza and shared edges": a box inside the plaza → false; a box at x 172..173, y −100..−99 (sharing the coaster's east edge) → false; x 171..173 → true.
  - "standsInFront: flat never, a post south-east of the wheel yes, one north-west no": `standsInFront({ kind: "strip", ... })` false; `standsInFront(prism(240, -55, 0, 0.6, 0.6, 5, "steel"))` true (measured); `standsInFront(prism(210, -100, 0, 0.6, 0.6, 5, "steel"))` false (measured).
  - "WHEEL and wheelSolid are the same from fair.ts".
  Run `npx vitest run src/scenes/fair-kit.test.ts` → FAIL (exports missing).
- [ ] **Step 2:** implement; `stretches()` in `fair.ts` may keep its own check (no behaviour change required).
- [ ] **Step 3:** `npx vitest run src/scenes/fair src/scenes/fair-kit.test.ts` green, snapshot untouched; `npm run typecheck` green.
- [ ] **Step 4:** commit `refactor(#514): lots, wheel and the front rule in the fair kit`.

### Task 2: waterfront edge, and `fairGround` wired into `fair()`

**Files:**
- Create: `src/scenes/fair-ground.ts`, `src/scenes/fair-ground.test.ts`
- Modify: `src/scenes/fair.ts` (`fair()` calls `fairGround(solids, accents)` first; `beach()` umbrella rule A14), `src/scenes/fair.test.ts` (measured dots, boat pins)

**Interfaces:**
- Consumes: Task 1.
- Produces: `export const SHORE_CHAIN: readonly Vec2[]` (A5); `export function fairGround(out: Solid[], accents: Accent[]): void`; recognizers for tests are by shape: wall = `poly` `concrete` z −1 h 1.6; rail = `poly` `steel` h 0.2 z 1.4; post = `prism` `steel` 0.3 × 0.3 × 1 at z 0.6; lamps = `isLampPost`.

- [ ] **Step 1: failing tests** in `fair-ground.test.ts` (build with `const g = build(fairGround)`):
  - "waterfront wall: ≥ 10 stretches, each ≤ 6 u long, centre on fair land 2 u from the edge": for each wall poly, length of its longest footprint side ≤ 6 + 1e-9, `fairAt(cx, cy)` true; count ≥ 10.
  - "railing: posts 0.3 × 0.3 × 1 on the wall top (z 0.6), rails ≤ 6 u at z 1.4 h 0.2": posts ≥ 30, every rail ≤ 6 u.
  - "waterfront lamps: ≥ 6, 3 u landward of the edge, none on WHEEL_FRONT; every post has its bulb" (`unpairedLampParts(g.solids, g.accents)` empty).
  - "only wall and railing touch WHEEL_FRONT": every raised solid that touches `WHEEL_FRONT` is a wall, rail or post.
  - "nothing raised in front of the wheel": `standsInFront` false for every ground solid.
  - In `fair.test.ts` › stranded boats: "no umbrella or hull touches a ground piece" over the boats describe's 42 seeds.
  Run → FAIL (module missing).
- [ ] **Step 2:** implement A5–A7 in `fair-ground.ts`; call it first in `fair()`; A14 in `beach()`.
- [ ] **Step 3:** `npx vitest run src/scenes/fair` — re-measure and pin the dot count and the seed-7 boats (A15). `fair-moves.test.ts` (water, front, neighbours) green. Re-record the snapshot (A22); `npm test` green.
- [ ] **Step 4:** commit `feat(#514): waterfront wall, railing and lamps`.

### Task 3: walks, planters, benches, bins, trees, walk lamps

**Files:**
- Modify: `src/scenes/fair-ground.ts`, `src/scenes/fair-ground.test.ts`, `src/scenes/fair.ts` (gate fence gap A1), `src/scenes/fair-moves.test.ts` (entrance literal: `has(155, -42.3, 0, 45, …)` → runs 155..177 and 181..200)

**Interfaces:**
- Produces: `export const WALKS: readonly { name: "main" | "carousel" | "wheel" | "pier" | "booths"; x0: number; y0: number; x1: number; y1: number }[]` (A1, A2; the booths L is two entries); `export const PLANTERS: readonly { x: number; y: number; z: number }[]` (A10).

- [ ] **Step 1: failing tests**:
  - "walks: flat paving strips, main 4 wide at x 177..181 from −120 to −42, branches 3 wide; none touches a lot or WHEEL_FRONT".
  - "planters at the plaza corners and the main crossing: concrete border 0.4 high, leaf/leafDark fill" (6).
  - "benches every ~12 u (≥ 8), a bin every two benches, 6 to 10 trees".
  - "walk lamps (≥ 8) and every lamp paired; none in the autitos-chocadores box".
  - "no fence, bench, tree or lamp inside a lot" (via `inLot`; this task covers benches, trees, lamps).
  - "the gate fence leaves the main walk open": no `steel` prism at y −42.3 touches x 177..181.
- [ ] **Step 2:** implement (A8, A10–A13).
- [ ] **Step 3:** re-record the snapshot (A22); `npm test` green (re-pin measured literals).
- [ ] **Step 4:** commit `feat(#514): walks, planters, benches, bins, trees and walk lamps`.

### Task 4: low fences around five lots

**Files:**
- Modify: `src/scenes/fair-ground.ts`, `src/scenes/fair-ground.test.ts`

- [ ] **Step 1: failing tests**:
  - "fences 0.2 × 1 steel around coaster, bumper, carousel, drop and wheel; none inside a lot or on WHEEL_FRONT; none on the wheel lot's east side" (each of the five lots has ≥ 1 fence piece within 1 u of its box).
  - "a 3 u gap where the carousel and wheel branches arrive": no fence piece touches the branch's span on that side.
  - "no raised ground solid overlaps a raised attraction solid in 3D, and no walk overlaps one in plan" (attractions = `fair(createRng(7)).solids` minus `fairGround`'s and minus the plaza paving).
  - "module budget: raised ≤ 260" (measured: prototype 218).
- [ ] **Step 2:** implement A9.
- [ ] **Step 3:** re-record the snapshot (A22); `npm test` green; `fair.test.ts` raised ≤ 1 500 / accents ≤ 400 and the front-of-wheel tests unchanged; note the measured fair totals.
- [ ] **Step 4:** commit `feat(#514): low fences around the attractions`.

### Task 5: exhibits, snapshot, spec, captures

**Files:**
- Modify: `src/lab/exhibits.ts`, `src/lab/exhibits.test.ts` (`CATALOG.fair` + `"entrada-feria", "costanera-feria"` after `"tronco-acuatico"`), `src/english.test.ts` (`EXHIBIT_IDS`), `src/scenes/__snapshots__/seed-isolation.test.ts.snap` (re-record, the fair changed), `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` (§6 «Suelo y equipamiento»: four boxes ticked with one line each)
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/despues/storybook-entrada-feria.png`, `storybook-costanera-feria.png`

- [ ] **Step 1:** add the two ids to `CATALOG.fair` and `EXHIBIT_IDS`; run `npx vitest run src/lab/exhibits.test.ts` → FAIL (regions missing).
- [ ] **Step 2:** add the two region exhibits after `tronco-acuatico` with the issue's boxes; find `h` = smallest integer that passes framing and neighbours, write it with a `// h N: smallest integer that passes; …` comment.
- [ ] **Step 3:** if the snapshot changed, re-record it; then `npm test` and `npm run typecheck` green.
- [ ] **Step 4:** tick the four «Suelo y equipamiento» items in the spec, one line each of what was done.
- [ ] **Step 5:** captures (A16) with the dev server; open each PNG and check it shows the exhibit.
- [ ] **Step 6:** commit `feat(#514): fair entrance and waterfront exhibits, spec and captures`.

## Grilling

One round (griller model: fable), 22 questions. The plan's seams and tasks did not change (assumptions added, the snapshot moved into each task), so no second round.

Sources per question: ISSUE 9 (1 lots as «fuente de verdad para … veredas» and «bordeando la montaña rusa por el este»; 4–5 «con un hueco de 3 u donde llega la vereda y sin valla del lado del agua»; 8 «se acorta a 3 u» plus the criterion «nothing static in front of the wheel pasa sin mover la noria»; 15 the issue's floors «≥ 10» stretches, «≥ 6» lamps, «6 a 10» trees, «≤ 260»; 2 caps ≤ 1 500 / ≤ 400; 21 the capture names and folder; 16 the criteria list; 22 ids in Spanish), CODE 10 (2 `fair.test.ts:24-25` 525 raised / 123 accents; 3 `seed-isolation.test.ts:14` digests the fair; 9 `fair.ts` `beach()` builds `taken = out.map(bounds)` from every solid so far, strips included, and `fair.test.ts:57,389` floor umbrellas at ≥ 10; 10 `fair.test.ts:407-410` checks booth types only structurally, the only rng pin is seed 7's boats; 11 `src/kit/props.ts:20-23,39,45,47` `lamp` steel post + amber dot, `bench` paving 2 × 0.6 × 0.5 without heading, `streetTree` leaf cone r 1.5 h 4, `patioTree` leaf cone r 1 h 2.5, all in `FAIR_MATS` (`fair-kit.ts:9`); 12 `src/iso/solids.ts:31,54-56` strip kind and `isFlat`, `fair.ts` ghost-train track and flume comment «flat strips are drawn in the ground layer»; 13 `fair-moves.test.ts:42-47` pins the chain against `FAIR_FILL`; 14/20 `fair.test.ts` boats describe's 42 seeds; 17 `src/iso/depth.ts` (pure, already imported by `fair.ts`), `pixi-free.test.ts`; 18 `fair.ts` `gate()` plaza paving h 0.3, planters sit on it), DOC 2 (#509 plan comment D11/«Cierre» for 16, 22, 23; AGENTS.md skill paths for 22), NO SOURCE 7 → technical assumptions A17–A23 (emission order and gate scope, drop after shortening, partial fences, JSON-identity seam, headroom, snapshot per task, out-of-ticket items), plus A4's boardwalk range kept (the issue gives no y range; #513 stretches end at −102, `fair.test.ts:52`).

No spec ambiguity left open (A1's reroute follows the issue's own precedence of lots over walks), no follow-up issues opened.
