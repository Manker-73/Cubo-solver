# Estado del proyecto (28/12/2026)

Situación actual por áreas. El detalle de cada noche y sesión (qué se hizo, medidas, verificación) está en
[docs/historial/estado-sesiones.md](docs/historial/estado-sesiones.md), de la más reciente a la más antigua; las
decisiones, en [DECISIONES.md](DECISIONES.md) (índice por áreas). Este fichero no debe pasar de 12 KB: al terminar una
sesión, su sección va al principio del historial y aquí solo se actualiza lo que cambie.

## Últimas sesiones (líneas de progreso)

> Sesión «Mixup Cube 3x3x3» (24/12/2026): Mixup Cube en Otros, con giros de 45°, 3D, scramble siempre deformado (28,3 giros), validador y solver de cualquier estado (27,4 de media, 30 como mucho en 390) ✔ · las dos cifras de posiciones coinciden con las publicadas y los algoritmos de wikiwiki, también ✔ · tests de las áreas, humo, tipos, build y Chromium ✔ · Action rápida ✔ y Pages ✔ · completa lanzada · HTML 866,3 → 886,2 KB.

> Sesión «soluciones más cortas en 4x4–7x7» (23/12/2026): centros por haz y remate con conmutadores: 5x5 118,5 → 106,0 giros, 6x6 261,1 → 229,7 y 7x7 346,7 → 330,2 (24 casos iguales) ✔ · 4x4, sin cambios (53,3) ✔ · móvil simulado: 5x5 y 7x7 más rápidos, 6x6 un 13 % más lento ✔ · `test:solo` de nxn y vendado, humo, tipos y build ✔ · Action rápida ✔ y Pages ✔ · completa lanzada · HTML 862,0 → 866,3 KB.

> Sesión «scramble deformado y tutorial del FTO» (23/12/2026): el scramble del Clover con jumbling acaba siempre deformado (5 giros más; 59,4 de media, solución 58,1) ✔ · reglamento de 2027 (texto final previsto, aún sin publicar en la web): la app ya coincide ✔ · tutorial del FTO, con un robot que lo sigue y llega siempre al resuelto (~205 giros) ✔ · tests de las áreas, humo, tipos, build y Chromium ✔ · Action rápida y Pages ✔ · completa lanzada · HTML 851,8 → 862,0 KB.

## Comprobación pendiente al empezar la próxima sesión
- La de «soluciones más cortas en 4x4–7x7» (51407859464) terminó bien ✔.
- La de «Mixup Cube 3x3x3» (51478379731) terminó bien ✔ (24 min 16 s).
- En marcha: sesión «correcciones con los puzzles reales» (28/12/2026).

## Situación por áreas

### WCA Puzzles (2x2–7x7, Pyraminx, Skewb, Square-1, Megaminx, FTO)
- **Hay**: scrambles (estado aleatorio en 2x2, 3x3, Pyraminx, Skewb, Square-1 y FTO; movimientos aleatorios en 4x4–7x7
  y Megaminx, como la WCA), validador con restricciones demostradas, solvers (Kociemba en 3x3, óptimos en 2x2/Pyraminx/
  Skewb, reducción en NxN, dos fases en Square-1 y FTO), vista 2D/3D, pintar y «Colocar piezas» (todos salvo Square-1).
- **Limitaciones**: soluciones NxN largas (53 / 106 / 230 / 330 de media en 4x4–7x7; en móvil lento, 11 / 34 / 37 s en 5x5–7x7); Square-1 no óptimo (~11,4 barras);
  Megaminx ~2,5–3 s al resolver; tablas del FTO ~8,5 s en móvil lento; el editor del Square-1 no reorienta colores.
- **Pendiente**: scramble de estado aleatorio del 4x4; NxN y Megaminx más cortos (aristas del 6x6/7x7, ~90 y ~120 giros); comprobar, cuando
  se publique en la web, que el reglamento de 2027 (fecha: 2/1/2027) no cambia respecto al borrador ya comparado; el FTO,
  con un puzzle físico (lista en `docs/decisiones/wca-otros.md`).

### Bandaged Cubes (3x3, 4x4, 5x5)
- **Hay**: bloqueos definidos por el usuario (firma del Bandaged Cube Explorer, enlaces), validación con tres resultados,
  análisis de geometrías con topes de trabajo real y guardado en IndexedDB, scramble práctico (longitud elegible) y
  mezclado, solver, «Colocar piezas», ejemplos (incluido el 5x5 de TheMaoiSha) y «Con tu cubo»: conmutadores,
  conjugados y óptimos para los bloques del usuario en el 3x3, con lo imposible demostrado.
- **Limitaciones**: configuraciones al azar muy enredadas tardan hasta ~20 s en Node (objetivo 10 s), con grupo o tablas
  a veces parciales (se dice); bloques idénticos no se prueban intercambiados al validar; con dos barras, volteos de
  aristas y dos parejas de esquinas existen pero no salen cortos.
- **Pendiente**: «Con tu cubo» para 4x4/5x5; comprobar con cubos físicos algunos algoritmos generados (barra:
  `[D B U F, R]`, `[D F' L2 F D', R2]`) y el 5x5 de TheMaoiSha.

### Shape Mods (Mirror Blocks, Ghost Cube, Fisher, Windmill, Axis, Mastermorphix, Pyramorphix)
- **Hay**: modelo genérico `crearShapeMod`, orientaciones que se ven deducidas de forma y colores, Kociemba + fase de
  centros, pintar, «Colocar piezas», 2D/3D; tetraedros: piezas iguales y un 2x2 por dentro (solver óptimo, tabla completa).
- **Limitaciones**: soluciones de ~29–36 giros (salvo Mirror y Pyramorphix, y cerca del resuelto); medidas del Ghost, Fisher y Windmill supuestas (no publicadas), y las del Mastermorphix (caras planas, cortes a 1/5); pintar
  no cambia la forma; en móvil, en 2D, las caras pequeñas del Ghost cuestan de tocar.
- **Pendiente**: búsqueda con los centros dentro (~25 giros); comprobación con los puzzles físicos.

### Cuboides (3x3x1 Floppy, 3x3x2 Domino, 2x2x3 Tower, 2x2x4, 3x3x4, 3x3x5, Super Floppy)
- **Hay**: modelo genérico `crearCuboide` (también con piezas iguales), cifras de Jaap comprobadas donde las hay, pintar y
  «Colocar piezas»; solver óptimo salvo en el 3x3x4 (~20,3 giros) y el 3x3x5 (~22,5), en dos fases con progreso y
  «Cancelar»; Super Floppy, oficial y de imitación (sin bloqueo), con modelo propio y BFS completo; scrambles del
  3x3x1 de 3 giros o más.
- **Limitaciones**: 2x2x4 y 3x3x5 solo en la versión que no cambia de forma
  (laterales a 180°); en móvil lento, tablas de 6–8 s la primera vez.
- **Pendiente**: comprobar los tres nuevos con puzzles físicos (lista en `docs/decisiones/cuboides.md`); versiones que cambian
  de forma; la imitación del Super Floppy, con el físico.

### Otros (Clover Cube sin y con jumbling, Kilominx, Mixup Cube)
- **Hay**: Clover (cortes esféricos, grupo 6!⁴·2⁸, solver en dos fases con presupuesto de nodos) y Kilominx (geometría y
  notación del Megaminx, estado respecto a una esquina, tres fases combinadas, ~20,8 giros); los dos, en 2D/3D. Clover con jumbling (`#/otros/clover-jumbling`): giros parciales, bloqueos
  con su motivo, «Girar a mano», solver en tres fases, scramble que acaba siempre deformado (~59 giros) y «Colocar piezas» (con forma de cubo).
- **Mixup Cube** (`#/otros/mixup`): 18 huecos iguales, sin bloqueos; vuelta a la forma con distancia exacta y luego el 3x3; se pinta también deformado (3D); «Colocar piezas», con forma de cubo.
- **Limitaciones**: Mixup no óptimo, tablas de ~10 s en móvil lento (~8 son las del 3x3); Kilominx no óptimo; en móvil lento (CPU ×4), ~9 s hasta el primer scramble (~7 s de tablas) y ~1,7 s por solución. Clover con jumbling: no óptimo, no se pinta y sin forma de cubo solo se
  introduce repitiendo los giros.
- **Pendiente**: las cinco pruebas del jumbling que faltan con el físico (3 y 5–8 de `docs/decisiones/clover.md`; la 1, la 2 y la 4 coinciden); medir fps con GPU real; comprobar el Mixup con uno de verdad (bloqueos, proporciones y colores, `docs/decisiones/otros.md`); comprobar los dos con el
  físico (Kilominx: colores, `docs/decisiones/otros.md`).

### Siamese Cubes (Siamese 3, Siamese 6)
- **Hay**: modelo `crearSiames` (dos 3x3 con un bloque compartido fijo; giros legales sacados de la geometría), notación
  «b» del cubo B, validador por mitades, solver propio en dos fases por mitad (~39–40 giros en total; Siamese 3 ~1,3 s,
  Siamese 6 ~0,2 s) con progreso y «Cancelar», scramble de estado aleatorio, 3D, dos redes 2D, «Colocar piezas» por cubo.
- **Limitaciones**: soluciones no óptimas (dos fases por mitad); las piezas de A y B con los mismos colores no se
  distinguen (no importa para resolver); colores de los dos cubos supuestos (esquema estándar con la misma orientación).
- **Pendiente**: lo que Óscar tiene que comprobar con sus cubos (lista en `docs/decisiones/siamese.md`);
  otros pares de 3x3 siameses con otro `desplazamiento`.

### Tutoriales
- **Hay**: único sitio para aprender (el modo Aprender se quitó el 22/12/2026); Tutoriales (`#/tutoriales`) (básicos de los 11 puzzles de la WCA) con 174+ algoritmos comprobados sobre el modelo, consejos de bandaged,
  cuboides, shape mods y Clover, y «Con tu cubo»; cada algoritmo con su diagrama 2D calculado (cenital, red, las dos capas del Square-1 o los centros que giran del Axis).
- **Pendiente**: consejos de bandaged
  con un ejemplo de 4x4/5x5; comprobar con puzzles físicos que los textos se entienden.

### App, diseño, carga y build
- **Hay**: portada y herramientas con Tailwind v4 (un único `@theme`, temas claro y oscuro), secciones con nombres y rutas
  en español, colores personalizados por puzzle, WebGL propio, un solo script para página y Worker, registro perezoso,
  fuentes recortadas; Pages en varios ficheros con hash, `dist/index.html` en un solo fichero (~886 KB).
- **Limitaciones**: con `file://`, dejar un puzzle mientras se resuelve hace esperar al siguiente; primer pintado en frío de Pages ~0,37 s más tarde que el HTML único; maquetar la portada es lo que más CPU gasta en móvil.
- **Pendiente**: service worker / PWA.

### Tests y documentación
- **Hay**: `test:humo` (~5 min en este portátil), `test:solo` (deduce las áreas), Action «Tests (rápido)» repartida en cada push
  con código (~5 min) y nivel `completo` manual (~22 min 54 s); huellas de giros; `estaResuelto` y el reparto de los scrambles, comprobados aparte; topes de longitud en los tests de solver; ningún test ni script de Chromium depende del reloj (`scripts/esperas.py`); documentación partida por áreas y skills del proyecto.
