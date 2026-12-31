<!-- índice: Mapa de ficheros de `src/`, `scripts/` y `tests/` -->
> Parte de [ARQUITECTURA.md](../../ARQUITECTURA.md). Texto movido sin cambios.

# Arquitectura: mapa de ficheros

```
src/
  core/           piezas reutilizables, no saben de ningún puzzle concreto
    puzzle.js       definirPuzzle(): interfaz común + métodos por defecto
    tipos.d.ts      TIPOS de los contratos (solo tipos, no se ejecuta): puzzle, bloqueos, 3D, secciones, Worker
    perm.js         permutaciones, índices de Lehmer, paridad
    rng.js          aleatorios (con semilla para tests, criptográficos en la app)
    geometria.js    vectores, corte de polígonos, permutación de un giro, despliegue 2D
    geopuzzle.js    puzzle de pegatinas a partir de caras + planos de corte + giros
    piezas.js       modelo de piezas genérico + buscador IDA* con tablas de poda (BFS)
    simetria.js     rotaciones del puzzle entero como permutaciones de colores
    scramble.js     utilidades de scrambles de movimientos aleatorios
    render.js       SVG a partir de polígonos 2D
    modelo3d.js     vista 3D sin dibujar: modelo de pegatinas 3D, piezas, comprobación de giros
    grupo.js        orden de un grupo de permutaciones (Schreier–Sims), para demostrar invariantes
    bloqueos.js     BLOQUEOS (puzzles vendados), genérico: legalidad, geometrías, grupo de la fase 2, BFS, scramble, estrategias A y B, envoltorio puzzleConBloqueos
    bloqueos-geo.js      geometrías de los vendados como colocaciones de bloques: BFS, bases de patrones, buscadores (A* con peso y en haz)
    bloqueos-dificil.js  geometrías difíciles: sonda, lazos cortos que hacen algo, cota fina del grupo
    schreier.js     cadena de estabilizadores con arrays tipados (orden, pertenencia, elemento al azar)
    tabla-estados.js  tabla hash de estados empaquetados (BFS completo de los espacios pequeños)
    colocar.js      COLOCAR PIEZAS (noche 14), genérico: piezas y huecos, órbitas (dónde y cómo cabe cada pieza), bandeja por grupos de piezas iguales, bloques rígidos, sesión con las acciones del usuario (noche 19: `sitios`, huecos extra que no son de ninguna pieza)
    cancelacion.js  cortar una búsqueda sin matar el Worker: los solvers llaman a siCancelada() donde cuentan nodos
    busqueda-corta.js  estados a muy pocos giros del resuelto: solución más corta por encuentro a mitad de camino (NxN y FTO)
    cortes-esfericos.js  CORTES ESFÉRICOS (noche 19): cubo cortado por esferas; firma de un punto, regiones de las caras (pegatinas) y trozos de las esferas (plástico) teselados con recorte implícito, normales, distancia al borde, centros simétricos
  puzzles/        un módulo por puzzle
    index.js        REGISTRO: la única lista de puzzles (con su `categoria`: sección de la app) y OCULTOS (en pruebas, solo por su enlace; ahora ninguno)
    nxn.js          cubos NxN (modelo de pegatinas, notación, dibujo, scramble aleatorio, simplificación de capas)
    nxn-piezas.js   NxN: piezas y órbitas (esquinas, aristas centrales, wings, centros) deducidas de la geometría
    nxn-grupo.js    NxN: demostración de las restricciones (Schreier–Sims + paridades por órbita)
    cubo-grande.js  4x4–7x7: validador y solver por reducción (búsqueda + "aristas libres" + conmutadores + Kociemba)
    tpr4.js         4x4: reducción por búsqueda en tres fases (centros y aristas, sin paridades)
    nxn-centros.js  5x5–7x7: giros, tablas y plan de la búsqueda de centros en tres etapas
    nxn-haz.js      5x5–7x7: la búsqueda de los centros (haz y remate con conmutadores)
    cubo-comun.js   piezas y mensajes compartidos por 2x2/3x3
    cubo2.js        2x2 (validador, IDA* óptimo, estado aleatorio)
    cubo3.js        3x3 (validador, Kociemba, estado aleatorio)
    kociemba.js     algoritmo de dos fases (cubies, coordenadas, tablas, búsqueda; filtro de legalidad opcional; óptima por IDA* para comparar y óptima corta cerca del resuelto)
    nxn-colocar.js  NxN: generadores y nombres de los tipos de pieza para «Colocar piezas» (wings, centros X, centros +…)
    nxn-bloqueos.js soporte de bloqueos de los NxN (piezas y núcleo, M/E/S, capas, identificar por colores) y firmas de la comunidad
    cubo3-bloqueos.js  3x3 vendado: Kociemba con legalidad (búsqueda directa), comparación sin bloqueos y ejemplos
    vendado.js      fábrica crear3x3Vendado(bloques | firma) para tests y scripts
    pyraminx.js     Pyraminx
    skewb.js        Skewb
    megaminx.js     Megaminx: scramble Pochmann, validador, editor, dibujo, notación
    megaminx-geo.js     Megaminx: geometría, red, giros de las 12 caras y de Pochmann, 60 rotaciones
    megaminx-piezas.js  Megaminx: piezas (12 centros, 20 esquinas, 30 aristas) y orientación libre
    megaminx-grupo.js   Megaminx: restricciones (Schreier–Sims) y cota inferior por conteo
    megaminx-busqueda.js  Megaminx: etapas (IDA* con tablas de poda de ≤ 3 piezas por región)
    megaminx-solver.js  Megaminx: las etapas, orientaciones, simplificación y respaldo
    megaminx-ultima.js  Megaminx: última capa con macros buscadas por colisiones
    square1.js      Square-1: estado de colores, validador, editor, dibujo y scramble
    square1-motor.js  Square-1: formas, paridad, tablas, solver en dos fases, estado aleatorio
    fto.js          FTO: validador (orientación libre), editor, scramble de estado aleatorio, interfaz común
    fto-geo.js      FTO: geometría (octaedro, cortes), red 2D, 16 giros, piezas (6 esquinas, 12 aristas, 24 triángulos), tétradas, 24 rotaciones
    fto-grupo.js    FTO: restricciones (Schreier–Sims), número de posiciones y cota inferior por conteo
    fto-solver.js   FTO: solver en tres fases (coordenadas propias + crearBuscador), estados aleatorios, simplificación
    cuboide.js      CUBOIDES (noche 15): crearCuboide(a, b, c) = puzzle completo (validador con orientación libre, scramble, solver, colocar)
    cuboide-geo.js  cuboides: caja troceada por los planos entre capas, giros de capa (90° solo en sección cuadrada), rotaciones, piezas, 3D
    cuboide-grupo.js  cuboides: grupo de los giros de búsqueda (Schreier–Sims), colocaciones, órbitas, restricciones ℤ₂, identificación
    cuboide-fases.js  cuboides grandes: coordenadas para solvers de dos fases (clases módulo el subgrupo de medias vueltas)
    cuboide-2x2x4.js  2x2x4: solver óptimo (marco fijo, simetrías, distancia exacta hasta 13 giros)
    cuboide-3x3x4.js  3x3x4: solver de dos fases con la fase 2 entera tabulada (12,9 M casillas)
    cuboide-3x3x5.js  3x3x5: solver de dos fases con una tabla de fase 1 compartida por simetría entre capas
    cuboide-solver.js cuboides: solver óptimo (tabla exacta por BFS o IDA* con bases de patrones) desde el resuelto y sus rotaciones del grupo
    super-floppy.js Super Floppy (oficial y, sin el bloqueo, la imitación: crearSuperFloppy): 3x3x1 con giros de 90° (forma que cambia, lados bloqueados), BFS completo, solver óptimo, 3D/2D, pintar y colocar (noche 19)
    clover.js       Clover Cube (noche 19), sin jumbling: 48 pegatinas, 12 giros de arista de 180°, validador, solver en dos fases con presupuesto de nodos, 3D con malla, 2D con arcos
    clover-datos.js Clover: palabras de la fase 2 (generado por scripts/clover-datos.mjs)
    clover-jumbling.js  Clover con jumbling: puzzle, scramble, validador, vista 3D por postura, «Colocar piezas»
    clover-jumbling-geo.js     sus posturas exactas, ángulos, piezas partidas y aristas bloqueadas
    clover-jumbling-solver.js  su solver: volver al cubo, pétalos a su órbita y clover.js
    kilominx.js     Kilominx: validador (orientación libre), scramble de estado aleatorio, dibujo, notación
    kilominx-geo.js     Kilominx: 60 pegatinas (cometas) sobre el dodecaedro del Megaminx, giros y las 20 esquinas
    kilominx-solver.js  Kilominx: solver en tres fases con bases de patrones, combinando muchas soluciones
    mixup.js            Mixup Cube: validador, scramble de estado aleatorio (siempre deformado), girar a mano, pintar y colocar piezas
    mixup-geo.js        Mixup Cube: 18 huecos, 96 facetas, 39 giros, forma y vista 3D
    mixup-solver.js     Mixup Cube: vuelta a la forma de cubo (distancia exacta), paridades, simplificar y final con el 3x3
    time-machine.js     Time Machine: validador, scramble de estado aleatorio, girar a mano, «Rellenar dial» y colocar piezas
    time-machine-geo.js Time Machine: 24 pegatinas de esquina y 72 sectores, giros de capa y de dial, red 2D y vista 3D
    time-machine-solver.js Time Machine: tabla de esquinas, búsqueda en haz y óptima cerca del resuelto
    skewb-2x2.js        Skewb 2x2: validador, scramble de estado aleatorio, leyenda, girar a mano y colocar piezas
    skewb-2x2-geo.js    Skewb 2x2: siete cortes, orden de las 48 pegatinas, giros y notación
    skewb-2x2-solver.js Skewb 2x2: búsqueda en haz (cuartos juntos) y final con la tabla del 2x2
    siames.js       SIAMESE CUBES (sesión «Siamese Cubes»): crearSiames({ id, nombre, desplazamiento }) = dos 3x3 con un bloque compartido fijo; giros legales desde la geometría, notación «b» del cubo B, validador por mitades, 3D (eje en el centro de cada cubo) y dos redes 2D
    siames-solver.js Siamese: solver en dos fases de una mitad (H1 = cuartos de un eje + medias vueltas), coordenadas genéricas y tablas de cierre, presupuesto de nodos
    shapemod.js     SHAPE MODS (noche 16): crearShapeMod({ id, nombre, cortes }) = puzzle completo (estado por piezas de kociemba.js + centros que se ven; marcas; validador; solver; 3D y 2D; adaptador de «Colocar piezas»)
    shapemod-geo.js   shape mods: poliedros convexos, piezas = celda del mecanismo ∩ cuerpo, rotaciones desde el estado, periodos de los centros, encajes
    shapemod-centros.js shape mods: algoritmos puros de centros (buscados y comprobados) y Dijkstra de la fase de centros
    shapemod-redondeo.js el dibujo 3D redondeado del Mastermorphix (mallas de las pegatinas y caras de corte); solo dibujo
    shapemod2-solver.js shape mods con un 2x2 por dentro (Pyramorphix): distancia de todas las posiciones (BFS) y solución óptima
    puppet-v2.js     Puppet Cube V2 (oculto): validador, scramble de estado aleatorio, girar a mano por sentidos, colocar guiado y preguntas
    puppet-geo.js    Puppet: unidades de cada esquina, giros y bloqueos según el sentido
    puppet-solver.js Puppet: formas alcanzables, tabla de lazos y búsqueda (scrambles)
    puppet-dentro.js Puppet: la solución en dos fases, con los mínimos giros de cara
    puppet-parcial.js Puppet: repartos posibles con piezas que no se ven y giros hasta que asoman
    puppet-vista.js  Puppet: vista 3D, junta y separada, y miniaturas de las piezas
  tutoriales/     (fto.js: el del FTO; su método, probado en tests/tutorial-fto.test.mjs) sección «Tutoriales» (bundle aparte; ver estructura-de-archivos.md)
    algoritmos.js     OLL, PLL, principiantes, 2x2, Pyraminx, cubos grandes, Skewb, Megaminx y Square-1 (única fuente)
  app/            interfaz
    plantilla.html, estilos.css   (cabecera, portada, herramienta; estilos.css: base, maqueta, dibujos y estados)
    tailwind.css, clases.js       (tokens @theme de los dos temas; clases de los componentes de las herramientas)
    fuentes/        subconjuntos woff2 (Inter, Space Grotesk, JetBrains Mono) que build.mjs incrusta; licencias OFL
    secciones.js    SECCIONES (portada y menú) y rutas por hash: leerRuta / hashDe (sin DOM)
    tema.js         tema oscuro por defecto / claro, guardado en localStorage
    main.js         interfaz (solo usa la interfaz común): secciones, herramienta, navegación
    motor.js        dos Web Workers (principal: tablas del solver, validar, resolver; fondo: scrambles) con cola por prioridades (o el hilo principal si no hay)
    servicio.js     tablas, scrambles, validación y búsquedas (lo usan el Worker y el hilo principal)
    entrada.js      punto de entrada del bundle, en la página Y en el Worker (sesión «carga más rápida»): en la página lee su propio texto (document.currentScript) para crear el Worker desde un blob y carga main.js; en el Worker carga worker.js
    worker.js       lo que hace el Worker: responde a las peticiones con servicio.js
    escena3d.js     escena 3D sin WebGL: triángulos, colores, giro en curso, resaltado, selección por rayo
    vista3d.js      dibujo con WebGL (sin librerías), girar con ratón/dedo, animaciones, tocar para pintar
    reproductor.js  reproductor de una secuencia (scramble o solución): pasos animados, atrás, play/pausa
    bloqueos-ui.js  sección "Bloqueos": grupos tocando piezas (2D/3D), ejemplos, guardar, URL, firmas
    colocar-ui.js   «Colocar piezas» en pantalla completa: puzzle vacío (2D/3D), bandeja, Girar / Siguiente posición / Quitar, validación en vivo
    velocidad-ui.js velocidades de los reproductores: la lista del botón y la pausa que se reajusta (también en los tutoriales)
    separar-ui.js   control para juntar y separar las piezas en 3D
tests/            node --test (npm test; niveles: ver "Tests" más abajo)
  diseno.test.mjs rutas de las secciones y contraste ≥ 4,5:1 de los colores de los dos temas
  humo.test.mjs   prueba de humo de cada puzzle del registro, huellas de los giros y vendado
  cercanos.test.mjs todos los puzzles a 1, 2 y 3 giros del resuelto: solución de no más giros que la mezcla
  cancelacion.test.mjs  cada solver, cortado a mitad, resuelve luego igual; `abandonar` del motor
  esta-resuelto.test.mjs  estaResuelto de todos los puzzles frente a un juez independiente (mira el dibujo 3D: forma y un color por cara)
  azar.test.mjs     reparto (χ²) de los scrambles de estado aleatorio, con semillas fijas y sabotajes
  colocar.test.mjs  colocar piezas: ida y vuelta (WCA, vendados y cuboides), rechazos y piezas iguales
  shapemods.test.mjs shape mods: geometría (encajan y forman el cubo, forma y volumen tras giros, medidas del Mirror), centros visibles, grupo, forma de cubo, rechazos, scrambles exactos, solver reorientado, 3x3 de WCA sin cambios
  shapemods-tetraedro.test.mjs Mastermorphix y Pyramorphix: geometría, piezas iguales, cifras publicadas, rechazos, pintar, scrambles exactos y solver
  puppet-v2.test.mjs Puppet Cube V2: bloqueos comprobados por Óscar y contra otro modelo (puppet-modelo.json), formas, grupo, validador, scramble, solver, piezas sin ver y vista separada
  kociemba-referencia.json  40 scrambles y soluciones del 3x3 de antes de los ganchos de kociemba.js (noche 16)
  cuboides-base.test.mjs    cuboides grandes: piezas iguales, restricciones que se ven, rechazos, coordenadas de las fases
  cuboide-2x2x4.test.mjs, cuboide-3x3x4.test.mjs, cuboide-3x3x5.test.mjs  grupo, solver, scramble y validador de cada uno
  cuboides.test.mjs cuboides: geometría y giros legales, grupo frente a Jaap, BFS completo, scrambles exactos y uniformes, solver óptimo (oráculo de colores), rechazos
  siameses.test.mjs Siamese Cubes: giros legales contra lo esperado, ningún giro mueve el bloque ni mezcla cubos, grupos (Jaap y motor de bloqueos), scrambles, solver giro a giro, rechazos
  clover.test.mjs Clover Cube: geometría (áreas exactas), grupo 6!⁴·2⁸, validador, scrambles y solver (1000 casos), respaldo, colocar ida y vuelta, 3D y 2D
  clover-jumbling.test.mjs Clover con jumbling: geometría exacta, bloqueos conocidos, grupo 24!·2¹¹, solver giro a giro, colocar, registro
  mixup.test.mjs    Mixup: cortes y huecos, grupo (cifras publicadas), algoritmos de wikiwiki, tabla de formas, paridades, solver, scramble y validador
  time-machine.test.mjs  Time Machine: giros, notación, grupo, validador, scramble, solver, óptimas cerca, colocar y conmutador
  skewb-2x2.test.mjs     Skewb 2x2: geometría, contraste con el 2x2 y el Skewb, grupo, validador, scramble, solver y consejos
  kilominx.test.mjs Kilominx: frente a las esquinas del Megaminx, grupo (Jaap), orientación libre, validador, scrambles exactos y solver (400 casos), colocar
  comprobaciones.test.mjs ningún script de Chromium depende de la velocidad de la máquina (esperas y plazos)
  super-floppy.test.mjs Super Floppy: giros y bloqueos, BFS frente a la tabla de Jaap, scrambles exactos y uniformes, solver óptimo con cada giro legal, rechazos, 3D
  huellas.json    huellas (hash del estado) de cada giro básico y de una secuencia fija por puzzle
  ultima-capa.test.mjs  las OLL y PLL respetan las dos capas y resuelven los 216 y 288 casos con un algoritmo
  util.mjs        CASOS, NIVEL, casosPor, guardarResultado, probarScrambles, probarSolver, debeRechazar
  reparto.test.mjs reparto entre máquinas (ni repite ni olvida), resumen con sabotajes, Action y áreas de test:solo
  trozos.mjs      `test` para los ficheros que se pueden partir entre máquinas (app, bloqueos, fto, cubo-grande)
  tiempos.json    segundos de cada fichero en la Action (rápida y completa), para equilibrar el reparto
  paralelo.mjs    reparte los casos de los tests largos entre worker_threads
  trabajador.mjs  hilo de trabajo (importa el puzzle, genera sus tablas, resuelve)
scripts/
  build.mjs       genera dist/index.html y dist/pages/ (con las fuentes en base64; SIN_FUENTES=1 sin ellas)
  fuentes.sh      regenera los subconjuntos de src/app/fuentes/ (fonttools)
  comprobar-siameses.py Siamese Cubes en Chromium real: portada, Siamese 3 en 3D y Siamese 6 en 2D, «Cancelar», 360/768/1280, oscuro y claro (capturas siameses-*)
  comprobar-fto.py     FTO en Chromium real: tiempos (escritorio y CPU ×4) y recorrido desde la portada en 4 modos (capturas fto-*.jpg)
  comprobar-anclas.py  anclas de la portada en Chromium real: su parte queda bajo la cabecera
  comprobar-diseno.py  rediseño en Chromium real: portada, WCA (3x3 en 3D) y Bandaged, escritorio/móvil, oscuro/claro, sin red
  construir.mjs   empaquetado con esbuild: un solo script (src/app/entrada.js) para la página y el Worker; el código de los solvers va una vez
  bench.mjs       benchmark de todos los solvers (npm run bench)
  tests.mjs       lanzador de los tests por niveles (test:humo, test:rapido, test:solo), partes de la Action y su resumen
  reparto.mjs     qué ficheros o trozos ejecuta cada máquina de la Action; comprobación de que no falta ninguno
  areas.mjs       áreas de test:solo y qué áreas toca cada fichero cambiado
  reporter-tiempos.mjs  reporter de node:test: una línea JSON por test
  geometrias-bloqueos.mjs  estima cuántas geometrías tiene una configuración bandaged cuyo BFS de geometrías no cabe
  medir-algoritmos.mjs  mide el buscador de algoritmos de los 3x3 bandaged (tiempo, pasos y algoritmos por tipo)
  medir-con-tu-cubo.py  tiempo de «Con tu cubo» en Chromium, con la CPU a ×1 y ×4
  servidor-pages.mjs  servidor estático que imita a GitHub Pages, para medir la carga
  tutoriales-square1.mjs  busca los algoritmos del tutorial del Square-1 con el solver de la app
  esperas.py      esperas de los scripts comprobar-*.py: a condiciones, nunca a un tiempo fijo
  comprobar-controles.py  controles de la solución bajo el dibujo y lista de velocidades (seis puzzles, 360/768/1280, dos temas; ~1 min)
  comprobar-3d.py comprobación en Chromium real de la vista 3D (Playwright; capturas y FPS en docs/capturas/)
  comprobar-primer-resolver.py  un solo clic en "Resolver" nada más cargar la página (caché vacía; móvil con la CPU a ×4)
  comprobar-bloqueos.py  cubo vendado en Chromium real (escritorio y móvil, con y sin 3D)
  comprobar-colocar.py   «Colocar piezas» en Chromium real (WCA y Bandaged 3x3/4x4; PUZZLES=cuboids; escritorio/móvil, oscuro/claro, 2D/3D)
  comprobar-cuboides.py  Cuboids en Chromium real: portada → cada cuboide → scramble → resolver → reproducir (360/768/1280, 12 combinaciones, 4 a la vez; CUBOIDES=…)
  comprobar-shapemods.py Shape Mods en Chromium real: scramble, resolver, a mitad de giro, colocar (8 combinaciones, capturas)
  comprobar-puppet-v2.py Puppet Cube V2 en Chromium real: oculto, vista separada, sentidos bloqueados, resolver y meter un cubo mezclado con preguntas
  bfs-cuboide.mjs        BFS completo del 3x3x2 (406.425.600 posiciones, un byte cada una): número de Dios y distribución
  comprobar-analisis.py  análisis del 5x5 difícil en Chromium real: fase, progreso, cancelar, resolver, reabrir el enlace
  medir-analisis.py      tiempo del análisis de varias configuraciones, CPU ×1 y ×4 (y de un build anterior, para comparar)
  calidad-dificil.mjs    cuánto mezclan los scrambles de ese 5x5 (estimación)
  mezcla-bloqueos.mjs    cuánto hay que mezclar un cubo vendado con giros al azar (criterio de la longitud del scramble)
```
