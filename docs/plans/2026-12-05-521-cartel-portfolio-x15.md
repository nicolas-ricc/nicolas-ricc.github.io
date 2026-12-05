# #521 PORTFOLIO sign 50 % larger — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `TINKER_CAP` goes from 9.2 to 13.8 and every piece of the tinker sign (panels, welded frame, neon tube, bulbs, bars, plane gaps, deck and its supports) grows by the same factor 1.5, so PORTFOLIO looks the same but at par with RESUME and WRITING; the world, the lab, the navigation and the legibility gate follow.

**Architecture:** One scale factor `TINKER_SCALE = 1.5` in `src/scenes/sign-tinker.ts` multiplies every length constant of the sign and its scaffold (the old literal stays visible: `0.45 * TINKER_SCALE`). Positions (`TINKER_SITE`, `PIECE_AT`), techniques, materials and `TINKER_LETTERS` do not change. Everything else is fallout measured by a ×1.5 prototype run on 2026-12-05 (25 red tests, listed per task below): exhibit crop heights, one long diagonal top beam whose axis-aligned box now reaches the substation, plan-only rules of #242/#247 that the larger word now crosses in plan, the 430×932 phone cover (PORTFOLIO 3 px past the right edge), and the pinned measures and docs.

**Tech Stack:** TypeScript, vitest, PixiJS lab pages, `agent-browser` (level 3 and screenshots).

**Spec:** issue #521 (binding).

## Global Constraints

- `TINKER_CAP` = 13.8 (×1.5). `TINKER_TRACKING` stays 0.08 (it is a fraction of the cap, `marqueeLayout`).
- Scaled ×1.5: `TUBE`, `FAR_GAP`, `NEAR_GAP`, `FAR_T`, `NEAR_T`, `SLACK`, `HANG`, `BAR`, `BAR_BACK`, `BULB`, `BULB_STEP`, and the deck: `POST`, `FRAME_W`, `TOP_W`, `PLANK_W`, `PLANK_H`, `PLANK_LEN`, `PLANK_STEP`, `POST_STEP`, `CHAIN_W`, `CABLE_W`, `CABLE_DROP`, `CABLE_SAG`, `ROD_W`, `RUNG_W`, `RUNG_STEP`, `LADDER_RUN`, `LADDER_B`, `LADDER_GAP`, `TOP_CLEAR`, `B_REAR`, `PLANK_B`, and the inline lengths of `scaffold()` (plank start offset 0.3, end-post overhang 0.5, chain inset 0.5, ladder offset 0.9).
- Unchanged: `TINKER_SITE` (60, −24, 13.5), `PIECE_AT`, the techniques, the materials, `TINKER_LETTERS` (turns, `dz`, `dn`, `hung`), `FRAME` (0.75 is a ratio), `B_FRONT` (0), `EDGE`, the hall constants, the animator clocks. `DECK_RISE` stays 3.5 unless the gate (levels 1–3 of `cartel-taller-escena`) fails at the bottom margin.
- Gate: levels 1 and 2 (`src/lab/signs.test.ts`, `src/scenes/sign-tinker.test.ts`) and level 3 (`npm run legibility`) green for `cartel-taller` and `cartel-taller-escena`, no excused row.
- `npm test` and `npm run typecheck` green at the end of stage 4.

## Assumptions (declared)

- **A1. `BULB_AT` stays 2.** It is the index of the animated bulb among the last `o`'s bulbs, not a length. With `BULB_STEP` scaled by the same factor as the contour, `bulbs()` produces the same count at the same relative spots (`k = round(len / BULB_STEP)`, `len` ×1.5), so index 2 is the same bulb, 1.5 times farther from the start. The issue lists it among the bulb parameters that "van escalados"; scaling an index has no meaning.
- **A2. `TINKER_LETTERS` stays byte-identical, `dz`/`dn` included.** The issue: "Se quedan como están … los giros de `TINKER_LETTERS`". The per-letter jitter (≤ 0.5 z, ≤ 0.4 n) becomes relatively smaller; the test "turned ≤ 3°, moved ≤ 0.5 in z and ≤ 0.4 along n" stays as is.
- **A3. Scale factor as a named export.** `export const TINKER_SCALE = 1.5` and `TINKER_CAP = 13.8` as a literal (`9.2 * 1.5` is 13.799999999999999 in floating point, and the criterion pins 13.8). A test pins `TINKER_CAP` ≈ `9.2 * TINKER_SCALE` (1e-12).
- **A4. The top beam is split into spans.** `scaffold()` draws the top beam (z ≈ 37.5 after scaling) as one beam from the P end to the last O end; its axis-aligned box (x 26.4..86.3, y −57.6..2.3) now covers the substation fence corner (x 54..95, y −2..11; `src/scenes/world.test.ts` "no raised solid … enters the substation fence (#244)") and the `chimeneas` exhibit box. The deck beams were already split per span for this reason (comment in `scaffold()`: "a long diagonal beam's box would cover half the neighbourhood"); the top beam follows the same rule, one beam per post span `sk`, from `sEnd[0]` to `sEnd[1]`. Visually identical (collinear, same section).
- **A5. Plan-only rules of #242 and #247 exempt the sign by identity, the 3D rules keep it.** At ×1.5 the word spans s ≈ −40..+40 along u; with the site fixed, its P end (panels at z ≥ 17, plus the end posts, ladder and deck) stands in plan over y −4..+5.5 at x 26..37, past the north hall (y ≤ −16). The prototype shows no 3D overlap with any world solid ("no sign solid overlaps a world solid", which counts strips since #408), and levels 1–2 against the world pass. The plan-only rules that now trip are: `src/scenes/shipyard.test.ts` "the new region (x 4..99, y −4..99) stays empty…" and the two "north band" tests (`shipyard.test.ts` and `world.test.ts` #247), which select the band with `max.y < 0` and then expect all sign solids inside it. Fix: the #242 rule skips the sign's own solids (`ofSign`, the same identity exemption the #247 rule already uses since #392), and the band tests count the sign's solids by identity before the `max.y < 0` filter. The 3D rule and the siding/pieces rule of #247 (which requires strict z clearance since #408) keep checking the sign. Rejected alternative: moving the site or shrinking the scaffold, which the issue forbids.
- **A6. Phone cover: `COVER_FOCUS_U` 0.39 → 0.3925.** At 430×932 the larger PORTFOLIO ends 3.08 px past the host's right edge (`src/world/responsive.test.ts`, #428). Measured on the prototype: 0.392 and 0.393 pass every test of `responsive.test.ts`, `signs.test.ts` and `signs-precedence.test.ts`; 0.391 leaves PORTFOLIO out, 0.394 pushes RESUME below a quarter visible at 390×750 and 430×932. 0.3925 is the middle of the passing window. It moves the phone window by 0.25 % of the cover width; desktop hosts (≥ 16:9) do not use it. The docs that state 0.39 follow (`CONTEXT.md` Cover frame, the runtime docs pinned by `src/lab/docs.test.ts:909-1017`, `src/world/view.test.ts:63`). This is in scope: the issue cannot pass `npm test` without it. Rejected alternative: changing the phone hosts' rules of #428/#474.
- **A7. Pins are re-recorded, never loosened.** `src/world/signs.test.ts` signBox pin, `src/kit/legibility.test.ts` "existing signs measure as before", `src/scenes/world-baseline.test.ts` `cartel-taller` hash (with a `// #521` comment), `src/scenes/seed-isolation.test.ts` snapshot (`-u`), and the spec tables §8.1/§8.3 of `docs/superpowers/specs/2026-11-15-carteles-de-zona-rediseno-design.md` (values the oracle in `src/lab/docs.test.ts` computes). Each one changes only because the word is larger, which the diff of the pin shows.
- **A8. Exhibit crops.** `naves` and `cartel-taller-escena` get `h` 38 (the top beam tops out at z ≈ 37.73); `cartel-taller-escena` gets a box that holds the whole sign (prototype extents: x 26.3..86.3, y −57.6..5.5), e.g. `{ x0: 20, y0: -60, x1: 100, y1: 8 }`; the exact numbers are the smallest that pass the `framing`/`neighbors` tests of `src/lab/exhibits.test.ts`, and the comments next to them are updated. `chimeneas` should pass again after A4; if not, its `h` follows the same rule.
- **A9. Screenshots** go to `docs/superpowers/specs/assets/521-cartel-portfolio/`: `portada-antes.png` / `portada-despues.png` (`/lab/world.html`, key `4`, 1600×900 @2) and `cartel-taller-antes.png` / `cartel-taller-despues.png` (`/lab/storybook.html#cartel-taller` at cover scale, key `c`). "Antes" comes from a worktree of `origin/main` served on another port. The PR body embeds them.
- **A11. Ground posts keep off the factory siding.** At ×1.5 one front-row post lands at x 43.51..43.96, y −7.96..−7.51 (prototype), between the rails of the factory siding (`src/scenes/factory.ts:39` `SIDING_Y = -8`, rails at ±0.8 from x `WORLD.x0` to 110, `:97-101`). No 3D test sees it (it is between the strips). `footAt` (`src/scenes/sign-tinker.ts`, which already nudges a foot off hall edges) also nudges a ground foot off the siding's gauge, the plan rectangle `{ x0: WORLD.x0, y0: SIDING_Y - 1.3, x1: 110, y1: SIDING_Y + 1.3 }` (1.3: the locomotive's half-width, `factory.ts:100`), by the same smallest-shift rule. Exported as `SIDING_GAUGE` for the test. This is "se ajusta el deck" (issue) applied to its supports.
- **A12. Bulb count pinned.** Measured on `origin/main` before scaling, the marquee letters `O` (index 1) and `O` (index 8) have N1 and N8 bulbs (static plus the animated one); the eval pins the same counts after scaling, so a rounding flip in `k = round(len / BULB_STEP)` fails a test.
- **A13. Red intermediate commits.** Stage 3 commits failing evals and Tasks 1–3 leave other files red until Task 4; the branch is squash-merged and the pipeline requires `npm test` green at the end of stage 4 and before the PR (same practice as `docs/plans/2026-12-03-504-glosario-por-zona.md` A10).
- **A14. Historical specs keep 0.39.** `docs/superpowers/specs/2026-11-18-composicion-responsive-design.md` records 0,39 as the #428 decision; it gets one dated line in its §8 ("Desde #521, `COVER_FOCUS_U` = 0,3925 …") because `src/lab/docs.test.ts:998` requires the live value in it. `README.md:84` and `CONTEXT.md:70` state the live value and change to 0.3925 (`src/lab/docs.test.ts:1015-1018` pins the README paragraph, updated to `(0.3925`). Other specs that mention 0.39 as history stay.
- **A10. `city/lights.test.ts` "no lit window is hidden…"** failed once in the full prototype run and passed alone (Resume, untouched by this issue). If it fails again in the full suite it is checked on `origin/main` before anything is changed.

## Review Focus

1. The animated `l` tube and bulb (`tinkerLights`) must coincide with the static modules at the new size: a bulb that lands on a static bulb's spot, or a tube drawn at the old width, would show at the cover. Pinned by the existing "each module draws its technique from the spec's glyph" and "the moving lights" tests, with the tube width 0.45·S and bulb r 0.3·S.
2. Clicking anywhere on the larger word navigates to Portfolio, including the parts outside the old polygon (`zoneAtScreen`). New test in Task 3.
3. Scaffold posts stay off hall edges and the siding after scaling (`footAt` / the #408 rule): existing tests with `POST` = 0.3·S.
4. Nothing in the scene covers the word's bottom margin (factory gantry, chimneys): levels 1–2 against the world, and level 3.
5. The narrow phones still show PORTFOLIO whole and RESUME at least a quarter visible (A6).

---

### Task 1: Scale the sign and its scaffold

**Files:**
- Modify: `src/scenes/sign-tinker.ts` (constants at :44-47 and :218-220, `scaffold()` inline lengths and top beam)
- Test: `src/scenes/sign-tinker.test.ts`

**Interfaces:**
- Produces: `export const TINKER_SCALE = 1.5`; `TINKER_CAP` = 13.8. Every other export keeps its signature.

- [ ] **Step 1: tests (stage 3 writes them red).** In `sign-tinker.test.ts`: `TINKER_CAP` toBe 13.8, `TINKER_SCALE` toBe 1.5, `TINKER_CAP` close to `9.2 * TINKER_SCALE`. Every size literal of the sign in the file becomes `<old> * TINKER_SCALE`: `tubeQuads` width 0.45, bulb `r` 0.3, welded bars `w`/`h` 0.25 and the "behind the face" bound −0.125, `steelPosts` 0.3, rails 0.12, rungs 0.1, chains/cables 0.08, the "0.3² posts" in "the scaffold stays under the deck". The `crossed` sample in "posts … none across a hall edge" becomes s ∈ {−45, −30, −15, 0, 15, 30, 45}. New test "the top beam is split per span": the steel beams of width `TOP_W` (0.25·S) are collinear, chained end to end (each `from` equals the previous `to`), run from the first end post to the last, and none is longer in plan than 1.5 × `POST_STEP` (6·S): the spans are `(sMax − sMin)/n` with `n = round((sMax − sMin)/POST_STEP)`, so ≤ 1.5·POST_STEP inside, plus the 0.5·S end overhang. New test "no ground post foot in the siding gauge" (A11). Bulb counts of letters 1 and 8 equal the counts measured on main (A12).
- [ ] **Step 2:** run `npx vitest run src/scenes/sign-tinker.test.ts` → red.
- [ ] **Step 3:** implement: add `TINKER_SCALE`, set `TINKER_CAP = 13.8`, multiply every constant listed in Global Constraints by `TINKER_SCALE` (`0.45 * TINKER_SCALE` form), the inline lengths of `scaffold()` too; split the top beam into one beam per span over `[sEnd[0], ...sk.slice(1, -1), sEnd[1]]`. Update the `DECK_RISE` and `TINKER_CAP` doc comments.
- [ ] **Step 4:** `npx vitest run src/scenes/sign-tinker.test.ts src/lab/signs.test.ts src/world/veil.test.ts src/scenes/portfolio-accents.test.ts` → green (levels 1–2 alone, with the piece's scaffold and against the world).
- [ ] **Step 5:** commit `feat(#521): PORTFOLIO sign ×1.5`.

### Task 2: The scene and the lab around the larger sign

**Files:**
- Modify: `src/lab/exhibits.ts` (`naves`, `cartel-taller-escena`, maybe `chimeneas`), `src/scenes/shipyard.test.ts` (#242 rule, north band), `src/scenes/world.test.ts` (#247 band count), `src/scenes/world-baseline.test.ts`, `src/scenes/seed-isolation.test.ts` snapshot
- Test: `src/lab/exhibits.test.ts`, `src/scenes/world.test.ts`, `src/scenes/shipyard.test.ts`

**Interfaces:** consumes Task 1's sign.

- [ ] **Step 1:** in `shipyard.test.ts` the #242 rule `continue`s on `ofSign(x)` (comment `// #521: the sign's P end stands over the region in plan; the 3D test in sign-tinker.test.ts keeps it off every world solid`); the north-band test selects the sign's solids by identity from `scene().solids` (not from `band()`) for its count check, and `band()` keeps excluding them from the box rule. Same for `world.test.ts` #247: `all` keeps the sign by identity regardless of `max.y`. No other assertion changes.
- [ ] **Step 2:** `exhibits.ts`: `naves` `h` 38, `cartel-taller-escena` `h` 38 and the box of A8; update their comments (z ≈ 37.73). Run `npx vitest run src/lab/exhibits.test.ts` and adjust to the smallest passing values.
- [ ] **Step 3:** re-record `cartel-taller` in `world-baseline.test.ts` with a `// #521: cap 13.8, every piece ×1.5, top beam per span` comment; `npx vitest run src/scenes/seed-isolation.test.ts -u` and check the diff touches only the `shipyard` entry.
- [ ] **Step 4:** `npx vitest run src/scenes src/lab/exhibits.test.ts` → green, `world.test.ts` substation (#244) included.
- [ ] **Step 4b (early gate):** run `npm run legibility` now, before any measured value is pinned (Tasks 3–4). If `cartel-taller-escena` fails a row at the bottom margin, raise `DECK_RISE` by 0.5, re-run Tasks 1–2 tests, re-record the Task 2 hash/snapshot in a new commit, and repeat. The REPORT.md it writes is committed in Task 4.
- [ ] **Step 5:** commit `fix(#521): scene and lab fit the larger sign`.

### Task 3: Navigation and the phone cover

**Files:**
- Modify: `src/world/view.ts` (`COVER_FOCUS_U`), `src/world/view.test.ts:63`, `src/world/signs.test.ts` (signBox pin, new test), `CONTEXT.md` (Cover frame), and the docs pinned by `src/lab/docs.test.ts` for `COVER_FOCUS_U` (find them with `grep -rn "0[.,]39" docs README.md CONTEXT.md`).
- Test: `src/world/signs.test.ts`, `src/world/responsive.test.ts`, `src/world/signs-precedence.test.ts`

- [ ] **Step 1: tests.** New `describe("the larger PORTFOLIO sign as the zone link (#521)")` in `signs.test.ts`: for `ID`, `coverView(1366, 657)`, `coverView(1600, 900)`, `coverView(430, 932)`, `zoneAtScreen` at the centre of each glyph of `TINKER_SIGN` returns `"portfolio"` (copy the RESUME test's shape); and the screen box of `TINKER_SIGN` at `coverView(1366, 657)` is at least 1.45× wider and taller than the 9.2 box `[600, 688, 70, 86]` (i.e. width ≥ 127.6 px, height ≥ 23.2 px). `view.test.ts`: `COVER_FOCUS_U` is 0.3925. Update the signBox pin to the new measured box.
- [ ] **Step 2:** red; then set `COVER_FOCUS_U = 0.3925` with its comment (#521, A6), update `CONTEXT.md` and the pinned docs to 0.3925 / 0,3925.
- [ ] **Step 3:** `npx vitest run src/world src/lab/docs.test.ts src/docs-glossary.test.ts` → green except the §8 spec rows (Task 4).
- [ ] **Step 4:** commit `fix(#521): the phone cover holds the larger PORTFOLIO`.

### Task 4: Measures, docs and level 3

**Files:**
- Modify: `src/kit/legibility.test.ts` (TINKER pin), `docs/superpowers/specs/2026-11-15-carteles-de-zona-rediseno-design.md` (§8.1 rows of `cartel-taller-escena`, §8.3 PORTFOLIO row, the "caja alta 9.2" sentence → 13.8 with "(9.2 hasta #521)"), `docs/superpowers/specs/assets/carteles-legibilidad/REPORT.md` and crops, `docs/context/portfolio.md` (Tinker sign: cap 13.8 since #521).

- [ ] **Step 1:** re-pin `legibility.test.ts` with the measured values and a comment `// #521: cap 13.8 (cap 9.2 measured 15.07 / 2.40 / 2.29 / …)`.
- [ ] **Step 2:** update the §8.1/§8.3 rows to what `src/lab/docs.test.ts` computes; `npx vitest run src/lab/docs.test.ts src/kit/legibility.test.ts` → green.
- [ ] **Step 3:** `npm run legibility` again (final values): both `cartel-taller-escena` rows ✓, no excuse. Commit REPORT.md and the crops it rewrote.
- [ ] **Step 4:** commit `docs(#521): measures and level 3`.

### Task 5: Screenshots before and after

- [ ] **Step 1:** `git worktree add /tmp/main-521 origin/main`, `npm ci` there (or symlink `node_modules`), serve on 5174; this branch on 5173.
- [ ] **Step 2:** with agent-browser at 1600×900 @2: `/lab/world.html`, key `4`, screenshot → `portada-antes.png` / `portada-despues.png`; `/lab/storybook.html#cartel-taller`, key `c`, screenshot → `cartel-taller-antes.png` / `cartel-taller-despues.png`, into `docs/superpowers/specs/assets/521-cartel-portfolio/`. Check by eye that the three words are in view and that nothing covers PORTFOLIO.
- [ ] **Step 3:** commit `docs(#521): screenshots before and after`; remove the worktree.

## Grilling

Round 1 (griller model: fable): 20 questions. Sources: ISSUE 7, CODE 14, DOC 3, NO SOURCE 4 (several answers cite more than one source).

1. Loosening #242/#247 for the sign — ISSUE: "Se quedan como están el sitio (`TINKER_SITE`)", "Si algo la tapa, se ajusta el deck, no se mueve el sitio", and "Todo lo que arma el cartel escala … y el deck con sus apoyos". CODE: `src/scenes/world.test.ts:131-133` already exempts the sign from #247 by identity since #392 ("follow-up #408"). Size ×1.5 + fixed site ⇒ the P end extends to y ≈ 5.5. The 3D rule stays.
2. What the #242 region is — CODE: `src/scenes/shipyard.test.ts:146` "shipyard without the new region (#242)": the region belongs to the factory scene (substation `SUBSTATION` x 54..95, y −2..11, `src/scenes/substation.ts:14-21`; truck yard pallets x 22..45, y −4..−2, trucks, `factory.ts:103-107`). The rule keeps *shipyard* buildings out; the sign's 3D test (`sign-tinker.test.ts` "no sign solid overlaps a world solid", strips counted) keeps its posts off factory solids.
3. Where the feet land — CODE (prototype): on the ground of the factory lot, one of them between the siding rails → new A11 keep-out and test.
4. Which tests change what they assert — ISSUE: "`npm test` y `npm run typecheck` en verde". Only selection by identity changes (A5); assertions on the non-sign solids stay identical. `COVER_FOCUS_U`: A6 (NO SOURCE → technical assumption: the minimal change that keeps #428's rules).
5. Viewports — CODE: `src/world/responsive.test.ts:8-11`, 14 hosts incl. 430×932, 390×750, 360×740; the passing window was measured on all of them. Other phone widths are not specified by any spec (A6 stays an assumption; the window is narrow by geometry, not by tuning).
6. Desktop branch — CODE: `src/world/view.ts:43-49`: `a >= 16/9` returns before using `COVER_FOCUS_U`; narrower hosts (tablets, 4:3) use it and are among the 14 sizes.
7. Parity — ISSUE: "RESUME tiene altura de mayúscula `HOTEL_CAP` = 12 estirada por `SIGN_STRETCH` 1.17, y WRITING tiene `WRITING_CAP` = 17.25 … agrandarlo un 50 %". The criterion is ×1.5; spec §8.3 table records word widths of the three.
8. Prototype — NO SOURCE → technical: it was a throwaway working-tree edit (stage 1 comment on the issue lists the failing files); every red test is named in the task that fixes it.
9. Missed constants — CODE: sign-tinker.ts:44-47 and :218-220 hold every length literal; the existing tests compare tube, bulbs, bars, posts, rails, rungs, chains to scaled values, so an unscaled one fails.
10. Bulb rounding — new A12 pin.
11. Named scale — NO SOURCE → technical (A3); consumers: the test file only. Rejected: plain literals (loses the visible "×1.5 of the old value").
12. Top beam spans — test rewritten (chain, collinear, ≤ 1.5·POST_STEP), no unscaled magic.
13. Split seams — beams are opaque boxes drawn in depth order; collinear segments share faces exactly as the deck beams already do (`scaffold()` comment). Level 3 crops are reviewed in Task 4.
14. Level 3 order — moved to Task 2 Step 4b, before any measured pin.
15. Red commits — A13.
16. docs.test reds at Task 3 — only "§8.1 carries the level-2 measures…" and "§8.3 compares each word with its host…" (`src/lab/docs.test.ts`), named in the prototype run.
17. grep — A14 (10 hits, 2 live: README.md:84, CONTEXT.md:70; one spec needs a dated line).
18. Edges / precedence — `zoneAtScreen` hit-tests the signs' glyph polygons (CODE `src/world/signs.ts`, ADR 0003 "signs are the navigation"); `signs-precedence.test.ts` ran green in the prototype with the larger polygon; centres of all nine glyphs cover the word's extent.
19. Crop box and level 3 — CODE: `scripts/legibility.ts:55-56` sets the cover scale (`COVER_LAPTOP`, `COVER_PHONE`), not a fit-to-box, so a larger crop does not shrink the word.
20. lights flake — A10: compared against `origin/main` if it recurs; if it fails only here, it is investigated as a regression.

Assumptions added: A11–A14. Issues opened: none. Result: ok.
