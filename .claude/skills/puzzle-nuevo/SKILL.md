---
name: puzzle-nuevo
description: Procedimiento para añadir un puzzle nuevo (o una familia, o una variante registrada) a Cubo-solver — registro perezoso, validación de estados, colocarPiezas, huellas de giros, prueba de sabotaje, sección o categoría y documentación. Úsala siempre que una sesión vaya a crear un puzzle, motor o solver nuevo, o a registrar uno ya modelado.
---

# Añadir un puzzle nuevo

Detalle técnico (interfaz común, herramientas genéricas y cómo está hecha cada familia): `docs/arquitectura/anadir-un-puzzle.md`
e «Interfaz común de un puzzle» en `ARQUITECTURA.md`. Decisiones de familias parecidas: el fichero de su área en
`docs/decisiones/` (índice en `DECISIONES.md`). Busca con grep antes de leer ficheros enteros.

## 1. Modelo y solver
1. Crear `src/puzzles/mipuzzle.js` que exporte `definirPuzzle({...})`, con `// @ts-check` en la primera línea (ver "Tipos" en ARQUITECTURA.md).
   Reutiliza lo genérico antes de escribir nada: `crearGeoPuzzle` (cortes planos), `crearModeloPiezas` (validador y solver),
   `crearCuboide`, `crearShapeMod`, `cortes-esfericos.js`.
2. Sin dependencias en `src/` (ni Three.js ni librerías matemáticas); código, nombres y textos en español.
3. Tablas de poda, Schreier–Sims/Minkwitz o IDA* pesadas: solo en el Worker (`inicializar()` lo llama `servicio.js`).
   Mide el tiempo de las tablas (escritorio y móvil con CPU ×4) y avisa si alguna supera ~20 MB o ~10 s en móvil.
4. Restricciones de grupos (paridades, orientaciones, tamaño): se demuestran con `src/core/grupo.js` / `schreier.js` y se
   comprueban empíricamente, nunca se suponen. Las cifras se contrastan con las publicadas cuando existan.

## 2. Validación y «Colocar piezas»
- Todo puzle nuevo debe validar estados ingresados manualmente por el usuario (conteo de pegatinas, paridad de
  permutación/orientación y alcanzabilidad mediante el grupo generado o tablas de estados) antes de invocar su solver.
- Si la búsqueda puede pasar de ~0,2 s: `siCancelada()` (`src/core/cancelacion.js`) donde cuenta nodos, y el id en `LARGOS` de
  `tests/cancelacion.test.mjs`.
- Si sus piezas tienen huecos fijos, debe dar `colocarPiezas.generadores` para ofrecer «Colocar piezas» (las piezas iguales
  las elige la app: `validar(estado, { elegirIguales: true })` en los vendados). Huecos extra que no son de ninguna pieza:
  `colocarPiezas.sitios` (Super Floppy).

## 3. Registro perezoso, sección o categoría
- Entrada en `REGISTRO` (`src/puzzles/index.js`): `id`, `nombre`, `categoria`, `costeScramble`, `capacidades` y
  `crear: async () => (await import('./mipuzzle.js')).default`. Nada debe construir puzzles al cargar la página (lo
  comprueban `tests/registro.test.mjs` y `tests/app.test.mjs`).
- La categoría decide la sección (`src/app/secciones.js`: `wca`, `bandaged`, `shapemods`, `cuboids`, `others`…). Una
  sección nueva: nombre visible y ruta en `secciones.js`, tarjeta de la portada a partir de `SECCIONES`; en los textos
  visibles «bandaged», nunca «vendado» (`tests/diseno.test.mjs`). Si un test fija la lista de puzzles de una categoría
  (p. ej. `cuboides.test.mjs`), actualízalo.

## 4. Tests
- `tests/mipuzzle.test.mjs` con `probarScrambles`, `probarSolver` y `debeRechazar` de `tests/util.mjs`. Los de solver aplican
  cada solución movimiento a movimiento. Nada que dependa del reloj (presupuestos en nodos; `conRelojLento`).
- **`estaResuelto`**: `tests/esta-resuelto.test.mjs` lo prueba solo; apunta el puzzle en `ROTACIONES` o `SIN_ROTACIONES`. **Reparto del
  scramble**: si es de estado aleatorio, añádelo a `tests/azar.test.mjs` (χ²).
- **Cerca del resuelto**: `tests/cercanos.test.mjs` lo prueba solo (a 1–3 giros, solución de no más giros que la mezcla). Si el solver va
  por fases, `src/core/busqueda-corta.js` antes de ellas.
- **Huellas** en `tests/huellas.json`: el diff solo debe traer las del puzzle nuevo.
- **Sabotaje**: invertir un giro (o cambiar uno por otro) y comprobar que `npm run test:humo` lo detecta; deshacerlo y
  anotarlo en el historial de la sesión.
- `npm run tipos` y `npm run test:solo -- <área>`; si se tocaron solvers o modelos, suite completa en GitHub (nivel `completo`).

## 5. App y comprobación visual
- La interfaz solo usa la interfaz común: no hace falta tocar `main.js`. Si la UI cambia, skill `comprobacion-visual`
  (hay scripts por sección: `comprobar-cuboides.py`, `comprobar-shapemods.py`, `comprobar-clover.py`, `comprobar-fto.py`…;
  para un puzzle nuevo, copia el de su sección).
- Mide el tamaño de `dist/index.html` antes y después.

## 6. Tutorial (si lo lleva)
- **Todo giro que usen sus algoritmos, dibujado en `notacion`** (`giros`, a la vista: uno de cada tipo con su contrario y su doble;
  `otros`: el resto, plegado, o los de otro puzzle). Lo exige `tests/notacion.test.mjs`, que también compara cada dibujo con el modelo.
- El dibujo sale solo de `giro3D` (`src/tutoriales/diagrama-giro.js`): nada a mano, tampoco desde qué lado se ve (al menos 1/10 de la capa: lo exige el test). Solo hay que decir cómo se llaman sus letras en
  `src/tutoriales/giro-palabras.js` si no son las del cubo.

## 7. Documentación
- `ESTADO.md`: el área del puzzle (qué hay, limitaciones, pendiente) sin pasar de 12 KB; la sección de la sesión, al
  principio de `docs/historial/estado-sesiones.md`.
- Decisiones (fuentes, notación, colores, supuestos, lo que no funcionó) al final del fichero de su área en
  `docs/decisiones/`; si es un área nueva, fichero nuevo y una línea en el índice de `DECISIONES.md`.
- `ARQUITECTURA.md` / `docs/arquitectura/anadir-un-puzzle.md` («cómo está hecho») y `docs/arquitectura/ficheros.md`;
  `docs/arquitectura/estructura-de-archivos.md` y `CLAUDE.md` si cambia la estructura o una invariante; `README.md`.
- Cierre: skill `cierre-de-sesion`. Lo que tiene que comprobar el usuario con el puzzle físico (colores, sentido de los
  giros, que un scramble de la app deja lo mismo que la vista previa), en el resumen.
