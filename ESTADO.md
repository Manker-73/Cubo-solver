# Estado del proyecto (23/12/2026)

Situación actual por áreas. El detalle de cada noche y sesión (qué se hizo, medidas, verificación) está en
[docs/historial/estado-sesiones.md](docs/historial/estado-sesiones.md), de la más reciente a la más antigua; las
decisiones, en [DECISIONES.md](DECISIONES.md) (índice por áreas). Este fichero no debe pasar de 12 KB: al terminar una
sesión, su sección va al principio del historial y aquí solo se actualiza lo que cambie.

## Últimas sesiones (líneas de progreso)

> Sesión «publicar el Clover con jumbling» (23/12/2026): publicado en Otros y en la portada, con una nota en vez del aviso de beta ✔ · tres pruebas de Óscar con el físico coinciden; faltan cinco · artifact de claude.ai retirado del build, los scripts y las reglas ✔ · `dist/index.html` y Pages idénticos sin él ✔ · `test:solo`, `test:humo`, tipos, build y Chromium ✔ · Action rápida y Pages ✔ · HTML 845,2 → 845,5 KB.

> Sesión «Clover Cube con jumbling (beta)» (23/12/2026): puzzle oculto, solo por enlace (`#/otros/clover-jumbling`), con aviso ✔ · bloqueos y ángulos calculados desde la geometría, **sin comprobar con el físico** · grupo con forma de cubo 24!·2¹¹ (cota inferior) ✔ · solver desde cualquier forma, 600 de 600 casos, ~51–55 giros en ~0,25 s ✔ · Clover sin jumbling sin cambios ✔ · sabotaje, `test:solo`, `test:humo`, tipos, build y Chromium ✔ · Action rápida y Pages ✔ · completa ✔ · HTML 819,2 → 845,2 KB.

> Sesión «más shape mods» (23/12/2026): Mastermorphix (3x3 por dentro) y Pyramorphix (2x2) en Shape Mods ✔ · posiciones = Wikipedia y Jaap, y el reparto por giros del Pyramorphix = Jaap ✔ · soluciones de ~33 giros y óptimas (~6,6) ✔ · shape mods anteriores sin cambios (mismas huellas) ✔ · sabotaje, `test:solo`, `test:humo`, tipos, build y Chromium ✔ · Action rápida y Pages ✔ · completa lanzada · HTML 813,4 → 819,2 KB.

## Comprobación pendiente al empezar la próxima sesión
- Action rápida (51343402148) y Pages (51343402012) de «publicar el Clover con jumbling», commit `13c9f1e`: terminaron bien ✔.
- Sesión «cubos casi resueltos» empezada el 23/12/2026 a las 15:10.
- Nada en marcha: la completa del Clover con jumbling (51282764459, commit `b3da65a`) y la de «más shape mods» (51276243777) terminaron bien ✔.

## Situación por áreas

### WCA Puzzles (2x2–7x7, Pyraminx, Skewb, Square-1, Megaminx, FTO)
- **Hay**: scrambles (estado aleatorio en 2x2, 3x3, Pyraminx, Skewb, Square-1 y FTO; movimientos aleatorios en 4x4–7x7
  y Megaminx, como la WCA), validador con restricciones demostradas, solvers (Kociemba en 3x3, óptimos en 2x2/Pyraminx/
  Skewb, reducción en NxN, dos fases en Square-1 y FTO), vista 2D/3D, pintar y «Colocar piezas» (todos salvo Square-1).
- **Limitaciones**: a 1–3 giros del resuelto, soluciones más largas de lo debido en 3x3, NxN, FTO y Square-1 (WCA-1, 2 y 4 del repaso);
  soluciones NxN largas (53 / 109 / 256 / 356 de media en 4x4–7x7); Square-1 no óptimo (~11,4 barras);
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

### Shape Mods (Mirror Blocks, Ghost Cube, Fisher, Windmill, Axis, Mastermorphix, Pyramorphix)
- **Hay**: modelo genérico `crearShapeMod`, orientaciones que se ven deducidas de forma y colores, Kociemba + fase de
  centros, pintar, «Colocar piezas», 2D/3D; tetraedros: piezas iguales y un 2x2 por dentro (solver óptimo, tabla completa).
- **Limitaciones**: soluciones de ~29–36 giros (salvo Mirror y Pyramorphix), también a un giro del resuelto en el Fisher (OTR-2) y el Mirror (OTR-3); medidas del Ghost, Fisher y Windmill supuestas (no publicadas), y las del Mastermorphix (caras planas, cortes a 1/5); pintar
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

### Otros (Clover Cube sin y con jumbling, Kilominx)
- **Hay**: Clover (cortes esféricos, grupo 6!⁴·2⁸, solver en dos fases con presupuesto de nodos) y Kilominx (geometría y
  notación del Megaminx, estado respecto a una esquina, tres fases combinadas, ~20,8 giros); los dos, en 2D/3D. Clover con jumbling (`#/otros/clover-jumbling`): giros parciales, bloqueos
  con su motivo, «Girar a mano», solver en tres fases y «Colocar piezas» (con forma de cubo).
- **Limitaciones**: Kilominx no óptimo; en móvil lento (CPU ×4), ~9 s hasta el primer scramble (~7 s de tablas) y ~1,7 s por solución. Clover con jumbling: no óptimo, no se pinta y sin forma de cubo solo se
  introduce repitiendo los giros.
- **Pendiente**: las cinco pruebas del jumbling que faltan con el físico (3 y 5–8 de `docs/decisiones/clover.md`; la 1, la 2 y la 4 coinciden); medir fps con GPU real; comprobar los dos con el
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
- **Hay**: único sitio para aprender (el modo Aprender se quitó el 22/12/2026); Tutoriales (`#/tutoriales`) con 166+ algoritmos comprobados sobre el modelo, consejos de bandaged,
  cuboides, shape mods y Clover, y «Con tu cubo»; cada algoritmo con su diagrama 2D calculado (cenital, red, las dos capas del Square-1 o los centros que giran del Axis).
- **Pendiente**: tutorial del FTO; consejos de bandaged
  con un ejemplo de 4x4/5x5; comprobar con puzzles físicos que los textos se entienden.

### App, diseño, carga y build
- **Hay**: portada y herramientas con Tailwind v4 (un único `@theme`, temas claro y oscuro), secciones con nombres y rutas
  en español, colores personalizados por puzzle, WebGL propio, un solo script para página y Worker, registro perezoso,
  fuentes recortadas; Pages en varios ficheros con hash, `dist/index.html` en un solo fichero (~845 KB).
- **Limitaciones**: primer pintado en frío de Pages ~0,37 s más tarde que el HTML único; maquetar la portada es lo que más CPU gasta en móvil.
- **Pendiente**: service worker / PWA.

### Tests y documentación
- **Hay**: `test:humo` (~5 min en este portátil), `test:solo` (deduce las áreas), Action «Tests (rápido)» repartida en cada push
  con código (~5 min) y nivel `completo` manual (~22 min 54 s); huellas de giros; topes de longitud en los tests de solver; ningún test ni script de Chromium depende del reloj (`scripts/esperas.py`); documentación partida por áreas y skills del proyecto.
