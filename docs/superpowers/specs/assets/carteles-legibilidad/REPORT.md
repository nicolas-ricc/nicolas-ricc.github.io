# Legibilidad, nivel 3

Generado por `npm run legibility`; no se edita a mano.

Fecha: 2026-12-05

Nota (#521): la corrida de esta fecha remidió `cartel-taller-escena` y la plataforma; la sección de `cartel-torre-escena` y sus recortes son los de la corrida del 2026-11-23 (#475). Al 2026-12-05 la misma corrida falla también en `origin/main` para `cartel-torre-escena` (contraste 3.53:1 y OCR `ast` a 1.17; OCR `st` a 0.83), sin relación con #521.

Viewport: 1600×900 @2

Preproceso del OCR, igual para todos los carteles: luminancia relativa (WCAG) por píxel, escalado ×3 por vecino más cercano y umbral binario en el punto medio entre la mediana del núcleo y la del anillo; la tinta (el lado del núcleo) queda negra sobre blanco. tesseract.js con datos `eng` 4.0.0_best_int locales, modo de página palabra única (PSM 8) y lista blanca A–Z a–z. En un cartel de suelo (`ground`) el OCR solo ve lo que el oráculo garantiza respaldado: los píxeles fuera de la caja de tinta de cada letra más el margen de respaldo (`backingW` · ancho, en su plano) quedan blancos, así el borde de la balsa no entra como un marco.

## cartel-taller-escena a 1.17

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 9.04:1 | ≥ 4.5:1 | ✓ |
| halo | 0.11 | ≤ 0.5 | ✓ |
| OCR | `PORTFOLIO` | = `PORTFOLIO` | ✓ |

![cartel-taller-escena 1.17](cartel-taller-escena-117.png) ![OCR](cartel-taller-escena-117-ocr.png)

## cartel-taller-escena a 0.83

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 8.58:1 | ≥ 3:1 | ✓ |
| halo | 0.10 | ≤ 0.5 | ✓ |
| OCR | `PORTFOLIO` | ≈ `PORTFOLIO` (sin mayúsculas) | ✓ |

![cartel-taller-escena 0.83](cartel-taller-escena-083.png) ![OCR](cartel-taller-escena-083-ocr.png)

## cartel-torre-escena a 1.17

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 8.08:1 | ≥ 4.5:1 | ✓ |
| halo | 0.08 | ≤ 0.5 | ✓ |
| OCR | `RESUME` | = `RESUME` | ✓ |

![cartel-torre-escena 1.17](cartel-torre-escena-117.png) ![OCR](cartel-torre-escena-117-ocr.png)

## cartel-torre-escena a 0.83

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 7.05:1 | ≥ 3:1 | ✓ |
| halo | 0.06 | ≤ 0.5 | ✓ |
| OCR | `RESUME` | ≈ `RESUME` (sin mayúsculas) | ✓ |

![cartel-torre-escena 0.83](cartel-torre-escena-083.png) ![OCR](cartel-torre-escena-083-ocr.png)

## plataforma-escena a 1.17

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 7.99:1 | ≥ 4.5:1 | ✓ |
| halo | 0.01 | ≤ 0.5 | ✓ |
| OCR | `WRITING` | = `WRITING` | ✓ |

![plataforma-escena 1.17](plataforma-escena-117.png) ![OCR](plataforma-escena-117-ocr.png)

## plataforma-escena a 0.83

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 7.52:1 | ≥ 3:1 | ✓ |
| halo | 0.01 | ≤ 0.5 | ✓ |
| OCR | `WRITING` | ≈ `WRITING` (sin mayúsculas) | ✓ |

![plataforma-escena 0.83](plataforma-escena-083.png) ![OCR](plataforma-escena-083-ocr.png)

## plataforma-escena-angosta a 1.17

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 7.99:1 | ≥ 4.5:1 | ✓ |
| halo | 0.01 | ≤ 0.5 | ✓ |
| OCR | `WRITING` | = `WRITING` | ✓ |

![plataforma-escena-angosta 1.17](plataforma-escena-angosta-117.png) ![OCR](plataforma-escena-angosta-117-ocr.png)

## plataforma-escena-angosta a 0.83

| Métrica | Valor | Umbral | ✓/✗ |
| --- | --- | --- | --- |
| contraste | 7.52:1 | ≥ 3:1 | ✓ |
| halo | 0.01 | ≤ 0.5 | ✓ |
| OCR | `WRITING` | ≈ `WRITING` (sin mayúsculas) | ✓ |

![plataforma-escena-angosta 0.83](plataforma-escena-angosta-083.png) ![OCR](plataforma-escena-angosta-083-ocr.png)

## Nivel 2 (checkSign)

Sin violaciones.
