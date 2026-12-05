# 0006. Height rings around the Plaza Mayor

## Status

Accepted. Decided 2026-12-03 in story #507 (spec `2026-12-03-resume-anillos-design.md`), implemented in #538 to #541. It does not supersede an earlier ADR: none covered zoning.

## Context

The height of the west bank's buildings came from several rules that stacked up:

- `barrioAt` split the city into bands by the distance to `PLAZA_CENTER` and by y (320, 348, 378, 380).
- The tower zone (`towerZone`: distance of at least 150 from the plaza and y below 320, with `TOWER_FREE_H` and `MODERNO_SLAB`) kept the glass towers away from the plaza.
- A one-step rule between neighbours (`parcelNeighborhoods`, `stripNeighborhoods`, `BARRIO_STEP`) kept a barrio from jumping two levels next to another one.
- The coastal cut (`COASTAL_CUT_Y`, y 378) was a zoning border: south of it the tech scene built its own coastal neighborhood of low houses.
- The pan strip had its own mixture field (`strip-mix.ts`).

Seen on the map, the height changed in columns, not in concentric rings: towers and the plaza, then lower, then lower, then houses all at once. The step rule also flattened every mixture, and the cut meant that the same kind of parcel was built by two scenes with two sets of rules.

## Decision

The height follows concentric rings around the Plaza Mayor, and nothing else decides it.

- The distance of a parcel is `plazaDistance`: from its centroid to the `PLAZA_MAYOR` rectangle (132..186 by 206..320), 0 inside. There are five rings (`RINGS`): A1 0 to 80, A2 80 to 200, A3 200 to 300, A4 300 to 350 and A5 from 350 on.
- Each ring is a mixture by proportion of four kinds, `moderno` (glass tower), `transicion`, `clasico` and `bajo` (low houses), and no ring has a single kind. The weights, in percent, are A1 0/20/80/0, A2 70/25/5/0, A3 5/50/45/0, A4 0/0/20/80 and A5 0/0/15/85. A1 is a classic crown around the plaza and the towers live in A2.
- Within `RING_BLEND` (18 u) of a border the weights interpolate linearly with the neighbouring ring's, up to 50/50 on the border (`ringWeights`).
- The kind of a parcel is a deterministic draw from its own stream, `parcelRng(p, RING_SALT)`, so it does not depend on the order or on other parcels. `RING_SALT` is 8, chosen by simulating seed 7 against the table. The proportions are probabilities per parcel, not quotas.
- The fixed pieces stay as they were. The plaza fronts keep recipe and neighborhood: the two bars (`isBarsParcel`), the three `PLAZA_FRONTS` cells (`chamfer`, `mansard`, `balconyBlock`) and the theatre and the civic palace, civic entries of `FIXED_PARCELS` like the library. The other `FIXED_PARCELS` (construction site, water-tower host, telecommunications tower) keep their recipe and take their ring's kind. The hotel lot keeps its plinth only.
- The south of the cut goes to the city. Its parcels belong to `builtParcels` and follow the rings like the rest. Tech keeps the arena, the auditorium, the two plazas (`TECH_CELLS` in `src/scenes/tech-zoning.ts`) and the waterfront (`waterfront(ctx)` in `src/scenes/tech.ts`), plus the south streets and the green belt's jungle.
- The low houses are `scatterHouses` (`src/kit/forms/lowrise.ts`), a kit recipe. The `houses()` of the old neighborhood-houses module was not a kit recipe and is deleted with it.
- The caps that exist stay on top: `BARRIO_HEIGHTS` (a tower is 40 to 50), `trainCap`, `maxHeightFor` (nothing covers the RESUME sign) and the maximum of 50.

Deleted with the old rules: the bands of `barrioAt` and `Parcel.barrio` / `Parcel.d`, `towerZone`, `TOWER_FREE_H`, `MODERNO_SLAB`, the step rule (`parcelNeighborhoods`, `stripNeighborhoods`, `stripZoning`, `stripRecipe`, `BARRIO_STEP`), `strip-mix.ts`, the tech `low` kind, `stripBlock` and the `zoneKinds` draw, and the neighborhood-houses, monoblock, school and club modules with their exhibits `monoblock`, `casas`, `escuela` and `club`.

Considered and rejected:

- Rings by the distance to the plaza's center: they would be circles and would not follow the elongated plaza (spec section 2).
- Exact quotas per ring: they would couple the parcels to each other and to their order, and the proportions are meant as per-parcel probabilities (spec section 3).
- Keeping the one-step rule: it flattened every mixture, and with it the rings would not mix (spec section 5).

## Consequences

- The proportions measured on seed 7 stay within 15 points of the table in every ring. The largest deviation per ring is A1 12.3, A2 5.1, A3 11.7, A4 9.5 and A5 3.8 points (A1 has only 13 buildings). `src/city/ring-zoning.test.ts` holds the tolerance of 15.
- The budget grows where the buildings moved. Raised solids: city 2 410 to 3 655, tech 1 622 to 362, world 7 209 to 7 194. Static accents of the world 4 209 to 5 836, static polygons 75 928 to 81 652, which is `GROWTH_507` (5 724 and 1 627) in `src/scenes/city-budget.test.ts`, subtracted in the two #427 tests. The caps were rewritten at the measured value times 1.1: city solids 4 000, city static accents 5 800, polygons 89 800 and accents 6 400.
- The cost in time is nil: tick plus render of `lab/world.html` is 40.3 ms against 41.6 ms before (DPR 2, mean of three loads), and against `main` 40.0 ms for the branch and 40.9 ms for `main` at DPR 1, 0.9 ms below it, within the threshold of 2 ms.
- All windows belong to `city/lights.ts`: the parcels that moved from tech to the city get the city's lights and `techAnimator` no longer animates them, so no window is left without an owner or has two.
- The exhibits `monoblock`, `casas`, `escuela` and `club` are removed with their modules. The arena, the auditorium and the plazas keep theirs.
- The RESUME sign reads whole in the home and zone captures. On the phone cover framing it is still cropped at the left edge; that comes from `coverView`, is the same as before the story and is tracked in #545.

Sources: `src/city/rings.ts` (`RINGS`, `RING_BLEND`, `RING_SALT`, `plazaDistance`, `ringWeights`, `ringKind`), `src/city/zoning.ts` (`PLAZA_FRONTS`, `FIXED_PARCELS`, `BARRIO_HEIGHTS`, `parcelRng`, `builtParcels`), `src/scenes/tech.ts`, `src/scenes/tech-zoning.ts` (`TECH_CELLS`), `src/kit/forms/lowrise.ts` (`scatterHouses`), `src/scenes/city-budget.test.ts` (`GROWTH_507`), `src/city/ring-zoning.test.ts`; spec `docs/superpowers/specs/2026-12-03-resume-anillos-design.md`; study plan `docs/superpowers/specs/assets/2026-12-03-resume-anillos/plano.html`; measurements `docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes/mediciones.md` and `despues/mediciones.md`; plans `docs/plans/2026-12-05-538-anillos-linea-de-base.md`, `docs/plans/2026-12-05-539-anillos-zonificacion.md`, `docs/plans/2026-12-05-540-sur-a-la-ciudad.md` and `docs/plans/2026-12-05-541-anillos-cierre.md`; issues #507, #538, #539, #540, #541.
