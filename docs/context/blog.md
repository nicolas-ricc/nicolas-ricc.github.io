# mapa: Blog glossary

Read `CONTEXT.md` first: the common terms are used here without being redefined. This zone is what `worldZoneAt` gives to Blog: everything east of `ZONE_SPLIT_X` (the headland, its reef and its shore) and the open sea. The zone shows as Writing; its id and route stay `blog`.

### Boom
(Pluma.) The inclined arm of a deck crane, rising from the cab toward the bow and carrying the hook. Avoid "jib", which names the arm of the tower crane in `pieces.ts`.
Code: `src/scenes/ships.ts` (deck cranes of the cargo ship).

### Stay
(Estay.) The taut cable from a deck crane's cab roof to the tip of its boom.
Code: `src/scenes/ships.ts` (deck cranes of the cargo ship).

### Lanes
(Carriles.) The two nearly straight routes the ships follow between the river mouth and the southern edge of the cover: the outbound lane `LANE_OUT` starts at the mouth (362, −16), runs off the island's east coast and heads south-southeast, east of the moved headland's tip and of Writing's narrow site, until it leaves the cover; the return lane `LANE_BACK` enters from the bottom, passes east of the wreck and west of Writing's wide site, runs about 42 u east of the outbound lane on the northern stretch and ends at the mouth (397, −39). Ships move along them at `LANE_SPEED` (1.2 u/s), fade in and out (`FADE_U`, `alphaAt`) at both ends of each lane (the sea end lies in the bleed), and cycle out, off camera (`OFF_MS`), back, in port (`PORT_MS`); ship k runs at phase k·T/3 of `CYCLE_MS`. They neither anchor nor turn in place.
Code: `src/scenes/sea-anim.ts` (`LANE_OUT`, `LANE_BACK`, `LANE_SPEED`, `shipStateAt`, `CYCLE_MS`); introduced in #87, reshaped in #425 (story #423).

### Raft
(Balsa.) The Writing platform since #451: a single `mesh` of planks (`timber`, ragged ends, tone +0 or +1 of the ladder) over three beams and a backing sheet, sitting straight on the water with no foam or shadow ring around it (removed 2026-11-20 at the owner's request), the contact with the water told by the wet band and the beams at the waterline, and the texture (grain and nails) as faces of the same mesh, in painter's order. `raftAt(site, pose)` builds it at a site and a rigid pose (`dz`, `pitch`, `roll`); `RAFT` holds its measures (`plankW` 2.4 …); `raftEnvelope` is its outline, whose extent `PLATFORM_DECK` (76.6 × 30.3) records for the host comparison. The Decal paints the word on it.
Code: `src/scenes/raft.ts` (`raftAt`, `raftPlane`, `RAFT`, `REST_POSE`, `buildRaft`, `raftEnvelope`), `src/scenes/sign-platform.ts` (`PLATFORM_DECK`), `src/iso/rigid.ts` (`rotateAbout`, `rigid`).

### Decal
(Calcomanía.) Paint that is part of a solid: faces of the same `mesh`, coplanar with the receiving face (the plank) and clipped to it, drawn in the solids pass. Unlike an accent it has no layer of its own, so it takes no bloom and has no lights layer to opt out of. A `SignSpec` declares exactly one of `color` or `decal`; for a decal, `staticContrast` is the minimum over its faces of the contrast of its tone against the receiving face (`navy` on `timber`: 8.04:1).
Code: `src/kit/legibility.ts` (`SignSpec`, `signSpec`, `staticContrast`), `src/scenes/raft.ts`, `src/map/palette-iso.ts` (`timber`, `navy` in `ISO_TONES`).
