<!-- índice: estructura de archivos (antes en CLAUDE.md) -->
> Movido sin cambios desde CLAUDE.md (sesión «dieta de documentación»). Las invariantes que se aplican siempre siguen resumidas en CLAUDE.md.

## Arquitectura y Estructura de Archivos

* **`src/core/` — Núcleo matemático, geométrico y de bloqueos**
  * `perm.js`, `grupo.js`, `schreier.js`, `minkwitz.js`, `simetria.js`: Álgebra de grupos, permutaciones, paridades, índices de Lehmer, algoritmos de Schreier–Sims y Minkwitz, y simetrías.
  * `geometria.js`, `geopuzzle.js`, `modelo3d.js`, `render.js`: Modelado 3D genérico de poliedros mediante planos de corte, pegatinas, centroides, rotaciones y redes desplegadas en 2D.
  * `bloqueos.js`, `tabla-estados.js`, `calidad-practico.js`: Motor de restricciones y configuraciones *bandaged* (piezas pegadas o giros bloqueados).
  * `bloqueos-algoritmos.js` (sesión «conmutadores y conjugados»): conmutadores, conjugados, potencias y óptimos para un 3x3 bandaged, con presupuesto en pasos; lo que no existe se demuestra con el grupo de la fase 2. Todo algoritmo se comprueba con el puzzle antes de mostrarse.
  * `bloqueos-geo.js`, `bloqueos-dificil.js`: geometrías de los vendados como colocaciones de bloques (BFS, bases de patrones, buscadores) y lo que usan las difíciles de deshacer (lazos cortos, cota fina del grupo). Todo análisis debe tener topes de **trabajo real** (nodos, elementos), no solo de pasos, y decir si el resultado es parcial.
  * `puzzle.js`, `piezas.js`, `scramble.js`, `rng.js`, `tipos.d.ts`: Contratos base de puzles, generación de mezclas y definiciones de tipos.
  * `colocar.js`: «Colocar piezas» genérico (noche 14): huecos, órbitas de cada pieza, bandeja por grupos de piezas iguales, bloques rígidos y la sesión con las acciones del usuario. Con `colocarPiezas.sitios`, huecos extra que no son de ninguna pieza (Super Floppy, noche 19).
  * `cortes-esfericos.js` (noche 19): cubos cortados por esferas (firma de un punto = esferas que lo contienen; pegatinas y plástico teselados con recorte implícito, normales, distancia al borde y centros simétricos). Las pegatinas 3D con `malla` las dibuja la escena en lugar del polígono.

* **`src/puzzles/` — Implementación de motores y solvers por puzle**
  * `index.js`, `tpr4.js`, `vendado.js`: Registro central de puzles y variantes *bandaged*. El registro es **perezoso** (sesión «carga más rápida»): cada entrada da `id`, `nombre`, `categoria`, `costeScramble`, `capacidades` y `crear()` (con `import()`), y el puzzle se construye la primera vez que se pide con `cargarPuzzle(id)`, en la página y en el Worker. Nada debe construir puzzles al cargar la página (lo comprueban `tests/registro.test.mjs` y `tests/app.test.mjs`).
  * **Cubos NxN (`nxn*.js` —incluido `nxn-colocar.js`: generadores y nombres de tipos para colocar piezas—, `cubo-comun.js`, `cubo2.js`, `cubo3.js`, `cubo3-bloqueos.js`, `cubo-grande.js`)**: Soporte de 2x2 a 7x7, scrambles WCA sin redundancias, orientación libre, bloqueos NxN y detección de estados imposibles.
  * **Kociemba (`kociemba.js`)**: Solver en dos fases para 3x3.
  * **Poliedros y otros WCA**: `pyraminx.js`, `skewb.js`, `megaminx*.js`, `square1.js` / `square1-motor.js` (solver en 2 fases + detección de formas/paridades) y `fto*.js` (*Face-Turning Octahedron*, 72 pegatinas, cota inferior de 21 giros).
  * **Shape mods (`shapemod.js`, `shapemod-geo.js`, `shapemod-centros.js`)** (noche 16): `crearShapeMod({ id, nombre, cortes })` = 3x3 por dentro con otro cuerpo por fuera; estado por piezas de `kociemba.js` + orientación de los centros que se ven (deducida de la simetría de su forma); piezas = celda del mecanismo ∩ cuerpo; Kociemba (ganchos opcionales `aceptar` / `filtroFase1`) + fase de centros; «Colocar piezas» sobre un adaptador de marcas. Registrados Mirror Blocks y Ghost Cube (categoría `shapemods`) y, con los seis colores (`cortes.colores`: pintar sobre la forma que se ve, orientaciones invisibles también de esquinas y aristas), Fisher, Windmill y Axis (sesión «Shape Mods con colores»).
  * **Cuboides (`cuboide.js`, `cuboide-geo.js`, `cuboide-grupo.js`, `cuboide-solver.js`)** (noche 15): modelo genérico `crearCuboide(a, b, c)` que deduce geometría, giros legales (90° solo en capas cuadradas), rotaciones, piezas, órbitas y restricciones (Schreier–Sims); solver óptimo con tabla exacta o IDA* con bases de patrones. Registrados 3x3x1 Floppy, 3x3x2 Domino y 2x2x3 Tower (categoría `cuboids`). El **Super Floppy** (`super-floppy.js`) va aparte: giros de 90° que cambian la forma y bloquean un lado sin esquinas; BFS completo y solver óptimo; pintar y «Colocar piezas» (noche 19).
  * **Siamese Cubes (`siames.js`, `siames-solver.js`)** (sesión «Siamese Cubes»): `crearSiames({ id, nombre, desplazamiento })`, dos 3x3 que comparten un bloque que no se mueve; giros legales sacados de la geometría (capas sin el bloque), cubo B con «b» delante, solver en dos fases por mitad (el B con las tablas del A conjugando por una rotación). Registrados Siamese 3 y Siamese 6 (categoría `siamese`).
  * **Others (`clover.js`, `clover-datos.js`)** (noche 19): Clover Cube sin jumbling (12 giros de arista de 180°, grupo 6!⁴·2⁸), solver en dos fases con presupuesto de nodos; `clover-datos.js` lo genera `scripts/clover-datos.mjs`.

* **`src/aprender/` — Guiones de enseñanza interactiva**
  * `guion.js`, `algoritmos.js`, `motor-cubo.js`, `objetivos-cubo.js`: Motor de lecciones paso a paso y validación de objetivos.
  * `metodos-2x2.js`, `metodos-3x3.js`, `metodos-nxn.js`, `metodos-pyraminx.js`, `metodos-skewb.js`, `metodos-square1.js`: Métodos humanos en español (Principiantes, CFOP, Ortega, paridades y tablas OLL/PLL).

* **`src/tutoriales/` — Sección «Tutoriales»** (sesión «Tutorials»): bundle aparte que solo se carga al entrar en `#/tutoriales` (`entrada.js`, `ui.js`, `indice.js`; datos en `cubos.js`, `grandes.js`, `wca.js` y `consejos.js`; `con-tu-cubo.js`: algoritmos buscados para los bloques del usuario en los consejos de los bandaged, `#/tutoriales/bandaged?bloqueos=…`). Los algoritmos salen de `src/aprender/algoritmos.js` y cada uno declara su `efecto`, que comprueba `tests/tutoriales.test.mjs` sobre el modelo: ningún algoritmo ni secuencia escrita a mano sin comprobar.

* **`src/app/` — Interfaz, WebGL y concurrencia**
  * `main.js`, `motor.js`, `secciones.js`, `reproductor.js`, `bloqueos-ui.js`, `servicio.js`, `tema.js`, `plantilla.html`, `estilos.css`: Lógica de aplicación, controles, temas claro/oscuro y UI de bloqueos.
  * `portada.js`, `tailwind.css`: portada (`#/`) con el diseño de la landing de la misión 5 (sesión «portada nueva»): tarjetas a partir de `SECCIONES` y del registro, sin construir puzzles; Tailwind v4 (solo en compilación), con los tokens en un único `@theme`: la paleta (ink/paper/cube en oklch) y los colores con significado (`fondo`, `superficie`, `tinta`, `tenue`…; el tema claro solo elige otros de la paleta).
  * `secciones.js`: la lista de secciones y las rutas. Los nombres visibles: WCA Puzzles, Bandaged Cubes y Shape Mods en inglés; Cuboides, Otros y Tutoriales en español, con rutas `#/cuboides`, `#/otros` y `#/tutoriales` (las de antes, `#/cuboids…`, `#/others…`, `#/tutorials…`, redirigen). Los ids internos (`cuboids`, `others`, `tutorials`, la `categoria` del registro) no cambian. En los textos visibles se dice «bandaged» («cubos bandaged», «3x3 bandaged»), nunca «vendado»: lo comprueba `tests/diseno.test.mjs` con `tests/textos-visibles.mjs`.
  * `clases.js` (sesión «herramientas con el estilo nuevo»): las clases de Tailwind de los componentes de las herramientas (botones, chips, mensajes, fases, movimientos, pasos del modo aprender…), enteras y con mapas por estado; la plantilla copia las mismas cadenas. `estilos.css` solo guarda la base, la maqueta de los paneles, los SVG/WebGL generados y los estados que pone el código con una clase.
  * `colores.js`, `colores-ui.js`: colores personalizados por puzzle (solo presentación: paleta efectiva, renombrador de textos, localStorage) y su panel.
  * `colocar-ui.js`: editor «Colocar piezas» en pantalla completa (puzzle vacío 2D/3D, bandeja, Girar / Siguiente posición, validación en vivo).
  * `vista3d.js`, `escena3d.js`: Motor WebGL nativo a 60 FPS con animaciones de giro, resaltado con transparencia y pintado interactivo.
  * `entrada.js`: punto de entrada del bundle para la página y el Worker (un solo script: la página crea el Worker desde su propio texto, `document.currentScript`).
  * `analisis-guardado.js`: análisis de los vendados en IndexedDB (versión = huella del bundle).
  * `worker.js`: Web Worker dedicado para tablas de poda y búsquedas IDA* sin bloquear el hilo principal.
  * `fuentes/`: Tipografías `.woff2` locales incrustadas en el build.

* **`scripts/`, `tests/` y `docs/` — Build, verificación y capturas**
  * `scripts/build.mjs`, `scripts/construir.mjs` (también compila Tailwind), `scripts/fuentes.sh`: Empaquetado autónomo en `dist/index.html` y `dist/artifact.html`.
  * `scripts/tests.mjs`, `scripts/bench.mjs`, `tests/*.test.mjs`, `tests/resultados/*.json`: Tests unitarios, de integración y benchmarks en Node.js con resultados de referencia (*golden files*).
  * `scripts/medir-carga.py`, `scripts/medir-primer-uso.py`: tiempos de carga de la portada y del primer uso de un puzzle en Chromium real (red y CPU simuladas).
  * `scripts/comparar-secciones.py`: capturas antes/después del contenido de cada herramienta (con semilla fija, sin Worker) y comparación píxel a píxel; para cambios de la cabecera, el pie o la portada que no deben tocar las herramientas.
  * `scripts/comprobar-*.py`: Scripts de comprobación visual y funcional en Python / Playwright (generan capturas y reportes en `docs/capturas/`, que **no se sube a git**: está en `.gitignore`; las capturas de una versión salen como artifact de la Action manual «Capturas (Chromium)», `.github/workflows/capturas.yml`). No añadas capturas al repositorio salvo una concreta que la documentación necesite.
