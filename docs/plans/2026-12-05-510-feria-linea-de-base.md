# #510 Fair to the centre (#509) · 1/11: baseline captures and «before» measurements — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Record the world as it is on `main` before the #509 story moves the fair: 13 PNG captures, a `mediciones.md` with every number the issue lists, and a `## 9. Antes y después` section in the spec with the «antes» column filled in.

**Architecture:** No code changes. Three deliverables, all under `docs/superpowers/specs/`: (1) the counts from `world(SEED)` / `assembleWorld`, computed by a throwaway `npx tsx` script in `.scratch/`, plus three browser loads of `lab/world.html` for `first draw` and `bloom`; (2) 13 captures taken with `agent-browser` against the dev server; (3) the spec section. The evals are a throwaway Node script in `.scratch/` too, because the issue forbids touching `src/` and `scripts/`, and vitest only collects tests from those two folders (`vitest.config.ts`).

**Tech Stack:** Vite dev server, PixiJS v8, `agent-browser` 0.26 (headless, see `CLAUDE.md`), `tsx`.

**Spec:** issue #510 (binding), story spec `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` §8, plan comment of #509 (D11: tick + render is recorded, with no cap).

## Global Constraints

- No file under `src/` or `scripts/` changes: `git diff --stat origin/feature/509-feria-centro -- src scripts` is empty.
- Captures folder: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/`.
- Capture names: `portada.png` (key `4`), `portfolio.png` (key `1`), and `storybook-<id>.png` for the 11 fair exhibits: `noria`, `montana-rusa`, `torre-caida`, `carrusel`, `arcade`, `autitos-chocadores`, `muelle`, `tren-fantasma`, `casa-espejos`, `tobogan`, `tronco-acuatico` (verified: `src/lab/exhibits.ts:167-194`, `group: "fair"`).
- Captures with `?speed=0`, viewport `agent-browser set viewport 1600 900 2` → PNG 3200 × 1800.
- Raised solids of a scene = `scene.solids.filter((s) => !isFlat(s)).length` over `world(SEED)`. Static polygons = `buildRenderList([...w.terrain.ground, ...w.ground, ...w.solids]).length` of `assembleWorld(undefined, { reducedMotion: true }).scene` (as `src/scenes/city-budget.test.ts:32-39`).
- Portfolio = shipyard + factory + hinterland + fair.
- `mediciones.md` records: the measured `main` commit, the agent-browser version, the host load (`uptime`).
- Docs in Spanish (rioplatense), sober prose, like the rest of `docs/superpowers/specs/`.
- `npm test` and `npm run typecheck` green; `src/lab/docs.test.ts` keeps passing.

## Assumptions (declared)

- **A1. Evals are not committed.** The issue forbids `src/` and `scripts/` changes, and `vitest.config.ts` only includes `src/**/*.test.ts` and `scripts/**/*.test.ts`. The evals live in `.scratch/evals-510.mjs` (Node, no dependencies) and `.scratch/evals-510.md` (agent-browser script); `.scratch/` is in `.git/info/exclude`. The script is copied verbatim in the stage-3 comment of #510 so a resumed run can rebuild it. Same reasoning as the measurement script, which the issue itself says to run outside the repo.
- **A2. Captures add `bloom=on`.** URL `lab/world.html?speed=0&bloom=on` and `lab/storybook.html?speed=0&bloom=on#<id>`. Without it, the page measures 60 frames and may fall back to `fallback` on a slow headless host, so two runs could differ. `bloom=on` is the look the site aims for. The closing child (#520) must use the same URLs; `mediciones.md` states them.
- **A3. Bloom measurement.** `lab/world.html` without `bloom=` (forcing it skips the measurement, `src/world/bloom-runtime.ts:16-20`) and without `speed=` (the real clock: the animators' tick is part of the number). The page boots on frame `all` (`src/lab/world.ts`); the measurement starts after the first render, so key `4` is pressed right after `open` and the 60 sampled frames fall on the cover. Three fresh loads (close the browser session between loads), same viewport `1600 900 2`. Each load also yields one `[lab] first draw:` line. Recorded: the three values of tick, render and their sum, and the mean of each.
- **A4. «Mundo» raised solids** = `world(SEED).solids` filtered by `!isFlat` (it equals the sum of the seven scenes: 6 603 at planning time).
- **A5. Accents in §9**: three rows like the raised solids (fair, Portfolio, world), static accents = `scene.accents.length`; the world figure is `assembleWorld(...).scene.accents.length`, the count `city-budget.test.ts` caps.
- **A6. Static polygons in §9**: two rows, the `city-budget` computation (exact, reproducible) and the `first draw` count of the browser (should match it; if it does not, both are written and the difference is noted).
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
- **Cover not reached in the bloom sample.** If key `4` arrives after the 60 frames, the number measures frame `all`. Expected: press `4` right after `open`; the bloom line arrives tens of seconds later at ~2 fps, so the order is checkable: the agent records the time of the key press and of the bloom line.
- **Measured commit drift.** If `feature/509-feria-centro` moves while this runs, the numbers are of another tree. Expected: `mediciones.md` records `git rev-parse HEAD` of the measured tree and that it equals `main` (`git rev-parse origin/main`).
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
- E3: `mediciones.md` exists and contains: the measured commit (a 7+ hex SHA next to the word `main`), `agent-browser` with a version `0.\d+.\d+`, `uptime`/`carga`, one row per scene with the raised count and the accents of the planning table (or the Task 1 re-run, if it differs, updated in the eval), `73 020` (or the re-run figure), three `first draw` values, three `tick` + `render` triples and a mean, and the capture URLs of A2.
- E4: the spec has `## 9. Antes y después` as its last `## ` section; its table has the rows «sólidos elevados» (feria, Portfolio, mundo), «acentos», «polígonos estáticos», «tick + render»; every row has an «antes» value that is not `—` and a «después» value equal to `—`; it links all 13 captures and `antes/mediciones.md`, and each link resolves to an existing file.
- E5: `git diff --name-only origin/feature/509-feria-centro -- src scripts` is empty.

The agent-browser script (`.scratch/evals-510.md`) lists, per capture, the URL, the steps and the expected look (Task 2's table), so a reviewer can redo any one.

---

### Task 1: Measurements → `antes/mediciones.md`

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/mediciones.md`

**Interfaces:**
- Produces: the numbers Task 3 copies into §9, and the URLs/method Task 2 and #520 reuse.

- [ ] **Step 1: Re-run the counts.** `npx tsx .scratch/measure-510.ts` (script above). Record the JSON.
- [ ] **Step 2: Start the dev server** in the foreground-safe way: `npm run dev -- --host --port 5173 > /tmp/vite-510.log 2>&1 &`, wait until `curl -s localhost:5173/lab/world.html` answers.
- [ ] **Step 3: Three loads of `lab/world.html`** (A3). Per load: `agent-browser close` (fresh session), `agent-browser set viewport 1600 900 2`, `agent-browser open http://localhost:5173/lab/world.html`, `agent-browser press 4` immediately, then poll `agent-browser console` until the `[lab] bloom: average X ms over 60 frames (tick a + render b)` line appears (allow up to 120 s). Record the `[lab] first draw: X ms, N static polygons` line and the bloom line. The DevTools extension is not needed here.
- [ ] **Step 4: Context.** `git rev-parse HEAD`, `git rev-parse origin/main`, `agent-browser --version`, `uptime` (before and after the loads), `nproc`.
- [ ] **Step 5: Write `mediciones.md`** in Spanish: title, date, measured commit, method (each count's exact formula, the URLs, the viewport, the keys, A2 and A3), a per-scene table (raised, accents), Portfolio and world totals, static polygons (both sources), the three loads table (first draw ms, polygons, tick, render, tick + render) with a mean row, host load, agent-browser and Chrome versions.
- [ ] **Step 6: Run E3 and E5** (`node .scratch/evals-510.mjs`; E1, E2, E4 may still fail). Expected: E3 and E5 PASS.
- [ ] **Step 7: Commit** `docs(#510): «before» measurements of the fair story`.

### Task 2: The 13 captures

**Files:**
- Create: `docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes/portada.png`, `portfolio.png`, `storybook-<id>.png` × 11.

**Interfaces:**
- Consumes: the dev server on 5173 (Task 1, Step 2; start it again if it is not up).
- Produces: the 13 file names Task 3 links.

| file | URL | steps | expected |
|---|---|---|---|
| `portada.png` | `/lab/world.html?speed=0&bloom=on` | wait for first draw + `bloom forced by URL: on`, `press 4`, wait 3 s | the whole 16:9 cover, the three zones, the fair top right |
| `portfolio.png` | same | `press 1` | Portfolio framed: shipyard, factory, fair peninsula in the north |
| `storybook-<id>.png` | `/lab/storybook.html?speed=0&bloom=on#<id>` | fresh `open`, wait for `[storybook] <id>: first draw`, wait 3 s | that attraction, centred |

- [ ] **Step 1:** `agent-browser set viewport 1600 900 2`, then take each capture with `agent-browser screenshot <abs path>`, one fresh `open` per URL.
- [ ] **Step 2:** Open every PNG with the image reader; describe in one line what each shows. If one is black, shows the boot overlay or the wrong exhibit, retake it.
- [ ] **Step 3:** Run E1, E2 (`node .scratch/evals-510.mjs`). Expected: PASS.
- [ ] **Step 4: Commit** `docs(#510): «before» captures of the cover, Portfolio and the fair exhibits`.

### Task 3: Spec §9 «Antes y después»

**Files:**
- Modify: `docs/superpowers/specs/2026-12-04-portfolio-feria-design.md` (append at the end)

**Interfaces:**
- Consumes: Task 1 numbers, Task 2 file names.

- [ ] **Step 1:** Append:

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
| `first draw` de `lab/world.html` (ms, media de 3) | … | — |
| tick + render, `lab/world.html` tecla 4 (ms, media de 3) | … (tick … + render …) | — |

Capturas «antes» (`?speed=0&bloom=on`, 1600 × 900 a escala 2): [portada](...), [Portfolio](...),
storybook: [noria](...), … (las 11).
```

  with Task 1's figures (not the planning ones if they differ).
- [ ] **Step 2:** Run all evals: `node .scratch/evals-510.mjs`. Expected: all PASS.
- [ ] **Step 3:** `npm test` and `npm run typecheck`. Expected: green.
- [ ] **Step 4: Commit** `docs(#510): spec §9 before/after table with the «before» column`.
