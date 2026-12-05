# #538 Rings story baseline: «before» captures and measurements — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record how the world looks and measures before the rings story (#507) rezones the west bank: four «before» captures, `antes/mediciones.md`, and a `## 7. Antes y después` section in the spec with the «antes» column filled.

**Architecture:** Docs only. Numbers come from an unversioned `npx tsx` script (`.scratch/measure-538.ts`, copied whole below so #541 can rerun it) and from three fresh loads of `lab/world.html` in headless agent-browser; captures come from an unversioned shell script (`.scratch/cap-538.sh`, copied whole into `mediciones.md`). Nothing under `src/`, `lab/` or `scripts/` changes.

**Tech Stack:** agent-browser 0.45.0 (HeadlessChrome), Vite dev server, `npx tsx`, Markdown.

**Spec:** issue #538 (child 1/4 of #507); story spec `docs/superpowers/specs/2026-12-03-resume-anillos-design.md`. Precedent with the same method: #510, `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/mediciones.md` and `docs/plans/2026-12-05-510-feria-linea-de-base.md`.

## Global Constraints

- No file under `src/`, `lab/` or `scripts/` is modified (issue: «Ningún archivo de `src/`, `lab/` ni `scripts/` modificado»).
- Output folder: `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/`.
- Captures, names and viewports exactly as the issue lists them:
  - `inicio-1920x1080.png`: site `/`, `agent-browser set viewport 1920 1080 2` (PNG 3840 × 2160).
  - `inicio-390x750.png`: site `/`, `set viewport 390 750 2` (PNG 780 × 1500).
  - `zona-resume-1920x1080.png`: `lab/world.html?speed=0`, key `2`, `set viewport 1920 1080 2` (PNG 3840 × 2160).
  - `portada.png`: `lab/world.html?speed=0`, key `4`, `set viewport 1600 900 2` (PNG 3200 × 1800).
- Measurement conventions of #480 (comments of `src/scenes/city-budget.test.ts`): viewport `1600 900 2`; raised solids of a scene = `scene.solids.filter((s) => !isFlat(s)).length` over `world(SEED)`; static polygons = `buildRenderList([...w.terrain.ground, ...w.ground, ...w.solids]).length` of `assembleWorld(undefined, { reducedMotion: true }).scene`.
- `mediciones.md` records the measured commit (full 40-hex SHA), the agent-browser version and the host load (`uptime`).
- Spec §7 rows (issue): raised solids of `city`, of `tech` and of the world; static accents of `city`, of `tech` and of the world; static polygons; mean tick + render. «después» column = `—` in every row. Links to the four «before» captures.
- `npm test` and `npm run typecheck` green.
- Docs in Spanish (like the spec and the #510 `mediciones.md`); this plan in English.

## Technical decisions (declared)

- **D1 Evals not committed.** Vitest only collects under `src/` and the issue forbids touching `src/`; the evals are `.scratch/evals-538.mjs` (git-excluded), as #510 did. Stage 3 has nothing to commit.
- **D2 Measured commit.** The measured tree is the branch HEAD; its `src/ lab/ scripts/ index.html vite.config.ts package.json package-lock.json` must equal `origin/feature/507-anillos-plaza` (today e044931, same as `main`). Task 1 checks it with `git diff --quiet` before measuring and `mediciones.md` names that SHA.
- **D3 Bloom loads.** Same as #510: `http://localhost:5173/lab/world.html` without `speed=` or `bloom=` (the tick must run with the real clock; the bloom probe measures itself), viewport `1600 900 2`, no PixiJS DevTools extension, `agent-browser close` between loads, one unrecorded warm-up load. Wait for `[lab] first draw`, press `4` right away, wait (≤ 180 s) for `[lab] bloom: average …`. A load whose `first draw` polygon count differs from the others, or whose bloom line never arrives, is discarded and redone; discards are written down.
- **D4 Captures.** One fresh `open` per capture, with the PixiJS DevTools extension (CLAUDE.md headless recipe) so the framing can be read: `stage.children[0]` position and scale before and after the key must differ (proves the key landed). The screenshot is taken only after the page's bloom verdict line (`[lab] bloom:` / `[mapa] bloom:`), so the image shows the settled mode (no bloom swap mid-capture); the mode is logged. URLs are the issue's, without `bloom=`: the auto mode the host picks is recorded in `mediciones.md` so #541 can force the same one if its host differs.
- **D5 Site captures** have no `speed=0` (the site ignores it); the clock runs, so they are not byte-reproducible. Accepted: they document the look.
- **D6 Accents** = `scene.accents.length` per scene of `world(SEED)`; world = `assembleWorld(...).scene.accents.length` (the one `city-budget.test.ts` bounds), checked equal to the sum of the seven scenes.

## Numbers measured at planning time (e044931, `npx tsx .scratch/measure-538.ts`)

| scene | raised | accents |
|---|---|---|
| shipyard | 686 | 242 |
| factory | 770 | 11 |
| city | 2 410 | 3 572 |
| sea | 97 | 2 |
| hinterland | 453 | 15 |
| tech | 1 622 | 203 |
| fair | 1 171 | 164 |
| world | 7 209 | 4 209 |

Static polygons (`city-budget` computation): 75 928. Task 1 reruns the script and uses its output.

The script (`.scratch/measure-538.ts`):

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
const sum = (k: "raised" | "accents") => NAMES.reduce((a, n) => a + rows[n]![k], 0);
const a = assembleWorld(undefined, { reducedMotion: true }).scene;
const bad = Object.values(rows).some((r) => Number.isNaN(r.raised) || Number.isNaN(r.accents))
  || raised(a) !== sum("raised") || a.accents.length !== sum("accents");
if (bad) { console.error("NaN or world(SEED) / assembleWorld mismatch"); process.exit(1); }
console.log(JSON.stringify({
  seed: SEED, perScene: rows,
  sumScenes: { raised: sum("raised"), accents: sum("accents") },
  worldScene: { raised: raised(w), accents: w.accents.length },
  assembled: { raised: raised(a), accents: a.accents.length, staticPolygons: buildRenderList([...a.terrain.ground, ...a.ground, ...a.solids]).length },
}));
```

## Review Focus

- **Black or blank capture.** A PNG taken before Pixi draws passes «file exists». Expected: wait for the first-draw and bloom lines before `screenshot`; each PNG is opened with the image reader and described; the eval rejects PNGs under 100 KB (50 KB for the 780 × 1500 phone capture).
- **Key lost.** If `2` or `4` does not land, `zona-resume` / `portada` show frame `all`. Expected: the capture log has a (position, scale) reading before and after the key that differ.
- **Wrong viewport.** Expected: the eval reads the IHDR size of each PNG and matches the issue's viewport × 2.
- **Measured commit drift.** Expected: `git diff --quiet origin/feature/507-anillos-plaza HEAD -- src lab scripts index.html vite.config.ts package.json package-lock.json` before measuring; the SHA in `mediciones.md` is that branch's.
- **§7 breaks docs tests or links.** Expected: links relative to the spec (`assets/2026-12-03-resume-anillos/antes/<name>.png`), each resolving; `npm test` green.

## File Structure

- Create: `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/mediciones.md` (Tasks 1 and 2).
- Create: `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/{inicio-1920x1080,inicio-390x750,zona-resume-1920x1080,portada}.png` (Task 2).
- Modify: `docs/superpowers/specs/2026-12-03-resume-anillos-design.md`, new `## 7. Antes y después` at the end (Task 3).
- Scratch, not versioned: `.scratch/measure-538.ts`, `.scratch/cap-538.sh`, `.scratch/evals-538.mjs`, `.scratch/evals-538.md`, `.scratch/captures-538.log`.

## Evals (stage 3, `node .scratch/evals-538.mjs`)

Each check prints `PASS`/`FAIL <reason>`; exit 1 if any fails.

- E1: the four PNGs exist, PNG signature, IHDR size per Global Constraints, size ≥ 100 KB (≥ 50 KB for `inicio-390x750.png`); pairwise different SHA-256.
- E2: `mediciones.md` has a 40-hex SHA equal to `git rev-parse origin/feature/507-anillos-plaza`, `agent-browser 0.\d+.\d+`, `load average`, every per-scene raised/accent figure and the world totals and static polygons that `measure-538.ts` prints at eval time (thousands separated by a space or none), a load table with rows 1, 2, 3 and `Media`.
- E3: the spec's last `## ` section is `## 7. Antes y después`; its table has the eight rows of Global Constraints, each with a non-`—` «antes» and a `—` «después»; it links the four PNGs and `antes/mediciones.md`, all resolving to files.
- E4: `git diff --name-only origin/feature/507-anillos-plaza -- src lab scripts` is empty.
- E5: `.scratch/captures-538.log` has an entry per capture with a SHA-256 equal to the PNG on disk; for `zona-resume` and `portada`, before/after framing readings that differ.

---

### Task 1: Measurements → `antes/mediciones.md`

**Files:** Create `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/mediciones.md`.

- [ ] Step 1: check D2 (`git diff --quiet ...` exits 0); run `npx tsx .scratch/measure-538.ts`; keep its JSON.
- [ ] Step 2: start the dev server (`npm run dev -- --host --port 5173`) if not running; `uptime`; warm-up load; three recorded loads per D3; `uptime` after. Record first draw ms, polygons, tick, render, tick + render, mode, raw bloom lines.
- [ ] Step 3: write `mediciones.md` in Spanish following the #510 file's layout: header with date, measured SHA (40 hex) and branch, tools (`agent-browser 0.45.0`, browser UA), «Método», table `| Escena | Sólidos elevados | Acentos estáticos |` (seven scenes + `Mundo`), table `| Medida | Valor |` with `Polígonos estáticos (city-budget)`, table `| Carga | first draw (ms) | polígonos | tick (ms) | render (ms) | tick + render (ms) |` with rows 1, 2, 3, `Media`, raw bloom lines, «Carga del host», and the measurement script in full.
- [ ] Step 4: E2 and E4 pass. Commit `docs(#538): «before» measurements of the rings story`.

### Task 2: Captures → four PNGs in `antes/`

**Files:** Create the four PNGs; Modify `antes/mediciones.md` (append «Script de capturas» with `cap-538.sh` in full and the bloom mode each capture showed).

- [ ] Step 1: write `.scratch/cap-538.sh <file> <url> <key|-> <w> <h>`: close, `set viewport <w> <h> 2`, open with the DevTools extension (`--args "--headless=new"`), poll the console until the first-draw line (`[lab]` or `[mapa]`) and the bloom line arrive (≤ 200 s), read framing, press key, sleep 3, read framing, screenshot to the `antes/` folder, append name, framing before/after, bloom line, SHA-256 to `.scratch/captures-538.log`.
- [ ] Step 2: take the four captures with the URLs and viewports of Global Constraints.
- [ ] Step 3: open each PNG with the image reader: `inicio-*` show the whole map with the signs (not black); `zona-resume` shows the Resume zone with the RESUME sign legible; `portada` shows the cover frame.
- [ ] Step 4: E1 and E5 pass. Commit `docs(#538): «before» captures of the home page, the Resume zone and the cover`.

### Task 3: Spec §7 «Antes y después»

**Files:** Modify `docs/superpowers/specs/2026-12-03-resume-anillos-design.md` (append at the end).

- [ ] Step 1: append `## 7. Antes y después`: one line saying the «antes» column is measured in `assets/2026-12-03-resume-anillos/antes/mediciones.md` (commit SHA) and «después» is filled by the closing child (#541); table `| Medida | Antes | Después |` with rows: sólidos elevados de `city`, de `tech`, del mundo; acentos estáticos de `city`, de `tech`, del mundo; polígonos estáticos; tick + render medio (ms, tecla 4); then a list linking the four captures.
- [ ] Step 2: E3 passes; `npm test` and `npm run typecheck` green. Commit `docs(#538): spec §7 before/after table with the «before» column`.

## Assumptions

Decided after the grilling (technical; any option satisfies the issue). Rejected alternative in parentheses.

- **A1 Capture timeout.** `cap-538.sh` waits ≤ 200 s for first draw and the bloom verdict; on timeout it exits 1 without a screenshot, and the capture is retried once; a second failure is written in the stage comment. (Screenshot anyway: could freeze a pre-verdict mode.)
- **A2 Clean, fresh tree.** Before Task 1 and Task 2: `git fetch origin feature/507-anillos-plaza`, `git status --porcelain -- src lab scripts index.html vite.config.ts package.json package-lock.json` empty, plus the D2 diff. (Trust HEAD only: tsx and Vite read the working tree.)
- **A3 Own dev server.** Kill anything on 5173 and start `npm run dev -- --host --port 5173` from `/work` before measuring. (Reuse a running one: unknown checkout.)
- **A4 Frozen ref.** The SHA recorded is the one `origin/feature/507-anillos-plaza` had when measured; the evals compare against that SHA, written in `mediciones.md`, not a moving ref. If the branch moves before the PR merges, the numbers stand for the recorded SHA (siblings are blocked by #538, so it should not move). (Re-measure on every move.)
- **A5 Own session.** `AGENT_BROWSER_SESSION=m538` for loads and captures, so `close` never touches another session. Host contention is not controlled; it is recorded with `uptime` (as #510). (Wait for an idle host: there is none.)
- **A6 Extension only for captures.** The extension adds hooks, not drawing; captures and loads are kept separate as in #510. The auto bloom mode of each capture is logged; it is not claimed equal to the loads' mode. (Captures without the extension: no proof that the key landed.)
- **A7 Row cross-check.** The eval parses the scene table of `mediciones.md` row by row (scene → raised, accents) and §7 row by row, and compares each to the script output / `Media` row, not to "anywhere in the file".
- **A8 PNG audit.** Each PNG is opened with the image reader in Task 2 Step 3 and described in the stage-4 comment (blank / `all` / loading are rejected by eye; the size threshold is only a floor for black frames, values from #510's 100 KB and half for the 4× smaller phone image).
- **A9 Binaries.** Committing PNG captures under `docs/superpowers/specs/assets/` is the existing practice (#510, #520 commit 3200 × 1800 PNGs); no ADR rules on it.
- **A10 Script reuse by #541.** The script is a record of how the «antes» numbers were taken; if #541 changes scenes, adapting it is #541's job and is outside this issue.
- **A11 Partial failure.** Task 1 and Task 2 commit separately; a half-done Task 2 leaves untracked PNGs that are overwritten on rerun; `captures-538.log` uses the last entry per file. Discarded loads are listed in `mediciones.md` under «Método».

## Grilling

Rounds: 1 (griller model: fable). Questions: 20. Answers by source: ISSUE 4 (Q6, Q10 partially, Q17, Q19), CODE 9, DOC 3, NO SOURCE → technical assumption 11 (A1–A11). Spec ambiguities: 0. Follow-ups opened: 0. Second round not run: the revision adds safeguards (A1–A11) to the same three tasks, no step removed, no new seam.

1. Bloom verdict under `speed=0`: CODE `src/world/bloom-runtime.ts:22-37` — the probe samples `tickMs`/`renderMs` on every postrender and logs `[prefix] bloom:` once the budget decides; `speed` only scales `deltaMS` passed to `stage.tick` (`src/lab/page.ts:91-95`). Timeout → A1.
2. Camera after the key: CODE `src/lab/page.ts:69-75,85` — `fit()` sets `position`/`scale` synchronously on keydown; no tween in the lab.
3. Clean working tree / fresh ref → A2.
4. Dev server identity → A3.
5. Moving ref → A4.
6. Mean tick + render: ISSUE "tick + render de la línea `[lab] bloom:` en `lab/world.html` tecla 4, tres cargas frescas, con la media. Anotar … la carga del host." Comparability with #541 is #541's call; this child records host load.
7. Script reuse → A10.
8. Shapes: CODE `src/scenes/world.ts:50` (`world(seed)` → `WorldScene`), `src/iso/solids.ts:54` (`isFlat`), `src/scenes/city-budget.test.ts:1-40` (same `assembleWorld(...).scene` + `buildRenderList` and `isFlat` imports). `worldScene` is a consistency print; the script exits 1 if the assembled world disagrees with the sum.
9. Static accents: DOC CONTEXT.md, Accent/Animator — animator lights are `AnimLayer`s of kind `accent`, not `scene.accents`; CODE `city-budget.test.ts` names `s.accents.length` "static accents". ISSUE: "acentos estáticos por escena y del mundo".
10. Site lines: CODE `src/main.ts:48` (`[mapa] first draw`) and `src/main.ts:201` (`attachBloom({… prefix: "mapa" })`, no viewport condition).
11. Wrong row → A7.
12. Thresholds and audit → A8.
13. Session → A5.
14. Extension → A6; DOC CLAUDE.md: the hooks are installed "without touching code".
15. 0.45.0: DOC `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/mediciones.md` — same recipe with agent-browser 0.45.0 produced 3200 × 1800 PNGs; E1 checks the 2× size.
16. `.scratch/` is in `.git/info/exclude`; CODE `vitest.config.ts:5` (`include: ["src/**/*.test.ts", "scripts/**/*.test.ts"]`). The eval script and the capture log go into the stage-3/4 comments of #538.
17. ISSUE: "Agregar a la spec una sección `## 7. Antes y después`"; the spec ends at `## 6.` today (`grep '^## '`); siblings are blocked by #538. No test under `src/` reads this spec (`grep -rn 2026-12-03-resume-anillos src` empty).
18. Partial failure → A11.
19. ISSUE: "tecla 4"; viewport `1600 900 2` is ISSUE: "Convenciones de medición de #480 … viewport de agent-browser `1600 900 2`". Key pressed right after first draw: some of the 60 samples may precede it (declared in `mediciones.md`, as #510).
20. Binaries → A9. Vocabulary: the terms are the issue's own ("sólidos elevados", "acentos estáticos", "polígonos estáticos") and #510's `mediciones.md`; "portada" = cover frame (DOC CONTEXT.md, Cover frame: "lab key `4`").
