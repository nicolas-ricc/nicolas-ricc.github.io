# #541 Rings story closing: FPS against main, caps, «after» captures, CONTEXT.md, glossary and ADR 0006, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close story #507 (height rings around the Plaza Mayor): measure the finished branch against `main` and against the «before» baseline, store the four «after» captures, pin the budget with `GROWTH_507`, and bring `CONTEXT.md`, the Resume glossary, a new ADR 0006, `README.md` and the spec up to date.

**Architecture:** Almost all docs. One test-only code change (`GROWTH_507` in `src/scenes/city-budget.test.ts`), one new eval test file (`src/docs-507.test.ts`) and one new `Ring` check in `src/docs-glossary.test.ts`. Numbers come from unversioned scripts in `.scratch/` (copied from `antes/mediciones.md`), browser loads and captures from headless agent-browser.

**Tech Stack:** Vitest, `npx tsx`, agent-browser (HeadlessChrome), Vite dev server, Markdown.

**Spec:** issue #541 (child 4/4 of #507); story spec `docs/superpowers/specs/2026-12-03-resume-anillos-design.md`; baseline method `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/mediciones.md`; FPS method `docs/plans/2026-11-23-480-luces-presupuesto-cierre.md`.

## Global Constraints

- Code, comments and tests in English; docs in the language of each file: `CONTEXT.md`, `docs/context/*.md`, `docs/adr/*.md`, `README.md` in English; the spec and `despues/mediciones.md` in Spanish (castellano).
- «After» captures in `docs/superpowers/specs/assets/2026-12-03-resume-anillos/despues/` with the four names of `antes/`: `inicio-1920x1080.png` (site `/`, `1920 1080 2`), `inicio-390x750.png` (site `/`, `390 750 2`), `zona-resume-1920x1080.png` (`lab/world.html?speed=0`, key `2`, `1920 1080 2`), `portada.png` (`lab/world.html?speed=0`, key `4`, `1600 900 2`).
- Cap convention: cap = measured × 1.1 with the file's rounding, dated comment with the number and «#507».
- FPS threshold: branch tick + render ≤ main + 2 ms. Over it: say so in §7 with the numbers and open a follow-up (`needs-triage`, `agent-follow-up`, body starting `Follow-up of #507`) for the static-layer cache; this child is not blocked.
- `CONTEXT.md` names none of `barrioAt`, `towerZone`, `BARRIO_STEP`, `strip-mix`, `stripNeighborhoods`, `stripZoning`, `stripRecipe` (nor the deleted `stripBlock`, `zoneKinds`-zones-the-south wording); every `Code:` line names only identifiers that exist.
- `npm test`, `npm run typecheck`, `npm run build` green; `lab/world.html` keys `2` and `4` with no console errors.

## Measured at planning time (branch HEAD f2f3849, `npx tsx .scratch/measure-541.ts`)

Same script as `antes/mediciones.md` «Script de medición».

| scene | raised before | raised after | accents before | accents after |
|---|---|---|---|---|
| shipyard | 686 | 686 | 242 | 242 |
| factory | 770 | 770 | 11 | 11 |
| city | 2 410 | 3 655 | 3 572 | 5 269 |
| sea | 97 | 97 | 2 | 2 |
| hinterland | 453 | 453 | 15 | 15 |
| tech | 1 622 | 362 | 203 | 133 |
| fair | 1 171 | 1 171 | 164 | 164 |
| world | 7 209 | 7 194 | 4 209 | 5 836 |

Static polygons: 75 928 → 81 652 (+5 724). Every cap these move was already rewritten by #540 at measured × 1.1 with a dated «#507» comment (`city-budget.test.ts`: city 4 000, strip 720, accents 5 800, polygons 89 800, world accents 6 400, CAPS city 4 000 / tech 400, «budget moved» 4 400; `tech-budget.ts`: `TECH_FACES_BEFORE` 1 495, `REGION_FACES_BEFORE` 111, `FACE_CAPS`, `ACCENT_CAP` 150; `tech.test.ts`: raised < 500). So no cap value changes; Task 1 only adds `GROWTH_507`.

Ring proportions, seed 7 (`.scratch/rings-541.ts`, same filter as the test «ring proportions with the world seed (#539)» in `src/city/ring-zoning.test.ts`): 257 drawn parcels.

| ring | n | moderno | transicion | clasico | bajo | max dev |
|---|---|---|---|---|---|---|
| A1 | 13 | 1 (7.7 / 0) | 1 (7.7 / 20) | 11 (84.6 / 80) | 0 (0 / 0) | 12.3 |
| A2 | 57 | 37 (64.9 / 70) | 17 (29.8 / 25) | 3 (5.3 / 5) | 0 | 5.1 |
| A3 | 63 | 3 (4.8 / 5) | 38 (60.3 / 50) | 21 (33.3 / 45) | 1 (1.6 / 0) | 11.7 |
| A4 | 44 | 0 | 0 | 13 (29.5 / 20) | 31 (70.5 / 80) | 9.5 |
| A5 | 80 | 0 | 0 | 15 (18.8 / 15) | 65 (81.3 / 85) | 3.8 |

## Technical decisions (declared)

- **D1 `GROWTH_507` replaces `GROWTH_540`.** The issue asks for `GROWTH_507 = { polygons, accents }` measured against `main` (e044931: 75 928 polygons, 4 209 accents, the «antes» of §7), subtracted in the two #427 tests. `GROWTH_540` (measured against #539's head) covers part of the same growth; keeping both would subtract it twice. `GROWTH_507 = { polygons: 5724, accents: 1627 }` (81 652 − 75 928, 5 836 − 4 209) takes its place; the comment records that it supersedes `GROWTH_540`.
- **D2 Two tick + render measurements.** (a) §7 row «Tick + render medio» «después»: the #538 method exactly (three fresh loads, `1600 900 2`, key `4` at first draw, `[lab] bloom: average …`), comparable with 41.6. (b) FPS against `main`: the #480 method the issue names (branch on `:5173`, a `git worktree` of `origin/main` on `:5174` with `node_modules` symlinked, viewport `1600 900 1`, three fresh loads of `lab/world.html` each, interleaved main/branch, key `4` at first draw as in (a) so both sides frame the cover), six readings plus means plus `uptime`. Both go to `despues/mediciones.md` and §7.
- **D3 Captures** with `antes/`'s `cap-538.sh` changed only in `O` (`despues/`), `L` and the session name. Each PNG is opened and checked by eye: RESUME read whole, no tower over it, in `inicio-1920x1080`, `inicio-390x750` and `zona-resume-1920x1080`. The baseline phone capture already cut RESUME at the left edge («UME»): if the after one does too, that is the framing of `coverView`, not a tower; §7 says so, and a tower over the letters would be the failure.
- **D4 Evals** live in `src/docs-507.test.ts` (closing checks of the story: CONTEXT.md, ADR, README, spec, PNGs, `GROWTH_507`) and in `src/docs-glossary.test.ts` (the Ring entry, with the existing `section` / `refsHoldIn` helpers). Spanish strings pinned there get an `ALLOW` entry in `src/english.test.ts`.
- **D5 ADR format** is 0005's: `## Status`, `## Context`, `## Decision`, `## Consequences`, then a closing `Sources:` paragraph.

## Review Focus

- **Double subtraction in #427 tests.** If `GROWTH_540` stays next to `GROWTH_507` the polygon test passes trivially. Eval: `GROWTH_540` no longer appears in `city-budget.test.ts`.
- **Stale glossary identifiers.** A `Code:` line naming a deleted identifier (`stripBlock`, `zoneKinds`) passes a human read. Eval: `refsHoldIn` on Ring; the forbidden-names check on `CONTEXT.md`.
- **Capture that hides the sign** (tower over RESUME, wrong frame, blank). Eval: PNG IHDR sizes; manual read of each PNG recorded in §7.
- **Main server serving the branch.** If `:5174` serves the branch tree, the comparison is void. Check: `first draw` polygon count on 5174 is 75 928 and on 5173 is 81 652.
- **§7 left half-done.** Eval: no `—` in the «Después» column; six FPS readings present.

---

### Task 0 (stage 3): evals, failing

**Files:** Create `src/docs-507.test.ts`; modify `src/docs-glossary.test.ts`, `src/english.test.ts` (an `ALLOW` entry for the Spanish strings and the `despues` / `antes` path stems the new test pins).

- `src/docs-507.test.ts`, describe «rings story closing (#541)»:
  - `GROWTH_507`: `city-budget.test.ts` defines `const GROWTH_507 = {`, holds `GROWTH_507.polygons` and `GROWTH_507.accents` once each, no `GROWTH_540`, no `provisional`.
  - PNGs: the four `despues/` files exist, PNG signature, IHDR 3840×2160, 780×1500, 3840×2160, 3200×1800; ≥ 50 KB; SHA-256 differs from the `antes/` file of the same name.
  - `CONTEXT.md` contains none of `barrioAt`, `towerZone`, `BARRIO_STEP`, `strip-mix`, `stripNeighborhoods`, `stripZoning`, `stripRecipe`, `stripBlock`, `zoneKinds`, `Tech builds those south`.
  - ADR: exactly one `docs/adr/0006-*.md`; has `## Status`, `## Context`, `## Decision`, `## Consequences` in that order and a line starting `Sources:`; Status names `Accepted`, `2026-12-03`, `#507`.
  - README: no `parcels and barrios`; contains `height rings`; contains `2026-12-03-resume-anillos-design.md`.
  - spec: `**Estado:** implementada (#507)`; §7 table has no `—` cell; contains four `despues/<name>.png` and four `antes/<name>.png` links, each resolving to a file, and `despues/mediciones.md`; contains `## 8.`.
- `src/docs-glossary.test.ts`: `docs/context/resume.md` has `### Ring` followed by `(Anillo.)`; its `Code:` line names the three files and every identifier of Task 3 Step 2, and `refsHoldIn` passes; `refsHoldIn` also runs on the `CONTEXT.md` entries Parcel, Strip and Axis (Recipe is already in `KIT_TERMS`).
- Run `npx vitest run src/docs-507.test.ts src/docs-glossary.test.ts`: the new checks fail (PNG, ADR, README, spec, `GROWTH_507`, Ring, CONTEXT names); the pre-existing ones pass. Commit `test(#541): evals`. Between Task 0 and Task 5 the suite is red only on these evals; each task turns its own green; `npm test` is green from Task 5 on.

### Task 1: `GROWTH_507` in the budget tests

**Files:** Modify `src/scenes/city-budget.test.ts`.

- [ ] Step 1: replace the `GROWTH_540` constant with `GROWTH_507 = { polygons: 5724, accents: 1627 } as const`, comment: `// What #507 (height rings: the rings, the south of the cut to the city) added on top, by measurement against main e044931: polygons 75 928 → 81 652, accents 4 209 → 5 836. Supersedes GROWTH_540 (#540, against 6b4d5af), which counted part of the same growth.` Replace `GROWTH_540` by `GROWTH_507` in both #427 subtractions.
- [ ] Step 2: `npx vitest run src/scenes/city-budget.test.ts src/docs-507.test.ts -t "GROWTH_507"`: the budget tests and the `GROWTH_507` eval pass.
- [ ] Step 3: commit `test(#541): GROWTH_507 against main replaces GROWTH_540 in the #427 subtractions`.

### Task 2: measurements and «after» captures

**Files:** Create `docs/superpowers/specs/assets/2026-12-03-resume-anillos/despues/mediciones.md` and the four PNGs.

- [ ] Step 1: `npx tsx .scratch/measure-541.ts` and `npx tsx .scratch/rings-541.ts` on HEAD; keep the outputs. If a figure differs from the planning-time table, amend `GROWTH_507` and its comment (Task 1) in this task's commit, and use the new figures in Tasks 4 and 5.
- [ ] Step 2: D2(a): three loads of the branch with the #538 script (`.scratch/load541.sh`, session `m541`), plus one warm-up; `uptime` before/after.
- [ ] Step 3: D2(b): `git worktree add /tmp/main-541 origin/main`, symlink `node_modules`, `npx vite --host --port 5174` there and `npx vite --host --port 5173` in `/work`; viewport `1600 900 1`; warm-up on each; loads main 1, branch 1, main 2, branch 2, main 3, branch 3; check polygon counts (75 928 / 81 652); `uptime` before/after. Stop both servers and remove the worktree afterwards. Pin: `git worktree add /tmp/main-541 e044931` (= `origin/main` today). Before starting, free the ports (`fuser -k 5173/tcp 5174/tcp`) and start Vite with `--strictPort`. Cleanup on any abort: `pkill -f "vite --host --port 517"`, `git worktree remove --force /tmp/main-541`, `git worktree prune`, `agent-browser close` in sessions `m541` and `c541`. Over the threshold: open the follow-up of Global Constraints with `board create` and write it in §7.
- [ ] Step 4: captures per D3 with the dev server on 5173 (session `c541`). Open each PNG with the image reader and describe it (whole map / Resume zone / cover; RESUME letters; any tower over them); record the bloom mode of each and the output of `agent-browser errors` after the key (or after the bloom line on the site), which must be empty.
- [ ] Step 5: write `despues/mediciones.md` in Spanish with the layout of `antes/mediciones.md` (header with SHA and tools, Método, scenes table, polygons, loads table D2(a), FPS-against-main table D2(b) with six rows and means, host load, ring proportions table, captures table, scripts that differ from `antes/`).
- [ ] Step 6: the PNG eval of `src/docs-507.test.ts` passes. Commit `docs(#541): «after» measurements, FPS against main and captures`.

### Task 3: `CONTEXT.md` and the Ring entry

**Files:** Modify `CONTEXT.md` (Parcel, Strip, Recipe, Axis), `docs/context/resume.md`.

- [ ] Step 1: Parcel: no `barrio` nor `d`; the neighborhood comes from `src/city/rings.ts` by the centroid's distance to `PLAZA_MAYOR`; the city builds every parcel of the plan north and south of `COASTAL_CUT_Y` except tech's cells (`builtParcels`); `southParcels` stays the domain of the south. Strip: same ring zoning as the core, own rng `parcelRng`, no mixing field nor step rule; tech no longer builds the strip. Recipe: the band goes to clasico, transicion and moderno; `bajo` builds `scatterHouses` with no band; no tower zone. Axis: the Avenida del Barrio is a street, no longer a zoning border. `Code:` lines: only existing identifiers (check `BARRIO_HEIGHTS` values and the band rule in `src/city/zoning.ts` before writing).
- [ ] Step 2: `docs/context/resume.md`: append `### Ring` / `(Anillo.)` / paragraph (definition of `e`, five-ring table, 18 u blend, per-parcel draw with `RING_SALT`, fixed fronts `PLAZA_FRONTS`, the landmarks tech keeps) / `Code:` `src/city/rings.ts` (`plazaDistance`, `RINGS`, `RING_BLEND`, `ringWeights`, `ringKind`, `RING_SALT`), `src/city/zoning.ts` (`neighborhoodOfParcel`, `PLAZA_FRONTS`, `builtParcels`), `src/scenes/tech-zoning.ts` (`ARENA`, `AUDITORIUM`, `PLAZAS`).
- [ ] Step 3: `npx vitest run src/docs-glossary.test.ts src/docs-507.test.ts -t "CONTEXT|Ring"` passes. Commit `docs(#541): CONTEXT.md and the Ring entry of the Resume glossary`.

### Task 4: ADR 0006 and README

**Files:** Create `docs/adr/0006-height-rings-around-the-plaza-mayor.md`; modify `README.md`, `src/lab/docs.test.ts` only if a needle changes.

- [ ] Step 1: ADR with 0005's format: Status (Accepted, decided 2026-12-03 in #507); Context (bands of `barrioAt`, tower zone, step rule, cut as border: height in columns); Decision (concentric rings by distance to the rectangle, mixture by proportion, blend, deterministic per-parcel draw, fixed fronts, the south goes to the city, houses = `scatterHouses`; rejected: rings by distance to the center, exact quotas, keeping the step rule); Consequences (measured proportions from Task 2, budget numbers and FPS, what tech keeps, exhibits removed: `monoblock`, `casas`, `escuela`, `club`); Sources (files, spec, plano, issues #507, #538, #539, #540, #541).
- [ ] Step 2: README: «(axes, Plaza Mayor, parcels and barrios)» → «(axes, Plaza Mayor, parcels and the height rings around it)»; add `2026-12-03-resume-anillos-design.md` to the specs list (after `2026-11-22-resume-centro-costero-design.md`).
- [ ] Step 3: `npx vitest run src/docs-507.test.ts src/lab/docs.test.ts` ADR and README evals pass. Commit `docs(#541): ADR 0006 height rings and README`.

### Task 5: spec closing

**Files:** Modify `docs/superpowers/specs/2026-12-03-resume-anillos-design.md`.

- [ ] Step 1: `**Estado:** implementada (#507)`.
- [ ] Step 2: §7: «Después» column filled with the Task 2 figures plus a «Diferencia» column; the six FPS readings and the means, threshold verdict; the ring proportion table (observed vs table); the four «después» links next to the four «antes»; the sign verdict per capture; link to `despues/mediciones.md`.
- [ ] Step 3: `## 8. Criterios de aceptación de #507`: one line per criterion of #507 with the test (file and `it` name) or artefact that covers it.
- [ ] Step 4: `npm test`, `npm run typecheck`, `npm run build` green; `lab/world.html` keys `2` and `4` with no console errors. Commit `docs(#541): spec implemented, §7 complete and criteria map`.

## Assumptions

Decided after the grilling (technical; any option satisfies the issue). Rejected alternative in parentheses.

- **A1 `main` is e044931.** `git rev-parse origin/main` = e044931, the commit `antes/` measured; the worktree is pinned to that SHA. (Follow the moving ref: a later main would make «main» and «antes» differ.)
- **A2 `GROWTH_507` is the story's net growth.** #539 did not touch `city-budget.test.ts` (it lowered the polygons 75 928 → 68 967); `GROWTH_540` was measured from that lowered base, so the story's net growth against main is 5 724, not 12 685. `GROWTH_495/496/515/518/519` all predate e044931 and do not overlap. (Keep `GROWTH_540` and add `GROWTH_507`: subtracts #540's growth twice.)
- **A3 Key `4` on both sides of the FPS run.** The #480 plan read the site's `[mapa] bloom:` with no key; the issue names `lab/world.html` and `[lab] bloom:`, which without a key measures the `all` frame. Pressing `4` at first draw (as #538) measures the cover on both sides. The 2 ms threshold applies to the DPR 1 figures (issue: «viewport `1600 900 1`»). (No key: a frame nobody sees on the site.)
- **A4 Noise.** Three loads per side, as the issue says; the «antes» spread was 1.0 ms (41.0–42.0). No `uptime` value invalidates a run; it is recorded. A load whose polygon count is wrong or whose bloom line never comes is redone. (More loads: the issue fixes three.)
- **A5 Follow-up for the FPS threshold** is the issue's own conditional deliverable («abre un follow-up»), opened in Task 2 only if crossed.
- **A6 Sign verdict.** #507's criterion is «El cartel RESUME no queda tapado»: the check is that no building covers a letter. The phone cover framing already cut RESUME at the left edge on main («UME», `antes/mediciones.md`); that crop comes from `coverView`, which this story does not touch. If the «después» phone capture shows the same crop, §7 says so and points to the follow-up #545 opened in stage 2 for the phone framing. A tower is told from an edge crop because the crop ends at the image border with letters missing entirely, while a tower draws a building's facade over letters inside the frame. (Change `coverView` here: outside the rings story.)
- **A7 Scratch.** `.scratch/` is in `.git/info/exclude`; `measure-541.ts` and `rings-541.ts` already exist; `load541.sh` and `cap-541.sh` are rebuilt from `antes/mediciones.md` «Script de cargas» / «Script de capturas» (`O` = output folder, `L` = log file). Commits add files by name.
- **A8 Other docs.** `grep` of `barrioAt|towerZone|BARRIO_STEP|strip-mix|stripNeighborhoods` over `docs/context/`, `docs/adr/` and `README.md` finds nothing; no ADR is superseded (none of 0001–0005 is about zoning).
- **A9 English guard** scans `src/`, `lab/`, `README.md` and `CLAUDE.md` only (`src/english.test.ts:226-230`), not `CONTEXT.md` nor `docs/`.
- **A10 Docs needles.** `src/lab/docs.test.ts` has no needle on «parcels and barrios»; nothing to adjust there unless a run says otherwise.

## Criteria map (#541)

- §7 complete, eight capture links, sign verdict, spec implemented → Tasks 2 and 5; evals «spec» and «PNGs».
- Four «después» captures, RESUME seen → Task 2 Step 4; eval «PNGs»; visual verdict in §7 (manual verification, listed in the PR).
- Caps at measured × 1.1 with «#507», `GROWTH_507` in both #427 tests, none provisional → Task 1; eval «GROWTH_507».
- CONTEXT.md without the seven names, Ring entry with valid `Code:`, ADR 0006, README → Tasks 3 and 4; evals «CONTEXT», «Ring», «ADR», «README».
- `npm test`, `npm run typecheck`, `npm run build` green → Task 5 Step 4.
- The `## 8.` criteria map of #507 and the README spec list come from the issue's «Qué hacer» 4 (spec: «una línea por criterio de aceptación de #507»; README: «la lista de specs si enumera las de Resume»); the «Diferencia» column from «Qué hacer» 3 («con la diferencia»).

## Grilling

Rounds: 1 (griller model: fable). Questions: 20. Answers by source: ISSUE 7 (Q7 partially, Q8, Q10, Q13 partially, Q18 partially, Q20, Q6 partially), CODE 7 (Q1, Q4, Q5, Q11, Q14, Q15, Q19), DOC 2 (Q12, Q18), NO SOURCE 8 → technical assumptions A1–A10 (Q2, Q3, Q9, Q16, Q17 became plan steps). Spec ambiguities: 0. Follow-ups opened: 1, #545 (phone cover framing cuts RESUME, pre-existing on main). Second round not run: the revision adds an eval task and safeguards to the same five tasks, same seams.
