# #510 Fair to the centre (#509) · 1/11: baseline captures and «before» measurements — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record the world as it is on `main` before the #509 story moves the fair: 13 PNG captures, a `mediciones.md` with every number the issue lists, and a `## 9. Antes y después` section in the spec with the «antes» column filled in.

**Architecture:** No code changes. Three deliverables, all under `docs/superpowers/specs/`: (1) the counts from `world(SEED)` / `assembleWorld`, computed by a throwaway `npx tsx` script in `.scratch/`, plus three browser loads of `lab/world.html` for `first draw` and `bloom`; (2) 13 captures taken with `agent-browser` against the dev server; (3) the spec section. The evals are a throwaway Node script in `.scratch/` too, because the issue forbids touching `src/` and `scripts/`, and vitest only collects tests from those two folders (`vitest.config.ts`).

**Tech Stack:** Vite dev server, PixiJS v8, `agent-browser` 0.45 (headless, see `CLAUDE.md`), `tsx`.

**Spec:** issue #510 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §8, plan comment of #509 (D11: tick + render is recorded, with no cap).

## Global Constraints

- No file under `src/` or `scripts/` changes: `git diff --stat origin/feature/509-feria-centro -- src scripts` is empty.
- Captures folder: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/`.
- Capture names: `portada.png` (key `4`), `portfolio.png` (key `1`), and `storybook-<id>.png` for the 11 fair exhibits: `noria`, `montana-rusa`, `torre-caida`, `carrusel`, `arcade`, `autitos-chocadores`, `muelle`, `tren-fantasma`, `casa-espejos`, `tobogan`, `tronco-acuatico` (verified: `src/lab/exhibits.ts:167-194`, `group: "fair"`).
- Captures with `?speed=0`, viewport `agent-browser set viewport 1600 900 2` → PNG 3200 × 1800.
- Raised solids of a scene = `scene.solids.filter((s) => !isFlat(s)).length` over `world(SEED)`. Static polygons = `buildRenderList([...w.terrain.ground, ...w.ground, ...w.solids]).length` of `assembleWorld(undefined, { reducedMotion: true }).scene` (as `src/scenes/city-budget.test.ts:32-39`).
- Portfolio = shipyard + factory + hinterland + fair (the issue's §9 row: «de Portfolio (shipyard + factory + hinterland + fair)»).
- `mediciones.md` records: the measured `main` commit, the agent-browser version, the host load (`uptime`).
- Docs in Spanish (rioplatense), sober prose, like the rest of `docs/superpowers/specs/`.
- `npm test` and `npm run typecheck` green; `src/lab/docs.test.ts` keeps passing.

## Acceptance criteria of #510 → where

- «Existen las 13 capturas en `antes/`» → Task 2, E1, E2, E6.
- «`antes/mediciones.md` con todos los números listados y el commit medido» (issue «Qué hacer» 2: sólidos elevados por escena y total; acentos estáticos por escena; polígonos estáticos de `first draw` y de `city-budget.test.ts`; tick + render ×3 con media; commit de `main`, versión de agent-browser, carga del host) → Task 1, E3.
- «La spec tiene §9 con la columna «antes» completa y los enlaces a las capturas» → Task 3, E4.
- «Ningún archivo de `src/` ni de `scripts/` modificado» → E5.
- «`npm test` y `npm run typecheck` en verde» → Task 3 Step 3.

## Assumptions (declared)

- **A1. Evals are not committed.** The issue forbids `src/` and `scripts/` changes, and `vitest.config.ts` only includes `src/**/*.test.ts` and `scripts/**/*.test.ts`. The evals live in `.scratch/evals-510.mjs` (Node, no dependencies) and `.scratch/evals-510.md` (agent-browser script); `.scratch/` is in `.git/info/exclude`. The script is copied verbatim in the stage-3 comment of #510 so a resumed run can rebuild it. Same reasoning as the measurement script, which the issue itself says to run outside the repo.
- **A2. Captures add `bloom=on`.** URL `lab/world.html?speed=0&bloom=on` and `lab/storybook.html?speed=0&bloom=on#<id>`. The issue asks for `?speed=0` so the captures are «reproducibles»; without `bloom=`, the page measures 60 frames and picks `on` or `fallback` by host speed (`src/world/bloom-runtime.ts:22-35`), so two runs could differ. Forcing it serves the same stated purpose. Rejected: forcing `off` (loses the lights' halo the site normally shows). The closing child (#520) must use the same URLs; `mediciones.md` states them. Both pages read the parameters (`src/lab/page.ts:77,91`, `src/lab/storybook.ts` imports `bloomFromSearch`/`speedFromSearch`).
- **A3. Bloom measurement.** `lab/world.html` without `bloom=` (forcing it skips the measurement, `src/world/bloom-runtime.ts:16-20`) and without `speed=` (the real clock: the animators' tick is part of the number). The page boots on frame `all` (`src/lab/world.ts:3`). The keydown listener is registered in the same synchronous block that logs `[lab] first draw` (`src/lab/page.ts:66-91`), and the bloom sample is attached only after the first render, in a later task (`afterFirstRender`, `src/world/bloom.ts:34-45`). So: poll the console until the `first draw` line appears, then `press 4` at once. Some of the 60 sampled frames may precede the key (the poll round-trip at ~2 fps, CLAUDE.md); declared, not corrected, and #520 repeats the same procedure. Framing proof: right after the bloom line, `agent-browser screenshot .scratch/bloom-load-<n>.png` and open it: it must show the cover (compare with `portada.png`). The measured loads run **without** the DevTools extension, so nothing foreign hooks the renderer; `mediciones.md` says so. The line format is `[lab] bloom: average X ms over 60 frames (tick a + render b), budget 15 ms → mode` (`src/world/bloom-runtime.test.ts:37`, prefix `lab`). `reducedMotion` comes from `matchMedia("(prefers-reduced-motion: reduce)")` (`src/lab/page.ts:52`); headless Chrome reports `no-preference` unless emulated, which the agent records with `agent-browser eval`. **Validity:** a load whose `first draw` polygon count differs from the other loads, or whose bloom line does not arrive within 180 s, is discarded and repeated; host load is recorded, with no ceiling. One unrecorded warm-up load first, so Vite's transform cache is hot for the three recorded loads (rejected: recording the cold load, which measures Vite, not the world). Three fresh loads (`agent-browser close` between loads), viewport `1600 900 2` (the issue's convention). Recorded: the three values of tick, render and their sum, the mean of each, and min and max. The headless figure is only comparable with another headless figure on the same method: `mediciones.md` says so, and #520 repeats the method (D11 of #509: «se mide y se registra sin tope»).
- **A0. Measured tree.** At stage 0, `git diff origin/main origin/feature/509-feria-centro` was empty (both at `2fc89d7`); this branch adds only `docs/` files. Task 1 Step 1 re-checks it before any measurement: `git diff --quiet origin/main HEAD -- src lab scripts index.html vite.config.ts package.json`. If not empty, stop and report: the baseline must be `main`. E3 re-checks against the SHA written in `mediciones.md`, not against a moving `origin/main`.
- **A4. «Mundo» raised solids** = `world(SEED).solids` filtered by `!isFlat` (it equals the sum of the seven scenes: 6 603 at planning time).
- **A5. Accents in §9**: three rows like the raised solids (fair, Portfolio, world), static accents = `scene.accents.length`; the world figure is `assembleWorld(...).scene.accents.length`, the count `city-budget.test.ts` caps.
- **A6. Static polygons in §9**: two rows, because the issue names both sources («`first draw` de `lab/world.html` y el cálculo de `city-budget.test.ts`»). The `city-budget` one uses `reducedMotion: true` and the browser does not, so they may differ; each «después» value is compared with its own «antes» row only.
- **A8. Dev server.** `npm run dev -- --host --port 5173 --strictPort`, after checking that nothing answers on 5173 (`curl -sf localhost:5173` must fail first); with `--strictPort`, Vite exits instead of moving to 5174. Stopped (`kill` of its PID) at the end of Task 2.
- **A9. Framing signal (Task 2 only).** `fit()` runs synchronously on keydown and does not depend on the animators' clock (`src/lab/page.ts:70-77,83-85`; keys from `KEY_ZONE`, `src/lab/page.ts:12`: `1` Portfolio, `4` cover). `?speed=0` only zeroes `stage.tick`'s `dt`; the ticker keeps rendering every frame (`src/lab/page.ts:93-95`), so the next frame shows the new framing; 3 s is ≥ 5 frames at ~2 fps. Task 2 opens pages **with** the DevTools extension (installed: `~/.agent-browser/extensions/pixijs-devtools/ext`) and reads `window.__PIXI_DEVTOOLS_WRAPPER__.stage.children[0].position` and `.scale` before and after the key: `stage.children[0]` is `stage.container`, the only child added to `app.stage` (`src/lab/page.ts:65`), the one `fit()` moves and scales. The check is that the pair (position, scale) changed; the cover is a sub-rectangle of `all`, so in practice the scale grows. If the extension fails to load, stop and report (no fallback).
- **A10. Storybook identity.** `pickExhibit(location.hash)` rewrites the hash to the exhibit actually shown (`src/lab/storybook.ts:71-72`), and the console line names it (`:63`). Per capture the agent appends to `.scratch/captures-510.log`, in the same shell sequence that writes the PNG: the file name, `agent-browser eval location.hash`, the `[storybook] <id>: first draw` line, and the PNG's `sha256sum`. A retake appends a new entry; E6 uses the last entry per file and requires its SHA-256 to equal the PNG on disk. The log is pasted in the stage-4 comment.
- **A11. Script guards.** The measurement script aborts (exit 1) if any count is `NaN`, or if `assembled.raised`/`assembled.accents` differ from `sumScenes` (`assembleWorld` builds `world(SEED)` itself, `src/world/assemble.ts:25`). E3 runs the script and compares `mediciones.md` with its live output, so drift from the planning table is visible and is a fact of `main`, not an eval edit.
- **A12. Size floor.** E1 rejects PNGs under 100 KB: the smallest capture at 3200 × 1800 in a comparable folder is 451 KB (`assets/2026-10-27-estacion/estacion-vias.png`). If a legitimate capture lands under it, the agent opens it and documents it instead of lowering the floor silently. Expected weight: 13 PNGs, 10 to 20 MB; precedent folders weigh up to 39 MB (`assets/2026-11-26-resume-hotel-cartel-2-5d/`); there is no written policy beyond precedent. A retake after the commit goes in a new commit; the PR is squash-merged (pipeline stage 10), so only the final PNGs reach the story branch.
- **A13. Format contract of `mediciones.md`.** A table `| Escena | Sólidos elevados | Acentos estáticos |` with one row per scene name in code (`shipyard`, …, `fair`) plus `Portfolio` and `Mundo`; a row `| Polígonos estáticos (city-budget) | N |`; a table `| Carga | first draw (ms) | polígonos | tick (ms) | render (ms) | tick + render (ms) |` with rows `1`, `2`, `3`, `Media`. Numbers in tables: digits with an optional normal or thin space as thousands separator. E3 parses rows by their first cell and compares numbers cell by cell, never by substring.
- **A14. `first draw` ms** is extra context (the issue asks for the static polygons of `first draw`, not its time). It goes in `mediciones.md` only, not in §9.
- **A15. Accents = `scene.accents`.** `city-budget.test.ts:48-51` calls `assembleWorld(...).scene.accents.length` «static accents of the whole world»; animator lights are layers, not `scene.accents`. A11 already aborts if `world(SEED)` and `assembleWorld(..., { reducedMotion: true })` disagree.
- **A16. Commits stage explicit paths** (`git add docs/...`), never `git add -A`; `.scratch/` is in this checkout's `.git/info/exclude` (added at stage 1).
- **A17. Docs tests.** `grep` shows no assertion in `src/lab/docs.test.ts` mentions `2026-12-04` or its asset folder, and `src/english.test.ts` scans only `src/`, `lab/*.html`, `README.md`, `CLAUDE.md` (`src/english.test.ts:224-229`). So §9 and `mediciones.md` are unconstrained by tests beyond the evals.
- **A7. Spec status unchanged.** §9 is added at the end of the spec; the `**Estado:**` line stays «diseño aprobado, sin implementar» (the closing child changes it).

## Numbers measured at planning time (main 2fc89d7, `npx tsx .scratch/measure-510.ts`)

| scene | raised | accents |
|---|---|---|
| shipyard | 686 | 243 |
| factory | 770 | 11 |
| city | 2 410 | 3 513 |
| sea | 97 | 2 |
| hinterland | 453 | 19 |
| tech | 1 622 | 203 |
| fair | 565 | 137 |
| Portfolio | 2 474 | 410 |
| world | 6 603 | 4 128 |

Static polygons (`city-budget` computation): 73 020. Task 1 re-runs the script and uses its output, not this table.

The script (`.scratch/measure-510.ts`):

```ts
import { buildRenderList } from "../src/iso/render-list";
import { isFlat } from "../src/iso/solids";
import { SEED } from "../src/map/seed";
import { assembleWorld } from "../src/world/assemble";
import { world } from "../src/scenes/world";

const w = world(SEED);
const raised = (s: { solids: Parameters<typeof isFlat>[0][] }) => s.solids.filter((x) => !isFlat(x)).length;
const NAMES = ["shipyard", "factory", "city", "sea", "hinterland", "tech", "fair"] as const;
const rows: Record<string, { raised: number; accents: number }> = {};
for (const n of NAMES) { const sc = (w as any)[n]; rows[n] = sc ? { raised: raised(sc), accents: sc.accents.length } : { raised: NaN, accents: NaN }; }
const PORTFOLIO = ["shipyard", "factory", "hinterland", "fair"] as const;
const sum = (k: "raised" | "accents", ns: readonly string[]) => ns.reduce((a, n) => a + rows[n]![k], 0);
const a = assembleWorld(undefined, { reducedMotion: true }).scene;
const bad = Object.values(rows).some((r) => Number.isNaN(r.raised) || Number.isNaN(r.accents))
  || raised(a) !== sum("raised", NAMES) || a.accents.length !== sum("accents", NAMES);
if (bad) { console.error("NaN or world(SEED) / assembleWorld mismatch"); process.exit(1); }
console.log(JSON.stringify({
  seed: SEED, perScene: rows,
  portfolio: { raised: sum("raised", PORTFOLIO), accents: sum("accents", PORTFOLIO) },
  sumScenes: { raised: sum("raised", NAMES), accents: sum("accents", NAMES) },
  worldScene: { raised: raised(w), accents: w.accents.length },
  assembled: { raised: raised(a), accents: a.accents.length, staticPolygons: buildRenderList([...a.terrain.ground, ...a.ground, ...a.solids]).length },
}, null, 1));
```

## Review Focus

- **Black or blank capture.** A PNG taken before Pixi draws (or of the boot overlay) passes «file exists». Expected: wait for the `[lab] first draw` / `[storybook] <id>: first draw` console line and then the bloom line (`bloom forced by URL: on`) before `screenshot`; every PNG is opened with the image reader and described in the task report; the eval rejects PNGs whose file size is under 100 KB (a 3200 × 1800 night map with detail compresses well above that; an empty sky does not).
- **Wrong exhibit.** The storybook keeps the previous exhibit if the hash changes without a reload, or falls back to the first exhibit on an unknown id. Expected: every exhibit is a fresh `open` of its own URL, and the console line names the id; the eval checks that the 11 storybook PNGs are pairwise different (SHA-256).
- **Cover not reached in the bloom sample.** If key `4` is lost, the number measures frame `all`. Expected: press `4` as soon as `first draw` is logged (A3); the screenshot taken right after the bloom line proves the cover was on screen.
- **Measured commit drift.** The measured tree is the branch HEAD, whose `src/`, `lab/`, `scripts/` and config equal `origin/main` (the plan and docs commits only add files under `docs/`). Expected: `mediciones.md` records `origin/main`'s SHA as the measured commit, and Task 1 checks `git diff --quiet origin/main HEAD -- src lab scripts index.html vite.config.ts package.json` before measuring.
- **§9 breaks the docs tests.** Expected: `npm test` green; links in §9 are relative to the spec (`assets/2026-12-04-portfolio-feria/antes/<name>.png`) and the eval resolves each one.

## File Structure

- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/mediciones.md` (Task 1).
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/{portada,portfolio}.png` and `storybook-<id>.png` × 11 (Task 2).
- Modify: `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md`, new `## 9. Antes y después` at the end (Task 3).
- Scratch, not versioned: `.scratch/measure-510.ts`, `.scratch/evals-510.mjs`, `.scratch/evals-510.md`.

## Evals (stage 3, `.scratch/evals-510.mjs`, run with `node .scratch/evals-510.mjs`)

Each check prints `PASS`/`FAIL <reason>`; exit code 1 if any fails.

- E1: the 13 PNGs exist, start with the PNG signature, IHDR width × height = 3200 × 1800, size ≥ 100 KB.
- E2: the 13 PNGs are pairwise different (SHA-256).
- E3: `mediciones.md` exists and contains: `origin/main`'s SHA (first 7 chars), `agent-browser` with a version `0.\d+.\d+`, `carga`, every figure the measurement script prints at eval time (run via `npx tsx .scratch/measure-510.ts`; numbers formatted with a thin/normal space as thousands separator or none), three `first draw` values, three `tick` + `render` pairs and a mean, and the two capture URLs of A2.
- E4: the spec has `## 9. Antes y después` as its last `## ` section; its table has the rows «sólidos elevados» (feria, Portfolio, mundo), «acentos», «polígonos estáticos», «tick + render»; every row has an «antes» value that is not `—` and a «después» value equal to `—`; it links all 13 captures and `antes/mediciones.md`, and each link resolves to an existing file.
- E5: `git diff --name-only origin/feature/509-feria-centro -- src scripts` is empty.
- E6: `.scratch/captures-510.log`, last entry per file (A10): for each of the 11 ids, hash `#<id>`, a `[storybook] <id>: first draw` line, and a SHA-256 equal to the PNG on disk; for `portada` and `portfolio`, a (position, scale) reading before and after the key that differ (A9).

The agent-browser script (`.scratch/evals-510.md`) lists, per capture, the URL, the steps and the expected look (Task 2's table), so a reviewer can redo any one.

---

### Task 1: Measurements → `antes/mediciones.md`

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/mediciones.md`

**Interfaces:**
- Produces: the numbers Task 3 copies into §9, and the URLs/method Task 2 and #520 reuse.

- [x] **Step 1: Check the tree, then re-run the counts.** A0's `git diff --quiet …` (stop if not empty), then `npx tsx .scratch/measure-510.ts` (script above). Record the JSON.
- [x] **Step 2: Start the dev server** (A8): `curl -sf localhost:5173` must fail (if it answers, another process owns the port: stop and report); then `nohup npx vite --host --port 5173 --strictPort > /tmp/vite-510.log 2>&1 &` (Vite directly, no npm wrapper; `content/blog.generated.json` already exists from setup), poll until `curl -sf localhost:5173/lab/world.html` answers. Stop it at the end with `pkill -f "vite --host --port 5173"`; it may be left running for Task 2.
- [x] **Step 3: Warm-up + three loads of `lab/world.html`** (A3). Per load: `agent-browser close`, `agent-browser set viewport 1600 900 2`, `agent-browser --args "--headless=new" open http://localhost:5173/lab/world.html` (no extension); poll `agent-browser console` until `[lab] first draw: X ms, N static polygons`; `agent-browser press 4`; poll until the `[lab] bloom:` line (up to 180 s); `agent-browser screenshot .scratch/bloom-load-<n>.png` and open it (A3). The warm-up load is not recorded. Apply A3's validity rule.
- [x] **Step 4: Context.** `git rev-parse origin/main`, `agent-browser --version`, Chrome version (`agent-browser eval navigator.userAgent`), `agent-browser eval 'matchMedia("(prefers-reduced-motion: reduce)").matches'`, `uptime` before and after the loads.
- [x] **Step 5: Write `mediciones.md`** in Spanish, following A13: title, date, measured commit, method (each count's exact formula, the URLs, the viewport, the keys, without extension, reduced motion value, A2 and A3), the tables of A13, min and max of tick + render, host load, agent-browser and Chrome versions.
- [x] **Step 6: Run E3 and E5** (`node .scratch/evals-510.mjs`; E1, E2, E4 may still fail). Expected: E3 and E5 PASS.
- [x] **Step 7: Commit** `docs(#510): «before» measurements of the fair story`.

### Task 2: The 13 captures

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/portada.png`, `portfolio.png`, `storybook-<id>.png` × 11.

**Interfaces:**
- Consumes: the dev server on 5173 (Task 1, Step 2; start it again if it is not up).
- Produces: the 13 file names Task 3 links.

| file | URL | steps | expected |
|---|---|---|---|
| `portada.png` | `/lab/world.html?speed=0&bloom=on` | wait for first draw + `bloom forced by URL: on`, `press 4`, wait 3 s | the whole 16:9 cover, the three zones, the fair top right |
| `portfolio.png` | same, fresh load | `press 1`, wait 3 s | Portfolio framed: shipyard, factory, fair peninsula in the north (spec §1: «arriba a la derecha de la portada») |
| `storybook-<id>.png` | `/lab/storybook.html?speed=0&bloom=on#<id>` | fresh `open`, wait for `[storybook] <id>: first draw`, wait 3 s | that attraction, centred |

- [x] **Step 1:** Open each page with the DevTools extension exactly as CLAUDE.md shows (`--extension … --args "--headless=new" open <url>`). `agent-browser set viewport 1600 900 2`, then take each capture with `agent-browser screenshot <abs path>`, one fresh `open` per file (including `portfolio.png`: fresh load, then `press 1`). Wait for `bloom forced by URL: on` too. Log per capture into `.scratch/captures-510.log` (A9 scale readings for `portada`/`portfolio`; A10 hash and console line for each exhibit). A failed capture is simply retaken: each file is overwritten independently.
- [x] **Step 2:** Open every PNG with the image reader; describe in one line what each shows. If one is black, shows the boot overlay or the wrong exhibit, retake it.
- [x] **Step 3:** Run E1, E2, E6 (`node .scratch/evals-510.mjs`). Expected: PASS. Stop the dev server (A8) and `agent-browser close`.
- [x] **Step 4: Commit** `docs(#510): «before» captures of the cover, Portfolio and the fair exhibits`.

### Task 3: Spec §9 «Antes y después»

**Files:**
- Modify: `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` (append at the end)

**Interfaces:**
- Consumes: Task 1 numbers, Task 2 file names.

- [x] **Step 1:** Append:

```markdown
## 9. Antes y después

Medido sobre `main` <sha> (<fecha>, #510). Método, URLs y los valores de cada carga:
[`antes/mediciones.md`](assets/2026-12-04-portfolio-feria/antes/mediciones.md). La columna
«después» la llena el hijo de cierre (#520) con el mismo método.

| Medida | Antes | Después |
|---|---|---|
| Sólidos elevados de la feria (`fair`) | 565 | — |
| Sólidos elevados de Portfolio (shipyard + factory + hinterland + fair) | 2 474 | — |
| Sólidos elevados del mundo | 6 603 | — |
| Acentos estáticos de la feria | 137 | — |
| Acentos estáticos de Portfolio | 410 | — |
| Acentos estáticos del mundo | 4 128 | — |
| Polígonos estáticos (cálculo de `city-budget.test.ts`) | 73 020 | — |
| Polígonos estáticos (`first draw` de `lab/world.html`) | … | — |
| tick + render, `lab/world.html` tecla 4 (ms, media de 3) | … (tick … + render …) | — |

Capturas «antes» (`?speed=0&bloom=on`, 1600 × 900 a escala 2): [portada](...), [Portfolio](...),
storybook: [noria](...), … (las 11).
```

  with Task 1's figures (not the planning ones if they differ).
- [x] **Step 2:** Run all evals: `node .scratch/evals-510.mjs`. Expected: all PASS.
- [x] **Step 3:** `npm test` and `npm run typecheck`. Expected: green.
- [x] **Step 4: Commit** `docs(#510): spec §9 before/after table with the «before» column`.

## Grilling

- Rounds: 2 (griller model: fable). Questions: 20 + 18 = 38.
- Answered with a source: ISSUE 7 (criteria list, «reproducibles», Portfolio composition, three loads with mean, both polygon sources, no src/scripts, captures folder), CODE 17 (`page.ts:12,52,65,66-95`, `storybook.ts:63,71-72`, `bloom.ts:34-45`, `bloom-runtime.ts:16-35`, `bloom-runtime.test.ts:37`, `assemble.ts:25`, `city-budget.test.ts:32-51`, `exhibits.ts:167-194`, `english.test.ts:224-229`, `vitest.config.ts`, asset folder sizes), DOC 4 (CLAUDE.md: ~2 fps headless, DevTools hook, extension path; #509 plan comment D11).
- No source → technical assumptions, decided: A0, A1, A2, A3 (warm-up, key after `first draw`, no extension, validity rule), A6, A8, A9, A10, A11, A12, A13, A14, A16. Rejected alternatives are written in each.
- Spec ambiguities: none. Out of scope / follow-up issues opened: none.
