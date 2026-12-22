# Arquitectura

<!-- índice de ARQUITECTURA.md (sesión «dieta de documentación») -->
**Índice** (busca con grep el título de la sección antes de leer el fichero entero):

- Interfaz común de un puzzle
- Cómo añadir un puzzle → [docs/arquitectura/anadir-un-puzzle.md](docs/arquitectura/anadir-un-puzzle.md) (herramientas, Square-1, cubos grandes, cuboides, Super Floppy, Clover, shape mods, Megaminx, FTO)
- Tipos
- Vista 3D
- Modo aprender
- Bloqueos (puzzles vendados) → [docs/arquitectura/bloqueos.md](docs/arquitectura/bloqueos.md) (`soporteBloqueos`, modelo, análisis/scramble/solver, geometrías que no caben, geometrías difíciles y topes, validación, interfaz y Worker, algoritmos para un 3x3 bandaged)
- Colocar piezas (noche 14)
- Interfaz: secciones, navegación y temas (noche 11)
- Tutoriales (sesión «Tutorials», 16–17/12/2026)
- Interfaz: portada, cabecera y pie con Tailwind (sesión «portada nueva», 14/12/2026)
- Interfaz: herramientas con Tailwind (sesión «herramientas con el estilo nuevo», 14–15/12/2026)
- Interfaz: arranque
- Carga: un solo script y registro perezoso (sesión «carga más rápida», 27–28/11/2026)
- Interfaz: cambio de puzzle, scrambles precargados y Workers
- Interfaz: colores personalizados (sesión «colores personalizados», 09/12/2026)
- Interfaz: Deshacer
- Tests
- Plan para las próximas noches
- Mapa de ficheros → [docs/arquitectura/ficheros.md](docs/arquitectura/ficheros.md)

Aplicación web sin servidor (HTML + JavaScript). El código fuente son módulos ES
en `src/`; `npm run build` los empaqueta en un único fichero `dist/index.html`.

El mapa completo de ficheros está en [docs/arquitectura/ficheros.md](docs/arquitectura/ficheros.md).

## Interfaz común de un puzzle

Cada módulo exporta `definirPuzzle({...})`. Obligatorio:

| Campo / método | Qué es |
|---|---|
| `id`, `nombre` | identificador y nombre visible |
| `paleta` | `[{nombre, hex}]`; los estados guardan índices de esta paleta |
| `capacidades` | `{ scramble, validar, resolver, editar }` (la interfaz activa o desactiva el editor con esto) |
| `estadoResuelto()` | estado resuelto (en los puzzles de pegatinas, un array de colores) |
| `aplicarMovimiento(estado, mov)` | devuelve un estado nuevo; lanza error si el movimiento no existe |
| `estaResuelto(estado)` | `true` si está resuelto (en cualquier orientación) |
| `generarScramble(rng)` | lista de movimientos (strings en notación WCA) |
| `invertirMovimiento(mov)` | inverso de un movimiento |
| `infoMovimiento(mov)` | `{eje, clave}` para detectar redundancias |
| `renderizar(estado, {editable, editables, seleccion})` | SVG (string); las pegatinas editables llevan `class="pegatina" data-i="i"`; `seleccion` = primer toque de una herramienta de dos toques |

Opcional (según `capacidades`):

| Método | Qué es |
|---|---|
| `validar(estado)` | `{ valido, errores: [mensajes en lenguaje claro] }` |
| `inicializar()` | genera las tablas (idempotente); devuelve `{ms}` |
| `estaInicializado()` | si las tablas ya están |
| `resolver(estado, opciones)` | `{ ok, movimientos, ms }` o `{ ok: false, errores }` |
| `pegatinasEditables()` | índices que el editor deja pintar |
| `pintar(estado, i, color)` | estado con la pegatina `i` pintada (por defecto: array) |
| `buscarRedundancia(movs)` | `null` o descripción del problema (por defecto usa `infoMovimiento`) |
| `parsear(texto)`, `formatear(movs)` | texto ↔ lista (por defecto separado por espacios) |
| `clonar(estado)` | copia independiente (por defecto: `slice()` de un array o copia JSON) |
| `pegatinasEditables(estado)` | puede depender del estado (Square-1); sin estado, del resuelto |
| `herramientas`, `usarHerramienta(estado, id, indices, {color})` | herramientas del editor `{id, nombre, icono, toques, usaColor, titulo}` (1 o 2 toques; `color` = último color elegido); lanza un `Error` con un mensaje claro si no se puede |
| `herramientaInicial`, `indicesInmediatos` | herramienta elegida al empezar; índices que con una herramienta se aplican al momento (con `pintar`) |
| `accionesEditor`, `aplicarAccion(estado, id, {color})` | botones extra del editor `{id, etiqueta, titulo}` (p. ej. girar una capa) |
| `vistasEditor` | `[{id, nombre}]`: vistas del editor (la primera es la de por defecto); `renderizar` recibe `{vista}` (NxN: red completa o una cara ampliada) |
| `resolver(...).fases` | `[{nombre, inicio, fin}]`: tramos de la solución (la interfaz los muestra en la reproducción) |
| `buscarRedundanciaSolucion(movs)` | redundancias en una solución (por defecto, la regla de los scrambles; NxN: tramos que se pueden escribir con menos movimientos) |
| `estadoVistaScramble(estado)` | estado que muestra la vista previa del scramble y que carga *Cargar scramble actual* (Megaminx: el mismo, girado entero a la orientación de referencia, porque los movimientos Pochmann giran casi todo el puzzle) |
| `notaScramble(movs)` | texto bajo la vista previa (Megaminx: cómo sujetar el puzzle al terminar para que coincida con la imagen) |
| `leyendaNotacion()` | `{svg, texto}`: leyenda de la notación de las soluciones (Megaminx); la interfaz la muestra en un desplegable |
| `renderizar(estado, {etiquetas})` | la interfaz pide `etiquetas: true` mientras hay una solución (Megaminx: letra de cada cara en su centro) |
| `resolver(...).fases[].grupo` | clase de color de la fase (`f-<grupo>`); si no hay, se usa el nombre |
| `vista3D(estado)`, `giro3D(estado, mov)`, `reorientar3D(estado)` | geometría 3D y giros para la vista 3D (ver "Vista 3D" más abajo) |
| `aplicarSecuencia`, `invertir` | se rellenan automáticamente |
| `tipoScramble`, `descripcion`, `avisoInicializacion`, `describirLongitud(movs)` | textos para la interfaz |
| `metodosAprender`, `aprender(estado, metodo)` | modo aprender: `[{id, nombre, descripcion}]` y la solución por ese método humano (ver "Modo aprender"); si el estado no es válido, `{ ok: false, errores }` |
| `costeScramble` | ms aproximados del primer scramble (las tablas que necesita generarScramble; 0 en los de movimientos aleatorios): ordena las precargas |

Estas dos tablas están, como tipos, en `src/core/tipos.d.ts` (`DefinicionPuzzle<E>` y `Puzzle<E>`; ver "Tipos"). En los tipos `capacidades` es obligatorio (todos los puzzles lo dan), aunque en ejecución `definirPuzzle` lo rellena si falta.

## Cómo añadir un puzzle

Pasos y notas de cada familia (cortes planos, Square-1, NxN, cuboides, Super Floppy, Clover, shape mods…): [docs/arquitectura/anadir-un-puzzle.md](docs/arquitectura/anadir-un-puzzle.md). Resumen operativo: skill `puzzle-nuevo` (`.claude/skills/puzzle-nuevo/SKILL.md`).

## Tipos

El código sigue siendo JavaScript (módulos ES que Node y esbuild ejecutan tal cual). TypeScript 7 solo
**comprueba**: `npm run tipos` = `tsc --noEmit` (≈ 0,4 s), dentro de `test:humo` y como paso de la
Action de tests. No genera nada ni cambia el bundle (esbuild recibe un tsconfig vacío, ver
`scripts/construir.mjs`).

- **Dónde están**: los contratos, en `src/core/tipos.d.ts` (un solo sitio): `DefinicionPuzzle<E>` / `Puzzle<E>`
  (la interfaz común, con el estado como tipo genérico `E`; `EstadoPegatinas = number[]` en casi todos),
  `ResultadoResolver` y `Fase`, `Herramienta`/`AccionEditor`/`OpcionesRender`, la vista 3D (`Vista3D`,
  `Geometria3D`, `Pegatina3D`, `ParteGiro3D`), el modo aprender (`ResultadoAprender`, `EtapaGuion`,
  `BloqueGuion`, `Guion<E>`), los bloqueos (`SoporteBloqueos<E>`, `DefinicionBloqueos`, `InfoBloqueos`,
  `PuzzleVendado<E>`), el registro y las secciones (`Categoria`, `PuzzleRegistrado`, `Seccion`, `Ruta`) y los
  mensajes con el Worker (`Peticion`, `RespuestasPorOperacion`, `MensajeAlWorker`, `MensajeDelWorker`). Los
  tipos internos de un módulo (numéricos, mínimos) van en ese módulo con `@typedef` (`EstadoOrbita` y
  `Buscador` en `piezas.js`; `ModeloBloqueos`, `Analisis`… en `bloqueos.js`).
- **Qué se comprueba**: solo los ficheros que empiezan con `// @ts-check` (`tsconfig.json`: `allowJs`,
  `checkJs: false`, `strict`). Hoy: `core/puzzle.js`, `core/piezas.js`, `core/modelo3d.js`, `core/bloqueos.js`,
  `aprender/guion.js`, `puzzles/index.js`, `app/servicio.js`, `app/secciones.js` y los puzzles `skewb.js`,
  `pyraminx.js`, `cubo2.js` y los cuatro módulos del FTO; desde la noche 14, también `core/colocar.js`,
  `puzzles/nxn-colocar.js` y `app/colocar-ui.js`; desde la noche 15, `puzzles/cuboide.js` (los otros tres módulos de los
  cuboides son numéricos y no se comprueban; `cuboide.js` los usa como `any`). Los demás se leen para conocer sus tipos, pero no dan errores.
- **Cómo se usan desde JavaScript**: `/** @import { Puzzle, EstadoPegatinas } from '../core/tipos.js' */` y
  comentarios `@param`, `@returns`, `@type`, `@typedef`. Un cast es `/** @type {X} */ (expresión)`: los
  paréntesis no cambian nada al ejecutar. **Nunca** se cambia código para contentar al comprobador (ni
  variables nuevas ni desestructuraciones distintas): el bundle minificado tiene que salir idéntico.
- **Lo que comprueba `definirPuzzle`**: su parámetro es `DefinicionPuzzle<E> & X`, con `E` deducido de
  `estadoResuelto()` y `X` = los campos propios del puzzle (geo, modelo…), que se permiten y se conservan en
  el resultado. Si falta un obligatorio sale `Property 'estaResuelto' is missing … required in type
  'DefinicionPuzzle<…>'`. Las funciones que devuelven un resultado de la interfaz se anotan
  (`@returns {ResultadoResolver}`), así un campo mal escrito da `'fasses' does not exist in type 'ResolverOk'.
  Did you mean to write 'fases'?`. Un nombre mal escrito de un campo **opcional** de la definición
  (`metodosAprendr`) no se detecta: cae en `X`. Lo detecta `tests/registro.test.mjs` (noche 12): cada campo de cada
  puzzle del registro tiene que estar en `DefinicionPuzzle`/`Puzzle` (los lee de este fichero) o en la lista de
  campos propios permitidos de ese puzzle (`EXTRAS`). Un puzzle nuevo con campos propios los añade ahí.

**Cómo añadir un puzzle tipado** (lo que se hizo con el Skewb, el Pyraminx y el 2x2):
1. `// @ts-check` en la primera línea y, debajo de los imports,
   `/** @import { EstadoPegatinas, ResultadoResolver, Rng, Movimiento } from '../core/tipos.js' */`
   (y `EstadoOrbita`, `Buscador` de `../core/piezas.js` si los usa).
2. Fijar el estado: `estadoResuelto: () => /** @type {EstadoPegatinas} */ (geo.resuelto.slice())`. Sin esto,
   un estado que viene de un módulo sin tipar (`geopuzzle.js`, `nxn.js`) sería `any` y no se comprobaría nada.
3. `@param`/`@returns` en las funciones de fuera del literal (`analizar`, `resolver`, `generarScramble`…):
   `analizar` con su resultado como unión (`{ valido: false, … } | { valido: true, …, piezas }`) para que
   `if (!a.valido)` estreche el tipo.
4. Las tablas que son `null` hasta `inicializar()` se declaran sin `null` con un cast explicado en un
   comentario (el tipo no puede seguir esa invariante entre funciones).
5. Si el modo aprender lo hace una fábrica de `src/aprender/`, poner `@returns {ResultadoAprender}` en la
   función que devuelve (aunque ese fichero aún no tenga `@ts-check`, el tipo declarado se usa).
6. `npm run tipos`, y que el bundle no cambie: `npm run build` y comparar `dist/index.html` con el de antes.

## Vista 3D

La vista 3D es genérica: no sabe de ningún puzzle. Cada puzzle describe su geometría y sus
giros con dos métodos de la interfaz común (`src/core/modelo3d.js` explica el formato):

| Método | Devuelve |
|---|---|
| `vista3D(estado)` | `{ geometria, colores }`. `geometria = { pegatinas, radio, camara }`; cada pegatina es `{ puntos, normal, centro, indice, pieza }`: polígono convexo 3D (la pegatina entera; la vista la encoge y pone el cuerpo negro detrás), normal hacia fuera, `indice` = el índice que entienden `pintar` / `usarHerramienta` (o `null` si no se edita) y `pieza` = clave de su pieza. `camara = { desde, arriba }`: desde dónde se mira en la orientación de referencia. `colores[k]` = color (índice de la paleta, −1 sin pintar) de la pegatina k. Si la forma no cambia, la geometría es siempre el mismo objeto (la vista solo cambia colores). |
| `giro3D(estado, mov)` | `[{ eje, angulo, pegatinas }]`: partes que giran a la vez (radianes, regla de la mano derecha; `pegatinas` = índices en la geometría de `vista3D(estado)`). Una parte en casi todo; dos en el `(x,y)` del Square-1. Opcional `centro` (sesión «Siamese Cubes»): el eje pasa por ese punto en vez del origen (cada cubo de un Siamese gira alrededor de su centro). |
| `reorientar3D(estado)` (opcional) | `{ partes, estado }`: giro del puzzle entero que lleva a la orientación de referencia (Megaminx: al final del scramble, para llegar a la vista previa). |

**La regla** (la comprueban los tests, `comprobarGiro3D`): si se giran las pegatinas de
`giro3D(e, m)` su ángulo completo, cada posición queda con el color que da
`vista3D(aplicarMovimiento(e, m))`. Por eso la animación nunca "salta": al acabar cada giro, la
vista enseña el estado siguiente del modelo y es exactamente lo que ya se veía.

Cómo lo da cada puzzle:
- **Puzzles de pegatinas con geometría fija** (todos menos el Square-1): `modelo3DPegatinas({ poligonos, normales, giro, cortes, camara })`. Las piezas salen solas de los planos de corte (misma pieza = mismo lado de todos los cortes).
  - NxN: `modelo3DNxN(N)` en `nxn.js` (cuadrados de lado 2/N; un giro rota las capas que mueve su permutación).
  - Pyraminx, Skewb, Megaminx: `modelo3DGeo(geo, camara)` en `geopuzzle.js`, a partir de los mismos polígonos, giros (eje, ángulo, umbral) y cortes con los que el motor geométrico calcula las permutaciones. `geo.rotaciones3D()` da las rotaciones del puzzle entero con su eje y ángulo (Megaminx: `reorientar3D`).
- **Square-1** (`square1.js`): la geometría depende del estado (forma de las capas y capa del medio volteada), así que `vista3D` la construye en cada estado: cuñas de 30° por casilla en el mismo sitio que en el dibujo 2D, la capa del medio con el corte según la Regulación 12c1. `giro3D` da dos partes en `(x,y)` (capa de arriba y de abajo alrededor del eje vertical) y una en `/` (la mitad de las casillas 0..5 y la mitad derecha del medio, 180° alrededor del eje perpendicular al corte).

Piezas de la app:
- `src/app/escena3d.js` (sin WebGL; la usan los tests): triángulos (cuerpo negro + pegatina encogida y algo elevada), colores, giro en curso (`giro(partes, fracción)`), resaltado, `foto()` (centros y colores de lo que se ve) y `elegir(origen, dir)` (pegatina que corta un rayo, también con una capa a medio girar).
- `src/app/vista3d.js`: WebGL 1 con un solo shader; el giro en curso son dos matrices uniformes (cada vértice dice si es de la parte 1, de la 2 o fijo), así que animar no reescribe buffers. Se dibuja solo cuando algo cambia (animación, arrastre, nuevo estado). Arrastrar gira el puzzle (ratón o dedo); tocar sin arrastrar elige pegatina. Si no hay WebGL (o se pierde el contexto), la app usa la vista 2D.
- `src/app/reproductor.js`: lo usan el scramble (vista previa) y la solución (editor). En 3D anima cada paso (velocidad ×1…×8, pausa, paso atrás animado, ir a cualquier paso); en 2D cambia al momento.

**Resaltar piezas** (para el modo aprender): `vista.resaltar(indicesDeLaGeometria, 'brillo' | 'transparencia')`, `vista.resaltarPiezas(clavesDePieza, modo)` y `vista.resaltar(null)` para quitarlo; `pegatinasDePiezas(geometria, claves)` (en `modelo3d.js`) da las pegatinas de unas piezas. Desde la consola o desde otro módulo: `window.cuboSolver.vista3D('previa' | 'editor')` y `cuboSolver.resaltarPiezas('editor', claves, modo)`.

Para un puzzle nuevo: si es de cortes planos, `...modelo3DGeo(geo, camara)` y ya está; si no, `vista3D` y `giro3D` a mano, y el test `tests/vista3d.test.mjs` dice si la animación coincide con el modelo.

## Modo aprender

Un puzzle con `metodosAprender` y `aprender(estado, metodo)` tiene, además de la solución por
ordenador, soluciones por métodos humanos. `aprender` devuelve un **guion** (`src/aprender/guion.js`):

```
{ ok, metodo, movimientos, giros, fases,
  etapas: [{ nombre, objetivo, grupo, inicio, fin,
             bloques: [{ inicio, fin, texto, algoritmo, piezas }] }] }
```
- `movimientos` incluye las rotaciones del cubo entero (`x`, `y`, `z`, que el NxN entiende desde la noche 8); `giros` = los que no son rotaciones.
- Cada etapa tiene un objetivo en texto; cada bloque, lo que consigue, el nombre del algoritmo (si es uno conocido) y `piezas`: las pegatinas de las piezas en las que se trabaja **al empezar el bloque**. La interfaz las sigue movimiento a movimiento aplicando los movimientos a un "estado" con el índice de cada pegatina, y las resalta en la vista 3D (`resaltar`) o en el dibujo 2D (clase `resaltada`). Funciona en cualquier puzzle cuyo estado sea un array de pegatinas.
- `fases` (las etapas con movimientos) alimenta la barra de fases de siempre.

Cómo se construyen las soluciones:
- **Tramos de búsqueda** (cruz, parejas de F2L, cara del Ortega): IDA* sobre las piezas que importan (cada pieza se sigue por una pegatina: su casilla dice a la vez posición y orientación), con tablas exactas de 1–3 piezas que se generan la primera vez, y el conjunto de giros que usaría una persona (F2L: primero solo R y U; con F si sale más corto).
- **Recetas** (método de principiantes): lo que haría una persona, paso a paso (girar el cubo para tener el hueco delante a la derecha, poner la esquina encima, repetir R U R' U' hasta que baje bien…).
- **Algoritmos** (última capa, PBL, paridades, emparejar aristas): búsqueda de coste uniforme sobre combinaciones de "macros" (ajustes de una capa y algoritmos con nombre) que cumplan el objetivo. Los textos de cada caso (cuántas aristas orientadas, qué intercambia una PLL…) se calculan del estado.
- **4x4**: centros y aristas de pieza en pieza con macros humanas (giros de cara, Uw/Dw, conmutadores como `Rw U Rw'`, `Uw' R U R' F R' F' R Uw`) sobre una proyección del estado (solo centros o solo aristas, cada macro convertida en permutación); los cuatro últimos centros con dos tablas exactas (2¹⁶ estados) en el subgrupo F, R, B, L, Uw, Dw, que no toca los centros de arriba y abajo. Después, las etapas del 3x3 sobre un **3x3 virtual** (esquinas, una pieza de cada arista y un centro) a través de un guion intermedio que traduce los movimientos (`Rw` del 3x3 → `3Rw`) y las piezas; las paridades OLL y PLL se detectan en el 3x3 virtual (aristas volteadas impares; paridad distinta de esquinas y aristas) y se arreglan con sus algoritmos entre etapas.
- **5x5**: centros en seis partes (X y cruz de cada centro; los dos primeros con una búsqueda exacta sobre las casillas de sus cuatro piezas, los cuatro últimos con dos tablas de 2¹⁶ como el 4x4; la cruz necesita conmutadores [capa interior, capa del medio] porque, con la X hecha, las piezas en cruz opuestas viajan juntas), aristas de tres piezas trabajando siempre en la de la izquierda hasta completarla (slice–flip–slice) con la paridad de aristas del 5x5, y el 3x3 virtual como en el 4x4 (en N impar no hay paridades de 3x3).
- **Pyraminx, Skewb y Square-1** (`metodos-pyraminx.js`, `metodos-skewb.js`, `metodos-square1.js`): cada puzzle pasa sus piezas (validador, modelo de piezas, tablas del solver) a una fábrica `crearAprender…`, que devuelve `aprender(estado)`. Trabajan con los colores normalizados del validador (cualquier orientación) y escriben los textos con los colores reales. En el Square-1 el estado no es una lista de pegatinas: los bloques no llevan `piezas` y la interfaz no resalta nada.
- Cada método comprueba al final de cada etapa su objetivo (`objetivos-cubo.js` o comprobaciones propias); los tests lo comprueban otra vez aplicando la solución movimiento a movimiento, con comprobaciones independientes del método (`tests/aprender.test.mjs`).
- **Números de las OLL**: `tests/oll-numeros.test.mjs` contiene dos referencias de la comunidad y comprueba que cada algoritmo con número resuelve el caso de ese número (el caso se calcula sobre el cubo).

Para añadir un método: una función que reciba el estado, cree un guion con `crearGuion`, añada etapas y bloques, y devuelva `g.resultado(id)`; en el puzzle, `metodosAprender` y `aprender`. La interfaz y el Worker (`op: 'aprender'`) no necesitan cambios.

## Bloqueos (puzzles vendados)

Modelo genérico de bloqueos, validación, geometrías, solver, análisis y su interfaz: [docs/arquitectura/bloqueos.md](docs/arquitectura/bloqueos.md).

## Colocar piezas (noche 14)

Introducir el estado de un puzzle físico colocando piezas y bloques (en lugar de pintar pegatinas). Tres capas:

1. **El puzzle** da `colocarPiezas: { generadores, nombreTipo? }` (`ColocarPiezas` en `tipos.d.ts`): los giros
   que generan el grupo y, si quiere, el nombre (plural, singular) del tipo de una pieza por sus pegatinas.
   Lo tienen el 2x2–7x7 (`colocarNxN(N)` en `nxn-colocar.js`, que también usan los vendados 4x4/5x5), el
   Pyraminx, el Skewb, el Megaminx y el FTO. El Square-1 no (sin huecos fijos): la interfaz no ofrece el modo.
2. **`src/core/colocar.js`** (sin DOM, genérico):
   - `crearModeloColocar(puzzle, { bloques, rotaciones })`: piezas = pegatinas de cada pieza de
     `vista3D(resuelto)`; hueco k = casa de la pieza k; para cada pieza, la **órbita de su tupla** con los
     generadores (`opciones(pieza, hueco)` = tuplas con las que cabe ahí); tipos (piezas con las mismas casas;
     `fija` si solo tienen la suya); **grupos** de la bandeja (sueltas del mismo tipo y colores); bloques con sus
     colocaciones rígidas (rotaciones del soporte de bloqueos en las que cada pieza cae en su órbita). Puzzle
     sin bloques: el de debajo (`baseDe(p)`), para que los giros no se comprueben contra los bloques.
   - `crearSesionColocar(modelo)`: lo colocado y las acciones (`colocar`, `girar`, `colocarBloque`,
     `girarBloque`, `siguientePosicion`, `quitar`, `deshacer`, `vaciar`, `autoRellenar`, `candidatos`,
     `faltan`, `estado()` —del tipo del puzzle: colores o identidades, −1 vacío—, `colores()`,
     `bloqueEnPosicion()`). Los errores se lanzan con el mensaje para el usuario. Los tests de ida y vuelta
     usan estas mismas acciones.
3. **`src/app/colocar-ui.js`**: `abrirColocar(document, { puzzle, base, bloques, rotaciones, validar, alAplicar, … })`
   crea la capa a pantalla completa (`#colocar`, `role="dialog"`), dibuja con `puzzle.renderizar` /
   `puzzle.vista3D` del puzzle ACTIVO (el vendado dibuja unidos los bloques con `bloqueEnPosicion`), traduce
   toques en acciones y pide `validar` al Worker cuando está todo. `main.js` (`abrirEditorColocar`) le da el
   validador (`motor.pedir('validar', …, { opciones: { elegirIguales: true } })`) y, al aplicar, pone el estado
   en el editor (con `recordar()` para *Deshacer*). `window.cuboSolver.colocar()` devuelve el editor abierto
   (sus acciones, la sesión y el modelo) para los tests y las comprobaciones en Chromium.

**Validación**: la de siempre (`validar` del puzzle o del envoltorio de bloqueos; tres resultados). Opción nueva
`OpcionesValidar.elegirIguales` (solo la usan los vendados con piezas iguales): si el estado no está en el grupo
tal cual, se buscan las identidades de los centros sueltos que lo hacen alcanzable (`elegirIguales` en
`puzzleConBloqueos`, con la cadena de Schreier–Sims de la fase 2 y su prefijo) y se devuelven en
`Validacion.estado`; `servicio.js` lo pasa a la interfaz. Método y demostración en DECISIONES.md (noche 14).

## Interfaz: secciones, navegación y temas (noche 11)

```
#/                    portada: titular, una tarjeta por sección (SECCIONES), «Cómo funciona»
#/como-funciona       portada con el foco en «Cómo funciona» (igual #/puzzles y #/funciones, sesión «portada nueva»)
#/wca[/<id>]          WCA Puzzles: la herramienta con el selector (puzzles con categoria 'wca' + PUZZLES_PRONTO bloqueados)
#/cuboids[/<id>]      Cuboids (noche 15): igual, con la categoria 'cuboids' (secciones de catálogo: CATALOGOS en secciones.js)
#/shapemods[/<id>]    Shape Mods (noche 16): igual, con la categoria 'shapemods'
#/others[/<id>]       Others (noche 19): igual, con la categoria 'others' (Clover Cube)
#/siameses[/<id>]     Siamese Cubes (sesión «Siamese Cubes»): igual, con la categoria 'siamese' (Siamese 3 y Siamese 6)
#/bandaged[?puzzle=4x4|5x5][&bloqueos=…|&firma=…]   Bandaged Cubes: 3x3 (por defecto), 4x4 o 5x5 con «Tus bloques»
#/tutorials[/<id>]    Tutorials (sesión «Tutorials»): índice o un tutorial (básicos de los WCA y consejos)
#/<catálogo>/<id>?caso=<movs>                      (desde un tutorial) carga el caso en el editor
#/<catálogo>/<id>?aprender=<método>&etapa=<nombre>  (desde un tutorial) modo aprender en esa etapa
#/<bloqueada o desconocida>  -> #/ (replaceState)
#bloqueos=… #firma=… ?bloqueos=… ?firma=…  (enlaces antiguos) -> #/bandaged?…
```

- **`secciones.js`**: `SECCIONES = [{ id, nombre, descripcion, descripcionCorta?, estado: 'disponible' | 'bloqueada', estilo? }]` (los nombres en inglés, como en la comunidad; `INTRO_SECCION` tiene el texto en español de cada herramienta). `leerRuta(hash, search)` devuelve `{ seccion, puzzle?, consulta?, ancla?, redirigir?, antigua? }` y `hashDe(ruta)` lo contrario; no tocan el DOM (los prueba `tests/diseno.test.mjs`). **Para añadir una sección**: una línea en `SECCIONES` (bloqueada sale ya en la portada como «Próximamente»); para abrirla, `estado: 'disponible'`. Si es de **catálogo** (un selector con los puzzles del registro de su `categoria`, como WCA Puzzles y Cuboids), basta con añadir su id a `CATALOGOS` y la categoría a `Categoria` (`tipos.d.ts`): `main.js` ya la trata (selector, `#/<id>/<puzzle>`, último puzzle guardado en `cubo-solver:puzzle:<id>`); si no, decir en `main.js` qué hace `aplicarRuta` con ella.
- **`main.js`**: `aplicarRuta()` (al cargar y en cada `hashchange`) muestra `#portada` o `#herramienta`, pone el título y la introducción de la sección y elige el puzzle (`seleccionar`, síncrona como siempre). `st.seccion` decide dos cosas: el selector (`pintarSelector`: los puzzles de la categoría en las secciones de catálogo; 3x3/4x4/5x5 en Bandaged) y los bloques (`puzzleActivo` solo envuelve el 3x3 con `puzzleConBloqueos` en Bandaged; el panel de bloques recibe `base() = null` fuera de Bandaged y se oculta). Los cambios de URL que no son una navegación del usuario (elegir un chip, aplicar bloques, normalizar un enlace antiguo) usan `history.replaceState`, que no dispara `hashchange`.
- La herramienta es un solo DOM para las dos secciones (mismos ids que antes). El orden de los paneles lo pone `ordenarPaneles(seccion)` (main.js, en `aplicarRuta`) moviendo los nodos, para que DOM, tabulador y vista coincidan: WCA Puzzles `#paneles > #paneles-par(Scramble, Resolver) + Tus bloques (oculto)`, con `.paneles-par { display: contents }` (maqueta de siempre); Bandaged Cubes `#paneles > #paneles-par(Tus bloques, Resolver) + Scramble`, una columna hasta 999 px y desde 1000 px Tus bloques | Resolver con el Scramble debajo a todo el ancho. En escritorio el Resolver es sticky si cabe en la ventana (clase `.cabe`, `vigilarResolverFijo`). Ver DECISIONES.md («Sesión orden de Bandaged Cubes»).
- **Temas** (`tema.js` + `tailwind.css`): `data-theme="dark" | "light"` en `<html>`; el oscuro es el de por defecto (sin mirar `prefers-color-scheme`). Desde la sesión «herramientas con el estilo nuevo», los colores con significado son tokens del `@theme` de `tailwind.css` (`--color-fondo`, `--color-superficie`, `--color-realce`, `--color-linea`, `--color-borde`, `--color-tinta`, `--color-tenue`, `--color-acento`, `--color-acento-tinta`, `--color-acento-hover`, `--color-acento-texto`, `--color-acento-suave`, `--color-error(-suave)`, `--color-ok(-suave)`, `--color-aviso`, `--color-lienzo` (fondo de las vistas 2D/3D), `--color-raya-1/2`): cada uno es `var()` de un color de la paleta (ink/paper/cube y unos tonos de estado, en oklch), y el bloque `:root[data-theme="light"]` de `tailwind.css` solo elige otros. Se usan como clases (`bg-superficie`, `text-tenue`…: sin `dark:`) y como variables en `estilos.css`, que no define colores (solo `--contorno`, contorno fino de los dibujos en oscuro). El test de contraste resuelve cada par en los dos temas: un color nuevo de texto o de fondo debe añadirse a su lista de pares.
- **Fuentes**: `--font-display` (Space Grotesk 700, todos los títulos desde la sesión «herramientas con el estilo nuevo»; Bricolage Grotesque ya no se incrusta), `--font-texto` (Inter), `--font-mono` (JetBrains Mono 500, notación, chips de puzzle y etiquetas), del `@theme`, incrustadas como `@font-face` en base64 por `build.mjs` (marcador `/*FUENTES*/` de la plantilla), con pilas del sistema detrás. La app no hace ninguna petición de red.
- `window.cuboSolver.estado()` incluye `seccion`, `tema` y `bloqueos` (número de bloques del puzzle activo).

## Tutoriales (sesión «Tutorials», 16–17/12/2026)
- **`src/tutoriales/`** es un bundle aparte (`entrada.js` → `globalThis.cuboTutoriales = { mostrar }`): en un solo HTML
  va como `<script type="text/plain" id="codigo-tutoriales">` y en Pages como `tutoriales-<hash>.js` (`data-src`).
  `main.js` lo carga solo al entrar en `#/tutorials` (`cargarTutoriales`, espera a `DOMContentLoaded`) y llama a
  `mostrar(contenedor, id, api)` con `api.cargarPuzzle` (perezoso: el índice no construye puzzles).
- Datos: `cubos.js` (2x2, 3x3), `grandes.js` (4x4–7x7), `wca.js` (Pyraminx, Skewb, Square-1, Megaminx),
  `consejos.js` (vendados, cuboides, shape mods, Clover) e `indice.js` (`TUTORIALES`, `tutorial(id)`). Tipos en
  `tipos.d.ts`: `Tutorial { id, nombre, tipo: 'basico'|'consejos', puzzle, herramienta, resumen, vista?, notacion?,
  partes: [{ titulo, texto?, etapas: [{ titulo, texto, algoritmos?, tabla?, practicar? }] }], fuentes }` y
  `AlgoritmoTutorial { nombre, alg, texto, efecto, inicio?, puzzle? }` (`efecto.piezas`: las piezas que cambian, exactas;
  `efecto.bloqueAlReves`: los bloques acaban en su sitio, al revés). Los algoritmos salen de
  `src/aprender/algoritmos.js` (una sola fuente con el modo aprender).
- `ui.js` pinta el índice (tarjetas por sección) y cada tutorial: notación con un dibujo 2D por giro, etapas numeradas,
  tarjetas de algoritmo (JetBrains Mono, movimientos sin partir) con «Ver en el puzzle» (reproductor 2D en la tarjeta),
  «Abrir en la herramienta» (`?caso=`) y «Practicar en el modo aprender» (`?aprender=&etapa=`), tablas plegables
  (`<details>`) para las 57 OLL y las 21 PLL, y las fuentes al pie.
- Herramientas: `#enlace-tutorial` («Tutorial del X →» / «Consejos para resolverlo →», `tutorialDe(seccion, puzzle)`).
  La consulta `?caso`/`?aprender` la aplica `aplicarPendienteRuta` cuando el puzzle está elegido; «Practicar» espera al
  scramble (`practicarSiToca`), resuelve con el método y salta a la etapa (`resolverAprendiendo`).
- Tests: `tests/tutoriales.test.mjs` (cada algoritmo contra el modelo con `tests/tutoriales-efecto.mjs`; secuencias de
  los textos; etapas de «Practicar»; el comprobador detecta efectos falsos), `tests/app.test.mjs` (navegación) y
  `scripts/comprobar-tutoriales.py` (Chromium, 360/768/1280, oscuro y claro).
- Vendados (sesión «conmutadores de vendados», 18/12/2026): la `api` lleva también `conBloqueos(p, bloques)`
  (`puzzleConBloqueos`, que ya está en el script de la app; el de los tutoriales no lo trae). Un algoritmo con
  `efecto.bloques` se reproduce con los estados del 3x3 y se dibuja con el 3x3 con esos bloques (piezas unidas, como en
  Bandaged Cubes). Su «Abrir en la herramienta» es `#/bandaged?bloqueos=<claveBloqueos>&caso=<movimientos>`
  (`hashVendado` en `ui.js`); la ruta de Bandaged Cubes lee `?caso=` con `leerPendienteRuta` como las demás
  herramientas y `aplicarPendienteRuta` lo pone en el editor del puzzle con esos bloques.
- Diagramas (sesión «diagramas de los algoritmos», 20/12/2026; el Square-1, con el suyo propio en `diagrama-square1.js`, sesión «anclas y diagramas del Square-1»): `diagrama.js` — `crearDiagramas(p)` (una vez por
  puzzle; `null` si el estado no es una lista de pegatinas: Square-1, Axis), `calcular(alg, { base, inicio, forzarRed })`
  → `{ vista: 'cenital'|'red', colores, afectadas, ciclos, flechas, marcas, descripcion }` y `svgDiagrama(D, datos,
  { paleta, dibujo, giro })`. `ui.js` pone un botón `.diagrama` (`htmlDiagrama`, también en «Con tu cubo» por la API)
  junto a cada algoritmo, lo dibuja al verse (`IntersectionObserver`), lo amplía al tocarlo y gira los cenitales
  («Girar la vista»). Colores: `--color-diagrama-gris/-flecha/-halo` del `@theme`; los del puzzle, `api.paleta(p)`.
  Tests: `tests/diagramas.test.mjs` (área `tutoriales`); Chromium: `scripts/comprobar-diagramas.py`.

## Interfaz: portada, cabecera y pie con Tailwind (sesión «portada nueva», 14/12/2026)
- **Dos hojas de estilo**: `estilos.css` (las herramientas, sin cambios de aspecto) y `tailwind.css` (Tailwind CSS v4,
  solo en compilación: `construirTailwind` en `scripts/construir.mjs`, incrustado por `build.mjs` tras `estilos.css`).
  Tailwind solo se aplica dentro de `.tw` (cabecera `header.cabecera`, portada `#portada`, pie `footer.pie`): sin
  preflight global, con un reinicio mínimo en `.tw`, utilidades **sin capa** y el tema en `@layer theme`. Clases
  siempre enteras en `plantilla.html` y `portada.js` (los `@source`).
- **Tokens**: un solo `@theme static` en `tailwind.css` (ink/paper, `cube-*`, `acento-claro`, fuentes, radios,
  sombra, animaciones, `container-app`); `estilos.css` toma de ahí `--f-texto` y `--f-mono`. Variantes propias:
  `dark:` (todo lo que no sea `data-theme="light"`) y `portada:` (dentro de `[data-seccion="portada"]`). Utilidades
  propias: `contenedor` (1200 px y los márgenes de las herramientas), `stagger-*`, `sombra-cubo` y `diferido` (`content-visibility: auto` en las partes de la portada bajo la primera pantalla).
- **Maquetación**: `.app` es una columna a todo el ancho (cabecera, `main`, pie); el ancho y los márgenes que tenía
  los tiene `.seccion-herramienta`. La cabecera es fija al bajar solo en la portada.
- **`portada.js`**: `htmlTarjetas({ secciones, registro, pronto, bandaged, hashDe })` → el HTML de las tarjetas
  (disponibles: `article[data-seccion]` con su `a.tarjeta-seccion`; bloqueadas: `li.tarjeta-bloqueada` sin nada
  enfocable), `ESTILO_TARJETA` (color y dibujo por sección; neutro para una sección nueva), `puzzlesDeSeccion`,
  `etiquetaHeroe` y `scrambleDeEjemplo(rng)`. `main.js` (`pintarPortada`) lo vuelca en `#secciones-disponibles` y
  `#secciones-bloqueadas` (`display: contents` dentro de la rejilla), `#portada-etiqueta` y `#portada-scramble`.
- **Rutas de la portada**: `ANCLAS_PORTADA` (`#/puzzles`, `#/funciones`, `#/como-funciona`) → `{ seccion:
  'portada', ancla }`; `aplicarRuta` la sube (con `scroll-margin` bajo la cabecera; suave salvo «reducir
  movimiento») y le da el foco. Un clic en un enlace a la ruta actual la vuelve a aplicar.
- **Nombres y rutas en español** (sesión «botones de las secciones y nombres en español»): cada sección de
  `SECCIONES` puede dar `ruta` (lo que va en la URL: `cuboides`, `otros`, `tutoriales`) y `rutasAntiguas`
  (`cuboids`, `others`, `tutorials`). `hashDe` escribe siempre la ruta (`rutaDe(id)`); `leerRuta` acepta las dos y,
  con una antigua, devuelve `rutaAntigua: true`, y `aplicarRuta` reescribe la URL con `hashDe(r)` (sin entrada nueva
  en el historial), conservando subruta y parámetros. Los ids internos (`cuboids`, `others`, `tutorials`, la
  `categoria` del registro, `data-seccion`) no cambian. El botón de cada tarjeta de la portada es `BOTON_SECCION`
  (el mismo para todas; la tarjeta solo elige el margen; blanco al 70 %, 90 % con el ratón, opaco al pulsar, foco
  casi negro). Cada tarjeta tiene su color (WCA azul, Bandaged naranja, Shape Mods verde, Cuboides rojo, Otros
  amarillo, Tutoriales `morado`), igual en los dos temas. `tests/textos-visibles.mjs` saca las cadenas de prosa de
  `src/` (sin comentarios), el texto de `plantilla.html` y la cabecera de `scripts/build.mjs`, y
  `tests/diseno.test.mjs` exige que ninguna diga «vendado/a/os/as» ni Tutorials / Cuboids / Others.
- Fuentes: Space Grotesk 700 (títulos de la portada, la cabecera y el pie; desde la sesión «herramientas con el estilo
  nuevo», también los de las herramientas, y Bricolage se quita) se suma a Inter y JetBrains Mono.
- Lo comprueban: `tests/diseno.test.mjs` (rutas, contraste de los colores de Tailwind en oklch, que cada color de
  texto tenga su par, tarjetas a partir de los datos, scramble), `tests/app.test.mjs` (portada, anclas, cabecera y
  pie compartidos) y, en Chromium, `scripts/comprobar-diseno.py` y `scripts/comparar-secciones.py` (el contenido de
  cada herramienta, igual píxel a píxel antes y después).

## Interfaz: herramientas con Tailwind (sesión «herramientas con el estilo nuevo», 14–15/12/2026)
- Las herramientas (WCA Puzzles, Bandaged Cubes, Cuboids, Shape Mods: un solo DOM) usan las clases de Tailwind con
  los colores con significado. Los componentes que también crea el código están en **`src/app/clases.js`** como
  cadenas enteras: `BOTON`, `BOTON_PRINCIPAL`, `BOTON_PEQUENO`, `BOTON_ICONO(_PRINCIPAL)`, `BOTON_VELOCIDAD`,
  `BOTON_TEXTO`, `CHIP`, `PUNTO`, `CHIP_PRONTO`, `CHIP_PEQUENO`, `OPCION_LONGITUD`, `CAMPO`, `PANEL`, `TITULO_PANEL`,
  `CONMUTADOR_BOTON`, `ETIQUETA`, `MENSAJE[tipo]`, `FASE[tono|actual]` y `MOV[tono|actual]` (con `tonoFase(clave)`:
  el color de cada fase), `PASO_APRENDER`, `ALG`, `COLOR`, `HERRAMIENTA`, `AVISO`, `BLOQUE`… La plantilla copia las
  mismas cadenas (lo comprueba `tests/diseno.test.mjs`); `colocar-ui.js` y `colores-ui.js` tienen sus mapas propios
  (bandeja, filas de la hoja). Lo que depende del estado se elige con un mapa de cadenas completas o con variantes
  de atributo (`aria-pressed:`, `aria-checked:`, `disabled:`, `in-aria-pressed:`), nunca juntando trozos.
- Cada cadena empieza por la clase **gancho** de siempre (`boton`, `chip`, `mensaje error`, `fase f-centros`,
  `pieza-boton`…): no tiene estilos, pero la usan el código, los tests y los scripts de Chromium.
- **`estilos.css`** (7 KB) solo guarda: la base (con `[hidden] { display: none !important }`, porque las clases dan
  `display`, y un reinicio de botones `:where(button)` de especificidad cero), la maqueta de los paneles por sección,
  el texto del scramble, los SVG de `render.js` y el lienzo de `vista3d.js`, la flecha de los `<details>` y los
  estados que el código pone con una clase (`generando`, `largo`, `cargando`, `desactivado`, `cabe`, `colocando`,
  `con-hoja`).
- Etiqueta encima del título de cada herramienta: `etiquetaHerramienta(seccion, puzzle)` (`secciones.js`, con el
  campo `etiqueta` de `SECCIONES`) → «WCA · 3x3», «Bandaged · 4x4»; `main.js` la pone al entrar y al elegir puzzle.

## Interfaz: arranque
- (Desde la noche 11, al entrar en una sección con herramienta; en la portada no se elige ninguno.) El puzzle inicial se elige **al momento**, sin esperar a que los Workers respondan al ping (las peticiones esperan en la cola del motor). Los botones que necesitan un puzzle (*Resetear*, *Cargar*, *Resolver*, *Nuevo scramble*, *Copiar*) empiezan desactivados en el HTML y `seleccionar` los activa.
- *Resolver* nunca ignora un clic: si las tablas del puzzle no están, muestra "Generando tablas… X s · la solución aparecerá al terminar." (el tiempo desde que empezaron a generarse; `asegurarTablas` comparte una sola petición y un solo aviso por puzzle) y la solución aparece sola al terminar.

## Carga: un solo script y registro perezoso (sesión «carga más rápida», 27–28/11/2026)
Medido y razonado en `docs/investigacion-carga.md` y DECISIONES.md; cómo medirlo: `scripts/medir-carga.py` (portada, red
y CPU simuladas) y `scripts/medir-primer-uso.py` (de elegir un puzzle a ver su scramble).
- **Un solo script para la página y el Worker** (`src/app/entrada.js`). En la página, `document.currentScript.textContent`
  (síncrono, al empezar el script) es el código del Worker: `motor.js` crea el Worker desde un blob con ese texto. Si no
  se puede leer (un `<script src>` externo), `codigoWorker` es null y el motor calcula en el hilo principal, como sin
  Worker. En el Worker (`typeof document === 'undefined'`) solo se carga `worker.js`. Con `import()` dinámico y sin
  *code splitting*, esbuild deja cada lado en una función que solo se ejecuta si se llama: cada hilo ejecuta lo suyo.
- **Registro perezoso** (`src/puzzles/index.js`): `REGISTRO` son entradas con lo que necesitan la portada, los
  selectores y las precargas (`id`, `nombre`, `categoria`, `costeScramble`, `capacidades`) y `crear()`, que importa el
  módulo del puzzle (`import()`) y lo construye. `cargarPuzzle(id)` (asíncrona, memoizada: dos peticiones a la vez
  comparten una construcción) lo construye la primera vez; `puzzleCargado(id)` lo da sin esperar si ya está;
  `existePuzzle(id)`; `puzzlesConstruidos()`; `todosLosPuzzles()` (tests y scripts). `BANDAGED = [{ url, id }]`:
  `vendado-4x4` y `vendado-5x5` se construyen con su base (`cargarPuzzle('4x4')`) al pedirlos. Sin `Proxy`.
- `servicio.js`: `atender(msg)` es asíncrona (construye el puzzle de la petición si hace falta); `op: 'construidos'`
  devuelve `puzzlesConstruidos()` (para los tests: `cuboSolver.construidos()` y `cuboSolver.construidosWorkers()`).
- `main.js`: la portada no construye ningún puzzle ni comprueba WebGL (`st.webgl` se calcula la primera vez que se
  pregunta, al abrir un puzzle) ni lee la maquetación (`vigilarResolverFijo` usa `ResizeObserver`). `seleccionar(id)`
  espera a `cargarPuzzle` la primera vez; `turnoSeleccion` descarta la construcción si mientras tanto se eligió otro.
- **Fuentes**: Inter variable (eje entero: limitarlo cambiaba el suavizado), Bricolage Grotesque 800 (hasta la sesión
  «herramientas con el estilo nuevo»; ahora Space Grotesk 700) y JetBrains Mono 500; todas solo con ASCII, el español y los signos de la interfaz (`scripts/fuentes.sh`;
  `scripts/comprobar-fuentes.py` saca el inventario de lo que se usa y compara capturas píxel a píxel).
- Lo comprueban: `tests/registro.test.mjs` (importar el registro no construye nada; cada entrada coincide con su puzzle;
  cada puzzle se construye una vez) y `tests/app.test.mjs` (el código va una vez; la portada no construye ningún puzzle,
  ni en la página ni en los Workers, y al entrar en el 3x3 solo se construye ese; la portada no crea contextos WebGL).
  En Chromium real, `scripts/comprobar-entornos.py`: Pages, artifact (iframe con sandbox y otro origen), file:// y sin
  Worker.

## Interfaz: cambio de puzzle, scrambles precargados y Workers
- **Al elegir un puzzle, los dos paneles cambian a la vez, en el mismo instante** (`seleccionar` es síncrona hasta ahí, salvo la primera vez que se usa ese puzzle: antes espera a construirlo con `cargarPuzzle`, ver «Carga»): el de resolver, y el del scramble con su etiqueta y, si no hay uno precargado, el puzzle nuevo resuelto y "Generando scramble…" (copiar, cargar y el reproductor del scramble desactivados). Las tablas del solver se piden después y no retrasan el scramble.
- **Precargas** (`st.precargados`: un scramble listo por puzzle). Al mostrar uno se pide el siguiente de ese puzzle (prioridad media) y los de los demás puzzles (prioridad baja), de menor a mayor `costeScramble`. Sin Worker, solo los que no necesitan tablas. En el móvil (`(max-width: 700px), (pointer: coarse)`), los de más de 500 ms (Square-1 y 3x3) no se precargan hasta que el usuario elige ese puzzle una vez. Las tablas del solver (las grandes del 6x6/7x7, por ejemplo) nunca se precargan: se generan al elegir el puzzle.
- **Respuestas obsoletas**: cada petición lleva un `id` (`motor.pedir(...).id`); `st.gen` cambia en cada selección o "Nuevo scramble" y `st.sel` en cada selección. Una respuesta de otra generación no se muestra; si es un scramble, se guarda como precargado de su puzzle. Lo mismo con "Resolver" y con las tablas (el aviso solo se actualiza si sigue siendo el mismo puzzle).
- **Motor** (`motor.js`): dos Workers con el mismo código. Cada uno hace una tarea cada vez y la cola está en el hilo principal, ordenada por prioridad (alta = lo que pide el usuario, media = el siguiente del puzzle actual, baja = precargas). El **principal** hace lo que necesita las tablas del solver (inicializar, validar, resolver) y nunca recibe precargas. El **de fondo** hace los scrambles; una precarga solo se le envía si está libre y no espera nada más urgente, y si está ocupado con una precarga cuando el usuario pide un scramble, ese scramble va al principal si está libre. `subirPrioridad(id)` sube una precarga en cola cuando el usuario la necesita. Si un Worker falla, lo pendiente se rehace en el otro; si fallan los dos, en el hilo principal.

## Interfaz: colores personalizados (sesión «colores personalizados», 09/12/2026)
- `src/app/colores.js` (sin DOM): leer/guardar/borrar ajustes por puzzle en localStorage (try/catch, memoria si falla),
  `paletaEfectiva(base, ajustes)` (devuelve la misma `base` si no hay cambios), `trasladarPaleta` (para adaptadores con
  su propia paleta, como el de «Colocar piezas» de los shape mods), `crearRenombrador(base, efectiva)` y `parecidosA`.
- `src/app/colores-ui.js`: `abrirColores(doc, { id, nombre, paleta, alCambiar, alCerrar })`, la hoja del panel.
- `main.js` guarda `colores = { id, base, pal, T }` del puzzle actual (`actualizarColores()` al seleccionar). Todo lo que
  dibuja usa `pal()` y todo texto que viene de un puzzle o de un guion pasa por `T()`. Los puzzles aceptan la paleta en
  `OpcionesRender.paleta`, `miniatura(valores, { paleta })` y `leyendaNotacion({ paleta })` (`src/core/tipos.d.ts`);
  sin ella dibujan como siempre. «Colocar piezas» recibe `paleta` y `renombrar`; el panel de bloqueos, `paleta()`.
- El Worker, los estados, los scrambles y los solvers no saben nada de esto.

## Interfaz: Deshacer
`main.js` guarda el estado del editor antes de cada cambio (pintar, herramientas, acciones, *Resetear*, *Cargar scramble*; hasta 200) y *Deshacer* (o Ctrl+Z) lo recupera. No necesita nada de los puzzles salvo `clonar`.

## Tests

### Niveles (`scripts/tests.mjs`)
| Nivel | Qué ejecuta | Tiempo (2 núcleos) |
|---|---|---|
| `npm run test:humo` | `npm run tipos`, `humo.test.mjs`, `registro.test.mjs`, `diseno.test.mjs` y seis tests de `app.test.mjs` (sin Worker, con Worker, navegación, tema, enlaces antiguos y recorrido completo), con `--test-name-pattern` | ~3 min 15 s |
| `npm run test:rapido` | todos los ficheros con `NIVEL=rapido CASOS=100` | ~8 min 20 s |
| `npm test` | todos los ficheros con `CASOS=1000` (el comando de siempre) | ~1 h |
| `npm run test:solo [-- <áreas>]` | los ficheros de esas áreas (sin áreas, las deducidas de lo cambiado con `scripts/areas.mjs`) y, en los compartidos, los tests que las nombran (nivel rápido) | según el área |

`tests/util.mjs` exporta `NIVEL` (`humo`, `rapido` o `completo`; por defecto, `completo` si `CASOS >= 1000`) y `casosPor(completo, rapido, variable)`: cada test caro pide así su número de casos, de modo que la suite completa usa exactamente los de siempre y las demás menos. Todo test con datos al azar usa `rngConSemilla` (semilla fija).

**Qué recorta el nivel rápido** (solo número de casos; ninguna comprobación desaparece): FTO (scrambles y solver 100 en vez de 1000, reparto 60 en vez de 300), solver de 4x4–7x7 (6/4/2/2 casos), Megaminx (5), vista previa Pochmann (30), Square-1 scrambles y solver (30), 3x3 (50), modo aprender en 4x4/5x5 (8) y Square-1 (40), cada configuración vendada (10), capas centrales del vendado (6), método de respaldo de los NxN (1 por tamaño) y "sin aristas libres" (solo 5x5). Además, en rápido los vendados de espacio pequeño se resuelven en el hilo principal, que ya tiene la tabla del BFS completo (en lugar de generarla otra vez en cada worker_thread). En `humo.test.mjs`, en rápido y completo, solo se ejecutan las huellas: el resto es un subconjunto de lo que comprueban los demás ficheros.

### Huellas de los giros (`tests/huellas.json`)
El solver, el scramble y la vista 3D de un puzzle salen del mismo modelo: si un giro se define al revés, todo sigue siendo coherente y los tests de "resuelve el 100 %" pasan. Lo detecta comparar el estado tras cada giro básico (y tras una secuencia fija) con el guardado. Se regeneran con `HUELLAS=actualizar npm run test:humo` cuando un cambio es intencionado.

### Tests en paralelo
`tests/paralelo.mjs` (`resolverEnParalelo`) reparte los casos de un test de solver entre worker_threads con una cola dinámica. El hilo principal genera los estados (con la misma semilla que antes) y comprueba cada solución; cada hilo (`tests/trabajador.mjs`) importa el módulo del puzzle, genera sus tablas y llama a `resolver`. Los ficheros de tests se ejecutan de uno en uno (`--test-concurrency=1`) para no tener más hilos que núcleos: varios solvers tienen límites de tiempo.

### Tests independientes de la velocidad de la máquina
Un límite en ms solo puede cambiar cuánto tarda un test, no si pasa (DECISIONES.md, «Sesión de mantenimiento»):
- **App** (`tests/app.test.mjs`): `crearHasta(pendientes, detalle)` da la función `hasta(cond, ms)`; `ms` se
  convierte en vueltas de 20 ms que solo cuentan si el hilo principal no estaba bloqueado y ningún Worker de
  `instalarWorker` tiene peticiones sin responder (`window.__peticionesPendientes`). `instalarWorker` espera
  (Atomics.wait) a que el bundle esté evaluado en worker_threads antes de devolver el Worker.
- **Solvers**: los tests solo afirman lo que no depende del tiempo (resuelve, sin redundancias, cotas que se
  cumplen aun con tiempo 0); los de bloqueos pasan `msDuro: Infinity`. El scramble del 3x3 usa presupuesto en
  nodos (`nodosMax` de `resolverKociemba`).
- **`conRelojLento(fn)`** (`tests/util.mjs`): ejecuta `fn` con un reloj que salta 1 s en cada lectura (máquina
  «infinitamente lenta»). Úsalo en un test nuevo cuando un solver tenga límite de tiempo y el test afirme algo
  de la calidad del resultado.

### Integración continua
`.github/workflows/tests.yml` (cada push a `main` y PR con algo más que documentación; a mano se elige el nivel), independiente de `pages.yml`:
1. **Partes** (matrix de 8, o de 10 en la completa; `fail-fast: false`): `scripts/tests.mjs <nivel> --parte n/total`. `scripts/reparto.mjs` calcula en cada máquina el mismo reparto con `tests/tiempos.json` (del más largo al más corto, a la parte menos cargada). Dentro de cada una, fichero a fichero; deja un informe JSON (`scripts/reporter-tiempos.mjs`: tests, tiempos y resultado).
2. **Trozos**: un fichero que importa `test` de `tests/trozos.mjs` y pesa demasiado se parte por tests (`TROZO=2/5`); cada test cae en un trozo y solo en uno. Sus tests no pueden depender del orden.
3. **Resultado**: `scripts/tests.mjs resumen` junta los informes y falla si falta o se repite algo; además exige que todas las partes hayan acabado bien.

`.github/workflows/capturas.yml` (manual): construye, ejecuta los `scripts/comprobar-*.py` elegidos con el Chrome del runner y sube `docs/capturas/` como artifact (30 días). `docs/capturas/` no está en git.

## Plan para las próximas noches
- Modo aprender en Megaminx (por capas) y 6x6/7x7 (reducción como el 5x5, más los centros oblicuos).
- Cubos vendados (noche 13): soluciones más cortas en el 4x4/5x5 (hoy cientos de giros); vendados con todas
  las piezas en bloques (simulaciones de cuboides: la geometría es casi el estado entero y el BFS de geometrías
  no cabe), tratando los bloques como piezas de un puzzle reducido; el 6x6 y el 7x7 (el código es genérico,
  falta medirlo y la interfaz).
- Todos los puzzles tienen ya validador y solver. Lo que más pesa ahora en el 6x6 y el 7x7 son los centros oblicuos (3-ciclos, ~120 y ~125 movimientos); ver ESTADO.md. Otras mejoras posibles: scramble de estado aleatorio en el 4x4 y, para el Megaminx, etapas más grandes o una búsqueda en haz entre etapas.
