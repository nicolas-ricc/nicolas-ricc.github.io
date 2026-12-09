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

The branch is not later. The absolute numbers say little: the host is loaded, and software GL is used. Under these conditions the loader left the DOM 2–8 s after the first frame, because Pixi's software frames (~300 ms each) delay the `setTimeout` of `afterFirstRender` and the 400 ms fade. On a GPU this should take roughly one task plus 400 ms, but that was not measured here.
