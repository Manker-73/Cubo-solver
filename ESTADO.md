# Estado del proyecto (20/12/2026)

Situación actual por áreas. El detalle de cada noche y sesión (qué se hizo, medidas, verificación) está en
[docs/historial/estado-sesiones.md](docs/historial/estado-sesiones.md), de la más reciente a la más antigua; las
decisiones, en [DECISIONES.md](DECISIONES.md) (índice por áreas). Este fichero no debe pasar de 12 KB: al terminar una
sesión, su sección va al principio del historial y aquí solo se actualiza lo que cambie.

## Últimas sesiones (líneas de progreso)

> Sesión rápida «dieta de documentación» (20/12/2026): ESTADO.md corto + historial completo en `docs/historial/` ✔ · DECISIONES.md partido en 12 ficheros por áreas (`docs/decisiones/`) con índice ✔ · ARQUITECTURA.md con índice y tres secciones grandes en `docs/arquitectura/` ✔ · skills `puzzle-nuevo`, `cierre-de-sesion` y `comprobacion-visual` en `.claude/skills/` ✔ · CLAUDE.md ≤ 10 KB ✔ · comprobación de que no se pierde ninguna línea y de los enlaces relativos (`scripts/comprobar-docs.py`) ✔ · `test:humo` ✔ · `src/` sin cambios.

> Sesión rápida «color de Tutoriales y botones con transparencia» (19/12/2026): Tutoriales morado (`oklch(55% 0.2 300)`, texto blanco 4,91:1) ✔ · botones de las tarjetas blancos al 70 % / 90 % con el ratón / opacos al pulsar, foco casi negro ✔ · test de contraste con las clases reales en los dos temas y sabotaje ✔ · `test:humo` 81/81, app 58 + 4 ✔ · Chromium 360/768/1280 claro y oscuro ✔ · HTML 804,7 KB (+0,1).

> Sesión «conmutadores y conjugados para tu 3x3 bandaged» (18–19/12/2026): buscador en el Worker (conmutadores [A, B], potencias, conjugados [S: X] y óptimos del BFS; presupuesto en pasos, determinista) ✔ · tipos imposibles demostrados con Schreier–Sims (p. ej. 3-ciclo de esquinas con la barra: 120 colocaciones) ✔ · conjugado para una pieza ✔ · «Con tu cubo» en los consejos (giros libres y qué bloques los impiden, algoritmos por tipo, Ver, Probar, Cancelar) y enlace desde Bandaged Cubes ✔ · ejemplo «5x5 de TheMaoiSha» con crédito ✔ · tests del buscador 31/31 + app ✔ · sabotaje ✔ · `test:humo` ✔ · Chromium 6 combinaciones sin fallos ✔ · CPU ×4: hasta 8,7 s con el análisis ✔ · HTML 766,6 → 804,6 KB · Action «Tests (rápido)» ✔ (e487075; la de 5405c72 falló por un falso «vendado» en los textos visibles, arreglado) · Pages ✔ · artifact actualizado.

## Comprobación pendiente al empezar la próxima sesión
- Action «Tests (rápido)» y Pages de los commits de la sesión «dieta de documentación» (sesión rápida: no se esperó).
- Suite completa (`npm test`, nivel `completo` en GitHub) no lanzada desde la noche 19: conviene lanzarla la próxima vez
  que se toquen solvers, modelos o bloqueos.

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

### Cuboides (3x3x1 Floppy, 3x3x2 Domino, 2x2x3 Tower, Super Floppy)
- **Hay**: modelo genérico `crearCuboide`, cifras de Jaap comprobadas, solver óptimo, pintar y «Colocar piezas»;
  Super Floppy con modelo propio y BFS completo.
- **Limitaciones**: el scramble del 3x3x1 puede ser de 1 giro (2 %); 2x2x4/3x3x4/3x3x5 necesitan piezas que se ven
  iguales en `identificar`.
- **Pendiente**: esos cuboides más grandes; Super Floppy imitación (sin bloqueo); modo aprender.

### Otros (Clover Cube sin jumbling)
- **Hay**: cortes esféricos, grupo 6!⁴·2⁸, solver en dos fases con presupuesto de nodos, 2D/3D.
- **Pendiente**: jumbling (preparado, ver `docs/decisiones/clover.md`); medir fps con GPU real; comprobar con el físico.

### Modo aprender y Tutoriales
- **Hay**: métodos en español para 2x2, 3x3 (Principiantes, CFOP), 4x4, 5x5, Pyraminx, Skewb y Square-1 con objetivos
  comprobados; Tutoriales (`#/tutoriales`) con 166+ algoritmos comprobados sobre el modelo, consejos de bandaged,
  cuboides, shape mods y Clover, y «Con tu cubo».
- **Pendiente**: modo aprender en Megaminx, 6x6/7x7, FTO, cuboides y shape mods; tutorial del FTO; consejos de bandaged
  con un ejemplo de 4x4/5x5; comprobar con puzzles físicos que los textos se entienden.

### App, diseño, carga y build
- **Hay**: portada y herramientas con Tailwind v4 (un único `@theme`, temas claro y oscuro), secciones con nombres y rutas
  en español, colores personalizados por puzzle, WebGL propio, un solo script para página y Worker, registro perezoso,
  fuentes recortadas; Pages en varios ficheros con hash, `dist/index.html` y `dist/artifact.html` en un solo fichero
  (~805 KB).
- **Limitaciones**: primer pintado en frío de Pages +0,4–0,75 s; maquetar la portada es lo que más CPU gasta en móvil.
- **Pendiente**: service worker / PWA.

### Tests y documentación
- **Hay**: `test:humo` (~8 min en este portátil), `test:solo`, Action «Tests (rápido)» en cada push y nivel `completo`
  manual; huellas de giros; ningún test depende del reloj; documentación partida por áreas y skills del proyecto.
