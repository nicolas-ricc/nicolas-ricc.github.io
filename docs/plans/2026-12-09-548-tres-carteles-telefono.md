# #548 Three signs on the phone: PORTFOLIO turned on the boiler hall, Writing tall to the west — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a portrait phone (360×780, 390×844, 430×932, and `coverView(390, 750)`), the three zone signs fit whole inside the host. The wide views (1366×657, 1600×900, 1920×1080) keep all three on their signs.

**Architecture:** This plan takes three changes from the owner's prototype (variant E, branch `prototype/548-giro-portfolio`; take its numbers, not its code).

1. The tinker sign turns to the plane y = const, with the word along +x (U = (1, 0, 0), N = (0, 1, 0)), as RESUME's facade does. It stands over the boiler hall of the Fábrica de Luz, with supports on the boiler hall *and* the maltings.
2. `COVER_FOCUS_U` goes from 0.3925 to 0.3354.
3. `PLATFORM_SITES.tall` moves from (440, 400, 0) to (424, 416, 0).

**Tech Stack:** TypeScript, vitest, agent-browser (for the screenshots).

**Spec:** issue #548 (the body rewritten on 2026-12-07, plus the owner's prototype comment). Context: `CONTEXT.md`, `docs/context/portfolio.md`, ADR 0003, ADR 0004.

## Measured facts

Measured on `main` c60be93 in a scratch copy with the variant-E numbers. The scripts are in `.scratch/` (not committed).

- **Boiler hall** (`HALL`, `src/scenes/boiler-house.ts`).
  - Brick body: x 29–92, y 44–74, z 0–14.
  - Slate roof: ramps from z 14 to z 17, ridge running E–W at y 59. The eaves overhang to y 43.4 and y 74.6, and the ramps end at x 91.5.
  - Ridge caps: x 43, 57, 71, 85 (±0.6), y 58.4–59.6, z 17–17.8.
  - Metal stacks: x 36, 50, 64, 78, y 56.5–57.5, z 16.6–22.6. Their guys reach ±2.1 in x, y 54.9–58.9, z ≤ 21. They emit no smoke: the smoke (`factory-anim.ts:7-8`) leaves the three big `STACKS` at y 26–32 and drifts NNE, behind the sign.
  - East gable steps: x 91.5–93, y 44–74, up to z 18.5.
  - Stair tower: x 93–98, y 56–64, up to z 16.
- **Maltings** (`MALT`, `src/scenes/maltings.ts:46-60`).
  - Walls: x 5–29, y 44–74, up to z 18.
  - Twin gable: N–S ridges at x 11 and x 23 (z 24), valley at x 17 (z 18). The west pair covers y 50–74.
  - Within y 50–62 no maltings solid rises above z 24. The kiln stands at y 44–50.
- **Ground around the sign.** `terrainAt` is `slab` at (2, 53.8), (2, 59), (100, 53.8), (100, 59) and (109.9, 59). There is no raised solid at x −2–5 or x 98–110 for y 50–62. The slipways start at x 110 (`shipyard.ts:85`).
- **At the issue's site (60.5, 59, 14), ×1.17:**
  - The panels span x 12.1–108.9 and the deck sits at 17.5. The phone margins match the issue's table.
  - The P/O end sinks into the maltings roof (z 18–24), and the deck crosses the metal stacks.
- **The legibility gate fails on the turned sign alone** at both 0.83 (`COVER_PHONE`) and 1.17 (`COVER_LAPTOP`): baseline 26.7° (limit 3°), aspect 0.436, backing 0.82. Three fixes, measured:
  - (a) `facade: true` on the spec. This gives baseline limit 27° and aspect measured on the projected sides, as RESUME's spec does (`sign-hotel.ts:29`).
  - (b) Panels shifted along U by `SLIDE · gap`, with `SLIDE = dot(VIEW_DIR, U) / dot(VIEW_DIR, N)` (= 1 for the new axes, 0 for the old diagonal ones). With N = (0, 1, 0), the view ray moves in x as well as in z.
  - (c) The aspect error falls with the stretch, from 0.118 at ×1.17 (limit 0.08) to 0.0798 at ×1.21, 0.0708 at ×1.22 and 0.0445 at ×1.25.
- **Margins with site z 21.5 and ×1.22**, from `signBox` to the host edge, in px as [left, right, top, bottom]:

| host | PORTFOLIO | RESUME | Writing |
|---|---|---|---|
| 360×780 | 196, 38, 103, 591 | 12, 257, 262, 451 | 201, 26, 669, 91 |
| 390×844 | 213, 42, 111, 640 | 13, 278, 283, 488 | 218, 29, 724, 98 |
| 430×932 | 234, 46, 123, 706 | 14, 307, 313, 538 | 240, 31, 800, 108 |
| 390×750 | 211, 59, 99, 568 | 33, 269, 252, 433 | 215, 47, 644, 87 |
| 1366×657 | 490, 762, 67, 512 | 322, 961, 212, 384 | 1032, 214, 486, 153 |
| 1600×900 | 555, 900, 119, 682 | 343, 1152, 302, 520 | 1242, 205, 649, 227 |

  Panels at ×1.22 with the slide: x 5.1–106.0, y 53.3–58.9, z 25–45.6.

- **The rest of the suite under the scratch patch.** The `sea-anim.test.ts` lane and headland gates and the raft tests at the tall site passed at (424, 416). Of the platform tests, only the `PLATFORM_SITES` pin failed.

## Decisions (each declared in the PR)

- **D1 — the tips (the issue leaves this to the agent).** I take the issue's first preference, supports on both roofs. To stand over the maltings, the deck has to clear its ridges (z 24), so `TINKER_SITE` = **(60.5, 59, 21.5)**: the issue's x and y, with z raised from 14 so the deck sits at 25 and the lowest beam at 24.4. Posts stand on the maltings, on the boiler hall, and on the ground at both ends (x ≈ 4 and x 93–107).
- **D2 — the stretch.** The issue says "×1,17 (como `SIGN_STRETCH`)". On this plane, ×1.17 fails the aspect guardrail, and the issue requires those guardrails to stay green (the ×1.0 option, and `npm test` green). `TINKER_STRETCH` = **1.22**, the smallest hundredth that passes with some headroom (0.071, against RESUME's pinned 0.070). PORTFOLIO's phone margins become 38–46 px; the table says 41–49.
- **D3 — the margin.** The criterion's "al menos `PAD` de margen" is read as `WRITING_SITE_MARGIN` (8 px). The tests' `PAD` is the edge label's half size (50×20), and the owner's own table puts RESUME 12–14 px from the edge, so a 50 px margin cannot be meant. `labelLayout` gives `"sign"` whenever at least half of the box is inside (`signs.ts` `labelLayout`), so a whole box inside always gives `"sign"`. `PAD` plays no part in that mode.
- **D4 — guards that the mandated numbers break.** The issue fixes 0.3354 and (424, 416), so the guards that contradict those numbers follow them. I do not loosen any gate of my own choosing.
  - The lighthouse lantern inside the host (#428) holds only for w ≥ 640.
  - Writing's `cx` floor is 0.48 below 16:9 (measured 0.49–0.50 at 1180×820 and 1280×900). The 0.52 floor stays at 16:9 and wider, and so do `cy ≥ 0.68` and the 0.70–0.88 band.
  - The narrow-host RESUME test now expects it whole and `"sign"`, as the criterion "`labelLayout` da `mode: \"sign\"` para los tres" requires.
- **D5 — who builds the sign.** `shipyard()` keeps building it (`shipyard.ts:218`). The #246 plant-footprint guard (`world.test.ts`) exempts the sign's solids by identity, following the precedent of the #247 test next to it (`world.test.ts:130-136`).
- **D6 — the roof model.** `Hall` gains optional `eave` (default 10), `rise` (default 3.5) and `ridge: "x" | "y"` (default `"x"`). `SHIPYARD_HALLS` and `SIDING_GAUGE` are deleted along with their tests: once the sign leaves the assembly halls, nothing else uses them. The `docs.test.ts` table rect uses `FACTORY_ROOFS` instead.

- **D7 — the #521 size floor (ruling in Task 3).** The "1.45 × the 9.2-cap box" test compared screen-box widths. The turned word is taller than it is wide (114 × 78 px against 88 × 16 for the diagonal word), so the box no longer measures #521's growth. The floor now applies along the word's own baseline: 127.6 px against 1.45 × 88 = 127.6. The height floor (1.45 × 16) stays.

## Global Constraints

- `TINKER_CAP` stays 13.8 and `TINKER_SCALE` stays 1.5. The stretch, `TINKER_STRETCH` 1.22, applies to u only, as `facade(a, b, z0, stretch)` does.
- RESUME does not move, and `PLATFORM_SITES.wide` stays (570, 105, 0).
- `COVER_FOCUS_U` = 0.3354, and `PLATFORM_SITES.tall` = (424, 416, 0).
- No `PROTOTYPE #548` code and no `sign-tinker.prototype.ts` file.
- No legibility rule (`SIGN_RULES`, `FONT_RULES`) and no `checkSign` excuse changes.
- Each task leaves the test files it names green. The whole of `npm test` and `npm run typecheck` is green only from the end of Task 5. Tasks 1–4 commit with pins that later tasks own still red, and each commit message names those pins. If a run stops midway, the branch is unmerged and it resumes from the first unfinished task.

## Review Focus

1. A sign solid crossing a roof without a post at that spot, such as a panel, plank, cable or beam inside a ramp's box. Task 1's world-clash oracle excuses an overlap only if every sampled bottom point of the sign solid is at or above `roofZ` there.
2. A post foot straddling the seam (x 29) or the valley (x 17), or a post slid into another keep-out. Task 1's posts test runs over `FACTORY_ROOFS` + `FACTORY_KEEP_OUT`, and the existing "every post meets a row beam in plan" test stays.
3. A non-finite `t` in `offKeepOut` when U.y = 0. Task 1 asserts that every post coordinate is finite.
4. Two of the issue's sizes, 360×780 and 390×844, that no existing test covers. Task 3's test covers all four, plus the three wide hosts.
5. Two of the three signs overlapping each other on screen. Task 3 asserts that the three host boxes are pairwise disjoint at every host it lists.

---

### Task 1: Turn the tinker sign and stand it on the factory roofs

**Files:**
- Modify: `src/scenes/sign-tinker.ts`
- Tests: `src/scenes/sign-tinker.test.ts`, `src/scenes/world.test.ts` (the D5 exemption), `src/scenes/portfolio-accents.test.ts` (the "inside the sign's box" point)

**Interfaces (Produces):**
- `TINKER_SITE = v3(60.5, 59, 21.5)` and `TINKER_STRETCH = 1.22`.
- `Hall { x0, y0, x1, y1, eave?: number, rise?: number, ridge?: "x" | "y" }`.
- `FACTORY_ROOFS: readonly Hall[]`:
  - `{x0:5,y0:50,x1:17,y1:74,eave:18,rise:6,ridge:"y"}`
  - `{x0:17,y0:44,x1:29,y1:74,eave:18,rise:6,ridge:"y"}`
  - `{x0:29,y0:43.4,x1:91.5,y1:74.6,eave:14,rise:3}`
- `FACTORY_KEEP_OUT: readonly Hall[]`:
  - the stair tower, x 93–98, y 56–64;
  - the gable end, x 91.5–93, y 44–74;
  - each ridge cap, x c−0.7..c+0.7, y 58.3–59.7, for c in 43, 57, 71, 85;
  - each stack with its guys, x c−2.2..c+2.2, y 54.8–59.0, for c in 36, 50, 64, 78.
- `tinkerSign(out, accents, at, halls = FACTORY_ROOFS, keepOut = FACTORY_KEEP_OUT)`. The piece exhibit keeps `[STAND_IN_HALL], []`.
- `roofZ(x, y, halls)` and `roofUnder(x, y, w, halls)` keep their signatures.

- [ ] **Step 1: failing tests in `sign-tinker.test.ts`**
  - `TINKER_SITE` equals `{x: 60.5, y: 59, z: 21.5}` and `TINKER_STRETCH` is 1.22. This replaces the "on a ridge of an assembly hall, x within 40..80" test.
  - `tinkerWordPlane(TINKER_SITE).u` ≈ (1.22, 0, 0) and `.v` = (0, 0, 1).
  - The test-local `U`/`N` become (1, 0, 0) and (0, 1, 0). The glyph-plane test measures the turn in the x–z plane and the offset along N.
  - `TINKER_SIGN.facade === true`.
  - The panels' bounds lie within x [4.5, 107], y [53, 59.2], and the lowest panel bottom is 25.
  - `roofZ` with `FACTORY_ROOFS` gives:
    - 24 at (11, 60) and at (23, 60);
    - 18 at (17, 60);
    - 17 at (60, 59);
    - 14 at (60, 43.4).
    The `STAND_IN_HALL` cases stay. The `SHIPYARD_HALLS` cases and the `SHIPYARD_HALLS` and `SIDING_GAUGE` tests are deleted.
  - Posts test (site, `FACTORY_ROOFS`):
    - no post foot crosses a hall edge, and none overlaps `FACTORY_KEEP_OUT`;
    - there is at least one post on a maltings hall, one on the boiler hall and one on the ground;
    - every `at` coordinate is finite.
  - "levels 1–2 on the sign alone at 1.17 and 0.83 (site)" and the scene test against the near world must be `[]`. The near-world filter box becomes x −10..130, y 20..100.
  - World clash. A world solid counts as a factory roof only when it is a `ramp`, or a `brick` prism with `at.z` ≤ 7, whose box lies inside the plan of `FACTORY_ROOFS[0..2]`'s union (x 5–91.5, y 43.4–74.6): the roof ramps and wall bodies, never stacks, guys, caps, gable steps or the kiln. Those stay ordinary world solids, and any overlap with them fails. An overlap between a sign solid and such a roof is excused only when the sign solid stays on or above the roof surface. To test that, sample the solid's bottom on a 5×5 grid over its footprint: a prism's base, a poly's footprint at `z`, or for a beam the points along its axis at z − h/2. Every sample must have z ≥ `roofZ(x, y, FACTORY_ROOFS)` − 1e-6. Any other overlap fails.
  - Every other existing invariant stays: planks on beams, the scaffold under the deck, interlock only on steel, determinism, bulbs, the animator, the ladder, cables and chains. Only their geometry moves to the new U and N.
- [ ] **Step 2:** `npx vitest run src/scenes/sign-tinker.test.ts`. The site, plane, facade, roofs and clash tests fail.
- [ ] **Step 3: implement**
  - Set U = (1, 0, 0) and N = (0, 1, 0), and add `SLIDE` (above). `reach()` subtracts `SLIDE·gap` from `s`. The welded bars and painted plates take the same along-U slide for their `BAR_BACK` and `gap`, so they stay behind their glyph on screen.
  - Build `wordPlane` with `facade({x: at.x − TINKER_STRETCH·WORD_W/2, y: at.y}, {x: at.x − TINKER_STRETCH·WORD_W/2 + 1, y: at.y}, z, TINKER_STRETCH)`. Drop the `diagonalWall` import.
  - In `turned()`, scale `u`'s horizontal part by `TINKER_STRETCH`. `signSpec` gets `facade: true`.
  - Generalise `roofZ`/`roofUnder`. With `ridge "y"`, the slope runs across x, and `roofUnder` clamps the mid-x ridge into the foot.
  - `offKeepOut`: filter out non-finite `t`, and apply it to every post, roof posts included. A post that overlaps a keep-out slides along its row to the smallest |t| that clears every keep-out and every hall edge. It keeps throwing if no such `t` exists.
  - Cables: two spans whose both ends lie at x > 29 + POST_STEP, so neither span is over the maltings.
  - Doc comments: the site is on the boiler hall's ridge line, with the deck at 25 over the maltings ridges, and the halls are the factory roofs.
- [ ] **Step 4:**
  - `world.test.ts` #246: skip solids whose `JSON.stringify` matches `tinkerSign([], [], TINKER_SITE)`. Comment: `#548 D5: the sign stands on the plant on purpose`.
  - `world.test.ts` #247: the sign exemption stays.
  - `portfolio-accents.test.ts`: move the dot to (60.5, 56, 32).
- [ ] **Step 5:** `npx vitest run src/scenes/sign-tinker.test.ts src/scenes/portfolio-accents.test.ts src/scenes/shipyard.test.ts src/world/veil.test.ts src/lab/no-dots.test.ts` passes. `world.test.ts` passes except its determinism pin, which Task 4 owns.
- [ ] **Step 6:** commit `feat(#548): turn the tinker sign onto the boiler hall, supports on both roofs` and name the pins left for Task 4 in the body.

### Task 2: Writing's tall site moves to (424, 416)

**Files:** `src/scenes/raft.ts`, `src/scenes/sign-platform.test.ts`, `src/lab/exhibits.ts` (`plataforma-escena-angosta`), `src/lab/exhibits.test.ts`

**Interfaces (Produces):** `PLATFORM_SITES = { wide: v3(570, 105, 0), tall: v3(424, 416, 0) }`.

- [ ] **Step 1:** rename the test `"PLATFORM_SITES stay wide (570, 105, 0) and tall (440, 400, 0)"` to `"PLATFORM_SITES: wide (570, 105, 0), tall (424, 416, 0) since #548"` and change its expectation to match. Add `"#548: the tall raft's plan corners are water and Blog"`: each corner of `bounds(raftAt("tall", REST_POSE))` has `terrainAt` not equal to `slab` or any land class the raft tests already exclude (reuse their helper), and `worldZoneAt` = `"blog"`.
- [ ] **Step 2:** change the site. `plataforma-escena-angosta`'s box becomes `{x0: 374, y0: 366, x1: 474, y1: 466}`.
- [ ] **Step 3:** run `npx vitest run src/scenes/sign-platform.test.ts src/scenes/sea-anim.test.ts src/scenes/raft.test.ts src/scenes/platform-animator.test.ts src/lab/exhibits.test.ts`. Everything passes except the `cartel-taller-escena` and factory/shipyard framing cases, which Task 4 owns.
- [ ] **Step 4:** commit `feat(#548): Writing's tall site to (424, 416)`.

### Task 3: `COVER_FOCUS_U` 0.3354 and the three-signs test

**Files:** `src/world/view.ts`, `src/world/view.test.ts`, `src/world/signs.test.ts`, `src/world/responsive.test.ts`

**Interfaces:** Consumes Task 1's `TINKER_SIGN` and Task 2's site. Produces `COVER_FOCUS_U = 0.3354`.

- [ ] **Step 1:** add `describe("the three signs fit the host (#548)")` to `signs.test.ts`. It runs `it.each` over `[360,780]`, `[390,844]`, `[430,932]`, `[390,750]`, `[1366,657]`, `[1600,900]` and `[1920,1080]`, with `v = coverView(w, h)` and `signs = zoneSigns(writingSite(w, h))`. For each of `portfolio`, `cv` and `blog`, it asserts:
  - the host box of `signBox(s)` has `minX ≥ M`, `maxX ≤ w − M`, `minY ≥ M` and `maxY ≤ h − M`, where `M = WRITING_SITE_MARGIN`;
  - `labelLayout(signBox(s), v, {w, h}, PAD).mode` is `"sign"`;
  - the three host boxes are pairwise disjoint.

  The `coverView(390, 750)` test's comment ("more than half inside") points to the new test.
- [ ] **Step 2:** apply D4.
  - `view.test.ts` pins 0.3354.
  - `responsive.test.ts`: the lantern check runs only when `w >= 640`. The NARROW test becomes "RESUME whole, M inside, label on the sign". The `cx` floor is `w / h < 16 / 9 ? 0.48 : 0.52`.
  - `signs.test.ts`: re-measure the laptop box pin (`[578, 710, 61, 85]`). The "1.45 × the 9.2-cap box" floors stay as designed; if the turned word fails one, stop and report it, do not move the floor.
- [ ] **Step 3:** set `COVER_FOCUS_U = 0.3354`. Doc comment: "#548: with the turned PORTFOLIO and Writing tall at (424, 416), the three are whole on 360–430 px phones with RESUME 12–14 px from the left edge".
- [ ] **Step 4:** `npx vitest run src/world` passes.
- [ ] **Step 5:** commit `feat(#548): COVER_FOCUS_U 0.3354, the three signs whole on the phones`.

### Task 4: Lab exhibits, legibility pins, baselines

**Files:** `src/lab/exhibits.ts`, `src/lab/exhibits.test.ts`, `src/kit/legibility.test.ts`, `src/scenes/world-baseline.test.ts`, `src/scenes/seed-isolation.test.ts`, `src/scenes/world.test.ts`

- [ ] **Step 1:** run these files plus `src/lab/signs.test.ts`, and list the failures.
- [ ] **Step 2:** `cartel-taller-escena` gets box `{x0: −2, y0: 36, x1: 112, y1: 80}`, group `factory` (the sign now stands on the plant), and a `TINKER_CROP_H` that covers the top beam. Raise the `planta` and `chimeneas` heights, or the height of any region its framing or neighbours test reports, just enough.
- [ ] **Step 3: re-pin, with proof.** Before overwriting `seed-isolation`, `world-baseline` or the `world.test` determinism pin, show that old and new differ only in tinker-sign solids. Dump the old scene's solids from a `git worktree` of `origin/main`, filtering out that checkout's own `tinkerSign([], [], TINKER_SITE)` there. Dump the branch's solids the same way, filtering with the branch's sign. The two filtered JSON lists must be equal. The raft lives in its animator (ADR 0004), so it is not in `scene.solids`; the accents are compared the same way. Record that in the commit body. Then paste the new values with a `#548` comment. Recompute the `legibility.test.ts` TINKER pin from `signMetrics`.
- [ ] **Step 4:** `npx vitest run src/lab src/kit src/scenes` passes. The `cartel-taller-escena` `checkSign` gates must be `[]` without new excuses. If they fail, stop and report.
- [ ] **Step 5:** commit `test(#548): exhibits and pins follow the turned sign`.

### Task 5: Docs

**Files:**
- `docs/context/portfolio.md` (Tinker sign: site, plane, stretch, supports)
- `CONTEXT.md` (Cover frame 0.3354)
- `README.md` (`COVER_FOCUS_U`)
- `docs/context/blog.md` (tall site)
- `docs/superpowers/specs/2026-11-18-composicion-responsive-design.md` (a dated #548 note where the focus and the tall site are given)
- `docs/superpowers/specs/2026-11-17-carteles-de-zona-integracion-design.md` and `2026-11-15-carteles-de-zona-rediseno-design.md`, the tables `src/lab/docs.test.ts` audits
- `docs/adr/0003-signs-are-the-navigation.md` (one Consequences line: since #548 the three fit the phone)
- `src/lab/docs.test.ts`, `src/docs-glossary.test.ts`

- [ ] **Step 1:** update the doc tests (`0.3925` becomes `0.3354`; the PORTFOLIO rect comes from `FACTORY_ROOFS[2]`) and watch them fail.
- [ ] **Step 2:** edit the docs. Recompute the §8 measures with the oracle, as the doc tests require.
- [ ] **Step 3:** `npm test` and `npm run typecheck` both pass across the whole repo.
- [ ] **Step 4:** commit `docs(#548): sign site, stretch, focus and Writing tall site`.

### Task 6: Screenshots

- [ ] Before shots from a `git worktree` of `origin/main` with its own dev server on port 5174; after shots from the branch on port 5173. Both at 390×844 and 1600×900, plus a lab zoom of `cartel-taller-escena`. They satisfy the criteria "Capturas antes/después" and "captura a 1600×900 y zoom del lab".
- [ ] Save them to `docs/superpowers/specs/assets/548-tres-carteles/{antes,despues}/` and commit `docs(#548): before and after screenshots`.

## Assumptions

| # | Decision | Rejected alternative | Source |
|---|---|---|---|
| A1 | Site z 21.5 (deck 25) | z 14: the letters sink into the maltings; the issue's criterion "no choca con la maltería" | issue, "Pendiente" preference 1; measured |
| A2 | Stretch ×1.22 | ×1.17 with a looser aspect rule; ×1.0 (aspect 0.31, fails) | issue: guardrails green; measured |
| A3 | Margin = `WRITING_SITE_MARGIN` | `PAD` 50 px (contradicts the issue's 12–14 px table) | issue table; `sign-box.ts` |
| A4 | Lantern guard ≥ 640 px only; Writing cx floor 0.48 below 16:9 | keeping the guards, which no value allowed by the issue satisfies | issue fixes 0.3354 and (424, 416) |
| A5 | `shipyard()` builds the sign; identity exemption in #246 | moving it to `factory()` (more churn, same world) | `world.test.ts:130-136` precedent |
| A6 | Panels slide along U by `SLIDE·gap` | none: without it the backing gate fails at 0.82 | measured |
| A7 | Delete `SHIPYARD_HALLS`/`SIDING_GAUGE` | keep them as dead exports | grep: no other consumer once the docs test moves |

## Grilling

Two rounds (fable), 20 + 20 questions. The answers fall into four groups: measured in `.scratch/` (now folded into "Measured facts"), cited from code, cited from the issue, or assumptions A1–A7.

- **Round 1.** It exposed that the turned sign fails the legibility gate (baseline, aspect and backing). That gave A2 (stretch ×1.22), A6 (`SLIDE`) and `facade: true`. It also forced a remeasure at z 21.5 for the four phone hosts (now in the table), the explicit test names, and the per-task green state.
- **Round 2.** It fixed the clash oracle so stacks, guys, caps and gable steps are never excused (Q3), and the re-pin procedure through an `origin/main` worktree (Q9). The 1.45× floors stay as designed (Q11), and the screenshots get a commit step (Q20).
- **Cited answers.**
  - Q7: `worldZoneAt` is Portfolio for x < 344, y < 90 (CONTEXT.md, Zone), and `veil.test.ts:133` asserts that every tinker accent is Portfolio.
  - Q12 and Q14: the smoke is a moving occluder already declared in ADR 0003 (Consequences). The siding is at y −8 (`factory.ts:39`), far from the ground posts, and the slipways start at x 110 (`shipyard.ts:85`).
  - Q18: the #247 precedent matches by `JSON.stringify` (`world.test.ts:130-136`).
  - Q15: the lane gates are `sea-anim.test.ts:133` ("the lanes leave ≥ 14 u to the Writing boards at both sites and ≥ 14 u to the moved headland polygon") and `:593` ("no ship piece … crosses the Writing word at any pose of CYCLE_POSES, at either site").
  - Q4: `roofUnder` returns the highest roof point under the foot (`sign-tinker.ts` `roofUnder`), so the downhill side stands proud, as at the old site.
- **Accepted risks, guarded by tests rather than measured in advance.** Q5 (keep-out slides): the posts and row-beam tests fail, and `offKeepOut` throws, if no clear position exists. Q8 (hosts outside the issue's list): the existing `responsive.test.ts` sweep of 14 hosts runs. Q13 (ladder, chains): the world-clash oracle. Q16 (tap target): not in the issue; the hit test is the sign polygon (ADR 0003).
- **Spec ambiguities:** none blocking. Departing from z 14 and ×1.17 follows from the issue's own conditions: the sign must not collide with the maltings, and the legibility guardrails must stay green. The PR declares both departures.
- **Follow-up issues opened:** none.

Status: ok.
