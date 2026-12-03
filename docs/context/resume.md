# mapa: Resume glossary

Read `CONTEXT.md` first: the common terms are used here without being redefined. This zone is what `worldZoneAt` gives to Resume: the land west of `ZONE_SPLIT_X` from `ZONE_SPLIT_Y` south, except `STATION_LAND`, plus the seawall shore.

### Rail lands
(Playas ferroviarias.) The band `y 129..158` of Resume around the west train track, just south of the seam and the station land: freight lots, a siding with a parked freight train and a fence on its edges. The fence and everything south of the track obey the train's occlusion rule of the station (south of the track, `y_min − 1.4·z_max ≥ 134.5`), so that nothing hides the stopped or moving train.
Code: `src/city/rail-lands.ts`, `src/scenes/station.ts` (the train rule, `TRAIN_CLEAR`).
