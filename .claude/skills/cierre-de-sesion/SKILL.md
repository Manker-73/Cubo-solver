---
name: cierre-de-sesion
description: Cómo cerrar una sesión de trabajo («noche» o sesión rápida) en Cubo-solver — verificación, documentación (ESTADO corto, historial, decisiones por áreas), commits, push, Action «Tests (rápido)», Pages, republicar el artifact y resumen final. Úsala al terminar cualquier sesión que haya cambiado el repositorio.
---

# Cierre de sesión

Las salidas largas (tests, builds, scripts) van a un fichero del scratchpad; en la conversación, solo los fallos y el
resumen (p. ej. `npm run test:humo > <scratchpad>/humo.log 2>&1; echo exit=$?; grep -E "✖|not ok|fail" <scratchpad>/humo.log | head; tail -5 <scratchpad>/humo.log`).

## 1. Verificación completa (el «Flujo de verificación» de CLAUDE.md)
1. `npm run test:humo` y `npm run test:solo -- <área>` de lo tocado, sin regresiones respecto a `tests/resultados/*.json`
   ni `tests/huellas.json`. **No** `test:rapido` en local. Suite completa en GitHub si se tocaron solvers, modelos o bloqueos.
2. `npm run tipos` limpio.
3. Si cambió la UI, WebGL, bloqueos o el modo aprender: skill `comprobacion-visual`.
4. Build: `npm run build` (`scripts/construir.mjs` solo exporta las funciones del empaquetado); `dist/index.html` y `dist/artifact.html` sin errores.
   Anota el tamaño de `dist/index.html` antes → después.
Si un test falla, arréglalo o explica por qué en el resumen; nunca lo des por bueno.

## 2. Documentación
- La sección de la sesión (qué se hizo, resultados medidos, verificación, pendiente) va **al principio** de
  `docs/historial/estado-sesiones.md`, justo debajo del aviso inicial.
- `ESTADO.md`: la línea de progreso nueva (con ✔/✘) al principio de «Últimas sesiones», quitando la más antigua para dejar
  3; actualizar «Situación por áreas» y «Comprobación pendiente». **No debe pasar de 12 KB** (`wc -c ESTADO.md`).
- Decisiones, fuentes y lo que no funcionó: al final del fichero de su área en `docs/decisiones/`, bajo
  `# Sesión «…» (fecha)`. Área nueva → fichero nuevo y una línea en el índice `DECISIONES.md` (≤ 6 KB).
- `ARQUITECTURA.md` (o su detalle en `docs/arquitectura/`) y `README.md` si cambian; `CLAUDE.md` si cambia la estructura
  de archivos o las reglas (≤ 10 KB).
- Si se movió o renombró documentación: `python scripts/comprobar-docs.py` (enlaces relativos de los .md).

## 3. Commits y push
- Mensajes en español; los cambios ajenos al objetivo van en commits aparte; los cambios propios del usuario, aparte y sin
  tocarlos. No commitees capturas (`docs/capturas/`) ni ficheros a medias de una ejecución cortada.
- Termina el mensaje con la línea de coautoría que indique el sistema.
- `git push` a `main`.

## 4. Comprobación limpia (no en sesiones rápidas)
- Espera a la Action «Tests (rápido)» y al despliegue de Pages (`gh run list`, `gh run watch`; sin `gh`, la API pública de
  GitHub). Anota el resultado en `ESTADO.md` (commit aparte) y súbelo.
- En una sesión rápida no se espera: queda en «Comprobación pendiente» para la próxima sesión.

## 5. Artifact
Si el bundle cambió: comprobar que `dist/artifact.html` es el build del último commit y republicarlo en el artifact de
siempre (misma URL; `get_artifact` → `publish_files` con `base_version`). Si la sesión solo tocó documentación, no hace falta.

## 6. Resumen final (en español)
Lo que pida el prompt, más: estado de `main` (commits), resultado de la Action y de Pages, enlace del artifact, permisos
no concedidos, lo pendiente y lo que el usuario tiene que comprobar con sus puzzles físicos. Si algo no se hizo o no se
verificó, dilo claramente.
