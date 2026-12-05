# mapa: Resume glossary

Read `CONTEXT.md` first: the common terms are used here without being redefined. This zone is what `worldZoneAt` gives to Resume: the land west of `ZONE_SPLIT_X` + `shoreWidth(y)` (leaving out the headland and its shore) from `ZONE_SPLIT_Y` south, except `STATION_LAND`, plus the seawall shore.

### Rail lands
(Playas ferroviarias.) The band `y 129..158` of Resume around the west train track, just south of the seam and the station land: freight lots, a siding with a parked freight train and a fence on its edges. The fence and everything south of the track obey the train's occlusion rule of the station (south of the track, `y_min − 1.4·z_max ≥ 134.5`), so that nothing hides the stopped or moving train.
Code: `src/city/rail-lands.ts`, `src/scenes/station.ts` (the train rule, `TRAIN_CLEAR`).

### Hotel sign
(Cartel del hotel.) The Resume sign is the hotel's (`hotel`, in `src/scenes/sign-hotel.ts`, built by `city()`): the hotel is one block (`HOTEL_BLOCK`, in `src/scenes/hotel-plan.ts`, x 74.5..125.5, y 235.5..313.5, up to `HOTEL_ROOF` z ≈ 47.23 = 0.4 + `HOTEL_FLOORS` = 11 floors of 59.6/14, #506) and RESUME stands on its roof, on the `facade` plane at x 123 stretched by `SIGN_STRETCH` (1.17), cap height `HOTEL_CAP` = 12, built at `SIGN_SITE`, the center of its baseline (z ≈ 48.83 = `HOTEL_ROOF` + 1.6), extruded, over a thin `navy` plate (`SIGN_BACKING`) and a steel lattice with a walkway in front, audited through `RESUME_SIGN`; the oracle measures the aspect of a `facade` sign on its projected sides, like the ground ones (limit unchanged); `hotelStandIn` is the block alone, for the `piece` exhibit `cartel-torre`; `cartel-torre-escena` is a crop of the world, with no `build`.
Code: `src/scenes/sign-hotel.ts` (`hotel`, `hotelStandIn`, `hotelSign`, `RESUME_SIGN`, `SIGN_SITE`, `SIGN_STRETCH`, `SIGN_BACKING`, `HOTEL_CAP`; re-exports `HOTEL_BLOCK`, `HOTEL_FLOORS`, `HOTEL_ROOF`, `HOTEL_CENTER`).
