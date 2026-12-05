# Mediciones «después» de los anillos de altura (Resume)

Medido el 2026-12-05 sobre el commit 900de7b21075e8b7a525ad62f6c7cc674a33200c de la rama `agent/541-anillos-cierre` (cabeza de la historia #507 más los commits de cierre de #541 hasta ese punto; `src/` es el medido). La comparación contra `main` usa el commit e044931b160f905a69c1bf714eeeac7f9099737a (el mismo de `antes/`).

Herramientas: agent-browser 0.45.0 (`agent-browser --version`) sobre HeadlessChrome 158.0.0.0 (`navigator.userAgent`: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36`, leído con `agent-browser eval` al cerrar las mediciones; las mismas versiones que `antes/`), servidor de desarrollo Vite en `localhost:5173` (rama) y `localhost:5174` (worktree de e044931 con `node_modules` enlazado), `npx tsx`.

## Método

Igual que `antes/mediciones.md` (sólidos elevados, acentos, polígonos estáticos, cargas frescas de `lab/world.html`, tecla `4` en cuanto aparece `first draw`, línea `[lab] bloom: average …`, sin la extensión en las cargas). Difiere en lo siguiente:

- **Cargas (a)**: exactamente el método de #538, solo la rama, viewport `1600 900 2`, una carga de calentamiento y tres registradas. Es comparable con los 41.6 ms de `antes/`.
- **FPS contra `main` (b)**, sección nueva: la rama en `:5173` y un `git worktree` de e044931 en `:5174`, viewport `1600 900 **1**` (DPR 1, como pide el issue), calentamiento en cada servidor y seis cargas intercaladas (main 1, rama 1, main 2, rama 2, main 3, rama 3), con tecla `4` en `first draw` en ambos lados para que los dos midan el encuadre de portada. Umbral: tick + render de la rama ≤ el de `main` + 2 ms. Se comprobó el conteo de polígonos de cada carga (75 928 en `main`, 81 652 en la rama).
- **Anillos**: proporciones por anillo de `.scratch/rings-541.ts` contra la tabla de la historia.
- Cargas descartadas: ninguna.

## Sólidos elevados y acentos estáticos

| Escena | Sólidos elevados | Acentos estáticos |
| --- | --- | --- |
| shipyard | 686 | 242 |
| factory | 770 | 11 |
| city | 3 655 | 5 269 |
| sea | 97 | 2 |
| hinterland | 453 | 15 |
| tech | 362 | 133 |
| fair | 1 171 | 164 |
| Mundo | 7 194 | 5 836 |

| Medida | Valor |
| --- | --- |
| Polígonos estáticos (city-budget) | 81 652 |

Crecimiento neto contra `main`: +5 724 polígonos (81 652 − 75 928) y +1 627 acentos (5 836 − 4 209), que es `GROWTH_507` en `src/scenes/city-budget.test.ts` (sin cambios: coincide con la planificación).

## Cargas de `lab/world.html` (a, rama, DPR 2)

| Carga | first draw (ms) | polígonos | tick (ms) | render (ms) | tick + render (ms) |
| --- | --- | --- | --- | --- | --- |
| 1 | 846.7 | 81 652 | 25.4 | 13.9 | 39.3 |
| 2 | 912.0 | 81 652 | 26.9 | 14.7 | 41.6 |
| 3 | 929.7 | 81 652 | 26.0 | 13.8 | 39.9 |
| Media | 896.1 | — | 26.1 | 14.1 | 40.3 |

Calentamiento (no registrado): `average 39.5 ms (tick 25.5 + render 14.0)`.

Líneas crudas de bloom:

- Carga 1: `average 39.3 ms over 60 frames (tick 25.4 + render 13.9), budget 15 ms → fallback`
- Carga 2: `average 41.6 ms over 60 frames (tick 26.9 + render 14.7), budget 15 ms → fallback`
- Carga 3: `average 39.9 ms over 60 frames (tick 26.0 + render 13.8), budget 15 ms → fallback`

Rango 39.3 a 41.6 ms, media 40.3 ms, contra 41.6 ms «antes» (−1.3 ms). Modo de bloom: `fallback` en las tres.

## FPS contra `main` (b, DPR 1)

Calentamientos: main `41.0 ms` (75 928 polígonos), rama `40.1 ms` (81 652).

| Lectura | Lado | polígonos | first draw (ms) | tick (ms) | render (ms) | tick + render (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | main | 75 928 | 801.5 | 26.7 | 13.7 | 40.4 |
| 2 | rama | 81 652 | 868.5 | 26.6 | 13.5 | 40.1 |
| 3 | main | 75 928 | 813.7 | 27.5 | 13.7 | 41.2 |
| 4 | rama | 81 652 | 866.9 | 26.2 | 13.9 | 40.1 |
| 5 | main | 75 928 | 814.3 | 26.7 | 14.2 | 41.0 |
| 6 | rama | 81 652 | 919.8 | 26.9 | 12.8 | 39.7 |

| Lado | Media tick + render (ms) |
| --- | --- |
| main | 40.9 |
| rama | 40.0 |
| Delta (rama − main) | −0.9 |

Umbral: rama ≤ main + 2 ms. La rama queda 0.9 ms **por debajo** de `main`: se cumple, no se abre follow-up. Modo de bloom en las seis: `fallback`. La diferencia está dentro del ruido: el rango de `main` es 0.8 ms (40.4 a 41.2) y el de la rama 0.4 ms (39.7 a 40.1).

Líneas crudas de bloom (b):

- Calentamiento main: `average 41.0 ms over 60 frames (tick 27.0 + render 14.1), budget 15 ms → fallback`
- Calentamiento rama: `average 40.1 ms over 60 frames (tick 26.0 + render 14.2), budget 15 ms → fallback`
- Lectura 1 (main): `average 40.4 ms over 60 frames (tick 26.7 + render 13.7), budget 15 ms → fallback`
- Lectura 2 (rama): `average 40.1 ms over 60 frames (tick 26.6 + render 13.5), budget 15 ms → fallback`
- Lectura 3 (main): `average 41.2 ms over 60 frames (tick 27.5 + render 13.7), budget 15 ms → fallback`
- Lectura 4 (rama): `average 40.1 ms over 60 frames (tick 26.2 + render 13.9), budget 15 ms → fallback`
- Lectura 5 (main): `average 41.0 ms over 60 frames (tick 26.7 + render 14.2), budget 15 ms → fallback`
- Lectura 6 (rama): `average 39.7 ms over 60 frames (tick 26.9 + render 12.8), budget 15 ms → fallback`

Capturas de carga (`.scratch/bloom-load-*.png`, no versionadas): se abrieron `bloom-load-1-5173.png` (a, rama, DPR 2) y `bloom-load-m2-5174.png` (b, main, DPR 1). Ambas muestran el encuadre de portada (ciudad al oeste, RESUME sobre el hotel, Portfolio arriba, Writing a la derecha), no el cuadro `all`. Las otras siete no se abrieron.

## Carga del host

Máquina compartida, sin control. `uptime` antes de las cargas (a): `21:54:20 up 102 days, 19:52, load average: 29.34, 31.36, 31.45`; antes de las tres registradas: `21:55:26 … load average: 36.70, 32.86, 31.94`; al terminar (a) y empezar (b): `21:58:48 … load average: 42.05, 36.59, 33.53`; tras los calentamientos de (b): `22:00:02 … load average: 41.15, 37.41, 34.04`; al terminar (b): `22:03:36 … load average: 39.52, 38.59, 35.22`. Se registra sin tope.

## Proporciones por anillo

Salida de `npx tsx .scratch/rings-541.ts` (n = edificios del anillo; entre paréntesis, % medido contra % de la tabla; desvío máximo en puntos porcentuales). Todos ≤ 15 (máximo 12.3, en A1 con n = 13).

| Anillo | n | moderno | transición | clásico | bajo | Desvío máx. |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | 13 | 1 (7.7 vs 0) | 1 (7.7 vs 20) | 11 (84.6 vs 80) | 0 (0.0 vs 0) | 12.3 |
| A2 | 57 | 37 (64.9 vs 70) | 17 (29.8 vs 25) | 3 (5.3 vs 5) | 0 (0.0 vs 0) | 5.1 |
| A3 | 63 | 3 (4.8 vs 5) | 38 (60.3 vs 50) | 21 (33.3 vs 45) | 1 (1.6 vs 0) | 11.7 |
| A4 | 44 | 0 (0.0 vs 0) | 0 (0.0 vs 0) | 13 (29.5 vs 20) | 31 (70.5 vs 80) | 9.5 |
| A5 | 80 | 0 (0.0 vs 0) | 0 (0.0 vs 0) | 15 (18.8 vs 15) | 65 (81.3 vs 85) | 3.8 |

## Capturas

Mismas URL y viewports que `antes/`; sitio con reloj real, lab con `?speed=0`. Salida de `agent-browser errors` tras cada captura: vacía en las cuatro.

| Archivo | URL | Tecla | Viewport | Bloom | Errores |
|---|---|---|---|---|---|
| `inicio-1920x1080.png` | `http://localhost:5173/` | — | 1920 × 1080 @2x | fallback (60.9 ms, tick 40.9 + render 20.0) | ninguno |
| `inicio-390x750.png` | `http://localhost:5173/` | — | 390 × 750 @2x | fallback (53.1 ms, tick 35.8 + render 17.3) | ninguno |
| `zona-resume-1920x1080.png` | `http://localhost:5173/lab/world.html?speed=0` | 2 | 1920 × 1080 @2x | on (3.3 ms, tick 0.1 + render 3.2) | ninguno |
| `portada.png` | `http://localhost:5173/lab/world.html?speed=0` | 4 | 1600 × 900 @2x | on (3.7 ms, tick 0.1 + render 3.6) | ninguno |

(El bloom del sitio sube a 53–61 ms por la carga del host en ese momento; el modo, `fallback`, es el mismo que en `antes/`.)

Lectura de cada imagen:

- `inicio-1920x1080.png`: cobertura del sitio, ciudad al oeste. RESUME se lee entero sobre el techo del hotel, sin edificio ni torre sobre ninguna letra. Hacia el oeste hay torres de cristal y, en el borde izquierdo, bloques más bajos.
- `inicio-390x750.png`: encuadre de teléfono. RESUME aparece cortado en el borde izquierdo de la imagen (se lee «UME»). Es un **recorte** por el borde, igual que en `antes/`, que viene de `coverView` (que esta historia no toca) y es el caso de #545; no es una torre: no hay fachada alguna dibujada sobre las letras visibles.
- `zona-resume-1920x1080.png`: encuadre cercano a la Plaza Mayor. RESUME se lee entero. Las torres quedan al noroeste y por detrás del hotel (algunas asoman sobre el borde del techo pero sin tocar letras); alrededor de la plaza hay edificios medios y bajos, y las torres se concentran hacia el oeste, a distancia, como anillos. Ninguna letra tapada.
- `portada.png`: encuadre de portada, igual composición que `antes/` con la ciudad al oeste en anillos (torres hacia el interior de la ciudad, casas más bajas hacia el borde). RESUME entero, nada lo tapa.

## Script de medición

Script no versionado (`.scratch/measure-541.ts`); se corre con `npx tsx .scratch/measure-541.ts`. Salida: `{"seed":7,…,"assembled":{"raised":7194,"accents":5836,"staticPolygons":81652}}`.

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

## Script de cargas

`.scratch/load541.sh` (sesión `m541`). Uso: `load541.sh <warm|n> <puerto> <dpr>`; por ejemplo `load541.sh 1 5173 2` (a) o `load541.sh m1 5174 1` (b).

```bash
#!/bin/bash
# usage: load541.sh <n|warm> <port> <dpr>
export AGENT_BROWSER_SESSION=m541
n=$1; port=${2:-5173}; dpr=${3:-2}
agent-browser close >/dev/null 2>&1
agent-browser set viewport 1600 900 $dpr >/dev/null 2>&1
agent-browser open http://localhost:$port/lab/world.html >/dev/null 2>&1
for i in $(seq 60); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "\[lab\] first draw:" && break; sleep 3; done
agent-browser press 4 >/dev/null 2>&1
for i in $(seq 60); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "\[lab\] bloom: average" && break; sleep 3; done
echo "$c" | grep -E "first draw|bloom"
[ "$n" != warm ] && agent-browser screenshot /work/.scratch/bloom-load-$n-$port.png >/dev/null 2>&1
```

## Script de capturas

`.scratch/cap-541.sh` (sesión `c541`), igual a `cap-538.sh` salvo carpeta de salida (`despues`), registro, sesión y la línea final de `agent-browser errors`.

```bash
#!/bin/bash
# usage: cap-541.sh <file> <url> <key|-> <w> <h>
export AGENT_BROWSER_SESSION=c541
O=/work/docs/superpowers/specs/assets/2026-12-03-resume-anillos/despues
L=/work/.scratch/captures-541.log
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
echo "errors: $(agent-browser errors 2>&1)" | tee -a $L
```
