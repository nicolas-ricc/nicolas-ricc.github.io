# #555 Load: spatial index in `covered()` and per-solid tessellation cache — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut ~1.3 s from the first load without changing any pixel: (1) `covered()` in `src/city/lights.ts` queries a uniform grid of the solid boxes instead of scanning all of them; (2) `tessellateAll` and `bounds` in `src/iso/solids.ts` memoize per `Solid` in a `WeakMap`.

**Architecture:** The grid (`BoxGrid`) is built once per `lights()` call from `Boxes.boxes`; `covered(c, own, grid)` keeps the exact predicate (x/y contact with `EPS`, z strictly inside, `own` excluded) and only runs it on the boxes of the point's cell. The cache is two module-level `WeakMap<Solid, …>`; `ground` solids are never cached (the water animator mutates their `Tri.toneOffset` and `tris`, `src/scenes/water-anim.ts:114-117`), and the only other in-place mutation of a solid, the shipyard trolley (`src/scenes/shipyard-anim.ts:34`, `scene.trolley.at.y = y`), is changed to replace `scene.trolley` with a new prism.

**Tech Stack:** TypeScript, Vitest, `tsx` for the Node measurement, agent-browser for captures.

**Spec:** issue #555 (binding). Mutation audit: stage-0 comment on #555.

## Global Constraints

- Output identical: same visible, lit, warm and animatable windows and same neons from `lights()`; no visual change on `/` and `lab/world.html`.
- `covered` semantics unchanged: `b.min.x - EPS <= c.x <= b.max.x + EPS`, same for y, `b.min.z + EPS < c.z < b.max.z - EPS`, `i !== own`; `EPS = 1e-6`.
- A box touching a cell edge is registered in every cell it covers, the `EPS` included.
- `bounds` cache keyed by the **original** solid; bounds of a solid with `plates` equal to the current result (plates do not count).
- Cached `Face[]` are shared between callers: no caller may mutate them (audit: none does).
- Code, comments and test names in English (`src/english.test.ts`).
- Engine tests do not import Pixi (`src/iso/pixi-free.test.ts`).
- `npm test` and `npm run typecheck` green.

## Review Focus

1. A box whose edge lies exactly on a cell boundary (and a point exactly on that boundary, or `EPS` outside it): must still be found → Task 2 test "box on a cell edge".
2. Negative coordinates and points outside every cell of the grid (the lab crops west of 0): `Math.floor` indexing and out-of-range cells return `false`, not throw → Task 2 test "points outside the grid".
3. A box with non-finite extents (`bounds` of a solid with no faces gives `min = +Infinity`, `max = -Infinity`) or a huge box (terrain-sized): must not blow the grid up nor hang → Task 2 test "degenerate and huge boxes".
4. A solid mutated after its first tessellation (trolley, water tris) drawn stale → Task 3 test "ground solids are not cached", Task 1 test "tick replaces the trolley".
5. Empty `boxes` (a `lights()` call on a scene with no solids, as in `lights.test.ts`) → Task 2 test "empty grid".

---

### Task 1: The shipyard trolley stops mutating its solid

**Files:**
- Modify: `src/scenes/shipyard-anim.ts:28-35`
- Test: `src/scenes/shipyard-anim.test.ts` (add one test)

**Interfaces:**
- Consumes: `prism` shape (`Solid & { kind: "prism" }`), `v3` from `src/iso/geometry`.
- Produces: `ShipyardAnim.tick` unchanged in signature; after a tick that moves, `scene.trolley` is a **new** object with `at.y = y`; the previous object is untouched. `shipyardAnimator`'s `trolley` layer already reads `scene.trolley` on every call (`src/scenes/shipyard-animator.ts:9`).

- [ ] **Step 1: Write the failing test** "tick replaces the trolley instead of mutating it": `const before = scene.trolley, y0 = before.at.y`; tick past `TROLLEY_PAUSE_MS` until it reports `{ trolley: true }`; expect `scene.trolley).not.toBe(before)`, `before.at.y).toBe(y0)`, and `bounds(scene.trolley).min.y` `toBeCloseTo(scene.trolley.at.y)`.
- [ ] **Step 2:** `npx vitest run src/scenes/shipyard-anim.test.ts` → FAIL.
- [ ] **Step 3: Implement:** `scene.trolley = { ...scene.trolley, at: v3(scene.trolley.at.x, y, scene.trolley.at.z) }`.
- [ ] **Step 4:** `npx vitest run src/scenes/shipyard` → PASS.
- [ ] **Step 5: Commit** `fix(#555): trolley tick builds a new solid`.

### Task 2: Spatial index for `covered()`

**Files:**
- Modify: `src/city/lights.ts:86-90` (the `covered` arrow) and `:122-132` (`lights` builds the grid once)
- Test: `src/city/lights-covered.test.ts` (new)

**Interfaces:**
- Produces (exported from `src/city/lights.ts`):
  - `interface BoxGrid` (opaque to callers: origin, cell size, columns, rows, per-cell index lists, plus a list of boxes that could not be gridded)
  - `boxGrid(boxes: Bounds[], cell = COVER_CELL): BoxGrid`, `COVER_CELL = 8` (world units); module constant `WIDE_CELLS = 4096`
  - `covered(c: Vec3, own: number, grid: BoxGrid): boolean`

- [ ] **Step 1: Write the failing tests** in `src/city/lights-covered.test.ts`. Keep the current predicate in the test as the oracle `naive(c, own, boxes)` (copy of `lights.ts:87-90`). Tests:
  - "box on a cell edge": `boxes = [{min:(0,0,0), max:(8,8,10)}]`, cell 8: `covered((8,4,5),-1)`, `covered((8+1e-6,4,5),-1)`, `covered((4,8+1e-6,5),-1)` are `true`; `covered((8+2e-6,4,5),-1)` is `false`. Same with a box `min.x = 8` (starts on the edge) and a point at `x = 8 - 1e-6`.
  - "EPS contact on x/y, strict on z": point at `max.x + 1e-6` → `true`; `z = min.z + 1e-6` → `false`; `z = max.z - 1e-6` → `false`.
  - "own is excluded": two boxes containing the point; `own = 0` → `true` (box 1); a single box with `own = 0` → `false`.
  - "points outside the grid": negative coordinates, points west/north of every box and beyond the last cell → `false`, no throw.
  - "degenerate and huge boxes": a box `{min:(+∞…), max:(−∞…)}` never covers; a box `-1e4..1e4` in x/y covers `(5000,-5000,5)`; `boxGrid` of these returns in < 100 ms.
  - "empty grid": `covered(p, -1, boxGrid([]))` is `false`.
  - "matches the full scan": 2 000 random boxes (seeded `createRng`, coords −50..250, some sized exactly to multiples of 8) × 5 000 random points incl. points snapped to box faces ±1e-6 and random `own`: `covered(p, own, grid) === naive(p, own, boxes)` for all.
  - "matches the full scan on the city": `const ct = world(SEED).city!`; `const boxes = solidBoxes(ct.solids).boxes`; for every window of every `ct.placed[o].piece.windows` with `own = ct.placed[o].solidOffset + window.building`: `covered(centroid(window.pts), own, boxGrid(boxes)) === naive(...)`.
- [ ] **Step 2:** `npx vitest run src/city/lights-covered.test.ts` → FAIL (`boxGrid` not exported).
- [ ] **Step 3: Implement** `boxGrid` and `covered` in `src/city/lights.ts`. The grid's origin is the floor of the smallest finite `min - EPS`; each box goes into cells `floor((min - EPS - origin)/cell) .. floor((max + EPS - origin)/cell)` on x and y. Boxes with any non-finite x/y coordinate, or whose cell span (columns × rows) exceeds `WIDE_CELLS = 4096`, go into the "always check" list instead of the cells (they then fail or pass the exact predicate as today), so a huge box never allocates millions of cell entries; the grid itself spans only the gridded boxes. Cells as a flat `number[][]` (or `Int32Array` offsets) of box indices; `covered` reads the point's cell (out of range → only the always-check list), then applies the exact predicate from Global Constraints. `lights()` builds `boxGrid(boxes)` once, before the `kept` filter, and passes it to `covered`. Update the module doc comment if it mentions the scan.
- [ ] **Step 4:** `npx vitest run src/city/` → PASS (includes the stage-3 snapshot `src/city/lights-world.test.ts`).
- [ ] **Step 5: Commit** `perf(#555): grid index for covered()`.

### Task 3: Per-solid cache of `tessellateAll` and `bounds`

**Files:**
- Modify: `src/iso/solids.ts:459-487`
- Test: `src/iso/solids-cache.test.ts` (new)

**Interfaces:**
- Consumes: Task 1 (no solid is mutated in place any more, `ground` excepted).
- Produces: `tessellateAll(s: Solid): Face[]` and `bounds(s: Solid): Bounds` keep their signatures; their results are now shared and must be treated as read-only (JSDoc says so). `tessellate` and `visibleWalls` unchanged in signature.

- [ ] **Step 1: Write the failing tests** in `src/iso/solids-cache.test.ts`:
  - "tessellateAll returns the same array on the second call" for a prism, a prism with `tone: 1`, a cylinder with plates: `toBe`.
  - "bounds returns the same object on the second call" (`toBe`), also for a solid with `plates`.
  - "bounds of a solid with plates ignores the plates": a prism with a literal `Plate` (`{ wall: 0, shape: "rect", u0: 0.25, u1: 0.75, z0: 0.2, z1: 2, mat: "glass", toneOffset: 1 }`; no import from `src/kit`) — `bounds(s)` `toEqual` the box computed in the test from `tessellateAll({ ...s, plates: undefined })` points (the current definition), and `bounds(s)` equals `bounds({ ...s, plates: undefined })`.
  - "ground solids are not cached": a `ground` solid; tessellate it, set `s.tris[0].toneOffset = 2`, tessellate again → the new face carries `toneOffset 2`; replace `s.tris` with a new array → faces follow.
  - "two equal solids are independent": two structurally equal prism literals give different arrays (`not.toBe`) and equal content.
- [ ] **Step 2:** `npx vitest run src/iso/solids-cache.test.ts` → FAIL (identity tests).
- [ ] **Step 3: Implement.** Two module-level `WeakMap`s in `src/iso/solids.ts`. `tessellateAll`: return the cached array when `s.kind !== "ground"`, else compute as today. `bounds`: look up by the original `s`; on a miss compute from `tessellateAll(s)` when `s` has no `plates`, and from `facesOf` of the plateless copy otherwise (the copy is internal and never enters the cache); store under the original `s` (never for `ground`). JSDoc on both: results are shared, read-only; a solid must not be mutated after its first tessellation, `ground` excepted.
- [ ] **Step 4:** `npx vitest run src/iso/` → PASS.
- [ ] **Step 5: Commit** `perf(#555): cache tessellation and bounds per solid`.

### Verification (end of stage 4, not a task)

- `npm test`, `npm run typecheck`.
- Node: `npx tsx .scratch/bench.ts` (5 × `assembleWorld(undefined, { reducedMotion: false })`, first = cold) on `main` and on the branch; report both. Target (issue): median at least 1 s lower than `main`'s; a smaller gain is reported as such in the PR.
- Browser: `npm run build`, `npm run preview`, cold load in headless agent-browser, `long-animation-frame` entry whose scripts include `ResizeObserverCallback` (`PerformanceObserver({type:"long-animation-frame", buffered:true})`), report its end time before/after. Headless container without the RTX 3070 Ti: the absolute "≤ ~3.3 s" target is a manual verification on the author's machine.
- Captures of `/` (reduced motion emulated, so the animators freeze) and `/lab/world.html?speed=0` before (main) and after, pixel diff (`.scratch/evals-555.md`). Expected: identical; if two `main` captures already differ, that difference is the noise floor and the after/before diff must not exceed it.

## Acceptance criteria → tasks

| criterion (#555) | where |
|---|---|
| identical output of `lights()` | stage-3 `src/city/lights-world.test.ts` (fingerprint pinned on `main`) + Task 2 city oracle |
| unit tests of indexed `covered` | Task 2 |
| cache tests (same reference; `bounds` with plates as before) | Task 3 |
| no visual change | Verification, captures |
| before/after measurement | Verification, Node bench + browser LoAF |
| `npm test`, `npm run typecheck` | every task, end of stage 4 |
| "if some animator mutates a solid, it stays out of the cache or creates a new object" | Task 1 (trolley → new object), Task 3 (`ground` out of the cache) |

## Mutation audit (stage 0, summary)

Non-test `src/`, every property write, `Object.assign`, `splice`/`sort`/`reverse`/`push` on solid arrays, all `*-anim.ts`/`*-animator.ts`, fair, sea, rail, platform, factory, kit forms. In-place mutation of a solid after it may be tessellated: only `src/scenes/shipyard-anim.ts:34` (trolley `at.y`) and `src/scenes/water-anim.ts:114-117` (`Tri.toneOffset` of water/foam `ground` solids, `glintSolids[k].tris =`). Every other animator builds new solids or reuses unchanged ones; kit `plates =` assignments happen before any tessellation. No caller of `tessellate`/`tessellateAll`/`bounds`/`visibleWalls` writes to the returned `Face[]`, a `Face`, its `pts` or a `Bounds`.

## Assumptions

- **Cell size 8 world units** (rejected: sorted sweep like `occluded`, per-block index). Measured on `world(SEED).city`: 3 655 boxes, 0 non-finite, extent x −402..344, y 88..705 → 94 × 78 cells, median box span 3 cells, p99 16, max 77, 15 465 entries in total. Any reasonable size keeps the result exact; 8 keeps entries low and cells small.
- **`WIDE_CELLS = 4096`**: boxes spanning more cells than that are checked always; none of the city's boxes does (max 77).
- **Exports for tests** (`boxGrid`, `covered`, `BoxGrid`, `COVER_CELL`): precedent in the same module, which already exports `lightBox`, `solidBoxes` and `animableQuota` for tests. "BoxGrid" does not collide with a glossary term (the glossary has veil cells, `veilCells`, a different module).
- **Module-level `WeakMap`s in `src/iso/solids.ts`**: no ADR covers engine state; a `WeakMap` keyed by solid identity holds nothing alive and is invisible to callers except through shared results.
- **Identity is a sufficient key**: `facesOf`/`tessellateAll` (`src/iso/solids.ts:433-464`) read only the solid and module constants; the camera filter `VIEW_DIR` is applied in `tessellate`, after the cached step.
- **`ground` stays uncached** even though terrain is large: it is the only kind the water animator mutates, and the issue's cost table names no ground caller.
- **Trolley allocation per moving tick**: one prism and one `Face[]` per tick; today the same prism is re-tessellated on each redraw anyway, so the work per frame does not grow.
- **Task order**: the trolley fix lands before the cache, so no commit draws a stale trolley.

## Grilling

- Rounds: 1 (griller model: fable). Questions: 20.
- Sources: CODE 12 (`lights.ts:122-132`, `city.ts:94`, `solids.ts:433-487`, `shipyard-animator.ts:9`, `water-anim.ts:114-117`, `main.ts:32`, `lights.ts` exports, measured `.scratch/gridstats.ts`), ISSUE 5 (criteria, mutation rule, cost table, −1 s target, snapshot oracle allowed), stage-0 audit 3.
- Plan changes: trolley task moved first (no commit with a stale trolley); `WIDE_CELLS` threshold for huge boxes (the −1e4..1e4 test would otherwise allocate ~6 M entries); no `src/kit` import in the `src/iso` test; acceptance-criteria table; bench threshold; reduced-motion capture of `/`.
- Assumptions: see `## Assumptions` (cell 8, `WIDE_CELLS`, test exports, module `WeakMap`s, identity key, `ground` uncached, trolley allocation, task order).
- Issues opened: none. Spec ambiguities: none.
