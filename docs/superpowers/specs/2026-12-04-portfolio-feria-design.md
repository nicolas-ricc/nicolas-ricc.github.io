# Portfolio: la feria baja hacia el centro, rutas de barcos a la esquina y feria con más detalle (diseño)

**Fecha:** 2026-12-04
**Estado:** implementada (#509); cierre en #520
**Antecede:** `2026-10-15-costura-90-portfolio-denso-galpones-feria-design.md` (feria
y subzonas de Portfolio), `2026-09-15-mundo-3-tecnologico-feria-agua-barcos-design.md`
(feria, lancha, carriles), `2026-11-16-tobogan-helter-skelter-design.md` (tobogán).
**Plano de estudio:** `assets/2026-12-04-portfolio-feria/plano.html`. Se abre en el
navegador. Tiene las vistas Hoy / Propuesta, las zonas con sus movimientos, la tabla
de nivel de detalle y el plano de las rutas de barcos. Todo lo dibujado sale de
`world(7)` en `main`: terreno en celdas de 6 u y la huella de cada sólido.

## 1. Intención

La feria es hoy una península de arena en el sangrado norte (`FAIR`, `x 84..bahía,
y −312..−168`), arriba a la derecha de la portada y lejos del astillero. La
queremos **más cerca del centro** de Portfolio, **entera y sin achicarla**, y con
atracciones al nivel de detalle de las referencias (§6). Para hacerle lugar se
corren cuatro zonas vecinas, la feria gana una costanera angosta sobre el río, y
los barcos y la lancha salen hacia la **esquina inferior derecha** de la pantalla
con rutas más simples.

## 2. Movimientos de zonas

Coordenadas en u del mundo. Un movimiento traslada **todas** las piezas de la zona
con el mismo `(dx, dy)`; no se rediseña nada salvo lo que dice cada punto.

| Zona | Hoy | Propuesta | `(dx, dy)` | Código |
|---|---|---|---|---|
| Feria | `x 84..280, y −312..−168` | `x 100..296, y −186..−42` | `(16, 126)` | `src/scenes/fair.ts` (todas las constantes de posición), `FAIR` en `sprawl-grid.ts` |
| Playa de tanques y maniobras | `x 84..256, y −168..−62` | `x 84..256, y −292..−186` | `(0, −124)` | `tankFarm`, `halls`, `stockpiles`, `pier`, `trucks` de `hinterland.ts` (la parte al este de x 84) |
| Playa de materiales | `x 104..198, y −60..−34` | `x 0..94, y −120..−94` | `(−104, −60)` | `YARD` en `shipyard-fill.ts` y sus rieles |
| Talleres del dique | `x 104..160, y −34..−18` | `x 104..160, y −18..−2` | `(0, 16)` | `workshops()` en `shipyard.ts` |

- **Feria.** Su borde norte toca los tanques (`y −186`); el sur queda a 24 u de los
  talleres. `dx` no puede bajar de 16: más al oeste pisa las naves de montaje
  (`HALL_X..HALL_X + HALL_W`, `x 10..100`). La arena (`b:fair`, `inFairBox`) sigue a
  la feria. La parte de la feria al sur de `y −60` cae dentro del contenido: es
  Portfolio por `worldZoneAt` como el resto, sin cambio de zonas.
- **Tanques.** Suben al lugar viejo de la feria y limitan directo con ella, sin
  franja vacía. Su muelle (`pier`, hoy en `(192, −96)`) se recoloca sobre la orilla de
  la bahía a la misma altura (la orilla está en `x ≈ 262..268` en `y −220`).
- **Materiales.** Va al oeste, justo al norte de las vías de la playa de maniobras
  (`YARD_TRACKS_Y`, `y −88..−72`). Ahí pisa tres camiones del hinterland en `y −104`
  (se quitan) y los 4 u del sur de la nave de `x 24..84, y −130..−116` (la nave se
  corre 4 u al norte, a `y −134..−120`).
- **Talleres.** Bajan 16 u y quedan pegados a la grúa pórtico, que empieza en `y 4`.
  Nada más del dique seco se mueve (dique, grúa, carro, hito `(150, 50)`).
  `portfolio-lights.ts` encuentra sus ventanas por estas medidas: se actualiza.
- **Lo que queda libre** entre la feria y el dique, `x 104..198, y −42..−18`, más el
  rincón `x 160..198, y −18..−2`: es la **entrada de la feria**. La portada (`gate`,
  con su cartel de bombitas) va ahí, con una plaza pavimentada que da a la calle del
  astillero.
- **Playa de maniobras.** Sus vías (`YARD_X.x1` = 140) se cortan en `x 96`, antes de
  la feria.
- **Calle de la usina a la feria** (`fairRoad`, `y −176`, hoy de `x 0` a `x 84`): se
  alarga hasta el borde oeste de la feria, `x 100`. El estacionamiento
  (`PARKING`) se queda donde está.

## 3. Costanera ganada sobre el río

La mitad sur de la feria pide tierra donde hoy hay río o bahía. Se gana con un
relleno **angosto y ahusado**, sólo en `y −120..−40`, que sale como mucho a `x 274`
(en `y −84`). Polígono (mundo):

`(196, −120) (250, −120) (262, −110) (272, −98) (274, −84) (272, −66) (262, −54) (240, −44) (196, −40)`

- Terreno: arena de feria dentro del polígono (lo clasifica igual que `inFairBox`:
  que `terrainAt` / `bleedTerrainAt` lo den como tierra y `isWaterAt` como seco).
- Borde: muro de muelle como `QUAY_X` con baranda y faroles de feria a lo largo.
- Con este relleno caen al agua 11 sólidos de la feria, los del borde este de su
  mitad sur. **Se reacomodan dentro del relleno** como parte del rediseño de §6. No
  se agranda el relleno para ellos. El muelle de la feria queda sobre la bahía
  natural, sin dársena.
- El canal entre el relleno y la orilla del mar (`x ≈ 346`) mide unos 72 u en lo más
  angosto.

## 4. Rutas de los barcos

Las dos rutas dejan de bajar al sur esquivando el faro: salen hacia la **esquina
inferior derecha** de la portada en dos tramos rectos y vuelven por el mismo lado.

```ts
LANE_OUT  = [{ x: 362, y: -16 }, { x: 600, y: 30 }, { x: 804.3, y: 234.3 }]      // 531.3 u
LANE_BACK = [{ x: 834.6, y: 205.4 }, { x: 640, y: -8 }, { x: 397, y: -39 }]      // 533.8 u
```

- Pasan al norte de la balsa ancha de Writing y salen por el borde de abajo, cerca
  de la esquina: la vuelta a 22 u de la esquina, la ida unas 42 u más a la izquierda
  en pantalla. Apuntar justo a la esquina no sirve: la vuelta corre pegada al borde
  derecho y entra y sale de cuadro.
- **Validadas** en un worktree con `sea-anim.test.ts`: pasan las 36 pruebas de fondo
  (agua y profundidad ≥ 6, zona Blog para x ≥ 380, el fundido cae fuera de la
  portada, ningún sólido estático tapa al barco, dos cargueros nunca se tocan en
  pantalla, la lancha a más de 20 u, ≥ 14 u a las balsas de Writing en los dos sitios
  y al faro, ninguna pieza cruza las letras de los carteles, cobertura del ciclo).
  Fallan sólo las que fijan las coordenadas viejas y se reescriben: los largos
  563.1 / 543.9, el rumbo de salida `atan2(56, 36)`, `LANE_BACK[0]` = (564, 467),
  los controles de x en `y 290 / 400 / 125`, el test de rumbo de `laneAt('back')` y el
  `describe` de #454. Los comentarios de `sea-anim.ts` sobre los vértices viejos se
  reescriben.

## 5. Lancha de la feria

`FERRY_ROUTE` deja de ir y venir entre el muelle viejo de la feria y el muelle de
graneles. Sale del muelle nuevo de la feria y se va hacia abajo a la derecha como
los barcos:

```ts
FERRY_ROUTE = [{ x: 298, y: -100 }, { x: 420, y: -64 }, { x: 644.1, y: -35.2 }]   // 353 u
```

- El primer punto es el amarre junto a la punta del muelle de la feria en su lugar
  nuevo. Si el muelle termina en otro lado tras el reacomodo de §3, el amarre lo
  sigue y se revalida.
- Va por el lado de afuera de la vuelta de los barcos, sin cruzarlos, a 27.5 u de
  los carriles. Sale por el borde derecho a unos dos tercios de la altura: no puede
  llegar a la misma esquina sin cruzar los carriles. Agua en todo el recorrido
  (profundidad mínima 55) y el fundido cae fuera de la portada (el extremo se fijó
  a 29.5 u del borde).
- **Comportamiento nuevo:** como los barcos, espera `FERRY_PAUSE_MS` en el muelle,
  sale, se desvanece (`FADE_U`) fuera de cuadro, espera fuera de cámara y vuelve
  apareciendo desde el borde. Ya no espera en el otro extremo.
- El test «the launch goes from the fair pier to the bulk pier…» se reescribe para
  esto. Se mantiene «nunca detrás de un sólido estático», validado con la feria ya
  movida.

## 6. Nivel de detalle de la feria

El usuario dio tres imágenes isométricas de stock como **vara de calidad y detalle,
no de paleta**. Son de stock con marca de agua y no se suben al repo; sus rasgos
quedan acá. Los colores siguen siendo los materiales del mapa (`FAIR_MATS` y la
paleta), de noche y con sus luces.

- **Montaña rusa con estación.** Vía de dos rieles con durmientes, torres de celosía
  con cruces en X sobre zapatas, curvas peraltadas y una hélice, subida con cadena,
  estación con techo, fila de espera con barandas y cabina, tren de 5 coches con
  asientos, faroles, bancos y canteros.
- **Parque en una losa.** Loop vertical con anillo de celosía, montaña rusa
  invertida colgada de pórticos, vía curva alrededor de un cantero, quiosco con
  toldo, árboles redondos y cónicos, suelo con espesor y borde.
- **Atracciones sueltas.** Cada una se lee por su silueta: techos a gajos rayados,
  vuelta al mundo con góndolas de colores y caballete en A, torre de caída con anillo
  de asientos, pista de chocadores con borde de goma, carrito de pochoclo, tiro al
  blanco con diana.

Inventario por atracción (hoy → objetivo). Cada punto es un ítem a tildar en el PR
contra capturas del storybook.

**Montaña rusa** (hoy: circuito rectangular de 24 tramos rectos, una columna
0.5 × 0.5 por punto, estación de 4 postes y losa, tren de 3 coches)
- [x] trazado con curvas peraltadas y una hélice o loop — #515: circuito cerrado de 55 vértices, subida recta a z 16, curva peraltada de 135° (r 7) en la cima, caída diagonal, hélice de 540° (r 6, z 10 → 4) y curva peraltada de 90° (r 6) a la estación ([después](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png), [a mitad de recorrido](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa-mitad.png))
- [x] vía de dos rieles con durmientes y espina central — #515: rieles `steel` a 1,4 (el exterior 0,4 más alto en las curvas), durmientes `rust` cada 4 u, espina `steel` ([después](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png))
- [x] torres de celosía con cruces en X sobre zapatas de hormigón — #515: 33 torres cada ≤ 10 u, cruces en X por tramo entero de 4 u, zapatas 1,6 × 1,6; en la hélice 6 torres se abren sobre la vía de abajo (sin cruces: el tren de abajo pasa entre las patas) y las torres de z 4 no tienen tramo entero ([después](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png))
- [x] subida con cadena y pasarela de servicio — #515: cadena `rust` en el eje, pasarela `deck` de 0,8 al este ([después](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png))
- [x] estación con techo a dos aguas, andén, barandas, fila de espera y cabina — #515: andén 10 × 4 a z 3,9, techo `copper` a dos aguas sobre 4 postes, dos barandas, fila en zigzag de 4 vallas, cabina 2 × 2 × 2,5 con ventana al sur; andén al oeste de la vía para que el tren quede delante ([después](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png))
- [x] tren de 5 coches con asientos y barras de seguridad — #515: 5 coches × (carrocería, asiento `navy`, barra `steel`) cada 2,6 u, apoyados en dos bogies ([después](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png))

**Vuelta al mundo** (hoy: rueda r 20 de 20 lados, dos columnas y un eje, boletería)
- [x] rayos y aro doble visibles — #516: aro interior en r 16 (`innerRim` del motor), rayos del buje al aro interior y rayos escalonados entre los dos aros; luces en ambos aros alternando color por tramo (40) ([después](assets/2026-12-04-portfolio-feria/despues/storybook-noria.png))
- [x] caballete en A a cada lado con riostras — #516: dos caballetes (detrás y delante del plano de la rueda, a 2,4), patas `steel` inclinadas hasta el eje, riostra a z 11,5, zapatas `concrete`; el de delante es estático y se pinta bajo la rueda animada ([después](assets/2026-12-04-portfolio-feria/despues/storybook-noria.png))
- [x] góndolas con techito, alternando dos o tres colores del mapa — #516: 12 góndolas `signal`/`safety`/`livery` con techo `whitewash` (`gondolas.mats`/`roof` del motor) ([después](assets/2026-12-04-portfolio-feria/despues/storybook-noria.png))
- [x] andén de embarque con escalera y baranda — #516: andén `deck` 8 × 4 × 1,2 al pie, 3 escalones hacia el paseo, baranda atrás y en el extremo; boletería 2 × 2 × 2,4 con cartel, caja del motor `rust` y cartel en el buje ([después](assets/2026-12-04-portfolio-feria/despues/storybook-noria.png))

**Calesita** (hoy: plataforma, 12 postes, cono `whitewash` con remate `copper`)
- [x] techo a gajos con rayas alternadas y faldón festoneado — #517: cono de 12 gajos `signal`/`whitewash` (`alt` del motor), faldón de 12 placas en color opuesto al gajo y 24 bombitas ([después](assets/2026-12-04-portfolio-feria/despues/storybook-carrusel.png))
- [x] banderín en el remate — #517: mástil sobre el remate `copper` con banderín `signal` ([después](assets/2026-12-04-portfolio-feria/despues/storybook-carrusel.png))
- [x] caballitos y bancos sobre la plataforma — #517: 12 caballitos en 3 colores sobre postes en r 5, 2 bancos, columna central ([después](assets/2026-12-04-portfolio-feria/despues/storybook-carrusel.png))
- [x] escalón de acceso y baranda — #517: escalón perimetral r 7,6, 2 pasamanos al oeste (llegada del paseo), cabina del operador ([después](assets/2026-12-04-portfolio-feria/despues/storybook-carrusel.png))

**Torre de caída** (hoy: mástil 1 × 1 × 24 sobre losa, anillo animado)
- [x] mástil con franjas o celosía — #517: 8 tramos 2,4 × 2,4 alternando `signal`/`whitewash` hasta z 24 ([después](assets/2026-12-04-portfolio-feria/despues/storybook-torre-caida.png))
- [x] anillo de asientos con respaldos — #517: anillo `rust` con 8 asientos y 8 respaldos, animado por `fair.drop` ([después](assets/2026-12-04-portfolio-feria/despues/storybook-torre-caida.png))
- [x] base con vallado y cabina de operador — #517: losa `concrete` 6 × 6, vallado ±5,5 con puerta al este, cabina 2 × 2 × 2,4 con cartel ([después](assets/2026-12-04-portfolio-feria/despues/storybook-torre-caida.png))
- [x] remate con motor y antena — #517: casa de máquinas `rust` 3 × 3 × 2, antena y luz (magenta: la paleta no tiene rojo) ([después](assets/2026-12-04-portfolio-feria/despues/storybook-torre-caida.png))

**Autitos chocadores** (hoy: piso 14 × 10, 8 postes, techo plano, 6 autitos)
- [x] borde de goma alrededor de la pista — #518: pista `asphalt` 20 × 14, borde de goma `rust` 0,6 × 0,6 en 8 tramos con hueco de entrada al sur, línea perimetral `safety` ([después](assets/2026-12-04-portfolio-feria/despues/storybook-autitos-chocadores.png))
- [x] techo con red o malla y cartel — #518: 6 postes, malla de 11 vigas `steel` cada 4 u a z 5, techo `copper` sobre toda la malla; cartel `safety` en la cara sur con 6 letras en relieve y 2 reflectores `spot` (sin `dot`) ([después](assets/2026-12-04-portfolio-feria/despues/storybook-autitos-chocadores.png))
- [x] autitos con antena de pértiga, de varios colores — #518: 8 autitos `signal`/`livery`/`safety` con asiento `navy`, rumbo del rng, pértiga `steel` r 0,1 hasta la malla (z 5) ([después](assets/2026-12-04-portfolio-feria/despues/storybook-autitos-chocadores.png))
- [x] barandas de espera y escalones — #518: 3 barandas `steel` en zigzag frente a la entrada sur, 2 peldaños `concrete`, cabina del operador 1,5 × 1,5 × 2,2 ([después](assets/2026-12-04-portfolio-feria/despues/storybook-autitos-chocadores.png))

**Puestos** (hoy: 7 tipos en hilera)
- [x] toldos rayados — #519: 8 casillas mirando a la pasarela, toldo de 4 franjas inclinadas alternando `signal`/`whitewash` o `livery`/`whitewash` ([después](assets/2026-12-04-portfolio-feria/despues/storybook-puestos.png))
- [x] carrito de pochoclo con ruedas y toldo — #519: tipo `popcorn` (peso 10): caja `glass` 1 × 1 × 1,2 sobre carro `signal` con 4 ruedas y toldo rayado propio; la fila garantiza uno por semilla ([después](assets/2026-12-04-portfolio-feria/despues/storybook-puestos.png))
- [x] tiro al blanco con diana y premios colgados — #519: diana de 3 discos concéntricos `signal`/`whitewash` sobre el techo y 4 premios bajo el toldo; la fila garantiza uno por semilla ([después](assets/2026-12-04-portfolio-feria/despues/storybook-puestos.png))
- [x] mostrador, letrero y bombitas en cada uno — #519: mostrador `deck` 0,8 × 4 × 1 al este, letrero plano `safety` en el borde del toldo, guirnalda de 3 bombitas (3 acentos por puesto); patio de comidas con 4 mesas de 4 sillas, 2 food trucks y 2 árboles ([después](assets/2026-12-04-portfolio-feria/despues/storybook-puestos.png))

**Suelo y equipamiento** (hoy: arena y una pasarela de madera)
- [x] veredas pavimentadas entre atracciones, con canteros — #514: veredas `paving` (vía principal x 177..181, y −120..−42, y 4 ramales), 6 canteros con árbol ([después](assets/2026-12-04-portfolio-feria/despues/storybook-costanera-feria.png)) ([entrada](assets/2026-12-04-portfolio-feria/despues/storybook-entrada-feria.png)) ([Portfolio](assets/2026-12-04-portfolio-feria/despues/portfolio.png))
- [x] faroles, bancos, tachos y árboles a lo largo de los caminos — #514: 11 bancos, 5 tachos, 8 árboles, 12 faroles en las veredas y 6 en la costanera ([costanera](assets/2026-12-04-portfolio-feria/despues/storybook-costanera-feria.png), [bancos y árboles entre las atracciones](assets/2026-12-04-portfolio-feria/despues/portfolio.png))
- [x] vallas bajas alrededor de cada atracción — #514: 71 piezas alrededor de montaña rusa, autitos, carrusel, torre y noria; huecos de 3 u en los ramales del carrusel y la noria ([después](assets/2026-12-04-portfolio-feria/despues/portfolio.png)) ([storybook](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png))
- [x] borde de la costanera ganada con baranda (§3) — #514: muro en 25 tramos de ≤ 6 u, 42 postes y 25 barandas siguiendo el borde del relleno ([después](assets/2026-12-04-portfolio-feria/despues/storybook-costanera-feria.png))

Las demás atracciones (tren fantasma, casa de espejos, tobogán, tronco acuático,
patio de comidas, arcade) se mueven con la feria y se quedan como están; sus capturas «después»:
[tren fantasma](assets/2026-12-04-portfolio-feria/despues/storybook-tren-fantasma.png), [casa de espejos](assets/2026-12-04-portfolio-feria/despues/storybook-casa-espejos.png), [tobogán](assets/2026-12-04-portfolio-feria/despues/storybook-tobogan.png), [tronco acuático](assets/2026-12-04-portfolio-feria/despues/storybook-tronco-acuatico.png), [patio de comidas y puestos](assets/2026-12-04-portfolio-feria/despues/storybook-puestos.png) y [arcade](assets/2026-12-04-portfolio-feria/despues/storybook-arcade.png).

## 7. Lo que no cambia

- Las demás zonas de Portfolio: naves de montaje y cartel PORTFOLIO, fábrica,
  dique seco y grúa (salvo los talleres), gradas, estación, dique flotante, ribera
  este, usina, silos y el hinterland oeste.
- La costura `y 90`, `ZONE_SPLIT_X`, el hito de Portfolio `(150, 50)` y el encuadre.
- Los sitios de la balsa de Writing.

## 8. Verificación

- `npm test` y `npm run typecheck` en verde — cubierto por: la corrida de ambos en el
  cierre (#520); los tests de coordenadas fijas reescritos a los valores de esta spec en
  `src/scenes/sea-anim.test.ts` (`describe` «route», «two lanes», «fair launch (#512)» y
  «lanes to the lower-right corner (#511)»).
- Un test nuevo de agua y solapes — cubierto por: `src/scenes/fair-moves.test.ts`
  («no solid centre in water except the pier, its piles and posts, the pavilion and the
  flume drop» y «no fair solid overlaps in plan a hinterland, shipyard or factory solid
  of world(SEED)») y `src/scenes/fair-fill.test.ts` (`describe` «fair fill (#512)»). Ningún
  sólido de la feria cae en agua salvo su muelle (y el tronco acuático si sale a la
  bahía), y la feria no pisa sólidos de otras zonas.
- Capturas antes y después — cubierto por: [portada](assets/2026-12-04-portfolio-feria/despues/portada.png)
  (tecla `4` de `lab/world.html`) y [Portfolio](assets/2026-12-04-portfolio-feria/despues/portfolio.png)
  (tecla `1`) en `despues/`, las 14 capturas de storybook de §9 (una por atracción del
  inventario de §6) y `src/lab/docs.test.ts` (`describe` «fair story closing (#520)»), que
  comprueba que existen, miden 3200 × 1800 y son todas distintas.
- Presupuesto de sólidos y de tiempo de cuadro, antes y después — cubierto por: la tabla
  de §9, `src/scenes/city-budget.test.ts` (topes de sólidos, acentos y «static polygons
  of the world ≤ 83 700») y `src/scenes/fair.test.ts` («budget with everything: raised >
  250 and ≤ 1300, accents ≤ 200»). La feria pasa a estar dentro de la portada principal
  y crece en detalle.

## 9. Antes y después

Medido sobre `main` `2fc89d7` (2026-12-05, #510). Método, URLs y los valores de cada
carga: [`antes/mediciones.md`](assets/2026-12-04-portfolio-feria/antes/mediciones.md).
La columna «después» se midió con el mismo método sobre `d5487b9` (2026-12-05, #520): [`despues/mediciones.md`](assets/2026-12-04-portfolio-feria/despues/mediciones.md). Entre paréntesis, la diferencia con «antes».

| Medida | Antes | Después |
| --- | --- | --- |
| Sólidos elevados de la feria (`fair`) | 565 | 1 171 (+606) |
| Sólidos elevados de Portfolio (shipyard + factory + hinterland + fair) | 2 474 | 3 078 (+604) |
| Sólidos elevados del mundo | 6 603 | 7 207 (+604) |
| Acentos estáticos de la feria | 137 | 164 (+27) |
| Acentos estáticos de Portfolio | 410 | 432 (+22) |
| Acentos estáticos del mundo | 4 128 | 4 150 (+22) |
| Polígonos estáticos (cálculo de `city-budget.test.ts`) | 73 020 | 76 089 (+3 069) |
| Polígonos estáticos (`first draw` de `lab/world.html`) | 73 020 | 76 089 (+3 069) |
| tick + render, `lab/world.html` tecla 4 (ms, media de 3) | 45.4 (tick 30.5 + render 14.9) | 51.1 (tick 34.4 + render 16.8; +5.7) |

Las dos filas de polígonos estáticos coinciden en «antes» (73 020) aunque se miden por separado: el cálculo de `city-budget.test.ts` con `reducedMotion: true` y la línea `first draw` del navegador sin movimiento reducido. En «después» cada fila se compara sólo con la suya.

El tick + render se midió en headless a 1600 × 900 a escala 2, con el host cargado y
el modo de bloom en `fallback` (presupuesto de 15 ms superado). Solo es comparable con
otra medición hecha con el mismo método (ver `mediciones.md`); las tres cargas fueron
de 40.7 a 54.2 ms. Las de «después» (49.9 a 52.0 ms) corrieron con el host a una carga de 35 a 48 (ver `despues/mediciones.md`), así que la diferencia de 5.7 ms no se puede atribuir a la feria.

Capturas «antes» (`?speed=0&bloom=on`, 1600 × 900 a escala 2, PNG de 3200 × 1800):
[portada](assets/2026-12-04-portfolio-feria/antes/portada.png) (tecla `4`) y
[Portfolio](assets/2026-12-04-portfolio-feria/antes/portfolio.png) (tecla `1`).
En `main`, el encuadre de la tecla `1` corta la feria en el borde derecho y la
portada recorta un poco su borde superior.

Storybook, una por atracción de la feria:
[noria](assets/2026-12-04-portfolio-feria/antes/storybook-noria.png),
[montaña rusa](assets/2026-12-04-portfolio-feria/antes/storybook-montana-rusa.png),
[torre de caída](assets/2026-12-04-portfolio-feria/antes/storybook-torre-caida.png),
[carrusel](assets/2026-12-04-portfolio-feria/antes/storybook-carrusel.png),
[arcade](assets/2026-12-04-portfolio-feria/antes/storybook-arcade.png),
[autitos chocadores](assets/2026-12-04-portfolio-feria/antes/storybook-autitos-chocadores.png),
[muelle](assets/2026-12-04-portfolio-feria/antes/storybook-muelle.png),
[tren fantasma](assets/2026-12-04-portfolio-feria/antes/storybook-tren-fantasma.png),
[casa de espejos](assets/2026-12-04-portfolio-feria/antes/storybook-casa-espejos.png),
[tobogán](assets/2026-12-04-portfolio-feria/antes/storybook-tobogan.png),
[tronco acuático](assets/2026-12-04-portfolio-feria/antes/storybook-tronco-acuatico.png).

Capturas «después» (mismo método, sobre `d5487b9`): [portada](assets/2026-12-04-portfolio-feria/despues/portada.png) y [Portfolio](assets/2026-12-04-portfolio-feria/despues/portfolio.png), más las 14 de storybook: [noria](assets/2026-12-04-portfolio-feria/despues/storybook-noria.png), [montaña rusa](assets/2026-12-04-portfolio-feria/despues/storybook-montana-rusa.png), [torre de caída](assets/2026-12-04-portfolio-feria/despues/storybook-torre-caida.png), [carrusel](assets/2026-12-04-portfolio-feria/despues/storybook-carrusel.png), [arcade](assets/2026-12-04-portfolio-feria/despues/storybook-arcade.png), [autitos chocadores](assets/2026-12-04-portfolio-feria/despues/storybook-autitos-chocadores.png), [muelle](assets/2026-12-04-portfolio-feria/despues/storybook-muelle.png), [tren fantasma](assets/2026-12-04-portfolio-feria/despues/storybook-tren-fantasma.png), [casa de espejos](assets/2026-12-04-portfolio-feria/despues/storybook-casa-espejos.png), [tobogán](assets/2026-12-04-portfolio-feria/despues/storybook-tobogan.png), [tronco acuático](assets/2026-12-04-portfolio-feria/despues/storybook-tronco-acuatico.png), [entrada de la feria](assets/2026-12-04-portfolio-feria/despues/storybook-entrada-feria.png), [costanera](assets/2026-12-04-portfolio-feria/despues/storybook-costanera-feria.png), [puestos](assets/2026-12-04-portfolio-feria/despues/storybook-puestos.png).
Con la feria movida, el encuadre de la tecla `1` ya no la corta: aparece entera en el borde derecho, con la noria, la montaña rusa y la costanera sobre la bahía; en la portada la feria queda más cerca del centro y las rutas de los barcos salen hacia la esquina inferior derecha, ya no hacia el sur.

Los topes provisionales se reescribieron a lo medido × 1,1: la feria 1 300 sólidos elevados y 200 acentos, y los polígonos estáticos del mundo 83 700. El tope de acentos estáticos del mundo sigue en 4 400 (medido 4 150).

