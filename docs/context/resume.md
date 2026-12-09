# mapa: Resume glossary

Read `CONTEXT.md` first: the common terms are used here without being redefined. This zone is what `worldZoneAt` gives to Resume: the land west of `ZONE_SPLIT_X` + `shoreWidth(y)` (leaving out the headland and its shore) from `ZONE_SPLIT_Y` south, except `STATION_LAND`, plus the seawall shore.

### Rail lands
(Playas ferroviarias.) The band `y 129..158` of Resume around the west train track, just south of the seam and the station land: freight lots, a siding with a parked freight train and a fence on its edges. The fence and everything south of the track obey the train's occlusion rule of the station (south of the track, `y_min − 1.4·z_max ≥ 134.5`), so that nothing hides the stopped or moving train.
Code: `src/city/rail-lands.ts`, `src/scenes/station.ts` (the train rule, `TRAIN_CLEAR`).

### Hotel sign
(Cartel del hotel.) The Resume sign is the hotel's (`hotel`, in `src/scenes/sign-hotel.ts`, built by `city()`): the hotel is one block (`HOTEL_BLOCK`, in `src/scenes/hotel-plan.ts`, x 74.5..125.5, y 235.5..313.5, up to `HOTEL_ROOF` z ≈ 47.23 = 0.4 + `HOTEL_FLOORS` = 11 floors of 59.6/14, #506) and RESUME stands on its roof, on the `facade` plane at x 123 stretched by `SIGN_STRETCH` (1.17), cap height `HOTEL_CAP` = 12, built at `SIGN_SITE`, the center of its baseline (z ≈ 48.83 = `HOTEL_ROOF` + 1.6), extruded, over a thin `navy` plate (`SIGN_BACKING`) and a steel lattice with a walkway in front, audited through `RESUME_SIGN`; the oracle measures the aspect of a `facade` sign on its projected sides, like the ground ones (limit unchanged); `hotelStandIn` is the block alone, for the `piece` exhibit `cartel-torre`; `cartel-torre-escena` is a crop of the world, with no `build`.
Code: `src/scenes/sign-hotel.ts` (`hotel`, `hotelStandIn`, `hotelSign`, `RESUME_SIGN`, `SIGN_SITE`, `SIGN_STRETCH`, `SIGN_BACKING`, `HOTEL_CAP`; re-exports `HOTEL_BLOCK`, `HOTEL_FLOORS`, `HOTEL_ROOF`, `HOTEL_CENTER`).

### Ring
(Anillo.) One of the five bands of distance around the Plaza Mayor that zone the west bank's parcels (#507, #541). `e` is the distance from the parcel's centroid to the `PLAZA_MAYOR` rectangle (132..186 × 206..320), 0 inside it. Each ring weighs the four kinds a parcel can take, in percent:

| Ring | e (u) | moderno | transicion | clasico | bajo |
|------|-------|---------|------------|---------|------|
| A1 | 0 to 80 | 0 | 20 | 80 | 0 |
| A2 | 80 to 200 | 70 | 25 | 5 | 0 |
| A3 | 200 to 300 | 5 | 50 | 45 | 0 |
| A4 | 300 to 350 | 0 | 0 | 20 | 80 |
| A5 | ≥ 350 | 0 | 0 | 15 | 85 |

Across each border the weights blend over `RING_BLEND` (18 u) on either side: they interpolate toward the nearer neighbour ring, up to 50/50 on the border itself, and a border belongs to the outer ring (`ringWeights`). Each parcel draws its kind from its own stream, `parcelRng(p, RING_SALT)` (`RING_SALT` is 8), through `ringKind`; the proportions are probabilities, not quotas. Some parcels skip the draw: the bars north of the plaza, the civic ones of `FIXED_PARCELS` (palace, theatre, library) and the three fixed fronts of `PLAZA_FRONTS` (103,171 chamfer, transicion; 73,171 mansard, clasico; 103,351 balconyBlock, transicion), and the library sits at (43,201). The city builds every parcel on both sides of the coastal cut (the hotel lot gets its plinth only), except the four landmark cells tech keeps: `ARENA`, `AUDITORIUM` and the two `PLAZAS`.
Code: `src/city/rings.ts` (`plazaDistance`, `RINGS`, `RING_BLEND`, `ringWeights`, `ringKind`, `RING_SALT`), `src/city/zoning.ts` (`neighborhoodOfParcel`, `PLAZA_FRONTS`, `builtParcels`), `src/scenes/tech-zoning.ts` (`ARENA`, `AUDITORIUM`, `PLAZAS`).

### Avenue cap
(Plano de cámara.) The height ceiling that keeps the asphalt of the plaza avenue and of both diagonals visible from the camera (#551, #557; `trainCap` generalised): a building on the camera side of the road cannot rise high enough to hide it. `AVENUE_CAP.axes` are the trio `plaza`, `diagonalNorte`, `diagonalSur`, each 18 u wide since #551. The rule, with W the axis's total width `a.w` (18), v the visible fraction of the road (`AVENUE_CAP.v`, 0.2), D the gap from the road's camera-side edge (W/2 from the axis) to the nearest vertex of the parcel's polygon (0 when it touches), n the axis's unit normal toward the camera (`n·(1, 1) > 0`) and 1.4 = `Z_SCALE`, floored at `AVENUE_CAP.floor` (5):

`cap(D) = (W·(1 − v) + D) / (1.4·(nₓ + n_y))`

| Axis | Camera side | k = nₓ + n_y | Front cap (D = 0) |
|------|-------------|--------------|-------------------|
| plaza | south | 1.00 | 10.3 |
| Diagonal Norte | south-west | 0.69 | 14.9 |
| Diagonal Sur | south-east | 1.31 | 7.9 |

Only parcels on the camera side count: the centroid lies in front of the axis (`s > 0`) and projects onto the segment (`0 ≤ u ≤ L`); the cap of a parcel is the minimum over the three axes (`Infinity` when none covers it). `maxHFor` takes it as a third minimum next to the neighbourhood cap and `trainCap`. Exceptions: the six `FIXED_PARCELS` (palace, theatre, library, construction site, water tower host, telecom tower) are exempt, as are the hotel lot (`HOTEL_LOT`, outside the built parcels) and the tech cells (`TECH_CELLS`, dropped from `builtParcels` and built by `tech()`); the `PLAZA_FRONTS` do take it. In `assign`, a non-fixed city-barrio parcel whose Avenue cap is below its kind's `hi` (`BARRIO_HEIGHTS`) gets the band `{ lo·maxH/hi, maxH }` instead of `{ min(lo, maxH), maxH }`, so its recipes scale their draw to the lowered ceiling. The decision is in `docs/adr/0007-camera-plane-over-the-plaza-mayor-trio.md`.
Code: `src/city/avenue-cap.ts` (`AVENUE_CAP`, `cameraFrame`, `avenueCap`), `src/city/zoning.ts` (`maxHFor`, `assign`).
