# #548 Three signs on the phone: PORTFOLIO turned on the boiler hall, Writing tall to the west — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a portrait phone (360×780, 390×844, 430×932, and `coverView(390, 750)`) the three zone signs fit whole in the host, while the wide views keep the three on their signs.

**Architecture:** Three changes from the owner's prototype (variant E, branch `prototype/548-giro-portfolio`; take the numbers, not the code). (1) The tinker sign turns to the plane y = const with the word along +x (U = (1, 0, 0), N = (0, 1, 0)), stretched ×1.17 along u, and stands over the boiler hall of the Fábrica de Luz with supports on the boiler hall *and* the maltings. (2) `COVER_FOCUS_U` 0.3925 → 0.3354. (3) `PLATFORM_SITES.tall` (440, 400, 0) → (424, 416, 0).

**Tech Stack:** TypeScript, vitest, PixiJS v8 (not touched), agent-browser for screenshots.

**Spec:** issue #548 (body, rewritten on 2026-12-07, plus the owner's prototype comment). Context: `CONTEXT.md`, `docs/context/portfolio.md`, ADR 0003 and ADR 0004.

## Measured facts this plan relies on

All measured on `main` c60be93 with the variant-E numbers applied in a scratch copy.

- Panels at the issue's site (60.5, 59, 14) span x 12.1–108.9, y 53.3–58.9, z 17.5–38.1 (deck 17.5). The phone margins reproduce the issue's table: PORTFOLIO 41–49 px, RESUME 12–14 px, Writing 26–31 px.
- The boiler hall (`HALL`, `src/scenes/boiler-house.ts`) is a brick body x 29–92, y 44–74, z 0–14. Its slate roof is ramps z 14–17 with an E–W ridge at y 59, z 17; the eaves overhang to y 43.4 and y 74.6, and the ramps end at x 91.5. On the ridge are steel caps at x 43, 57, 71 and 85 (±0.6, y 58.4–59.6, z 17–17.8). Four metal stacks stand at x 36, 50, 64 and 78 (y 56.5–57.5, z 16.6–22.6), with guys reaching x ±2.1 and y 54.9–58.9, z ≤ 21. The east gable steps run x 91.5–93, y 44–74, up to z 18.5. The stair tower stands at x 93–98, y 56–64, up to z 16.
- The maltings (`MALT`, `src/scenes/maltings.ts`) are x 5–29, y 44–74, with walls to z 18. Over them is a twin gable with N–S ridges at x 11 and x 23 (z 24) and a valley at x 17 (z 18). The west pair of ramps covers y 50–74.
- Between the stair tower and the slipways (x 98–110, y 50–62) there is no raised solid. The slipways start at x 110.
- **With the deck at 17.5 the P/O end is buried in the maltings roof (z 18–24), and the deck and planks cross the metal stacks.** Raising the site to z 21.5 (deck 25, lowest beam 24.4) clears both. It moves the word up by 10.5 screen units, about 15 px on a phone. PORTFOLIO's top margin stays ≥ 104 px on the phones and ≥ 70 px at 1366×657. The horizontal margins do not change, since only z moves.

## Decisions (declared, with sources)

- **D1 — the tips (the issue leaves this to the agent).** I take the issue's first preference: supports on both roofs. `TINKER_SITE` = **(60.5, 59, 21.5)**: x and y are the issue's, and z rises from 14 to 21.5 so the deck clears the maltings ridges (z 24) and the metal stacks (z 22.6). Posts stand on the maltings twin gable, on the boiler-hall roof and, east of the gable (x 93–110), on the ground beside the stair tower. The stretch stays ×1.17.
- **D2 — "al menos `PAD` de margen".** The tests' `PAD` (`{hw: 50, hh: 20}`) is the edge label's half size, and the owner's approved table has RESUME at 12–14 px, so a 50 px margin cannot be what is meant. The margin is `WRITING_SITE_MARGIN` (8 px, `src/world/sign-box.ts`), the margin `main.ts` keeps between links and the host edge.
- **D3 — guards that the mandated numbers break.** The lighthouse lantern inside the phone host (`src/world/responsive.test.ts`, #428) no longer holds at focus 0.3354 (lantern at x 400–492 on 360–430 px hosts). It stays a guard for hosts ≥ 640 px. Writing's centre "≥ 0.52 of the width" drops to 0.49–0.50 at 1180×820 and 1280×900 because the tall site moved west. For hosts narrower than 16:9 the floor becomes 0.48, while `cy ≥ 0.68` and the 16:9 band 0.70–0.88 stay. On phones RESUME now goes on its sign at every size, which replaces the "edge at 430/360" expectation.
- **D4 — who builds the sign.** `shipyard()` keeps building it (`tinkerSign(solids, accents, TINKER_SITE)`), and `assembleWorld` keeps its animator. The #246 guard in `src/scenes/world.test.ts` ("no raised solid from another scene enters the plant footprint") exempts the sign's solids by identity, as the #247 test next to it already does.
- **D5 — the roof model.** `Hall` gains optional `eave` (default 10), `rise` (default 3.5) and `ridge: "x" | "y"` (default `"x"`, ridge along x at mid-y). `"y"` puts the ridge along y at mid-x. `SHIPYARD_HALLS` and `STAND_IN_HALL` keep their behaviour.

## Global Constraints

- `TINKER_CAP` stays 13.8 and `TINKER_SCALE` 1.5; the stretch is 1.17 along u only (as `facade(…, stretch)` and `SIGN_STRETCH` do).
- RESUME does not move. `PLATFORM_SITES.wide` stays (570, 105, 0).
- `COVER_FOCUS_U` = 0.3354, `PLATFORM_SITES.tall` = (424, 416, 0).
- No `PROTOTYPE #548` code and no `sign-tinker.prototype.ts` on this branch.
- `npm test` and `npm run typecheck` green at the end of every task.

## Review Focus

1. A post landing on a ridge cap, a metal-stack guy, the gable steps or the stair tower: no sign solid may overlap a world solid unless it rests on a modelled roof surface. Task 1 extends the world-clash test.
2. A post foot straddling the maltings/boiler seam (x 29) or the valley (x 17), with a base that jumps: no post may cross a hall edge. Task 1's "posts" test runs over `FACTORY_ROOFS`.
3. Division by zero in `offKeepOut` with U.y = 0. A unit test calls `tinkerSign` with a keep-out the row crosses, and every post coordinate must be finite.
4. The phone sizes the issue names but the existing tests do not (360×780, 390×844): Task 3's new test covers all four.
5. The legibility of the turned word at 0.83 and 1.17: the `checkSign` gates on `cartel-taller-escena` (src/lab/signs.test.ts) must stay `[]`, with no excuse added.

---

### Task 1: Turn the tinker sign and stand it on the factory roofs

**Files:**
- Modify: `src/scenes/sign-tinker.ts`
- Test: `src/scenes/sign-tinker.test.ts`, `src/scenes/world.test.ts` (D4 exemption), `src/scenes/portfolio-accents.test.ts` (intruder point at the new site), `src/scenes/shipyard.test.ts` if it pins positions

**Interfaces:**
- Produces:
  - `TINKER_SITE = v3(60.5, 59, 21.5)`
  - `TINKER_STRETCH = 1.17`
  - `Hall { x0, y0, x1, y1, eave?, rise?, ridge?: "x" | "y" }`
  - `FACTORY_ROOFS: readonly Hall[]`: maltings west `{x0:5,y0:50,x1:17,y1:74,eave:18,rise:6,ridge:"y"}`, maltings east `{x0:17,y0:44,x1:29,y1:74,eave:18,rise:6,ridge:"y"}`, boiler hall `{x0:29,y0:43.4,x1:91.5,y1:74.6,eave:14,rise:3}`
  - `FACTORY_KEEP_OUT: readonly Hall[]`: the stair tower x 93–98 / y 56–64, the gable end x 91.5–93 / y 44–74, the four ridge caps (±0.7 around x 43, 57, 71, 85, y 58.3–59.7) and the four stack-and-guy plans (x c−2.2..c+2.2, y 54.8–59.0 for c in 36, 50, 64, 78)
  - `tinkerSign(out, accents, at, halls = FACTORY_ROOFS, keepOut = FACTORY_KEEP_OUT)`
  - `SHIPYARD_HALLS` and `SIDING_GAUGE` stay exported, unused as defaults

- [ ] **Step 1: write the failing tests** in `sign-tinker.test.ts`:
  - `TINKER_SITE` equals `{x: 60.5, y: 59, z: 21.5}` (replaces the "x within 40..80 on an assembly hall" test).
  - The word plane `tinkerWordPlane(TINKER_SITE)` has `u` = (1.17, 0, 0) and `v` = (0, 0, 1). The glyph-planes test measures the turn in the plane spanned by (1, 0, 0) and z, and the offset along N = (0, 1, 0).
  - The panels span x within [12, 109.5] and y within [53, 59.2]. The lowest panel bottom is 25 (`deckTop(TINKER_SITE)`).
  - `roofZ` gives maltings ridge 24 at (11, 60) and at (23, 60), valley 18 at (17, 60), boiler ridge 17 at (60, 59) and eave 14 at (60, 43.4) (with `FACTORY_ROOFS`). The old `SHIPYARD_HALLS`/`STAND_IN_HALL` cases stay.
  - The posts test runs with `FACTORY_ROOFS`: every post stands on a maltings gable, on the boiler hall, or on the ground, and at least one stands on each of the three and on the ground. None crosses a hall edge, and none overlaps `FACTORY_KEEP_OUT`.
  - With U.y = 0, `offKeepOut` never yields a non-finite coordinate: every steel post of `sign(TINKER_SITE)` has finite `at`.
  - World clash ("no sign solid overlaps a world solid"): world solids of the maltings and the boiler hall (raised solids whose box lies inside the plan of some `FACTORY_ROOFS` hall and below its ridge) are excused for a sign solid only when that solid rests on the roof surface. A post's base equals `maxRoof` under its foot, and a ladder rail's lower end is within 1e-6 of `roofZ` at its foot. Every other overlap fails.
  - Keep every existing invariant (planks on beams, the scaffold under the deck, interlock only on steel, determinism, bulbs, animator) and adapt only its geometry to U/N.
- [ ] **Step 2:** run `npx vitest run src/scenes/sign-tinker.test.ts`. Expect failures on the site, the plane and the roofs.
- [ ] **Step 3: implement in `sign-tinker.ts`:**
  - U = (1, 0, 0) and N = (0, 1, 0).
  - `wordPlane` = origin at `at − U·TINKER_STRETCH·WORD_W/2`, `u = U·TINKER_STRETCH`, `v = (0, 0, 1)`. Use `facade` from lettering with `stretch` if it fits; drop the `diagonalWall` import.
  - `turned()` scales the horizontal part of `u` by `TINKER_STRETCH`.
  - `offKeepOut` filters the non-finite `t` and applies to every post, roof posts included: it slides any post that overlaps a keep-out.
  - Generalise `roofZ`/`roofUnder` to `eave`/`rise`/`ridge`.
  - Hang the two cables on spans that lie wholly east of x 29 (over the boiler hall or the ground), not on span 1.
  - Update the doc comments: the site is the boiler hall's ridge line, with the deck at 25 so it clears the maltings.
- [ ] **Step 4:** in `world.test.ts`, the #246 test excuses the solids of `tinkerSign([], [], TINKER_SITE)` by `JSON.stringify` identity, with a comment citing #548 D4. In `portfolio-accents.test.ts`, move the "inside the sign's box" dot to (60.5, 56, 32).
- [ ] **Step 5:** run `npx vitest run src/scenes` and expect PASS (except `world-baseline`/`seed-isolation` pins, which Task 4 owns).
- [ ] **Step 6:** commit `feat(#548): turn the tinker sign onto the boiler hall, supports on both roofs`.

### Task 2: Writing's tall site moves to (424, 416)

**Files:** `src/scenes/raft.ts` (`PLATFORM_SITES`), `src/scenes/sign-platform.test.ts`, `src/lab/exhibits.ts` (`plataforma-escena-angosta` box), `src/lab/exhibits.test.ts`

**Interfaces:** Produces `PLATFORM_SITES = { wide: v3(570, 105, 0), tall: v3(424, 416, 0) }`.

- [ ] **Step 1: failing tests:**
  - `PLATFORM_SITES` equals `{wide: (570, 105, 0), tall: (424, 416, 0)}`.
  - A new test in `sign-platform.test.ts`: every corner of `bounds(raftAt("tall", REST_POSE))` in plan is water (`worldZoneAt` is not the criterion; use the terrain/`isWater` helper the raft tests already use) and is Blog.
  - The `sea-anim.test.ts` gates (lanes ≥ 14 u from both sites, the headland, no ship crossing the word) stay as they are and must pass.
- [ ] **Step 2:** change the site. Move `plataforma-escena-angosta`'s box by (−16, +16) to `{x0: 374, y0: 366, x1: 474, y1: 466}`, keeping the margin ≥ 3 that its test asks for.
- [ ] **Step 3:** run `npx vitest run src/scenes/sign-platform.test.ts src/scenes/sea-anim.test.ts src/scenes/raft.test.ts src/lab/exhibits.test.ts -t "plataforma|Writing|lanes|raft"` and expect PASS.
- [ ] **Step 4:** commit `feat(#548): Writing's tall site 17 u west, (424, 416)`.

### Task 3: `COVER_FOCUS_U` 0.3354 and the three-signs phone test

**Files:** `src/world/view.ts`, `src/world/view.test.ts`, `src/world/signs.test.ts`, `src/world/responsive.test.ts`

**Interfaces:** Consumes Task 1's `TINKER_SIGN` and Task 2's tall site. Produces `COVER_FOCUS_U = 0.3354`.

- [ ] **Step 1: new failing test** in `src/world/signs.test.ts`, `describe("the three signs fit the phone (#548)")`. For each host `[360,780]`, `[390,844]`, `[430,932]`, `[390,750]`: with `v = coverView(w, h)` and `signs = zoneSigns(writingSite(w, h))`, for each of `portfolio`, `cv` and `blog` the host box of `signBox(s)` has `minX ≥ M`, `maxX ≤ w − M`, `minY ≥ M` and `maxY ≤ h − M`, where `M = WRITING_SITE_MARGIN`, and `labelLayout(signBox(s), v, {w, h}, PAD).mode === "sign"`. Replace the `coverView(390, 750)` test's comment ("more than half inside") with a pointer to this test.
- [ ] **Step 2: guards (D3):**
  - `view.test.ts` pins 0.3354, and its comment explains #548.
  - In `responsive.test.ts`, the lantern check runs only for `w >= 640`. The NARROW test becomes "RESUME whole, M inside, label on the sign" for the narrow hosts. Writing's `cx` floor is 0.48 when `w / h < 16 / 9` and 0.52 otherwise.
  - Update `signs.test.ts`'s pinned box at the laptop cover (`[578, 710, 61, 85]`) and the "1.45 × the 9.2-cap box" test to the turned word's measured values.
- [ ] **Step 3:** set `COVER_FOCUS_U = 0.3354` and rewrite its doc comment (#548: the narrowest value that keeps the three whole on the phones, with RESUME 12–14 px from the left edge).
- [ ] **Step 4:** run `npx vitest run src/world` and expect PASS.
- [ ] **Step 5:** commit `feat(#548): COVER_FOCUS_U 0.3354, the three signs whole on the phones`.

### Task 4: Lab exhibits, legibility pins and baselines

**Files:**
- `src/lab/exhibits.ts`: the `cartel-taller-escena` box becomes `{x0: 0, y0: 36, x1: 115, y1: 80}`; adjust `TINKER_CROP_H`, the `planta` and `chimeneas` heights, and any shipyard/factory region whose framing or neighbours test now sees the sign.
- `src/lab/exhibits.test.ts` (the `cartel-taller-escena` expectation)
- `src/kit/legibility.test.ts` (the `TINKER_SIGN` measures pin)
- `src/scenes/world-baseline.test.ts` and `src/scenes/seed-isolation.test.ts` (regenerate the baselines the way each file documents)
- `src/scenes/world.test.ts` (the determinism pin)

- [ ] **Step 1:** run the four files and list the failures. Each must be a pin of geometry Task 1 moved, not a gate.
- [ ] **Step 2:** update the boxes and heights so the framing and neighbours tests pass with the sign. Recompute the pins from the code and paste them in, with a `#548` comment.
- [ ] **Step 3:** `npx vitest run src/lab src/kit src/scenes` must PASS. The `checkSign` gates for `cartel-taller-escena` must be `[]` with no new excuse. If a gate fails, report it: do not loosen it.
- [ ] **Step 4:** commit `test(#548): exhibits and pins follow the turned sign`.

### Task 5: Docs

**Files:**
- `docs/context/portfolio.md` (Tinker sign: site (60.5, 59, 21.5) on the ridge of the boiler hall of the Fábrica de Luz, plane y const with the word along +x ×1.17, mirroring RESUME's facade, supports on the maltings and the boiler hall)
- `CONTEXT.md` (Cover frame: 0.3354, #548)
- `README.md` (the `COVER_FOCUS_U` value)
- `docs/context/blog.md` (tall (424, 416, 0))
- `docs/superpowers/specs/2026-11-18-composicion-responsive-design.md` (`COVER_FOCUS_U` and the tall site, as a dated #548 note where the values are given)
- `docs/superpowers/specs/2026-11-17-carteles-de-zona-integracion-design.md` and `2026-11-15-carteles-de-zona-rediseno-design.md`, where `src/lab/docs.test.ts` audits the site table and the §8 measures
- ADR 0003 "Consequences": one line saying that since #548 the three fit the phone
- `src/lab/docs.test.ts` and `src/docs-glossary.test.ts` (values)

- [ ] **Step 1:** update the doc tests first (`0.3925` → `0.3354`, the TINKER row from `at(TINKER_SITE)`, `PORTFOLIO: rect(...)` from `FACTORY_ROOFS[2]`) and watch them fail.
- [ ] **Step 2:** edit the docs and recompute the §8 measures with the oracle, as the tests demand.
- [ ] **Step 3:** run `npm test` and `npm run typecheck`; both must PASS.
- [ ] **Step 4:** commit `docs(#548): sign site, focus and Writing tall site`.

### Task 6: Screenshots (no code)

- [ ] Before (`origin/main`) and after, at 390×844 and at 1600×900, plus a lab zoom of `cartel-taller-escena`. Save them under `docs/superpowers/specs/assets/548-tres-carteles/{antes,despues}/` and reference them in the PR.
