# #554 loader: captures and first-frame measurement

Captured 2026-12-09 on the production build (`vite build` + `vite preview`), 1440×900, headless Chrome 158 with software GL, on a shared host (load average 30–50).

## Method

`Page.captureScreenshot` (agent-browser `screenshot`) waits for the main thread, so a shot asked at 1 s comes back after the boot block with the map in it. The captures below are the compositor's filmstrip instead: a DevTools trace with `disabled-by-default-devtools.screenshot`, driven over CDP in a fresh tab with the cache disabled, timestamps from navigation start. The first Pixi frame is the first `postrender` with a non-empty stage, recorded by a script injected through Pixi's `__PIXI_APP_INIT__` hook, which is identical on both builds. It matches the end of the boot's long animation frame.

## Captures (`/`)

| file | what |
| --- | --- |
| `beam-1006ms.jpg`, `beam-2514ms.jpg` | inside the boot block (main thread busy from ~0.2 s to ~3.3 s in that run): the beam at two different angles |
| `map-5263ms.jpg` | after the first frame: the map, no loader (`#cargando` is gone from the DOM) |
| `resume-951ms.jpg` | `/area/resume/` at ~1 s: the loader covers only the map column |
| `reduced-956ms.jpg`, `reduced-2587ms.jpg` | `prefers-reduced-motion: reduce`: the beam does not move |

On `main` the compositor produces no frames during the block: the screen stays on the empty first paint.

## First Pixi frame, main vs branch (ms from navigation, interleaved cold loads)

| pair | main | branch |
| --- | --- | --- |
| 1 | 7753 | 6359 |
| 2 | 7136 | 7234 |
| 3 | 12808 | 11440 |
| 4 | 9549 | 9316 |
| 5 | 4801 | 3784 |
| **median** | **7753** | **7234** |

The branch is not later. The absolute numbers say little, though: the host is loaded and uses software GL, so single loads spread from 3.8 s to 12.8 s. A 150 ms difference cannot be resolved here, and **no GPU run was possible** (spec §6). The criterion holds by construction: the loader is static markup and its animation runs on the compositor, so it adds no main-thread work before the first frame. A GPU check is still pending.

## Map visible (after the review fix)

The "map visible" time is the first filmstrip frame whose JPEG is larger than 15 KB, which is the map showing through. A first version started the fade in `afterFirstRender`'s deferred task. Under software GL that task waited behind Pixi's slow frames, so the map was visible 2.5–10 s after the first frame, against 1.2–3.1 s on main. The fade now starts inside the first `postrender` (`onFirstRender`), in the frame that shows the map:

| pair | main: first frame → visible | branch: first frame → visible |
| --- | --- | --- |
| 1 | 1606 ms | 1305 ms |
| 2 | 975 ms | 940 ms |
| 3 | 480 ms | 1381 ms |
| 4 | 712 ms | 1374 ms |

The rest of the branch's gap is mostly the 400 ms fade: it has to get far enough through for the frame to pass the size threshold.
