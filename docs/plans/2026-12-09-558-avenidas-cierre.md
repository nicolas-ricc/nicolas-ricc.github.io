# #558 Visible-avenues story closing: captures, FPS against main, measurements, Avenue cap glossary, ADR 0007, README and spec, implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close story #551 (visible avenues of the Plaza Mayor trio): store the eight before/after captures, measure FPS and the static budget against the branch point, write `despues/mediciones.md`, and bring the Resume glossary, `CONTEXT.md`, a new ADR 0007, `README.md` and the spec up to date, with an eval test that pins all of it.

**Architecture:** Docs and assets only, plus test files: a new eval `src/docs-551.test.ts`, a new `Avenue cap` check in `src/docs-glossary.test.ts`, an `ALLOW` entry in `src/english.test.ts`. Numbers come from unversioned scripts in `.scratch/` (copied from the rings `antes/mediciones.md`); captures and loads from headless agent-browser against two Vite servers: a `git worktree` of f03acbb on `:5174` and the branch on `:5173`.

**Tech Stack:** Vitest, `npx tsx`, agent-browser (HeadlessChrome) with the PixiJS DevTools extension, Vite dev server, Markdown.

**Spec:** issue #558 (closing child of #551); story spec `docs/superpowers/specs/2026-12-08-resume-avenidas-visibles-design.md`; story plan in the #551 comments; precedent `docs/plans/2026-12-05-541-anillos-cierre.md`, `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/mediciones.md` and `despues/mediciones.md`, `src/docs-507.test.ts`, `docs/adr/0006-height-rings-around-the-plaza-mayor.md`.

## Global Constraints

- Code, comments and tests in English; `CONTEXT.md`, `docs/context/*.md`, `docs/adr/*.md`, `README.md` in English; the spec and `mediciones.md` in Spanish.
- Captures dir `docs/superpowers/specs/assets/2026-12-08-resume-avenidas/` with `antes/` (worktree of f03acbb, `npx vite --host --port 5174 --strictPort`, `node_modules` symlinked) and `despues/` (branch on `:5173`), the same four names in both: `inicio-1920x1080.png` (site `/`, `1920 1080 2`), `resume-1920x1080.png` (site `/cv/`, `1920 1080 2`), `zona-resume-1920x1080.png` (`lab/world.html?speed=0`, key `2`, `1920 1080 2`), `portada.png` (`lab/world.html?speed=0`, key `4`, `1600 900 2`). PNG sizes: 3840 × 2160 for the three 1920-wide, 3200 × 1800 for `portada.png`.
- Capture script = rings `cap-538.sh`, changing only `O`, `L`, the session name and the port.
- FPS: #541 method (b): `1600 900 1`, one warm-up per server, six interleaved fresh loads (main 1, branch 1, …), key `4` at `first draw`, `[lab] bloom: average … (tick … + render …)`; `uptime` before and after. Threshold: branch tick + render > main + 2 ms → write it and open a follow-up (`needs-triage`, `agent-follow-up`, body starting `Follow-up of #551`), linked in `mediciones.md`.
- Avenue cap rule (from `src/city/avenue-cap.ts`): `cap(D) = (W·(1 − v) + D) / (1.4·(nₓ + n_y))`, W = `a.w` = 18, v 0.2, floor 5; caps plaza south k 1.00 → 10.3; Diagonal Norte south-west k 0.69 → 14.9; Diagonal Sur south-east k 1.31 → 7.9.
- ADR 0007 file name exactly `docs/adr/0007-camera-plane-over-the-plaza-mayor-trio.md`.
- End state: `npm test`, `npm run typecheck`, `npm run build` green; `lab/world.html` keys `2` and `4` with `agent-browser errors` empty; both servers stopped, worktree removed (`git worktree remove --force`, `git worktree prune`).

## Measured at planning time (`npx tsx .scratch/measure-558.ts`, the rings «Script de medición»)

| scene | raised f03acbb | raised branch | accents f03acbb | accents branch |
|---|---|---|---|---|
| shipyard | 686 | 686 | 242 | 242 |
| factory | 770 | 770 | 11 | 11 |
| city | 3 655 | 3 383 | 5 269 | 4 748 |
| sea | 97 | 97 | 2 | 2 |
| hinterland | 453 | 453 | 15 | 15 |
| tech | 362 | 360 | 133 | 131 |
| fair | 1 171 | 1 171 | 164 | 164 |
| world | 7 194 | 6 920 | 5 836 | 5 313 |

Static polygons: 81 652 → 74 311 (−7 341). The two servers are told apart by these `first draw` counts. The budget only drops, so no cap in `city-budget.test.ts` moves and no `GROWTH_*` constant is added.

Test-pinned figures the docs quote (re-read from the test files in Task 1, not recomputed): crossing-plaza coverage `diagonalNorte × bulevar 0.855`, `diagonalSur × bulevar 0.820`, `diagonalSur × sur 0.433` (`src/city/trio.test.ts`, «the crossing plazas hold the crossing points of the widened bands»; 0.95 / 0.91 / 0.65 on main, #551 plan comment); visibility of the far strip 100 % / 100 % / 100 % with plinths as exceptions, 100 % / 96.0 % / 97.8 % without them, 44.6 % / 93.0 % / 43.1 % before the cap (`src/city/avenue-visibility.test.ts` header); k 1 / 0.6924 / 1.3085 (`src/city/avenue-cap.test.ts`).

## Technical decisions (declared)

- **D1 «main» is f03acbb.** The issue pins the captures to the branch point f03acbb; `origin/main` has since moved (ec51703, 6b4a470, 800fb65, including the perf change #562). The FPS run reuses the same worktree, so «antes», «main» and the far-parcel pins of #556 are one tree and the delta is this story's alone.
- **D2 One worktree, two uses.** `/tmp/main-558` at f03acbb serves both the «antes» captures and the main side of the FPS run, then is removed.
- **D3 `/cv/` framing.** If `/cv/` does not frame the Resume zone, the capture named `resume-1920x1080.png` is taken from `/` and the table says which URL was used (issue decision 1). The test only pins the name and size.
- **D4 Glossary band rule.** `CONTEXT.md` Recipe states the band as `{ lo, hi }` with `hi` the final cap; it does not state `min(lo, …)`. Recipe gets one sentence: where the avenue cap bites the band scales to `{ lo·maxH/hi, maxH }` (see Avenue cap). Parcel does not state the band; it is left alone.
- **D5 English guard.** `src/english.test.ts` scans `src/`, `lab/`, `README.md`, `CLAUDE.md`. `src/docs-551.test.ts` pins Spanish strings (`implementada`, `antes`, `despues`, `inicio`, `portada`, `zona`, `mediciones`, `Resultados`): an `ALLOW` entry for that file covers exactly those strings.

## Review Focus

- **Main server serving the branch.** If `:5174` serves `/work`, the comparison is void. Check: `first draw` says 81 652 on `:5174` and 74 311 on `:5173` for every load and capture.
- **Capture of the wrong frame or a blank canvas.** Eval pins the sizes and that after ≠ before; the eye check of each PNG is recorded in the captures table (asphalt of the three avenues beyond the hotel in the after Resume captures, none in the before ones).
- **Stale `Code:` identifiers** in Avenue cap. Eval: `refsHoldIn` plus the exact identifiers `AVENUE_CAP`, `cameraFrame`, `avenueCap`, `maxHFor`, `assign`.
- **Empty or `—` cells in `mediciones.md` or §9.** Eval: no `| — |` cell in the spec's §9 tables; the FPS table has six readings.
- **Leftover servers / worktree.** End of Task 1: `git worktree list` shows only `/work`; `pgrep -f "vite --host --port 517"` empty.

---

### Task 0 (stage 3): evals, failing

**Files:** Create `src/docs-551.test.ts`; modify `src/docs-glossary.test.ts`, `src/english.test.ts`.

- [ ] Step 1: `src/docs-551.test.ts`, `describe("visible avenues story closing (#551)")`, same helpers as `src/docs-507.test.ts` (`ROOT`, `read`, `sha`), constants `SPEC = "docs/superpowers/specs/2026-12-08-resume-avenidas-visibles-design.md"`, `BEFORE_DIR`/`AFTER_DIR` = `docs/superpowers/specs/assets/2026-12-08-resume-avenidas/{antes,despues}`, `CAPTURES = { "inicio-1920x1080.png": [3840, 2160], "resume-1920x1080.png": [3840, 2160], "zona-resume-1920x1080.png": [3840, 2160], "portada.png": [3200, 1800] }`. Tests:
  - «the eight captures exist at viewport × 2, ≥ 50 KB, and each after differs from its before»: for both dirs, signature `89504e470d0a1a0a`, IHDR width/height at bytes 16/20, size ≥ 50 000; `sha(after) !== sha(before)`.
  - «docs/context/resume.md defines Avenue cap after Ring, and its Code: files hold the identifiers»: `section(resume, "Avenue cap")` starts with `(Plano de cámara.)`; heading index of `### Avenue cap` > that of `### Ring`; contains `cap(D) = (W·(1 − v) + D) / (1.4·(nₓ + n_y))`, `10.3`, `14.9`, `7.9`, `FIXED_PARCELS`, `PLAZA_FRONTS`; Code refs: `src/city/avenue-cap.ts` ⊇ `AVENUE_CAP`, `cameraFrame`, `avenueCap`; `src/city/zoning.ts` ⊇ `maxHFor`, `assign`; each file exists and holds each identifier as a whole word.
  - «CONTEXT.md Axis says the trio is 18 u wide since #551 and takes the Avenue cap»: Axis section contains `18 u`, `#551`, `Avenue cap`.
  - «ADR 0007 has Status, Context, Decision and Consequences in order, then Sources»: exactly one `docs/adr/0007-*.md`, named `0007-camera-plane-over-the-plaza-mayor-trio.md`; headings in order; `/^Sources: /m`; Status contains `Accepted`, `2026-12-08`, `#551`, `2026-12-08-resume-avenidas-visibles-design.md`.
  - «README lists the spec and names the avenue cap»: contains `2026-12-08-resume-avenidas-visibles-design.md` after `2026-12-03-resume-anillos-design.md`, and `avenue cap`, and `18 u`.
  - «the spec is implemented and §9 links both sets of captures and the measurements»: contains `**Estado:** implementada (#551)` and not `**Estado:** propuesta`; `## 9. Resultados` exists and is the last `## ` heading; in §9: the eight links `(assets/2026-12-08-resume-avenidas/antes/<name>)` / `(…/despues/<name>)` each resolving to a file; `assets/2026-12-08-resume-avenidas/despues/mediciones.md` linked and existing; no table cell `| — |`; mentions every `### 6`-criterion number 1..6 as a line starting `- **Criterio N**`.
  - «mediciones.md records six FPS readings and the means»: `despues/mediciones.md` exists; its section from the heading `## FPS contra \`main\`` to the next `## ` has six rows whose second cell is `main` or `rama` (three each) and a `Delta (rama − main)` row; contains `uptime`; no `| — |` cell outside the «Cargas» means row.
- [ ] Step 2: `src/docs-glossary.test.ts`: add `"Avenue cap"` to the resume `terms` list (`["Rail lands", "Hotel sign", "Ring", "Avenue cap"]`); add a `describe("avenue cap vocabulary (#558)")` with one `it` like the Ring one: starts with `(Plano de cámara.)`, Code refs as above, `refsHoldIn`.
- [ ] Step 3: `src/english.test.ts` `ALLOW`: one entry for `src/docs-551.test.ts` and one added to (or created for) `src/docs-glossary.test.ts`, each a list of regexes that match exactly the Spanish literals that file pins (asset paths with `antes`/`despues`, `**Estado:** implementada (#551)`, `## 9. Resultados`, `## FPS contra`, `(Plano de cámara.)`, …), found by running `npx vitest run src/english.test.ts` and reading its offenses; comment `// #558: the Spanish spec, asset paths and headings the closing checks pin`. No broader pattern than the literal.
- [ ] Step 4: `npx vitest run src/docs-551.test.ts src/docs-glossary.test.ts src/english.test.ts`: the new checks fail (missing PNGs, entry, ADR, README, spec, mediciones); everything pre-existing passes; `english.test.ts` passes. Commit `test(#558): evals`.

### Task 1: captures, FPS against main and `despues/mediciones.md`

**Files:** Create the eight PNGs and `docs/superpowers/specs/assets/2026-12-08-resume-avenidas/despues/mediciones.md`. Scripts in `.scratch/` (unversioned): `measure-558.ts` (exists), `cap-558.sh`, `load558.sh`.

- [ ] Step 1: `fuser -k 5173/tcp 5174/tcp`; worktree `/tmp/main-558` at f03acbb exists with `node_modules` → `/work/node_modules` (create it if not: `git worktree add /tmp/main-558 f03acbb`). Start `npx vite --host --port 5174 --strictPort` in `/tmp/main-558` and `npx vite --host --port 5173 --strictPort` in `/work`, each with `nohup … &`, its log in `.scratch/` and its PID saved to `.scratch/vite-<port>.pid` (cleanup kills those PIDs, not a `pkill -f` pattern that can match the invoking shell).
- [ ] Step 2: `cap-558.sh` = rings `cap-538.sh` with `O` taken from a 6th argument (`antes`/`despues` dir), port in the URL argument, `L=/work/.scratch/captures-558.log`, session `c558`. Run the four names on `:5174` into `antes/` and on `:5173` into `despues/` (`/cv/` is `http://localhost:<port>/cv/`). After each lab key, `agent-browser errors` → log. Check the log: `first draw` 81 652 for `antes`, 74 311 for `despues`.
- [ ] Step 3: open every PNG with the image reader; write one line per image: what is framed, the three avenues (Avenida de la Plaza west of the hotel, Diagonal Norte, Diagonal Sur), whether their asphalt shows beyond the hotel. If `/cv/` does not frame Resume (it shows the whole map like `/`), re-shoot `resume-1920x1080.png` from `/` on both sides and note the URL used in the table.
- [ ] Step 4: `load558.sh <n|warm> <port>` = rings `load541.sh` (session `m558`, viewport `1600 900 1`). `uptime`; warm-up on 5174, warm-up on 5173; loads 5174, 5173, 5174, 5173, 5174, 5173; `uptime`. A load with the wrong polygon count or no bloom line in 180 s is redone in place (same slot, so the interleaving holds), at most three redos per slot, and each discarded load is listed in `mediciones.md`; a slot that fails four times is written as such and the means use the remaining readings. Means per side; delta. Over 2 ms → follow-up per Global Constraints.
- [ ] Step 5: visibility: `npx vitest run src/city/avenue-visibility.test.ts` (green) and copy the figures from its header comment; caps from `npx tsx` one-liner over `AXES` with `cameraFrame` and the front formula (D 0) — 10.29 / 14.86 / 7.86.
- [ ] Step 6: write `despues/mediciones.md` in Spanish, layout of the rings `despues/mediciones.md`: header (SHA f03acbb and branch HEAD, agent-browser version, `navigator.userAgent`, Vite, `npx tsx`), Método, sólidos y acentos f03acbb vs rama with Diferencia, polígonos, FPS contra `main` (six rows, means, delta, verdict), carga del host (`uptime` lines), visibilidad (three axes: antes 0 % del laboratorio, antes del tope 44.6/93.0/43.1, después), cobertura de plazas de cruce (main vs rama), topes (eje, k, lado de la cámara, tope de frente), capturas (archivo, lado, URL, tecla, viewport, bloom, first draw polygons, errores, descripción), scripts that differ from the rings ones. No empty cell.
- [ ] Step 7: stop both servers (`pkill -f "vite --host --port 517"`), `agent-browser close` in sessions `c558` and `m558`, `git worktree remove --force /tmp/main-558`, `git worktree prune`. `npx vitest run src/docs-551.test.ts -t "eight captures|mediciones.md records"` passes. Commit the PNGs and `mediciones.md`: `docs(#558): before/after captures, FPS against main and measurements`.

### Task 2: Avenue cap glossary entry and `CONTEXT.md`

**Files:** Modify `docs/context/resume.md`, `CONTEXT.md`.

- [ ] Step 1: `docs/context/resume.md`, after the Ring entry: `### Avenue cap`, first line `(Plano de cámara.)` then the paragraph: what it is (the camera plane on the camera side of the plaza avenue and both diagonals, `trainCap` generalised); the rule `cap(D) = (W·(1 − v) + D) / (1.4·(nₓ + n_y))` with W = `a.w` (18), v 0.2, floor 5, n the axis's unit normal toward the camera (`n·(1, 1) > 0`), D from the road's camera-side edge to the nearest vertex of the parcel polygon; table `| Axis | Camera side | k | Front cap |` with plaza south 1.00 10.3, Diagonal Norte south-west 0.69 14.9, Diagonal Sur south-east 1.31 7.9; only parcels on the camera side whose centroid projects onto the segment, min over the three; `maxHFor` takes it as a third minimum next to the neighbourhood cap and `trainCap`; exceptions `FIXED_PARCELS`, the hotel lot (`HOTEL_LOT`) and the tech cells; `PLAZA_FRONTS` take it; where it is below the kind's `hi` the band becomes `{ lo·maxH/hi, maxH }`; ADR 0007. Then `Code: \`src/city/avenue-cap.ts\` (\`AVENUE_CAP\`, \`cameraFrame\`, \`avenueCap\`), \`src/city/zoning.ts\` (\`maxHFor\`, \`assign\`).`
- [ ] Step 2: `CONTEXT.md` Axis: one sentence: since #551 the Plaza Mayor trio (`plaza`, `diagonalNorte`, `diagonalSur`) is 18 u wide (the plaza avenue at y 225, band 216..234) and its camera side takes the Avenue cap (Resume glossary). Recipe: after the band sentence, «where the Avenue cap (Resume glossary) bites, the band is scaled to `{ lo·maxH/hi, maxH }` instead». `grep -n "min(lo" CONTEXT.md` stays empty.
- [ ] Step 3: `npx vitest run src/docs-glossary.test.ts src/docs-551.test.ts -t "Avenue cap|Axis"` passes. Commit `docs(#558): Avenue cap in the Resume glossary, CONTEXT.md Axis and Recipe`.

### Task 3: ADR 0007 and README

**Files:** Create `docs/adr/0007-camera-plane-over-the-plaza-mayor-trio.md`; modify `README.md`.

- [ ] Step 1: ADR, 0006's format, title `# 0007. Camera plane over the Plaza Mayor trio`. `## Status`: Accepted. Decided 2026-12-08 in story #551 (spec `2026-12-08-resume-avenidas-visibles-design.md`), implemented in #556 to #558; does not supersede 0006: it adds a cap on top of the rings. `## Context`: camera from the south-east, `project()` collapses (1.4, 1.4, 1); the first row on the camera side hides each avenue whole; 0 % visible in the lab. `## Decision`: 18 u for the three (plaza avenue grows north to y 225); per-parcel camera plane, formula and values, nearest vertex; band scaling; exceptions; fronts take it; no backing on the far side; rejected (spec §8): A fixed low row, C stepped setbacks. `## Consequences`: visibility percentages (Task 1); re-anchors library (43, 201), mansard (73, 171), balconyBlock (103, 351); hotel sliver 8.5 u²; crater (40, 198) → (40, 200); sub-6 sliver rule; crossing-plaza coverage figures; budget (polygons, raised, accents) and FPS from `despues/mediciones.md`; fingerprints re-recorded. Final paragraph `Sources: …` (files `src/city/avenue-cap.ts`, `src/city/zoning.ts`, `src/scenes/city-plan.ts`, the three tests; spec; lab; measurements; plans `docs/plans/2026-12-09-556-trio-18u.md`, `docs/plans/2026-12-09-557-avenue-cap.md`, this plan; issues #551, #556, #557, #558).
- [ ] Step 2: README: add `` `2026-12-08-resume-avenidas-visibles-design.md`, `` after `` `2026-12-03-resume-anillos-design.md`, ``; extend «(axes, Plaza Mayor, parcels and the height rings around it)» with «; the Plaza Mayor trio of avenues is 18 u wide and its camera side is held down by the avenue cap». Check `src/lab/docs.test.ts` needles still pass.
- [ ] Step 3: `npx vitest run src/docs-551.test.ts src/lab/docs.test.ts src/english.test.ts` ADR and README checks pass. Commit `docs(#558): ADR 0007 camera plane and README`.

### Task 4: spec closing

**Files:** Modify `docs/superpowers/specs/2026-12-08-resume-avenidas-visibles-design.md`.

- [ ] Step 1: `**Estado:** propuesta` → `**Estado:** implementada (#551)`.
- [ ] Step 2: append `## 9. Resultados` (Spanish): visibilidad por eje (antes 0 % del laboratorio; antes del tope y después, medidos); tabla de topes (eje, lado, k, tope de frente); cobertura de las plazas de cruce (main → rama); tabla FPS (medias, delta, veredicto); presupuesto; tabla de capturas con los ocho enlaces `(assets/2026-12-08-resume-avenidas/antes/<name>)` y `(assets/2026-12-08-resume-avenidas/despues/<name>)` y una línea de lo que se ve; enlace a `assets/2026-12-08-resume-avenidas/despues/mediciones.md`; decisiones del plan de #551 (re-anclajes library (43, 201), mansard (73, 171), balconyBlock (103, 351); astilla del hotel; cráter; regla de astillas); one line per §6 criterion `- **Criterio N** — <test file> «<it name>»` (1 avenue-visibility, 2 avenue-cap, 3 office-heights «built heights land in the band», 4 trio «the parcels far from the trio do not change», 5 the captures + `mediciones.md`, 6 glossary + ADR 0007 + `docs-glossary.test.ts`). `it` names copied from the test files.
- [ ] Step 3: `npm test`, `npm run typecheck`, `npm run build` green. Commit `docs(#558): spec implemented with §9 results`.

## Criteria map (#558)

- Eight captures, described → Task 1; eval «captures».
- FPS six readings, means, `uptime`, verdict → Task 1; eval «mediciones».
- `mediciones.md` complete → Task 1.
- Avenue cap, CONTEXT.md Axis, docs-glossary → Tasks 0 and 2.
- ADR 0007, README, spec → Tasks 3 and 4.
- `docs-551.test.ts`, suite, typecheck, build, lab keys 2 and 4 errors empty → Tasks 0, 1 (errors), 4.
- Servers stopped, worktree removed → Task 1 Step 7.
- Commits reference #558; PR into `feature/551-avenidas-visibles` → every commit; stage 8.

## Assumptions

Decided in the grilling (technical; any option satisfies the issue). Rejected alternative in parentheses.

- **A1 «main» = f03acbb** for captures and FPS (issue decision 1: «a `git worktree` of `origin/main` at the branch point f03acbb»; decision 2: «main worktree on `:5174`», the same one). `git merge-base --is-ancestor ec51703 HEAD` is false: the branch carries none of main's later commits. (Current `origin/main`: would mix #560/#561/#562 into the delta.)
- **A2 Scripts.** `measure-558.ts` is the rings `antes/mediciones.md` «Script de medición» (already extracted to `.scratch/` at planning); `cap-538.sh` is its «Script de capturas»; `load541.sh` is the rings `despues/mediciones.md` «Script de cargas». Subagents work in `/work`, so `.scratch/` is shared.
- **A3 Noise.** #541's method (b) spread was main 40.4–41.2 / rama 39.7–40.1 ms (rings `despues/mediciones.md`). No `uptime` value invalidates a run; it is recorded (as #541, plan A4). (A load ceiling: no precedent.)
- **A4 Server check.** Both the site (`src/main.ts:48`, `[mapa] first draw … static polygons`, dev only) and the lab (`src/lab/page.ts:66`) log the static count, equal to the measurement script's (rings `antes/mediciones.md`: «El `first draw` del navegador informó también 75 928»). Every capture and load is checked against 81 652 / 74 311.
- **A5 Shared `node_modules`.** `package-lock.json` is identical at f03acbb and HEAD, so the optimised deps are the same; #541 ran the same two-server setup. (Separate install: minutes, no gain.)
- **A6 Ownership.** Ports 5173/5174 and `/tmp/main-558` belong to this run (the worktree was created at planning); the issue asks for `git worktree remove --force` and `git worktree prune` at the end.
- **A7 Site captures are not byte-reproducible** (real clock; rings `antes/mediciones.md` says so); the eye check is the evidence, the SHA check only proves after ≠ before was not a copy. The loader of #560 (ec51703) is in neither tree.
- **A8 `/cv/`** is a site route (`src/router.ts` `zoneFromPath`; `src/main.ts:195` «a direct load of /cv/»). Any fallback to `/` is applied on both sides. *Corrected in stage 6:* wrong — the Resume route is `/area/resume/` (`src/map/zones.ts`); `/cv/` falls back to the cover. `resume-1920x1080.png` was re-shot from `/area/resume/` on both sides.
- **A9 Red commits.** Stage 3 of the pipeline commits failing evals; the repo has no `.github/workflows`, so no per-commit CI; the suite is green from Task 4 on.
- **A10 Quoted figures** (re-anchors, crater, hotel sliver, sliver rule, main-side coverage 0.95/0.91/0.65) come from the #551 plan comment and the comments in `src/city/zoning.ts:109,126` and `src/city/trio.test.ts`; the evals pin structure, not those numbers; the reviewer checks them.
- **A11 Glossary duplicate checks.** Issue decision 4 asks for the Avenue cap check in `docs-glossary.test.ts` and decision 8 for it in `docs-551.test.ts`: both stay. `section`/`refsHoldIn` are file-local in `docs-glossary.test.ts` (not exported): `docs-551.test.ts` keeps a small local copy. The Recipe sentence (D4) keeps the entry true, not an issue requirement; no eval pins it.
- **A12 `(Plano de cámara.)`** is required by issue decision 4; CONTEXT.md's intro puts the Spanish name in parentheses («the Spanish name … is in parentheses»), as Ring's `(Anillo.)`.

## Grilling

One round (fable), 20 questions. Sources: ISSUE 8, CODE 7, DOC 5 (several cite two). NO SOURCE → technical assumptions A3, A5, A6, A7, A9, A11 (fixed-in-plan: Step 7 filter, PID-based server stop, empirical `ALLOW`, pinned FPS heading, redo rule, `/cv/` fallback on both sides). Spec ambiguities: none. Out of scope / follow-ups opened: none. Result: `ok`.
