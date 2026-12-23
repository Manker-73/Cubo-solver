---
name: cierre-de-sesion
description: Cómo cerrar una sesión de trabajo («noche» o sesión rápida) en Cubo-solver — verificación, documentación (ESTADO corto, historial, decisiones por áreas), commits, push, Action «Tests (rápido)», Pages, republicar el artifact y resumen final. Úsala al terminar cualquier sesión que haya cambiado el repositorio.
---

# Cierre de sesión

Las salidas largas (tests, builds, scripts) van a un fichero del scratchpad; en la conversación, solo los fallos y el
resumen (p. ej. `npm run test:humo > <scratchpad>/humo.log 2>&1; echo exit=$?; grep -E "✖|not ok|fail" <scratchpad>/humo.log | head; tail -5 <scratchpad>/humo.log`).

## 1. Verificación completa (el «Flujo de verificación» de CLAUDE.md)
1. `npm run test:solo` (sin áreas: las deduce de lo cambiado; si avisa de que ha cambiado algo común, haz lo que propone) y
   `npm run test:humo`, sin fallos ni cambios en `tests/huellas.json` (`tests/resultados/` son medidas guardadas, no las compara nadie). **No** `test:rapido`
   ni `npm test` en local.
2. `npm run tipos` limpio.
3. Si cambió la UI, WebGL, bloqueos o los tutoriales: skill `comprobacion-visual`.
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

## 4. Comprobación limpia

| Sesión | Action «Tests (rápido)» | Suite completa |
|---|---|---|
| Rápida | no se espera: a «Comprobación pendiente» de `ESTADO.md` | no se lanza |
| Normal | **se espera** (~5 min, 8 máquinas; manda el trabajo «Resultado») | si se tocaron solvers, modelos o bloqueos, se lanza y **nunca se espera** |

- Rápida y Pages: `gh run list`, `gh run watch <número> --exit-status` (sin `gh`, la API pública de GitHub).
- Completa: `gh workflow run tests.yml -f nivel=completo` después del último push con código; apunta su número y el commit en
  «Comprobación pendiente» de `ESTADO.md`. La comprueba la siguiente sesión. Una segunda completa cancela la anterior de `main`.
- El commit que anota esto en `ESTADO.md` solo cambia documentación: no lanza los tests ni cancela los del commit anterior.
- Si una parte pasa mucho de las demás (tabla de la página de la ejecución) o hay ficheros nuevos largos, actualiza los
  tiempos: `gh run download <número> -D <dir>` y `node scripts/tests.mjs resumen <dir> --guardar`.

## 5. Artifact
Si el bundle cambió: comprobar que `dist/artifact.html` es el build del último commit y republicarlo en el artifact de
siempre (misma URL; `get_artifact` → `publish_files` con `base_version`). Si la sesión solo tocó documentación, no hace falta.

## 6. Resumen final (en español)
Lo que pida el prompt, más: estado de `main` (commits), resultado de la Action y de Pages, enlace del artifact, permisos
no concedidos, lo pendiente y lo que el usuario tiene que comprobar con sus puzzles físicos. Si algo no se hizo o no se
verificó, dilo claramente.
