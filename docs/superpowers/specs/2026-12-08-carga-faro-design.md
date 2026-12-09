# Carga: el faro mientras se arma el mundo (diseño)

**Fecha:** 2026-12-08
**Estado:** propuesta

## 1. Intención

La primera carga tarda unos 4,5 s en mostrar el mapa, y en ese tiempo la pantalla queda
quieta. Queremos que la espera se sienta más corta con una animación de carga temática: el haz del
faro barriendo el cielo nocturno, el mismo faro que está en la punta de Writing.

## 2. Medición (2026-12-08, myxomatosis.xyz)

Fueron 3 cargas en frío, en Chrome headless sobre la RTX 3070 Ti, a 1440×900 y sin caché. Los
datos salen de las entradas `long-animation-frame` y de una traza de DevTools.

| Fase | Tiempo |
|---|---|
| TTFB | ~100 ms |
| JS + CSS descargados (~258 KB comprimidos) | ~270 ms |
| Evaluación de los módulos | 0,3–0,6 s |
| `app.init` + `assembleWorld` + `buildStage`, en **una sola tarea** | 2,8–3,5 s |
| Primer render de Pixi (en el `ResizeObserver`) | ~0,65 s |
| **Primer frame del mapa** | **4,3–4,9 s** |

`assembleWorld` sola, en Node, tarda ~2,4 s. La red no pesa: el tiempo se va en la CPU. En
celulares será varias veces más lento.

**Consecuencia de diseño:** el hilo principal queda bloqueado ~4 s en un único frame largo.
Cualquier animación por JS, Pixi o `requestAnimationFrame` se congela, y lo mismo pasa con el CSS
que anima propiedades que no van por el compositor. Lo único que sigue moviéndose es la animación
CSS de `transform` y `opacity`.

## 3. Enfoques

1. **Temático, solo CSS (elegido).** Un faro con su haz girando, en HTML y CSS estáticos dentro de
   `index.html`. Se pinta antes de que corra el JS, se anima por el compositor aunque el hilo esté
   bloqueado y desaparece con un fundido cuando sale el primer frame de Pixi.
2. **Abstracto, solo CSS.** Un rombo isométrico que late. Cuesta lo mismo, pero no tiene relación
   con el mundo.
3. **Progreso real por etapas.** Requiere partir el arranque con `await` entre fases. Agrega
   tiempo, toca `main.ts`, y cada texto solo aparece cuando termina su fase.

## 4. Diseño

- **Dónde.** Un `<div id="cargando">` dentro de `#canvas-host` en `index.html`, con
  `position: absolute; inset: 0` y una capa por encima del canvas y por debajo de `#hud`,
  `#recentrar`, `#titulo` y `#zonas`. Cubre solo el mapa. En una carga directa de
  `/area/<zona>/`, el contenido pre-renderizado de `#content` se lee de inmediato. Como
  `scripts/prerender.ts` parte de `index.html`, el loader llega solo a esas páginas.
- **Qué se ve.** Fondo `--bg` (es el `sky` del mundo, así el fundido no hace salto de color).
  Centrada, una silueta chica del faro en SVG inline, con torre en tonos `whitewash` y linterna
  `amber`. Desde la linterna sale una cuña de luz `amber`/`amberBleed` con degradado que se
  desvanece, la misma lectura que el haz del mundo (`BEAM_HALF` de 7°, interior más intenso).
  Va sin texto visible: `#titulo` ya muestra el nombre.
- **Animación.** La cuña rota con `@keyframes` sobre `transform: rotate()` y un período de ~3 s:
  el 8 s del mundo apenas da media vuelta en lo que dura la carga. Además, el halo de la linterna
  respira con `opacity`. Ninguna otra propiedad se anima.
- **Entrada.** Un fundido de `opacity` de ~200 ms, para que no aparezca de golpe con la primera
  pintura.
- **Salida.** Cuando sale el primer frame real de Pixi, el loader se funde con `opacity` en
  ~400 ms y después se saca del DOM. No se usa el momento en que se agrega `mapa-listo`, porque el
  render llega ~0,65 s más tarde. El enganche va en el `afterFirstRender` que ya existe en
  `main.ts`.
- **Accesibilidad.** El contenedor lleva `role="status"` y un texto solo para lectores de
  pantalla, "Cargando el mapa…", que se retira al terminar.
- **`prefers-reduced-motion`.** El haz queda fijo y solo respira la opacidad del halo.
- **Sin canvas.** Con `.no-canvas` (si falla WebGL o el init), el loader se oculta
  (`display: none`) y queda la navegación de respaldo.
- **Colores.** Solo hex de la paleta (`amber`, `amberBleed`, `whitewash`, `sky`), para que pase
  `palette-guard.test.ts` sin ampliar la allowlist.

## 5. No-objetivos

- Bajar el tiempo real de carga. Pasar `assembleWorld` a un Web Worker o precalcularla en el build
  es otro ticket.
- Una barra de progreso o etapas con texto.
- Ocultar el primer frame mientras se engancha el bloom.

## 6. Verificación

- Tests: que `index.html` tenga `#cargando` con `role="status"` y que `.no-canvas` lo oculte.
  También que el CSS del loader solo anime `transform` y `opacity`.
- En agent-browser, con la GPU: capturas a ~1 s y a ~2,5 s de la navegación deben mostrar el haz
  en ángulos distintos, porque sigue girando con el hilo bloqueado. Una captura posterior al primer
  frame debe mostrar el mapa sin el loader.
- Repetir la medición de §2 para confirmar que el loader no agrega tiempo al primer frame.

## 7. Queda al constructor

Las proporciones exactas del faro y de la cuña, el tamaño según el viewport, las curvas de easing y
el nombre de las clases.
