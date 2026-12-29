---
name: comprobacion-visual
description: Comprobaciones visuales y E2E de Cubo-solver en Chromium real con los scripts scripts/comprobar-*.py (Python + Playwright) — qué script usar para cada parte de la app, qué tamaños y temas, y cómo revisar las capturas sin abrirlas todas. Úsala cuando se cambie la UI, WebGL (src/app/), bloqueos, los tutoriales o una sección, o cuando haya que medir la carga.
---

# Comprobación visual en Chromium

## Antes
1. Build: `npm run build` (`node scripts/construir.mjs` no construye nada: solo exporta funciones); los scripts abren `dist/index.html` por `file://`, sin red (cuentan las peticiones).
2. `python scripts/comprobar-<x>.py > <scratchpad>/<x>.log 2>&1; echo exit=$?` y mira solo el final del log y los fallos.
3. Las capturas y los JSON van a `docs/capturas/` (en `.gitignore`: **no se suben**).

## Qué script para qué
| Cambio en… | Script |
|---|---|
| Portada, cabecera, pie, temas, fuentes, foco, objetivos táctiles | `comprobar-diseno.py`, `comprobar-secciones-es.py` (también las rutas antiguas que redirigen) |
| Vista 3D / WebGL | `comprobar-3d.py` |
| Controles de la solución, velocidades, panel «Resolver» | `comprobar-controles.py` |
| Bandaged Cubes | `comprobar-bloqueos.py`, `comprobar-analisis.py` (configuración difícil), `comprobar-con-tu-cubo.py` |
| Tutoriales | `comprobar-tutoriales.py`; diagramas de los algoritmos y dibujos de la notación: `comprobar-diagramas.py` (`visual`: sin medir, ~20 s; `tiempos`: solo las medidas, con la máquina tranquila) |
| Colocar piezas | `comprobar-colocar.py` |
| Colores personalizados | `comprobar-colores.py` |
| Cambio de puzzle, scrambles precargados, primer «Resolver» | `comprobar-cambios.py`, `comprobar-primer-resolver.py` |
| Cuboides / Shape Mods / Clover / Kilominx / Mixup / Time Machine / Skewb 2x2 / FTO / Siamese | `comprobar-cuboides.py`, `comprobar-shapemods.py`, `comprobar-clover.py` (con jumbling: `comprobar-clover-jumbling.py`), `comprobar-kilominx.py`, `comprobar-mixup.py`, `comprobar-time-machine.py`, `comprobar-skewb-2x2.py`, `comprobar-fto.py`, `comprobar-siameses.py` |
| Build, Pages, file://, sin Worker | `comprobar-entornos.py`, `comprobar-fuentes.py` |
| Cabecera, pie o portada que no deben tocar las herramientas | `comparar-secciones.py` (antes/después píxel a píxel) |
| Tiempos de carga | `medir-carga.py`, `medir-primer-uso.py` (red y CPU simuladas) |

Esperas: siempre a condiciones, con `scripts/esperas.py` (`esperar`, `cumple`, `asentar`, `fotogramas`, `ir`); nunca
`wait_for_timeout` ni `timeout=…` (lo comprueba `tests/comprobaciones.test.mjs`).

Si ningún script cubre el cambio, amplía el más cercano en vez de escribir uno de usar y tirar.

## Tamaños y temas
- Escritorio y móvil, **oscuro y claro**. Los scripts nuevos usan 360, 768 y 1280 px; los antiguos, 390 (móvil táctil,
  `device_scale_factor=2`) y 1280.
- En cada combinación: sin errores de consola, sin scroll horizontal, objetivos táctiles ≥ 44 px, foco visible con el
  teclado. Para rendimiento en móvil, CPU ×4.

## Cómo mirar las capturas sin abrirlas todas
- Lee primero el resumen: el código de salida, el final del log y el JSON del script (`docs/capturas/<x>.json`:
  `diseno.json`, `tutoriales.json`, `con-tu-cubo.json`, `secciones-es.json`, `fto-resultados.json`…). Si todo pasa, no
  hace falta abrir capturas para comprobar lo que el script ya mide.
- Abre solo las capturas de las pantallas que cambian con el cambio: una de móvil y una de escritorio, y el otro tema si
  el cambio toca colores. Elige por nombre (`ls docs/capturas | grep <pantalla>`), no las recorras todas.
- Si un número del JSON sale mal, abre la captura de esa combinación concreta.
- Antes/después: `comparar-secciones.py` da las diferencias en píxeles; abre solo las que difieran.
- No añadas capturas al repositorio salvo una concreta que la documentación necesite; las de una versión salen como
  artifact de la Action manual «Capturas (Chromium)» (`.github/workflows/capturas.yml`).
