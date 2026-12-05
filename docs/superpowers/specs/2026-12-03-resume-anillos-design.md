# Resume: anillos de altura alrededor de la Plaza Mayor (diseño)

**Fecha:** 2026-12-03
**Estado:** diseño aprobado, sin implementar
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

El «antes» se midió sobre `e044931` con el método de
[antes/mediciones.md](assets/2026-12-03-resume-anillos/antes/mediciones.md).
El «después» lo completa el hijo de cierre (#541) con el mismo método y los
mismos scripts.

| Medida | Antes | Después |
| --- | --- | --- |
| Sólidos elevados de `city` | 2 410 | — |
| Sólidos elevados de `tech` | 1 622 | — |
| Sólidos elevados del mundo | 7 209 | — |
| Acentos estáticos de `city` | 3 572 | — |
| Acentos estáticos de `tech` | 203 | — |
| Acentos estáticos del mundo | 4 209 | — |
| Polígonos estáticos | 75 928 | — |
| Tick + render medio (ms) | 41.6 | — |

El tick + render es la media de tres cargas frescas de `lab/world.html`, tecla
4, viewport 1600 900 2, headless, con el bloom en `fallback`; la carga del host
está registrada en `mediciones.md`. Los polígonos estáticos salen del cálculo de
`city-budget.test.ts` y coinciden con los que informa el `first draw` del
navegador.

Capturas «antes»:

- [inicio 1920×1080](assets/2026-12-03-resume-anillos/antes/inicio-1920x1080.png)
- [inicio 390×750](assets/2026-12-03-resume-anillos/antes/inicio-390x750.png)
  (en el teléfono el cartel RESUME queda cortado en el borde izquierdo. Es la
  línea de base tal cual)
- [zona Resume 1920×1080](assets/2026-12-03-resume-anillos/antes/zona-resume-1920x1080.png)
- [portada](assets/2026-12-03-resume-anillos/antes/portada.png)
