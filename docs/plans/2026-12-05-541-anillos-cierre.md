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

### Task 1: `GROWTH_507` in the budget tests

**Files:** Modify `src/scenes/city-budget.test.ts`.

- [ ] Step 1: replace the `GROWTH_540` constant with `GROWTH_507 = { polygons: 5724, accents: 1627 } as const`, comment: `// What #507 (height rings: the rings, the south of the cut to the city) added on top, by measurement against main e044931: polygons 75 928 → 81 652, accents 4 209 → 5 836. Supersedes GROWTH_540 (#540, against 6b4d5af), which counted part of the same growth.` Replace `GROWTH_540` by `GROWTH_507` in both #427 subtractions.
- [ ] Step 2: `npx vitest run src/scenes/city-budget.test.ts src/docs-507.test.ts -t "GROWTH_507"`: the budget tests and the `GROWTH_507` eval pass.
- [ ] Step 3: commit `test(#541): GROWTH_507 against main replaces GROWTH_540 in the #427 subtractions`.

### Task 2: measurements and «after» captures

**Files:** Create `docs/superpowers/specs/assets/2026-12-03-resume-anillos/despues/mediciones.md` and the four PNGs.

- [ ] Step 1: `npx tsx .scratch/measure-541.ts` and `npx tsx .scratch/rings-541.ts` on HEAD; keep the outputs.
- [ ] Step 2: D2(a): three loads of the branch with the #538 script (`.scratch/load541.sh`, session `m541`), plus one warm-up; `uptime` before/after.
- [ ] Step 3: D2(b): `git worktree add /tmp/main-541 origin/main`, symlink `node_modules`, `npx vite --host --port 5174` there and `npx vite --host --port 5173` in `/work`; viewport `1600 900 1`; warm-up on each; loads main 1, branch 1, main 2, branch 2, main 3, branch 3; check polygon counts (75 928 / 81 652); `uptime` before/after. Stop both servers and remove the worktree afterwards.
- [ ] Step 4: captures per D3 with the dev server on 5173. Open each PNG with the image reader and describe it; record the bloom mode of each.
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
