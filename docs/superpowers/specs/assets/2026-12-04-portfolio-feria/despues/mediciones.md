# Mediciones «después» de la feria del Portfolio

Medido el 2026-12-05 sobre el commit d5487b9d9d61b2d81cd6eaaa4ba136d568f0dac2 de la rama `agent/520-feria-cierre` (la rama de la historia `feature/509-feria-centro` más los commits solo de tests de este hijo de cierre; el árbol de `src/` es el de la historia).

Herramientas: agent-browser 0.45.0 sobre HeadlessChrome 158.0.0.0 (`navigator.userAgent`: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36`), servidor de desarrollo Vite en `localhost:5173`. `prefers-reduced-motion: reduce` da `false` (headless sin emulación).

## Método

Es el mismo de `../antes/mediciones.md` (sección «Método»): mismas definiciones de sólidos elevados, acentos estáticos y polígonos estáticos, mismo script de conteo (`npx tsx .scratch/measure-520.ts`, el de `docs/plans/2026-12-05-510-feria-linea-de-base.md`), tres cargas frescas de `http://localhost:5173/lab/world.html` sin `bloom=` ni `speed=`, viewport `agent-browser set viewport 1600 900 2`, sin la extensión PixiJS DevTools (sesión `perf` aparte), `agent-browser close` entre cargas, una carga previa de calentamiento sin registrar, tecla `4` de inmediato tras `first draw` y espera de la línea `[lab] bloom:`. Tras cada línea de bloom se tomó una captura (`.scratch/bloom-load-<n>.png`) y se verificó que muestra el encuadre de portada. Algunos de los 60 cuadros muestreados pueden ser anteriores a la tecla; está declarado y no se corrige, igual que en «antes».

Diferencias con «antes»: ninguna en el método. Las tres cargas registradas dieron 76 089 polígonos y ninguna se descartó; no hubo cuarta carga de control. Las capturas se tomaron con `.scratch/cap-520.sh` (el script de «antes» con la carpeta de salida `despues/`), una carga fresca por archivo, con las mismas URL de «antes». Se retomaron las 14 vistas de storybook y la portada y el Portfolio sobre este mismo commit, incluidas las ocho que ya existían (A9 del plan), de modo que las 16 imágenes y estas cifras corresponden a un solo commit. `storybook-montana-rusa-mitad.png` (#515) se conserva tal cual.

## Sólidos elevados y acentos estáticos

| Escena | Sólidos elevados | Acentos estáticos |
| --- | --- | --- |
| shipyard | 684 | 242 |
| factory | 770 | 11 |
| city | 2 410 | 3 513 |
| sea | 97 | 2 |
| hinterland | 453 | 15 |
| tech | 1 622 | 203 |
| fair | 1 171 | 164 |
| Portfolio | 3 078 | 432 |
| Mundo | 7 207 | 4 150 |

| Medida | Valor |
| --- | --- |
| Polígonos estáticos (city-budget) | 76 089 |

El `first draw` del navegador informó también 76 089 polígonos estáticos en las tres cargas (y en la de calentamiento).

Fuera de la feria cambiaron también los acentos del hinterland (19 → 15) y del astillero (243 → 242), y los sólidos elevados del astillero (686 → 684). En la historia, los únicos hijos que tocaron esas escenas fueron #512 (relleno) y #513 (movimientos de zonas: tanques, nave, camiones, muelle de graneles, playa de materiales y talleres); por eso los acentos de Portfolio suben 22 y no los 27 de la feria.

## Cargas de `lab/world.html`

| Carga | first draw (ms) | polígonos | tick (ms) | render (ms) | tick + render (ms) |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 034.0 | 76 089 | 34.1 | 15.8 | 49.9 |
| 2 | 921.0 | 76 089 | 35.5 | 16.5 | 52.0 |
| 3 | 1 000.3 | 76 089 | 33.5 | 18.0 | 51.4 |
| Media | 985.1 | — | 34.4 | 16.8 | 51.1 |

Líneas crudas de bloom:

- Carga 1: `average 49.9 ms over 60 frames (tick 34.1 + render 15.8), budget 15 ms → fallback`
- Carga 2: `average 52.0 ms over 60 frames (tick 35.5 + render 16.5), budget 15 ms → fallback`
- Carga 3: `average 51.4 ms over 60 frames (tick 33.5 + render 18.0), budget 15 ms → fallback`

Rango de tick + render: 49.9 a 52.0 ms (media 51.1 ms); en «antes» fue de 40.7 a 54.2 ms (media 45.4 ms). El tick + render de cada fila es el promedio informado por la página, que puede diferir en 0.1 ms de la suma de sus dos componentes redondeados. La carga de calentamiento (no registrada) dio 962.8 ms, 76 089 polígonos y 51.9 ms (34.2 + 17.6). Las capturas de control de la carga 3 y de la de calentamiento salieron idénticas byte a byte (mismo cuadro de portada); sus líneas de bloom difieren (51.4 y 51.9 ms), así que son cargas distintas, como pasó con las cargas 1 y 2 del «antes».

## Carga del host

Es la misma máquina compartida de 16 núcleos y alta carga, sin tope. `uptime` antes de la carga de calentamiento (14:30:19): `load average: 35.13, 33.05, 33.00`; justo antes de las tres cargas registradas (14:31:50): `load average: 47.51, 37.99, 34.77`; al terminar (14:36:03): `load average: 48.30, 44.73, 38.40`. Con tres muestras no se puede atribuir ninguna diferencia con «antes» a la carga del host. Según D11 de #509, se mide y se registra sin tope.

## Registro de capturas

Salida de `.scratch/captures-520.log` (una entrada por archivo; la última es la que vale). Las capturas de portada y Portfolio registran el encuadre de la cámara antes y después de la tecla; las de storybook, el `hash` y la línea `first draw`.

```
== portada.png
before: {"x":632.140350877193,"y":198.21052631578945,"s":1.4346978557504872}
after: {"x":625.6282875511397,"y":157.14494447691416,"s":1.490356516656926}
sha256: 30da3447b15be50bb34f5b2a00b0505666f68d45151c700971d61f7a5ba700b5
== portfolio.png
before: {"x":632.140350877193,"y":198.21052631578945,"s":1.4346978557504872}
after: {"x":563.7694524495678,"y":279.38904899135446,"s":2.3861671469740635}
sha256: 3cc30f1dd443e9a57912382fd7e74179cfc2494e75bf38a7a7450e1bc08b4025
== storybook-noria.png
hash: #noria
[storybook] noria: first draw 149.1 ms (frame 35.2 ms), 204 static polygons
sha256: d80c3e5ec5d8a37c8fecd4c1ff399958892f87be0613dd70c27061c6b9ba6e10
== storybook-montana-rusa.png
hash: #montana-rusa
[storybook] montana-rusa: first draw 145.9 ms (frame 42.7 ms), 1736 static polygons
sha256: c61e151ff3570d9bc5579a2186cd178c236aabafe918cc235c8faaf12ad4fb44
== storybook-torre-caida.png
hash: #torre-caida
[storybook] torre-caida: first draw 127.6 ms (frame 21.8 ms), 92 static polygons
sha256: bd5a8b8980f5a29c9072cc1e1dfa4fe8fdc0c452f93b8b7a7be8c8b4590eed46
== storybook-carrusel.png
hash: #carrusel
[storybook] carrusel: first draw 125.7 ms (frame 6.1 ms), 341 static polygons
sha256: f9b98244a5b0f3ada40f11acaf2770a750f97bc3307e7c92441ab7b54d6f0d98
== storybook-arcade.png
hash: #arcade
[storybook] arcade: first draw 130.5 ms (frame 13.7 ms), 73 static polygons
sha256: 5181ce6cf20d96cb4564cc506f89d13883609dd71973e650c146fe8fcaad1d01
== storybook-autitos-chocadores.png
hash: #autitos-chocadores
[storybook] autitos-chocadores: first draw 127.8 ms (frame 6.6 ms), 324 static polygons
sha256: c480a71e754e1e776d6974368790ef29ec79f71c7e9e1983ee5a832610684ed7
== storybook-muelle.png
hash: #muelle
[storybook] muelle: first draw 170.6 ms (frame 84.4 ms), 193 static polygons
sha256: 9274242e9c1cf0e7c44d0439ea94f64397b7d7bffff5150f5b54dc4f44f32150
== storybook-tren-fantasma.png
hash: #tren-fantasma
[storybook] tren-fantasma: first draw 115.7 ms (frame 12.3 ms), 43 static polygons
sha256: fffb3ace294fa6135d31b69e43e171a9f4279029617f6cda1e3f36ccdccb80f7
== storybook-casa-espejos.png
hash: #casa-espejos
[storybook] casa-espejos: first draw 131.0 ms (frame 13.5 ms), 27 static polygons
sha256: e055e479bb18d241ccf46b94451bbc10fbb7db8e68a3006f5086c974ebe5fafe
== storybook-tobogan.png
hash: #tobogan
[storybook] tobogan: first draw 175.0 ms (frame 13.8 ms), 749 static polygons
sha256: 41d9677750cf5c5466b826ab1dc8f3e80734c8132a61360ddc4a2fe8421f4e11
== storybook-tronco-acuatico.png
hash: #tronco-acuatico
[storybook] tronco-acuatico: first draw 138.1 ms (frame 78.1 ms), 168 static polygons
sha256: e9c03bdee9fc2f4d19e342bc7cce6a9b1a7824eb606842ac9e6efb77b167c129
== storybook-entrada-feria.png
hash: #entrada-feria
[storybook] entrada-feria: first draw 129.8 ms (frame 75.6 ms), 535 static polygons
sha256: d7b8a4c23cef5ce2fdc6e173942586eefce8bec247e4a3b3ab7ab0ce2d370bf4
== storybook-costanera-feria.png
hash: #costanera-feria
[storybook] costanera-feria: first draw 116.7 ms (frame 93.3 ms), 356 static polygons
sha256: 0c2d508667fc38400c5f8e7490d171a864a0f3b1f559ca2cf8a04aee116ee21e
== storybook-puestos.png
hash: #puestos
[storybook] puestos: first draw 133.5 ms (frame 89.8 ms), 883 static polygons
sha256: aa62520a7f80c11aba426aa564f8a25dcf663bba26329a238371baacf1581dd5
```
