# Resume: avenidas visibles desde la Plaza Mayor (diseño)

**Fecha:** 2026-12-08
**Estado:** propuesta
**Antecede:** `2026-12-03-resume-anillos-design.md` (#507: anillos de altura, `BARRIO_HEIGHTS`, `lot.band`).
**Laboratorio:** `assets/2026-12-08-resume-avenidas/laboratorio.html`. Se abre en el
navegador: vista isométrica de un tramo de cada eje con la proyección del sitio,
corte perpendicular con el plano y tabla de topes. Las alturas salen de un sorteo
ilustrativo por anillo. Lo que vale son la regla y las proporciones.

## 1. Intención

El trío de avenidas que sale de la Plaza Mayor (Avenida de la Plaza, Diagonal Norte y
Diagonal Sur) tiene que **llegar a divisarse** en el mapa, para que la ciudad se lea
como flujo. Hoy no se ve: la cámara mira desde el sudeste (`project()` colapsa
`(1.4, 1.4, 1)`) y la primera fila de edificios del lado de la cámara tapa cada avenida
entera. Con la vereda de 1.5 y los 12 u de la Avenida de la Plaza, cualquier edificio
de más de ~9.6 u la tapa, y el clásico arranca en 14. Medido en el laboratorio, la
avenida visible hoy es 0 % (solo asoma por los cruces de calles).

La solución tiene que ser **proporcional**: bajar el lado de la cámara sin que se note
el recorte, con escalones y sin un pozo.

## 2. Regla: plano de cámara

Es la idea de `trainCap` (`src/city/zoning.ts`) generalizada a un eje oblicuo.

Para cada eje del trío, sea *n* la normal unitaria del eje que apunta a la cámara
(la de `n·(1, 1) > 0`) y *k* = nₓ + n_y. Ese factor sale de la orientación:

| Eje (`AXES` id) | Ancho hoy → nuevo | Lado de la cámara | k |
|---|---|---|---|
| `plaza` | 12 → **18** | sur | 1.00 |
| `diagonalNorte` | 10 → **18** | sudoeste | 0.69 |
| `diagonalSur` | 10 → **18** | sudeste | 1.31 |

Un rayo de cámara que sube *h* avanza 1.4·k·h sobre *n*. Para que quede a la vista la
franja de ancho *v*·W, medida desde el borde opuesto a la cámara, una parcela del lado
de la cámara no puede superar:

    tope(D) = ( W·(1 − v) + D ) / ( 1.4 · k )

donde **D** es la distancia, sobre *n*, desde el borde de la avenida del lado de la cámara
hasta el **vértice más cercano del polígono de la parcela** (su frente). Medir en el
centroide no sirve: con el centro, la mitad delantera de la parcela ya tapa la avenida
(el laboratorio da 5 % visible).

**Valores** (elegidos en el laboratorio):
- **Ancho 18 u para los tres ejes** (§3). El trío queda como una jerarquía: tres
  avenidas iguales, más anchas que el resto (10 u). Con más ancho, la primera fila puede
  ser más alta y aun así queda más asfalto a la vista.
- **v = 0.2**, la misma para los tres: debe verse una franja de 3.6 u desde el borde
  opuesto a la cámara. En la práctica se ve más (tabla de abajo).
- **Piso 5 u.** El tope nunca baja de 5.
- **Escala la banda**, no un tope plano. Si `f = tope / BARRIO_HEIGHTS[kind].hi < 1`, la
  banda de la parcela pasa a `{ lo: lo·f, hi: tope }`. La parcela conserva la variedad
  de su barrio, achicada, y el borde no queda como un techo parejo.
- **Sin respaldo.** No se sube el lado opuesto.

Medido en el laboratorio (anillo A2, 18 u, v 0.2, piso 5, frente, escala):

| Eje | Asfalto a la vista | Fila 1 media | Volumen perdido del lado de la cámara |
|---|---|---|---|
| Avenida de la Plaza | 30 % ≈ 5.3 u | 10.2 u | 32 % |
| Diagonal Norte | 44 % ≈ 7.9 u | 18.3 u | 23 % |
| Diagonal Sur | 39 % ≈ 7.0 u | 9.4 u | 48 % |

Hoy es 0 % en los tres.

## 3. Alcance

### Ensanche del trío

- `AXES` en `src/scenes/city-plan.ts`: `w: 18` para `plaza`, `diagonalNorte` y
  `diagonalSur`. Calles, faroles, semáforos y cortes de parcelas leen `a.w`
  (`axis-streets.ts`, `streets.ts`), así que se ajustan solos. Igual hay que revisarlos
  en las capturas.
- **La Avenida de la Plaza crece hacia el norte.** Su borde sur sigue en y 234, el borde
  norte de `HOTEL_LOT`, y el eje pasa de y 228 a **y 225** (banda 216..234). Así no se
  come el lote del hotel ni mueve su cartel. *(Decisión mía.)* Las diagonales crecen
  centradas.
- Las plazas de cruce (`CROSSING_PLAZA_R` 11, octágono) tienen que seguir cubriendo el
  cruce de dos bandas más anchas (18 × 20 con el Bulevar). Si no alcanza, se sube el radio
  solo en esos cruces.
- `assign` tira error si falta una celda de `FIXED_PARCELS` o `PLAZA_FRONTS`. El ensanche
  puede comerse la cuña de `LIBRARY_CELL` (73, 201) o el frente (103, 321) sobre la Diagonal
  Sur. Si pasa, la celda se re-ancla a la parcela más cercana que dé al mismo frente, como
  se hizo con la biblioteca, y se deja anotado en el comentario.
- Tests que fijan geometría y cambian a propósito: `city-plan.test.ts` (`AXES`),
  `crossings.test.ts` (spans y el cruce plaza × bulevar, que pasa a y 225), y los snapshots
  y fingerprints de parcelas. En el PR, cada uno se actualiza con una línea que diga por qué.

### Plano de cámara

- **Ejes:** solo `plaza`, `diagonalNorte` y `diagonalSur`. El Bulevar, Sur, Barrio y Vías
  no cambian (Vías ya tiene `trainCap`).
- **Parcelas afectadas:** las del lado de la cámara de cada eje cuya proyección sobre el
  segmento `from`–`to` del eje cae dentro del segmento (los ejes son segmentos y la
  Diagonal Norte termina en x −14), y para las que `tope < hi` de su barrio. Más allá,
  el plano ya no muerde y la parcela queda como está. Una parcela cerca de dos ejes toma
  el menor de los topes.
- **Núcleo y franja de paneo** por igual (`builtParcels`, al norte y al sur del corte
  costero).

## 4. Excepciones

- Los `FIXED_PARCELS` (palacio, teatro, biblioteca, obra, tanque, torre de
  telecomunicaciones) y el lote del hotel (`HOTEL_LOT`, solo zócalo, con la torre del
  cartel a 47 u). El hotel tapa los primeros ~55 u de la Avenida de la Plaza desde la
  plaza y se acepta.
- Las celdas de tech (`ARENA`, `AUDITORIUM`, `PLAZAS`).
- `PLAZA_FRONTS` **sí** toman el tope. Conservan receta y barrio, pero no altura. *(Decisión
  mía: no son hitos.)*

## 5. Dónde va

- Un `avenueCap(p)` en `src/city/zoning.ts` (o un módulo propio en `src/city/`), que
  `maxHFor` combina con `neighborhoodCap` y `trainCap` como un mínimo más.
- En `assign`, el `lot.band` de una parcela recortada pasa a ser `{ lo·f, maxH }` en lugar
  de `{ min(lo, maxH), maxH }`.
- Lo que queda **a criterio del implementador**: qué hacer cuando el tope cae debajo de lo
  que una receta puede construir (por ejemplo, un `podiumTower` a 6 u). Una salida
  razonable es que la parcela pase a `bajo` (casas, `scatterHouses`) cuando
  `tope < BARRIO_HEIGHTS.clasico.lo`. Cualquier salida sirve si respeta el tope y no
  deja parcelas vacías.

## 6. Criterios de aceptación

1. Un test que muestrea el suelo de cada eje del trío (paso ≤ 1 u, sobre la franja *v*)
   con los sólidos reales de `city()` y los rayos de `occluded` (`src/iso/project.ts`), y
   exige que esté a la vista al menos el 90 % de los puntos de la franja que no caen detrás
   de una excepción del §4.
2. Un test unitario de `avenueCap` para una parcela conocida de cada eje (frente,
   segunda fila, fuera del segmento).
3. Ningún sólido de una parcela recortada supera su tope: el oráculo "built heights land in
   the band" de `src/city/office-heights.test.ts` sigue pasando. Ese archivo fija hoy la
   banda `{ min(lo, maxH), maxH }` para toda parcela, y "each barrio reaches its range"
   podría depender de parcelas que ahora se recortan. Esos dos tests se actualizan para
   excluir o describir las parcelas recortadas, sin aflojarlos para las demás.
4. Las parcelas lejos del trío (sin contacto con las bandas nuevas ni alcanzadas por el
   plano) no cambian de polígono, barrio, receta ni altura.
5. Capturas antes/después del trío en el sitio (no solo en el lab) en el PR, y el FPS
   contra `main` como en #546.
6. `CONTEXT.md` / `docs/context/resume.md`: entrada **Avenue cap** (plano de cámara) en el
   glosario de Resume, y una ADR corta si la regla se considera una decisión de
   arquitectura (la de los anillos es la 0006).

## 7. Fuera de alcance

- Faros de autos animados en los tramos visibles del trío (ticket aparte, después).
- Ensanchar otros ejes (Bulevar, Sur, Barrio, Vías).
- Retiros escalonados dentro de las recetas.

## 8. Enfoques considerados

| Enfoque | Qué gana | Qué cuesta | |
|---|---|---|---|
| A. Fila baja: una altura fija para la primera fila | Lo más simple | Salto de 45 a 8 u en una cuadra, se ve forzado; no escala con el ancho ni con la orientación | descartado |
| **B. Plano de cámara por parcela** | La proporción sale de la geometría; misma forma que `trainCap`; escalones naturales | Altura del anillo A2 sobre los ejes | **elegido** |
| C. Retiros escalonados en las recetas | Conserva torres | Una torre de 34 u necesita ~48 u detrás del frente y la manzana tiene 24; hay que tocar ocho recetas | descartado |

Combinado con B: **ensanchar el trío a 18 u**. Primero lo dejé afuera por el costo de volver a
recortar parcelas, plazas de cruce y faroles. Se eligió en el laboratorio porque, con una
franja más chica (v 0.2), deja más asfalto a la vista con una primera fila más alta (Diagonal
Sur: 9.4 u y ~7 u de asfalto a 18 de ancho, contra 6.2 u y ~4.4 u a 10).
