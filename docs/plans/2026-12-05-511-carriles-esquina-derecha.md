# #511 Fair to the centre (#509) · 2/11: ship lanes to the lower-right corner — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the two ship lanes with the two-leg lanes of spec §4, which go out to the lower-right corner of the cover, and bring every test, comment and doc that describes the old route in line with the new one.

**Architecture:** One data change in `src/scenes/sea-anim.ts` (`LANE_OUT`, `LANE_BACK`; `laneAt`, `FADE_U`, `OFF_MS`, `PORT_MS` and the `shipAt` cycle do not change). The background tests of `sea-anim.test.ts` (water, depth, zone, fade in the bleed, occlusion, separation, launch, rafts, signs, coverage) already pass with the new values (spec §4, re-checked while planning: 9 failures in total, all of them tests that pin old values). The work is rewriting those 9 tests, adding one cover test, and rewriting the prose (README, Blog glossary, Blog lab comment, `sea-anim.ts` comments, two historical specs that get a deviation note). The capture comes last, from the dev server.

**Tech Stack:** TypeScript, vitest, Vite dev server, `agent-browser` (headless, see `CLAUDE.md`).

**Spec:** issue #511 (binding), `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §4, decision D7 in the #509 plan comment.

## Global Constraints

- `LANE_OUT = [{ x: 362, y: -16 }, { x: 600, y: 30 }, { x: 804.3, y: 234.3 }]` (531.3 u) and `LANE_BACK = [{ x: 834.6, y: 205.4 }, { x: 640, y: -8 }, { x: 397, y: -39 }]` (533.8 u), verbatim.
- `laneAt`, `FADE_U` (30), `TURN_U`, `OFF_MS` (15000), `PORT_MS` (30000), `LANE_SPEED`, `SHIPS`, `FERRY_ROUTE` and the ship cycle do not change.
- Code, comments and test names in English (`src/lab/english.test.ts`); specs and their notes in Spanish (rioplatense).
- Historical specs record the world of their time (precedent #472): their vertices are not rewritten; `docs.test.ts` needles over them become literals of the old values, and each gets the note «Desvío (#509): los carriles bajan hoy a la esquina inferior derecha; los vértices de esta sección son los de su época».
- Historical plans (`docs/plans/`, `docs/superpowers/plans/`) and specs older than #509 that describe the old route in Spanish («esquina inferior izquierda» in `2026-10-17-barcos-inventario.md` …) are records and are left alone; the acceptance search is «lower-left» and «between the two sites» / «entre los dos sitios» over the live docs and tests.
- `npm test` and `npm run typecheck` green.

## Technical assumptions (declared)

- **A1. The «2026-11-17» spec of the issue is `2026-11-18-composicion-responsive-design.md`.** The issue says `docs/superpowers/specs/2026-11-17-*` §8, but the `docs.test.ts` test that needles the live `LANE_OUT`/`LANE_BACK` vertices reads `2026-11-18-composicion-responsive-design.md` §8 (`src/lab/docs.test.ts:944-1000`, describe «#423 closing (#429)»); `2026-11-17-carteles-de-zona-integracion-design.md` carries no vertex. The note goes where the needle is.
- **A2. The 2026-11-15 needle** is the #451 entry of §8.2 (`entry451`, `src/lab/docs.test.ts:1145`, `LANE_OUT.slice(-3)`): its literals become the last three vertices of the old `LANE_OUT`: `(501, 347)`, `(515, 405)`, `(522.7, 506.4)`. The note goes inside that entry, next to its `**`LANE_OUT`.**` paragraph.
- **A3. `ships-reference.test.ts`** only needs the note to name `` `LANE_OUT` `` (`:132`), which it still does: no change.
- **A4. `ships.test.ts`** (floating dock and inlet not cut by any lane segment) already passes with the new lanes: no change.

## Review Focus

1. The return lane runs close to the right edge of the cover (spec §4: 22 u from the corner): a fade that starts inside the cover would show a ship popping in. Pinned by the existing `inCoverQuad(p) === d > FADE_U` loop, kept as is.
2. Old vertex values left in comments of `sea-anim.ts` that no longer describe the lane (e.g. «(522.7, 506.4)», «east of the moved headland»). Pinned by a docs test: `sea-anim.ts` does not contain `lower-left`, `522.7` nor `564, 467`.
3. The README paragraph losing the headland/Blog facts when the lane sentence is rewritten. Pinned by the rewritten README test (needles «east coast», «Blog», «lower-right», «wide site»).
4. The «entering port» test still asserting the old heading after the cycle wraps: the outbound start heading must be `atan2(46, 238)` in both places of `sea-anim.test.ts`.
5. A historical spec rewritten instead of annotated: the docs tests keep the old literals and require the note in both specs.

---

### Task 1: The lanes of spec §4 and their tests

**Files:**
- Modify: `src/scenes/sea-anim.ts` (the `LANE_OUT`/`LANE_BACK` constants and the comments above them and in the file JSDoc)
- Test: `src/scenes/sea-anim.test.ts`

**Interfaces:**
- Consumes: `inCoverQuad(x, y, aspect = 16/9)` from `src/map/geo.ts`.
- Produces: `LANE_OUT`, `LANE_BACK` with the values of Global Constraints; `laneLength("out") ≈ 531.3`, `laneLength("back") ≈ 533.8`.

- [ ] **Step 1: Rewrite the tests that pin old values**
  - «route» → LANE_OUT test: `Math.abs(L - 531.3) < 0.5`; start heading `toBeCloseTo(Math.atan2(46, 238), 6)` (comment: leaves the river mouth toward the east-southeast). Keep the loop as is.
  - «two lanes» → LANE_BACK test: `LANE_BACK[0]` `toEqual({ x: 834.6, y: 205.4 })`, `inCoverQuad(834.6, 205.4)` false, `Math.abs(L - 533.8) < 0.5`.
  - `laneAt('back')` heading test: end heading `Math.atan2(-39 - -8, 397 - 640)`, start heading `Math.atan2(-8 - 205.4, 640 - 834.6)`.
  - The rafts/headland test: keep the ≥ 14 u loop; replace the position controls `[out 290, out 400, back 125]` with checks that the outbound lane passes through (600, 30) and the return lane through (640, −8): `samples.out.some(p => Math.hypot(p.x - 600, p.y - 30) < 0.5)` and the same for `back` at (640, −8); and both lanes stay north of the wide site: for every sample with `x` in 530..610, `y < PLATFORM_SITES.wide.y` (105).
  - «entering port»: heading `Math.atan2(46, 238)`.
  - Replace the describe «LANE_OUT shifted east for the raft (#454)» with `describe("lanes to the lower-right corner (#509)")`, `it("LANE_OUT and LANE_BACK are the vertices of spec §4")`: `toEqual` of the full arrays.
- [ ] **Step 2: Add the cover test** in the same describe: `it("the sea end of each lane is outside coverQuad(16/9) and its 2nd vertex inside")`: `inCoverQuad(LANE_OUT.at(-1))` false, `inCoverQuad(LANE_BACK[0])` false, `inCoverQuad(LANE_OUT[1])` true, `inCoverQuad(LANE_BACK[1])` true.
- [ ] **Step 3: Run** `npx vitest run src/scenes/sea-anim.test.ts`. Expected: the rewritten tests FAIL (old lanes), the rest pass.
- [ ] **Step 4: Set the lanes** in `sea-anim.ts` to the Global Constraints values and rewrite the comments: the file JSDoc paragraph on the lanes and the two block comments above the constants. They say: two straight legs each; the outbound lane leaves the river mouth (362, −16) east-southeast to (600, 30), then southeast to the sea end (804.3, 234.3), outside the 16:9 cover so the sea fade falls in the bleed; the return lane enters at (834.6, 205.4), outside the cover, goes northwest to (640, −8) and west to the mouth (397, −39); both pass north of Writing's wide site and leave the cover by its bottom edge near the lower-right corner, the return 22 u from it and the outbound about 42 u further left on screen; validated with `sea-anim.test.ts` (#509, spec 2026-12-04 §4). No old vertex, no «lower-left», no «between» the Writing sites. Keep the «Do not move vertices without revalidating» warning.
- [ ] **Step 5: Run** `npx vitest run src/scenes` → PASS; `npm run typecheck` → PASS.
- [ ] **Step 6: Commit** `feat(#511): ship lanes to the lower-right corner`.

### Task 2: Docs and their tests

**Files:**
- Modify: `src/lab/docs.test.ts`, `README.md` (paragraph with `` `LANE_OUT` ``, ~line 38-45), `docs/context/blog.md` (`### Lanes`), `src/lab/blog.ts` (line 3 comment), `docs/superpowers/specs/2026-11-18-composicion-responsive-design.md` (§8.1 «Carriles» bullet), `docs/superpowers/specs/2026-11-15-carteles-de-zona-rediseno-design.md` (§8.2, #451 entry, `**`LANE_OUT`.**` paragraph).

**Interfaces:**
- Consumes: the lanes of Task 1.

- [ ] **Step 1: Tests**
  - «fleet documentation (#65, #83)»: README and the Blog lab match `/lower-right/` (test names say lower-right).
  - #423 closing: replace `...LANE_OUT.map(v), ...LANE_BACK.map(v)` with the literals of the old vertices (`"(362, -16)", "(398, 40)", …, "(522.7, 506.4)"` and `"(564, 467)", …, "(397, -39)"`), with the comment «literals since #509: the spec records the lanes of its time», and add a needle for the note.
  - #451 entry: replace `...LANE_OUT.slice(-3).map(...)` with `"(501, 347)", "(515, 405)", "(522.7, 506.4)"` and add the note as a needle.
  - README paragraph test, renamed «README describes the headland on the island's east coast as Blog, and the lanes to the lower-right corner, north of the wide site»: needles «east coast», «Blog», «lower-right», «wide site»; `not.toMatch(/between (Writing's|the) two (Writing )?sites/)`.
  - New describe «no doc describes the old lanes (#511)»: README, `src/lab/blog.ts`, `docs/context/blog.md`, `CONTEXT.md` and `src/scenes/sea-anim.ts` do not match `/lower-left|between (Writing's|the) two (Writing )?sites|entre los dos sitios/`; `sea-anim.ts` contains neither `522.7` nor `564, 467`; the Blog glossary `### Lanes` entry contains `(804.3, 234.3)`, `(834.6, 205.4)` and «lower-right». (`src/scenes/platform-animator.ts` says «between the two Writing sites» about moving the raft, not about ships: out of the list.)
  - Capture: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/carriles.png` exists and is a PNG (the `png()` helper of the file, if in scope; else `readFileSync` and the PNG signature). This one stays red until Task 3.
- [ ] **Step 2: Run** `npx vitest run src/lab/docs.test.ts` → the new needles FAIL.
- [ ] **Step 3: Rewrite the docs**
  - README: the lane sentences say the ships run along two lanes of two straight legs each: `LANE_OUT` leaves the river mouth along the island's east coast and goes down to the lower-right corner of the screen until it leaves the cover, north of Writing's wide site, and `LANE_BACK` comes back from that corner, about 30 u further east, to the river mouth, where they fade out ("coming into port"). Drop «The lanes pass between Writing's two sites». Keep the headland sentence («island's east coast, Blog's, with the lighthouse at its tip, (410, 290)»).
  - `docs/context/blog.md` `### Lanes`: same content as the `sea-anim.ts` comment, with both lanes' vertices; history line «introduced in #87, reshaped in #425 (story #423), sent to the lower-right corner in #511 (story #509)».
  - `src/lab/blog.ts` comment: «toward the lower-right».
  - The two specs: the note line, verbatim, as an italic line in the place named above.
- [ ] **Step 4: Run** `npx vitest run src/lab` → PASS except the capture test.
- [ ] **Step 5: Commit** `docs(#511): lanes to the lower-right corner in README, glossary and specs`.

### Task 3: The capture (session, not a subagent)

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/carriles.png`

- [ ] **Step 1:** `npm run dev -- --host --port 5173`; `agent-browser set viewport 1600 900 2`; open `http://localhost:5173/lab/world.html?speed=0`, press `4`.
- [ ] **Step 2:** Advance the page's ticker with the time-lapse method of `CLAUDE.md` (call the ticker listener with a fixed `deltaMS`) until one ship is on the outbound leg (600, 30)→(804.3, 234.3): the outbound lane's first leg is 242.4 u, so `dist` in 260..500 u, i.e. 217..417 s after the ship leaves the mouth. Ship 0 starts at phase 0 (dist 0): advance 300 s.
- [ ] **Step 3:** Screenshot to the path above; look at it and check the ship is visible on that leg.
- [ ] **Step 4:** Full suite `npm test`, `npm run typecheck` → PASS. Commit `docs(#511): carriles.png capture`.
