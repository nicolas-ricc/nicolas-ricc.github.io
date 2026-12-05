# Resume: anillos de altura alrededor de la Plaza Mayor (diseño)

**Fecha:** 2026-12-03
**Estado:** implementada (#507)
**Antecede:** `2026-11-26-resume-hotel-cartel-2-5d-design.md` (#492, #495: topes por
barrio y `towerZone`), `2026-10-27-barrio-costero-design.md` (barrio del sur),
#496 / #503 (franja de paneo con barrios mezclados).
**Plano de estudio:** `assets/2026-12-03-resume-anillos/plano.html`. Se abre en el
navegador y tiene vistas Actual / Propuesto y la tabla de anillos editable.
Las parcelas y alturas de "Actual" salen del código de `main` (seed 7). "Propuesto"
reparte los tipos con un hash por parcela: es ilustrativo y las proporciones son
lo que vale.

## 1. Intención

Hoy, al sur de la Plaza Mayor, la altura cambia **por franjas**. La fila 320–348
es transición y la 348–378 es clásico (`barrioAt`). Al sur del corte costero
(`COASTAL_CUT_Y`, y 378) `tech` levanta el barrio costero, con casas de ~5 u.
Visto en el mapa son columnas: torres y plaza, después más bajo, más bajo, y de
golpe casas. Las torres de vidrio están lejos de la plaza (`towerZone`: d ≥ 150
de `PLAZA_CENTER`, y < 320).

Queremos una **urbanización concéntrica**: anillos alrededor de la plaza en los que
la altura baja hacia afuera. **Ningún anillo tiene un solo tipo de edificio.**
Cada uno es una mezcla por proporción, y los bordes entre anillos se funden.

## 2. Distancia

`e` = distancia del **centroide de la parcela al rectángulo** `PLAZA_MAYOR`
(132..186 × 206..320), 0 adentro. No se mide al centro: así los anillos siguen la
forma alargada de la plaza (rectángulos redondeados).

## 3. Anillos

| Anillo | `e` | Torre de vidrio | Transición | Clásico | Casas bajas |
|---|---|---|---|---|---|
| A1 | 0–80 | 0 | 20 | 80 | 0 |
| A2 | 80–200 | 70 | 25 | 5 | 0 |
| A3 | 200–300 | 5 | 50 | 45 | 0 |
| A4 | 300–350 | 0 | 0 | 20 | 80 |
| A5 | ≥ 350 | 0 | 0 | 15 | 85 |

A1 es una corona clásica alrededor de la plaza y las torres viven en A2.

- **Tipos → barrios y alturas** (`BARRIO_HEIGHTS`, sin cambios): torre de vidrio =
  `moderno` 40–50 (`podiumTower`, `glassTower`, `twinTowers`), transición 24–34,
  clásico 14–22, casas bajas = `bajo`. Las casas bajas se ven **como las casas
  costeras de hoy** (`houses` en `src/scenes/neighborhood-houses.ts` o
  `scatterHouses` en `src/kit/forms/lowrise.ts`, a elección), no como bloques de
  `rowHouses`.
- **Bordes suaves:** a menos de 18 u de un borde entre anillos, los pesos se
  interpolan linealmente con los del anillo vecino, hasta llegar a 50/50 sobre el
  borde (`weightsAt` en el plano).
- **Sorteo determinista por parcela:** con un rng propio de la parcela
  (`parcelRng` o equivalente), de modo que el tipo de una parcela no dependa del
  orden ni de las demás.
- Las proporciones son **probabilidades por parcela**, no cupos exactos.

## 4. Lo que no cambia

- **Los frentes de la Plaza Mayor** conservan su receta y su barrio: hotel
  (`HOTEL_LOT`), los dos bares del norte (celdas 133,171 y 163,171), `chamfer`
  (103,171), `mansard` (103,201), `balconyBlock` (103,321), teatro (133,321) y
  palacio cívico (163,321). Son arquitectónicos. Quedan fijos por celda, igual
  que `FIXED_PARCELS`.
- **Las piezas singulares** (`FIXED_PARCELS`): biblioteca, obra en construcción,
  tanque de agua y torre de telecomunicaciones.
- **Los hitos del barrio costero**: arena y auditorio, y los espacios abiertos
  de tech (plazas, costanera). El resto de las parcelas costeras (casas,
  monoblocks, escuela, club, `low`) sigue los anillos.
- Los topes que ya existen: `trainCap` (tren al norte), `maxHeightFor` (nada tapa
  el cartel RESUME; ver el ticket del hotel, que lo baja) y el máximo de 50.
- Calles, ejes, plazas de cruce y parcelas (`parcels`, `AXES`) no cambian.

## 5. Reglas que se borran

- **Bandas de `barrioAt`** (por distancia a `PLAZA_CENTER` y por y: 320, 348,
  378, 380). El barrio de una parcela sale del anillo.
- **`towerZone`, `TOWER_FREE_H` y `MODERNO_SLAB`**: una torre puede caer en
  cualquier parcela de un anillo que tenga peso de torre.
- **La regla de un escalón entre vecinos** (`parcelNeighborhoods`,
  `stripNeighborhoods`, `BARRIO_STEP`). Mandan solo los anillos.
- **El corte costero como frontera de zonificación**: los anillos lo cruzan sin
  límite. La Avenida del Barrio (y 378) sigue siendo calle. Al sur del corte, las
  parcelas que no son hitos se zonifican igual que al norte.
- **El campo de mezcla de la franja** (`strip-mix.ts`: `urbanity`, `fieldKind`,
  `mixes`) para elegir barrio: la franja de paneo y el oeste siguen los mismos
  anillos. La franja conserva su rng propio (`parcelRng`).

## 6. Riesgos para quien construye

- **Presupuesto:** más torres cerca del centro y menos casas suben los sólidos.
  `city-budget.test.ts` y `tech-budget.test.ts` se respetan, o los topes se suben
  con el conteo × 1.1 y FPS / `stage.tick` contra `main` (método de #480) en el PR.
- **Luces y animadores:** las parcelas que pasan de tech a la ciudad pasan a las
  luces de `city/lights.ts`, y `techAnimator` deja de animarlas. Ninguna ventana
  queda sin dueño y ninguna queda doble.
- **El cartel:** el anillo A2 rodea al hotel por el oeste, así que las torres que
  quedan detrás del cartel en pantalla las recorta `maxHeightFor`. Hay que
  comprobar en capturas que el cartel se lee en inicio y en zona.
- **Docs:** `CONTEXT.md` (Parcel, Strip, Recipe) y un ADR nuevo en `docs/adr/`:
  los anillos reemplazan las bandas, la regla de escalón y el corte como frontera.

## 7. Antes y después

Medido sobre `main` `e044931` (2026-12-05, #538): método, URLs y valores de cada carga en
[antes/mediciones.md](assets/2026-12-03-resume-anillos/antes/mediciones.md). El «después»
se midió con el mismo método sobre la rama de #541 (commit `900de7b`, 2026-12-05): ver
[despues/mediciones.md](assets/2026-12-03-resume-anillos/despues/mediciones.md).

| Medida | Antes | Después | Diferencia |
| --- | --- | --- | --- |
| Sólidos elevados de `city` | 2 410 | 3 655 | +1 245 |
| Sólidos elevados de `tech` | 1 622 | 362 | −1 260 |
| Sólidos elevados del mundo | 7 209 | 7 194 | −15 |
| Acentos estáticos de `city` | 3 572 | 5 269 | +1 697 |
| Acentos estáticos de `tech` | 203 | 133 | −70 |
| Acentos estáticos del mundo | 4 209 | 5 836 | +1 627 |
| Polígonos estáticos | 75 928 | 81 652 | +5 724 |
| Tick + render medio (ms) | 41.6 | 40.3 | −1.3 |

El tick + render es la media de tres cargas frescas de `lab/world.html`, tecla
4, viewport 1600 900 2, headless, con el bloom en `fallback` (método de #538); la carga
del host está registrada en `mediciones.md`. Los polígonos estáticos salen del cálculo de
`city-budget.test.ts` y coinciden con los que informa el `first draw` del navegador. Las
parcelas del sur pasaron de `tech` a `city`, de ahí el traspaso de sólidos (el mundo
casi no cambia: −15) y el crecimiento neto de polígonos y acentos, que es `GROWTH_507`
en `city-budget.test.ts`.

### FPS contra `main` (método de #480)

Seis cargas intercaladas de `lab/world.html` (`main` en `:5174`, la rama en `:5173`),
viewport 1600 900 **1** (DPR 1, como pide el issue; la fila de arriba usa el DPR 2 de
#538, por eso las cifras no se mezclan), una carga de calentamiento en cada servidor,
tecla 4 en `first draw` en ambos lados y modo de bloom `fallback` en las seis.

| Lectura | Lado | Polígonos | Tick + render (ms) |
| --- | --- | --- | --- |
| 1 | main | 75 928 | 40.4 |
| 2 | rama | 81 652 | 40.1 |
| 3 | main | 75 928 | 41.2 |
| 4 | rama | 81 652 | 40.1 |
| 5 | main | 75 928 | 41.0 |
| 6 | rama | 81 652 | 39.7 |

| Lado | Media tick + render (ms) |
| --- | --- |
| main | 40.9 |
| rama | 40.0 |
| Delta (rama − main) | −0.9 |

Veredicto: rama ≤ `main` + 2 ms. Se cumple: la rama queda 0.9 ms por debajo, dentro
del ruido (rango de `main` 0.8 ms, de la rama 0.4 ms). No se abre follow-up. El host
estaba cargado (load average de 29 a 42 durante las mediciones, sin control; los valores
de cada momento están en `despues/mediciones.md`).

### Proporciones por anillo (semilla 7)

Salida de `.scratch/rings-541.ts` sobre el mundo real: `n` edificios por anillo, cantidad
y porcentaje observado contra el de la tabla de §3. La tolerancia es ±15 puntos
porcentuales; el máximo es 12.3 (A1, con n = 13). Lo comprueba el test
`src/city/ring-zoning.test.ts`, «ring proportions with the world seed (#539)».

| Anillo | n | Torre de vidrio | Transición | Clásico | Casas bajas | Desvío máx. (pts) |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | 13 | 1 (7.7 vs 0) | 1 (7.7 vs 20) | 11 (84.6 vs 80) | 0 (0.0 vs 0) | 12.3 |
| A2 | 57 | 37 (64.9 vs 70) | 17 (29.8 vs 25) | 3 (5.3 vs 5) | 0 (0.0 vs 0) | 5.1 |
| A3 | 63 | 3 (4.8 vs 5) | 38 (60.3 vs 50) | 21 (33.3 vs 45) | 1 (1.6 vs 0) | 11.7 |
| A4 | 44 | 0 (0.0 vs 0) | 0 (0.0 vs 0) | 13 (29.5 vs 20) | 31 (70.5 vs 80) | 9.5 |
| A5 | 80 | 0 (0.0 vs 0) | 0 (0.0 vs 0) | 15 (18.8 vs 15) | 65 (81.3 vs 85) | 3.8 |

### Capturas

Capturas «antes» (sobre `e044931`):

- [inicio 1920×1080](assets/2026-12-03-resume-anillos/antes/inicio-1920x1080.png)
- [inicio 390×750](assets/2026-12-03-resume-anillos/antes/inicio-390x750.png)
  (en el teléfono el cartel RESUME queda cortado en el borde izquierdo. Es la
  línea de base tal cual)
- [zona Resume 1920×1080](assets/2026-12-03-resume-anillos/antes/zona-resume-1920x1080.png)
- [portada](assets/2026-12-03-resume-anillos/antes/portada.png)

Capturas «después» (mismas URL y viewports, sobre la rama de #541; detalle en
[despues/mediciones.md](assets/2026-12-03-resume-anillos/despues/mediciones.md)):

- [inicio 1920×1080](assets/2026-12-03-resume-anillos/despues/inicio-1920x1080.png)
- [inicio 390×750](assets/2026-12-03-resume-anillos/despues/inicio-390x750.png)
- [zona Resume 1920×1080](assets/2026-12-03-resume-anillos/despues/zona-resume-1920x1080.png)
- [portada](assets/2026-12-03-resume-anillos/despues/portada.png)

Veredicto del cartel RESUME en cada captura «después» (ningún edificio lo tapa en ninguna):

- inicio 1920: RESUME se lee entero sobre el techo del hotel. Hacia el oeste hay torres de
  cristal y, en el borde, bloques más bajos, pero ninguno sobre una letra.
- inicio 390: ningún edificio tapa RESUME. En el borde izquierdo se lee «UME»: es el
  recorte del encuadre de teléfono de `coverView`, que ya estaba en `main` («antes»
  muestra lo mismo) y que esta historia no toca; se sigue en #545. No es una torre: no
  hay fachada dibujada sobre las letras visibles.
- zona Resume: RESUME entero. Las torres quedan al noroeste y por detrás del hotel
  (algunas asoman sobre el techo sin tocar letras); alrededor de la plaza hay edificios
  medios y bajos.
- portada: RESUME entero, con la ciudad al oeste en anillos (torres hacia el interior,
  casas más bajas hacia el borde).

## 8. Criterios de aceptación de #507

Un renglón por criterio del issue, con el test (archivo y `describe` / `it`) o el
artefacto que lo cubre.

1. **Función pura de anillo y pesos, con tests de bordes y de la tabla:**
   `src/city/rings.test.ts`, `describe("ringWeights (#539)")` («is the exact table at the
   ring centres», «is the mean of both tables on each border», «is 75/25 at 9 u from a
   border»), `describe("the ring table (#539)")` («is the spec's table, in order», «ringIndex:
   a distance equal to a border falls in the outer ring») y `describe("ringKind (#539)")`.
2. **Proporción por anillo dentro de ±15 puntos (semilla 7):**
   `src/city/ring-zoning.test.ts`, `describe("ring proportions with the world seed (#539)")` /
   «every ring has ≥ 10 drawn parcels and each kind lies within ±15 points of the table»; las
   cifras están en §7.
3. **Frentes y `FIXED_PARCELS` conservan receta y barrio; arena y auditorio en pie** (los frentes,
   los bares y las piezas cívicas conservan receta y barrio; las demás `FIXED_PARCELS` conservan la
   receta y toman el tipo de su anillo, decisión de #539):
   `src/city/ring-zoning.test.ts`, «the plaza fronts, the bars and the civic pieces keep their
   recipe and neighborhood» y «every FIXED_PARCELS entry keeps its recipe and the hotel lot
   stays plinth only»; `src/scenes/tech-south.test.ts`, «the tech parcels are the arena, the
   auditorium and two plazas (#540: …)» y «the fixed ones fall on their cell: arena, auditorium
   and the two plazas (…)».
4. **Al sur de y 378 siguen los anillos:** `src/scenes/south-to-city.test.ts`, «the south
   follows the rings: every non-tech south parcel has its ring neighborhood; a core moderno
   piece rises above 34» y «the south of the cut goes to the city (#540)» (en conjunto).
5. **Ninguna parcela sin construir ni doble entre `city()` y `tech()`; un animador por
   ventana:** `src/scenes/south-to-city.test.ts`, «no parcel unbuilt or double: each one has a
   city piece xor a tech base on a tech cell» y «one animator per window: tech has no homes,
   every city window belongs to a placed piece»; `src/scenes/tech-south.test.ts`, «homes: tech
   has none (…)».
6. **Nada pasa de 50, ni viola `trainCap`; RESUME no queda tapado:** `src/city/ring-zoning.test.ts`,
   «no parcel solid rises above 50 + PLINTH_H»; `src/scenes/south-to-city.test.ts`, «no piece on
   a south parcel rises above 50 + PLINTH_H»; `src/city/strip.test.ts`, «strip lots respect
   trainCap»; `src/city/zoning.test.ts`, «no built parcel is capped by the sign» (`maxHeightFor`);
   y las cuatro capturas «después» con su veredicto en §7.
7. **Presupuesto:** `src/scenes/city-budget.test.ts` (`describe("raised solids per scene
   (#328)")` con city 4 000 y tech 400, «static polygons of the world ≤ 89 800…», «static
   accents of the whole world ≤ 6 400», `GROWTH_507` en los dos tests de #427) y los helpers de
   `src/scenes/tech-budget.ts` que usan `waterfront.test.ts` y `neighborhood-plaza.test.ts`;
   FPS contra `main` en §7 (−0.9 ms, umbral +2 ms).
8. **Capturas antes y después de inicio (1920×1080 y 390×750) y de la zona Resume:** las ocho
   de §7 (cuatro «antes» y cuatro «después», portada incluida), con la comprobación de `src/docs-507.test.ts` («the four after
   captures exist with the before names, at viewport × 2, and differ from the before ones»).
9. **`CONTEXT.md` al día y ADR nuevo:** `src/docs-507.test.ts` («CONTEXT.md names none of the
   deleted zoning identifiers», «ADR 0006 has Status, Context, Decision and Consequences in
   order, then Sources», «README describes the plan's height rings and lists the rings spec»);
   `src/docs-glossary.test.ts`, `describe("height rings vocabulary (#541)")` / «docs/context/resume.md defines Ring with a Code: line…»; artefacto
   `docs/adr/0006-*.md`.
10. **`npm test` y `npm run typecheck` en verde:** corridos al cerrar #541 (ver el PR).
