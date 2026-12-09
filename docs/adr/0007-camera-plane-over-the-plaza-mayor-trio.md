# 0007. Camera plane over the Plaza Mayor trio

## Status

Accepted. Decided 2026-12-08 in story #551 (spec `2026-12-08-resume-avenidas-visibles-design.md`), implemented in #556 to #558. It does not supersede 0006: it adds a cap on top of the height rings, which keep deciding the kind and the band of every parcel.

## Context

The plaza avenue and the two diagonals that leave the Plaza Mayor (`plaza`, `diagonalNorte`, `diagonalSur`) are meant to read as flow on the map. They did not. The camera looks from the south-east and `project()` collapses `(1.4, 1.4, 1)`, so a ray that rises `h` advances `1.4·k·h` across the road, with `k = nₓ + n_y` of the axis's normal toward the camera. With the plaza avenue at 12 u and its 1.5 u pavements, any building over about 9.6 u on its camera side covers the whole road, and the classic kind starts at 14. The first row of the camera side hid each avenue whole: measured in the spec's lab (`laboratorio.html`, old widths, no cap) the visible asphalt of the three axes was 0 %, apart from the glimpses at street crossings.

## Decision

The three avenues are 18 u wide and the parcels on their camera side are capped by a plane that rises with the distance from the road.

- **Width.** `AXES` gives `w: 18` to the three (they were 12 u for the plaza avenue and 10 u for the diagonals; the other axes keep theirs). The plaza avenue grows north: its south edge stays at y 234, the north edge of `HOTEL_LOT`, so the axis moves from y 228 to y 225 (band 216 to 234) and the lot and its sign stay put. The diagonals grow about their axes. Streets, lamps, traffic lights and parcel cuts read `a.w` and follow.
- **Camera plane, per parcel.** `avenueCap(p)` in `src/city/avenue-cap.ts` returns, for the parcel `p`:

  `cap(D) = (W·(1 − v) + D) / (1.4·(nₓ + n_y))`, floored at 5

  with W = `a.w` = 18, v = `AVENUE_CAP.v` = 0.2 (the visible fraction of the road, a 3.6 u strip from the edge away from the camera), floor `AVENUE_CAP.floor` = 5, 1.4 = `Z_SCALE`, n the unit normal of the axis toward the camera and D the gap, along n, from the road's camera-side edge (W/2 from the axis) to the **nearest vertex** of the parcel's polygon, 0 when it touches. The centroid does not work: with it the front half of the parcel already hides the road (5 % visible in the lab).
- **Values per axis.** Front caps (D = 0): plaza, camera side south, k 1.00, 10.3; Diagonal Norte, south-west, k 0.69, 14.9; Diagonal Sur, south-east, k 1.31, 7.9. They are the same rule at three orientations.
- **Which parcels.** Only those whose centroid is in front of the axis (`s > 0`) and projects onto its segment (`0 ≤ u ≤ L`; the Diagonal Norte ends at x −14). A parcel near two axes takes the lowest cap, `Infinity` when none covers it. The core and the pan strip are treated alike (`builtParcels`).
- **Band scaling.** `maxHFor` takes the cap as a third minimum next to the neighbourhood cap and `trainCap`. In `assign`, a non-fixed clasico, transicion or moderno parcel (not bajo) whose cap is below its kind's `hi` (`BARRIO_HEIGHTS`) gets the band `{ lo·maxH/hi, maxH }` instead of `{ min(lo, maxH), maxH }`: it keeps the variety of its barrio, shrunk, and the edge is not an even roof.
- **Exceptions.** The `FIXED_PARCELS` (palace, theatre, library, construction site, water tower host, telecommunications tower), the hotel lot (plinth only, its sign tower stands 47 u away) and the tech cells (`TECH_CELLS`) are exempt. The hotel hides the first 55 u or so of the plaza avenue seen from the plaza, and that is accepted.
- **Fronts.** The `PLAZA_FRONTS` do take the cap: they keep recipe and neighborhood, not height. They are not landmarks.
- **No backing.** The far side of the road is not raised to compensate.

Considered and rejected (spec section 8):

- A, a fixed low row: one height for the first row. The simplest, but it jumps from 45 to 8 u in one block, looks forced and does not scale with the width or the orientation of the axis.
- C, stepped setbacks in the recipes: it keeps the towers, but a 34 u tower needs about 48 u behind its front and the block is 24 deep, and eight recipes would have to change.

The camera plane (B) draws the proportion from the geometry, has the shape of `trainCap` and steps naturally; its price is the height of ring A2 along the axes. It is combined with the 18 u width, which leaves more asphalt in view with a taller first row (Diagonal Sur 9.4 u and about 7 u of asphalt at 18 u, 6.2 and 4.4 at 10).

## Consequences

- Visible fraction of the far strip (3.6 u from the edge away from the camera, ground samples, exceptions out of the denominator), `src/city/avenue-visibility.test.ts`: plaza, Diagonal Norte, Diagonal Sur 100 % / 100 % / 100 % with the plinths as exceptions and 100 % / 96.0 % / 97.8 % without the 0.3 u solids; 44.6 % / 93.0 % / 43.1 % at 18 u before the cap; 0 % in the three before the story (spec lab). The Diagonal Norte already passed before the cap, because the hotel covers most of its strip.
- The 18 u bands left two fixed cells without a fitting parcel and `assign` throws if a cell is missing, so they were re-anchored: the library from (73, 201) to (43, 201), the nearest parcel that fronts the plaza avenue from the north (lot 20 x 12); the mansard from (103, 201) to (73, 171), which fronts the Diagonal Norte (lot 21 x 7); the balconyBlock from (103, 321) to (103, 351), the same column (lot 21 x 17). The chamfer at (103, 171) stays.
- The Diagonal Sur band clips the south-east corner of the hotel lot by 8.5 u² (the test pins 8 to 9); no other band touches it.
- The crater at (40, 198) moved to (40, 200), radius 5: the Diagonal Norte band reaches the old one; 200 is 1.2 u clear and still on the y 198 street. The x 40 crossing of the Diagonal Norte went with it.
- A sub-6 rule drops parcels with a side under 6: (−17, 351) north of the cut and (−47, 381) and (−137, 411) south of it (the Diagonal Sur band eats two pieces and the rule drops two; the last two were 16 x 8 and 17 x 9 on main). `PLAN_BOUNDS` parcels go from 125 to 124 and `southParcels()` from 144 to 140.
- The crossing plazas keep R 11 and cover less of the widened bands: Diagonal Norte x bulevar 0.855 (0.950 before), Diagonal Sur x bulevar 0.820 (0.911), Diagonal Sur x sur 0.433 (0.647). The three still hold their crossing points and lane crossings, except the last one, whose lane crossings never fell inside.
- The budget only goes down, since the camera side is lower: raised solids of the world 7 194 to 6 920, static accents 5 836 to 5 313, static polygons 81 652 to 74 311 (city solids 3 655 to 3 383, accents 5 269 to 4 748). No cap of `src/scenes/city-budget.test.ts` moves and no `GROWTH_*` constant is added.
- The cost in time is nil: tick plus render of `lab/world.html` is 58.2 ms on the branch against 58.5 ms on `main` (f03acbb), a delta of −0.3 ms, within the threshold of 2 ms. The figures were taken on a shared host with a load average of 40 to 50 and a spread of 45.6 to 77.2 ms; the difference is inside the noise and only shows that the branch is not appreciably slower.
- The fingerprints were re-recorded on purpose, with a comment of the cause on each. In `src/scenes/south-to-city.test.ts`: the north of the cut ("the north does not move", solids north of y 378 and placed north parcels) goes 2 313 to 2 234 by #556 and to 2 141 by #557, placed 128 to 123, fingerprint `3c7eec6a` to `dc0f95eb` to `211fc0b0`; the north of the lab cut `west: -60` goes 1 492 to 1 413 to 1 363. In `src/scenes/city.test.ts`: the ten EAST and MAIN plinth-piece fingerprints, once per story child. The parcels farther than 90 u from the three axes do not change: `src/city/trio.test.ts` pins 92 of them by hash and fingerprint, measured on f03acbb.
- In the captures, `lab/world.html` zone 2 and the site's Resume route (`/area/resume/`) show the asphalt of the avenues beyond the hotel, with lower fronts and the towers set back behind; before, a wall of towers stood there. In the wide framings (home, cover) the city is cut by the left edge and only strips of asphalt show there.

Sources: `src/city/avenue-cap.ts` (`AVENUE_CAP`, `cameraFrame`, `avenueCap`), `src/city/zoning.ts` (`maxHFor`, `assign`, `LIBRARY_CELL`, `PLAZA_FRONTS`), `src/scenes/city-plan.ts` (`AXES`), `src/scenes/city-grid.ts` (`CRATERS`), `src/scenes/south-to-city.test.ts`, `src/scenes/city.test.ts`, `src/city/avenue-cap.test.ts`, `src/city/avenue-visibility.test.ts`, `src/city/trio.test.ts`; spec `docs/superpowers/specs/2026-12-08-resume-avenidas-visibles-design.md`; lab `docs/superpowers/specs/assets/2026-12-08-resume-avenidas/laboratorio.html`; measurements `docs/superpowers/specs/assets/2026-12-08-resume-avenidas/despues/mediciones.md`; plans `docs/plans/2026-12-09-556-trio-18u.md`, `docs/plans/2026-12-09-557-avenue-cap.md` and `docs/plans/2026-12-09-558-avenidas-cierre.md`; issues #551, #556, #557, #558.
