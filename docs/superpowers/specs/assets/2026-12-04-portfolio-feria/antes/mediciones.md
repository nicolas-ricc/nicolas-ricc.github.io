# Mediciones «antes» de la feria del Portfolio

Medido el 2026-12-05 sobre el commit de `main` 2fc89d7baedc90fb6df39eef431520c176100473 (el árbol de `src/`, `lab/` y `scripts/` de la rama es idéntico al de ese commit; la rama solo agrega archivos de `docs/`).

Herramientas: agent-browser 0.45.0 sobre HeadlessChrome 158.0.0.0 (`navigator.userAgent`), servidor de desarrollo Vite en `localhost:5173`. `prefers-reduced-motion: reduce` da `false` (headless sin emulación).

## Método

- **Sólidos elevados** de una escena: `scene.solids.filter((s) => !isFlat(s)).length` sobre `world(SEED)` (semilla 7). **Portfolio** = shipyard + factory + hinterland + fair. **Mundo** = suma de las siete escenas, igual al total de `world(SEED).solids` filtrado por `!isFlat`.
- **Acentos estáticos**: `scene.accents.length`, con las mismas agrupaciones. El de Mundo es `assembleWorld(...).scene.accents.length`, el que acota `city-budget.test.ts`. Las luces de los animadores son capas y no cuentan.
- **Polígonos estáticos (city-budget)**: `buildRenderList([...w.terrain.ground, ...w.ground, ...w.solids]).length` de `assembleWorld(undefined, { reducedMotion: true }).scene`, como en `src/scenes/city-budget.test.ts`. Los números salen de `npx tsx .scratch/measure-510.ts`. El script no está versionado (el issue pide correrlo fuera del repo); está copiado completo en `docs/plans/2026-12-05-510-feria-linea-de-base.md`, sección «Numbers measured at planning time».
- **Cargas**: tres cargas frescas de `http://localhost:5173/lab/world.html` (sin `bloom=` y sin `speed=`, para que la página mida con el reloj real; el tick de los animadores forma parte del número), con viewport `agent-browser set viewport 1600 900 2`, **sin la extensión PixiJS DevTools**, `agent-browser close` entre cargas y una carga previa de calentamiento sin registrar (para que la caché de transformación de Vite esté caliente). Se espera la línea `[lab] first draw: X ms, N static polygons`, se presiona la tecla `4` (encuadre de portada) de inmediato y se espera la línea `[lab] bloom: average … over 60 frames (tick a + render b)`. Algunos de los 60 cuadros muestreados pueden ser anteriores a la tecla (la consulta de consola tarda a ~2 fps); está declarado y no se corrige. Tras cada línea de bloom se tomó una captura (`.scratch/bloom-load-<n>.png`) y se verificó que muestra el encuadre de portada, no el cuadro `all`.
- **Descartada**: una primera ronda completa de tres cargas se descartó porque las capturas se guardaron con una ruta relativa y se perdieron; no es uno de los motivos de validez de abajo. Se rehicieron las tres cargas con ruta absoluta y esas son las registradas.
- **Validez**: una carga cuyo conteo de polígonos de `first draw` difiera de las otras, o cuya línea de bloom no llegue en 180 s, se descarta y se repite. Las tres cargas registradas dieron 73 020 polígonos y el modo `fallback` (presupuesto de 15 ms superado). Después de la revisión se hizo una cuarta carga de control, sólo para comprobar que las capturas de las cargas 1 y 2 (idénticas byte a byte) venían de cargas distintas: 818.7 ms, 73 020 polígonos, tick + render 42.7 ms (29.3 + 13.5), `fallback`. No entra en las tablas ni en la media.
- Las cifras de headless solo son comparables con otras de headless medidas con este mismo método; #520 debe repetirlo.
- **URLs de las capturas** (las mismas para #520): `lab/world.html?speed=0&bloom=on` (teclas `4` y `1` para portada y portfolio) y `lab/storybook.html?speed=0&bloom=on#<id>`, con viewport `1600 900 2` (PNG de 3200 × 1800). Se fuerza `bloom=on` para que dos corridas no elijan modos distintos según la velocidad del host.

## Sólidos elevados y acentos estáticos

| Escena | Sólidos elevados | Acentos estáticos |
| --- | --- | --- |
| shipyard | 686 | 243 |
| factory | 770 | 11 |
| city | 2 410 | 3 513 |
| sea | 97 | 2 |
| hinterland | 453 | 19 |
| tech | 1 622 | 203 |
| fair | 565 | 137 |
| Portfolio | 2 474 | 410 |
| Mundo | 6 603 | 4 128 |

| Medida | Valor |
| --- | --- |
| Polígonos estáticos (city-budget) | 73 020 |

El `first draw` del navegador informó también 73 020 polígonos estáticos en las tres cargas.

## Cargas de `lab/world.html`

| Carga | first draw (ms) | polígonos | tick (ms) | render (ms) | tick + render (ms) |
| --- | --- | --- | --- | --- | --- |
| 1 | 864.5 | 73 020 | 28.1 | 13.1 | 41.3 |
| 2 | 861.0 | 73 020 | 27.1 | 13.6 | 40.7 |
| 3 | 881.3 | 73 020 | 36.2 | 18.0 | 54.2 |
| Media | 868.9 | — | 30.5 | 14.9 | 45.4 |

Líneas crudas de bloom:

- Carga 1: `average 41.3 ms over 60 frames (tick 28.1 + render 13.1), budget 15 ms → fallback`
- Carga 2: `average 40.7 ms over 60 frames (tick 27.1 + render 13.6), budget 15 ms → fallback`
- Carga 3: `average 54.2 ms over 60 frames (tick 36.2 + render 18.0), budget 15 ms → fallback`

Rango de tick + render: 40.7 a 54.2 ms (media 45.4 ms). El tick + render de cada fila es el promedio informado por la página, que puede diferir en 0.1 ms de la suma de sus dos componentes redondeados.

## Carga del host

Es una máquina compartida de 16 núcleos y alta carga, sin tope. `uptime` a las 02:21:26, justo antes de las tres cargas registradas: `load average: 40.14, 35.28, 31.64`; al terminar, `load average: 61.94, 45.12, 36.11`. (Antes de la ronda descartada era `27.15, 28.78, 28.85`.) La carga crece durante las mediciones y la carga 3 es la más dispersa, pero con tres muestras no se puede atribuir la diferencia a la carga del host. Según D11 de #509, se mide y se registra sin tope.

## Script de capturas

Cada captura se tomó con este script (no versionado, en `.scratch/cap-510.sh`), una carga fresca por archivo y con la extensión PixiJS DevTools para leer el encuadre. Uso: `cap-510.sh <archivo> <url> <tecla|-> <id|->`, por ejemplo `cap-510.sh portada.png 'http://localhost:5173/lab/world.html?speed=0&bloom=on' 4 -` y `cap-510.sh storybook-noria.png 'http://localhost:5173/lab/storybook.html?speed=0&bloom=on#noria' - noria`. El cierre (#520) lo puede reusar tal cual cambiando la carpeta de salida.

```bash
#!/bin/bash
# usage: cap-510.sh <file> <url> <key|-> <id|->
export AGENT_BROWSER_SESSION=pixi
O=/work/docs/superpowers/specs/assets/2026-12-04-portfolio-feria/antes
L=/work/.scratch/captures-510.log
f=$1; url=$2; key=$3; id=$4
R="(() => { const c = window.__PIXI_DEVTOOLS_WRAPPER__.stage.children[0]; return JSON.stringify({ x: c.position.x, y: c.position.y, s: c.scale.x }); })()"
agent-browser close >/dev/null 2>&1
agent-browser set viewport 1600 900 2 >/dev/null 2>&1
agent-browser --extension ~/.agent-browser/extensions/pixijs-devtools/ext --args "--headless=new" open "$url" >/dev/null 2>&1
pat="first draw"; [ "$id" != "-" ] && pat="\[storybook\] $id: first draw"
for i in $(seq 40); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "$pat" && echo "$c"|grep -q "bloom forced by URL: on" && break; sleep 5; done
echo "$c"|grep -q "$pat" || { echo "TIMEOUT $f"; exit 1; }
if [ "$key" != "-" ]; then
  b=$(agent-browser eval "$R" | sed 's/^"//;s/"$//;s/\\"/"/g')
  agent-browser press $key >/dev/null 2>&1; sleep 3
  a=$(agent-browser eval "$R" | sed 's/^"//;s/"$//;s/\\"/"/g')
else sleep 3; fi
h=$(agent-browser eval location.hash | sed 's/^"//;s/"$//')
agent-browser screenshot $O/$f >/dev/null 2>&1
fd=$(echo "$c"|grep "$pat"|head -1|sed 's/^\[[a-z]*\] //')
{ echo "== $f"
  if [ "$key" != "-" ]; then echo "before: $b"; echo "after: $a"; else echo "hash: $h"; echo "$fd"; fi
  echo "sha256: $(sha256sum $O/$f|cut -d' ' -f1)"; } >> $L
tail -5 $L
```
