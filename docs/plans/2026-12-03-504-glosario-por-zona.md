# #504 Split CONTEXT.md into a common glossary and one glossary per zone — plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `CONTEXT.md` keeps only the terms more than one zone uses, plus a «How to read this glossary» section. Each zone gets its own glossary in `docs/context/` (`portfolio.md`, `resume.md`, `blog.md`). The mixed `### Sign` entry is split into a trimmed common Sign plus Hotel sign, Tinker sign, Writing platform and Writing site. `CLAUDE.md` and `README.md` point at the new reading rule.

**Architecture:** Markdown only. Moved entries are cut from `CONTEXT.md` and pasted byte for byte into their zone file. The only rewritten text is the Sign entry, whose sentences are redistributed over five entries without losing an identifier, an issue number or an ADR reference. The docs tests already under `src/` that read zone entries out of `CONTEXT.md` (Sign, Lanes, Raft, Decal, Rail lands) are retargeted to the file where each entry now lives. That happens in stage 3, together with the new eval tests, so the implementation tasks touch only `.md` files.

**Tech Stack:** Markdown, vitest (string checks over docs, like `src/docs-glossary.test.ts`).

**Spec:** issue #504 (binding).

## Global Constraints

- Zone table, verbatim: Portfolio (`portfolio`) → `docs/context/portfolio.md`; Resume (`cv`) → `docs/context/resume.md`; Blog, shown as Writing, (`blog`) → `docs/context/blog.md`.
- Zone file heading: `# mapa: Portfolio glossary`, `# mapa: Resume glossary` and `# mapa: Blog glossary`. Each is followed by one paragraph saying: read `CONTEXT.md` first; common terms are used without being redefined; what the zone covers, according to `worldZoneAt` / `ZONE_SPLIT_X` / `ZONE_SPLIT_Y` / `STATION_LAND`.
- Entry format, the same as today: `### Term`, then a line starting with `(<Spanish name>.)`, the body, and a `Code:` line.
- Moved entries are **not rewritten**: byte-identical to `CONTEXT.md` at 3ca8dd7.
- **Common** (`CONTEXT.md`), in today's order: Veil, Zone, Accent, Animator, Hull, Deck piece, Side piece, Hull rule, Frame, Exhibit, Landmark, Bleed, Cover frame, Pan, Parcel, Strip, Axis, Plinth, Lot, Piece, Recipe, Interlock, Landmark recipe, Style, Wall, Window, Slot, Lettering, Sign (trimmed), Legibility.
- **Resume:** Rail lands, Hotel sign. **Portfolio:** Tinker sign. **Blog:** Boom, Stay, Lanes, Raft, Decal, Writing platform, Writing site.
- Reading rule: read `CONTEXT.md` plus only the file of the zone being worked on. Open another zone's file only when the task crosses into that zone (a seam, the veil between two zones, a sign audited against another zone's scene).
- Placement rule: a term goes to the common file if more than one zone uses it, and to its zone's file otherwise.
- No file under `src/`, `lab/` or `scripts/` changes except the `*.test.ts` docs tests that read `CONTEXT.md` (see A1). `npm test` and `npm run typecheck` stay green.
- `CLAUDE.md` is under the English guard (`src/english.test.ts`): the new text is in English, with no accents.

## Assumptions (declared)

- **A1. The docs tests follow the entries.** `src/docs-glossary.test.ts` and `src/lab/docs.test.ts` assert that `CONTEXT.md` defines Lanes, Raft, Decal and Rail lands, and that the Sign entry contains `RESUME_SIGN`, `platform.solid`, `writingSite`, etc. (`src/docs-glossary.test.ts:37,99-110,151-163`, `src/lab/docs.test.ts:409-416,902-906,1212-1229`). Moving the entries as the issue orders breaks them, and keeping them green without touching them would mean duplicating text, which the issue forbids ("exactamente un archivo"). The criterion «ningún archivo bajo `src/`…» is read as *no code or behaviour change*: only the assertions' **source** changes (the file or entry they read). No assertion is dropped or weakened. Rejected alternative: leaving copies in `CONTEXT.md`.
- **A2. Strip goes to the common file**, right after Parcel, where it is today. The issue's list (written 2026-12-02) does not name it, although the entry has been there since #496 (2026-11-28). It is part of the city plan, like Parcel ("Parcels outside the cover's margin form the Strip"), which the issue puts in the common file. It cites the Pan reach (common), and both city (Resume) and tech (`stripBlock`) build it. Rejected alternative: `resume.md`.
- **A3. `HOTEL_SLAB` is not added.** The issue lists it under Hotel sign, but no code defines it anymore (`grep -rn HOTEL_SLAB src` finds only the test that forbids it, `src/docs-glossary.test.ts:101`: "#494: the slab is the block"). The Hotel sign entry does not mention it, and the existing guard is retargeted onto Hotel sign.
- **A4. Hotel sign's `Code:` line is `src/scenes/sign-hotel.ts` alone**, as the issue says. It lists `HOTEL_BLOCK`, `HOTEL_ROOF` and `HOTEL_CENTER`, which `sign-hotel.ts:17` re-exports. `src/scenes/hotel-plan.ts` stays named in the prose, so no reference is lost.
- **A5. Writing site's `Code:` line** (the issue does not set one): `src/world/signs.ts` (`writingSite`), `src/world/sign-box.ts` (`WRITING_SITE_MARGIN`), `src/main.ts`, `src/world/view.ts` (`zoneFrame`, `zoneView`) if those identifiers are there, otherwise the file that holds them.
- **A6. Order inside a zone file:** the moved entries in their original relative order, then the entries split out of Sign (Resume: Rail lands, Hotel sign; Blog: Boom, Stay, Lanes, Raft, Decal, Writing platform, Writing site).

## Review Focus

1. A moved entry that does not match the original byte for byte (whitespace, a lost backtick): eval E3 compares against `git show 3ca8dd7:CONTEXT.md`.
2. A backticked identifier, an `#NNN` or an `ADR NNNN` from the old Sign that does not survive the split: eval E4 checks the union of the five entries.
3. A `Code:` identifier that does not exist in its file (renamed, or pointing at the re-export): the existing `codeRefs`/`hasIdent` guard is extended to the four new entries.
4. CLAUDE.md prose that trips the English guard: `npm test` covers it.
5. The README line still naming «lanes», or losing a kit term the existing README test requires (`lot`, `piece`, `recipe`, `style`, `wall`, `window`, `slot`, `plinth`).

---

## Stage 3 (evals, already committed before Task 1)

The new `describe("glossary split by zone (#504)")` in `src/docs-glossary.test.ts`:

- **E1** Each zone file exists, its first line is its heading, and the paragraph after it names `CONTEXT.md` and `worldZoneAt`. Each names `ZONE_SPLIT_X`. Portfolio and Resume also name `ZONE_SPLIT_Y` and `STATION_LAND`.
- **E2** The `### ` headings of each of the four files are exactly the lists in Global Constraints, in that order.
- **E3** (skipped without git or without 3ca8dd7) Every original entry except Sign is byte-identical in the file it moved to.
- **E4** The union of Sign, Hotel sign, Tinker sign, Writing platform and Writing site contains every backticked token, every `#NNN` and every `ADR NNNN` of the original Sign.
- **E5** `CONTEXT.md` has `## How to read this glossary` before the first `### `, with the three table rows (zone, `` `id` ``, `` `docs/context/<file>.md` ``), the words "only" and "crosses", and the placement rule ("more than one zone").
- **E6** Common Sign: its `Code:` files are exactly `src/world/sign-box.ts`, `src/world/signs.ts`, `src/lab/exhibits.ts` and `src/lab/signs.test.ts`. It names `src/scenes/sign-`, the six exhibits, `src/lab/signs.test.ts`, `npm run legibility`, ADR 0003, `zoneSigns`, `zoneAtScreen`, `labelLayout`, `signBox`, and each of `docs/context/resume.md`, `portfolio.md` and `blog.md`. Hotel sign's `Code:` file is `src/scenes/sign-hotel.ts`, Tinker sign's is `src/scenes/sign-tinker.ts`, and Writing platform's files include `sign-platform.ts`, `rigid.ts`, `raft.ts` and `platform-animator.ts`. Every `Code:` identifier of the five entries exists in its file.
- **E7** `CLAUDE.md` names `docs/context/` and `CONTEXT.md` in the same paragraph, together with "only". `README.md`'s glossary line names `docs/context/<zone>.md` and does not name `lanes`.

The existing assertions are retargeted (A1): Lanes → `blog.md`; Raft and Decal → `blog.md`; Rail lands → `resume.md`; the Sign assertions are split by the entry each string now belongs to. The global "no LostWages / no old identifier" checks read all four files.

### Task 1: Zone files and the common glossary

**Files:**
- Create: `docs/context/portfolio.md`, `docs/context/resume.md`, `docs/context/blog.md`
- Modify: `CONTEXT.md`

- [ ] **Step 1:** Run `npx vitest run src/docs-glossary.test.ts src/lab/docs.test.ts`. Expected: E1, E2, E3 and E5 FAIL.
- [ ] **Step 2:** Create the three files with their heading and intro paragraph. Zone coverage, from `src/map/geo.ts` and the Zone entry: **Portfolio** is land west of `ZONE_SPLIT_X` (344) + `shoreWidth(y)` with y < `ZONE_SPLIT_Y` (90), plus `STATION_LAND` (x 96..198, y 90..146). **Resume** is land west of the split with y ≥ 90, outside `STATION_LAND`, and the seawall shore. **Blog** is east of `ZONE_SPLIT_X`: the headland, its reef and its shore, and the open sea.
- [ ] **Step 3:** Move Rail lands to `resume.md`, and Boom, Stay, Lanes, Raft and Decal to `blog.md`, byte for byte (cut them with a script over the `### ` boundaries, never retyped).
- [ ] **Step 4:** Add `## How to read this glossary` to `CONTEXT.md`, between the intro and `### Veil`: the table, the reading rule and the placement rule. The intro stays as it is.
- [ ] **Step 5:** Run the two test files. Expected: E1, E2 (except the Sign-split headings), E3 and E5 PASS.
- [ ] **Step 6:** Commit `docs(#504): zone glossaries and the common CONTEXT.md`.

### Task 2: Split the Sign entry

**Files:** Modify `CONTEXT.md` (Sign) and the three zone files.

- [ ] **Step 1:** Write the five entries, each with a Spanish name: Sign (Cartel.), Hotel sign (Cartel del hotel.), Tinker sign (Cartel del taller.), Writing platform (Plataforma de Writing.), Writing site (Sitio de Writing.). Sentence by sentence:
  - **Sign:** the general definition, one module per zone in `src/scenes/sign-*.ts`, and where each scene builds its sign (`city()`, `shipyard()` + `assembleWorld`/`tinkerAnimator`, `platformAnimator` not `sea()`, #391, #474), with one pointer per sign to its entry and its file. Also: the `piece`/`context` exhibits of the three; the gate of `src/lab/signs.test.ts` and `npm run legibility` (levels, `--tick`, "excuses no row"); the navigation (ADR 0003: `zoneSigns`, `zoneAtScreen`, `labelLayout`, `signBox`). `Code:` `src/world/sign-box.ts` (`signBox`), `src/world/signs.ts` (`zoneSigns`, `signPolygons`, `zoneAtScreen`, `labelLayout`; re-exports `signBox`), `src/lab/exhibits.ts` (`EXHIBITS`), `src/lab/signs.test.ts`.
  - **Hotel sign:** the hotel's whole sentence block (`hotel`, `HOTEL_BLOCK` in `src/scenes/hotel-plan.ts`, `HOTEL_ROOF`, `facade`, `SIGN_STRETCH`, `HOTEL_CAP`, `SIGN_SITE`, `SIGN_BACKING`, `RESUME_SIGN`, the oracle's aspect note, `hotelStandIn`, the `cartel-torre`/`cartel-torre-escena` exhibits). `Code:` per A4.
  - **Tinker sign:** `TINKER_SITE`, `TINKER_SIGN`, `tinkerAnimator`, `tinker.lights`/`tinkerLights`, `cartel-taller`/`cartel-taller-escena`. `Code:` `src/scenes/sign-tinker.ts` (`tinkerSign`, `TINKER_SIGN`, `TINKER_SITE`, `tinkerAnimator`).
  - **Writing platform:** the sites, `seaPlatformAt`/`seaPlatform`, the pose block, the memo, `reducedMotion`, `CYCLE_POSES` (with `sea-anim.test.ts`), `signAt`, `BLOG_SIGNS`, the raft + decal paragraph, `RAFT` water contact, `platform.solid`, `setSite`, the `plataforma` piece exhibit, `plataforma-escena`/`-angosta` with `?tick=`, `contextScene`, `contextSign`, `window.__lab.tickMs`. `Code:` the `sign-platform.ts`, `rigid.ts`, `raft.ts` and `platform-animator.ts` parentheses copied from the old line.
  - **Writing site:** `writingSite` (ADR 0004), `WRITING_SITE_MARGIN`, `main.ts` on `#app` / ResizeObserver, `zoneFrame` to y 450, `zoneView` #428. `Code:` per A5.
- [ ] **Step 2:** Run the two test files. Expected: all PASS.
- [ ] **Step 3:** Commit `docs(#504): split Sign into the common entry and four zone entries`.

### Task 3: CLAUDE.md and README.md

**Files:** Modify `CLAUDE.md:6-7` and `README.md:14`.

- [ ] **Step 1:** In `CLAUDE.md`, replace "The domain vocabulary is in `CONTEXT.md`…" with: the common vocabulary is in `CONTEXT.md`; each zone has its own in `docs/context/` (`portfolio.md`, `resume.md`, `blog.md`); read `CONTEXT.md` plus only the file of the zone the task touches. Keep the ADR clause.
- [ ] **Step 2:** In `README.md:14`, drop "lanes," from the list and add that each zone's own terms are in `docs/context/<zone>.md`.
- [ ] **Step 3:** Run `npm test` and `npm run typecheck`. Expected: green.
- [ ] **Step 4:** Commit `docs(#504): CLAUDE.md and README point at docs/context/`.
