# mapa: Portfolio glossary

Read `CONTEXT.md` first: the common terms are used here without being redefined. This zone is what `worldZoneAt` gives to Portfolio: the land west of `ZONE_SPLIT_X` + `shoreWidth(y)` (leaving out the headland and its shore) and north of `ZONE_SPLIT_Y`, plus `STATION_LAND`, the terminal station, which stays Portfolio although it lies south of that seam.

### Tinker sign
(Cartel del taller.) The Portfolio sign is the tinker sign built at `TINKER_SITE` (60, -24, 13.5) on the ridge of the south assembly hall, audited through `TINKER_SIGN` and animated by `tinkerAnimator` (the `l` tube and one marquee bulb exist only in its layer `tinker.lights`, from `tinkerLights`, so a static build shows the `l` panel without its letter); the `piece` exhibit is `cartel-taller`, and `cartel-taller-escena` is a crop of the world, with no `build` or `animate`.
Its cap is `TINKER_CAP` 13.8 (×1.5 since #521, `TINKER_SCALE`).
Code: `src/scenes/sign-tinker.ts` (`tinkerSign`, `TINKER_SIGN`, `TINKER_SITE`, `TINKER_CAP`, `TINKER_SCALE`, `tinkerAnimator`).
