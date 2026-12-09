# Mediciones «después» de las avenidas visibles (Resume)

Medido el 2026-12-09 sobre la cabeza de la rama `agent/558-resume-trio-closing`, commit fa8812d5b5264e22b8f38f351dfc5efe1d0e7573 (cabeza al medir; el `src/` medido es igual al del commit que agrega este documento). La comparación contra `main` usa el commit f03acbb (el punto de ramificación; `origin/main` avanzó después, decisión D1 del plan): el mismo árbol sirve a las capturas «antes» y al lado `main` del FPS, así que la diferencia es solo la de esta historia.

Herramientas: agent-browser 0.45.0 (`agent-browser --version`) sobre HeadlessChrome 158.0.0.0 (`navigator.userAgent`: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36`, leído con `agent-browser eval` al terminar las cargas), Vite 8.2.2 en `localhost:5173` (rama) y `localhost:5174` (worktree `/tmp/main-558` de f03acbb con `node_modules` enlazado y `content/blog.generated.json` copiado de la rama, porque ese archivo está ignorado por git y sin él el sitio no arranca), `npx tsx`.

## Método

Igual que `../../2026-12-03-resume-anillos/despues/mediciones.md` (sólidos elevados, acentos, polígonos estáticos, FPS contra `main` con el método (b) de #541). Difiere en lo siguiente:

- **Servidores**: se distinguen por el conteo de polígonos de `first draw`: 81 652 en `:5174` (f03acbb) y 74 311 en `:5173` (rama). Todas las capturas y cargas coinciden; ninguna carga se descartó.
- **FPS contra `main`**: viewport `1600 900 1`, calentamiento en cada servidor, seis cargas intercaladas (main 1, rama 1, main 2, rama 2, main 3, rama 3), tecla `4` en `first draw`, línea `[lab] bloom: average … (tick … + render …)`. Umbral: tick + render de la rama ≤ el de `main` + 2 ms.
- **Capturas**: ver la sección Capturas. La ruta de Resume del sitio es `/area/resume/` (`src/map/zones.ts`, `path: "area/resume"`, igual en f03acbb), no `/cv/`: `/cv/` no es una ruta y cae en la portada. `resume-1920x1080.png` se tomó desde `/area/resume/` en ambos lados (corrección de la revisión de código de #558); las tomas desde `/cv/` y desde `/` se descartaron.
- **Máquina compartida y muy cargada** (load average 40 a 50 durante las cargas): el ruido es grande, ver Carga del host.

## Sólidos elevados y acentos estáticos

Salida de `npx tsx .scratch/measure-558.ts` en cada árbol (semilla 7).

| Escena | Sólidos f03acbb | Sólidos rama | Acentos f03acbb | Acentos rama |
| --- | --- | --- | --- | --- |
| shipyard | 686 | 686 | 242 | 242 |
| factory | 770 | 770 | 11 | 11 |
| city | 3 655 | 3 383 | 5 269 | 4 748 |
| sea | 97 | 97 | 2 | 2 |
| hinterland | 453 | 453 | 15 | 15 |
| tech | 362 | 360 | 133 | 131 |
| fair | 1 171 | 1 171 | 164 | 164 |
| Mundo | 7 194 | 6 920 | 5 836 | 5 313 |

| Medida | f03acbb | Rama | Diferencia |
| --- | --- | --- | --- |
| Sólidos elevados (mundo) | 7 194 | 6 920 | −274 |
| Acentos estáticos (mundo) | 5 836 | 5 313 | −523 |
| Polígonos estáticos (city-budget) | 81 652 | 74 311 | −7 341 |

El presupuesto solo baja: ningún tope de `city-budget.test.ts` se mueve y no se agrega ninguna constante `GROWTH_*`.

## FPS contra `main`

Calentamientos: main `72.5 ms` (81 652 polígonos), rama `58.3 ms` (74 311).

| Lectura | Lado | polígonos | first draw (ms) | tick (ms) | render (ms) | tick + render (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | main | 81 652 | 1236.5 | 47.9 | 25.5 | 73.4 |
| 2 | rama | 74 311 | 1659.5 | 51.3 | 25.9 | 77.2 |
| 3 | main | 81 652 | 1194.5 | 35.4 | 17.1 | 52.5 |
| 4 | rama | 74 311 | 970.1 | 30.2 | 15.4 | 45.6 |
| 5 | main | 81 652 | 1053.1 | 33.1 | 16.6 | 49.7 |
| 6 | rama | 74 311 | 1080.1 | 35.3 | 16.4 | 51.8 |

| Lado | Media tick + render (ms) |
| --- | --- |
| main | 58.5 |
| rama | 58.2 |
| Delta (rama − main) | −0.3 |

Umbral: rama ≤ main + 2 ms. La rama queda 0.3 ms **por debajo** de `main`: se cumple, no se abre follow-up. Modo de bloom en las seis: `fallback`. Las cifras absolutas son mucho mayores que en #541 (40 ms) por la carga del host y el rango dentro de cada lado es enorme (main 49.7 a 73.4 ms, rama 45.6 a 77.2 ms): la diferencia está muy por dentro del ruido y solo permite decir que la rama no es más lenta de forma apreciable.

Líneas crudas de bloom:

- Calentamiento main: `average 72.5 ms over 60 frames (tick 47.3 + render 25.2), budget 15 ms → fallback`
- Calentamiento rama: `average 58.3 ms over 60 frames (tick 38.6 + render 19.6), budget 15 ms → fallback`
- Lectura 1 (main): `average 73.4 ms over 60 frames (tick 47.9 + render 25.5), budget 15 ms → fallback`
- Lectura 2 (rama): `average 77.2 ms over 60 frames (tick 51.3 + render 25.9), budget 15 ms → fallback`
- Lectura 3 (main): `average 52.5 ms over 60 frames (tick 35.4 + render 17.1), budget 15 ms → fallback`
- Lectura 4 (rama): `average 45.6 ms over 60 frames (tick 30.2 + render 15.4), budget 15 ms → fallback`
- Lectura 5 (main): `average 49.7 ms over 60 frames (tick 33.1 + render 16.6), budget 15 ms → fallback`
- Lectura 6 (rama): `average 51.8 ms over 60 frames (tick 35.3 + render 16.4), budget 15 ms → fallback`

Cargas descartadas: ninguna (las seis y los dos calentamientos dieron el conteo de polígonos y la línea de bloom esperados a la primera).

## Carga del host

Máquina compartida, sin control; el `uptime` se registra sin tope (como #541). `uptime` antes de los calentamientos: `04:47:45 up 106 days, 2:46, 0 user, load average: 47.97, 40.06, 32.53`; tras los calentamientos (antes de la lectura 1): `04:50:09 up 106 days, 2:48, 0 user, load average: 44.31, 43.54, 35.07`; tras las lecturas 1 a 3: `04:54:14 up 106 days, 2:52, 0 user, load average: 50.66, 49.92, 39.83`; al terminar las seis lecturas: `04:57:12 up 106 days, 2:55, 0 user, load average: 41.91, 46.00, 40.04`.

## Visibilidad de las avenidas

`npx vitest run src/city/avenue-visibility.test.ts`: 3 de 3 pruebas pasan. Cifras del comentario de cabecera del archivo (franja lejana de v·W = 3.6 u de cada eje, muestras de suelo; las excepciones del §4 de la especificación salen del denominador):

| Eje | Antes del tope | Después (con zócalos como excepción) | Después (sin los sólidos de 0.3 u) | Antes, laboratorio del spec (§1) |
| --- | --- | --- | --- | --- |
| Avenida de la Plaza | 44.6 % | 100 % (1 725 muestras) | 100 % | 0 % |
| Diagonal Norte | 93.0 % | 100 % (199) | 96.0 % (267 / 278) | 0 % |
| Diagonal Sur | 43.1 % | 100 % (1 152) | 97.8 % (1 495 / 1 529) | 0 % |

La columna «Antes, laboratorio del spec (§1)» es la cifra que el spec midió en `assets/2026-12-08-resume-avenidas/laboratorio.html` para el ancho viejo, sin el ensanche ni el tope (0 % en los tres ejes); la columna «Antes del tope» es la del test, ya con el trío a 18 u. Coincide con las capturas «antes»: en ninguna se ve el asfalto de las tres avenidas más allá del hotel. La Diagonal Norte ya pasaba antes del tope (el hotel tapa casi toda su franja), así que solo las pruebas unitarias de `avenue-cap.test.ts` guardan ese eje.

## Cobertura de las plazas de cruce

Cifras de `src/city/trio.test.ts` («the crossing plazas hold the crossing points of the widened bands»): intersección de bandas dentro del octógono.

| Cruce | main (f03acbb, anchos viejos) | Rama (18 u) |
| --- | --- | --- |
| diagonalNorte × bulevar | 0.950 | 0.855 |
| diagonalSur × bulevar | 0.911 | 0.820 |
| diagonalSur × sur | 0.647 | 0.433 |

(El plan de #551 las redondea a 0.95 / 0.91 / 0.65; el radio R sigue en 11, decisión 6.)

## Topes de altura

Salida de `npx tsx .scratch/caps-558.ts` (`cameraFrame` de `src/city/avenue-cap.ts` sobre `axis(id)`): tope del frente (D = 0) = W·(1 − v) / (1.4·k) con W = 18 y v = 0.2.

| Eje | k | Lado de la cámara | Tope de frente (u) |
| --- | --- | --- | --- |
| plaza (Avenida de la Plaza) | 1.0000 | sur (n = 0.000, 1.000) | 10.29 |
| diagonalNorte | 0.6924 | suroeste (n = −0.270, 0.963) | 14.86 |
| diagonalSur | 1.3085 | sureste (n = 0.386, 0.922) | 7.86 |

## Capturas

Sitio con reloj real, lab con `?speed=0`. Los cuatro nombres existen en `antes/` (f03acbb en `:5174`) y en `despues/` (rama en `:5173`). Salida de `agent-browser errors` tras cada captura: vacía en las ocho, y vacía también tras las teclas `2` y `4` del laboratorio en la rama. Las capturas del sitio no son reproducibles byte a byte (reloj real); la comprobación es la mirada.

| Archivo | Lado | URL | Tecla | Viewport | Bloom | first draw (polígonos) | Errores |
|---|---|---|---|---|---|---|---|
| `inicio-1920x1080.png` | antes | `http://localhost:5174/` | ninguna | 1920 × 1080 @2x | fallback (49.4 ms, tick 34.0 + render 15.4) | 3466.1 ms, 81 652 | ninguno |
| `inicio-1920x1080.png` | despues | `http://localhost:5173/` | ninguna | 1920 × 1080 @2x | fallback (42.4 ms, tick 29.9 + render 12.5) | 2943.7 ms, 74 311 | ninguno |
| `resume-1920x1080.png` | antes | `http://localhost:5174/area/resume/` | ninguna | 1920 × 1080 @2x | fallback (20.2 ms, tick 14.0 + render 6.3) | 1840.5 ms, 81 652 | ninguno |
| `resume-1920x1080.png` | despues | `http://localhost:5173/area/resume/` | ninguna | 1920 × 1080 @2x | fallback (21.7 ms, tick 15.1 + render 6.6) | 1632.1 ms, 74 311 | ninguno |
| `zona-resume-1920x1080.png` | antes | `http://localhost:5174/lab/world.html?speed=0` | 2 | 1920 × 1080 @2x | on (7.4 ms, tick 0.1 + render 7.3) | 1525.5 ms, 81 652 | ninguno |
| `zona-resume-1920x1080.png` | despues | `http://localhost:5173/lab/world.html?speed=0` | 2 | 1920 × 1080 @2x | on (5.7 ms, tick 0.1 + render 5.5) | 853.9 ms, 74 311 | ninguno |
| `portada.png` | antes | `http://localhost:5174/lab/world.html?speed=0` | 4 | 1600 × 900 @2x | on (3.2 ms, tick 0.1 + render 3.2) | 959.8 ms, 81 652 | ninguno |
| `portada.png` | despues | `http://localhost:5173/lab/world.html?speed=0` | 4 | 1600 × 900 @2x | on (2.6 ms, tick 0.1 + render 2.5) | 943.6 ms, 74 311 | ninguno |

`resume-1920x1080.png` se tomó desde la ruta de Resume, `/area/resume/` (el sitio encuadra la zona y abre el panel del CV a la derecha). Una primera toma desde `/cv/` (que no es una ruta y muestra la portada) y otra desde `/` se descartaron: daban el encuadre de `inicio-1920x1080.png`. Las dos de `/area/resume/` se tomaron el 2026-12-09 con el mismo `cap-558.sh`, otra vez con el worktree de f03acbb en `:5174` y la rama en `:5173`; `agent-browser errors` vacío en ambas.

Lectura de cada imagen (vistas todas con el lector de imágenes):

- `antes/zona-resume-1920x1080.png`: encuadre cercano a la Plaza Mayor, RESUME entero sobre el hotel, PORTFOLIO arriba a la derecha. Al oeste y noroeste del hotel hay una masa continua de torres de cristal y bloques que llega hasta el borde izquierdo. Del asfalto de la Avenida de la Plaza (al oeste del hotel) y de las dos diagonales casi no se ve nada más allá del hotel: solo retazos de calle entre torres al pie de las torres.
- `despues/zona-resume-1920x1080.png`: mismo encuadre. Se ve asfalto de las tres avenidas más allá del hotel: una calle ancha que sale hacia el noroeste desde el lado norte del hotel (Diagonal Norte, con manzanas bajas y casas a ambos lados), la Avenida de la Plaza hacia el oeste a la altura de la plaza, y la Diagonal Sur hacia el suroeste con plazas octogonales de cruce en el borde izquierdo. Los edificios del frente son más bajos y las torres quedan retiradas detrás de las avenidas. RESUME sigue entero.
- `antes/inicio-1920x1080.png`: mapa entero con la ciudad a la izquierda, cortada por el borde; RESUME entero; las torres forman una masa continua sin asfalto de las avenidas visible más allá del hotel (solo retazos de calle junto a él).
- `despues/inicio-1920x1080.png`: mismo encuadre. En el borde izquierdo (la ciudad está recortada) asoma asfalto: dos franjas de calle (una hacia el noroeste, otra a la altura de la plaza hacia el oeste) con edificios más bajos delante. Es visible pero pequeño por la escala; la diferencia es mucho menor que en la zona.
- `antes/resume-1920x1080.png`: encuadre de la zona Resume con el panel del CV a la derecha; RESUME entero sobre el hotel, PORTFOLIO arriba. Al oeste y noroeste del hotel, una pared continua de torres de cristal: la Avenida de la Plaza y las diagonales no se ven más allá del hotel, solo retazos de calle entre torres.
- `despues/resume-1920x1080.png`: mismo encuadre. Detrás del hotel, hacia el oeste y el noroeste, se ve el asfalto ancho de las avenidas del trío con sus cruces y sendas peatonales; la primera fila del lado de la cámara es baja (bloques de pocos pisos) y las torres quedan retiradas detrás. Hacia el suroeste, la primera fila al pie del hotel también bajó.
- `antes/portada.png`: encuadre de portada, ciudad al oeste, RESUME sobre el hotel, PORTFOLIO arriba, WRITING en el mar a la derecha. Torres continuas al oeste del hotel, sin asfalto de las avenidas visible.
- `despues/portada.png`: mismo encuadre. En el borde izquierdo se ven pasillos de asfalto entre los edificios (noroeste y oeste del hotel) y las torres del frente más bajas; el efecto es modesto porque la ciudad queda cortada por el borde.

Lo que no coincide con la expectativa: en los tres encuadres amplios (`inicio`, `resume`, `portada`) el asfalto de las avenidas aparece solo como franjas pequeñas junto al borde izquierdo; la lectura clara está en `zona-resume`. No se midió en esas capturas el porcentaje de asfalto visible; las cifras son las de la sección Visibilidad.

## Script de medición

Script no versionado (`.scratch/measure-558.ts`), el mismo que `../../2026-12-03-resume-anillos/despues/mediciones.md` («Script de medición», `measure-541.ts`); se corre con `npx tsx .scratch/measure-558.ts` en cada árbol (en f03acbb, copiado a `/tmp/main-558/measure-558.ts`). Salida de la rama: `"assembled":{"raised":6920,"accents":5313,"staticPolygons":74311}`; de f03acbb: `{"raised":7194,"accents":5836,"staticPolygons":81652}`.

## Script de capturas

`.scratch/cap-558.sh` (sesión `c558`): el `cap-541.sh` de los anillos, cambiando solo la carpeta de salida (ahora el 6.º argumento `O`), el registro (`captures-558.log`) y la sesión. Uso: `cap-558.sh <archivo> <url> <tecla|-> <ancho> <alto> <carpeta>`, por ejemplo `cap-558.sh portada.png 'http://localhost:5173/lab/world.html?speed=0' 4 1600 900 /work/docs/superpowers/specs/assets/2026-12-08-resume-avenidas/despues`.

```bash
#!/bin/bash
# usage: cap-558.sh <file> <url> <key|-> <w> <h> <outdir>
export AGENT_BROWSER_SESSION=c558
f=$1; url=$2; key=$3; w=$4; h=$5; O=$6
L=/work/.scratch/captures-558.log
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
{ echo "== $O/$f  $url"
  if [ "$key" != "-" ]; then echo "before: $b"; echo "after: $a"; fi
  echo "$bl"; echo "$fd"
  echo "sha256: $(sha256sum $O/$f | cut -d' ' -f1)"; } >> $L
tail -6 $L
echo "errors: $(agent-browser errors 2>&1)" | tee -a $L
```

## Script de cargas

`.scratch/load558.sh` (sesión `m558`): el `load541.sh` de los anillos con el DPR fijo en 1. Uso: `load558.sh <warm|n> <puerto>`, por ejemplo `load558.sh m1 5174` (lectura 1, main) o `load558.sh b1 5173` (lectura 2, rama).

```bash
#!/bin/bash
# usage: load558.sh <n|warm> <port>
export AGENT_BROWSER_SESSION=m558
n=$1; port=${2:-5173}
agent-browser close >/dev/null 2>&1
agent-browser set viewport 1600 900 1 >/dev/null 2>&1
agent-browser open http://localhost:$port/lab/world.html >/dev/null 2>&1
for i in $(seq 60); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "\[lab\] first draw:" && break; sleep 3; done
agent-browser press 4 >/dev/null 2>&1
for i in $(seq 60); do c=$(agent-browser console 2>&1); echo "$c"|grep -q "\[lab\] bloom: average" && break; sleep 3; done
echo "$c" | grep -E "first draw|bloom"
[ "$n" != warm ] && agent-browser screenshot /work/.scratch/bloom-load-$n-$port.png >/dev/null 2>&1
```
