# mapa: Portfolio glossary

Read `CONTEXT.md` first: the common terms are used here without being redefined. This zone is what `worldZoneAt` gives to Portfolio: the land west of `ZONE_SPLIT_X` + `shoreWidth(y)` (leaving out the headland and its shore) and north of `ZONE_SPLIT_Y`, plus `STATION_LAND`, the terminal station, which stays Portfolio although it lies south of that seam.

### Tinker sign
(Cartel del taller.) The Portfolio sign is the tinker sign built at `TINKER_SITE` (60.5, 59, 21.5) over the boiler hall of the Fábrica de Luz (#548; it stood on the south assembly hall until then). Since #548 the sign is turned to the plane y = const, the word along +x (U = (1, 0, 0), N = (0, 1, 0)) as RESUME's facade is, with `facade: true` on its spec, and its word is stretched ×`TINKER_STRETCH` (1.22) along u (the smallest hundredth that clears the facade aspect limit; ×1.17 fails it). z 21.5 puts the deck at 25, over the maltings' ridges (z 24). The panels slide along u by `SLIDE` per unit of depth, so the view ray through a panel's face keeps its place on the word. The scaffold stands on `FACTORY_ROOFS` (the maltings' twin gables and the boiler hall's slate roof) and on the ground at both ends, and its posts keep off `FACTORY_KEEP_OUT` (stair tower, gable steps, ridge caps, stacks); `shipyard()` still builds it. Turning it into depth is what lets the three signs fit whole on a portrait phone, together with `COVER_FOCUS_U` 0.3354 and Writing's tall site at (424, 416). It is audited through `TINKER_SIGN` and animated by `tinkerAnimator` (the `l` tube and one marquee bulb exist only in its layer `tinker.lights`, from `tinkerLights`, so a static build shows the `l` panel without its letter); the `piece` exhibit is `cartel-taller`, and `cartel-taller-escena` is a crop of the world, with no `build` or `animate`.
Its cap is `TINKER_CAP` 13.8 (×1.5 since #521, `TINKER_SCALE`).
Code: `src/scenes/sign-tinker.ts` (`tinkerSign`, `TINKER_SIGN`, `TINKER_SITE`, `TINKER_STRETCH`, `FACTORY_ROOFS`, `FACTORY_KEEP_OUT`, `TINKER_CAP`, `TINKER_SCALE`, `tinkerAnimator`).

### Fair
(Feria.) The fairground of Portfolio, a plaza-paved ground in front of the factory by the river, between the tank farm and the shipyard's workshops, at `FAIR` x 100..296, y −186..−42. Since #569 the whole fair, the waterfront fill included, is `plaza` over the terrain class `fair` (it was sand over `east`), and the rest of Portfolio's built ground is asphalt. Until #513 it stood on the bay, north of the factory; that child moved it by (16, 126), and the waterfront fill (#512) and the moved entrance gave it its present shape. Its attractions (the roller coaster, the Ferris wheel, the carousel, the drop tower, the bumper cars, the arcade, the ghost train, the mirror house, the slide, the log flume) stand in the lots of `LOTS`, and the exhibits of the `fair` group show them one by one. Story #509 put the fair at the centre of Portfolio.
Code: `src/scenes/sprawl-grid.ts` (`FAIR`, `fairShoreX`), `src/scenes/fair-kit.ts` (`LOTS`), `src/scenes/fair.ts` (`fair`).

### Waterfront
(Costanera.) The land the fair won from the river and the bay, with a wall, a railing and lamps along its edge. `FAIR_FILL` is its polygon, from (196, −120) east to the widest point (274, −84) and back to (196, −40), and `inFairFill` tells whether a point is on it: the fill is land even where the terrain would be water. `fairShoreX` follows its east chain, so the pieces placed from the shore (the boardwalk, the booths, the umbrellas, the boats and the log flume's end) stay on land. `SHORE_CHAIN` and `fairGround` build the wall and furniture on that edge (#512 and #514, story #509); the exhibit is `costanera-feria`.
Code: `src/map/geo.ts` (`FAIR_FILL`, `inFairFill`), `src/scenes/sprawl-grid.ts` (`fairShoreX`), `src/scenes/fair-ground.ts` (`fairGround`, `SHORE_CHAIN`).

### Fair entrance
(Entrada.) The way into the fair, facing the shipyard street on its south side: a paving plaza at x 104..198, y −42..−18, with a second paved patch at x 160..198, y −18..−2, and a gate of two stone pillars at (147, −43.5) and (154, −43.5) under a copper lintel. The amber `GATE_SIGN` is on the lintel's south face and the neon marquee lines up with it; a steel fence runs along the fair's south edge, leaving gaps for the gate and the main walk; the west fence along `FAIR.x0` leaves the gap where the road arrives. Built by #513 and finished by #514 (story #509); the exhibit is `entrada-feria`.
Code: `src/scenes/fair.ts` (`gate`, `GATE_SIGN`), `src/scenes/fair-ground.ts` (`WALKS`).

### Launch
(Lancha.) The Tigre river bus of the fair, moored off the tip of the fair's pier `PIER` on the bay. It leaves toward the lower-right edge of the cover along `FERRY_ROUTE`, from (298, −100) through (420, −64) to (644.1, −35.2), 29.5 u past the edge, at `FERRY_SPEED`, and fades out (`FADE_U`) before the end. It then waits off camera for `FERRY_OFF_MS` and comes back along the same route, to stand `FERRY_PAUSE_MS` at the pier; `ferryAt` gives its state at any moment of the cycle. Its route stays clear of the ships' lanes (#512, story #509), and its lights keep the zone `portfolio` (ADR 0001).
Code: `src/scenes/sea-anim.ts` (`FERRY_ROUTE`, `FERRY_SPEED`, `FERRY_PAUSE_MS`, `FERRY_OFF_MS`, `FADE_U`, `ferryAt`), `src/scenes/fair.ts` (`PIER`).

### Booths
(Puestos.) The row of game and food stalls with striped awnings and counters along the east side of the fair, at `BOOTH_ROW` y −168..−84, one slot every 6 u. `boothSlots` places each slot at `fairShoreX − 22 .. − 18`, so the row follows the waterfront; it skips the flume channel, the boardwalk and the wheel's front. `boothRow` gives each slot a type by weighted draw, and `MUST_HAVE` guarantees the shooting gallery and the popcorn cart for any seed. Two more food trucks stand in the `FOOD_COURT` by the entrance. Built by #519 (story #509); the exhibit is `puestos`.
Code: `src/scenes/fair.ts` (`BOOTH_ROW`, `boothSlots`), `src/scenes/fair-booths.ts` (`boothRow`, `MUST_HAVE`, `FOOD_COURT`), `src/scenes/sprawl-grid.ts` (`fairShoreX`).

### Portfolio streets
(Calles de Portfolio.) The street network of Portfolio's industrial bleed, added by #571 (story #569) from the approved plan. Like the rest of the hinterland it lies on the bleed, so it exists only with the whole world. Each street is a `road` strip of width `w` at z 0.1 over a `paving` sidewalk strip of width `w + 4` (2 u each side) at z 0.05, along a straight axis. All eight sidewalks are pushed before all eight roads, so a sidewalk never crosses another street's carriageway at a junction. `hinterland()` pushes the streets first, so every later strip (the yard and west track rails, `ROAD_Y`, the tank-farm wall) paints over them.
- **Avenida de la Feria** (8), x 94 from y −186 to −65.5. It runs along the fair's west fence (x 100..100.3), which is the edge of its east sidewalk; `ROAD_Y` (y −176) runs across it and ends at the fence line (x 100), a T junction.
- **Calle de las Vías** (6), y −65.5 from x −112 to 94. It lies between the marshalling yard (southmost rail at y −71) and the factory rail yard's N-S tracks (`RAIL_YARD_X`, from y −60), hence the narrower width. It is the only street that crosses tracks, at the level crossing of the two `WEST_TRACKS_X` tracks. Paint order draws the crossing, so the rails go over the street.
- **Calle de los Silos** (8), y −141 from x −62 to 94, north of the sheds.
- **Calle del Ferrocarril** (8), x −90 from y −62 to 51, west of the west tracks.
- **Calle de la Feria Norte** (8), y −186 from x 94 to 198, along the fair's north edge.
- **Avenida del Puerto Norte** (10), x 198 from y −330 to −186, north from the end of Calle de la Feria Norte, west of the bulk pier.
- **Calle Norte** (8), y −217 from x 6 to 240, between the high-voltage line and the tank farm.
- **Calle del Playón** (8), y −285 from x 72 to 210, north of the power plant and the tank farm.

The marshalling yard was shortened to `YARD_X.x1` 86 so its rails stop short of the Avenida, each track ending in a small rust buffer stop; the wagons' 10 u slots follow `YARD_X`.
Code: `src/scenes/portfolio-roads.ts` (`PORTFOLIO_ROADS`, `portfolioRoads`), `src/scenes/hinterland.ts` (`YARD_X`, `WEST_TRACKS_X`, `ROAD_Y`).
