# Mediciones «después» de Portfolio en asfalto (#569)

Medido el 2026-12-29 sobre la cabeza de la rama `agent/572-asfalto-cierre`, commit 4227a3cde9d63c2a197495d22b647dd4f4d52134 (la rama de la historia `feature/569-portfolio-asfalto` en 0c11d71, con #570 y #571 ya fusionados, más los tests de este cierre; el `src/` medido es el de 0c11d71). La comparación contra `main` usa el punto de ramificación 0ec967bcb1f7303aaf78fae11a01d10f8d5a0b5e (`git merge-base origin/main HEAD`, decisión D12 del plan): el mismo árbol sirve a las capturas «antes» y al lado `main` del primer dibujo, así que la diferencia es solo la de esta historia.

Herramientas: agent-browser 0.45.0 (`agent-browser --version`) sobre HeadlessChrome 158.0.0.0 (`navigator.userAgent`: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36`), Vite 8.2.2 en `localhost:5173` (rama) y `localhost:5174` (worktree `/tmp/main-569` de 0ec967b con `node_modules` enlazado y `content/blog.generated.json` copiado de la rama, porque ese archivo está ignorado por git y sin él el sitio no arranca), tsx 4.23.13, Node 22.18.0. Sin la extensión PixiJS DevTools: el conteo sale del log `first draw` de desarrollo.

## Método

- **Servidores**: se distinguen por el conteo de polígonos de `first draw`: 74 502 en `:5174` (0ec967b) y 74 500 en `:5173` (rama). Todas las capturas y cargas coinciden; ninguna carga se descartó.
- **Primer dibujo**: viewport `1600 900 1`, una carga de calentamiento descartada en cada servidor y luego seis cargas intercaladas (main 1, rama 1, main 2, rama 2, main 3, rama 3), primero para el sitio `/` (línea `[mapa] first draw: … ms, N static polygons` de `src/main.ts`) y después para `lab/world.html?speed=0` (línea `[lab] first draw …` de `src/lab/page.ts`). Cada carga es un `open` nuevo con la consola limpia. Se informa la mediana de cada lado.
- **Polígonos y triángulos**: `npx tsx .scratch/measure-572.ts` y `.scratch/mat-572.ts` (no versionados) en ambos árboles, semilla 7.
- **Máquina compartida** (load average 45 a 51 durante las cargas): el ruido de los milisegundos es grande, ver Carga del host.

## Primer dibujo

### Sitio (`/`)

Calentamientos: main 2918.6 ms (74 502 polígonos), rama 2833.3 ms (74 500).

| Lectura | Lado | polígonos | first draw (ms) |
| --- | --- | --- | --- |
| 1 | main | 74 502 | 2714.5 |
| 2 | rama | 74 500 | 2608.4 |
| 3 | main | 74 502 | 2831.2 |
| 4 | rama | 74 500 | 2770.9 |
| 5 | main | 74 502 | 2792.1 |
| 6 | rama | 74 500 | 2745.8 |

| Lado | Mediana first draw (ms) | polígonos |
| --- | --- | --- |
| main | 2792.1 | 74 502 |
| rama | 2745.8 | 74 500 |
| Delta (rama − main) | −46.3 | −2 |

### Laboratorio (`lab/world.html?speed=0`)

Calentamientos: main 1397.6 ms (74 502 polígonos), rama 1254.8 ms (74 500).

| Lectura | Lado | polígonos | first draw (ms) |
| --- | --- | --- | --- |
| 1 | main | 74 502 | 1231.6 |
| 2 | rama | 74 500 | 1163.5 |
| 3 | main | 74 502 | 1276.0 |
| 4 | rama | 74 500 | 1285.9 |
| 5 | main | 74 502 | 1882.8 |
| 6 | rama | 74 500 | 1491.6 |

| Lado | Mediana first draw (ms) | polígonos |
| --- | --- | --- |
| main | 1276.0 | 74 502 |
| rama | 1285.9 | 74 500 |
| Delta (rama − main) | +9.9 | −2 |

Lectura: el primer dibujo no cambia de forma apreciable (−46 ms en el sitio, +10 ms en el laboratorio, ambos muy por dentro del rango de cada lado, p. ej. main 1231.6 a 1882.8 ms en el laboratorio). `agent-browser errors` vacío tras las dieciséis cargas.

## Polígonos estáticos

`stage.staticCount` es `buildRenderList([...terrain.ground, ...ground, ...solids]).length` (lo mismo que mide `city-budget.test.ts`).

| Parte | 0ec967b | Rama | Diferencia |
| --- | --- | --- | --- |
| Suelo del terreno (`terrain.ground`) | 7 042 | 7 042 | 0 |
| Suelo de las escenas (`ground`) | 1 887 | 1 903 | +16 |
| Sólidos (`solids`) | 65 573 | 65 555 | −18 |
| Total (`first draw`) | 74 502 | 74 500 | −2 |

Triángulos de `buildTerrain(createRng(7))`: suelo 7 042 y sangrado 3 864 en los dos árboles; la rama tiene 7 sólidos de suelo en lugar de 6 (la clase `fair` nueva, en `plaza`) pero los mismos triángulos. La geometría del terreno está fijada por el test de #570 (`src/scenes/portfolio-ground.test.ts`, «the geometry unchanged»: sha256 `f0e5c7d2…925f968d` de los triángulos ordenados, medido en 0ec967b). **El cambio no suma ningún polígono de terreno.**

- **+16 en el suelo**: las 16 franjas de las ocho calles (8 de `paving` y 8 de `road`, un quad por eje recto), en la escena del hinterland (19 → 35 piezas de suelo).
- **−18 en los sólidos**, todo en el hinterland (453 → 450 sólidos, 2 395 → 2 377 polígonos): +5 topes de vía (prismas de `rust` 1 × 2 × 1 en x 86), −1 vagón (25 → 24, el casillero 28 desaparece al acortar `YARD_X.x1` a 86) y el corrimiento del rng del hinterland a partir de la playa (decisión D7 del plan), que vuelve a sortear materiales, contenedores y acopios. En neto, los prismas de `rust` pasan de 200 a 197 (−15 polígonos: +5 topes y −8 prismas de `rust` re-sorteados), los de `steel` quedan en 193 (el vagón perdido se compensa con el re-sorteo) y los conos de `rust` de los acopios bajan de 63 a 60 polígonos. Ninguna otra escena cambia.

El tope de `city-budget.test.ts` (89 800) no se mueve y no se agrega ninguna constante `GROWTH_*`.

## Carga del host

Máquina compartida, sin control; el `uptime` se registra sin tope. `uptime` al crear el worktree: `01:26:19 up 125 days, 23:24, 0 user, load average: 42.40, 48.34, 43.47`; antes de los calentamientos: `01:31:37 up 125 days, 23:30, 0 user, load average: 51.13, 48.83, 44.92`; tras las cargas del sitio: `01:33:00 up 125 days, 23:31, 0 user, load average: 45.73, 47.91, 44.96`; al terminar las del laboratorio: `01:34:11 up 125 days, 23:32, 0 user, load average: 45.81, 47.82, 45.16`.

## Capturas

Sitio con reloj real, laboratorio con `?speed=0`. Los cuatro nombres existen en `antes/` (0ec967b en `:5174`) y en `despues/` (rama en `:5173`). Cada captura se tomó con la consola y los errores limpios, tras la línea `first draw`, la tecla si corresponde y 6 s de espera. Las capturas del sitio no son reproducibles byte a byte (reloj real); la comprobación es la mirada.

| Archivo | Lado | URL | Tecla | Viewport | first draw | Errores |
| --- | --- | --- | --- | --- | --- | --- |
| `inicio-1920x1080.png` | antes | `http://localhost:5174/` | ninguna | 1920 × 1080 @2x | 2602.3 ms, 74 502 | ninguno |
| `inicio-1920x1080.png` | despues | `http://localhost:5173/` | ninguna | 1920 × 1080 @2x | 3230.7 ms, 74 500 | ninguno |
| `portfolio-1920x1080.png` | antes | `http://localhost:5174/area/portfolio/` | ninguna | 1920 × 1080 @2x | 3080.3 ms, 74 502 | ninguno |
| `portfolio-1920x1080.png` | despues | `http://localhost:5173/area/portfolio/` | ninguna | 1920 × 1080 @2x | 2734.4 ms, 74 500 | ninguno |
| `zona-portfolio-1920x1080.png` | antes | `http://localhost:5174/lab/world.html?speed=0` | `1` | 1920 × 1080 @2x | 1291.4 ms, 74 502 | ninguno |
| `zona-portfolio-1920x1080.png` | despues | `http://localhost:5173/lab/world.html?speed=0` | `1` | 1920 × 1080 @2x | 1809.9 ms, 74 500 | ninguno |
| `portada.png` | antes | `http://localhost:5174/lab/world.html?speed=0` | `4` | 1600 × 900 @2x | 1355.0 ms, 74 502 | ninguno |
| `portada.png` | despues | `http://localhost:5173/lab/world.html?speed=0` | `4` | 1600 × 900 @2x | 1288.7 ms, 74 500 | ninguno |

Lo que se ve en cada imagen:

- `antes/inicio-1920x1080.png`: todo el norte del encuadre, astillero, fábrica, hinterland y feria, es un suelo ocre-naranja uniforme (losa y arena); solo la franja junto a la ciudad es gris; sin calles en el hinterland salvo la de `ROAD_Y`.
- `despues/inicio-1920x1080.png`: el mismo encuadre con el suelo de astillero, fábrica y hinterland en asfalto gris oscuro, la feria y la costanera en `plaza` gris violáceo más claro, y la red de calles con veredas claras cortando el hinterland en manzanas; el naranja desaparece del suelo y quedan solo los galpones, los contenedores y los tanques.
- `antes/portfolio-1920x1080.png`: la ruta de Portfolio con el panel de proyectos a la derecha; a la izquierda, el cartel PORTFOLIO sobre la fábrica con todo el suelo alrededor en ocre.
- `despues/portfolio-1920x1080.png`: el mismo panel; a la izquierda el suelo de la fábrica y el astillero en asfalto, la feria en plaza y las calles visibles junto a la nave y la feria.
- `antes/zona-portfolio-1920x1080.png`: el marco de Portfolio del laboratorio: la playa de maniobras llega hasta el cerco de la feria, sobre suelo ocre; la feria entera es arena.
- `despues/zona-portfolio-1920x1080.png`: el mismo marco: asfalto gris en todo el suelo construido, la feria y la costanera en plaza, las calles con veredas (la Avenida de la Feria pegada al cerco oeste, la Calle de las Vías entre la playa y los desvíos de la fábrica, con los dos rieles de `WEST_TRACKS_X` cruzándola por encima), y la playa de maniobras acortada que termina antes de la Avenida, con un tope chico por vía. En las esquinas exteriores de los codos (94, −186), (94, −65.5) y (198, −186) se ven muescas: las franjas no tienen remate en los extremos (advertido por #571; ejes copiados tal cual del plano aprobado).
- `antes/portada.png`: la portada 16:9 del laboratorio con el norte de Portfolio en ocre.
- `despues/portada.png`: la misma portada con el norte de Portfolio en asfalto y plaza y la cuadrícula de calles; la ciudad, el mar, la península y la selva no cambian.
