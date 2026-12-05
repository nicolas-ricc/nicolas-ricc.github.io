# Bumper-car walk and fence gate (#531) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect the bumper-car lot's south side (the #518 queue entrance, x 151..155) to the fair's walk network with one new walk, and let the low fence open where that walk meets it.

**Architecture:** One new entry in `WALKS` (`src/scenes/fair-ground.ts`), with `"bumper"` added to the `Walk["name"]` union. No new fence code: `fences()` already cuts every fence line wherever a walk rectangle touches it, `walks()` already paves every `WALKS` entry, and `clear()` already keeps furniture off every walk. The tests in `src/scenes/fair-ground.test.ts` are updated and extended.

**Tech Stack:** TypeScript, Vitest (`npm test`), `tsc` (`npm run typecheck`).

**Spec:** issue #531 (Agent Brief in its triage comment). Context: `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §6 (fair ground, A9 fences, A13 walks), #514's plan `docs/plans/2026-12-05-514-costanera-suelo-feria.md`.

## Global Constraints

- Base branch `feature/509-feria-centro` (the fair ground only exists there).
- Lots (from `LOTS` in `src/scenes/fair-kit.ts`): bumper x 143..163, y −70..−54; food x 115..177, y −51..−43; arcade x 111..137, y −67..−52.
- Main walk x 177..181, y −120..−42, 4 wide; every branch walk is 3 wide (existing test).
- Fences: 0.2 thick, 1 high, 0.5 u outside the lot, pieces ≤ 6 u (A9); a walk cuts the line it touches.
- Out of scope: the queue, booth and steps of #518; other walks, lots, fences; art beyond the walk strip.

## Geometry decision

The only ground between the bumper lot and the food court is the strip y −54..−51: exactly 3 u, the branch width. West of x 143 it dead-ends against the arcade lot (y up to −52), so the walk must come from the main walk on the east. The new walk is therefore

    { name: "bumper", x0: 151, y0: -54, x1: 177, y1: -51 }

It touches the main walk along x = 177 (shared edge, y −54..−51 lies inside main's −120..−42), touches the bumper lot along y = −54 for x 151..163 (covering the entrance x 151..155), and touches the food lot only along y = −51 (edges do not count as overlap in `inLot`/`touch`, which are strict).

Consequence for the fence: the bumper's south fence line (y −53.5..−53.3) lies inside the 3 u strip, so wherever the walk runs it cannot stand. The south side keeps its run x 142.3..151 (2 pieces) and opens from x 151 to the SE corner; the east side ends at y −54 instead of −53.3 (still 3 pieces). Measured: bumper fence pieces 10 → 8, total 71 → 69. The rest of the stretch along the lot's south edge (x 155..163) is closed by #518's own queue rails, which are inside the lot. Narrowing the gap to x 151..155 would need a fence standing on the walk, i.e. a narrower walk (< 3 u) or a fence inside the lot; both break existing rules (branch width, A9), so this plan does not.

## Review Focus

1. A walk that overlaps the food lot by rounding (y1 > −51): pinned by the existing "none touches a lot" assertion over every strip.
2. A walk that is not actually connected (gap of a fraction at x 177): pinned by an exact shared-edge assertion with `main`.
3. Furniture (bench, bin, tree, planter, lamp) landing on the new strip: pinned by a new test over every walk.
4. The fence closing over the entrance x 151..155 or leaving the west part of the south side open: pinned by the gap test (none over the walk span, ≥ 1 piece over x 142.3..151).
5. A raised attraction or rng-placed piece (food court, booths over 42 seeds) on the strip: pinned by the existing "no walk overlaps one in plan" and rng tests, which iterate all ground strips.

---

### Task 1: bumper walk and its fence gap

**Files:**
- Modify: `src/scenes/fair-ground.ts:10-18` (`Walk` union, `WALKS`)
- Test: `src/scenes/fair-ground.test.ts`

**Interfaces:**
- Consumes: `WALKS`, `FENCE_LOT`, `fairGround`, `LOTS`, `inLot`, `touch` (existing).
- Produces: `Walk["name"]` now includes `"bumper"`; `WALKS` has one entry with that name.

- [ ] **Step 1: Write the failing tests** in `fair-ground.test.ts`

  - Update the name-set assertion in "walks: flat paving strips…" to `new Set(["main", "carousel", "wheel", "pier", "booths", "bumper"])`.
  - Update `PER_LOT` to `bumper: 8` (comment: `// measured #514; bumper −2 for its walk (#531)`) and the total to `69`.
  - New `describe("fair ground (#531): bumper walk")` with:
    - `it("one bumper walk reaches the lot's south side over the entrance x 151..155")`: `const w = WALKS.filter(x => x.name === "bumper")`; length 1; `w.y0 === bumper.y1` (−54); `w.x0 <= 151 && w.x1 >= 155`; `w.x0 >= bumper.x0`.
    - `it("it is joined to the main walk")`: `w.x1 === main.x0` and `main.y0 <= w.y0 && w.y1 <= main.y1`.
    - `it("it stays clear of the food court and every lot")`: `inLot(box(w))` false and `w.y1 <= food.y0`.
    - `it("the bumper fence opens over the walk and stays closed west of it")`: no `FENCE_LOT === "bumper"` piece touches `box(w.x0, w.y0, w.x1, w.y1)`; ≥ 1 bumper fence piece touches `box(bumper.x0 - 1, bumper.y1, w.x0, bumper.y1 + 1)`; bumper fence pieces also present on the west, north and east sides (touching a 1 u band outside each).
    - `it("no ground piece stands on any walk")`: every non-flat `g.solids` piece has `touch(bounds(s), box(walk))` false for every walk.

- [ ] **Step 2: Run and see them fail**

  Run: `npx vitest run src/scenes/fair-ground.test.ts`
  Expected: FAIL (name set, PER_LOT, the new #531 walk tests; "no ground piece on any walk" may already pass).

- [ ] **Step 3: Implement** in `fair-ground.ts`: add `"bumper"` to the `Walk` name union and append `{ name: "bumper", x0: 151, y0: -54, x1: 177, y1: -51 }` to `WALKS`. Update the `WALKS` doc comment to mention the bumper branch. No change to `fences()`.

- [ ] **Step 4: Run and see them pass**

  Run: `npx vitest run src/scenes/fair-ground.test.ts` → PASS. Then `npm test` and `npm run typecheck` → PASS (snapshot or count tests elsewhere that pin fair solids, if any, are updated with the measured value and a `#531` comment).

- [ ] **Step 5: Commit**

  `git commit -m "feat(#531): bumper walk and fence gap"`
