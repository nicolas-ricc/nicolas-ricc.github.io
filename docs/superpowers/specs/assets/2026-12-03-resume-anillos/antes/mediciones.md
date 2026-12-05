# Mediciones «antes» de los anillos de altura (Resume)

Medido el 2026-12-05 sobre el commit de `origin/feature/507-anillos-plaza` e044931b160f905a69c1bf714eeeac7f9099737a (igual a `main` en ese momento; el árbol de `src/`, `lab/`, `scripts/`, `index.html`, `vite.config.ts`, `package.json` y `package-lock.json` de la rama de trabajo es idéntico al de ese commit; la rama solo agrega archivos de `docs/`).

Herramientas: agent-browser 0.45.0 sobre HeadlessChrome 158.0.0.0 (`navigator.userAgent`: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36`), servidor de desarrollo Vite en `localhost:5173`, `npx tsx`.

## Método

- **Sólidos elevados** de una escena: `scene.solids.filter((s) => !isFlat(s)).length` sobre `world(SEED)` (semilla 7). **Mundo** = suma de las siete escenas, igual al total de `assembleWorld(...).scene.solids` filtrado por `!isFlat`.
- **Acentos estáticos**: `scene.accents.length` por escena de `world(SEED)`. El de Mundo es `assembleWorld(...).scene.accents.length`, el que acota `city-budget.test.ts`, comprobado igual a la suma de las siete escenas. Las luces de los animadores son capas y no cuentan.
- **Polígonos estáticos (city-budget)**: `buildRenderList([...w.terrain.ground, ...w.ground, ...w.solids]).length` de `assembleWorld(undefined, { reducedMotion: true }).scene`, como en `src/scenes/city-budget.test.ts`. Los números salen de `npx tsx .scratch/measure-538.ts` (script no versionado, copiado completo al final).
- **Cargas**: tres cargas frescas de `http://localhost:5173/lab/world.html` (sin `bloom=` y sin `speed=`, para que la página mida con el reloj real), viewport `agent-browser set viewport 1600 900 2`, **sin la extensión PixiJS DevTools**, `agent-browser close` entre cargas y una carga previa de calentamiento sin registrar. Se espera la línea `[lab] first draw: X ms, N static polygons`, se presiona la tecla `4` (encuadre de portada) de inmediato y se espera la línea `[lab] bloom: average … over 60 frames (tick a + render b)`. Algunos de los 60 cuadros muestreados pueden ser anteriores a la tecla (la consulta de consola tarda a ~2 fps); está declarado y no se corrige. Tras cada línea de bloom se tomó una captura (`.scratch/bloom-load-<n>.png`) y se verificó que muestra el encuadre de portada, no el cuadro `all`. Para que el «después» sea comparable, #541 tiene que presionar `4` en el mismo momento (apenas aparece `first draw`); el script de cargas está copiado en «Script de cargas».
- **Validez**: una carga cuyo conteo de polígonos de `first draw` difiera de las otras, o cuya línea de bloom no llegue en 180 s, se descarta y se repite. Cargas descartadas: ninguna. Las tres cargas registradas dieron 75 928 polígonos y el modo `fallback` (presupuesto de 15 ms superado).
- Las cifras de headless solo son comparables con otras de headless medidas con este mismo método; #541 debe repetirlo.

## Sólidos elevados y acentos estáticos

| Escena | Sólidos elevados | Acentos estáticos |
| --- | --- | --- |
| shipyard | 686 | 242 |
| factory | 770 | 11 |
| city | 2 410 | 3 572 |
| sea | 97 | 2 |
| hinterland | 453 | 15 |
| tech | 1 622 | 203 |
| fair | 1 171 | 164 |
| Mundo | 7 209 | 4 209 |

| Medida | Valor |
| --- | --- |
| Polígonos estáticos (city-budget) | 75 928 |

El `first draw` del navegador informó también 75 928 polígonos estáticos en las tres cargas.

## Cargas de `lab/world.html`

| Carga | first draw (ms) | polígonos | tick (ms) | render (ms) | tick + render (ms) |
| --- | --- | --- | --- | --- | --- |
| 1 | 875.4 | 75 928 | 27.1 | 13.8 | 41.0 |
| 2 | 851.7 | 75 928 | 27.7 | 14.3 | 42.0 |
| 3 | 840.0 | 75 928 | 27.7 | 14.2 | 41.9 |
| Media | 855.7 | — | 27.5 | 14.1 | 41.6 |

Líneas crudas de bloom:

- Carga 1: `average 41.0 ms over 60 frames (tick 27.1 + render 13.8), budget 15 ms → fallback`
- Carga 2: `average 42.0 ms over 60 frames (tick 27.7 + render 14.3), budget 15 ms → fallback`
- Carga 3: `average 41.9 ms over 60 frames (tick 27.7 + render 14.2), budget 15 ms → fallback`

Rango de tick + render: 41.0 a 42.0 ms (media 41.6 ms). El tick + render de cada fila es el promedio informado por la página, que puede diferir en 0.1 ms de la suma de sus dos componentes redondeados. Modo de bloom en las tres cargas: `fallback`.

## Carga del host

Máquina compartida, sin control de la carga. `uptime` antes de la carga de calentamiento: `18:01:01 up 102 days, 15:59,  0 user,  load average: 27.05, 27.35, 28.31`. Justo antes de las tres cargas registradas: `18:02:18 up 102 days, 16:00,  0 user,  load average: 34.77, 29.51, 28.98`. Al terminar: `18:05:29 up 102 days, 16:03,  0 user,  load average: 41.28, 34.87, 31.15`. Se mide y se registra sin tope.

## Script de medición

Script no versionado (`.scratch/measure-538.ts`); se corre con `npx tsx .scratch/measure-538.ts`.

```ts
import { buildRenderList } from "../src/iso/render-list";
import { isFlat } from "../src/iso/solids";
import { SEED } from "../src/map/seed";
import { assembleWorld } from "../src/world/assemble";
import { world } from "../src/scenes/world";

const w = world(SEED);
const raised = (s: { solids: Parameters<typeof isFlat>[0][] }) => s.solids.filter((x) => !isFlat(x)).length;
const NAMES = ["shipyard", "factory", "city", "sea", "hinterland", "tech", "fair"] as const;
const rows: Record<string, { raised: number; accents: number }> = {};
for (const n of NAMES) { const sc = (w as any)[n]; rows[n] = sc ? { raised: raised(sc), accents: sc.accents.length } : { raised: NaN, accents: NaN }; }
const sum = (k: "raised" | "accents") => NAMES.reduce((a, n) => a + rows[n]![k], 0);
const a = assembleWorld(undefined, { reducedMotion: true }).scene;
const bad = Object.values(rows).some((r) => Number.isNaN(r.raised) || Number.isNaN(r.accents))
  || raised(a) !== sum("raised") || a.accents.length !== sum("accents");
if (bad) { console.error("NaN or world(SEED) / assembleWorld mismatch"); process.exit(1); }
console.log(JSON.stringify({
  seed: SEED, perScene: rows,
  sumScenes: { raised: sum("raised"), accents: sum("accents") },
  worldScene: { raised: raised(w), accents: w.accents.length },
  assembled: { raised: raised(a), accents: a.accents.length, staticPolygons: buildRenderList([...a.terrain.ground, ...a.ground, ...a.solids]).length },
}));
```

## Capturas

| Archivo | URL | Tecla | Viewport | Bloom |
|---|---|---|---|---|
| `inicio-1920x1080.png` | `http://localhost:5173/` | — | 1920 × 1080 @2x | fallback (46.4 ms, tick 31.4 + render 15.0) |
| `inicio-390x750.png` | `http://localhost:5173/` | — | 390 × 750 @2x | fallback (44.3 ms, tick 29.7 + render 14.6) |
| `zona-resume-1920x1080.png` | `http://localhost:5173/lab/world.html?speed=0` | 2 | 1920 × 1080 @2x | on (3.3 ms, tick 0.1 + render 3.2) |
| `portada.png` | `http://localhost:5173/lab/world.html?speed=0` | 4 | 1600 × 900 @2x | on (3.1 ms, tick 0.1 + render 3.0) |

Las capturas del sitio corren con el reloj real, por lo que no son reproducibles byte a byte; las del lab usan `?speed=0`. El bloom del sitio no se fuerza (las URL son las del issue): #541 tiene que comprobar que su línea `[mapa] bloom:` dice `fallback`, o anotar la diferencia de modo junto a las capturas «después».

Con `?speed=0` el tick de los animadores es casi nulo (0.1 ms), así que la sonda de bloom del lab queda bajo el presupuesto de 15 ms y elige `on`; el sitio, con el reloj real, elige `fallback`. Las capturas «después» (#541) se comparan con estas solo si repiten las mismas URLs.

En `inicio-390x750.png` el cartel RESUME queda cortado en el borde izquierdo (se lee «UME»). Es el encuadre de teléfono de `main` en e044931, registrado tal cual como línea de base.

## Script de cargas

Script no versionado (`.scratch/load538.sh`) de las cargas de la tabla «Cargas de `lab/world.html`». Uso: `load538.sh warm` para la carga de calentamiento y `load538.sh <n>` para la carga `n`, que además guarda `.scratch/bloom-load-<n>.png`.

```bash
#!/bin/bash
# usage: load538.sh <n|warm>
export AGENT_BROWSER_SESSION=m538
n=$1
agent-browser close >/dev/null 2>&1
agent-browser set viewport 1600 900 2 >/dev/null 2>&1
agent-browser open http://localhost:5173/lab/world.html >/dev/null 2>&1
for i in $(seq 60); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "\[lab\] first draw:" && break; sleep 3; done
agent-browser press 4 >/dev/null 2>&1
for i in $(seq 60); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "\[lab\] bloom: average" && break; sleep 3; done
echo "$c" | grep -E "first draw|bloom"
[ "$n" != warm ] && agent-browser screenshot /work/.scratch/bloom-load-$n.png >/dev/null 2>&1
```

## Script de capturas

Script no versionado (`.scratch/cap-538.sh`), una carga fresca por archivo y con la extensión PixiJS DevTools para leer el encuadre. Uso: `cap-538.sh <archivo> <url> <tecla|-> <ancho> <alto>`, por ejemplo `cap-538.sh portada.png 'http://localhost:5173/lab/world.html?speed=0' 4 1600 900` y `cap-538.sh inicio-390x750.png http://localhost:5173/ - 390 750`. El cierre (#541) lo puede reusar tal cual cambiando la carpeta de salida (`O`) y el registro (`L`). El script no verifica la salida de `eval`, `press` ni `screenshot`. Un fallo aparece como texto inesperado en el registro, que hay que revisar junto con cada imagen.

```bash
#!/bin/bash
# usage: cap-538.sh <file> <url> <key|-> <w> <h>
export AGENT_BROWSER_SESSION=m538
O=/work/docs/superpowers/specs/assets/2026-12-03-resume-anillos/antes
L=/work/.scratch/captures-538.log
f=$1; url=$2; key=$3; w=$4; h=$5
R="(() => { const c = window.__PIXI_DEVTOOLS_WRAPPER__.stage.children[0]; return JSON.stringify({ x: c.position.x, y: c.position.y, s: c.scale.x }); })()"
agent-browser close >/dev/null 2>&1
agent-browser set viewport $w $h 2 >/dev/null 2>&1
agent-browser --extension ~/.agent-browser/extensions/pixijs-devtools/ext --args "--headless=new" open "$url" >/dev/null 2>&1
ok=0
for i in $(seq 40); do
  c=$(agent-browser console 2>&1)
  if echo "$c" | grep -q '\] first draw:' && echo "$c" | grep -q '\] bloom: '; then ok=1; break; fi
  sleep 5
done
[ $ok = 1 ] || { echo "TIMEOUT $f"; exit 1; }
if [ "$key" != "-" ]; then
  b=$(agent-browser eval "$R" | sed 's/^"//;s/"$//;s/\\"/"/g')
  agent-browser press $key >/dev/null 2>&1; sleep 3
  a=$(agent-browser eval "$R" | sed 's/^"//;s/"$//;s/\\"/"/g')
else sleep 3; fi
agent-browser screenshot $O/$f >/dev/null 2>&1
bl=$(echo "$c" | grep '\] bloom: ' | head -1 | sed 's/^.*\(\[[a-z]*\] bloom: \)/\1/;s/^\[[a-z]*\] //')
fd=$(echo "$c" | grep '\] first draw:' | head -1 | sed 's/^.*\(\[[a-z]*\] first draw:\)/\1/;s/^\[[a-z]*\] //')
{ echo "== $f"
  if [ "$key" != "-" ]; then echo "before: $b"; echo "after: $a"; fi
  echo "$bl"; echo "$fd"
  echo "sha256: $(sha256sum $O/$f | cut -d' ' -f1)"; } >> $L
tail -6 $L
```
