# Estado del proyecto (29/12/2026)

Situación actual por áreas. El detalle de cada noche y sesión (qué se hizo, medidas, verificación) está en
[docs/historial/estado-sesiones.md](docs/historial/estado-sesiones.md), de la más reciente a la más antigua; las
decisiones, en [DECISIONES.md](DECISIONES.md) (índice por áreas); lo que falta por mirar con los puzzles reales, en
[docs/comprobar-con-fisicos.md](docs/comprobar-con-fisicos.md). Este fichero no debe pasar de 12 KB: al terminar una
sesión, su sección va al principio del historial y aquí solo se actualiza lo que cambie.

## Últimas sesiones (líneas de progreso)

> Sesión «Puppet Cube V2, soluciones cómodas» (29/12/2026): dos fases, esquinas solo con giros de cara y luego lo de dentro con los mínimos (~5) ✔ · parada para comprobar y corregir lo arrastrado ✔ · bastan las esquinas para empezar ✔ · peor caso, de ~12 s a ~1 s ✔ · tests de las áreas, humo, tipos, build y Chromium ✔ · Action rápida ✔ y Pages ✔ · completa lanzada · HTML 1002,8 → 1016,2 KB.

> Sesión «Controles de la solución bajo el cubo» (29/12/2026): velocidades ×0,25, ×0,5 y ×0,75, en una lista, y se cambian a mitad de un giro ✔ · «Skewb 2x2», sin «SuperZ» ✔ · controles, giro que toca y mensajes pegados al dibujo, y la página se coloca al resolver ✔ · tests de las áreas, humo, tipos, build y Chromium ✔ · Action rápida ✔ y Pages ✔ · sin completa (no toca solvers) · HTML 993,2 → 1002,8 KB.

> Sesión «Puppet Cube V2» (29/12/2026): un 3x3 con siete esquinas agrandadas, en Shape Mods, **oculto** (solo por su enlace) ✔ · bloqueos según el sentido, iguales que en un modelo aparte ✔ · scramble de estado aleatorio y solución (~22 giros, ~1,5 s) ✔ · vista separada y «Colocar piezas» guiado, con piezas sin ver ✔ · consejos ✔ · tests de las áreas, humo, tipos, build y Chromium ✔ · Action rápida ✔ y Pages ✔ · completa lanzada · HTML 949,4 → 993,2 KB.

## Comprobación pendiente al empezar la próxima sesión
- Suite completa [52554605977](https://github.com/Manker-73/Cubo-solver/actions/runs/52554605977), lanzada en la sesión del Puppet con soluciones cómodas.

## Situación por áreas

### WCA Puzzles (2x2–7x7, Pyraminx, Skewb, Square-1, Megaminx, FTO)
- **Hay**: scrambles (estado aleatorio en 2x2, 3x3, Pyraminx, Skewb, Square-1 y FTO; movimientos aleatorios en 4x4–7x7
  y Megaminx, como la WCA), validador con restricciones demostradas, solvers (Kociemba en 3x3, óptimos en 2x2/Pyraminx/
  Skewb, reducción en NxN, dos fases en Square-1 y FTO), vista 2D/3D, pintar y «Colocar piezas» (todos salvo Square-1).
- **Limitaciones**: soluciones NxN largas (53 / 106 / 230 / 330 de media en 4x4–7x7; en móvil lento, 11 / 34 / 37 s en 5x5–7x7); Square-1 no óptimo (~11,4 barras);
  Megaminx ~2,5–3 s al resolver; tablas del FTO ~8,5 s en móvil lento; el editor del Square-1 no reorienta colores.
- **Pendiente**: scramble de estado aleatorio del 4x4; NxN y Megaminx más cortos (aristas del 6x6/7x7, ~90 y ~120 giros); comprobar, cuando
  se publique en la web, que el reglamento de 2027 (fecha: 2/1/2027) no cambia respecto al borrador ya comparado.

### Bandaged Cubes (3x3, 4x4, 5x5)
- **Hay**: bloqueos definidos por el usuario (firma del Bandaged Cube Explorer, enlaces), validación con tres resultados,
  análisis de geometrías con topes de trabajo real y guardado en IndexedDB, scramble práctico (longitud elegible) y
  mezclado, solver, «Colocar piezas», ejemplos (incluido el 5x5 de TheMaoiSha) y «Con tu cubo»: conmutadores,
  conjugados y óptimos para los bloques del usuario en el 3x3, con lo imposible demostrado.
- **Limitaciones**: configuraciones al azar muy enredadas tardan hasta ~20 s en Node (objetivo 10 s), con grupo o tablas
  a veces parciales (se dice); bloques idénticos no se prueban intercambiados al validar; con dos barras, volteos de
  aristas y dos parejas de esquinas existen pero no salen cortos.
- **Pendiente**: «Con tu cubo» para 4x4/5x5.

### Shape Mods (Mirror Blocks, Fisher, Windmill, Axis, Mastermorphix, Pyramorphix)
- **Hay**: modelo genérico `crearShapeMod`, orientaciones que se ven deducidas de forma y colores, Kociemba + fase de
  centros, pintar, «Colocar piezas», 2D/3D; tetraedros: piezas iguales y un 2x2 por dentro (solver óptimo, tabla completa).
- **Limitaciones**: soluciones de ~29–36 giros (salvo Mirror y Pyramorphix, y cerca del resuelto: el Mastermorphix, óptimo hasta 7); medidas supuestas (no publicadas) en el Windmill y el Mastermorphix
  (redondeado a ojo, solo en 3D; cortes a 1/5); pintar no cambia la forma.
- **Puppet Cube V2** (`#/shapemods/puppet-v2`), **oculto**, en pruebas (`OCULTOS`): bloqueos según el sentido (`R2` y `R2'`); solución en dos fases (~23,5 giros; en la segunda, ~5 de cara) con una parada para corregir lo arrastrado; ~0,1 s, ~1 s la peor; diseñador sin confirmar.
- **Pendiente**: que Óscar pruebe las dos fases del Puppet con el suyo y decida si sale; en los demás, búsqueda con los centros dentro (~25 giros).

### Cuboides (3x3x1 Floppy, 3x3x2 Domino, 2x2x3 Tower, 2x2x4, 3x3x4, 3x3x5, Super Floppy)
- **Hay**: modelo genérico `crearCuboide` (también con piezas iguales), cifras de Jaap comprobadas donde las hay, pintar y
  «Colocar piezas»; solver óptimo salvo en el 3x3x4 (~20,3 giros) y el 3x3x5 (~22,5), en dos fases con progreso y
  «Cancelar»; Super Floppy, oficial y de imitación (sin bloqueo), con modelo propio y BFS completo; scrambles del
  3x3x1 de 3 giros o más.
- **Limitaciones**: 2x2x4 y 3x3x5 solo en la versión que no cambia de forma
  (laterales a 180°); en móvil lento, tablas de 6–8 s la primera vez.
- **Pendiente**: versiones que cambian de forma.

### Otros (Clover Cube sin y con jumbling, Kilominx, Mixup Cube, Time Machine, Skewb 2x2)
- **Hay**: Clover (cortes esféricos, grupo 6!⁴·2⁸, solver en dos fases con presupuesto de nodos) y Kilominx (geometría y
  notación del Megaminx, estado respecto a una esquina, tres fases combinadas, ~20,8 giros); los dos, en 2D/3D. Clover con jumbling (`#/otros/clover-jumbling`): giros parciales, bloqueos
  con su motivo, «Girar a mano», solver en tres fases, scramble que acaba siempre deformado (~59 giros) y «Colocar piezas» (con forma de cubo).
- **Mixup Cube** (`#/otros/mixup`): 18 huecos iguales, sin bloqueos; vuelta a la forma con distancia exacta y luego el 3x3; se pinta también deformado (3D); «Colocar piezas», con forma de cubo.
- **Time Machine** (`#/otros/time-machine`): versión sin números, comprobada con la física; esquinas y diales a la vez con una búsqueda en haz (~65 giros, óptima a 5 o menos del resuelto); «Rellenar dial», «Colocar piezas» y girar a mano capas y diales.
- **Skewb 2x2** (`#/otros/skewb-2x2`): 8 esquinas y 24 triángulos, sin bloqueos; junta triángulos y esquinas con un haz y acaba con la tabla del 2x2 (~25 giros, óptima a 7 o menos del resuelto); esquinas con tres letras (`URF`).
- **Limitaciones**: Skewb 2x2 no óptimo (~1 s; ~4 s en móvil lento); sus cortes y colores, deducidos. Time Machine no óptima, ~4 s por solución (~17 s en móvil lento, con «Cancelar»); medidas del dial a ojo. Mixup no óptimo, tablas de ~10 s en móvil lento (~8 son las del 3x3); Kilominx no óptimo; en móvil lento (CPU ×4), ~9 s hasta el primer scramble (~7 s de tablas) y ~1,7 s por solución. Clover con jumbling: no óptimo, no se pinta y sin forma de cubo solo se
  introduce repitiendo los giros.
- **Pendiente**: medir fps con GPU real; Skewb 2x2, mirar los giros con uno de verdad o en un vídeo.

### Siamese Cubes (Siamese 3, Siamese 6)
- **Hay**: modelo `crearSiames` (dos 3x3 con un bloque compartido fijo; giros legales sacados de la geometría), notación
  «b» del cubo B, validador por mitades, solver propio en dos fases por mitad (~39–40 giros en total; Siamese 3 ~1,3 s,
  Siamese 6 ~0,2 s) con progreso y «Cancelar», scramble de estado aleatorio, 3D, dos redes 2D, «Colocar piezas» por cubo.
- **Limitaciones**: soluciones no óptimas (dos fases por mitad); las piezas de A y B con los mismos colores no se
  distinguen (no importa para resolver); colores de los dos cubos supuestos (esquema estándar con la misma orientación).
- **Pendiente**: otros pares de 3x3 siameses con otro `desplazamiento`.

### Tutoriales
- **Hay**: único sitio para aprender (el modo Aprender se quitó el 22/12/2026); Tutoriales (`#/tutoriales`) (básicos de los 11 puzzles de la WCA) con 174+ algoritmos comprobados sobre el modelo, consejos de bandaged,
  cuboides, shape mods, Clover, Time Machine y Skewb 2x2, y «Con tu cubo»; cada algoritmo con su diagrama 2D calculado (cenital, red, las dos capas del Square-1 o los centros que giran del Axis), y cada giro que usan, dibujado con su flecha en «Notación» (ampliable y explicado; desde detrás o desde abajo si no se vería su capa).
- **Pendiente**: consejos de bandaged
  con un ejemplo de 4x4/5x5.

### App, diseño, carga y build
- **Hay**: portada y herramientas con Tailwind v4 (un único `@theme`, temas claro y oscuro), secciones con nombres y rutas
  en español, colores personalizados por puzzle, WebGL propio, un solo script para página y Worker, registro perezoso,
  fuentes recortadas; Pages en varios ficheros con hash, `dist/index.html` en un solo fichero (~1016 KB).
- **Limitaciones**: con `file://`, dejar un puzzle mientras se resuelve hace esperar al siguiente; primer pintado en frío de Pages ~0,37 s más tarde que el HTML único; maquetar la portada es lo que más CPU gasta en móvil.
- **Pendiente**: service worker / PWA.

### Tests y documentación
- **Hay**: `test:humo` (~5 min en este portátil), `test:solo` (deduce las áreas), Action «Tests (rápido)» repartida en cada push
  con código (~5 min) y nivel `completo` manual (~22 min 54 s); huellas de giros; `estaResuelto` y el reparto de los scrambles, comprobados aparte; topes de longitud en los tests de solver; ningún test ni script de Chromium depende del reloj (`scripts/esperas.py`); documentación partida por áreas y skills del proyecto.
