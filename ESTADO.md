# Estado del proyecto (22/12/2026)

Situación actual por áreas. El detalle de cada noche y sesión (qué se hizo, medidas, verificación) está en
[docs/historial/estado-sesiones.md](docs/historial/estado-sesiones.md), de la más reciente a la más antigua; las
decisiones, en [DECISIONES.md](DECISIONES.md) (índice por áreas). Este fichero no debe pasar de 12 KB: al terminar una
sesión, su sección va al principio del historial y aquí solo se actualiza lo que cambie.

## Últimas sesiones (líneas de progreso)

> Sesión «cuboides 2x2x4, 3x3x4 y 3x3x5» (22/12/2026): piezas iguales en `identificar` ✔ · 2x2x4 óptimo (203.212.800 posiciones, número de Dios 20, 14,0 giros) ✔ · 3x3x4 (= Jaap, 41.295.442.083.840.000; ~20,3 giros) y 3x3x5 (1.982.181.220.024.320.000; ~22,5) en dos fases ✔ · tablas ≤ 18 MB y ≤ 7,8 s con CPU ×4 ✔ · revisor independiente: 6 hallazgos arreglados ✔ · huellas y sabotajes ✔ · `test:humo` ✔ · Chromium 360/768/1280 ✔ · HTML 850,5 → 875,2 KB · suite completa y Action, sin esperar.

> Sesión corta «anclas y diagramas del Square-1» (20/12/2026): anclas de la portada bajo la cabecera con su altura real (`--alto-cabecera` medida, `scroll-mt-(--alto-cabecera)`), también entrando con la URL (se recoloca al cargar las fuentes) ✔ · `scripts/comprobar-anclas.py` 360/768/1280 claro y oscuro, 66 casos, con sabotaje ✔ · diagramas propios de los 7 algoritmos del Square-1 (`diagrama-square1.js`: capa U desde arriba y D desde abajo, forma real, corte, flechas) ✔ · test contra el motor de ids y el `efecto`, con sabotaje ✔ · `test:humo`, `test:solo tutoriales app diseno` ✔ · Chromium diagramas 0 fallos ✔ · sin diagrama: solo el Axis · HTML 845,4 → 850,5 KB.

> Sesión «diagramas de los algoritmos» (20/12/2026): diagrama 2D calculado junto a cada algoritmo de Tutoriales (`src/tutoriales/diagrama.js`) ✔ · cenital en cubos y Megaminx si solo cambia la capa U (116), red del puzzle en lo demás (53, bandaged con sus bloques) y en «Con tu cubo» ✔ · solo lo afectado a color, el resto en gris del tema; flechas y marcas de giro con halo (≥ 3:1) ✔ · perezosos, ampliables, «Girar la vista» ✔ · sin diagrama: Square-1 y Axis (estado no es de pegatinas) ✘ · test contra el algoritmo aplicado y su `efecto`, con sabotaje ✔ · `test:humo` ✔ · Chromium 360/768/1280 claro y oscuro, 0 fallos ✔ · abrir el 3x3: ~30 ms / ~250 ms (CPU ×4) · HTML 831,5 → 845,4 KB · Action «Tests (rápido)» ✔ · Pages ✔ · artifact actualizado.

## Comprobación pendiente al empezar la próxima sesión
- Suite completa (nivel `completo`, ~114 min) de la sesión «cuboides 2x2x4, 3x3x4 y 3x3x5»: run **51155511876**, commit
  e0a0969. No se esperó: comprobar el resultado antes de seguir.
- Action «Tests (rápido)» de ese mismo commit: run **51155483872**. Tampoco se esperó. Artifact ya actualizado.
- (Hecho el 22/12/2026: la Action «Tests (rápido)» de «anclas y diagramas del Square-1», run 50666761999, pasó.)

## Situación por áreas

### WCA Puzzles (2x2–7x7, Pyraminx, Skewb, Square-1, Megaminx, FTO)
- **Hay**: scrambles (estado aleatorio en 2x2, 3x3, Pyraminx, Skewb, Square-1 y FTO; movimientos aleatorios en 4x4–7x7
  y Megaminx, como la WCA), validador con restricciones demostradas, solvers (Kociemba en 3x3, óptimos en 2x2/Pyraminx/
  Skewb, reducción en NxN, dos fases en Square-1 y FTO), vista 2D/3D, pintar y «Colocar piezas» (todos salvo Square-1).
- **Limitaciones**: soluciones NxN largas (55 / 109 / 256 / 356 de media en 4x4–7x7); Square-1 no óptimo (~11,4 barras);
  Megaminx ~2,5–3 s al resolver; tablas del FTO ~8,5 s en móvil lento; el editor del Square-1 no reorienta colores.
- **Pendiente**: scramble de estado aleatorio del 4x4; NxN y Megaminx más cortos (oblicuos del 6x6/7x7); revisar la
  notación del FTO con el reglamento oficial de 2027 (sale el 1/1/2027); comprobar colores y sentido de giro del FTO
  con un puzzle físico.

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

### Shape Mods (Mirror Blocks, Ghost Cube, Fisher, Windmill, Axis)
- **Hay**: modelo genérico `crearShapeMod`, orientaciones que se ven deducidas de forma y colores, Kociemba + fase de
  centros, pintar, «Colocar piezas», 2D/3D.
- **Limitaciones**: soluciones de ~29–36 giros; medidas del Ghost, Fisher y Windmill supuestas (no publicadas); pintar
  no cambia la forma; en móvil, en 2D, las caras pequeñas del Ghost cuestan de tocar.
- **Pendiente**: búsqueda con los centros dentro (~25 giros); modo aprender; comprobación con los puzzles físicos.

### Cuboides (3x3x1 Floppy, 3x3x2 Domino, 2x2x3 Tower, 2x2x4, 3x3x4, 3x3x5, Super Floppy)
- **Hay**: modelo genérico `crearCuboide` (también con piezas iguales), cifras de Jaap comprobadas donde las hay, pintar y
  «Colocar piezas»; solver óptimo salvo en el 3x3x4 (~20,3 giros) y el 3x3x5 (~22,5), en dos fases con progreso y
  «Cancelar»; Super Floppy con modelo propio y BFS completo.
- **Limitaciones**: el scramble del 3x3x1 puede ser de 1 giro (2 %); 2x2x4 y 3x3x5 solo en la versión que no cambia de forma
  (laterales a 180°); en móvil lento, tablas de 6–8 s la primera vez.
- **Pendiente**: comprobar los tres nuevos con puzzles físicos (lista en `docs/decisiones/cuboides.md`); versiones que cambian
  de forma; Super Floppy imitación (sin bloqueo); modo aprender.

### Otros (Clover Cube sin jumbling)
- **Hay**: cortes esféricos, grupo 6!⁴·2⁸, solver en dos fases con presupuesto de nodos, 2D/3D.
- **Pendiente**: jumbling (preparado, ver `docs/decisiones/clover.md`); medir fps con GPU real; comprobar con el físico.

### Siamese Cubes (Siamese 3, Siamese 6)
- **Hay**: modelo `crearSiames` (dos 3x3 con un bloque compartido fijo; giros legales sacados de la geometría), notación
  «b» del cubo B, validador por mitades, solver propio en dos fases por mitad (~39–40 giros en total; Siamese 3 ~1,3 s,
  Siamese 6 ~0,2 s) con progreso y «Cancelar», scramble de estado aleatorio, 3D, dos redes 2D, «Colocar piezas» por cubo.
- **Limitaciones**: soluciones no óptimas (dos fases por mitad); las piezas de A y B con los mismos colores no se
  distinguen (no importa para resolver); colores de los dos cubos supuestos (esquema estándar con la misma orientación).
- **Pendiente**: lo que Óscar tiene que comprobar con sus cubos (lista en `docs/decisiones/siamese.md`); modo aprender;
  otros pares de 3x3 siameses con otro `desplazamiento`.

### Modo aprender y Tutoriales
- **Hay**: métodos en español para 2x2, 3x3 (Principiantes, CFOP), 4x4, 5x5, Pyraminx, Skewb y Square-1 con objetivos
  comprobados; Tutoriales (`#/tutoriales`) con 166+ algoritmos comprobados sobre el modelo, consejos de bandaged,
  cuboides, shape mods y Clover, y «Con tu cubo»; cada algoritmo con su diagrama 2D calculado (cenital, red o, en el Square-1, sus dos capas), salvo el del Axis.
- **Pendiente**: diagrama del Axis (solo gira centros); modo aprender en Megaminx, 6x6/7x7, FTO, cuboides y shape mods; tutorial del FTO; consejos de bandaged
  con un ejemplo de 4x4/5x5; comprobar con puzzles físicos que los textos se entienden.

### App, diseño, carga y build
- **Hay**: portada y herramientas con Tailwind v4 (un único `@theme`, temas claro y oscuro), secciones con nombres y rutas
  en español, colores personalizados por puzzle, WebGL propio, un solo script para página y Worker, registro perezoso,
  fuentes recortadas; Pages en varios ficheros con hash, `dist/index.html` y `dist/artifact.html` en un solo fichero
  (~875 KB).
- **Limitaciones**: primer pintado en frío de Pages +0,4–0,75 s; maquetar la portada es lo que más CPU gasta en móvil.
- **Pendiente**: service worker / PWA.

### Tests y documentación
- **Hay**: `test:humo` (~8 min en este portátil), `test:solo`, Action «Tests (rápido)» en cada push y nivel `completo`
  manual; huellas de giros; ningún test depende del reloj; documentación partida por áreas y skills del proyecto.
