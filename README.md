# mapa

Personal site: a night-time isometric map with three zones (Portfolio, Resume, Blog).

- `npm run dev` — development (downloads the blog feed first).
- `npm test` — unit tests (Vitest).
- `npm run build` — validates `content/*.json`, downloads the feed, builds and prerenders `/portfolio/`, `/cv/`, `/blog/`.
- `npm run typecheck` — `tsc --noEmit`. In a fresh clone run `npm run feed` first: `content/blog.generated.json` is gitignored and `src/main.ts` imports it (`predev`/`prebuild` already do it for you).
- `npm run legibility` — level 3 of the sign legibility guardrails: starts its own vite on 5179, opens every context exhibit in agent-browser at 1.17 and 0.83 with bloom, measures contrast, halo and OCR in pixels and writes `docs/superpowers/specs/assets/carteles-legibilidad/REPORT.md` with the crops. `--tick <ms>` poses the Writing raft at `poseAt(ms)` (through the storybook's `?tick=`) and writes `REPORT-t<ms>.md` and `-t<ms>` crops instead. Needs agent-browser; not run in CI.
- `npm run wreck-sweep` — sweeps the `#pecio` exhibit in agent-browser: 3 bloom modes × 2 phone/foldable layouts × 40 frames of `__lab.tick(250)`, and counts the non-sky pixels outside the content envelope. Starts its own vite on 5180, or uses `--origin`; `--hide` needs the PixiJS DevTools extension. Needs agent-browser; not run in CI.

No public license: `private: true`, the `license` field (ISC) is a leftover of the scaffold and does not apply — the repo is not published to npm.

Domain vocabulary (veil, zone, accent, animator, deck and side pieces, hull rule, frame, exhibit, lot, piece, recipe, style, wall, window, slot, plinth) is defined in `CONTEXT.md`, and each zone's own terms are in `docs/context/<zone>.md`; architecture decisions are recorded in `docs/adr/`.

Editable content lives in `content/*.json`. `public/cv.pdf` is a copy of the CV from `riccomini-multiverse` (`cv/cv.pdf`); it is updated by hand with `gh api repos/nicolas-ricc/riccomini-multiverse/contents/cv/cv.pdf -H "Accept: application/vnd.github.raw" > public/cv.pdf`. Design in `docs/superpowers/specs/`. Plans live in two folders: `docs/plans/` (agent runs) and `docs/superpowers/plans/`; they are not moved, so as not to break links from issues and PRs.

## Isometric world

The site (the root of myxomatosis.xyz; the zones live under `/area/` because `/blog/` is the Hugo blog) shows the whole isometric world: a pure engine in
`src/iso/`, shared terrain in `src/scenes/terrain.ts`, scenes in
`src/scenes/`, including `factory.ts` (Portfolio's factory: the boiler house
of the Fábrica de Luz, Mistley's maltings and a water tank on legs, three
chimneys with marker bands, an outdoor substation and a bucket-wheel
excavator with an animated wheel, `factory.wheel`), `city.ts`
(the Resume orchestrator: the Plaza Mayor and, on its west side, the hotel with the RESUME sign on its facade) and `sea.ts` (point, lighthouse and ships of Blog). The pieces of
Resume live in `src/city/` (`zoning.ts` neighborhoods, `fixed.ts` fixed pieces,
`streets.ts` streets (lanes, crosswalks, median, lamps, traffic lights, crossing plazas, costanera), `lights.ts` windows, neon signs, washed facades and the box occlusion of the fixed pieces' lights; its 40 animatable windows, `MAX_ANIMABLE`, are split among the four barrios by `animableQuota`) and in the
kit `src/kit/` (explored in `lab/kit.html`); the west bank's plan (axes, Plaza Mayor, parcels and the height rings around it; the Plaza Mayor trio of avenues is 18 u wide and its camera side is held down by the avenue cap) is
`src/scenes/city-plan.ts`, which zoning and streets read. At the end
of the west track, where the shipyard's boiler shop used to be, stands the
terminal station (`station.ts`, modeled on Tigre Station of the Mitre
Line: a brick building with tile roofs, clock tower, platforms with
green canopies, buffer stops and a level crossing), with a parked three-car
set on track 2 and a four-car EMU train (`train.ts`) that enters along the
west track from the edge of the bleed, waits 30 s against the buffer stops and leaves
again (`rail.train`, `rail-anim.ts`). The three ships (Damen Combi
Freighter 3850, Damen ASD Tug 2810 and a river pusher with a Jumbo barge)
appear at the river mouth and run along two lanes of two straight legs each: `LANE_OUT`
leaves the river mouth along the island's east coast and goes down to the lower-right
corner of the screen until it leaves the cover, north of Writing's wide site, and
`LANE_BACK` comes back from near that corner to the river mouth, where they fade out
("coming into port"). The headland is on the
island's east coast, Blog's, with the lighthouse at its tip, (410, 347). The ships
neither anchor nor turn in place. The fair's launch, a Tigre
river bus, leaves the fair pier toward the lower-right edge of the cover, fades
out as it crosses that edge, waits off camera and comes back; the wreck in the trench is a coaster split in two. The
world has its origin at `(-60, -60)` and a terrain bleed around all
the content, so that the *cover* camera never shows sky; on the
bleed live the built margins, `hinterland.ts` (Portfolio's industry
to the north and west of the factory, with its power plant) and
`tech.ts` (what is left of Resume's coastal neighborhood, on the estuary; the city itself reaches
the edge of the view: `city.ts` builds every parcel of the plan, north and south
of the Avenida del Barrio, in rings around the Plaza Mayor, and a green belt
separates it from the hinterland; `tech.ts` keeps the arena, the auditorium, two
plazas and the illuminated waterfront on the estuary); `fair.ts` is the fair, in front of the factory
by the river, between the tank farm and the shipyard's workshops, with
its entrance plaza and gate facing the shipyard street, its waterfront won from
the river (wall, railing and lamps) and its pier on the bay; the estuary and the sea continue south until they
meet. The factory takes the place the shipyard sheds had,
between the rail yard and the transfer street, in front of the siding, with the
inclined belt going down to the truck yard (the long belt is gone); the
assembly halls, the workshops and the material yard of the shipyard lie to the
north, behind the factory. The seam between Portfolio and Resume lies at `y 90`
(`ZONE_SPLIT_Y`), with the terminal station as the exception: its land
(`STATION_LAND`, the station land) stays Portfolio. South of the seam, west of
the station, a new strip of Resume holds a row of reconverted warehouses with
the covered market (row 92), a freight row and the rail lands, a fenced band
around the west track with a siding and a parked freight train; on the east
bank, the dock inlet has a fish market, a food hall and fishing boats. The
shipyard gains a floating dock, a container yard, quay cranes and sheet metal.
The STS booms of the quay cranes are nearly horizontal and reach over the water
to the west; they have no tip light on the east bank.
The fair gains a ghost train, a mirror house, a slide, a log flume, booths and
food trucks.

The runtime that builds and animates that world lives in `src/world/` and is shared by the
site and the lab: `stage.ts` (layers, veils and lights per zone: each light, static or
animated, is veiled with the zone of its position, except those of a ship, which follow
the ship's zone),
`assemble.ts` (scene + animators tagged by zone), `frame.ts`
(pure framings, `zoneFrame`/`coverFrame`), `veil.ts` (veil polygons per
zone) and `view.ts` (pure camera: `coverView`, `zoneView`, `clampToBleed`,
`clampToCover`, `unproject`). The site frames with `coverView(host)`: at 16:9 or
wider, the cover rectangle with the real aspect ratio of `#canvas-host`;
narrower, the 16:9 cover fills the host's height and the host is a window of
it, centered on `COVER_FOCUS_U` (0.3354, the column of signs) and clamped to its edges (#351, #428, #521, #548). `zoneView`
stays inside the 16:9 cover on each axis it covers (`clampToCover`).
On the map the visitor can drag the scene (Pointer Events on `#canvas-host`, so a
drag may start on a sign link too: mouse, touch, pen; arrow keys move it by 10 %
of the host; `0` or `Home` recenters) with `panView`, always inside the bleed
(`clampToBleed`), with no zoom and no inertia. A move of 5 px or more is a drag
and does not navigate. The recenter button (`#recentrar`) tweens back to
`coverView`. A resize keeps a moved view, clamped. In a zone the camera is
fixed (`src/pan.ts`, #438).
The 3D zone signs are the navigation (`src/world/signs.ts`): `zoneAtScreen` hit-tests
their polygons before the geography, the links are invisible over them, and
`labelLayout` moves a link to the edge when less than half of its word is inside
the host (the fallback for a host where a sign does not fit); `main.ts` passes
the size of `#app` to `writingSite`, which picks the Writing site: the wide one
when its sign fits, else the tall one; there is no external font, the lettering
is drawn by the kit.
In Resume, `city-anim.ts` adds the `city.windows` layer (up to 40 windows of
downtown, the residential area and the casco, transition and low-rise barrios that switch on and off keeping the percentage
±5 %) and, inside `city.neon`, the flickering neon sign of a bar on the pier or a brewery of row 92; the
rest of the windows and neon signs go to the static accents.

`npm run dev` and open `/lab/world.html` for the lab: thin
pages (`src/lab/page.ts`) that import `assembleWorld`/`buildStage` from
`src/world/` and add `Application`, keys and the performance log.
`/lab/portfolio.html` shows only the shipyard; `/lab/resume.html`
shows the office city plus the shipyard, framed on Resume;
`/lab/blog.html` shows the point, the lighthouse, the trench and the ships,
framed on Blog. Keys `0`..`3` frame world, Portfolio, Resume and
Blog; `4` frames with `coverFrame(16/9)`; `5` rotates the veil focus among
off, Portfolio, Resume and Blog; `6` rotates the lights' bloom among
`off`, `on` and `fallback`; `?bloom=on|off|fallback` forces it on load.
The keys frame; they do not crop: when focusing a zone the neighboring ones peek in
at the edge. `/lab/kit.html` shows every recipe of the kit
(`src/kit/`) on a grid, one row per family (`modern`, `courtyard`,
`lowrise`, `composite`, `curved`, `landmarks`, `industrial`, `reconversion`, `harbor` and `porteno`, see
`src/kit/forms/`); key `s` changes the seed and `1..4` the style (downtown,
bars, residential, civic), except on the `industrial` and `harbor` rows, which always
use their own style, and on the `reconversion` row, which always uses the
warehouses style (freight for `freightShed` and `openDock`). It is not part of the production build. `src/kit/lettering.ts` holds the text planes and the stroke font that the zone signs are lettered with, and `src/kit/legibility.ts` the legibility guardrails they are checked against. To change a scene,
edit its list of solids; for the look, `src/map/palette-iso.ts`.
Specs in `docs/superpowers/specs/`
(`2026-09-13-portfolio-isometrico-design.md`, `2026-09-14-mundo-isometrico-design.md`,
`2026-09-14-resume-ciudad-design.md`,
`2026-09-14-mundo-2-fabrica-distrito-blog-design.md`,
`2026-09-15-margenes-urbanos-design.md`,
`2026-09-15-mundo-3-tecnologico-feria-agua-barcos-design.md`,
`2026-09-15-reintegracion-mundo-iso-design.md`,
`2026-10-14-cyberpunk-crepusculo-neones-bloom-design.md`,
`2026-10-15-resume-nivel-2-kit-zonificacion-luces-design.md`,
`2026-10-15-costura-90-portfolio-denso-galpones-feria-design.md`,
`2026-10-16-barcos-referencia.md`,
`2026-10-17-barcos-inventario.md`,
`2026-10-17-storybook-estructuras-design.md`,
`2026-10-24-fabrica-detalle-design.md`,
`2026-10-27-fabrica-mudanza-design.md`,
`2026-10-27-estacion-terminal-design.md`,
`2026-10-27-barrio-costero-design.md`,
`2026-11-11-carteles-de-zona-assets-design.md`,
`2026-11-15-carteles-de-zona-rediseno-design.md`,
`2026-11-16-storybook-luces-y-encuadre-design.md`,
`2026-11-17-carteles-de-zona-integracion-design.md`,
`2026-11-20-writing-balsa-tablones-design.md`,
`2026-11-22-resume-centro-costero-design.md`,
`2026-12-03-resume-anillos-design.md`,
`2026-12-08-resume-avenidas-visibles-design.md`,
`2026-12-04-portfolio-feria-design.md`).

`/lab/storybook.html` is the structures storybook: it shows one building or
structure at a time, cropped from the world by its box (or built alone at the
origin, for relocatable pieces such as ships and the tower crane; the station
is `#estacion` and `#paso-a-nivel`, regions with the animated train, and `#tren`, the
piece whose lights flip ends every 4 s), with its
animation and a readout panel (solids, ground, faces, accents, box, materials).
A region or context exhibit crops strictly (a solid that only touches the
edge of the box stays out): strips and long flat prisms (fences, quay edges,
rails) are cut to the box, terrain triangles are clipped to it and the shadows
are clipped to it too; piece exhibits and the site are not clipped.
The frame takes the projected bounds of what is drawn (faces, ground, the
clipped shadows, the halos and 16 samples of the animation over 8 s), plus the
box rhombus up to its `h`. The layout is responsive: under 60rem the index goes
above the canvas and the readout below it, and the canvas takes the full width.
The URL hash picks the exhibit (`#faro`); arrows (`←`/`→`, `↑`/`↓`)
or `j`/`k` move to the next or the previous one; `g`, `h` and `a` hide or
show ground, shadows and accents; `6` rotates the bloom; `c` cycles the exhibit
scale (real, 1.17 and 0.83, the cover scales of a laptop and a phone); `?bloom=` forces the bloom and
`?speed=` scales the animation clock up to 100 (`?speed=0`
freezes it; above 100 it is 1); `?tick=<ms>` poses the Writing raft of a context exhibit at `poseAt(ms)` (rest by default). In dev, `__lab.tick` advances the stage and renders it,
for headless time-lapses. The seam at 90 added ten exhibits:
`#dique-flotante`, `#patio-contenedores` and `#grua-muelle` (shipyard),
`#tren-fantasma`, `#casa-espejos`, `#tobogan` and `#tronco-acuatico` (fair),
and `#galpones`, `#playa-carga` and `#mercado-pescado` (city).
The zone signs of #374 are three pairs of exhibits: `#cartel-torre` and
`#cartel-torre-escena` (Resume: `#cartel-torre` is the Resume sign on the hotel roof, on a stand-in of the block), `#cartel-taller` and `#cartel-taller-escena`
(Portfolio) and `#plataforma` and `#plataforma-escena` (Blog, wide site),
plus `#plataforma-escena-angosta` (Blog, tall site). The piece builds
the sign at the origin (the tinker sign on a stand-in of its host); the one "in its scene" is a crop of the real world with its sign.
Judge them at the cover scales with `c`. `npm run legibility` measures contrast,
halo and OCR with a browser, with no exceptions (every row must pass), at rest and, with `--tick`, at a pose of the raft's pitch-and-roll cycle (`REPORT-t<ms>.md`); it does not run in CI.

The lab pages are also built and deployed with the site (every
`lab/*.html` is a Vite input), so the storybook can be seen at
https://myxomatosis.xyz/lab/storybook.html without running the dev server;
they carry `noindex`.

The lights' bloom is not part of the first draw: the site and the lab
enable it after Pixi's first real render (the `postrender` of
`app.renderer`), in the following task (`afterFirstRender`,
`src/world/bloom.ts`; `attachBloom`, `src/world/bloom-runtime.ts`), not by
rAF order nor by `requestIdleCallback`, and they measure 60 frames. If the
average of tick plus render exceeds 15 ms, they remove it and leave a larger
halo on the light points (`fallback`). In development the decision is logged, for
example `[mapa] bloom: average 9.9 ms over 60 frames (tick 6.4 + render
3.5), budget 15 ms → on` (with the `[lab]` prefix in the
lab). In the lab, `?bloom=` forces the mode without measuring and `6` rotates
it. An animated accent layer that sets `bloom: false` (`AnimLayer`,
`src/scenes/animator.ts`) stays out of the bloom: it is drawn additively like
every light but gets no blurred mirror; the paint of the Writing board is that
case. A static `poly` accent with `bloom: false` (`Accent`, `src/iso/accent.ts`)
does the same, so the board's paint stays out of the bloom in the storybook too.

## Tests

Convention: the engine tests do not use Pixi. The guard
`src/iso/pixi-free.test.ts` fails if a source in `src/iso/` or `src/scenes/`
imports `pixi.js`, or if a test in `src/` names it, with single or
double quotes, `import()` or `import type`. Test doubles
(fakes) are used instead. The explicit exceptions are the tests of Pixi modules,
`src/world/stage.test.ts` and `src/world/bloom-runtime.test.ts` (`PIXI_TESTS`
in the guard, #166); a new exception is added there and in this paragraph.

## Deploy

The site is served by a Cloudflare Worker at https://myxomatosis.xyz (`www`
redirects to the apex), declared in `alchemy.run.ts`. There is no GitHub
Actions and no GitHub Pages: deploys run from this machine, with Node 24.

    npm test && npm run typecheck
    scripts/node24.sh npx alchemy deploy --stage prod

Alchemy runs `npm run build` on every deploy (it fetches the blog feed, so it
is never memoized). `/blog/*` and `/mudanza-site/*` are Workers on routes,
deployed from their own repositories; routes run before this custom domain.
The `myxomatosis.xyz` zone is declared by the damodaran stack.
