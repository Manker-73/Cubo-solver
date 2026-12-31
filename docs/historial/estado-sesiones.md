<!-- índice: historial de ESTADO.md -->
> Historial completo de noches y sesiones, de la más reciente a la más antigua (antes en [ESTADO.md](../../ESTADO.md)).
> Cada sesión nueva añade su sección justo debajo de este aviso. Texto movido sin cambios.

## Sesión «Publicar el Puppet» (31/12/2026, rápida)

Decisiones: `docs/decisiones/shapemods.md`, `app-y-ui.md` y `cuboides.md`.

### Hecho
- **Puppet Cube V2 publicado**: el último de Shape Mods en el registro; sale en el selector, la portada, los textos de la sección y Tutoriales. `OCULTOS` queda vacío. Misma ruta.
- **Sin anuncios de lo que viene**: fuera `PUZZLES_PRONTO`, su tipo y su chip, los «más pronto» de `secciones.js`, «Más en camino» de la portada y el «Próximamente» del panel «Resolver».
- **Super Floppy V2**, antes «Super Floppy (imitación)»; la diferencia, en la descripción de los dos y en los consejos. Mismo id y misma ruta.

### Verificación
- Áreas shapemods, puppet-v2, cuboides, registro, app, diseno, colores, comprobaciones y tutoriales, humo (104) y tipos ✔, sin cambios en `tests/huellas.json`. Un fallo, ya arreglado: un test contaba 17 tarjetas en Tutoriales y ahora son 18.
- Tests nuevos: ningún texto visible anuncia lo que viene (con sabotaje) y la diferencia entre los dos Super Floppy.
- Chromium: `comprobar-secciones-es.py` (ahora busca también anuncios y huecos en las tarjetas y el selector; todas las secciones a 360, 768 y 1280, oscuro y claro), `comprobar-tutoriales.py`, `comprobar-diseno.py`,
  `comprobar-puppet-v2.py`, y `comprobar-cuboides.py` y `comprobar-shapemods.py` con dos puzzles cada uno (los dos Super Floppy; Mirror y Pyramorphix): sin fallos.
- `dist/index.html`: 1016,2 → 1015,2 KB. Action rápida 53005788603 y Pages 53005788429 ✔. Sin completa: no se tocan solvers, modelos ni bloqueos.

## Sesión «Puppet Cube V2, soluciones cómodas» (29/12/2026)

Decisiones: `docs/decisiones/shapemods.md`. Sigue **oculto**.

### Hecho
- **Dos fases** con una parada: las esquinas, solo con giros de cara; con el cubo formado, aristas y centros con los mínimos giros de cara. Sustituye a la solución anterior.
- **Parada**: la reproducción se para, enseña el lado donde se ve lo de dentro y pregunta si coincide; corregir no pide las esquinas otra vez.
- **Meter un cubo mezclado**: bastan las esquinas; lo demás se pide con el cubo formado.
- Aviso de sujetar la capa del medio (página, mensajes de cada fase y consejos) y consejos en el orden de las dos fases.

### Medidas (este PC)
| | Antes | Ahora |
|---|---|---|
| Giros en total, media / máximo | 22,4 / 27 (43 casos) | 23,5 / 29 (627 casos) |
| Fase 1: de cara · de M, E y S | 13,2 / 18 · 1,5 / 3 | 11,7 / 18 · 0 |
| Fase 2: de cara · de M, E y S | 4,3 / 6 · 3,5 / 5 | 5,1 / 7 · 6,8 / 11 |
| Tiempo, media / peor | 1,1 / 3,3 s | 0,06 / 1,0 s |
| Cubo formado y lo de dentro mezclado: giros | 27,9 / 35 (sesión anterior) | 16,7 de media: 7,5 / 8 de cara y 9,2 / 13 de M, E y S (311 casos) |
| … tiempo | hasta 12,5 s (sesión anterior) | 0,17 / 1,0 s |
| Meter un cubo mezclado: antes de empezar | 7 esquinas y 14 colores | 7 esquinas |
| … con el cubo formado | — | 14 colores |
| … preguntas, media / máximo | 6,4–6,6 / 9 | 6,3–6,4 / 9 |
| … giros para ir mirando | 3,4 / 7, también de cara | 2,1 / 3, solo de M, E y S |

- Tablas: 15,7 → 17,8 MB; ~2 s aquí, ~8 s con CPU ×4 (calculado, no medido).
- `dist/index.html`: 1002,8 → 1016,2 KB.

### Verificación
- `test:solo` (app, puppet-v2, tutoriales, colocar, cancelación), humo (102) y tipos ✔, sin cambios en `tests/huellas.json`. Tests nuevos: fase 1 sin M, E ni S; nunca más de una capa fuera en la fase 2;
  nunca más giros de cara que un camino conocido; arrastres al azar en la fase 1, corregidos en la parada; el orden de los consejos.
- `scripts/comprobar-puppet-v2.py` (recorrido entero) a 360, 768 y 1280, oscuro y claro, y `comprobar-controles.py` con el Puppet: sin fallos.
- Los tests encontraron cuatro cosas, ya arregladas: el texto nuevo había ido a los consejos del Time Machine, una secuencia de ejemplo en un texto, la búsqueda que no miraba si se cancelaba y dos giros donde bastaba uno.
  La Action rápida 52552746296 falló por esto último.
- Action rápida 52554588469 y Pages 52554588446 ✔. Completa 52554605977, lanzada sin esperarla.
- Pendiente: que Óscar pruebe las dos fases con el suyo. Tablas con CPU ×4, solo calculadas.

## Sesión «Controles de la solución bajo el cubo» (29/12/2026)

Decisiones: `docs/decisiones/app-y-ui.md` y, el nombre del Skewb 2x2, `docs/decisiones/otros.md`.

### Hecho
- **Velocidades**: siete (×0,25 a ×8) en una lista, en el scramble, la solución y los tutoriales. Se pueden cambiar a mitad de un giro o de una pausa.
- **Skewb 2x2**: sin «SuperZ» en los textos visibles. El test nuevo encontró uno más, en las fuentes de los consejos («Super Z»).
- **Controles de la solución** pegados al dibujo, con el giro que toca y los siguientes; ahí salen también los mensajes y las preguntas del Puppet Cube V2.
  Al resolver, la página se coloca para verlo todo, salvo que el usuario la haya movido.
- **Arreglo**: al volver a resolver, la solución anterior seguía a la vista, sin responder, hasta que llegaba la nueva.

### Verificación
- `test:solo` (app, skewb-2x2, diseno, registro, 3d, comprobaciones), humo (102 tests) y tipos ✔. Un test de la app falló al empaquetar varias partes a la vez; repetido solo, bien.
- `scripts/comprobar-controles.py` (nuevo, ~1 min): 3x3, 7x7, Megaminx, Square-1, Time Machine y Puppet, a 360×640, 768 y 1280, oscuro y claro: sin fallos.
  Las preguntas del Puppet, a 360 y 1280 en oscuro. También los scripts de 3D, FTO, diseño, Bandaged (3x3 y 5x5) y Skewb 2x2.
- `dist/index.html`: 993,2 → 1002,8 KB.
- Action rápida 52536859231 y Pages 52536859239 ✔. Las completas 52505874463 y 52528960962, de las dos sesiones anteriores ✔. Esta no lanza otra: no toca solvers, modelos ni bloqueos.

## Sesión «Puppet Cube V2» (29/12/2026)

Un 3x3 con siete de sus ocho esquinas agrandadas (MoYu), **oculto**: `#/shapemods/puppet-v2`. Fuentes y decisiones: `docs/decisiones/shapemods.md`.

### Hecho
- **Modelo**: bloqueos que dependen del sentido; 474.264 formas (máximo 21 giros, 9 a uno) y 5,58·10¹⁸ posiciones.
- **Medidas** (45 estados al azar, cuatro procesos a la vez):

  | | Media | Máximo | Tiempo medio | Peor |
  |---|--:|--:|--:|--:|
  | Scramble (estado aleatorio) | 21,8 giros | 27 | 1,4 s | 6,8 s |
  | Solución | 21,8 giros | 27 | 1,6 s | 6,8 s |

  Tablas: 2,1 s y 15,7 MB. A 1, 2 y 3 giros del resuelto, soluciones de 1, 2 y 3. Con el cubo formado y lo de dentro mezclado: 27,9 giros de media y hasta 12,5 s.
- **Interfaz**: vista separada (también en la normal y con el reproductor parado), girar a mano con los sentidos que chocan tachados y su motivo, «Colocar piezas» guiado y preguntas al resolver con piezas sin ver.
- **Consejos** (`#/tutoriales/puppet-v2`), enlazados solo desde su página: seis algoritmos con diagrama y 19 giros dibujados.

### Verificación
- Lo comprobado por Óscar con el suyo, en tests; los giros libres, iguales que en un modelo aparte (3.600 estados).
- Tests propios, de las áreas y de la app, humo y tipos ✔. Huellas: solo se añade la suya (36 giros).
- **Sabotaje** (deshecho): M, E y S al revés (fallan las huellas y los tests propios) y los bloqueos con el sentido cambiado (los tests propios).
- Chromium a 360/768/1280, oscuro y claro, metiendo un cubo mezclado como lo haría una persona (39 toques y 7 preguntas); los 18 tutoriales y sus diagramas, sin errores ni scroll horizontal.
- La completa 52505874463, de la sesión anterior ✔.
- `dist/index.html`: 949,4 → 993,2 KB (en Pages, de ellos, 145 KB de tutoriales van aparte).
- Action rápida 52524411563 (rama) y 52528935333 (`main`) ✔; Pages 52528935015 ✔. Completa 52528960962, lanzada.

### Pendiente
- Que Óscar lo compare con el suyo (`docs/comprobar-con-fisicos.md`) y decida cuándo se publica. Confirmar el diseñador.

## Sesión «Skewb + 2x2 (SuperZ)» (29/12/2026)

Un cubo que gira como un 2x2 y como un Skewb, en `#/otros/skewb-2x2`. Fuentes, deducciones y decisiones: `docs/decisiones/otros.md`.

### Hecho
- **Modelo**: 48 colores, 34 giros sin bloqueos; grupo 7!·3⁷·24!/2 (Schreier–Sims), 3,58·10²² posiciones. Una sola esquina girada es posible.
- **Medidas** (100 estados, cuatro procesos a la vez):

  | | Media | Máximo | Tiempo medio |
  |---|--:|--:|--:|
  | Scramble (estado aleatorio) | 25,8 giros | 29 | 0,35 s |
  | Solución | 24,9 giros | 27 | 1,04 s (1,2 s el peor) |

  Tablas: ~0,7 s. A 7 giros o menos del resuelto, óptima.
- **Interfaz**: notación de tres letras con los nombres en la red, girar a mano, una cara ampliada, «Colocar piezas» y 3D.
- **Consejos** (`#/tutoriales/skewb-2x2`): qué cambia, el orden, la esquina girada y el ciclo de tres centros (10 giros), con diagramas y 22 giros dibujados.
- La **Time Machine**, comparada por Óscar con la suya: coincide.

### Verificación
- Contraste: con giros de cara, las esquinas son las del 2x2 de la web; con giros de esquina, es su Skewb con los rombos enteros (80 secuencias cada uno).
- Tests propios (15), de las áreas y de la app, humo y tipos ✔. Huellas: solo se añade la suya (los 34 giros).
- **Sabotaje** (deshecho): `URF` y `URF'` cambiados; fallan las huellas y el test de notación.
- Chromium a 360/768/1280, oscuro y claro: herramienta, los 17 tutoriales y sus diagramas, sin errores ni scroll horizontal.
- Action rápida 52504351442 (rama) y 52505860587 (`main`) ✔; Pages 52505860550 ✔. Completa 52505874463, lanzada. La de la Time Machine, 52424087498 ✔.
- `dist/index.html`: 933,4 → 949,4 KB.

## Sesión «Time Machine» (29/12/2026)

Un 2x2 con un dial de 12 sectores en cada cara (Li Chung Man, SmaZ), versión sin números, en `#/otros/time-machine`. Fuentes, deducciones y decisiones: `docs/decisiones/otros.md`.

### Hecho
- **Modelo**: 96 colores; grupo 7!·3⁶·72! (Schreier–Sims), 1,86·10⁵⁸ posiciones, sin paridades ni bloqueos.
- **Medidas** (60 casos cada una, tests en nivel completo, con la máquina cargada):

  | | Media | Mínimo | Máximo | Tiempo medio |
  |---|--:|--:|--:|--:|
  | Scramble (estado aleatorio) | 68,3 giros | 60 | 75 | 2,3 s |
  | Solución | 65,3 giros | – | 74 | 4,5 s (15,4 s el peor) |

  Tablas: 0,7 s y 3,7 MB. A 1, 2 y 3 giros del resuelto, soluciones de 1, 2 y 3.
- **Interfaz**: «Rellenar dial» (13 toques para los seis), una cara ampliada, «Colocar piezas» con el color que sigue elegido, girar a mano y 3D con los diales en relieve.
- **Consejos** (`#/tutoriales/time-machine`): qué cambia, el orden, cómo pasar sectores y el conmutador `U f U' r U f' U' r'`, con diagramas y 17 giros dibujados.

### Verificación
- Tests propios (15), de las áreas y de la app, humo y tipos ✔. Huellas: solo se añade la suya.
- **Sabotaje** (deshecho): los diales al revés y las esquinas de la capa opuesta; los dos fallan en las huellas y en los tests propios.
- Chromium a 360/768/1280, oscuro y claro: herramienta, los 16 tutoriales y sus diagramas, sin errores ni scroll horizontal. Con la máquina cargada, «ampliar un giro» de los consejos
  de bandaged dio dos veces 1 px de diferencia; repetido, en esta versión y en la anterior, no.
- Action rápida 52424076440 ✔ (antes, en la rama: 52421860935 falló porque un test fijaba 15 tarjetas en Tutoriales; corregido, 52423112292 ✔); Pages 52424076586 ✔. Completa 52424087498, lanzada. La de la sesión anterior, 52351003571 ✔.
- `dist/index.html`: 906,4 → 933,4 KB.

## Sesión «remates del repaso» (28/12/2026)

Las tres propuestas de la segunda parte de `docs/historial/repaso-general.md`. Decisiones: `shapemods.md` y `aprender-y-tutoriales.md` en `docs/decisiones/`.

### Hecho
- **Mastermorphix casi resuelto**: búsqueda por los dos lados sobre el aspecto, óptima hasta 7 giros. 40 estados al azar por distancia (8: 15), giros de media (máximo):

  | Giros de la mezcla | Antes | Ahora |
  |--:|--:|--:|
  | 1, 2, 3 | 1, 2, 3 | 1, 2, 3 |
  | 4 | 28,9 (42) | 4,0 (4) |
  | 5 | 30,6 (43) | 5,0 (5) |
  | 6 | 30,6 (52) | 6,0 (6) |
  | 7 | 33,1 (53) | 6,7 (7) |
  | 8 | 34,7 (51) | 32,7 (51) |

  Tiempo a 4 giros: 156 ms → menos de 1. 40 scrambles: las mismas longitudes una por una; 155 → 136 ms de mediana.
- **Notación**: desde detrás, Megaminx BL, DBL y B, Pyraminx B y b, Skewb B, 6x6 B, 7x7 B y Clover DB; desde abajo, Megaminx D. Antes, solo Megaminx B y Clover DB.
- **Ampliar un dibujo**: hoja encima de la página (`src/tutoriales/ampliar-giro.js`).

### Verificación
- `test:solo` de lo cambiado, humo, tipos y build ✔; sin cambios en las huellas. Tres tests de la app fallaron al partir el fichero en seis procesos (cada uno hace su build en la
  misma carpeta); repetidos solos, pasan.
- Chromium: los 15 tutoriales a 360/768/1280, oscuro y claro; ampliar y cerrar de cuatro maneras en todos, y en apaisado en 3x3, Megaminx y Square-1. Sin fallos.
- Action rápida 52351003087 ✔; Pages 52351003050 ✔. Completa 52351003571, lanzada. La de la sesión anterior, 52328929473 ✔.
- `dist/index.html`: 900,7 → 906,4 KB.

## Sesión «repaso de lo nuevo» (28/12/2026)

Repaso de `542fe91..fca769a` en cinco áreas (agentes que solo leían) y arreglo de lo confirmado. Tabla completa y propuestas: `docs/historial/repaso-general.md`, segunda parte.

### Hecho
- 12 hallazgos y uno ya conocido, los 13 reproducidos y arreglados: 8 fallos (CLO-1, CLO-2, TUT2-1, PUZ-1, INT2-1, INT2-2, GIR-1 y SOL-1) y 5 de los tests.
- El giro de 270° no era solo de los cuboides: también del Super Floppy. 32 giros, ahora a 90° por el camino corto; un test recorre los 31 puzzles.
- Mixup, una arista volteada suelta: de 10–22 giros a 8 en las 12.

### Verificación
- Áreas afectadas, humo, tipos y build ✔; sin cambios en las huellas ni en los enlaces. En la última regresión fallaron seis tests de la app por lanzar demasiado a la vez (choques de build
  y esperas agotadas); repetidos con la máquina tranquila, los seis pasan.
- Chromium: Clover con jumbling, Mixup, cuboides (3x3x2, 2x2x3, 3x3x5 y Super Floppy), cambios de puzzle y dibujos de la notación, sin fallos.
- Action rápida 52325216287 ✔ y Pages 52325216242 ✔. La siguiente, 52326449498, falló por un test intermitente (TST2-5), ya arreglado; la última, abajo en `ESTADO.md`.
- `dist/index.html`: 899,5 → 900,7 KB.

## Sesión «notación con flechas» (28/12/2026)

En Tutoriales, cada giro de la notación se dibuja con la capa que se mueve a color y una flecha con su sentido y su ángulo. Decisiones: `docs/decisiones/aprender-y-tutoriales.md`.

### Hecho
- `diagrama-giro.js` (un dibujante para todos, sobre `giro3D`) y `giro-palabras.js` (la explicación). Se amplían al tocarlos, también con el teclado.
- Dibujos por tutorial (antes → ahora): 2x2 9 → 18, 3x3 10 → 28, 4x4 7 → 20, 5x5 7 → 24, 6x6 9 → 32, 7x7 9 → 31, Pyraminx 7 → 13, Skewb 5 → 8, Square-1 5 → 32,
  Megaminx 7 → 21, FTO 9 → 12, bandaged 0 → 18, cuboides 4 → 17, shape mods 3 → 13, Clover 3 → 7. Total 94 → 294. Bandaged no tenía apartado de notación.
- Test `tests/notacion.test.mjs`: todo giro usado, dibujado; y cada dibujo, comparado con el modelo, con sabotajes. Regla en la skill `puzzle-nuevo`.

### Medidas (tres vueltas)
- Square-1 (32 dibujos): los que se ven, 1–20 ms en escritorio y 96–243 ms en móvil simulado (CPU ×4); todos, 55–75 y 440–769 ms. 6x6 (32): 16–56 y 509–590 ms; todos, 75–124 y 1.000–1.125 ms.
- Clover (7) en móvil simulado: 1,5 s la primera vez (casi todo, construir el puzzle) y ~0,3 s después.
- `dist/index.html`: 887,8 → 899,5 KB.

### Verificación
- `test:solo` de tutoriales, humo, tipos y build ✔; sin cambios en las huellas. Chromium: los 15 tutoriales a 360/768/1280, oscuro y claro, sin fallos.
- `comprobar-diagramas.py` hace las seis combinaciones a la vez (de más de 10 min a ~20 s con `visual`).
- Action rápida 52311362667 ✔; Pages 52311362642 ✔. Sin completa: no se tocaron solvers ni modelos.
- Completa de la sesión anterior, 52303832796 ✔.

### Pendiente
- El modelo 3D de los cuboides gira U' 270° en el sentido de U, así que su animación da la vuelta larga. (Arreglado en la sesión «repaso de lo nuevo».)

## Sesión «correcciones con los puzzles reales» (28/12/2026)

Óscar comparó la web con sus puzzles y con vídeos. Decisiones y supuestos: `wca-otros.md`, `siamese.md`, `shapemods.md`, `otros.md` y `cuboides.md`, en `docs/decisiones/`.

### Hecho
- **Megaminx y Kilominx**: BR azul, L morado, DR crema y B verde claro. Las seis parejas de opuestas y el esquema por defecto de TNoodle coinciden cara a cara.
- **Siamese 3 y 6**: los colores del cubo de Óscar (el 6, la misma configuración). Tests de las piezas del bloque y de que no es un espejo.
- **Pyramorphix**: verde y rojo, intercambiados. El Mastermorphix no cambia de colores.
- **Mastermorphix**: redondeado en 3D, a ojo (foto del de Meffert's; sin medidas publicadas). En 2D sigue con caras planas.
- **Ghost Cube**: quitado, con el código que solo usaba él. Sus enlaces abren Shape Mods; no falla quien lo tuviera guardado.
- Lo comprobado por Óscar, apuntado, y una sola lista de lo que falta: `docs/comprobar-con-fisicos.md`.
- Los scripts de Chromium de los siameses y del Kilominx aceptan `SOLO`. `comprobar-secciones-es.py` esperaba que el FTO no tuviera tutorial.

### Medidas
- `dist/index.html`: 886,2 → 887,8 KB. Mastermorphix: 3.456 triángulos; ~70 ms la primera vista y ~3 ms las demás (Node).

### Verificación
- Huellas: solo desaparece la del Ghost. Tests de las áreas tocadas, humo y tipos ✔. El humo encontró el recuento de puzzles del registro sin actualizar (31), y la Action, un test de la vista 3D con los colores antiguos del Megaminx; corregidos los dos.
- Chromium: siameses, Kilominx, Mastermorphix, Pyramorphix, Megaminx en 3D, colores, tutoriales, rutas y todos los enlaces de la lista nueva; móvil y escritorio, oscuro y claro ✔.
- Action rápida 52303832239 ✔; Pages 52303832221 ✔; completa lanzada: 52303832796.

## Sesión «Mixup Cube 3x3x3» (24/12/2026)

Fuentes, decisiones, supuestos y lo que no funcionó: `docs/decisiones/otros.md`.

### Hecho
- **Mixup Cube** en Otros (`#/otros/mixup`), sin beta: M, E y S también a 45° y 135° (M/, M//), 3D con la forma real, scramble de estado aleatorio siempre deformado,
  girar a mano, pintar (también deformado, en 3D), «Colocar piezas» con forma de cubo, validador y solver con cualquier estado.
- Posiciones: 808255992612650482991250800640000 con las piezas distinguibles y 394656246392895743648071680000 a la vista, las dos cifras de twistypuzzles.
- Los algoritmos de wikiwiki hacen lo que dice la página; al de cambiar dos aristas le falta un E/ final.
- Nuevo en la interfaz común: `textoGirosManuales`. `cubo3.resolver` acepta `nodosMax`.

### Medidas
- 390 scrambles con semilla: 28,3 giros de media (23–32); soluciones, 27,4 (22–30), todas comprobadas giro a giro. Node: 221 ms por solución (máx. 827) y 68 ms por scramble.
- Unas 12 de las 18 piezas del medio, fuera de forma, y 4 giros de 45° por scramble.
- Tablas: ~0,5 s las de la forma y ~1,5 s las del 3x3 en escritorio; con CPU ×4 (sin Worker), ~10 s en total y 1,6–1,9 s por solución.
- `dist/index.html`: 866,3 → 886,2 KB.

### Verificación
- Sabotajes (deshechos): S al revés, lo detectan las huellas y el test de notación; M al revés, el de los algoritmos de wikiwiki.
- Tests propios, genéricos (cercanos, azar, cancelación, colocar, vista 3D, `estaResuelto`, registro, app), humo, tipos y build ✔; en las huellas, solo la nueva.
- Chromium: `comprobar-mixup.py` a 360, 768 y 1280 px, oscuro y claro; «Colocar piezas» en móvil y escritorio ✔.
- Action rápida 51478362072 ✔; Pages 51478361932 ✔; completa lanzada: 51478379731. La web publicada, comprobada en Chromium con un caso del enlace.

## Sesión «soluciones más cortas en 4x4–7x7» (23/12/2026)

Decisiones, y lo que no funcionó: `nxn-y-kociemba.md`, en `docs/decisiones/`.

### Hecho
- Centros del 5x5–7x7 con una búsqueda en haz y un remate con conmutadores (`nxn-haz.js`), en vez de IDA* por parejas de órbitas y 3-ciclos voraces.
- Test nuevo: los centros salen siempre por el haz, son cortos y son los mismos con el reloj lento; topes de longitud más bajos en 5x5–7x7.

### Medidas (24 scrambles por tamaño, los mismos antes y después; media / máximo)
| | giros antes | giros después | centros antes → después |
|---|---|---|---|
| 4x4 | 53,3 / 57 | sin cambios | — |
| 5x5 | 118,5 / 217 | 106,0 / 120 | 43,7 → 34,3 |
| 6x6 | 261,1 / 287 | 229,7 / 251 | 151,5 → 115,3 |
| 7x7 | 346,7 / 424 | 330,2 / 368 | 209,5 → 189,8 |

- Medianas: 5x5 106,5 → 106; 6x6 260 → 229; 7x7 344,5 → 328,5. En el 5x5, casi toda la mejora de la media viene de que ya no hay casos malos (antes, hasta 217 giros).
- Node en escritorio, un hilo por tamaño (6 casos; media): 5x5 3,5 → 2,6 s; 6x6 6,6 → 6,9 s; 7x7 9,4 → 9,0 s.
- Chromium con CPU ×4 (4 casos; en el 7x7, los 2 medidos antes): 5x5 25,6 → 11,0 s; 6x6 30,4 → 34,4 s; 7x7 52,4 → 44,3 s. Tablas: 52 → 27, 64 → 58 y 73 → 72 s
  (varias páginas a la vez: comparables entre sí, no como tiempo absoluto).
- `dist/index.html`: 862,0 → 866,3 KB.

### Verificación
- Áreas nxn y vendado (nivel rápido) y humo, repartidos en procesos paralelos: sin fallos; tipos y build, limpios. 500 casos del 4x4, resueltos.
- Action rápida 51407859629 ✔; Pages 51407859568 ✔; completa lanzada: 51407859464.

## Sesión «scramble deformado y tutorial del FTO» (23/12/2026)

Dos trabajos independientes. Decisiones y medidas: `clover.md` y `wca-otros.md`, en `docs/decisiones/`.

### Hecho
- **Clover con jumbling**: el scramble (estado aleatorio con forma de cubo) lleva detrás 5 giros con jumbling y acaba siempre deformado. Su
  imagen es siempre la 3D, el texto del tipo lo dice y «Colocar piezas» explica por qué no se abre con el cubo deformado.
- **Reglamento de 2027**: comparado con el texto ya fusionado en la rama `draft` de la WCA; la app coincide en todo.
- **Tutorial del FTO** (`#/tutoriales/fto`): piezas, notación, cinco etapas y ocho secuencias con su diagrama.

### Medidas
- Clover (200 scrambles): 54,4 → 59,4 giros de scramble y 54,4 → 58,1 de solución; ~1800 formas distintas en 2000.
- FTO siguiendo el tutorial: 205 giros de media, 257 como mucho (150 scrambles).
- `dist/index.html`: 851,8 → 862,0 KB (el trozo de tutoriales, 104,0 → 113,3 KB).

### Verificación
- Las áreas tocadas y el humo, con los mismos ficheros, casos y niveles que `test:solo` y `test:humo` pero repartidos en procesos paralelos:
  sin fallos (dos de `diseno` esperaban que el FTO no tuviera tutorial: corregidos). `tests/huellas.json`, sin cambios.
- Action rápida (51396323439) y Pages (51396323560) ✔; completa lanzada: 51396321520.
- Chromium: `comprobar-clover-jumbling.py`, `comprobar-tutoriales.py` y `comprobar-diagramas.py`, sin fallos ni errores de consola.

## Sesión «no perder lo pintado, y tests que faltan» (23/12/2026)

Objetivo: INT-8, TST-2, TST-1, TST-8, lo que faltaba de INT-4 y TST-10 del repaso general. Decisiones: `app-y-ui.md`,
`tests-y-mantenimiento.md`, `wca-otros.md` y `cuboides.md`, en `docs/decisiones/`.

### Hecho
- **INT-8**: el editor (estado, deshacer, solución, paso y scramble) se conserva al ir al tutorial, a otro puzzle o a la portada y volver, y al
  pulsar el chip del mismo puzzle. Solo en memoria; ni los datos guardados ni los enlaces cambian.
- **TST-2**: `tests/esta-resuelto.test.mjs` (33 tests). **Encontró un fallo real**: el Square-1 daba por resueltos `(6,6)`, `(3,-3)` y
  `(-3,3)`. Arreglado.
- **TST-1**: `tests/azar.test.mjs` (20 tests): ningún scramble tiene sesgo real. Nueve sabotajes, los nueve detectados.
- **TST-8**: «Cancelar» (a mitad y antes de que salga la petición) y los dos siameses con los Workers reales.
- **INT-4**: al dejar un puzzle mientras se resuelve, el Worker corta la búsqueda con una señal, sin morir ni perder sus tablas
  (`src/core/cancelacion.js`). Con `file://` el navegador no deja ver la señal y todo sigue como antes.
- **TST-10**: fuera 14 nombres que no usaba nadie y un `export` que sobraba. Tres de la lista del repaso (`clases.js`) sí hacen falta.

### Medidas de la cancelación
Solvers en Node, los de antes y los de ahora (con la señal puesta) por parejas en el mismo proceso, alternando el orden; ms de media por
solución. Las soluciones son idénticas en todos los casos. Las diferencias van en los dos sentidos: no hay ralentización medible.

| | 3x3x4 (40) | 3x3x5 (40) | Siamese 3 (10) | Kilominx (20) | Clover (40) | 4x4 (12) | 5x5 (5) |
|---|---|---|---|---|---|---|---|
| Antes | 159,7 | 128,2 | 503,9 | 284,7 | 75,9 | 669,2 | 2673,7 |
| Ahora | 153,5 | 123,3 | 488,7 | 291,2 | 75,5 | 678,8 | 2787,9 |
| Mediana de ahora / antes | 0,99 | 0,95 | 1,00 | 1,01 | 0,98 | 1,02 | 0,99 |

La consulta de verdad (petición síncrona a un blob) cuesta aparte ~1 ms cada 200 ms. En Chrome, resolver un 2x2 tras dejar un 7x7 a medias:
5,8–6,6 s sin señal (`file://`) y 0,15–0,7 s con ella (http), en tres intentos de cada.

### Verificación
- `test:solo` de los solvers tocados, los tests de la app enteros y `test:humo` ✔; huellas sin cambios ✔; tipos y build ✔.
- Chromium (`comprobar-cambios.py editor`: 360, 768 y 1280 px, oscuro y claro) ✔: el editor se conserva, «Cancelar» funciona y no hay errores de
  consola ni scroll horizontal. HTML 849,6 → 851,8 KB. Sin tablas nuevas.
- Action rápida ✔ (51385797997) y Pages ✔. La completa, lanzada (número en `ESTADO.md`).

### Pendiente
- La señal, sin probar en Firefox ni Safari (en el peor caso, como con `file://`: se espera a que acabe).
- «Colocar piezas» a medias no se conserva al salir. El reparto del Clover con jumbling no se comprueba.

## Sesión «cubos casi resueltos» (23/12/2026)

Objetivo: TST-4, WCA-1, OTR-3, OTR-2, WCA-2 y WCA-4 del repaso general: que a pocos giros del resuelto salga la solución corta. Decisiones:
`nxn-y-kociemba.md`, `shapemods.md`, `wca-otros.md` y `tests-y-mantenimiento.md`, en `docs/decisiones/`.

### Hecho
- `tests/cercanos.test.mjs` y `probarCercanos` (`util.mjs`): los 31 puzzles del registro. Antes fallaban 11.
- `resolverCortoKociemba` (`kociemba.js`): 3x3, Mirror, Fisher (con los volteos que no se ven), Ghost, Windmill y Axis.
- `src/core/busqueda-corta.js`: 4x4 a 7x7 y FTO. `solucionCorta` (`square1-motor.js`): Square-1.
- El 3x3x4 y el 3x3x5 fallaban solo por contar `M2` o `3U` como un giro: su solver ya era óptimo ahí. No se han tocado.

### Medidas (Node, mismas semillas; giros media / máximo, antes → después)
| Puzzle | A 1 giro | A 2 giros (60) | A 3 giros (60) | Mezclados: giros | Mezclados: ms de media |
|---|---|---|---|---|---|
| 3x3 | 1 / 1 → 1 / 1 | 2,63 / 9 → 2 / 2 | 5,63 / 10 → 3 / 3 | 19,85 → 19,85 (100) | 29,0 → 29,1 |
| Mirror | 2,56 / 8 → 1 / 1 | 4,25 / 9 → 2 / 2 | 6,02 / 12 → 3 / 3 | 19,87 → 19,87 (60) | 148,9 → 148,8 |
| Fisher | 4,67 / 22 → 1 / 1 | 6,73 / 28 → 2 / 2 | 11,18 / 32 → 3 / 3 | 28,78 → 28,78 (100) | 62,4 → 62,5 |
| 4x4 | 1,92 / 17 → 1 / 1 | 3,45 / 17 → 2 / 2 | 4,25 / 28 → 3 / 3 | 53,25 → 53,25 (40) | 633 → 631 |
| 5x5 | 1 / 1 → 1 / 1 | 2,90 / 26 → 2 / 2 | 14,18 / 59 → 3 / 3 | 106,50 → 106,50 (12) | 2406 → 2412 |
| 6x6 | 2,78 / 12 → 1 / 1 | 10,47 / 96 → 2 / 2 | 25,07 / 170 → 3 / 3 | 257,75 → 257,75 (12) | 3466 → 3513 |
| 7x7 | 1 / 1 → 1 / 1 | 16,40 / 100 → 2 / 2 | 30,23 / 148 → 3 / 3 | 355,75 → 355,75 (8) | 6299 → 6352 |
| FTO | 1 / 1 → 1 / 1 | 2,80 / 10 → 2 / 2 | 3,90 / 13 → 3 / 3 | 27,08 → 27,08 (25) | 1063 → 1066 |

Square-1, por movimientos de la mezcla (30 de cada): 4, 4,1 / 5 → 4 / 4; 6, 6,03 / 7 → 5,8 / 6; 8, 7,6 / 9 → 7,5 / 8. Las dos mezclas del
repaso, de 8 y 10 movimientos (24 y 27), salen en 8 y 10 como mucho. Mezclados (60): 23,85 → 23,85, 205 → 209 ms.
En los nueve, **ninguna solución de un estado mezclado cambia de longitud**.

### Verificación
- `test:solo` de lo tocado (repartido en procesos a la vez) y `test:humo` ✔; huellas y `kociemba-referencia.json` sin cambios ✔; tipos y build ✔.
- Action rápida ✔ (51357852516) y Pages ✔. La completa, lanzada (número en `ESTADO.md`).
- Sin comprobación en Chromium: no cambia la interfaz.

### Pendiente
- Fisher mezclado: con los volteos bajaría la media, pero alargaría uno de cada cuatro (`shapemods.md`).
- El Megaminx tarda ~0,8 s o más ya a tres giros del resuelto (la solución sí es corta): quizá le sirva `busqueda-corta.js`.

## Sesión «publicar el Clover con jumbling» (23/12/2026)

Objetivo: publicar el Clover con jumbling y dejar de generar y publicar el artifact de claude.ai. Decisiones:
[clover.md](../decisiones/clover.md) y [build-carga-y-tipos.md](../decisiones/build-carga-y-tipos.md).

### Hecho
- `clover-jumbling` pasa de `OCULTOS` (que queda vacío) a `REGISTRO`, tras el Clover Cube: selector de Otros, portada (3 puzzles y «más
  pronto»), precarga y último puzzle recordado. La ruta y los `?caso=` no cambian. El Clover normal, tampoco.
- Nota normal (`nota`, `#nota-puzzle`) en vez del aviso de beta. Textos de Otros y del consejo del Clover, puestos al día.
- Los tests que recorren el registro ahora lo cubren (humo, registro, 3D, colocar); huellas nuevas, sin tocar las demás.
- Artifact: fuera `dist/artifact.html`, el entorno de `comprobar-entornos.py` y las reglas que pedían publicarlo.

### Verificación
- `test:humo` y `test:solo` (clover, registro, app y las áreas tocadas), repartidos en procesos simultáneos ✔; tipos y build ✔.
- Chromium a 360, 768 y 1280, oscuro y claro: portada, Otros y el Clover con jumbling ✔; `comprobar-entornos.py`, 12 combinaciones ✔.
- `dist/index.html`: 845,2 → 845,5 KB. Quitar el artifact no lo cambia (idéntico byte a byte, igual que `dist/pages/`).
- Suite completa sin lanzar: no se han tocado solvers, modelos ni bloqueos.

### Pendiente
- Las pruebas 3 y 5–8 con el físico y las preguntas de la lista de `clover.md`.
- El artifact publicado en claude.ai lo borra Óscar.

## Sesión «Clover Cube con jumbling (beta)» (23/12/2026)

Objetivo: el Clover con giros parciales, en beta oculta (`#/otros/clover-jumbling`). Decisiones y lista de comprobaciones para Óscar:
[clover.md](../decisiones/clover.md).

### Hecho
- `clover-jumbling-geo.js` (posturas exactas y bloqueos), `clover-jumbling-solver.js` (tres fases) y `clover-jumbling.js` (puzzle).
- App: `OCULTOS`, aviso de beta, «Girar a mano» con el motivo de cada arista bloqueada, 3D por postura, `?caso=` con ángulos.
- `tests/clover-jumbling.test.mjs` (13 tests), un test de app y `scripts/comprobar-clover-jumbling.py`; `comprobar-colocar.py` admite
  `PUZZLES=cloverj` y `SOLO=` (una combinación). `clover.js` y las huellas de los demás no cambian.

### Medidas (Node; 600 casos, cada solución aplicada giro a giro)
| | Giros, media | Tiempo, media |
|---|---|---|
| Scramble (200) | 54,91 (36–75) | 253 ms |
| Solución con forma de cubo (200) | 55,02 (máx. 75) | 248 ms (máx. 433) |
| Solución desde formas al azar (200) | 51,24 (máx. 83), de ellos 10,03 (máx. 19) para volver al cubo | — |

- Grupo con forma de cubo: 24!·2¹¹ (cota inferior). Tablas: ~0,7 s en Node, ~1 s en Chromium.
- Chromium a 360 px con CPU ×4: ~8–9 s hasta el primer scramble y ~3 s por solución. fps sin medir con GPU real.
- `dist/index.html`: 819,2 → 845,2 KB (+26).

### Verificación
- Sabotaje: con el sentido de los giros parciales invertido fallan 4 tests (huellas, estados conocidos, paseo y solver). Deshecho.
- `test:solo`, `test:humo`, tipos y build ✔. Chromium a 360, 768 y 1280, oscuro y claro, y «Colocar piezas» en 8 combinaciones, sin errores ✔.
- Completa de «más shape mods» (51276243777) ✔. Completa de esta sesión, 51282764459, sobre `b3da65a` ✔; después solo han
  cambiado un gancho de pruebas de `main.js`, un script de Chromium y la documentación.

### Pendiente
- Las comprobaciones de Óscar con el físico; hasta entonces sigue en beta y oculto.
- Republicar el artifact (sin herramienta en esta sesión).

## Sesión «más shape mods» (23/12/2026)

Objetivo: Mastermorphix (3x3 con forma de tetraedro) y Pyramorphix (2x2). Decisiones y fuentes: [shapemods.md](../decisiones/shapemods.md).

### Hecho
- `crearShapeMod`: `cortes.cuerpo: 'tetraedro'`, `cortes.mecanismo: 2` y `paleta`; piezas que se ven iguales (`G.representante`);
  `shapemod2-solver.js` (todas las posiciones del 2x2). Los cinco de antes no cambian: mismas huellas y mismos tests.
- Los dos en el registro (30 puzzles); «Más shape mods» sigue anunciado. Consejos de shape mods con lo propio de los tetraedros.
- `tests/shapemods-tetraedro.test.mjs` (11 tests); `comprobar-shapemods.py` admite `PUZZLES=`.

### Medidas
| | Mastermorphix | Pyramorphix |
|---|---|---|
| Posiciones | 5.062.877.383.753.728.000 (= Wikipedia) | 136.080 (= Jaap y Wikipedia) |
| Centros con orientación visible | los seis (los cuatro giros) | no tiene centros |
| Scramble, media (mín.–máx.) | 33,26 (19–53), 1000 casos | 6,65 (4–8), 3000 casos |
| Solución, media (máx.) | 33,24 (54), 1000 casos | 6,61 (9), 3000 casos; de todas las posiciones, 6,6337 (9) |
| Tiempo por solución (Node) | 87 ms (máx. 0,54 s) | 0,2 ms |
| Tablas (Node) | las de Kociemba (~0,8 s) | ~0,6 MB, 65–85 ms |

- `dist/index.html`: 813,4 → 819,2 KB (+5,8 los dos juntos; comparten todo el código). Sin medir en móvil con CPU ×4.

### Verificación
- Sabotaje: con F2 cambiado por F, el `test:humo` falla en los dos («el giro F2 no deja el estado de siempre»). Deshecho.
- `test:solo` (shapemods, colocar, app, tutoriales, comprobaciones; registro, reparto y vista3d enteros), `test:humo`, tipos y build ✔.
- Chromium: `comprobar-shapemods.py` y `comprobar-colocar.py`, solo con los dos nuevos, 8 combinaciones cada uno, sin errores ✔.
- El primer `test:humo` (referencia de partida) dio 2 fallos del recuento del registro porque ya se estaba editando `index.js`
  mientras corría; repetido al final, 95 de 95.
- Action rápida y Pages ✔; completa, 51276243777, lanzada. La del Kilominx (51270642077) terminó bien.

### Pendiente
- Con los puzzles físicos: orden de los colores, proporción de los cortes del Mastermorphix y que un scramble deja lo mismo que la imagen.
- Republicar el artifact (sin herramienta en esta sesión).

## Sesión «Kilominx» (23/12/2026)

Objetivo: el Kilominx (Megaminx con solo las esquinas) en Otros. Decisiones y fuentes: [otros.md](../decisiones/otros.md).

### Hecho
- `kilominx-geo.js`, `kilominx-solver.js`, `kilominx.js`; fuera de `PUZZLES_PRONTO` y en el registro. `crearGeoPuzzle` acepta
  pegatinas ya hechas; `megaminx-geo.js` exporta `caras`. Las huellas de los demás puzzles no cambian.
- Validador (colores, piezas, especulares, repetidas, giro y paridad) en cualquier orientación; «Colocar piezas», «Rellenar cara»,
  tres vistas de la red, letras de las caras en 2D y 3D, progreso y «Cancelar».
- `tests/kilominx.test.mjs` (14 tests) y `scripts/comprobar-kilominx.py`; `kilominx` en `test:solo` y en `comprobar-colocar.py`.

### Medidas
- Posiciones: 23.563.902.142.421.896.679.424.000 (Schreier–Sims entre 60) = Jaap.
- 300 estados al azar: solución, **20,81 giros** de media (18–22); scramble, **20,90** (19–22). Cada solución, aplicada giro a giro.
- Tablas: 15,97 MB; 1,4–1,8 s en Node. Resolver: 0,25–0,27 s en Node (0,47 como máximo), ~0,3 s en Chromium.
- Móvil simulado (CPU ×4, cálculo en la página para que le afecte): 9,4 s de la portada al primer scramble (en escritorio, 1,8 s);
  descontando ese scramble, ~7 s de tablas y construcción. Cada scramble, 1,6–1,9 s; primer «Resolver», 2,0 s.
- `dist/index.html`: 795,6 → 813,4 KB (+17,8).

### Verificación
- Sabotaje: con los giros de DBL invertidos fallan la huella del `test:humo` («el giro DBL no deja el estado de siempre») y la
  comparación con el Megaminx. Deshecho.
- El test de scrambles «exactos» encontró un fallo de la primera versión (scramble con los colores renombrados): arreglado.
- `test:solo` (kilominx, megaminx, fto, pyraminx, skewb, registro, reparto, diseno, comprobaciones), `test:humo`, tipos y build ✔.
- Chromium: `comprobar-kilominx.py` y `comprobar-colocar.py` (PUZZLES=kilominx), 8 combinaciones cada uno, sin errores ✔.
- Action rápida y Pages ✔; completa, 51270642077, lanzada.
- El `test:solo` y la primera Action vieron que el recuento del registro (27 puzzles) no estaba al día: arreglado en 41117fe.

### Pendiente
- Comprobar con un Kilominx físico los colores, el sentido de los giros y que un scramble deja lo mismo que la imagen.
- Republicar el artifact (sin herramienta en esta sesión).

## Sesión «repaso general, parte 2: confirmar y arreglar» (23/12/2026)

Objetivo: confirmar los 42 hallazgos del repaso y arreglar los que son fallos. Tabla con el commit de cada uno, medidas y propuestas:
[repaso-general.md](repaso-general.md). Decisiones, al final de cada área: app-y-ui, siamese, nxn-y-kociemba, bandaged (las dos),
shapemods, aprender-y-tutoriales y tests-y-mantenimiento.

### Hecho
- 31 fallos confirmados y arreglados (INT-4, menos la parte de cortar el Worker). Ninguno descartado ni pendiente.
- Las 11 mejoras no se han hecho: quedan como propuestas.
- Al final, el script de Chromium del análisis encontró un hueco en el arreglo de INT-1 e INT-7 (un scramble nuevo encendía «Cargar»
  durante la búsqueda): arreglado, con su test (70fa610).
- Las huellas, el formato de los enlaces y los datos guardados no cambian.

### Verificación
- `test:humo` (89 tests) ✔ en el código final y en una copia de cada uno de los 18 primeros commits de arreglos; en los demás, los tests
  de lo tocado y el humo final. Tests de todos los puzzles y áreas tocados ✔, repartidos en procesos (no con `test:solo`). Tipos y build ✔.
- Sabotajes de TST-5 (empezar la búsqueda en profundidad 10, quedarse con la primera solución): los tests nuevos los ven.
- Chromium: colocar, colores, primer-resolver, análisis, tutoriales, con-tu-cubo, diagramas, cambios, entornos, bloqueos, siameses y
  shapemods ✔.
- Action rápida, completa (51261513219) y Pages ✔. `dist/index.html`: 788,1 → 795,5 KB.

### Pendiente
- Republicar el artifact: la sesión no tenía la herramienta.
- No medido en un móvil de verdad: OTR-4 (0,53 s en Node) y el 4x4.
- La sesión se cortó por el límite de uso con dos agentes en marcha: se aprovechó su código y se terminó sin ellos.

## Sesión «mantenimiento: pendientes pequeños» (22/12/2026)

Objetivo: cinco pendientes pequeños. Decisiones: [cuboides](../decisiones/cuboides.md),
[tutoriales](../decisiones/aprender-y-tutoriales.md), [tests](../decisiones/tests-y-mantenimiento.md) y
[carga](../decisiones/build-carga-y-tipos.md).

### Hecho
- **Scripts de Chromium**: `scripts/esperas.py`, con esperas a condiciones, en todos los `comprobar-*.py` con Playwright.
  `tests/comprobaciones.test.mjs` impide que vuelvan las esperas fijas.
- **Diagrama del Axis**: `src/tutoriales/diagrama-shapemod.js`, los centros que giran con su sentido, calculado. Test y sabotaje.
- **3x3x1**: scrambles de 3 giros o más (se descartan 14 de 191 estados; los demás, equiprobables). Media 4,45 → 4,67.
- **Super Floppy de imitación**: `superfloppy-imitacion`, sin bloqueo; mismas cifras que Jaap (número de Dios 13, media 9,0040).
- **Carga**: el CSS de Pages, dentro del HTML. `tests/build.test.mjs`.

### Medidas
- Primer pintado en frío: Fast 3G ×4, 1948 → 1384 ms; Fast 3G ×1, 1572 → 824; Slow 3G ×1, 5156 → 2288. Portada completa en
  frío, 2870 → 2807 ms (Fast 3G ×4). Con caché, sin cambio claro.
- `dist/index.html`: 784,1 → 788,1 KB.

### Verificación
- `test:humo` (89 tests) ✔, también con los scripts de Chromium a la vez; `test:solo` de cuboides, tutoriales, comprobaciones,
  reparto, registro, colocar y 3d ✔; tipos y build ✔. Action rápida, completa (51187107295) y Pages ✔.
- Chromium, dos pasadas. La primera dio 2 fallos (entornos: choque de nombres; siameses: lienzo aún sin caja) y la segunda, con
  `test:humo` a la vez, 3 (bloqueos 3x3 y 5x5, y colores: límites de tiempo del solver y una espera floja). Arreglados y repetidos con carga: los bloqueos en
  4x4 y 5x5 necesitaron otra vuelta (límite de tiempo del solver). Queda sin explicar un parón de la reproducción de un 5x5, una sola vez.

## Sesión «quitar el modo Aprender» (22/12/2026)

Objetivo: quitar el modo Aprender (aplicaba los tutoriales a un caso, sin dejar libertad: no enseñaba). Decisiones:
[aprender-y-tutoriales.md](../decisiones/aprender-y-tutoriales.md).

### Hecho
- Movido: `src/aprender/algoritmos.js` (218 líneas) → `src/tutoriales/algoritmos.js`, mismos algoritmos. Borrado: los otros 9
  ficheros de `src/aprender/` (2624 líneas), `aprender.test.mjs`, `aprender-comprobar.mjs`, `comprobar-aprender.py` (409) y
  `tests/resultados/aprender.json`; y su parte en la app, los puzzles, el Worker y los tipos.
- `#/<catálogo>/<id>?aprender=…[&etapa=…]` → tutorial del puzzle o, si no tiene, `#/tutoriales`.
- Tests: `ultima-capa.test.mjs` nuevo (OLL 216 y PLL 288 casos); redirecciones en `diseno`, `app` y `comprobar-secciones-es.py`.
- `comprobar-diseno.py`: fallaba en Bandaged también con el build anterior (elegía el ejemplo antes de llenarse el desplegable);
  ahora lo espera. `comprobar-tutoriales.py` y `comprobar-secciones-es.py`, las 6 combinaciones a la vez (~20 s).

### Medidas
- `dist/index.html`: 875,3 → 784,1 KB (−91,2; el JS de la página, 629,6 → 541,4; Tutoriales, 99,3 → 96,9).

### Verificación
- `test:humo` y `test:solo` de app, tutoriales, 2x2, 3x3, 4x4, 5x5, pyraminx, skewb, square1, vendado, cuboides, megaminx,
  colocar, 3d, registro y reparto ✔; tipos y build ✔. En `dist` no queda ningún texto del modo.
- Chromium: tutoriales (84 páginas), secciones y redirecciones, diseño, colores y anclas, sin fallos.

## Sesión «tests que no frenan cada cambio» (22/12/2026)

Objetivo: que cada cambio no espere más de media hora por los tests, sin quitar ninguno. Decisiones:
[tests-y-mantenimiento.md](../decisiones/tests-y-mantenimiento.md).

### Hecho
- Action repartida entre máquinas (8 la rápida, 10 la completa) con `scripts/reparto.mjs` y `tests/tiempos.json`; `app`, `bloqueos`,
  `fto` y `cubo-grande` se pueden partir por tests (`tests/trozos.mjs`). Un solo ✔/✘: el trabajo «Resultado».
- Los push de solo documentación no lanzan los tests. `test:solo` sin áreas las deduce de lo cambiado (`scripts/areas.mjs`).
- Reglas nuevas en `CLAUDE.md` y en la skill `cierre-de-sesion`: la rápida se espera, la completa nunca.

### Medidas (GitHub)

| | Antes | Después |
|---|---|---|
| Rápida | 28 min 59 s, 536 tests (run 51155483872) | 5 min 42 s (51157890222) y 5 min 0 s (51164072482), 545 tests |
| Completa | 1 h 53 min 44 s (50646161508) | 28 min 33 s con 8 máquinas (51157897947); 22 min 54 s con 10 y más ficheros partidos (51164078385); 552 tests |

Los 9 tests de más son los de `tests/reparto.test.mjs`. La completa tiene 7 más que la rápida porque algunos casos solo existen en
ese nivel (6x6 y 7x7 en `nxn-grupo`, cinco configuraciones al azar en `algoritmos-bandaged`).

### Verificación
- `test:humo`, `tipos`, `app`, `bloqueos`, `fto`, `cubo-grande` y `reparto` en local ✔.
- Rama temporal (borrada) con un fichero nuevo, sin tiempo guardado, que falla: se ejecutó en la parte 2 y «Resultado» salió ✘ (51157905214).
- `src/` no se ha tocado: ni la app ni el artifact cambian.

## Sesión «cuboides 2x2x4, 3x3x4 y 3x3x5» (22/12/2026)

Objetivo: los tres cuboides anunciados, con agentes (investigación, uno por puzzle, revisor). Decisiones, cifras y fuentes:
[cuboides.md](../decisiones/cuboides.md).

### Hecho
- Base: piezas con los mismos colores en `identificar` y la validación (las elige la app), restricciones que se ven,
  `posiciones()`, nombres y clases con la capa, solver enchufable en `crearCuboide`, coordenadas de fases (`cuboide-fases.js`).
- `cuboide-2x2x4.js` (óptimo), `cuboide-3x3x4.js` y `cuboide-3x3x5.js` (dos fases, progreso y «Cancelar»); registro, textos,
  `PUZZLES_PRONTO` sin cuboides. Los cuboides de antes, iguales (~4.300 comparaciones de cada uno con la versión anterior).

### Medidas

| | Solución (media, máx.) | Scramble | Tablas | Tablas PC / CPU ×4 | Resolver PC / CPU ×4 |
|---|---|---|---|---|---|
| 2x2x4 | 14,0 (19 en 20.000; número de Dios 20) | 13,9 | 12,9 MB | 1,1 / 6,3 s | 1 / 2 ms |
| 3x3x4 | 20,3 (24, en 200) | 20,5 | 18,0 MB | 1,1 / 7,8 s | 0,16 / 1,3 s |
| 3x3x5 | 22,5 (26, en 1.200) | 22,6 | 5,2 MB | 0,8 / 6,5 s | 0,12 / 1,1 s |

Tiempos en Chrome sin Worker (así el freno de la CPU les afecta), 6 casos de cada uno. HTML 850,5 → 875,2 KB.

### Verificación
- `test:humo` (los mismos tests, repartidos en procesos) ✔, cuboides, colocar, 3D y tutoriales ✔, `tipos` ✔. Huellas: solo
  las tres nuevas (todos los giros). Sabotajes detectados: 2D invertido (huellas) y scramble no uniforme (χ²).
- Chromium: `comprobar-cuboides.py` 360/768/1280, oscuro y claro, 2D y 3D; `comprobar-colocar.py` de los tres ✔.
- Con varios tests de `app` arrancando a la vez, uno falló al construir `dist` (todos lo construyen): escalonados, ✔.
- Revisor independiente: 6 hallazgos (el principal, mensajes de rechazo falsos en el 3x3x5), todos arreglados.
- La suite completa y la Action no se esperaron (petición de Óscar): ver «Comprobación pendiente» en `ESTADO.md`.

## Sesión corta «anclas y diagramas del Square-1» (20/12/2026)

Objetivo: (1) que las anclas de la portada no queden tapadas por la cabecera fija en ningún ancho; (2) diagramas 2D de
los 7 algoritmos del Square-1 de Tutoriales. Decisiones: [app-y-ui.md](../decisiones/app-y-ui.md) (anclas) y
[aprender-y-tutoriales.md](../decisiones/aprender-y-tutoriales.md) (diagramas).

### Hecho
- Anclas: `main.js` mide la cabecera en `--alto-cabecera` (al arrancar, con `ResizeObserver` y antes de cada salto)
  y `#puzzles`, `#funciones` y `#como-funciona` usan `scroll-mt-(--alto-cabecera)` (antes `scroll-mt-28` /
  `md:scroll-mt-20`: a 360 px la cabecera mide 154 px). Entrando con la URL ya con el ancla, se vuelve a colocar al
  cargar las fuentes (a 768 px el titular crecía 44 px después del salto).
- `src/tutoriales/diagrama-square1.js`: capa de arriba vista desde arriba y la de abajo desde abajo, una junto a la
  otra, piezas con su forma (60°/30°), corte rayado (`--color-diagrama-corte`), capa del medio; calculado con el
  propio puzzle, colores del caso, solo lo que se mueve a color, flechas (dobles en los intercambios), descripción con
  nombres (UFR ↔ DFR…). `ui.js` lo usa para el Square-1; `diagrama.js` exporta `flecha` y `marca`.

### Verificación
- `scripts/comprobar-anclas.py`: 66 casos sin fallos (360/768/1280, oscuro y claro, por URL y por cada enlace); con
  `sabotaje` (sin margen) falla. `tests/diseno.test.mjs`: las partes usan la variable y `main.js` la mide.
- `tests/diagramas.test.mjs`: los 7 del Square-1 contra el motor de ids (piezas a color, flechas, capa del medio, caso
  que se resuelve, SVG) y su `efecto`; sabotajes (algoritmo cambiado, otro algoritmo, flechas al revés, pieza de menos,
  gris a color, flecha de menos). Sin diagrama queda solo el Axis.
- `test:humo` (87) ✔, `test:solo tutoriales app diseno` (111 + 4) ✔, `tipos` ✔, `comprobar-diagramas.py` 90 páginas
  sin fallos (una primera pasada con los tests en paralelo dejó 32 diagramas de 2x2/bandaged sin dibujar a tiempo; sola,
  0 fallos). HTML 845,4 → 850,5 KB.

## Sesión «diagramas de los algoritmos» en Tutoriales (20/12/2026)

Objetivo: un dibujo 2D de lo que hace cada algoritmo de Tutoriales (como los diagramas de OLL/PLL), calculado.
Decisiones: [docs/decisiones/aprender-y-tutoriales.md](../decisiones/aprender-y-tutoriales.md).

### Hecho
- `src/tutoriales/diagrama.js` (sin dependencias): aplica el algoritmo a la identidad, saca ciclos de piezas y giros
  en su sitio (sentido visto desde fuera) y los dibuja en SVG. Vista **cenital** (cara U y la fila de cada lado, como
  OLL/PLL) en cubos y Megaminx si solo cambia la capa de arriba; **red** del propio puzzle en lo demás (bandaged con sus
  bloques unidos). Solo las piezas afectadas a color (los del caso, con los colores personalizados); el resto en
  `--color-diagrama-gris`. Flechas casi negras con halo blanco; intercambios con dos puntas; marcas de giro
  horario/antihorario y de volteo.
- En cada tarjeta (también tablas de OLL/PLL y «Con tu cubo»): botón de 96 px junto al nombre, perezoso
  (IntersectionObserver), se amplía al tocarlo (hasta 320 px), «Girar la vista» en los cenitales (90°, 72° en Megaminx);
  descripción calculada en `aria-label`/`title`. Los algoritmos y sus textos no cambian.
- Diagramas: 169 en los tutoriales (116 cenitales, 53 desplegados) + los de «Con tu cubo» (36 con la barra UF.UFR,
  desplegados). Por tutorial (cenital/red): 2x2 11/7, 3x3 95/3, 4x4 2/3, 5x5 1/3, 6x6 2/4, 7x7 2/4, Megaminx 3/3,
  Pyraminx 0/3, Skewb 0/4, bandaged 0/13, cuboides 0/4, Clover 0/2. Sin diagrama: Square-1 (7) y Axis (1): su estado no
  es una lista de pegatinas (explicado en las decisiones).

### Medidas
- Abrir el tutorial del 3x3 (98 algoritmos, el que más tiene) desde el índice: ~30 ms en escritorio y ~70–600 ms en
  móvil con CPU ×4 (tres vueltas); primer diagrama al llegar a él 7–20 ms / 20–160 ms; los 98 con las tablas abiertas
  y recorriendo la página ~0,25 s / ~2,2 s (`scripts/comprobar-diagramas.py tiempos`).
- `dist/index.html` 831,5 → 845,4 KB (+13,9 KB, en el trozo de los tutoriales).

### Verificación
- `tests/diagramas.test.mjs` (área `tutoriales`): flechas, marcas y pegatinas a color de los 169 contra el algoritmo
  aplicado (por colores, otro camino que la permutación) y contra su `efecto` declarado; sabotajes (otro algoritmo,
  flecha al revés, giro cambiado, pieza de menos, pegatina gris a color, flecha borrada) y cambiar la T-perm de
  `algoritmos.js` hace fallar el test. Contraste del gris y de flechas/halo en `tests/diseno.test.mjs`.
- `npm run tipos` ✔ · `test:solo -- tutoriales` ✔ · `test:humo` (ver ESTADO) · Chromium
  (`scripts/comprobar-diagramas.py`): 14 tutoriales + «Con tu cubo» a 360/768/1280, oscuro y claro, 0 fallos (todos
  dibujados, sin scroll horizontal ni tarjetas desbordadas, ampliar y girar, sin errores de consola); capturas de PLL
  (T-perm), OLL 21, conmutador bandaged y «Con tu cubo» en `docs/capturas/diagramas-*.png`.

### Pendiente
- Diagrama propio del Square-1 (sobre `square1-motor.js`) y del Axis.
- En las redes de 4x4/5x5 con muchas piezas (emparejar aristas, centros) el diagrama pequeño es denso: se lee ampliado.

## Sesión «Siamese Cubes»: Siamese 3 y Siamese 6 (20/12/2026)

Objetivo: una sección nueva con dos puzzles que son dos 3x3 con un bloque compartido que no se mueve nunca.
Decisiones y cifras: [docs/decisiones/siamese.md](../decisiones/siamese.md).

### Hecho
- Modelo `crearSiames({ id, nombre, desplazamiento })` (`src/puzzles/siames.js`): unión de los dos cubos, bloque, pegatinas
  que se ven (94 / 86), giros legales sacados de la geometría (comprobados contra la lista esperada: coinciden), notación
  «b» para el cubo B, validador por mitades y 3D/2D.
- Solver propio en dos fases por mitad (`src/puzzles/siames-solver.js`); el del motor de bloqueos no sirve con la barra del
  Siamese 3 (Kociemba con el eje U/D entero bloqueado). El cubo B se resuelve con las tablas del A.
- Sección Siamese Cubes (`#/siameses`, turquesa), tarjeta con el dibujo del escalón del Siamese 6; Tutoriales a dos
  columnas en escritorio.
- Herramientas: 3D (eje de giro en el centro de cada cubo: `ParteGiro3D.centro`), scramble de estado aleatorio, solver en el
  Worker con progreso y «Cancelar» (`progresoResolver`), reproductor, pintar con validación, «Colocar piezas» con una
  bandeja por cubo, ayuda de la notación.
- Arreglado durante la sesión: «Cancelar» pulsado antes de que la petición llegara al Worker no paraba nada.

### Medido
| | Siamese 3 | Siamese 6 |
|---|---|---|
| Giros libres A / B | L, M, F, S / R, M, B, S | L, M, D / R, M, U |
| Grupo de cada mitad | 14.302.911.135.744.000 (= Jaap) | 5.417.769.369.600 (= motor de bloqueos) |
| Tablas (Node) | 2,1 s, 4,9 MB | 0,6 s, 2,9 MB |
| Tablas (Chromium, en el Worker) | 1,8–4,9 s | 0,5–2,4 s |
| Solución media (40 estados) | 39,3 (máx. 42), 1,25 s | 40,4 (máx. 47), 0,19 s |
| Scramble medio | 40,2 | 40,5 |

- `dist/index.html` 804,7 → 831,5 KB (+27 KB).
- `comprobar-diseno.py`: 12 fallos a 360 px que ya estaban antes (mismo resultado con el `dist/` de aeb578e): la cabecera
  mide 154 px y las anclas `#/puzzles`, `#/funciones` y `#/como-funciona` quedan en y = 112, debajo de ella.
- Chromium (`scripts/comprobar-siameses.py`): 360 (CPU ×4) / 768 / 1280, oscuro y claro, sin errores de consola ni scroll
  horizontal; scramble, resolver, reproducir hasta «Resuelto», pintar (rechazo) y «Cancelar». fps con SwiftShader como el
  Clover (7–10 en escritorio).

### Verificación
- `tests/siameses.test.mjs` (giros legales, bloque fijo, grupos, scrambles, solver giro a giro, rechazos), colocar (ida y
  vuelta y bandejas por cubo), vista 3D, registro, diseño (contraste en los dos temas), app (secciones).
- Huellas de los dos puzzles; sabotaje (bR invertido) detectado por `humo: huellas` y deshecho.
- `npm run tipos` limpio.

## Sesión rápida: dieta de documentación y skills del proyecto (20/12/2026)

Objetivo: que cada sesión lea solo lo que necesita sin perder información. Solo documentación: `src/` no cambia.

### Hecho
- `ESTADO.md` corto (situación por áreas, limitaciones, pendientes y las 3 últimas líneas de progreso); todo el ESTADO.md
  anterior, sin cambios, en este fichero (de la más reciente a la más antigua, como ya estaba).
- `DECISIONES.md` partido en 12 ficheros por áreas en `docs/decisiones/` (orden cronológico dentro de cada uno; las
  subsecciones de las noches 1, 2, 9, 19 y de la sesión «carga con caché + Super Floppy» repartidas por áreas con la
  cabecera de su noche repetida). `DECISIONES.md` queda como índice.
- `ARQUITECTURA.md` con índice; el mapa de ficheros, «Cómo añadir un puzzle» y «Bloqueos» en `docs/arquitectura/`; el
  mapa de `src/` que había en CLAUDE.md, en `docs/arquitectura/estructura-de-archivos.md`.
- Skills en `.claude/skills/`: `puzzle-nuevo`, `cierre-de-sesion` y `comprobacion-visual`. CLAUDE.md remite a ellas;
  las reglas se quedan (algunas, más cortas) y se añaden: leer por áreas y con grep, salida de los tests solo con fallos y
  resumen, no abrir más capturas que las necesarias.
- `scripts/comprobar-docs.py`: enlaces relativos de todos los .md y, con `--lineas <commit>`, que ninguna línea de los
  originales se ha perdido. README apunta a los ficheros nuevos.

### Medido
| Fichero | Antes | Después |
|---|---|---|
| ESTADO.md | 179.464 B | 7.398 B |
| DECISIONES.md | 284.203 B | 4.685 B (índice) |
| ARQUITECTURA.md | 92.142 B | 50.409 B |
| CLAUDE.md | 21.440 B | 9.995 B |

Lo que lee una sesión al empezar (CLAUDE.md + ESTADO.md + índice de DECISIONES.md): ~22 KB, frente a ~577 KB si se
leían enteros los cuatro; más uno o dos ficheros de área (5–47 KB) y las secciones de ARQUITECTURA.md que hagan falta.

### Verificación
- `python scripts/comprobar-docs.py --lineas 8c71c20`: ESTADO.md 1157/1157 líneas, DECISIONES.md 1798/1798,
  ARQUITECTURA.md 733/733 (sin contar vacías ni `---`); enlaces relativos 44/44. Sabotaje (una línea borrada y un enlace
  roto) → 2 fallos; deshecho. De CLAUDE.md, 41 líneas reescritas (procedimientos que pasaron a las skills y
  referencias a la documentación nueva).
- Ningún test ni script lee ESTADO/DECISIONES/ARQUITECTURA (búsqueda con grep); los comentarios de `src/` que citan
  «DECISIONES.md» siguen valiendo a través del índice. `test:humo` ✔.

### Pendiente
- Action «Tests (rápido)» y Pages de estos commits (sesión rápida: no se esperó).

# Estado del proyecto (noche 16 — 27/11/2026)

> Sesión rápida «color de Tutoriales y botones con transparencia» (19/12/2026): Tutoriales morado (`oklch(55% 0.2 300)`, texto blanco 4,91:1) ✔ · botones de las tarjetas blancos al 70 % / 90 % con el ratón / opacos al pulsar, foco casi negro ✔ · test de contraste con las clases reales en los dos temas y sabotaje ✔ · `test:humo` 81/81, app 58 + 4 ✔ · Chromium 360/768/1280 claro y oscuro ✔ · HTML 804,7 KB (+0,1).

> Sesión «conmutadores y conjugados para tu 3x3 bandaged» (18–19/12/2026): buscador en el Worker (conmutadores [A, B], potencias, conjugados [S: X] y óptimos del BFS; presupuesto en pasos, determinista) ✔ · tipos imposibles demostrados con Schreier–Sims (p. ej. 3-ciclo de esquinas con la barra: 120 colocaciones) ✔ · conjugado para una pieza ✔ · «Con tu cubo» en los consejos (giros libres y qué bloques los impiden, algoritmos por tipo, Ver, Probar, Cancelar) y enlace desde Bandaged Cubes ✔ · ejemplo «5x5 de TheMaoiSha» con crédito ✔ · tests del buscador 31/31 + app ✔ · sabotaje ✔ · `test:humo` ✔ · Chromium 6 combinaciones sin fallos ✔ · CPU ×4: hasta 8,7 s con el análisis ✔ · HTML 766,6 → 804,6 KB · Action «Tests (rápido)» ✔ (e487075; la de 5405c72 falló por un falso «vendado» en los textos visibles, arreglado) · Pages ✔ · artifact actualizado.

> Sesión «botones de las secciones y nombres en español» (18/12/2026): los botones de Bandaged Cubes, Shape Mods, Cuboides, Otros y Tutoriales en la portada, iguales que el de WCA Puzzles (44 px, contraste 18,3:1, sin subrayado) ✔ · Cuboides / Otros / Tutoriales en menú, portada, títulos, etiquetas y pie ✔ · rutas `#/cuboides`, `#/otros`, `#/tutoriales`; las antiguas redirigen con subruta y parámetros ✔ · 34 textos visibles cambiados («vendado» → «bandaged» y nombres en español) ✔ · test de textos visibles (con sabotaje) ✔ · Chromium 360/768/1280 claro y oscuro ✔ · Action «Tests (rápido)» de eba4f57 ✔ · Pages ✔ · artifact actualizado ✔ (misma URL).

> Sesión «conmutadores de vendados» (18/12/2026): el reproductor de los consejos dibuja los bloques unidos ✔ · «Abrir en la herramienta» abre Bandaged Cubes con los bloques y el caso (`?bloqueos=…&caso=…`) ✔ · nombre del 3x3 con una barra (Jaap: «bandaged cube» con una pieza de 1x1x3; «1x1x3 Block»; no es el Siamese Cubes) ✔ · apartado de la barra: giros bloqueados, sitio cómodo (DL), estrategia, 7 ejemplos ✔ · conmutador de 3 esquinas ✘ (**no existe**: con la barra, 120 colocaciones de las esquinas, demostrado; en su lugar, dos parejas) · otros vendados: pareja (2), 1x2x2 (1), dos barras (1) ✔ · **177 algoritmos comprobados** (11 nuevos; piezas exactas, legalidad desde el resuelto y desde el caso) ✔ · sabotaje ✔ · app: cada ejemplo en Bandaged y vuelta ✔ · `test:humo` 77/77 ✔ · Chromium 84 páginas + los 13 reproductores (360/768/1280 × oscuro/claro) sin fallos ✔ · Bandaged sin cambios de scrambles ni soluciones ✔ · HTML 758,2 → 766,6 KB · Action «Tests (rápido)» de d56aba4 ✔ (run 50378522948; la primera vez falló el checkout con un 503 de GitHub, relanzada) · Pages ✔ · artifact actualizado ✔ (misma URL).

> Sesión «Tutorials» (16–17/12/2026): sección `#/tutorials` (menú, pie y tarjeta en la portada) ✔ · básicos de 2x2–7x7, Pyraminx, Skewb, Square-1 y Megaminx ✔ · consejos de vendados, cuboides, shape mods y Clover ✔ · **166 algoritmos comprobados** sobre el modelo ✔ · secuencias de los textos comprobadas ✔ · el comprobador detecta efectos falsos ✔ · «Ver», «Abrir en la herramienta» y «Practicar» ✔ · enlaces desde cada herramienta ✔ · modo aprender sin cambios (mismas constantes, ahora en `algoritmos.js`) ✔ · contenido en otro script, cargado al entrar ✔ · portada Pages +2,1 KB gz, carga igual ✔ · Chromium 84 páginas (360/768/1280 × oscuro/claro) sin fallos ✔ · Action «Tests (rápido)» ✔ (5248211) · Pages ✔ · artifact ✘ (servidor de artifacts sin conectar) · FTO ✘ (fuera, como se pidió).

> Noche 19 (16/12/2026): **Super Floppy** pintar (2D y 3D) ✔ · «Colocar piezas» con las esquinas por sus 12 sitios (`colocarPiezas.sitios`) ✔ · 200 estados ida y vuelta con acciones de usuario (16,9 toques de media) ✔ · rechazos con mensaje ✔ · Chromium 8 combinaciones (pintar y colocar) ✔ · **Clover Cube sin jumbling** (Others) ✔ · s = √2, r = 1 (Ruwix + comprobaciones del usuario; no contradice el modelo) ✔ · |G| = 6!⁴·2⁸ (Schreier–Sims) ✔ · módulo de cortes esféricos en `src/core/` ✔ · validador con un rechazo por restricción ✔ · scramble de estado aleatorio ✔ · solver en dos fases con presupuesto de nodos: 1000/1000 + 1000/1000, media 38,9 giros, 129 ms (máx. 399 ms) ✔ · «Colocar piezas» ✔ · 3D con malla, plástico de los cortes y giros animados (regla giro3D) ✔ · 2D con arcos ✔ · huellas y sabotaje ✔ · Chromium 8 combinaciones (portada → Others → Clover → scramble → resolver → reproducir; pintar; colocar) ✔ · fps con GPU real ✘ (solo SwiftShader) · jumbling ✘ (no se pedía) · Action «Tests (rápido)» ✔ (7ae7ced) · Pages ✔ (app-6cc6c88d.js con el Clover) · artifact actualizado ✔.

> Sesión «carga con caché + Super Floppy» (15/12/2026): **Pages en varios ficheros con hash** (JS, CSS y fuentes aparte; el Worker con la URL del script) ✔ · portada con caché Fast 3G ×4 **2,79 → 0,96 s** (otra tanda 3,24 → 1,21) ✔ · en frío 3,48 → 3,00 s ✔ (primer pintado +0,4–0,75 s ✘) · artifact y file:// siguen en un solo fichero ✔ · 16 combinaciones de entornos en Chromium ✔ · fuentes iguales, sin parpadeo nuevo ✔ · **Super Floppy** (Cuboids): forma que cambia y lado sin esquinas bloqueado ✔ · BFS completo = Jaap (3.041.280, Dios 15, media 9,8558) ✔ · solver óptimo 1000/1000 con cada giro legal ✔ · scramble exacto y uniforme ✔ · 3D con la deformación y 2D ✔ · validador ✔ · pintar y «Colocar piezas» ✘ (pendiente, con aviso) · huellas y sabotaje ✔ · Chromium 8 combinaciones ✔ · Action «Tests (rápido)» ✔ (2290132) · Pages ✔ (ficheros con hash en vivo, Worker sin errores) · artifact republicado ✔.

> Sesión «herramientas con el estilo nuevo» (14–15/12/2026): un solo juego de tokens (`@theme`: paleta + colores con significado; `estilos.css` sin colores) ✔ · Space Grotesk en todos los títulos, fuera Bricolage ✔ · componentes compartidos con Tailwind (`clases.js`: botones, chips, paneles, campos, reproductor y fases, mensajes, «Colores», «Colocar piezas», «Tus bloques», modo aprender) ✔ · WCA, Bandaged, Cuboids y Shape Mods con el estilo nuevo y la etiqueta «WCA · 3x3» ✔ · `estilos.css` 30,7 → 7,5 KB ✔ · contraste ≥ 4,5:1 (test con los pares nuevos) ✔ · ≥ 44 px, sin scroll a 360 px ✔ · mismos scrambles y soluciones (solo cambia el aspecto) ✔ · tests 73 humo + 51 app + 26 colocar + 60 bloqueos + 18 aprender ✔ · todos los `comprobar-*.py` ✔ · **HTML gzip −9,1 KB** ✔ · portada Fast 3G ×4 con caché **igual que antes de la sesión (~1,6–1,8 s), no recuperada a 1,2–1,4** ✘ · Action «Tests (rápido)» y Pages del commit 2065dc4 ✔ · artifact republicado ✔.

> Sesión «portada nueva» (14/12/2026): portada con el diseño de la landing de la misión 5 (titular con el cubo y «sticker-pop», scramble de 3x3 real, «01 · Puzzles» con tarjetas a partir de los datos, «02 · Funciones», «03 · Cómo funciona», llamada final) ✔ · Tailwind CSS v4 solo en compilación, un único `@theme`, sin preflight (17,9 KB; 4,0 KB gzip) ✔ · Space Grotesk 700 incrustada (7,3 KB) ✔ · cabecera y pie compartidos; contenido de las herramientas igual píxel a píxel ✔ · contraste ≥ 4,5:1 de los colores nuevos en los dos temas (test) ✔ · ≥ 44 px, foco, sin scroll a 360 px, con y sin «reducir movimiento», sin red ✔ · enlaces antiguos ✔ · `test:humo` 69/69 ✔ · tests de la app, diseño y colores 47/47 ✔ · `comprobar-diseno.py` ✔ · **+15,9 KB gzip** (pedido ~15) · **portada Fast 3G ×4 en frío +0,12–0,21 s** ✔ · **con caché ×4 +0,4–0,6 s** ✘ (ver abajo) · Bricolage sigue (títulos de las herramientas) · Action «Tests (rápido)» ✔ y Pages ✔ (b8b7cf9) · artifact ✔.

> Sesión «Shape Mods con colores» (12/12/2026): Fisher, Windmill y Axis, cada uno una línea del registro sobre el modelo genérico (cuerpo girado; colores por cara) ✔ · geometría con fuentes (Axis: código de jstar0; Fisher y Windmill: ruwix y cubesimulator; supuestos documentados) y piezas iguales a las publicadas ✔ · orientaciones que se ven deducidas de la forma y los colores (también de esquinas y aristas) ✔ · grupo demostrado: Fisher 3x3×32, Windmill 3x3×256, Axis = supercubo (publicado) ✔ · validador con un rechazo por restricción ✔ · pintar sobre la forma que se ve ✔ · «Colocar piezas» con colores ✔ · solver 1000/1000 en los tres (con el puzzle reorientado) ✔ · scramble exacto ✔ · 3D/2D con plástico en los cortes ✔ · portada y sección ✔ · Mirror y Ghost, mismos scrambles y soluciones ✔ · Chromium (5 shape mods × 8 combinaciones, colocar, colores personalizados) ✔ · HTML +6,3 KB · Action «Tests (rápido)» ✔ (998d61a) · Pages ✔ · artifact republicado ✔.

> Sesión «análisis que no acaba» (10/12/2026): diagnóstico ✔ · el 5x5 de TheMaoiSha, de > 20 min sin acabar a ~7–8 s, con el grupo demostrado ✔ · topes de trabajo en todo el análisis (al azar, la peor ~20 s: **por encima de los 10 s pedidos** ✘) ✔ · práctico dirigido (mezcla de la forma con 60 giros: 35 → 80 %) ✔ · fase, progreso y «Cancelar» ✔ · análisis guardado en el navegador (reabrir: < 1 s) ✔ · 3x3 de Meffert, de 13 a 1,7 s ✔

> Sesión «colores personalizados» (09/12/2026): botón «Colores» en cada puzzle (hoja desde abajo, objetivos ≥ 44 px) ✔ · color y nombre de cada cara, guardados por puzzle en localStorage (try/catch; bloqueado → estándar, los cambios valen hasta recargar) ✔ · «Restablecer colores estándar» ✔ · 2D, 3D, «Colocar piezas», pintar, bloqueos y textos (modo aprender, mensajes, leyenda, notas) ✔ · nombres con género y número («las aristas blancas» → «las aristas negras») ✔ · aviso al elegir un color igual o casi igual (ΔE < 12) ✔ · shape mods: color del material ✔ · mismos scrambles y soluciones con la misma semilla ✔ · Chromium (Square-1 negro en 2D y 3D, Mirror Blocks dorado; escritorio/móvil, oscuro/claro) ✔ · HTML +15,6 KB (+4,9 KB gzip). Action «Tests (rápido)» ✔ y Pages ✔ (e816462); artifact republicado.

> Noche 18 (01–02/12/2026), investigación del QiYi Clover Cube (sin cambios en la app): identificación con fuentes (pocas) y un modelo validado contra Jaap ✔ · sin jumbling |G| = 6!⁴·2⁸ ✔ · jumbling a 70,53° y regla de legalidad exacta ✔ · forma de cubo con jumbling 24!·2¹¹; 589.767 formas a 7 giros ✔ · solver en dos fases ~45 giros (óptimo ✘) ✔ · dibujo de superficies curvas con capturas ✔ · plan en 2–3 noches ✔ · geometría física sin confirmar ✘ (medidas en el informe). Informe: `docs/investigacion-clover.md`; prototipos en la rama `investigacion/clover`; decisiones pendientes en DECISIONES.md.

> Progreso de la sesión «carga más rápida» (27–28/11/2026): a · la página y el Worker son el mismo script ✔ · c · registro perezoso, sin Proxy (nada se construye en la portada, ni en la página ni en los Workers) ✔ · primer uso de un puzzle sin esperar dos construcciones seguidas ✔ (3x3 igual que antes; los rápidos, +30–70 ms) · b · fuentes solo con los caracteres que se usan ✔ (Inter con el eje entero: limitarlo cambiaba el suavizado ✘) · e2 · la portada no comprueba WebGL ni lee la maquetación ✔ · mismo aspecto píxel a píxel ✔ · cuatro entornos en Chromium (Pages, artifact, file://, sin Worker; 16 combinaciones) ✔ · **portada con Fast 3G y CPU ×4: 4,04 → 2,15 s; 376 → 231 KB** · build en varios ficheros (d) ✘ (para la noche de la PWA).

> Investigación de carga (27/11/2026, sin cambios en la app): main descarga 376 KB (gzip; Pages no sirve brotli) y la portada tarda 4,2 s en un móvil con Fast 3G y CPU ×4; el texto del Worker duplica el 98,5 % del script y el registro construye los 16 puzzles al cargar. Prototipos medidos (rama `investigacion/carga`): Worker sin duplicar + registro perezoso + fuentes → 223 KB y 2,3 s, en un solo HTML. **Decidido y hecho** en la sesión «carga más rápida» (abajo); informe en `docs/investigacion-carga.md`, resumen en DECISIONES.md. Medir: `python scripts/medir-carga.py`. Action «Tests (rápido)» ✔ y Pages ✔ (c221dc7).

> Progreso de la noche 16 (Shape Mods): modelo genérico `crearShapeMod({ id, nombre, cortes })` (estado por piezas de kociemba.js + centros que se ven; la forma de cada pieza se calcula una vez) ✔ · geometría del Mirror Blocks (orden de grosores publicado, 57 mm) y del Ghost Cube (ajuste publicado a una foto; supuestos documentados) ✔ · centros con orientación visible deducidos de la simetría de su forma ✔ · grupo demostrado (Schreier–Sims) y estados con la forma de cubo ✔ · «resuelto» = se ve como el cubo resuelto ✔ · validador con un rechazo por restricción ✔ · «Colocar piezas» con la forma de cada pieza en la bandeja ✔ · pintar desactivado con mensaje ✔ · solver Kociemba + fase de centros (ganchos opcionales en kociemba.js; el 3x3 de WCA da exactamente las mismas soluciones) ✔ · scramble de estado aleatorio exacto ✔ · vista 3D con material metálico y 2D en proyección ✔ · sección Shape Mods disponible con `#/shapemods` y `#/shapemods/<id>`, «más pronto» Fisher / Windmill / Axis ✔ · 1000/1000 resueltos en los dos ✔ · Chromium real (8 combinaciones) sin errores ✔ · modo aprender de un shape mod ✘ (no se pidió).

## Sesión: conmutadores y conjugados para tu 3x3 bandaged (18–19/12/2026)

Por qué y cómo: DECISIONES.md (misma sesión); cómo está hecho: ARQUITECTURA.md («Algoritmos para un 3x3 bandaged»).

### Qué hay
- `src/core/bloqueos-algoritmos.js`: para la configuración del usuario, los giros del resuelto (libres, qué bloques
  impiden los demás, qué bloques se llevan) y algoritmos por tipo: 3-ciclo de aristas, 3-ciclo de esquinas, girar dos
  esquinas, voltear dos aristas, dos parejas de esquinas y dos de aristas. Hasta 6 por tipo, con su forma.
- Lo que no hay se explica: imposible (demostrado con el grupo), existe pero no es corto, sin comprobar (grupo no
  exacto) o faltan piezas sueltas. Con BFS completo, «el más corto posible tiene N giros».
- Conjugado para una pieza concreta (la preparación más corta que la lleva a donde actúa un algoritmo encontrado).
- «Con tu cubo» (`#/tutoriales/bandaged?bloqueos=…`): configuración (la del enlace, la del 3x3 de Bandaged Cubes, la
  barra o los ejemplos), dibujo, giros, algoritmos con «Ver en el puzzle» y «Probar en la herramienta», progreso y
  «Cancelar». Bandaged Cubes enlaza con «Conmutadores y conjugados para tus bloques →» (3x3 con bloques; por enlace o firma).
- Ejemplo «5x5 de TheMaoiSha» (diseñado por él; «Mi MAYOR RETO RUBIK en TODA mi VIDA | Resuelvo y analizo mi creación
  RUBIK más EXTREMA!», https://youtu.be/p8F3ApBOzqE) en los ejemplos del 5x5, con el crédito en «Tus bloques».
  Enlace directo: `#/bandaged?puzzle=5x5&bloqueos=B.B23.BL-B13.BL3-B31.B32.B33.BL1-D.D21.DL-D11.DL3-D31.D32.D33.DL1-DB.DB1.DB3.DBL.DBR-F.F21.FL-F11.F12.F13.FL3.L13.U31.U32.U33.UF.UF1.UF3.UFL.UL3-F31.FL1-FR1.R31.R32-R13.R23.UR1-U.U21.UL-U11.UL1`.

### Resultados (Node, escritorio; `scripts/medir-algoritmos.mjs`)
| Configuración | Buscador | Encontrados (efectos distintos) | Sin algoritmos |
|---|---|---|---|
| Barra 3x1x1 | 0,8 s | aristas3 388, giro2 30, volteo2 24, parejasE 165, parejasA ~300 | esquinas3 imposible (120 colocaciones) |
| Pareja | 1,0 s | los seis tipos (3-ciclos de 8 giros) | — |
| Centro + arista, 1x2x2, 1x2x3, varios | 0,6–1,0 s | casi todos | 1x2x3 y varios: esquinas3 imposible (120 / 20 colocaciones) |
| 2x2x2 | 0,7 s | cinco tipos | volteo2: existe, ninguno corto |
| Dos barras | 0,4 s | aristas3 32, parejasA 46 | esquinas3 y giro2 imposibles; volteo2 y parejasE: ninguno corto |
| Quintamese | < 0,1 s | aristas3, parejasA | sin esquinas sueltas; volteo2 imposible |
| Meffert | 0,3 s (+0,9 s análisis) | cinco tipos (con óptimos del BFS) | volteo2 imposible |
| Casi bloqueado | < 0,1 s | — | todo imposible (demostrado) |
| Bicube, CAB, twistypuzzles | < 0,1 s | — | faltan piezas sueltas |
| Most signatures | 0,5 s | giro2 | esquinas3 sin comprobar (grupo no exacto); el resto, ninguno corto |

Chromium (`scripts/medir-con-tu-cubo.py`, sin Worker para que llegue el freno; análisis + buscador, mediana de 3):

| Configuración | ×1 | ×4 |
|---|---|---|
| una pareja | 1,5 s | 8,7 s |
| una barra 3x1x1 | 1,3 s | 7,7 s |
| un bloque 2x2x2 | 1,0 s | 5,7 s |
| dos barras | 1,2 s | 6,9 s |
| varios bloques | 1,4 s | 8,0 s |
| 1x2x3 | 1,2 s | 7,3 s |
| Meffert | 1,6 s | 4,9 s |
| CAB 5-5 | 0,4 s | 0,4 s |

### Verificación
- `tests/algoritmos-bandaged.test.mjs` (31): ejemplos de la app, la barra y 8 al azar: cada algoritmo legal, conserva
  los bloques y hace exactamente lo que dice (comprobado con colores, por otro camino), y su forma desarrollada da el
  mismo algoritmo; los conocidos de los consejos salen; determinismo (reloj lento y otro puzzle); imposibles, sin
  piezas, BFS de Meffert, presupuesto, conjugado por pieza, la comprobación rechaza efectos falsos.
- Sabotaje (ciclos anotados al revés) detectado; deshecho.
- `tests/app.test.mjs` «app: Con tu cubo» (en `test:humo`): enlace desde Bandaged Cubes, resultados del Worker, «Ver»,
  cancelar mata ese Worker y la búsqueda siguiente va a uno nuevo, «Probar», 5x5 de TheMaoiSha con su crédito.
- `test:humo` ✔ · `tipos` ✔ · diseño 12/12 · tutoriales ✔.
- Chromium (`scripts/comprobar-con-tu-cubo.py`): 360/768/1280 × oscuro/claro, por enlace y por firma, Ver, Probar,
  conjugado, cancelar, TheMaoiSha: 0 fallos, sin scroll ni errores de consola, objetivos ≥ 44 px.
- Tamaño: `dist/index.html` 766,6 → 804,6 KB (app 555 → 578 KB; tutoriales 80,7 KB, solo al entrar).

### Pendiente
- Comprobar con cubos físicos algunos algoritmos generados (barra: `[D B U F, R]`, `[D F' L2 F D', R2]`).
- Dos barras: volteos de aristas y dos parejas de esquinas existen pero no salen cortos (B de un giro o dos caras
  opuestas no basta; probar B más largas o S más largas si interesa).
- 4x4 y 5x5 (fuera de esta sesión).

## Sesión: botones de las secciones y nombres en español (18/12/2026)

**Hecho**
- Portada: el botón para entrar en cada sección es el mismo en todas las tarjetas (`BOTON_SECCION` en
  `src/app/portada.js`: blanco, texto casi negro, `min-h-11`, esquinas redondeadas, con un borde fino para que se vea
  sobre la tarjeta casi blanca de Tutoriales en el tema oscuro). Antes solo WCA Puzzles tenía botón; Bandaged Cubes,
  Shape Mods, Cuboides, Otros y Tutoriales eran texto subrayado. Las secciones bloqueadas siguen sin botón.
  Los otros enlaces a secciones (menú de la cabecera y del pie, «Volver», «Tutorial de…» en las herramientas) son
  navegación, no tarjetas: se quedan como estaban.
- Nombres: Cuboids → **Cuboides**, Others → **Otros**, Tutorials → **Tutoriales** en el menú, el pie, la portada (tarjetas,
  etiqueta del titular), los títulos (`document.title`), las etiquetas («Cuboides · 3x3x2 Domino») y los tutoriales.
- Rutas: `#/cuboides`, `#/otros`, `#/tutoriales` (con sus subrutas). Las antiguas (`#/cuboids…`, `#/others…`,
  `#/tutorials…`) llevan a las nuevas con la subruta y los parámetros (`#/cuboids/3x3x2?caso=…` → `#/cuboides/3x3x2`
  con el caso en el editor).
- **34 textos visibles cambiados**: 8 en `secciones.js` (nombre y etiqueta de las tres secciones, y los resúmenes de
  Bandaged Cubes y Tutoriales); 5 en `plantilla.html` («Tutoriales» en cabecera, menú móvil y pie; la etiqueta del
  titular; la ayuda «cubo bandaged»); 2 en `main.js` (aviso de Bandaged Cubes y el título); 3 en `bloqueos.js`
  (nombre del puzzle y método del solver); 1 en `nxn-identidad.js`; 8 en los consejos; 6 en los tutoriales; y la meta
  description de `scripts/build.mjs`. La cita de Jaap («bandaged cube») se queda.
- Código, ficheros, variables y la documentación .md interna: sin cambios de nombre (ids `cuboids`, `others`, `tutorials`).

**Verificación**
- `tests/diseno.test.mjs` 12/12: rutas nuevas, etiquetas, botones iguales (sin `underline`), rutas antiguas → nuevas
  (9 casos, con y sin parámetros), y `textosProhibidos()` vacío (con dos sabotajes de muestra que el detector encuentra).
- `tests/app.test.mjs`: los tests de portada, navegación, Cuboides, Tutoriales y consejos, más uno nuevo de
  redirecciones en la página (7 rutas antiguas, una con `?caso=`, el enlace de un tutorial y el texto de Bandaged Cubes).
- Sabotaje manual: volver a poner «Cubo vendado» en `bloqueos.js` → falla `textos visibles`; deshecho.
- Chromium (`scripts/comprobar-secciones-es.py`): portada y cada sección a 360/768/1280 px, claro y oscuro: 0 fallos;
  botones de 44 px, contraste 18,3:1, foco visible, sin scroll horizontal; capturas antes/después en `docs/capturas/`
  (`botones-antes-*`, `botones-despues-*`, no se suben).

## Sesión: conmutadores y conjugados para vendados sencillos (18/12/2026)

### Qué hay
- **Reproductor con bloques**: los ejemplos de los consejos de vendados se dibujan con el 3x3 con esos bloques (piezas
  unidas, como en Bandaged Cubes). «Abrir en la herramienta» abre `#/bandaged?bloqueos=…&caso=…` (el formato de
  bloqueos de la app) con el caso en el editor; Bandaged Cubes lee `?caso=` como las demás herramientas.
- **Un 3x3 con una barra (3x1x1)**, apartado propio: nombre en la comunidad (Jaap Scherphuis: «bandaged cube» con una
  pieza de 1x1x3, una mitad del Siamese Cubes de Tony Fischer; «1x1x3 Block» en las listas de vendados), qué giros
  bloquea según dónde esté, ponerla en DL (U y R libres), estrategia, conmutadores y conjugados, y qué hacer si estorba
  o está al revés. 7 ejemplos: dar la vuelta a la barra (L' F' D'), tres aristas ([R U R' U', U' R2 U]), dos parejas
  de esquinas ((R U R' U') ×3), girar dos esquinas ([L' F D2 F' L, U2], la barra sale y vuelve), conjugado con R'
  (dos esquinas vecinas), tres aristas de arriba (U-perm de dos caras) y apartar la barra con D2 (conjugado).
- **Otros vendados sencillos**: pareja 1x1x2 (Niklas con U que aparta la pareja; tres aristas del medio sin R), bloque
  1x2x2 (tres esquinas de arriba empezando con U) y dos barras (tres aristas del medio con U D' para apartar las
  barras).
- **No existe un conmutador de tres esquinas con la barra**: las esquinas solo tienen 120 colocaciones (Schreier–Sims;
  ver DECISIONES). El texto lo explica y da lo mínimo (dos parejas).

### Verificación
- `tests/tutoriales.test.mjs`: 177 algoritmos (11 nuevos) con sus piezas exactas, legalidad desde el resuelto y desde
  el caso; giros libres de cada bloque, 24 posiciones de la barra (diámetro 3), grupo con la barra = `grupoFase2` y
  120 colocaciones de las esquinas sin ninguna de 1–3 esquinas; A-perm inalcanzable; enlace con el formato de
  `textoDeBloqueos`. El comprobador detecta 6 efectos falsos nuevos; sabotaje a mano (piezas, orden) detectado.
- `tests/app.test.mjs`: los 13 ejemplos de los consejos de vendados se dibujan con sus bloques (los polígonos del 3x3
  con bloques, distintos de los del 3x3), se abren en Bandaged Cubes (bloques de la URL, caso en el editor = el del
  reproductor, sin errores) y se vuelve.
- `test:humo` 77/77. Chromium (`comprobar-tutoriales.py`, ampliado): 84 páginas y los 13 reproductores abiertos a la vez
  en 360/768/1280 × oscuro/claro, sin scroll ni fallos; un ejemplo abierto en la herramienta.
- Tamaño: `dist/index.html` 758,2 → 766,6 KB (tutoriales 57,7 → 66,1 KB, solo se ejecuta al entrar); app 555,3 KB.

### Pendiente
- Comprobar con un puzzle físico (una barra hecha con cinta o un 1x1x3 Block) que los textos se entienden y que los
  ejemplos se hacen bien con el cubo en la mano (sobre todo «Girar dos esquinas», donde la barra sale y vuelve).
- Con dos barras, demostrar cuántas colocaciones tienen las esquinas (los lazos de hasta 7 giros dan 4; no está probado
  que sean todas).

## Sesión: sección «Tutorials» (16–17/12/2026)

### Qué hay
- **`#/tutorials`**: índice con 14 tarjetas (Básicos y Consejos) y `#/tutorials/<id>` por puzzle. Enlace en la cabecera
  (escritorio y móvil), el pie y una tarjeta en la portada («14 guías»). Nombre en inglés, contenido en español.
- **Básicos** (10): 2x2 (por capas y Ortega), 3x3 (por capas y CFOP, con las 57 OLL y las 21 PLL plegadas), 4x4–7x7
  (centros, emparejar aristas, como un 3x3 y paridades; 6x6 con `3Rw` y 7x7 con las dos aristas de paridad), Pyraminx,
  Skewb, Square-1 y Megaminx. Notación con un dibujo 2D por giro, etapas con estrategia propia y algoritmos.
- **Consejos** (4): vendados (con un bloque 2x2x2: conmutador y conjugado legales; enlace a la herramienta), cuboides
  (Floppy, Domino, Tower), shape mods (giro de centros del Axis) y Clover (conmutador de pétalos y conjugado). Cada uno:
  en qué se diferencia, por dónde empezar, qué buscar, herramientas, paridades y errores típicos.
- Cada algoritmo: «Ver en el puzzle» (reproductor 2D en la tarjeta), «Abrir en la herramienta» (`?caso=`) y, si el puzzle
  tiene modo aprender, «Practicar en el modo aprender» (`?aprender=&etapa=`: elige el método, resuelve el scramble y salta
  a esa etapa). Cada herramienta enlaza su tutorial o sus consejos (el FTO no tiene).

### Verificación
- `tests/tutoriales.test.mjs`: **166 algoritmos** aplicados al modelo de su puzzle, cada uno con lo que dice su texto
  (piezas que cambia, capa, caras, orden, orientación, legalidad con bloques, centros); toda secuencia escrita en los
  textos es un trozo de un algoritmo comprobado; las etapas de «Practicar» existen en el modo aprender; el comprobador
  detecta 9 efectos falsos.
- `tests/app.test.mjs`: índice sin construir puzzles, tutorial del 3x3 (solo construye el 3x3), «Ver», caso en la
  herramienta y vuelta atrás, «Practicar» (método y etapa), enlaces desde vendados, cuboides, shape mods, Clover y
  Pyraminx (y ninguno en el FTO), consejos de los vendados con el enlace a la herramienta.
- Chromium (`scripts/comprobar-tutoriales.py`): índice + 14 páginas × 360/768/1280 × oscuro/claro = 84 páginas, sin
  scroll horizontal, objetivos ≥ 44 px, foco visible, ningún algoritmo más ancho que su tarjeta, JetBrains Mono, sin
  errores de consola. Encontró un fallo real (abrir `#/tutorials` directamente; ver DECISIONES), ya arreglado.
- Tamaño: `dist/index.html` 692,1 → 758,2 KB (tutoriales 57,7 KB como texto, no se ejecuta hasta entrar); Pages:
  `app` 549,8 → 555,2 KB, estilos 40,7 → 42,8 KB, `tutoriales-<hash>.js` 57,7 KB aparte.
- Carga (`medir-carga.py`, mediana de 3–5): **Pages**, Fast 3G ×4: portada fría 2,96 → 2,92 s, con caché 0,38 → 0,35 s,
  267,2 → 269,3 KB gz. **Un solo HTML** (artifact): 266,6 → 285,8 KB gz; portada fría Fast 3G ×4 3,39 → 3,55 s,
  Slow 3G ×4 8,20 → 8,10 s (ruido del mismo orden).

### Cierre (17/12/2026)
- Tras la pausa: el test «app: navegación entre secciones» esperaba las tarjetas de la portada sin la de Tutorials (por
  eso falló la Action de 47b7e57); arreglado en 5248211. `test:humo` 77/77 en local.
- **Action «Tests (rápido)» ✔ (5248211)** · **Pages ✔** (`tutoriales-<hash>.js` aparte).
- Artifact **no republicado**: el servidor de artifacts no estaba conectado en esta sesión. `dist/artifact.html` está
  al día con 5248211 (el build no cambia): hay que republicarlo en el artifact de siempre en la próxima sesión.

### Pendiente
- Tutorial del FTO (se dejó fuera) y quizá del Megaminx con modo aprender cuando lo haya.
- Consejos de los vendados con un ejemplo de 4x4/5x5 (el reproductor ya dibuja los bloques: sesión «conmutadores de vendados»).
- **Comprobar con puzzles físicos**: que los textos de estrategia se entienden con el puzzle en la mano (sobre todo
  Square-1 y Megaminx) y la notación del Skewb y del Clover tal como la dibuja la app.

## Noche 19: Super Floppy con pintar y «Colocar piezas»; Clover Cube sin jumbling (16/12/2026)

### Parte 1: Super Floppy
- **Pintar** en 2D y 3D: las pegatinas de los sitios ocupados del estado que se edita; el validador de siempre rechaza con
  un mensaje por restricción (centro, colores de cada arista en sus 4 orientaciones, esquinas…).
- **«Colocar piezas»**: 4 esquinas por sus 12 sitios y 4 aristas con 4 orientaciones. `src/core/colocar.js` acepta
  `colocarPiezas.sitios` (huecos extra que no son de ninguna pieza en el resuelto); el editor dibuja los 17 sitios.
- 2D nuevo: por casilla, cuadrado = cara de arriba, cuadradito = cara de abajo, tiras = lados; tres capas (encima, plano,
  debajo), los sitios vacíos en discontinuo.
- Tests: ida y vuelta con 200 estados al azar colocados con las acciones del usuario (media 16,9 toques, 12–23); rechazos
  con mensaje; el modelo (9 piezas, 17 huecos, nombres de tipo, autorrelleno que no coloca la 4.ª esquina).
- Chromium (`comprobar-cuboides.py` con pintar, `PUZZLES=noche19 comprobar-colocar.py`): escritorio y móvil × oscuro y
  claro × 2D y 3D, sin errores de consola. **Pendiente**: nada de lo pedido.

### Parte 2: Clover Cube (sin jumbling)
- **Geometría**: esfera por arista con centro en su punto medio y radio 1 (s = √2, r = 1, medio lado = 1). Fuentes:
  simulador de Ruwix (cortes por los centros de las caras y las esquinas, «Curvy Copter con esquinas escondidas») y las
  tres comprobaciones del usuario con el físico. Es el caso límite del modelo de la noche 18 (sin pegatinas de esquina,
  las mismas piezas que se mueven): no lo contradice. Diseñador: Yukang Wu (Rob's Puzzle Page) o Leslie Le (Ruwix).
- **Grupo**: |G| = 6!⁴·2⁸ = 68.797.071.360.000 (Schreier–Sims, test); 4 órbitas de 6 pétalos y 12 hojas.
- **Solver** (Worker; tablas ~1 s en Node): IDA* de pétalos que minimiza el total + fase 2 por Dijkstra sobre los 512
  patrones de hojas; búsqueda ponderada y respaldo garantizado, todo con presupuesto de nodos. Suite completa: 1000
  scrambles y 1000 estados al azar resueltos (100 %), cada solución aplicada giro a giro; **media 38,9 giros** (máx. 61);
  **129 ms de media** (máx. 399 ms) en Node; 958 + 42 por la fase óptima / ponderada, 0 por el respaldo.
- **Chromium** (`scripts/comprobar-clover.py`, escritorio 1280 y móvil 390 con CPU ×4; SwiftShader):
  | | escritorio | móvil (CPU ×4) |
  |---|---|---|
  | abrir Others → primer scramble (tablas + scramble) | 1,2–1,3 s | 1,4–1,7 s |
  | «Nuevo scramble» | 0,12–0,32 s | 0,27–0,33 s |
  | Resolver (hasta ver la solución) | 0,47–0,58 s | 0,36–0,58 s |
  | fps al reproducir (SwiftShader, GL por software) | 11–14 (3x3: 12) | 20–21 (3x3: 24) |
  Los fps de SwiftShader solo sirven para comparar: el Clover va como el 3x3 en las mismas condiciones (por fotograma
  solo cambian uniformes). **Con GPU real no se ha medido** (no hay móvil en la sesión).
- **3D**: 21.020 triángulos (9.156 de pegatinas, 11.864 del plástico de los cortes); la geometría 3D se construye la
  primera vez que se pide. Las capturas a mitad de giro mostraban puntitos y cuñas oscuras (grietas del quadtree e
  interpolación del borde): arreglado con rejilla uniforme y partiendo aristas (DECISIONES.md).
- **HTML**: `dist/index.html` 681,6 → 708,7 KB (+26,5 KB; +10,4 KB gzip).
- Huellas nuevas solo del Clover; sabotaje (cambiar el giro UF por el DF) detectado por `test:humo` y deshecho.
- **Jumbling** (no implementado): 70,53° (arccos 1/3) sigue valiendo; no se ha encontrado qué aristas quedan libres en el
  Clover concreto. Lo preparado y lo que cambiaría, en DECISIONES.md.
- **Para comprobar con el físico (solo giros de arista)**: un scramble de la app sobre el Clover resuelto deja el mismo
  dibujo que el 2D/3D; la solución de la app lo resuelve; el sentido de los giros da igual (180°); dos giros de aristas
  que no comparten cara conmutan; `UF UR UF UR UF UR` (o la que se quiera) deja lo mismo en el físico y en la app.

## Sesión: carga con caché de la portada + Super Floppy (15/12/2026)

### Parte 1: carga con caché (sin service worker)
- `npm run build` genera además `dist/pages/` (la versión de GitHub Pages): `index.html` pequeño (47 KB) +
  `app-<hash>.js` + `estilos-<hash>.css` + las tres fuentes `*-<hash>.woff2` (precargadas, `font-display: swap`). Los
  nombres llevan las 8 primeras cifras del sha256 de su contenido: nunca se mezclan ficheros de dos versiones. El Worker
  se crea con la URL del script (`scriptWorker` en `crearMotor`), no con un blob. `dist/index.html` (doble clic) y
  `dist/artifact.html` siguen siendo un único fichero. La Action de Pages publica `dist/pages/`.
- Medido con `scripts/medir-carga.py` (Fast 3G, CPU ×4, intercalado; la máquina iba más lenta que en sesiones
  anteriores, así que lo que vale es la comparación dentro de cada tanda; `docs/carga/cache-*.json`):

  | Tanda | Versión | Portada en frío | Con caché | Primer pintado en frío | 3x3 listo |
  |---|---|---|---|---|---|
  | 1 (7 rep.) | un solo HTML (antes) | 3,71 s | 2,66 s | 1,82 s | 8,57 s |
  | 1 | fuentes aparte | 3,73 s | 1,71 s | 2,05 s | 7,94 s |
  | 1 | JS y CSS aparte | 3,84 s | 2,30 s | 3,12 s | 8,28 s |
  | 1 | **las dos (aplicada)** | **3,19 s** | **0,94 s** | 2,41 s | 7,87 s |
  | 2 (9 rep.) | un solo HTML | 3,48 s | 2,79 s | 1,47 s | 7,85 s |
  | 2 | **las dos** | **3,00 s** | **0,96 s** | 2,22 s | 7,62 s |
  | 3 (9 rep.) | un solo HTML | 3,71 s | 3,24 s | 1,83 s | 8,78 s |
  | 3 | las dos | 3,29 s | 1,21 s | 2,43 s | 8,20 s |
  | 3 | JS y fuentes aparte, CSS dentro | 3,32 s | 1,04 s | 2,24 s | 8,06 s |

  Criterio: con caché ≤ ~1,2 s ✔ y la portada en frío no más de 0,1 s peor ✔ (es 0,4–0,5 s mejor). **Pero el primer
  pintado en frío llega 0,4–0,75 s más tarde** (el HTML ya no trae el contenido de golpe; la portada completa sí llega
  antes). Una tanda con el CSS dentro del HTML no lo arregla de forma clara (dentro del ruido): queda como pendiente.
- Transferido: igual (253 KB gzip). Chromium: `comprobar-entornos.py` (Pages en varios ficheros, file://, artifact y sin
  Worker × escritorio/móvil × oscuro/claro) sin fallos ni errores; en Pages, cálculos en el Worker. Fuentes: mismas
  capturas; con caché ya están cargadas a los ~0,3 s (antes ~0,7 s); el primer fotograma, igual que antes.

### Parte 2: Super Floppy (Cuboids)
- `src/puzzles/super-floppy.js`; fuentes y decisiones en DECISIONES.md. Notación de Jaap: R, L, F, B con `'` y `2`
  (cuartos de vuelta; R2 cuenta 1). Versión oficial: un lado sin ninguna esquina no gira.
- **Espacio y número de Dios**: BFS completo **3.041.280** posiciones, **15** giros de cara, media **9,8558**, con la
  distribución exacta de Jaap (test). Tabla: 5,3 MB; BFS ~1,8 s en Node en este portátil; en Chromium (`medir-primer-uso.py`) el primer
  scramble sale en ~1,05 s con CPU ×1 y ×4 (el freno de CPU de DevTools no parece llegar al Worker: en un móvil real,
  estimado ~4 s, sin medir).
- **Solver** óptimo desde la tabla: 1000/1000, longitud media **9,81** (= la distancia del BFS en cada caso), máx. 14 en la
  muestra; cada giro comprobado legal en su momento. **Scramble** de estado uniforme (1000 sin redundancias; media 9,82;
  el scramble lleva exactamente al estado elegido; reparto uniforme de la primera esquina).
- **Validador** (centro, aristas en sus 4 orientaciones, esquinas por sitio, repetidas/faltan) ✔. **Pintar y «Colocar
  piezas»: pendientes** (desactivados con un aviso: se carga la mezcla).
- **Vista 3D** con la forma de cada estado y giros animados (test de la animación con giros legales al azar); **2D** desde
  arriba y desde abajo. Huellas nuevas en `tests/huellas.json` (solo las suyas) y sabotaje (sufijos invertidos →
  «Super Floppy: el giro B no deja el estado de siempre»). Chromium: `comprobar-cuboides.py` con el Super Floppy
  (8 combinaciones) sin errores. El Floppy y los demás cuboides, sin cambios (mismas huellas).
- `dist/index.html`: 655,6 → 665,8 KB (gzip 258,6 → 262,5 KB).

### Pendiente
- Primer pintado en frío de Pages (+0,4–0,75 s).
- Super Floppy: pintar el estado y «Colocar piezas»; medir el BFS en móvil; la versión imitación (sin bloqueo, Dios 13).
- Action «Tests (rápido)» del commit 2290132 ✔ (la de ecdb0ef falló por `cuboides.test.mjs`, que fijaba la lista de
  cuboides; arreglado en 2290132). Pages ✔. Suite completa (`npm test`) no lanzada: conviene lanzarla en GitHub.

## Sesión: herramientas con el estilo de la portada nueva (14–15/12/2026)

Hecho (porqués y lo que no funcionó en DECISIONES.md; estructura en ARQUITECTURA.md):
- **Tokens**: la paleta y los colores con significado (`fondo`, `superficie`, `realce`, `linea`, `borde`, `tinta`,
  `tenue`, `acento*`, `error*`, `ok*`, `aviso`, `lienzo`, `raya-*`) en el único `@theme` de `tailwind.css`; el tema
  claro solo reasigna. `estilos.css` ya no define colores (lo comprueba un test). Fondo ink-950 / paper-50, paneles
  ink-900 / paper-100 (propuesta 2).
- **Fuentes**: Space Grotesk 700 en todos los títulos; Bricolage Grotesque fuera del build (propuesta 1).
- **Componentes** (propuestas 3 y 4), con Tailwind y las cadenas en `src/app/clases.js`: botones (principal azul,
  secundarios con borde, de icono, de texto), chips del selector en JetBrains Mono como los de las tarjetas, paneles
  redondeados como las tarjetas, campos y desplegables, interruptor 2D/3D, reproductor y barra de fases (color por
  fase con un mapa), lista de movimientos, avisos y mensajes del validador (con borde de color), hoja de «Colores»,
  «Colocar piezas» a pantalla completa, «Tus bloques» y el modo aprender.
- **Secciones**: WCA Puzzles, Bandaged Cubes, Cuboids y Shape Mods comparten la herramienta, así que todas quedan con
  el estilo nuevo; cada una con su etiqueta encima del título (propuesta 5): «WCA · 3x3», «Bandaged · 4x4», «Cuboids ·
  3x3x2 Domino», «Shape Mods · Mirror Blocks». Un commit por sección con su verificación (los de WCA, Cuboids y Shape
  Mods arreglan los scripts de Chromium, que miraban el texto del enlace de la tarjeta de la portada desde la sesión
  anterior; Bandaged no necesitó cambios).
- **`estilos.css`**: 451 → 102 líneas (30,7 → 7,5 KB; 7,1 → 2,9 KB gzip): base, maqueta de los paneles, SVG/WebGL y
  estados que pone el código. Tailwind: 17,9 → 33,7 KB (4,0 → 6,9 KB gzip). CSS total: 48,6 → 41,2 KB (11,1 → 9,8 KB
  gzip).

Medido:
- **`dist/index.html`**: 657,2 → 655,5 KB; gzip 261,6 → 252,6 KB (**−9,1 KB**: Bricolage −13,5 KB de woff2; las clases
  en el HTML y el JS, +4,4 KB).
- **Carga** (`python scripts/medir-carga.py`, 9 repeticiones intercaladas; `docs/carga/herramientas-estilo-nuevo.json`):

  | | Antes de la sesión | Después |
  |---|---|---|
  | Portada Fast 3G ×4, en frío | 2,50 s | 2,45 s |
  | Portada Fast 3G ×4, con caché | 1,63 s | 1,67 s |
  | Portada Slow 3G ×4, en frío | 7,74 s | 7,58 s |
  | Portada Slow 3G ×4, con caché | 1,59 s | 1,55 s |
  | WCA 3x3 listo, Fast 3G ×4 | 4,61 s | 4,40 s |

  En otra tanda (11 repeticiones), con caché: 1,72 antes y 1,64 después. **No empeora, pero no vuelve a 1,2–1,4 s**.
  Sin ninguna fuente incrustada sería 1,36 s (cota): las fuentes de la primera pantalla siguen costando ~0,4 s. Limitar
  Inter a 400–600 dio −0,29 s en una tanda y 0 en la siguiente (ruido): descartado.
- **Primer uso** (`medir-primer-uso.py`, ×1 / ×4): 3x3 1451 → 1462 / 1405 → 1406 ms; 7x7, Megaminx y 4x4 vendado,
  igual o 10–170 ms menos.

Comprobado: `npm run tipos` ✔ · `test:humo` 73/73 ✔ · `test:solo` app (app, diseño, colores) 51 + 4 ✔, colocar 22 + 4 ✔,
bloqueos 56 + 4 ✔, aprender 15 + 3 ✔ (sin quitar comprobaciones; tests nuevos: contraste de los colores con
significado, `estilos.css` sin colores propios, plantilla = `clases.js`, cada color de texto con su par y sin `dark:`
en las herramientas, etiquetas) · sabotaje: `tenue` claro = ink-500 hace fallar 7 pares · Chromium sin fallos ni
errores de consola: `comprobar-diseno`, `-colores`, `-aprender`, `-bloqueos` (3x3, nxn, orden), `-3d`, `-cuboides`,
`-shapemods`, `-fto`, `-colocar`, `-entornos`, `-primer-resolver`, `-cambios`, `comprobar-fuentes inventario` (Space
Grotesk 700 en títulos, sin Bricolage) · capturas antes/después de las cuatro secciones × 360/768/1280 × oscuro/claro
(`comparar-secciones.py capturar`) y de «Colores», «Colocar piezas», «Tus bloques» y la solución con fases, revisadas.
Notas: `comprobar-bloqueos nxn` y `comprobar-3d` se cortaron una vez por tiempo (120 s) con dos Chromium y los tests a
la vez; solos pasan. Con la x de JetBrains Mono, los chips dicen «2x2» (Inter la dibujaba como «2×2»).

Pendiente: la carga con caché de la portada (ideas: que la mono y Space Grotesk de la primera pantalla no se decodifiquen
en la primera maquetación, o el build en varios ficheros de la noche de la PWA, con el script en caché de código).

## Sesión: portada nueva con el diseño de la landing de la misión 5 (14/12/2026)

Hecho (detalles y porqués en DECISIONES.md; estructura en ARQUITECTURA.md):
- **Portada** (`src/app/portada.js` + la plantilla): titular «Mezcla. Resuelve. Aprende.» con la cara del cubo (las
  nueve pegatinas con `sticker-pop` escalonado) y un scramble de 3x3 de 20 movimientos generado al cargar (sin
  construir ningún puzzle); «01 · Puzzles» con una tarjeta por sección disponible (WCA con sus 11 chips, Bandaged con
  3x3/4x4/5x5 y su dibujo, Shape Mods con sus cinco, Cuboids con sus tres y «más pronto») y las bloqueadas (Others)
  con candado y sin enlace; «02 · Funciones» en bloques alternos (pintar o colocar piezas, modo aprender, scrambles) y
  «Y además» (tus bloques, tus colores, formas raras, sin conexión); «03 · Cómo funciona» en cuatro pasos; llamada
  final; `fade-up` escalonado. Con «reducir movimiento», nada se mueve. Iconos SVG, sin emojis.
- **Rutas nuevas** `#/puzzles` y `#/funciones` (como `#/como-funciona`): la navegación de la cabecera y del pie
  funciona desde cualquier sección. Los enlaces antiguos (`#bloqueos=`, `?firma=`, `#/wca/<id>`…) siguen igual
  (tests de la app).
- **Cabecera y pie** compartidos con el estilo nuevo (marca con los cuatro pips, menú, botón de tema de siempre,
  GitHub). Las herramientas no se rediseñan: solo pasan su ancho máximo y márgenes a `.seccion-herramienta`.
- **Tailwind CSS v4** en compilación (`construirTailwind` en `scripts/construir.mjs`; devDependencies), solo en la
  portada, la cabecera y el pie (`.tw`). **Space Grotesk 700** incrustada con `scripts/fuentes.sh`.

Medido:
- **CSS de Tailwind**: 17,9 KB (4,0 KB gzip).
- **`dist/index.html`**: 611,5 → 657,2 KB; gzip 246,2 → 262,1 KB (**+15,9 KB**: Space Grotesk 7,2; Tailwind 4,0; el
  resto, el marcado de la portada y `portada.js`). Algo por encima de los ~15 KB pedidos.
- **Carga** (`python scripts/medir-carga.py`, Chromium, 9 repeticiones; `docs/carga/portada-nueva.json`):

  | Portada | Antes | Después |
  |---|---|---|
  | Fast 3G ×4, en frío | 2,28 s | 2,50 s |
  | Fast 3G ×4, con caché | 1,18 s | 1,80 s |
  | Fast 3G ×1, en frío | 2,08 s | 2,19 s |
  | Slow 3G ×4, en frío | 7,39 s | 7,79 s |
  | WCA 3x3 listo, Fast 3G ×4 | 4,51 s | 4,68 s |

  En otras tres tandas, Fast 3G ×4 en frío dio +0,12, +0,14 y +0,18 s; el ruido entre tandas es de ±0,15 s. **En
  frío se cumple el ~0,2 s; con caché no** (+0,4–0,6 s según la tanda). Causa (traza de Chromium con CPU ×4): la
  primera pantalla tiene más que maquetar (316 objetos frente a 124) y en esa primera maquetación se decodifican tres
  fuentes incrustadas en vez de dos; la maquetación pasa de 273 a 606 ms. Con `content-visibility: auto` en las
  partes de debajo (utilidad `diferido`) baja a ~350 ms. Ninguna fuente sola lo explica (quitar una cada vez: −20 a
  −160 ms, dentro del ruido). Ideas, sin hacer: decidir si la mono del scramble y la etiqueta del titular puede
  esperar (`font-display`) o si el titular puede usar menos caras.
- **Herramientas sin cambios** (`python scripts/comparar-secciones.py`): WCA 3x3, Bandaged, Cuboids 3x3x2 y Mirror
  Blocks × 360/768/1280 × oscuro/claro (24 capturas del contenido de `#herramienta`, con semilla y sin Worker): 3
  idénticas; las otras 21 solo con el contenido desplazado un número entero de píxeles (la cabecera cambia de alto:
  −7 px en 768/1280, +52 en 360) y el mismo tamaño. Desplazando 7 px las de 768/1280 de WCA y Cuboids: 8/8 idénticas.

Comprobado: `npm run tipos` ✔ · `test:humo` 69/69 ✔ · `test:solo -- app` (app, diseño y colores) 47/47 ✔ ·
`python scripts/comprobar-diseno.py` (además, la portada en 360/768/1280 × oscuro/claro × con y sin «reducir
movimiento», sin red: fuentes, animaciones, scramble, ≥ 44 px, foco, anclas bajo la cabecera, sin scroll horizontal,
0 errores) ✔ · sabotajes: bajar `acento-claro` al 56 % hace fallar el test de contraste; una clase de texto sin par
hace fallar el de «cada color tiene su par».

Pendiente: la carga con caché en móvil (arriba); quitar Bricolage cuando los títulos de las herramientas pasen a
Space Grotesk; las propuestas de unificación de las herramientas (en el resumen de la sesión, sin aplicar).

## Sesión: Shape Mods con colores (Fisher, Windmill, Axis; 12/12/2026)

Cómo se usa: README.md («Shape Mods con colores»). Fuentes, supuestos, demostraciones y lo que no funcionó: DECISIONES.md («Sesión: Shape Mods con colores»). Cómo está hecho: ARQUITECTURA.md («Shape mods», «Con colores»).

### Qué hay
- Registro: `shapeModGirado(id, nombre, eje, grados, corte, semilado)` → `crearShapeMod({ cortes: { …, ejes: cuboGirado(eje, ángulo), colores: true } })`. Fisher: 45° alrededor de U, cortes a 1/3 (supuesto). Windmill: atan(1/2) alrededor de U, cortes por las aristas verticales (c = h/√5, deducido de ruwix). Axis: 60° alrededor de (1,1,1), cortes a 1/3 (jstar0).
- Modelo genérico (sin cambiar Mirror ni Ghost): colores de las caras, `mismaPieza` (forma + colores), `oriInvisible` (esquinas, aristas y centros), `canonico`, pintar (`pintura` sobre la forma que se ve, `reconocer`), plástico en los cortes (`sinPegatina`), «Colocar piezas» con colores (`Vista3D.valores`, `valorVisible`), marcas de centro uniformes, miniaturas mirando a las caras de color.
- Portada / sección: los tres disponibles; «más pronto» genérico (chip «Más shape mods · pronto»).
- Tests: `tests/shapemods-colores.test.mjs` (13), y los tres en `colocar`, `registro` (19 entradas), `vista3d`, `humo` (huellas nuevas; sabotaje: invertir R en los de colores → «Fisher Cube: el giro R no deja el estado de siempre»; deshecho) y la app (test nuevo: scramble, pintar → rechazo → deshacer, resolver, reproducir, colocar). Chromium: `comprobar-shapemods.py` (los cinco), `comprobar-colocar.py` (`PUZZLES=fisher,windmill,axis` o `shapemods`) y `comprobar-colores.py` (Fisher con negro).

### Grupo y orientaciones (demostrado en los tests)
| | Orientación que NO se ve (y por qué) | Restricciones que quedan | Estados distinguibles | Publicado |
|---|---|---|---|---|
| Fisher | centros U y D (cuadrados girados 45°, un color: simetría de 90°) y las 4 aristas del medio (un cuadrado de un color centrado en un lateral: simétrico por la media vuelta que las voltea) | giro de esquinas, paridad | **1.384.064.104.783.675.392.000** (3x3 × 32) | no encontrado (ruwix: 16 orientaciones de centros se ven resueltas, coincide) |
| Windmill | centros U y D (cuadrados girados atan ½, un color) | giro de esquinas, volteo de aristas, paridad | **11.072.512.838.269.403.136.000** (3x3 × 256) | no encontrado |
| Axis | ninguna (las pirámides son simétricas de forma, pero tienen tres colores) | las del supercubo (+ un centro a un cuarto de vuelta) | **88.580.102.706.155.225.088.000** | = supercubo ✔ |

(|G| del mecanismo = supercubo en los tres, por Schreier–Sims; distinguibles = |G| / |cambios invisibles que están en G|: 64, 8 y 1.)

### Resultados (`CASOS=1000 tests/shapemods-colores.test.mjs`: 13/13 ✔; Node, un hilo, con otros procesos a la vez)
| | Scramble (giros: media, mín–máx) | Solución (media / máx) | Tiempo de solución (medio / máx) | Tablas | Scramble exacto | Sujetado |
|---|---|---|---|---|---|---|
| Fisher | 28,78 (19–43) | 28,72 / 42 | 135 ms / 1,03 s | las de Kociemba (1,36 s) + < 5 ms | 200/200 | 8 rotaciones |
| Windmill | 29,04 (18–43) | 28,74 / 42 | 135 ms / 515 ms | ídem | 200/200 | 4 |
| Axis | 33,78 (22–54) | 34,08 / 54 | 179 ms / 724 ms | ídem | 200/200 | 6 |

Ninguna tabla nueva: en móvil, lo mismo que el 3x3 (Kociemba). HTML: 619,3 → 625,6 KB (+6,3 KB).
- **Mirror y Ghost**: 50/50 scrambles y soluciones idénticos a los de antes con la misma semilla (también reorientados), comparados con el `src/` de `abd5b0c`. `CASOS=100` del área `shapemods`: 25 + 17 ✔.
- **Chromium real** (`npm run build`; Chrome, WebGL por software):
  - `python scripts/comprobar-shapemods.py`: los cinco en 8/8 combinaciones (escritorio 1280 / móvil 390 táctil × oscuro / claro × 3D / 2D); en los de colores, paleta de 6, pintar una cara (2D y 3D) → Resolver dice «no hay ninguna pieza con esa forma y esos colores» → Deshacer; resolver 0,2–0,8 s desde el clic; bandeja con colores; 0 errores de consola, sin scroll horizontal.
  - `PUZZLES=fisher,windmill,axis python scripts/comprobar-colocar.py`: 12/12 (62–74 toques), 0 errores.
  - `python scripts/comprobar-colores.py`: 4/4 (Fisher con negro en lugar de blanco en 2D, 3D y la bandeja).
  - **Capturas revisadas**: resueltos, el Fisher tiene la X en arriba y los laterales en rejilla, el Windmill el molinillo y dos columnas por lateral, el Axis el patrón diagonal (una línea de esquina a esquina y dos a los puntos medios); mezclados, las formas típicas con el plástico negro en los cortes; la bandeja enseña cada pieza con su forma y sus colores.

### Qué comprobar con tus shape mods físicos
- **Colores**: blanco arriba, verde delante, rojo a la derecha (esquema occidental). En el **Axis**, las dos esquinas de tres colores (blanco-verde-rojo y amarillo-azul-naranja) tienen que estar en las puntas del eje del giro de 60°; si tu Axis es de otro esquema (hay uno con morado), dímelo.
- **Fisher**: ¿los laterales se ven como una rejilla con la columna del medio más ancha (cortes a 1/3 del mecanismo, supuesto)? R = la arista vertical delantera derecha con el verde delante.
- **Windmill**: ¿cada lateral tiene dos columnas de la misma anchura (los cortes pasan por las aristas verticales)? ¿El molinillo de arriba gira en el mismo sentido que en la captura? Si es el espejo, es cambiar el signo del ángulo.
- En los tres: que la notación (la del mecanismo) gira lo que esperas, y que los centros que la app dice que no cuentan (Fisher: blanco y amarillo y los cuatro de un color del medio; Windmill: blanco y amarillo) de verdad se ven igual girados.

### Comprobación limpia
- Action «Tests (rápido)» sobre `998d61a`: ✔ (run 48979663946). Pages: ✔. Artifact republicado (misma URL, versión 1797082002-0805).

### Pendiente / limitaciones
- Medidas exactas del Fisher (cortes) y del Windmill (sentido del molinillo): no publicadas.
- Soluciones de ~29–34 giros (Kociemba + fase de centros, como el Ghost); una búsqueda con los centros dentro las bajaría.
- Pintar no cambia la forma (para eso, girar o «Colocar piezas»). Un color del usuario igual al plástico (negro) se confunde con los cortes en las miniaturas.
- Modo aprender de los shape mods: no hecho (no se pidió).

## Sesión: análisis que no acaba (10/12/2026)

Por qué y cómo: DECISIONES.md («Sesión: análisis que no acaba»); cómo está hecho: ARQUITECTURA.md («Geometrías difíciles y
topes», «Interfaz y Worker»).

- **Cuello de botella**: el bucle de lazos al azar que completa el grupo de la fase 2. Esperaba una cota que en esta
  configuración no se puede alcanzar (6 veces el grupo real) y no tenía un tope real.
- **Resultado en ese 5x5**: grupo completo y demostrado. Las formas no se pueden contar: más de 400.000 en la tabla, más de 60
  millones en una búsqueda aparte. El solver resuelve todos los scrambles probados en ~2 s, con 300–1.200 giros.
- **Interfaz**: fase y progreso en «Tus bloques», «Cancelar» / «Analizar»; se puede editar o cambiar de sección mientras.

Tiempo del análisis en Chromium (`scripts/medir-analisis.py`, sin Worker para que el freno de CPU llegue al cálculo):

| Configuración | Antes ×1 | Ahora ×1 | Antes ×4 | Ahora ×4 |
|---|---|---|---|---|
| 3x3, una pareja | 2,2 s | 0,9 s | 5,0 s | 1,8 s |
| 3x3 de Meffert | 11,7 s | 1,6 s | 43,9 s | 3,3 s |
| 4x4, una pareja | 4,3 s | 4,5 s | 6,0 s | 4,8 s |
| 5x5, varios bloques | 8,8 s | 7,4 s | 13,6 s | 10,6 s |
| 2x4x4 simulado | 13,5 s | 6,6 s | 41,3 s | 10,6 s |
| 5x5 de 16 barras | 21,5 s | 9,1 s | 55,6 s | 14,2 s |
| **5x5 de TheMaoiSha** | **> 20 min** | **7,4 s** | — | **13,4 s** |

El freno ×4 de Chromium varía mucho entre ejecuciones: el mismo análisis difícil ha dado entre 13 y 29 s.

**Comprobado**:
- Suite completa en GitHub: ✔ 323 de 323 (2 h 26 min), sobre `30073c0`. Lo posterior solo toca un aviso y el panel de progreso.
- «Tests (rápido)» ✔ (23 min) y Pages ✔ sobre `7498912`, el último commit con cambios en la app.
- En Chromium: `comprobar-analisis.py`, `comprobar-bloqueos.py` y `comprobar-diseno.py` sin fallos ni errores de consola. El de
  bloqueos encontró una regresión de esta sesión, ya arreglada: el panel de progreso le quitaba CPU al análisis cuando el 3D
  se dibuja sin GPU (DECISIONES.md, «Lo que no funcionó»).

**Pendiente**:
- Configuraciones al azar muy enredadas: hasta ~20 s en Node, por encima del objetivo. En algunas el grupo queda parcial o las
  tablas incompletas, y el solver se rinde a los 30 s diciéndolo.
- Comprobar con el cubo físico de TheMaoiSha: no se ha contrastado con el contenido hablado del vídeo.

## Sesión: colores personalizados por puzzle (09/12/2026)

Por qué y cómo: DECISIONES.md («Sesión: colores personalizados»); cómo está hecho: ARQUITECTURA.md («Interfaz: colores
personalizados»).

- **Cómo se usa**: junto al selector de puzzles, el botón **Colores** (con las muestras de la paleta actual) abre una hoja
  desde abajo. Cada cara tiene su muestra (toca para ver 16 colores sugeridos y «Otro», el selector del sistema) y su
  nombre (campo de texto). Al elegir un color sugerido, el nombre cambia con él salvo que hayas escrito uno propio.
  Si el color es igual o casi igual al de otra cara, sale un aviso en esa fila al momento. «Restablecer colores
  estándar» lo borra todo; «Listo», ✕, Escape o tocar fuera la cierran. En los shape mods (un solo color) se elige el
  color del material.
- **Dónde se usa**: vistas 2D del scramble y del editor, vista 3D (paleta de la escena), pintar (paleta del editor),
  «Colocar piezas» (puzzle vacío, bandeja, miniaturas y mensajes), el panel de bloqueos, y los textos: modo aprender
  (etapas, objetivos, pasos), mensajes de validación, leyenda de notación y nota del scramble. Los vendados usan los
  colores de su puzzle base (el 3x3 vendado, los del 3x3).
- **Lo que no cambia**: estados, orientación WCA del scramble, scrambles, soluciones y validación (test con la misma
  semilla: mismo scramble y misma solución con y sin colores propios).
- **Tests**: `tests/colores.test.mjs` (área `colores`, también en `app`): guardar/leer/restablecer, localStorage
  bloqueado, renombrador (género, número, mayúsculas, intercambio de nombres en una pasada), aviso de parecidos,
  `renderizar` con `opciones.paleta` en 8 puzzles, y en jsdom: panel → recargar → restablecer, modo aprender con
  «negro», localStorage bloqueado. `test:humo` 59/59 ✔; `test:solo -- colocar shapemods 3d square1 vendado` 134/134 ✔.
  `test:solo -- app aprender cuboides fto pyraminx skewb megaminx` 141/141 ✔. `npm run tipos` limpio.
- **`scripts/comprobar-diseno.py`** estaba desfasado desde la noche 15 (probaba `#/cuboids` como sección bloqueada y fallaba
  también sin estos cambios): ahora prueba `#/others` y encuentra Chrome en Windows. «Todo bien» en las 4 configuraciones.
- **Chromium** (`python scripts/comprobar-colores.py`): 4 configuraciones (escritorio/móvil 390 px × oscuro/claro),
  todas las comprobaciones ✔, sin errores de consola ni scroll horizontal, ningún objetivo táctil < 44 px.
- **Tamaño**: `dist/index.html` 582,9 → 598,5 KB (236,4 → 241,3 KB gzip).
- **Pendiente / a comprobar con el puzzle físico**: que los nombres que salen en el modo aprender suenen bien con tus
  colores (el género de los nombres ambiguos, como «verde», se deduce de la palabra anterior).

## Sesión: carga más rápida (Worker sin duplicar, registro perezoso, fuentes, e2)

Por qué y cómo: DECISIONES.md («Sesión: carga más rápida»); cómo está hecho: ARQUITECTURA.md («Carga»). Partida:
`test:humo` 55/55 ✔. Commits: f47820d (a), ac0f8ae (c), e415f28 (ajuste del primer uso), 1ba67de (scripts),
e13ff64 (b), 9e98f19 (e2).

### Lo medido (Chromium real, móvil 390 px, mediana de 5; las cinco versiones intercaladas: `docs/carga/final.json`)
| Paso | KB (gzip) | Portada Fast 3G ×4 | con caché | Fast 3G ×1 | Slow 3G ×4 | Slow 3G ×1 | Predicho (KB · portada · caché) |
|---|---|---|---|---|---|---|---|
| main | 376,0 | 4,04 s | 2,29 s | 3,12 s | 11,07 s | 10,02 s | 376 · 4,16 · 2,08 |
| + a · Worker sin duplicar | 242,1 | 3,02 s | 1,81 s | 2,23 s | 7,99 s | 7,22 s | 242 · 3,40 · 2,13 |
| + c · registro perezoso | 243,2 | 2,34 s | 1,05 s | 2,09 s | 7,36 s | 7,11 s | — |
| + b · fuentes | 231,3 | 2,30 s | 1,09 s | 2,00 s | 7,00 s | 6,84 s | 223 · 2,27 · 1,29 (a+b+c) |
| + e2 · sin WebGL ni maquetación en la portada | **231,4** | **2,15 s** | 1,18 s | 1,99 s | 7,07 s | 6,82 s | 223 · 2,24 · 1,54 |

- Igual o mejor que lo predicho en tiempo; 8 KB más que lo predicho porque Inter conserva el eje de peso entero (ver
  abajo). Con caché, las diferencias entre c, b y e2 están dentro del ruido (±0,1 s).
- Cada paso se midió también contra el anterior al terminarlo (`docs/carga/1-a.json`, `2-c.json`): a 4,51 → 3,35 s,
  c 3,41 → 2,44 s (Fast 3G ×4).
- HTML sin comprimir: 937 → 570 KB.

### Primer uso de un puzzle (de elegirlo a ver su scramble; `scripts/medir-primer-uso.py`, `docs/carga/primer-uso.json`)
| | main ×1 | c ×1 | final ×1 | main ×4 | c ×4 | final ×4 |
|---|---|---|---|---|---|---|
| 3x3 | 1452 ms | 1442 ms | 1422 ms | 1405 ms | 1391 ms | 1424 ms |
| 7x7 | 114 ms | 161 ms | 157 ms | 319 ms | 386 ms | 392 ms |
| Megaminx | 118 ms | 147 ms | 156 ms | 390 ms | 391 ms | 458 ms |
| 4x4 vendado | 108 ms | 139 ms | 157 ms | 359 ms | 335 ms | 400 ms |

- El 3x3 (lo que se abre al entrar en WCA) tarda lo mismo. Los rápidos, 30–70 ms más: construirlos en la página,
  que antes se pagaba al cargar. Con c tal cual era peor (3x3 ×4 1,44 s frente a 1,30; 4x4 vendado 0,41 frente a
  0,28 s): la página construía y solo entonces pedía el scramble. Arreglado pidiéndolo a la vez (e415f28).

### Fuentes (b)
- Woff2: 60 → 48 KB (Inter 35,2 → 28,6; Bricolage 17,0 → 13,5; JetBrains 7,7 → 6,0); en el HTML, 78,5 → 63,0 KB.
- `scripts/comprobar-fuentes.py comparar` antes/después (portada, los 11 de WCA, 3 Cuboids, 2 Shape Mods, Bandaged
  3x3/4x4/5x5, una solución con su reproductor, Colocar piezas y el modo aprender de 3x3 CFOP y principiantes,
  2x2 Ortega, 4x4, Pyraminx, Skewb y Square-1; escritorio y móvil, oscuro y claro = 116 capturas): **ningún texto
  cambia**; 101 idénticas, 3 con el tiempo medido de la solución (ahora se tapa) y 12 con diferencias de ±1 en
  bordes de botones redondeados. Comparando el mismo HTML consigo mismo salen 8 así: es ruido del navegador.
- Limitar el eje de Inter a 400–600 (20,2 KB) cambiaba el suavizado de algunas letras (~150 píxeles por pantalla):
  descartado.

### Comprobado
- `test:humo` 59/59 ✔ tras cada paso; `tests/app.test.mjs` entero 31/31 ✔; `npm run tipos` ✔; registro, vista3d,
  colocar, cuboides y shapemods ✔ (tras c); huellas sin cambios.
- Tests nuevos: el código de los solvers va una vez en el HTML; importar el registro no construye nada; cada entrada
  coincide con su puzzle; cada puzzle se construye una vez; la portada no construye ningún puzzle (página y
  Workers) y al entrar en el 3x3 solo se construye ese; el scramble del primer uso se pide antes de construir en la
  página; la portada no crea contextos WebGL. Los que fallan sin su cambio: comprobado.
- Chromium real, `scripts/comprobar-entornos.py` (`docs/carga/entornos-final.log`): GitHub Pages (servidor local
  con las cabeceras de Pages), artifact (iframe con sandbox y otro origen), file:// y sin Worker; escritorio y
  móvil, oscuro y claro: portada → 3x3, Bandaged, 2x2x3, Mirror → scramble → resolver → reproducir hasta resuelto.
  16/16 sin errores de consola ni scroll horizontal; con Worker en los tres primeros y en el hilo principal sin él.

### Action y Pages
- «Tests (rápido)» ✔ en cada push de la sesión (ac0f8ae, e13ff64, 9e98f19 y 81d733c) y Pages ✔ (81d733c). La web
  publicada funciona con Worker y sin errores (escritorio y móvil). Artifact republicado (versión 27, build de 9e98f19).

### Pendiente
- d (varios ficheros para Pages, con service worker): con la PWA.
- Maquetar la portada sigue siendo lo que más pesa en la CPU del móvil (~0,6 s ×4).

## Noche 16: Shape Mods (Mirror Blocks y Ghost Cube)

Cómo se usa: README.md («Shape Mods»). Fuentes, supuestos, demostraciones y lo que no funcionó: DECISIONES.md («Noche 16»). Cómo está hecho: ARQUITECTURA.md («Shape mods»).

### Qué hay
- `src/puzzles/shapemod.js`, `shapemod-geo.js`, `shapemod-centros.js`; dos definiciones en el registro (categoría `shapemods`) y Fisher, Windmill y Axis anunciados en `PUZZLES_PRONTO`.
- Genérico: ganchos opcionales `aceptar` y `filtroFase1` en `resolverKociemba`; `colocarPiezas.{adaptador, desdeColocar, nombrePieza, miniatura}`; `Geometria3D.material = 'metal'` (shader); `avisoPintar` en los tipos.
- Tests: `tests/shapemods.test.mjs` (+ `tests/kociemba-referencia.json`), shape mods en `colocar`, `vista3d`, `registro`, `humo` (huellas nuevas + sabotaje comprobado: invertir R en el Mirror lo detecta), `diseno` y el test de la app «Shape Mods». Chromium: `scripts/comprobar-shapemods.py` y `PUZZLES=shapemods` en `comprobar-colocar.py`.

### Grupo, centros y forma de cubo (demostrado en los tests)
| | Centros con orientación visible | Restricción nueva | Estados distinguibles | Publicado | Con la forma de cubo resuelto |
|---|---|---|---|---|---|
| Mirror Blocks | ninguno (prismas de base cuadrada 19 × 19 mm) | ninguna | **43.252.003.274.489.856.000** | = 3x3 (Wikipedia) | 1 distinguible (2.048 del mecanismo: orientaciones de centros que no se ven) |
| Ghost Cube | los seis, con sus 4 giros (sin simetría) | Σ giros de centros ≡ paridad de las esquinas (mod 2) | **88.580.102.706.155.225.088.000** (= 3x3 × 4⁶ / 2) | no encontrado (es el del supercubo) | 1 |

### Resultados (`CASOS=1000 tests/shapemods.test.mjs`: 12/12 ✔; Node, un hilo)
| | Scramble (giros: media, mín–máx) | Solución (media / máx) | Tiempo de solución (medio / máx) | Tablas | Scramble exacto |
|---|---|---|---|---|---|
| Mirror Blocks | 20,75 (18–22) | 19,85 / 21 | 113 ms / 1,0 s (límite de Kociemba, como el 3x3) | 0,73 s (las de Kociemba) | 200/200 |
| Ghost Cube | 35,78 (24–56) | 36,08 / 56 | 83 ms / 343 ms | 0,73 s + < 5 ms (tabla de centros) | 200/200 |

(El solver se prueba con el puzzle sujetado con una de las 24 rotaciones al azar; cada solución se aplica giro a giro.) Ninguna tabla nueva grande: el HTML pasa de 906 a 960 KB (+53 KB).
- **Colocar piezas** (ida y vuelta con el puzzle girado al azar, 25 casos): Mirror 60,7 toques de media, Ghost 70,9. En la app (jsdom): 65 / 75. En Chromium: 57–64 / 66–77.
- **Chromium real** (`npm run build`; Chrome instalado, WebGL por software):
  - `python scripts/comprobar-shapemods.py`: 8/8 combinaciones (escritorio 1280 / móvil 390 táctil × oscuro / claro × 3D / 2D): portada → tarjeta Shape Mods → cada uno → Nuevo scramble → Cargar → (2D: tocar el puzzle dice por qué no se pinta) → Resolver (0,15–0,7 s desde el clic) → un paso animado → ⇥ → «Resuelto» → «Colocar piezas» con 26 miniaturas → Cancelar; 0 errores de consola, sin scroll horizontal.
  - `PUZZLES=shapemods python scripts/comprobar-colocar.py`: 8/8 (las 4 combinaciones de cada uno), 0 errores. En el Ghost, móvil 2D, 1 de ~30 toques reales cayó en el hueco de al lado (caras diminutas o una pieza todavía mal puesta que sobresale) y el script lo repitió con la función de la interfaz.
  - **Capturas revisadas** (docs/capturas/shapemods-*): resuelto, el Mirror es un cubo plateado con las costuras desplazadas (capa de arriba fina, de abajo gruesa) y el Ghost un cubo con costuras irregulares en todas sus caras, como el real; a mitad de un giro, las caras de la capa que gira se separan bien del resto por las líneas oscuras y la luz distinta de cada cara (también la alineación `A` del Ghost); mezclado, el Mirror es la figura escalonada típica y en 2D se ven las dos vistas con sombras; la bandeja de «Colocar piezas» enseña cada pieza con su forma, y los huecos vacíos se ven azul oscuro.
- **Tests**: `npm run tipos` ✔. `test:humo` 54/55 en la primera pasada (el fallo: el test de rutas de `diseno` esperaba Shape Mods bloqueada; arreglado) y luego ✔. `test:solo 3d colocar registro`: 76/76 + 2/2 ✔. Test de la app «Shape Mods» ✔; «navegación entre secciones» ✔. 3x3 de WCA: 40/40 scrambles y soluciones idénticos a los de antes de los ganchos. **Action `Tests (rápido)` en GitHub con `3a77f99` (código y dist de la noche 16): ✔** (46035298200; la de `df4233a` la canceló GitHub al llegar el push siguiente). Pages ✔. Artifact republicado (versión 26).

### Qué comprobar con tus puzzles físicos
- **Mirror Blocks — grosores**: he supuesto pasos iguales (U 9,5 · L 12,7 · F 15,8 · B 22,2 · R 25,3 · D 28,5 mm, en un cubo de 57 mm). Mide los seis centros de tu Mirror: si no se parecen, dímelo (es una línea del registro). Lo importante para que la app te sirva es el ORDEN: sujétalo con la capa más fina arriba, la más gruesa abajo, la segunda más fina a la izquierda y la tercera delante.
- **Ghost Cube**: (1) que el resuelto es «a mitad de giro» (para girar R, F… primero hay que girar las capas de arriba y abajo); (2) el aspecto: compara la captura del resuelto con tu cubo — eje inclinado, desplazamiento y ángulos (−27,5° / 26,7°) vienen de un ajuste a una foto, y he supuesto los cortes a 1/3; (3) que los seis centros se ven girados (y si alguno no, dímelo: la app lo deduce de la forma).
- En los dos: que `U` es horario mirando la capa de arriba, como en el 3x3.

### Pendiente / limitaciones
- Ghost Cube: medidas exactas (no publicadas); solución de ~36 giros (una búsqueda de dos fases con los centros dentro bajaría a ~25; ver DECISIONES.md).
- «Colocar piezas» del Ghost se hace con las capas alineadas (no con la forma de cubo).
- En móvil, en 2D, las caras muy pequeñas del Ghost cuestan de tocar; en 3D no.
- Modo aprender de los shape mods: no hecho.


> Progreso de la noche 15 (Cuboids): modelo genérico `crearCuboide(a, b, c)` (geometría, giros legales con 90° solo en capas de sección cuadrada, rotaciones que conservan la forma, piezas y órbitas deducidas) ✔ · notación de csTimer (alias de Jaap) ✔ · colores del cubo con las caras cuadradas arriba y abajo ✔ · grupo y posiciones demostrados (Schreier–Sims) = cifras de Jaap en los tres ✔ · número de Dios por BFS completo: 8, 18 y 14, con la distribución publicada exacta ✔ · validador con orientación libre y un rechazo por restricción ✔ · pintar y «Colocar piezas» en 2D/3D ✔ · solver óptimo (tabla exacta / IDA* con bases de patrones) 1000/1000 óptimas en los tres ✔ · scramble de estado aleatorio exacto y uniforme ✔ · vista 3D animada (`vista3d.test.mjs`) ✔ · sección Cuboids disponible con `#/cuboids` y `#/cuboids/<id>`, tarjeta con «más pronto» y anunciados 2x2x4/3x3x4/3x3x5 ✔ · prueba de humo de la app ✔ · Chromium real (escritorio/móvil, oscuro/claro, 2D/3D) sin errores ✔ · fallo previo del reproductor (⇥ durante una animación) arreglado ✔ · `comprobar-colocar.py` probaba siempre el tema oscuro: arreglado ✔ · modo aprender de un cuboide ✘ (no dio tiempo).

## Noche 15: Cuboids (3x3x1 Floppy, 3x3x2 Domino, 2x2x3 Tower)

Cómo se usa: README.md («Cuboids»). Decisiones, notación, fuentes y lo que no funcionó: DECISIONES.md («Noche 15»). Cómo está hecho: ARQUITECTURA.md («Cuboides»).

### Qué hay
- `src/puzzles/cuboide.js` (puzzle completo), `cuboide-geo.js`, `cuboide-grupo.js`, `cuboide-solver.js`; tres líneas en el registro (`categoria: 'cuboids'`) y tres anunciados en `PUZZLES_PRONTO`.
- Interfaz: secciones de catálogo genéricas (`CATALOGOS` en `secciones.js`; único cambio de `main.js`).
- `tests/cuboides.test.mjs`, cuboides en `colocar.test.mjs`, `vista3d.test.mjs`, `registro.test.mjs`, `diseno.test.mjs`, huellas y el test de la app «Cuboids»; `scripts/comprobar-cuboides.py`, `PUZZLES=cuboids` en `comprobar-colocar.py` y `scripts/bfs-cuboide.mjs`.

### Grupo, posiciones y número de Dios (frente a Jaap's Puzzle Page)
| | Grupo (giros de búsqueda) | Posiciones | Publicado | Número de Dios (HTM) | Media | Cómo |
|---|---|---|---|---|---|---|
| 3x3x1 Floppy | 192 | **192** | 192 | **8** | 4,4271 | BFS completo (test) |
| 3x3x2 Domino | 8!·8! = 1.625.702.400 (contiene y) | **406.425.600** | 406.425.600 (3.251.404.800 contando la orientación de los centros con dibujo) | **18** (28 posiciones) | 13,2899 | BFS completo en Node (`scripts/bfs-cuboide.mjs`, 4,2 min) |
| 2x2x3 Tower | 8!·3! = 241.920 | **241.920** | 241.920 | **14** (576 posiciones) | 9,7372 | BFS completo (test) |

Las tres distribuciones de distancias coinciden **exactamente** con las de Jaap (3x3x2: 1, 7, 34, 168, 807, 3.768, 17.250, 77.696, 342.305, 1.472.169, 6.052.497, 22.364.538, 65.693.109, 121.339.537, 127.175.987, 58.226.238, 3.627.117, 32.344, 28). Restricciones demostradas (orden de Schreier–Sims = previsto): 3x3x1, la orientación de cada esquina la decide su hueco, las aristas no salen de su lado y la paridad de las esquinas es igual a la del número de aristas volteadas; 3x3x2 y 2x2x3, solo las orientaciones (esquinas, y aristas del medio en el 2x2x3), ninguna paridad.

### Resultados (`CASOS=1000 tests/cuboides.test.mjs`: 16/16 ✔; Node, un hilo)
| | Scramble (giros: media, mín–máx) | Solución (media / máx) | Óptimas | Tiempo medio / máx. de solución | Tablas | Scramble exacto · variación total frente a la distribución exacta |
|---|---|---|---|---|---|---|
| 3x3x1 | 4,46 (1–8) | 4,50 / 8 | 1000/1000 (BFS de colores independiente) | 2,6 ms / 196 ms | 1 ms | 1000/1000 · 0,015 |
| 3x3x2 | 13,34 (9–16) | 13,33 / 16 | 1000/1000 (IDA* admisible) | 1,5 ms / 114 ms | 0,97 s | 1000/1000 · 0,047 |
| 2x2x3 | 9,70 (4–13) | 9,80 / 14 | 1000/1000 (BFS de colores independiente) | 1,4 ms / 83 ms | 0,41 s | 1000/1000 · 0,036 |

(El solver se prueba con el puzzle girado al azar con una de sus 8 rotaciones; además, cada solución mide lo mismo que su scramble, que es la inversa de una solución óptima.)
- **Colocar piezas** (ida y vuelta con el puzzle girado al azar, 25 casos en rápido): 3x3x1 19,5 toques de media, 3x3x2 30, 2x2x3 23. En la app (jsdom): 19 / 30 / 21.
- **Chromium real** (`npm run build`; Chrome instalado, WebGL por software):
  - `python scripts/comprobar-cuboides.py`: 8/8 combinaciones (escritorio 1280 / móvil 390 táctil × oscuro / claro × 3D / 2D): portada → tarjeta Cuboids → cada cuboide → Nuevo scramble → Cargar → Resolver → reproducir (animado en 3D) → ⇥ → «Resuelto»; rutas de siempre; 0 errores de consola, sin scroll horizontal. Resolver tarda 0,2–0,5 s desde el clic (Worker); tablas del 3x3x2 en ~1,5 s en el Worker.
  - `PUZZLES=cub331,cub332,cub223,wca3,band3 python scripts/comprobar-colocar.py`: 40/40 (las 8 combinaciones de cada uno, ahora con el tema claro de verdad), 0 fallos, 0 errores de consola.
  - Encontró un **fallo previo del reproductor**: en 3D, pulsar ⇥ mientras se anima un giro dejaba la solución a medias (el giro en curso, al acabar, pisaba el salto; también en el 3x3 de WCA). Arreglado en `reproductor.js` con un test que falla sin el arreglo.
- **Tests**: `npm run tipos` ✔. `test:rapido` en local (35 min, con Chromium y el BFS a la vez): 271/276; de los 5 fallos, dos eran de esta noche y están arreglados (el test de la etiqueta del scramble contaba también los cuboides como chips de WCA; «piezas para resaltar» no tenía las cifras de los cuboides) y **tres son del Square-1 por los commits `400faca`/`f57aa71` («cambio colores sq01»), que ponen el amarillo como primer color de su paleta**: los tests esperan blanco arriba (`square1.test.mjs` modelo y estados imposibles, `vista3d.test.mjs:240`); después se deshizo esa reordenación (commit aparte `5d652e5`; DECISIONES.md, «Colores del Square-1»). Repetidos `app.test.mjs` y `vista3d.test.mjs` con los arreglos: 60/61 (solo el del Square-1, antes de deshacerla). **Action `Tests (rápido)` en GitHub con `5d652e5` (cuboides + Square-1 con su paleta): ✔** (45993854672, 18 min 35 s; la de `db4ea5f` la canceló GitHub al llegar el push siguiente). Pages ✔.

### Qué comprobar con los cuboides físicos
- **Colores**: blanco arriba, amarillo abajo, verde delante, rojo a la derecha (azul detrás, naranja a la izquierda), con las caras cuadradas arriba y abajo. Si el tuyo tiene otro esquema, la app lo rechazará como colores imposibles (no hay selector de esquema).
- **Sentido de los giros**: `U` = horario mirando la cara de arriba (la fila de arriba de F pasa a tener el color de R). Los lados son medias vueltas (el sentido no importa).
- **Orientación de referencia**: 3x3x1, la cara de 3x3 hacia arriba; 3x3x2, las caras de 3x3 arriba y abajo; 2x2x3, de pie (2x2 arriba y abajo). Puedes pintarlo o colocarlo sujetado de cualquier forma.
- **2x2x3**: los scrambles y soluciones nunca mueven la arista del medio de atrás a la izquierda (BL); `L2` y `B2` se aceptan al escribir.

### Pendiente / limitaciones
- **Opción de colores personalizados por puzzle, guardada en el navegador** (para un puzzle físico con otro esquema; p. ej. un Square-1 sujetado con el amarillo arriba). El de referencia sigue siendo el de la WCA (DECISIONES.md, «Colores del Square-1»).
- 2x2x4, 3x3x4, 3x3x5 (anunciados): falta que `identificar` admita piezas que se ven iguales (centros de los lados) y que el solver normalice la rotación cuando hay ejes de 4+ capas pares (quitar una capa ya no conserva la métrica). Ver DECISIONES.md.
- Modo aprender de los cuboides: no hecho.
- El scramble del 3x3x1 puede ser de 1 giro (2 %): estado aleatorio sin longitud mínima.

> Progreso de la noche 14 (introducir el estado de un cubo físico colocando piezas y bloques): punto de partida documentado ✔ · modo «Colocar piezas» en WCA Puzzles (2x2–7x7, Pyraminx, Skewb, Megaminx, FTO) y Bandaged Cubes (3x3, 4x4, 5x5) ✔ · Square-1 ✘ (sin huecos fijos; sigue su editor de piezas) · pantalla completa (API Fullscreen + capa fija), una mano en el móvil ✔ · bandeja con bloques primero y piezas por tipo ✔ · bloques solo en posiciones que caben (Girar / Siguiente posición) ✔ · piezas sueltas con lista, Girar y colocación automática si no hay alternativa ✔ · deshacer, quitar, contador y validación en vivo con tres resultados ✔ · validación contra el estado conocido (resuelto) reutilizando los validadores ✔ · piezas iguales elegidas por la app (`elegirIguales`, con demostración) ✔ · tests de ida y vuelta, rechazos y piezas iguales ✔ · prueba de humo de la app (WCA y Bandaged, 3x3 y 4x4) ✔ · Chromium real (escritorio/móvil, oscuro/claro, 2D/3D) sin errores ✔ · `npm run tipos` ✔ · suite completa de bloqueos 48/48 ✔ · `test:humo` 43/44 y `test:rapido` 241/244 en local (los fallos, de tiempo y previos: ver «Tests») · Action `test:rapido` y Pages ✔ · bloques idénticos intercambiables ✘ (pendiente).

## Noche 14: colocar piezas y bloques

Cómo se usa: README.md («Introducir el estado de tu cubo físico»). Decisiones, método de las piezas iguales y lo que no funcionó: DECISIONES.md («Noche 14»). Cómo está hecho: ARQUITECTURA.md («Colocar piezas»).

### Qué hay
- `src/core/colocar.js` (modelo y sesión, genérico), `src/app/colocar-ui.js` (pantalla completa), `colocarPiezas` en cada puzzle (`src/puzzles/nxn-colocar.js` para los NxN), opción `elegirIguales` del validador vendado, `tests/colocar.test.mjs`, el test `app: colocar piezas…` y `scripts/comprobar-colocar.py`.
- En los vendados 4x4/5x5 es la primera forma de introducir un estado a mano (pintar sigue desactivado; su aviso ya remite a «Colocar piezas»).

### Resultados
- **Ida y vuelta** (`tests/colocar.test.mjs`; mismas acciones que el usuario; equivalencia = mismos colores y mismos bloques en las mismas posiciones; validado como alcanzable): WCA 3x3, 4x4 y 5x5; vendados 3x3 (pareja, varios, 2x2x2), 4x4 (varios, centros), 5x5 (varios, opuestos) y 5x5 de 16 barras. **200 estados por configuración (suite completa, `CASOS=1000`): 11/11 configuraciones, 2.200/2.200 estados** introducidos, equivalentes y válidos; en los vendados con centros iguales la app tuvo que elegir las identidades en 97–147 de cada 200 (sin elegir, esos no serían alcanzables tal cual).
- **Toques para introducir un estado mezclado** (media del test; elegir y tocar cuentan 1 cada uno, cada Girar 1): 

  | Configuración | Toques (media; mín–máx) |
  | :--- | :--- |
  | WCA 3x3 | 51,9 (45–59) |
  | WCA 4x4 | 120,7 (114–128) |
  | WCA 5x5 | 195,6 (184–208) |
  | Vendado 3x3: pareja / varios / 2x2x2 | 49,0 / 44,2 / 43,8 |
  | Vendado 4x4: varios / centros | 108,5 / 115,9 |
  | Vendado 5x5: varios / opuestos | 180,9 / 196,4 |
  | Vendado 5x5 de 16 barras | 93,4 (79–104) |

  En Chromium, con los mismos pasos: 2x2 ~25–30, Pyraminx ~33, Skewb ~25–33, FTO ~78, Megaminx ~130, vendado 5x5 pareja ~195.
- **Rechazos** con mensaje: bloque donde no cabe (la interfaz no ofrece las posiciones que chocan; tocar un hueco imposible lo explica), pieza en un hueco de otro tipo («La arista … no cabe ahí: es un hueco de esquina»), paridad / esquina girada / arista volteada (mensajes del validador; el editor señala además la última pieza tocada como sospechosa), bloque roto («El bloque UFR+UF está roto…»), esquina girada en un 4x4 vendado aunque se elijan los centros.
- **Piezas iguales**: en el WCA 4x4 los dos estados son el mismo; en los vendados 4x4/5x5, cambiar dos centros blancos sueltos da otro estado de identidades que sin la opción a veces no es alcanzable y con ella siempre se valida (y con los mismos colores). Dos esquinas cambiadas en un 4x4 vendado: alcanzable (la paridad la compensan los centros).
- **App (jsdom)**: abrir, colocar pulsando la red 2D y los botones, Aplicar y salir, Resolver y reproducir hasta «Resuelto» en WCA 3x3/4x4 y Bandaged 3x3 (pareja) / 4x4 (varios): 51 / 118 / 52 / 105 toques; Cancelar no cambia nada.
- **Chromium real** (`python scripts/comprobar-colocar.py`, Chrome instalado, WebGL por software): WCA 3x3 y Bandaged 3x3 en las 8 combinaciones (escritorio 1280 / móvil 390 táctil × oscuro / claro × 2D / 3D); WCA 4x4 y Bandaged 4x4 en 4 (escritorio oscuro 3D y claro 2D, ídem en móvil); y el resto en 4 cada uno (escritorio y móvil, oscuro 3D y claro 2D): WCA 2x2, 5x5, Pyraminx, Skewb, Megaminx, FTO y Bandaged 5x5 (pareja). Encontró un fallo real: en móvil, al elegir un hueco aparecía la lista de piezas, el panel crecía, el puzzle se encogía y la pieza siguiente quedaba en otro sitio bajo el dedo; ahora el panel tiene altura fija. En todas: pantalla completa de verdad (`document.fullscreenElement`) y capa del tamaño de la ventana, botones ≥ 44 px, sin scroll horizontal, foco visible y dentro del diálogo, toque real en el modelo 3D que elige un hueco (y otro toque lo deselecciona), «Estado válido», salir de la pantalla completa, resolver y reproducir hasta «Resuelto»; **0 errores de consola, 0 fallos**. Capturas `docs/capturas/editor-piezas-<puzzle>-<dispositivo>-<tema>-<2d|3d>-{vacio,medio,completo,resuelto}.jpg`.
- **Tests**: `npm run tipos` ✔ (0,5 s). `tests/colocar.test.mjs`: 14/14 en rápido y en completo (200 por configuración). Prueba de humo de la app «colocar piezas» ✔ (en `test:humo`). `test:humo`: 43/44 y `test:rapido`: 241/244 en local; **los fallos son de tiempo y anteriores a esta noche**: en el commit de partida (0b09ff7, en un worktree aparte) fallan igual `app: cambiar rápidamente de puzzle (sin Worker)` y `app: modo aprender (sin WebGL, en 2D)`, y `app: sin Worker, construye…` ya falló en el `test:humo` del principio de la noche, antes de tocar nada, y pasa ejecutado solo (138 s, igual que en la base). En GitHub, la Action `Tests (rápido)` (mismo nivel, otra máquina) pasa con el código de esta noche. Suite completa de bloqueos (`CASOS=1000 tests/bloqueos.test.mjs`): **48/48 ✔** en local (37 min), con el validador nuevo dentro.

### Pendiente / limitaciones
- **Square-1**: no tiene «Colocar piezas» (sus piezas no tienen huecos fijos); para él sigue el editor de la noche 2.
- **Bloques idénticos** (misma forma y colores) no se prueban intercambiados al validar: si el usuario los pone cambiados, el estado puede salir imposible.
- En el 6x6/7x7 funciona (modelo y tests del modelo), pero introducir 150–210 piezas a mano es largo; no hay atajos (p. ej. «rellenar una cara de centros»).
- Las órbitas se calculan en el hilo principal al abrir (≤ 45 ms en el 7x7): no hace falta el Worker.


> Progreso de la sesión «longitud del scramble práctico» (26/11/2026): longitud WCA por defecto (40 en 4x4, 60 en 5x5) ✔ · selector 30 · WCA · 100 · mezclado con URL y navegador ✔ · calidad por longitud medida con la distribución exacta (5x5 de 16 barras y 2x4x4) y mostrada junto al selector ✔ · determinismo de cada longitud ✔ · configuraciones sin práctico sin cambios ✔ · tests del selector y la URL ✔ · `test:humo` ✔ · tests de la app 25/25 ✔ · Action `test:rapido` ✔ · Chromium escritorio y móvil (CPU ×4) cambiando de longitud y resolviendo con cada una, sin errores ✔ · docs ✔ · artifact ✔.

## Sesión: longitud del scramble práctico

- Por defecto, la longitud del scramble WCA del tamaño (60 en el 5x5, 40 en el 4x4). Selector `30 · 60 (WCA) · 100 · Mezclado (unos N)` con la calidad de la elegida al lado; la elección va en la URL (`&scramble=…`) y se recuerda en el navegador.
- **Calidad (200 scrambles por longitud, frente a la distribución exacta de las geometrías)**:

| Configuración | Longitud | Mezcla de la forma | Distancia media (exacta) | % a distancia ≤ 10 (exacta) |
| :--- | :--- | :--- | :--- | :--- |
| 5x5 de 16 barras | 30 | 24 % | 8,03 (14,49) | 86,0 % (10,5 %) |
| 5x5 de 16 barras | 60 (WCA) | 36 % | 9,38 (14,49) | 69,5 % (10,5 %) |
| 5x5 de 16 barras | 100 | 46 % | 10,21 (14,49) | 58,0 % (10,5 %) |
| 5x5 de 16 barras | mezclado (~922) | 90 % | 14,46 (14,49) | 12,5 % (10,5 %) |
| 2x4x4 | 30 | 86 % | 7,81 (8,08) | 100 % (100 %) |
| 2x4x4 | 40 (WCA) | 90 % | 7,90 (8,08) | 100 % (100 %) |
| 2x4x4 | 100 | 93 % | 7,97 (8,08) | 100 % (100 %) |
| 2x4x4 | mezclado (~171) | 96 % | 8,04 (8,08) | 100 % (100 %) |

  Mezcla = 1 − TV de la distribución de la distancia (ruido ~0,05–0,1 con 200 muestras). El 2x4x4 tiene 807.003 geometrías y diámetro 11.

> Progreso de la sesión «509 giros, determinismo y scramble práctico» (26/11/2026): causa de los 509 (Resolver resolvía el estado del scramble anterior) ✔ y test ✔ · scrambles deterministas por semilla en cualquier máquina ✔ y test ✔ · scramble práctico de 100 giros con aviso + mezclado a petición ✔ y tests ✔ · calidad del práctico medida con la distribución exacta ✔ · benchmark de 200 en los dos modos ✔ · configuraciones de antes idénticas ✔ · `npm run tipos` ✔ · `test:humo` ✔ · Action `test:rapido` ✔ · suite completa de `tests/bloqueos.test.mjs` en GitHub ✔ (45815805833, con este código: 200 scrambles y 200 soluciones por configuración grande y modo) · Chromium escritorio y móvil sin errores ✔ · workflow de la suite retirado ✔ (la rama `suite/bloqueos` hay que borrarla a mano en GitHub: el proxy no deja) · docs ✔ · artifact ✔.

## Sesión: 509 giros, determinismo y scramble práctico (5x5 de 16 barras)

- **Los 509 giros**: «Nuevo scramble» no tocaba el editor y «Resolver» volvía a resolver el scramble cargado antes. Ahora el editor con un scramble cargado sin tocar pasa al nuevo (y se quita la solución vieja); si está editado, se avisa. El solver no tenía fallo. Detalle y datos: DECISIONES.md.
- **Determinismo**: en las configuraciones que no caben, el análisis usa una semilla fija y las tablas de Minkwitz un presupuesto en pasos (no en ms); el buscador, límite de nodos. Con la misma semilla, el mismo scramble en cualquier máquina (test con dos «máquinas»: otra semilla de análisis, otro presupuesto de tiempo y un reloj 25 veces más rápido).
- **Scramble práctico**: si mezclar necesita más de 10.000 pasos y el mezclado pasa de 200 giros, por defecto 100 giros legales al azar (palabra reducida) con el aviso «Configuración muy restringida: scramble práctico de giros al azar, no de estado aleatorio»; un botón pide el mezclado diciendo antes cuánto mide (unos 687 giros). Calidad: la forma queda a distancia media 9,99 del resuelto frente a 14,49 en un estado al azar (TV 0,567).
- **Benchmark (Node, 200 scrambles, semilla 11, solver con 2,5 s)**:

| Métrica | Antes (7bb398d) | Práctico | Mezclado |
| :--- | :--- | :--- | :--- |
| Scramble (mín / media / máx) | 410 / 1.106 / 7.137 | 100 / 100 / 100 | 290 / 900 / 1.517 |
| Solución (mín / media / máx) | 328 / 809 / 1.293 | 38 / 257 / 927 | 230 / 784 / 1.368 |
| Tiempo de scramble (media) | 283 ms | 45 ms | 287 ms |
| Tiempo de solución (media) | 2,18 s | 2,02 s | 2,22 s |
| Legales giro a giro / resueltos | 200/200 · 200/200 | 200/200 · 200/200 | 200/200 · 200/200 |

  En Chromium (generación en el Worker): escritorio, práctico ~99 ms y mezclado ~260 ms; móvil con la CPU ×4 más lenta (en el hilo principal, porque la limitación de CDP no llega al Worker), práctico ~180 ms, mezclado ~1,3 s y tablas en ~69 s (~17–21 s sin limitar).
- **Suite completa a mano**: Actions → «Tests (rápido)» → Run workflow → rama `main`, nivel `completo` (npm test: todas las suites, más de una hora).

> Progreso de la sesión «validador con muchas geometrías» (25–26/11/2026): test del fallo (falla con el código de antes) ✔ · diagnóstico: giros legales ✔, causa (tabla de geometrías cortada en 400.000 tratada como «imposible») ✔, **80.452.680 geometrías exactas** (BFS en C, diámetro 31) ✔ · validador con tres resultados (válido / imposible / sin comprobar, este último como aviso) ✔ · alcanzabilidad por búsqueda A* con peso hasta la bola de la tabla ✔ · grupo de la fase 2 demostrado con cota superior (1,409·10²²) ✔ · scramble de la app sin tocar = válido por construcción ✔ · mezcla medida con la distribución exacta: 409.600 pasos de geometría (antes 200) ✔ · solver: 200/200 ✔ · 2x4x4 y 3x4x4 (simulaciones de cuboides) ahora funcionan, 2x4x4 en los tests ✔ · imposibles de verdad siguen siéndolo ✔ · configuraciones de antes idénticas (análisis, scrambles y soluciones BFS con semilla) ✔ · `npm run tipos` ✔ · `test:humo` ✔ (43/43) · Action `test:rapido` ✔ · suite completa de `tests/bloqueos.test.mjs` en GitHub ✔ (45719730745, con 200 scrambles y 200 soluciones de las dos configuraciones grandes) · Chromium real escritorio/móvil sin errores ✔ · capturas ✔ · docs ✔ · artifact ✔.

## Sesión: validador con muchas geometrías

- **Causa**: el 5x5 de 16 barras (las columnas de F, R, B, L pegadas a la pieza de D de debajo) tiene más geometrías que el límite del BFS (400.000, alcanzado a distancia 7). La geometría del scramble no estaba en la tabla cortada y el validador devolvía «No se pudo comprobar la forma», que la interfaz mostraba como «Este estado no es posible». El scramble era corto (15 giros) porque los pasos del paseo salen del diámetro, y el de la tabla cortada es 7.
- **Qué cambió** (solo en las configuraciones que no caben; las demás dan lo mismo byte a byte): validador con tres resultados; un scramble de la app cargado sin tocar es válido por construcción (viaja con su secuencia); búsqueda de un camino de geometría hasta la tabla (A* con peso, milisegundos); grupo de la fase 2 completado con lazos al azar y demostrado exacto con una cota superior; tablas de Minkwitz sin BFS completo; scramble = estado uniforme de la fase 2 + 409.600 pasos de geometría, escrito como la inversa de una solución comprobada; análisis de 67 s a ~13 s. Detalles y lo que no funcionó: DECISIONES.md.
- **Cifras del 5x5 de 16 barras**: 80.452.680 geometrías (exacto), grupo de la fase 2 14.092.289.066.888.331.264.000 (exacto: cota |R|·|H0| con R = 13.824). 200 scrambles (Node, semilla 11): ~550 giros de media (228–904) y soluciones de ~466 medidos en dddb725; **con el código final de esa sesión (7bb398d) eran 1.106 (410–7.137) y 809 (328–1.293)**: ver la corrección en DECISIONES.md. Validador: 200 válidos, 0 imposibles, 0 sin comprobar (116 ms de media); solver: 200/200 resueltos, comprobados giro a giro. El scramble del fallo: válido, solución de 9 giros. En Chromium (tablas en 14–16 s) los scrambles y las soluciones salen más largos (~1.000 y ~800–950): las tablas de Minkwitz tienen límite de tiempo y en el navegador se llenan menos.
- **2x4x4 sobre el 4x4** (antes «no llega»): tablas en ~11–14 s, scrambles de ~150 giros, soluciones de ~75–130. **3x4x4**: scrambles ~310, soluciones ~260 (20/20).
- **Chromium** (`python3 scripts/comprobar-bloqueos.py geometrias`, escritorio y móvil): el enlace del fallo, el scramble del fallo cargado y resuelto, y un scramble nuevo cargado, resuelto y reproducido hasta «Resuelto»; sin mensajes de error ni errores de consola. Capturas `docs/capturas/bandaged-geometrias-despues-{escritorio,movil}-{fallo,nuevo,pagina}.jpg`.
- **Pendiente**: soluciones más cortas (Minkwitz da ~450 giros de permutación); los scrambles de este caso no se repiten exactamente con la misma semilla en máquinas distintas (dependen de unas tablas con límite de tiempo); `completarAleatorio` sin `todos` puede quedarse corto con muchos generadores (las configuraciones de antes están contrastadas con BFS, pero conviene revisarlo).

> Progreso de la sesión «orden de Bandaged Cubes» (24/11/2026): suite completa de la noche 13 (45367622475, 500 casos por configuración): en curso al empezar y **terminada con éxito** ✔ · orden Tus bloques → Resolver → Scramble en `#/bandaged` (moviendo los nodos: el tabulador sigue el orden visual; antes iba Scramble → Resolver → Tus bloques) ✔ · escritorio ≥ 1000 px: Tus bloques | Resolver en la misma fila, Scramble debajo a todo el ancho ✔ · tablet/móvil: una columna ✔ · Resolver fijo (sticky) al bajar por una lista larga, solo si cabe en la ventana; nunca tapa el Scramble; nada fijo en móvil ✔ · WCA Puzzles igual que antes ✔ · `npm run tipos` ✔ · `test:humo` ✔ (43/43, con el orden del DOM en las dos secciones; sabotaje sin `ordenarPaneles` → falla) · `test:rapido` ✔ (217/217) · Chromium real: `comprobar-bloqueos.py orden` (3x3/4x4/5x5 × escritorio/móvil × oscuro/claro × 3D/2D: 24 combinaciones, bloque creado tocando el cubo de al lado, sin errores de consola ni scroll horizontal) ✔ y `comprobar-diseno.py` ✔ · capturas `docs/capturas/bandaged-orden-{antes,despues}-*.jpg` ✔ · DECISIONES.md y ARQUITECTURA.md ✔ · push, GitHub Pages ✔ y Action de `test:rapido` ✔ (45382120126) · artifact republicado ✔.

## Sesión: orden de los paneles en Bandaged Cubes

- **Qué cambió**: en `#/bandaged`, Tus bloques → Resolver → Scramble. En escritorio (≥ 1000 px) Tus bloques y Resolver van lado a lado (el cubo a la derecha, para ver el bloque mientras se crea) y el Scramble debajo, a todo el ancho; por debajo de 1000 px, una columna en ese orden. `#/wca` no cambia. Solo plantilla (`#paneles`, `#paneles-par`), CSS y `ordenarPaneles`/`vigilarResolverFijo` en `main.js`; ni bloqueos ni solvers ni scrambles. Por qué así: DECISIONES.md («Sesión orden de Bandaged Cubes»).
- **Chromium** (`ETIQUETA=despues python3 scripts/comprobar-bloqueos.py orden`; `TAMANOS=3,4,5`): orden del DOM y del tabulador, misma fila / columna, foco visible, lista y cubo enteros a la vez al crear un bloque (escritorio), bloque creado tocando el modelo 3D o las pegatinas 2D y aplicado, Resolver a la vista al bajar por «Tus bloques» con «Varios bloques» y «Guardar…» abierto (1.163 px frente a 687), Resolver sin tapar el Scramble, WCA con el orden y la disposición de antes. 0 fallos, 0 errores de consola, 0 px de scroll horizontal. La misma comprobación con el código de antes (`ETIQUETA=antes`) falla en todo lo anterior, incluido el tabulador.
- **Capturas**: antes `docs/capturas/bandaged-orden-antes-{escritorio,movil}-{oscuro,claro}.jpg`, después `bandaged-orden-despues-…jpg`; además `…-escritorio-{oscuro,claro}-3x3-editar.jpg`, `…-despues-escritorio-oscuro-{4x4,5x5}-editar.jpg` (crear un bloque con el cubo al lado), `…-fijo.jpg` (al bajar por la lista) y `…-{escritorio,movil}-wca.jpg` (WCA sin cambios).

> Progreso de la noche 13 (4x4 y 5x5 vendados): suite completa de la noche 12 comprobada ✔ · trampa de `vista3D` + test ✔ · identidad de las piezas iguales (estado de identidades) ✔ · 4x4: legalidad con todos los giros ✔, reglas de N par demostradas con BFS ✔, recuento de estados distinguibles (cifra publicada y BFS) ✔ · 5x5: centros fijos, núcleo, centros opuestos, capas interiores ✔ · solver: BFS óptimo a la vista ✔ y estrategia B con tablas de Minkwitz ✔ (100 % en todas las configuraciones medidas) · verificación giro a giro de toda solución ✔ · scramble (uniforme / paseo medido) ✔ · interfaz: selector 3x3/4x4/5x5, URL con `puzzle=`, editor de bloques 2D/3D, pintar desactivado con aviso ✔ · 3x3 vendado sin cambios (mismos análisis, scrambles y soluciones con la misma semilla) ✔ · tests de la app ✔ · `test:humo` ✔ · Chromium real (4x4 y 5x5) ✔ · documentación ✔ · 500 casos por configuración: suite completa en GitHub ✔ (45367622475, comprobada en la sesión siguiente) · Pages ✔ · artifact republicado ✔ · ejemplos reales de 4x4/5x5 ✘ (los que existen están fuera del alcance del solver; ver «Pendiente»).

## Noche 13: 4x4 y 5x5 vendados

Bandaged Cubes ofrece ahora 3x3, 4x4 y 5x5 (`#/bandaged?puzzle=4x4&bloqueos=…`; sin `puzzle`, el 3x3 de siempre). Decisiones y lo que no funcionó en DECISIONES.md («Noche 13»); cómo está hecho en ARQUITECTURA.md («Bloqueos»).

### Qué hay
- `src/puzzles/nxn-identidad.js`: estado de **identidades** (qué pegatina hay en cada posición) para que los centros del mismo color se distingan; soporte de bloqueos del 4x4/5x5 (nombres de pieza, giros de búsqueda, núcleo del 5x5 unido a los seis centros fijos, clases de piezas iguales, notación `3Uw` → `D`); puzzles base `vendado-4x4` y `vendado-5x5` (sin bloques usan el solver normal; pintar desactivado con aviso).
- `src/core/bloqueos.js` (genérico): estados distinguibles (estados / |K|), resuelto «a la vista», Schreier–Sims aleatorio con prefijo de base, BFS óptimo a la vista, fase 2 con tablas de Minkwitz (`src/core/minkwitz.js`) y verificación giro a giro de toda solución antes de devolverla (también en el 3x3).
- `scripts/mezcla-bloqueos.mjs [N] [4x4|5x5]` y `scripts/comprobar-bloqueos.py nxn`.

### Resultados (`tests/bloqueos.test.mjs`, medido en local con 30 casos por configuración; límite 700 ms por solución, 2 hilos)
Cada scramble y cada solución se aplican giro a giro (giro legal en su momento, bloques enteros, estado final resuelto). En la estrategia B, la fase 1 acaba en la geometría resuelta. Estados = distinguibles (los centros del mismo color se cuentan una vez). Longitudes en giros de bloque (OBTM: `Uw`, `2U` cuentan 1).

| Configuración | Geometrías | Estados distinguibles | Espacio | Tablas (Node) | Scramble (giros) | Resueltos | Longitud media / máx. | ms medio / máx. | Fases B (1 + 2) |
|---|---|---|---|---|---|---|---|---|---|
| 4x4: pareja (UFR+UF2) | 21 | 3,08·10⁴⁴ | grande | 4,4 s | 139,8 | 30/30 (100 %) | 282,2 / 305 | 678 / 817 | 2,3 + 279,9 |
| 4x4: barra 1x1x4 | 18 | 1,06·10⁴⁴ | grande | 4,5 s | 88,1 | 30/30 (100 %) | 270,3 / 299 | 664 / 748 | 2,8 + 267,5 |
| 4x4: los 4 centros de U | 24 | 8,63·10⁴¹ | grande | 4,4 s | 117,2 | 30/30 (100 %) | 244,3 / 275 | 745 / 1.384 | 2,5 + 241,8 |
| 4x4: varios bloques | 378 | 8,06·10⁴¹ | grande | 4,8 s | 66,2 | 30/30 (100 %) | 257,0 / 280 | 681 / 777 | 6,3 + 250,6 |
| 4x4: casi bloqueada (solo U y R) | 7 | 336 (1.344 con identidades, \|K\| = 4) | pequeño | 37 ms | 7,3 | 30/30 (100 %) | 7,3 / 12 (óptima a la vista) | 2 / 10 | — |
| 5x5: pareja (UFR+UF3) | 24 | 1,18·10⁷³ | grande | 5,4 s | 158,1 | 30/30 (100 %) | 464,9 / 515 | 802 / 1.001 | 1,7 + 463,2 |
| 5x5: barra 1x1x5 | 24 | 1,69·10⁶⁸ | grande | 5,7 s | 109,7 | 30/30 (100 %) | 608,9 / 691 | 781 / 890 | 3,0 + 605,9 |
| 5x5: los 9 centros de U | 4 | 1,07·10⁵⁹ | grande | 4,5 s | 88,4 | 30/30 (100 %) | 376,8 / 417 | 662 / 921 | 1,4 + 375,5 |
| 5x5: centros opuestos U+núcleo+D | 1 | 1,38·10⁷¹ | grande | 5,1 s | 133,0 | 30/30 (100 %) | 576,6 / 670 | 446 / 565 | 0 + 576,6 |
| 5x5: varios bloques | 9.504 | 1,28·10⁶⁶ | grande | 7,0 s | 107,1 | 30/30 (100 %) | 539,3 / 631 | 796 / 929 | 6,6 + 532,7 |
| 5x5: casi bloqueada (solo U y R) | 7 | 336 | pequeño | 62 ms | 7,3 | 30/30 (100 %) | 7,3 / 12 (óptima a la vista) | 3 / 7 | — |

- **Hasta dónde llega el solver**: resuelve el 100 % de lo medido siempre que el BFS de geometrías quepa (≤ 400.000). Las soluciones de los espacios grandes son largas: **~245–280 giros en el 4x4 y ~375–610 en el 5x5** (un 4x4 normal se resuelve en ~55 y un 5x5 en ~110 con reducción, pero la reducción no respeta la legalidad). En los grandes siempre gana la B (la búsqueda directa no llega); en los pequeños, la A (BFS, óptima a la vista). **No llega**: vendados con todas las piezas en bloques, como las simulaciones de cuboides sobre un 4x4 (2x4x4, 3x4x4: más de 400.000 geometrías en 40 s, sin estrategia B ni tablas); la app lo dice y no muestra nada sin comprobar.
- **Recuento**: sin bloques salen exactamente las cifras publicadas del 4x4 (7.401.196.841.564.901.869.874.093.974.498.574.336.000.000.000) y del 5x5 (2,83·10⁷⁴). Espacios pequeños = BFS completo: 4x4 «casi» 1.344 estados / 336 aspectos distintos (\|K\| = 4), con un bloque de los 4 centros de U igual; 5x5 «casi» 1.344 / 336, con un bloque centro fijo + centros 1.344 / 1.344; «solo y» 16 y 64.
- **Óptimo a la vista** en todos los estados de las dos configuraciones pequeñas por tamaño (BFS de aspectos): en el 4x4 «casi» el diámetro baja de 18 (con etiquetas) a 12.
- **3x3 sin cambios**: análisis, 15 scrambles por configuración y soluciones por BFS de las configuraciones de la noche 10 (y las firmas: CAB 15.704 formas, Meffert 32 formas y 58.320 permutaciones…) idénticos byte a byte antes y después (`/home/claude/herr/base3x3.mjs`, comparación con `cmp` tras cada cambio en la capa).
- Tests nuevos: nombres y notación (200 secuencias), legalidad contra la regla directa con todos los giros (caras, anchos, interiores, rotaciones) en las 11 configuraciones, reglas de validación (vecinas, núcleo, totalmente bloqueado), BFS con **todos** los giros = BFS con los de búsqueda, capas interiores necesarias en el 5x5, recuento (cifras publicadas y BFS), Schreier–Sims aleatorio = determinista, óptimo a la vista, pintar desactivado y validación, y los scrambles y soluciones (500 casos por configuración en la suite completa).
- App (`tests/app.test.mjs`): selector, aviso al pintar, crear un bloque tocando piezas en el 4x4 y en el 5x5, aplicar, análisis, scramble, cargar, resolver, reproducir hasta «Resuelto», bloques por puzzle; enlaces con `puzzle=` (4x4, 5x5, con núcleo), sin `puzzle` (3x3), `firma=` ignorada fuera del 3x3 y puzzle desconocido.
- Chromium real (`python3 scripts/comprobar-bloqueos.py nxn`; 4x4 y 5x5 × escritorio/móvil × oscuro/claro × 2D/3D = 16 combinaciones por tamaño): selector y URL con `puzzle=`, aviso al pintar, bloque creado tocando el modelo 3D y las pegatinas 2D, análisis en el Worker, ejemplo, scramble, resolver y reproducir hasta el final; **sin fallos, sin errores de consola ni scroll horizontal**; pegatinas unidas en 3D (4 en la pareja, 8 en la barra del 4x4, 10 en la del 5x5). Soluciones en Chromium: 4x4 242–286 giros en ~2 s; 5x5 362–578 en 0,9–2,7 s. Encontró un fallo real: en móvil, los números de 50–90 cifras del análisis ensanchaban la página (arreglado con `overflow-wrap`; la comprobación de scroll ahora mira también el ancho de la ventana). Capturas en `docs/capturas/bloqueos-nxn-*.jpg`.
- Suite completa (`npm test`, 500 casos por configuración del 4x4 y el 5x5) lanzada en GitHub al terminar: ejecución manual **45367622475** (resultado pendiente de ver al empezar la próxima noche).
- Mezcla (`scripts/mezcla-bloqueos.mjs 1500 4x4|5x5`): con el criterio nuevo (piezas en su sitio frente a paseos de 6.400 pasos) hacen falta 50–100 pasos; se usan max(200, 4·d²).

> Progreso de la noche 12 (FTO): modelo (geometría, notación WCA 12f, 16 giros, colores de TNoodle) ✔ · restricciones demostradas con Schreier–Sims + comprobación empírica ✔ · tamaño del grupo y posiciones (coincide con Wikipedia) ✔ · cota inferior por conteo (21) ✔ · validador con mensajes por restricción ✔ · editor 2D/3D con orientación libre ✔ · solver en tres fases (IDA* + tablas de poda) ✔ · scramble de estado aleatorio (4b3) ✔ · vista 3D animada y resaltado ✔ · test de campos del registro ✔ · huellas (solo las del FTO) y sabotaje ✔ · tests de la app ✔ · `test:humo` ✔ (43/43) · `test:rapido` ✔ (195/195) · FTO con 1000 casos ✔ (16/16, 1000/1000) · `npm test` completo en GitHub ✔ (ejecución manual 45297871921, 1 h 31 min; comprobado al empezar la noche 13) · Action de `test:rapido` del último push ✔ · `npm run bench` con el FTO ✔ · Chromium real (4 modos) ✔ · documentación ✔ · push, Pages y Action ✔ · artifact republicado ✔ · modo aprender del FTO ✘ (pendiente).

### Pendiente (noche 13)
- **Soluciones más cortas** en los espacios grandes del 4x4/5x5 (hoy cientos de giros).
- **Vendados con todas las piezas en bloques** (simulaciones de cuboides, AI Cube…): habría que tratar los bloques como piezas de un puzzle reducido. Por eso **no hay ejemplos reales** de 4x4/5x5 en la interfaz: los que encontré (twistypuzzles: «2x4x4 (bandaged 4x4x4)», «3x4x4 (bandaged 4x4x4)», Cubetwist) son de ese tipo o su patrón no está descrito pieza a pieza; `bloquesSinCortes` ya los construye.
- **Tiempo de las tablas**: 4–7 s en Node (algo más en el navegador; en móvil, varias veces más). Se generan en el Worker y el análisis lo dice, pero es una espera.
- 6x6 y 7x7 vendados: el código es genérico (N ≥ 4), falta medirlo y ofrecerlo en la interfaz.

## Noche 12: FTO (Face-Turning Octahedron)

Modalidad oficial de la WCA desde el 2 de enero de 2027 (media de 5). Ya es un puzzle más: chip normal en WCA Puzzles y ruta `#/wca/fto`. Decisiones y lo que no funcionó en DECISIONES.md; cómo está hecho en ARQUITECTURA.md («FTO (cómo está hecho)»).

### Resultados
| | Valor |
|---|---|
| Tamaño del grupo (pegatinas) | **158.260.810.061.489.362.698.240.000.000** = 6!/2·2⁵ · 12!/2 · (12!/2)² (Schreier–Sims; sin relaciones entre órbitas) |
| Posiciones distintas | **31.408.133.379.194.880.000.000** (|G| / (648² · 12)); la misma cifra que Wikipedia |
| Cota inferior por conteo | **21** giros (calculada aquí; métrica: cada giro de 120° = 1, que en el FTO es la OBTM) |
| Longitud media (1 s, por defecto en la app) | **27,0** giros (bench, 100 casos; máx. 30) |
| Longitud media (300 ms, tests) | **27,71** (1000 casos; máx. 32) |
| **Cociente media / cota inferior** | **1,29** (app) · 1,32 (tests) |
| Scrambles | 28,57 giros de media (1000; mín. 24, máx. 32), estado aleatorio |
| Tablas | 15,3 MB (la mayor, 11,3 MB); **2,0 s** en Chromium de escritorio, **8,5 s** con la CPU a ×4 |
| Una solución (Chromium) | ~1,0 s en escritorio y ~1,4 s con CPU ×4 (busca en las 12 orientaciones hasta 1 s) |
| Un scramble (Chromium) | ~0,1 s en escritorio y ~0,9 s con CPU ×4 (330 ms de media en Node con 1000 casos) |
| HTML (`dist/index.html`) | 703,7 KB → **737,5 KB** (+34,6 KB); gzip 288,6 → 300,7 KB (+12,1 KB) |

### Tests
- `tests/fto.test.mjs` (16 tests; área `fto` de `test:solo`): geometría, notación 12f (vecinas, opuestas, sentido horario), colores, piezas, restricciones con Schreier–Sims (órdenes, producto, 12 rotaciones, |⟨R, L, B, D⟩| = 933.120), 2000 giros al azar, cota 21, orientación libre, simplificación, tablas, `probarScrambles` (1000) con reparto de piezas, scramble exacto (lleva justo al estado elegido), `probarSolver` (**1000/1000**, reorientado al azar entre las 24 orientaciones, giro a giro) y `debeRechazar` para cada restricción: dos esquinas, dos aristas, media vuelta de una esquina, cuarto de vuelta, arista volteada, triángulo en la otra órbita, esquina especular, pieza inexistente, colores mal contados y pegatina sin pintar. Con 1000 casos tarda 18,6 min (casi todo scrambles y soluciones); en rápido, 100 casos (~2 min).
- `tests/registro.test.mjs`: cada campo de cada puzzle está en `DefinicionPuzzle`/`Puzzle` o en su lista de campos propios. Sabotaje: `avisoInicialisacion` en el FTO pasa `npm run tipos` y este test falla. Deshecho.
- Huellas: `HUELLAS=actualizar` solo añadió el bloque `fto` (diff revisado). Sabotaje: R del FTO con el ángulo al revés → `test:humo` falla solo en las huellas («FTO: el giro R no deja el estado de siempre»); todo lo demás pasa (por eso hacen falta las huellas). Deshecho.
- App: el chip del FTO es un botón normal, `#/wca/fto` lo abre (antes estaba bloqueado) y el recorrido completo de `test:humo` elige el FTO, genera scramble, carga, resuelve y reproduce hasta «Resuelto». El FTO está entre los de estado aleatorio en la prueba de etiquetas. Vista 3D: el FTO tiene 42 piezas (24 de 1 pegatina, 12 de 2, 6 de 4) y sus giros animados acaban en el estado del modelo.
- `test:humo` 43/43 (2 min 43 s) · `test:rapido` 195/195 (11 min 54 s, 2 núcleos) · `npm run bench` incluye el FTO.
- Chromium real (`scripts/comprobar-fto.py`; escritorio y móvil 390 px, oscuro y claro): portada (la tarjeta dice «… · FTO») → WCA Puzzles → FTO → scramble animado → cargar → resolver → solución en 3D hasta el final → pintar tocando el modelo 3D. 0 errores de consola, 0 px de scroll horizontal. Capturas en `docs/capturas/fto-*.jpg`.

### Pendiente / por verificar con un FTO físico
- **Colores** (los de TNoodle: U blanco, F verde, R rojo, L morado, B azul, D amarillo, BR gris, BL naranja) y **red 2D** (dos cuadrados: delante y, a la derecha, detrás visto desde atrás).
- **Sentido de los giros**: que R gire como dice 12f2 (horario mirando la cara R) y que las caras de detrás estén donde dice la app (B detrás de U, BR detrás de R, BL detrás de L, D detrás de F). Un scramble de la app aplicado a un FTO resuelto con blanco arriba y verde delante tiene que dejarlo como la vista previa.
- **Modo aprender**: no hay. El método de speedsolving más citado es **Bencisco** (Ben Streeter, 2018, según Wikipedia), pero no he comprobado que sea el más extendido ni sus etapas: queda para otra noche.
- Las tablas en un móvil lento tardan ~8,5 s (límite acordado: ~10 s). Si hiciera falta bajar, la tabla de 11,3 MB podría partirse en dos (aristas con paridades por un lado), a costa de búsquedas más lentas.
- El reglamento citado es el borrador de 2027 (rama `drafts2027`): revisar cuando se publique la versión oficial del 1 de enero de 2027.


> Progreso del paso 0 de TypeScript (tipos con JSDoc, sin renombrar ficheros): infraestructura (TypeScript 7, `tsconfig.json`, `npm run tipos`) ✔ · contratos en `src/core/tipos.d.ts` ✔ · `@ts-check` en `puzzle.js`, `piezas.js`, `modelo3d.js`, `bloqueos.js`, `guion.js`, `index.js`, `servicio.js` y `secciones.js` ✔ · y en los puzzles Skewb, Pyraminx y 2x2 ✔ · demás puzzles ✘ (paso 1) · `tipos` en `test:humo` y en la Action ✔ · bundle idéntico byte a byte ✔ · sabotajes ✔ · `test:humo` ✔ (39/39) · `test:rapido` ✔ (174/174) · `npm test` ✔ (completo en GitHub, ejecución 45266099655, 1 h 14 min) · documentación y plan del paso 1 ✔ · push y GitHub Pages ✔.

## Paso 0 de TypeScript: tipos con JSDoc

El código sigue siendo JavaScript; TypeScript solo comprueba (`npm run tipos`). Detalles en ARQUITECTURA.md («Tipos») y DECISIONES.md (decisiones, lo que no funcionó y el plan del paso 1).

- **Tipado**: la interfaz común de un puzzle (`DefinicionPuzzle<E>` / `Puzzle<E>`, con todos los campos de las dos tablas), `soporteBloqueos` y `PuzzleVendado`, el guion del modo aprender, la geometría 3D, secciones y registro, y los mensajes con el Worker. Ficheros comprobados: 11 (8 del núcleo y la app, y Skewb, Pyraminx y 2x2).
- **`npm run tipos`**: ≈ 0,3–0,5 s (TypeScript 7 nativo). Está en `test:humo` (primer paso) y como paso «Tipos» de la Action de tests, en todos los niveles.
- **0 `any` y 0 `@ts-ignore`**. Unos 100 casts JSDoc; los que afirman algo que el comprobador no ve llevan comentario (clases en DECISIONES.md).
- **Bugs reales**: ninguno. Sí cosas que la documentación no decía (`aprender` devuelve `{ ok: false, errores }` con un estado no válido) y una trampa latente (el envoltorio de bloqueos siempre define `vista3D`).
- **Bundle**: `dist/index.html` y `dist/artifact.html` idénticos byte a byte a los de antes de la sesión (sin republicar el artifact). Para lograrlo, esbuild ya no lee `tsconfig.json` (con `strict` añadía `"use strict"`).

Sabotajes (deshechos):
- Sin `estaResuelto` en el Skewb → `src/puzzles/skewb.js(233,30): error TS2345: … Property 'estaResuelto' is missing in type '{ … }' but required in type 'DefinicionPuzzle<any>'.`
- `fasses` en lugar de `fases` en el resultado de `resolver` (envoltorio de bloqueos) → `src/core/bloqueos.js(1301,7): error TS2561: Object literal may only specify known properties, but 'fasses' does not exist in type 'ResolverOk'. Did you mean to write 'fases'?` (lo mismo en el `resolver` del Skewb).

Tests: `test:humo` 39/39 (2 min 22 s, con los tipos); `test:rapido` 174/174 (9 min 37 s, 2 núcleos; también en la Action del último push, con el paso «Tipos»); `npm test` completo en GitHub ✔ (ejecución manual 45266099655).

> Progreso de la noche 11 (rediseño visual): navegación por hash y lista de secciones ✔ · enlaces antiguos (#bloqueos=, #firma=, ?bloqueos=, ?firma=) ✔ · portada (propuesta D) ✔ · WCA Puzzles con el estilo nuevo y «FTO · pronto» ✔ · Bandaged Cubes como página propia ✔ · tema oscuro por defecto con botón y persistencia ✔ · fuentes incrustadas sin red ✔ · accesibilidad (contraste, 44 px, foco, sin scroll horizontal a 390 px) ✔ · tests (humo, contraste, comprobar-diseno.py y los scripts de Chromium) ✔ · `test:rapido` ✔ (174/174, 12 min en local; también en la Action) · `npm test` ✔ (suite completa en GitHub, ejecución manual «completo» 45093708015) · documentación ✔ · push y GitHub Pages ✔ · artifact republicado ✔ · movimientos de la solución como botones ✘ (pendiente).

## Noche 11: rediseño visual

### Qué se ve distinto
- **Portada** (`#/`): cabecera con el logo (cuadrícula 3x3 en el color de acento), «Cómo funciona», GitHub y el botón de tema; el titular «Mezcla. Comprueba. Resuelve. Aprende.»; dos bloques grandes (WCA Puzzles en acento, Bandaged Cubes en acento suave con borde) y las secciones bloqueadas (Shape Mods, Cuboids, Others) rayadas con candado, más «Más en camino»; debajo, «Cómo funciona» en cuatro pasos.
- **WCA Puzzles** (`#/wca/<id>`): la misma herramienta (scramble, editor, resolver, 3D, modo aprender) con Inter / Bricolage Grotesque / JetBrains Mono, paneles de radio 18 px, botones y chips de 44 px, chip elegido y conmutadores 2D/3D en el acento, etiquetas en mono; el FTO como chip bloqueado «FTO · pronto».
- **Bandaged Cubes** (`#/bandaged`): «Tus bloques» arriba (todo lo de antes: crear y editar en 2D/3D, ejemplos, firmas, guardar, enlace, estrategia A/B, análisis) y, debajo, el scramble y el solucionador del 3x3 vendado. En WCA Puzzles el 3x3 ya no tiene bloques.
- **Tema oscuro por defecto** (aunque el sistema esté en claro); el botón cambia a claro y se recuerda.

Capturas antes (`docs/capturas/antes-{escritorio,movil}-{oscuro,claro}.jpg`; antes el tema seguía al sistema) y después (`docs/capturas/diseno-{escritorio,movil}-{oscuro,claro}-{portada,wca,bandaged}.jpg`).

### Tamaño del HTML
| | `dist/index.html` | gzip |
|---|---|---|
| Antes de la noche 11 | 605,7 KB | 223,9 KB |
| Después (fuentes incrustadas: 78,5 KB) | 703,7 KB | 289,8 KB |
| Después sin fuentes (pilas del sistema, para comparar) | 625,3 KB | 228,8 KB |

(La tarea decía «~345 KB»; medido sobre el último `dist/index.html` publicado antes de esta noche son 605,7 KB.) Decisión y números de las fuentes en DECISIONES.md.

### Tests
- **Nuevos** en `test:humo`: `tests/diseno.test.mjs` (rutas `leerRuta`/`hashDe` y **contraste ≥ 4,5:1** de cada par texto/fondo en los dos temas, leído del CSS; comprobado que falla con un gris más claro) y en `app.test.mjs`: navegación entre secciones (tarjetas, `#/wca/<id>`, chips, FTO bloqueado, «Inicio», bloqueadas no navegables ni por clic ni por URL, «Cómo funciona»), tema (oscuro con el sistema en claro, cambio, persistencia, sin almacenamiento), enlaces antiguos (`#bloqueos=`, `?firma=`, `?bloqueos=`, `#firma=` y el nuevo `#/bandaged?bloqueos=`; la URL pasa a la forma nueva y el 3x3 de WCA no tiene bloques) y recorrido completo (scramble → resolver → reproducir con ▶ hasta «Resuelto») en WCA y en Bandaged.
- **Cambiados** (sin quitar comprobaciones; detalle en DECISIONES.md): `abrir()` abre `#/wca` (la raíz es ahora la portada); las pruebas de bloqueos abren `#/bandaged` y comprueban que no hay selector en vez de pulsar el chip del 3x3; los scripts de Chromium usan `#/wca` o `#/bandaged`.
- `npm test` (completo): pasa en GitHub (Actions → *Tests (rápido)* → ejecución manual con nivel `completo`).
- `test:rapido`: 174/174 en 12 min en local (2 núcleos; antes 169 en 8 min 20 s) y pasa en la Action de cada push.
- `test:humo`: 39/39 (antes 33), 3 min 16 s en local (antes 2 min 35 s en esta máquina; ya no baja de 2 min por los cuatro tests nuevos de la app).
- Chromium real: `comprobar-diseno.py` (nuevo: 4 combinaciones × portada/WCA/Bandaged, toda la red bloqueada: 0 peticiones, las 3 fuentes cargadas, 0 errores, sin scroll horizontal, objetivos ≥ 44 px, foco visible, oscuro por defecto con el sistema en claro, el claro se conserva al recargar), `comprobar-bloqueos.py`, `comprobar-3d.py`, `comprobar-aprender.py`, `comprobar-cambios.py` y `comprobar-primer-resolver.py`: todo pasa. Una ejecución de `comprobar-diseno.py` (la primera tras un cambio, con los demás scripts esperando) agotó un tiempo de 90 s en una espera; las dos siguientes pasaron enteras. Desde entonces el script apunta en qué parte falla y guarda una captura.

### Pendiente
- Los movimientos de la solución (`#movs li`) y los pasos de la explicación del modo aprender siguen siendo elementos de lista con clic, no botones (se recorren igual con los botones del reproductor).
- En el artifact de claude.ai solo pasan a la URL los hash simples (`#nombre`), así que un enlace `#/wca/megaminx` abre en la portada; dentro del artifact la navegación funciona. En GitHub Pages y en local, los enlaces funcionan enteros.

> Progreso de la fase 0 (tests más rápidos, sin cambios en `src/`): diagnóstico ✔ · `test:humo` < 2 min ✔ · `test:rapido` ✔ (8 min 20 s; objetivo < 8 min ✘ por ~20 s: la app sola son ~3,6 min) · `npm test` sin cambios en lo que comprueba ✔ (completo lanzado en GitHub; en local solo los ficheros baratos) · `test:solo` ✔ · GitHub Action ✔ (pasa en GitHub) · sabotajes ✔ · caché de tablas en disco ✘ (descartada con números, ver DECISIONES.md) · documentación ✔ · push ✔ · GitHub Pages ✔.

> Progreso de la noche 10 (3x3 vendado): capa genérica de bloqueos ✔ · M/E/S y rotaciones ✔ · validación de la configuración (imposible, bloqueado, muy limitado, geometrías y estados) ✔ · scramble (uniforme o paseo al azar medido) ✔ · estrategias A y B con elección automática ✔ · firmas de la comunidad (importar/exportar) ✔ · interfaz (2D/3D, ejemplos, guardar, URL) ✔ · tests de 500 casos ✔ · Chromium real ✔ · documentación ✔ · push ✔ (hecho al reanudar la sesión; el workflow de GitHub Pages terminó bien) · artifact republicado ✔.

> Progreso de la noche 9: corrección del primer "Resolver" ✔ · 5x5 ✔ · Pyraminx ✔ · Skewb ✔ · Square-1 ✔ · números de las OLL ✔ · Megaminx ✘ · 6x6/7x7 ✘ · tests y Chromium ✔ · documentación ✔ · push, GitHub Pages (despliegue del último commit comprobado en la web: un clic en *Resolver* nada más cargar → "Generando tablas…" → solución) y artifact republicado ✔.

## Fase 0: tests más rápidos

**Antes de empezar cada noche: `npm run test:humo`** (~1 min 40 s). Mientras se trabaja: `npm run test:solo -- <áreas>`. Antes de subir: `npm run test:rapido` (también lo ejecuta la Action en cada push). La suite completa (`npm test`) se puede lanzar en GitHub: Actions → *Tests (rápido)* → *Run workflow* → nivel `completo`.

### Tiempos (2 núcleos, local)
| Nivel | Antes | Después | Tests |
|---|---|---|---|
| `test:humo` | — | 1 min 39 s | 33 (20 del humo de puzzles, 11 del registro, 2 de la app) |
| `test:rapido` | 18 min 24 s | 8 min 20 s | 169 (antes 168; +1: huellas) |
| `npm test` | ~1 h+ (no medido en esta sesión) | mismos casos y comprobaciones | +1 test (huellas) y una comprobación más en la app |

En GitHub (4 núcleos, más lentos): la primera versión de `test:rapido` tardó 13 min.

### `test:rapido` por fichero (segundos)
| Fichero | Antes | Después | Por qué tardaba |
|---|---|---|---|
| bloqueos | 367 | 86 | ~1,1 s por caso con límite de tiempo (A, B y comparación sin bloqueos); tabla BFS generada 3 veces en los espacios pequeños |
| app | 221 | 215 | tablas y solvers de cada puzzle en el hilo principal de jsdom, en cada test (no se puede recortar sin cambiar lo que se prueba) |
| cubo-grande (+ humo) | 207 | 83 | 6x6/7x7 ~3–5 s por caso; respaldo 12 resoluciones |
| aprender | 178 | 37 | 4x4 ~1,2 s por caso (reducción completa), 100 casos × 2 métodos |
| square1 | 50 | 17 | scramble de estado aleatorio = búsqueda; solver ~0,3 s |
| megaminx (+ Pochmann) | 53 | 27 | ~2,6 s por caso |
| resto | 27 | 33 | (skewb: el BFS de 3.149.280 estados, 6–13 s según la memoria) |

### Sabotajes (deshechos; `src/` y `dist/` idénticos a lo publicado)
| Sabotaje | `test:humo` | Nivel rápido | Antes de esta sesión |
|---|---|---|---|
| R del Skewb invertido | ✔ (solo las huellas) | ✔ (solo las huellas; los 5 tests del Skewb y el modo aprender pasan) | **no lo detectaba ningún nivel** |
| Modo aprender: se pierden las etapas de un movimiento (`guion.js`) | ✔ (6 de 7 puzzles) | ✔ (`test:solo aprender`: 10 de 11 métodos; el Skewb no tiene etapas de un movimiento) | lo detectaba `aprender.test.mjs` |
| App: la solución pierde su último giro (`main.js`) | ✔ (los dos tests de la app) | ✔ (mismos tests) | **no lo detectaba** (la prueba de humo solo miraba el texto «Resuelto») |

### Test inestable arreglado
«app: modo aprender» dependía del azar sin semilla (scrambles de `crypto.getRandomValues`) y falló una vez en GitHub (168/169). Ahora jsdom usa una semilla fija (ver DECISIONES.md).

### Pendiente
- Los tests de la app con Workers reales siguen usando scrambles al azar (crypto de Node): no se ha visto que fallen, pero no son reproducibles caso a caso.
- `test:rapido` está ~20 s por encima del objetivo de 8 min; el suelo es la app (~3,6 min). Bajarlo más exigiría acelerar la generación de tablas de la app (cambio en `src/`) o compartir una ventana de jsdom entre tests (cambia lo que se prueba).
- Resultado de `npm test` completo: ver la ejecución manual en Actions (lanzada al terminar la sesión).

## Qué funciona

| Puzzle | Scramble | Validador | Solver | Editor |
|---|---|---|---|---|
| 2x2 | estado aleatorio | sí | óptimo (IDA*, U R F) | sí |
| 3x3 | estado aleatorio | sí | Kociemba dos fases (~20 mov.) | sí |
| **4x4 – 7x7** | movimientos aleatorios WCA (40/60/80/100) | sí | **reducción** (4x4: 3 fases de búsqueda estilo TPR; 5x5–7x7: centros por IDA*, aristas con un voraz de macros que no mueven los centros, resto con conmutadores) → 3x3 | sí (+ rellenar cara, cara ampliada) |
| Pyraminx | estado aleatorio + puntas | sí | óptimo (BFS completo) + puntas | sí |
| Skewb | estado aleatorio (uniforme exacto) | sí | óptimo (IDA*) | sí |
| **Square-1** | **estado aleatorio (uniforme, ≥ 11 mov.)** | **sí** | **dos fases (~11,4 barras)** | **sí** |
| **Megaminx** | Pochmann (7×11) | **sí** | **por etapas con búsqueda (IDA*) + última capa con macros (~90 giros de cara)** | **sí** (+ rellenar cara, vistas U/D, deshacer) |

**3x3 vendado** (sección *Bloqueos*): bloques definidos por el usuario; scramble de estado aleatorio uniforme (espacios ≤ 2 millones de estados) o de giros legales al azar; solución óptima por BFS o la más corta de dos estrategias (búsqueda directa / geometría y luego permutación).

Ya no queda ningún puzzle sin validador ni solver. **Modo aprender** (solución por un método humano, explicada por etapas): 2x2, 3x3, 4x4, **5x5, Pyraminx, Skewb y Square-1** (falta Megaminx, 6x6 y 7x7).

## Noche 10: 3x3 vendado (bloqueos definidos por el usuario)

### Qué hay
- `src/core/bloqueos.js`: capa **genérica** `puzzleConBloqueos(puzzle, bloques)` sobre la interfaz común (el puzzle aporta un `soporteBloqueos`: piezas, giros y capas). Legalidad con una sola regla, geometrías por BFS, grupo de la fase 2 por Schreier–Sims, número exacto de estados alcanzables, BFS completo de los espacios pequeños, scramble, estrategias A y B. Probada también con el 2x2. Detalles en ARQUITECTURA.md ("Bloqueos") y decisiones en DECISIONES.md ("Noche 10").
- 3x3: giros de cara, M, E, S y x, y, z; núcleo como pieza (para las firmas); Kociemba con filtro de legalidad como búsqueda directa; comparación con la solución sin bloqueos (óptima si da tiempo, si no Kociemba).
- Formato de la comunidad: firma hexadecimal de 54 uniones (Bandaged Cube Explorer), importar y exportar. Orden de las uniones comprobado con cifras publicadas: CAB Cube 15.704 formas y 10 permutaciones, Bandaged Cube de Meffert 32 formas y 58.320 permutaciones (exactos).
- Centros opuestos permitidos (decidido después de la noche, a petición de Óscar): el Bandaged Cube de Meffert (1680008C2FB461) ya se puede cargar.
- Interfaz: sección *Bloqueos* (crear, editar y borrar bloques tocando piezas en 2D o 3D, cada uno con su color; errores al momento; ejemplos; guardar en el navegador; enlace `#bloqueos=…` o `?firma=…`; elegir estrategia A, B o la más corta), análisis (giros posibles, geometrías, estados, tiempo de las tablas), piezas pegadas dibujadas unidas en 3D y en 2D, resumen de la solución (estrategia, fases, comparación sin bloqueos) y fases *Geometría* / *Permutación* en la reproducción.

### Resultados (`tests/bloqueos.test.mjs`, 500 scrambles y soluciones por configuración)
Cada scramble y cada solución se aplican giro a giro comprobando que el giro es legal en ese momento y que todos los bloques siguen enteros; estado final resuelto en el 100 % de los casos. Además, en cada caso, la solución de la estrategia B (gane o no): su fase 1 acaba en la geometría resuelta y su fase 2 acaba resuelta (y cada tramo que indica el solver acaba en la geometría resuelta). Límite de tiempo en el test: 700 ms (en la app, 2,5 s); el tiempo de la "elegida" incluye la comparación sin bloqueos (~0,4 s). 2 hilos en 2 núcleos. Longitudes en giros de cara (HTM).

| Configuración | Geometrías | Estados | Espacio | Tablas | Scramble (giros) | Resueltos | A: long. / ms | B: long. (fase 1 + fase 2) / ms | Elegida: long. / ms medio / ms máx. | Gana A / B | Sin bloqueos |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Sin bloqueos | 1 | 43.252.003.274.489.856.000 | grande | 38 ms | 20,73 | 500/500 (100 %) | — | — | 19,81 / 45 / 702 | (3x3 normal) | — |
| Una pareja (UFR+UF) | 24 | 1.802.166.803.103.744.000 | grande | 965 ms | 45,85 | 500/500 (100 %) | 20,27 / 398 | 22,02 (1,92 + 20,1) / 323 | 20,24 / 1.123 / 1.695 | 491 / 9 | 19,89 (0 óptimas) |
| Un bloque 1x2x2 | 4 | 13.652.778.811.392.000 | grande | 1.058 ms | 33,46 | 500/500 (100 %) | 19,78 / 397 | 20,89 (0,75 + 20,14) / 296 | 19,76 / 1.096 / 1.864 | 487 / 13 | 19,46 (0 óptimas) |
| Varios bloques (pareja, barra 1x1x3, centro+arista) | 1.440 | 108.355.387.392.000 | grande | 1.210 ms | 39,15 | 500/500 (100 %) | 24,14 / 396 | 29,24 (5,17 + 24,07) / 328 | 24,13 / 1.125 / 1.550 | 475 / 25 | 19,32 (0 óptimas) |
| Casi bloqueada (2x2x2 + centros D y L unidos: solo gira B) | 1 | 4 | pequeño | 10 ms | 1 | 500/500 (100 %) | 1 / 0 | 1 (0 + 1) / 0 | 1 / 3 / 953 | 500 / 0 | 1 (500 óptimas) |
| Bicube (E0400B43FC5A1) | 121 | 7.260 | pequeño | 32 ms | 18,29 | 500/500 (100 %) | 18,29 / 0 | 20,26 (3,93 + 16,33) / 1 | 18,29 / 223 / 1.048 | 500 / 0 | 11,93 (249 óptimas) |
| CAB Cube 5-5 (22006F100000C6) | 15.704 | 157.040 | pequeño | 1.011 ms | 33,77 | 500/500 (100 %) | 33,77 / 0 | 54,11 (23,77 + 30,34) / 3 | 33,77 / 382 / 1.110 | 500 / 0 | 16,47 (33 óptimas) |
| Bandaged Cube de Meffert (1680008C2FB461, centros opuestos) | 32 | 1.866.240 | pequeño | 8.278 ms | 22,22 | 500/500 (100 %) | 22,22 / 0 | 24,76 (2,88 + 21,88) / 1 | 22,22 / 397 / 1.357 | 500 / 0 | 15,05 (14 óptimas) |
| Bandaged Cube de twistypuzzles (33EC01800846) | 440 | 1.108.800 | pequeño | 4.475 ms | 18,53 | 500/500 (100 %) | 18,53 / 0 | 21,33 (5,59 + 15,74) / 1 | 18,53 / 348 / 1.234 | 500 / 0 | 15,21 (77 óptimas) |
| Most signatures (10840080200C21) | 184.352 | 955.680.768 (aprox.) | grande | 3.620 ms | 74,34 | 500/500 (100 %) | 22,38 / 385 | 30,07 (12,07 + 18) / 354 | 22,63 / 1.128 / 21.390 | 488 / 12 | 17,21 (6 óptimas) |


- **Cuándo gana cada estrategia**: en los espacios pequeños, siempre la A (es la óptima por BFS); la B es 2–20 giros más larga (en el CAB, +20: su fase 1 sola ya son ~24). En los grandes, la A (Kociemba con legalidad) gana en ~95–98 % de los casos y la B en el resto (25 de 500 con varios bloques, 13 con el 1x2x2, 12 en el *Most signatures*, 9 con la pareja), cuando su fase 1 deja un estado que Kociemba resuelve más corto. Lo esperado era que la B ganase en los vendados complejos; con estos datos no es así, porque una búsqueda directa que respeta la legalidad no tiene que pagar la fase 1 por separado. Detalles en DECISIONES.md.
- Unidad: firmas conocidas (CAB, Bicube, Equator, *Most signatures* = 2 · 92.176 geometrías), BFS = |geometrías| · |grupo de la fase 2|, configuraciones imposibles (no vecinas, pieza repetida o inexistente) y totalmente bloqueadas, giros ilegales con mensaje, bloques rotos e inalcanzables en el validador, capas centrales y rotaciones (20 secuencias de 40 giros legales cualesquiera), sin bloqueos = 3x3 normal (mismo scramble y misma solución), 2x2 vendado con la misma capa.
- Mezcla de los scrambles de giros al azar: medida con `scripts/mezcla-bloqueos.mjs` (tabla en DECISIONES.md); pasos = max(80, 4·d²) con d el diámetro de las geometrías.

### Prueba de humo y Chromium
- `tests/app.test.mjs`: tres pruebas nuevas (sin Worker, con los Workers reales y por URL): crear un bloque tocando piezas, error de un bloque imposible, aplicar, análisis, scramble legal, resolver, comprobar la solución en Node, reproducir hasta el final, estrategia B forzada con sus fases, ejemplos, firmas (imposible y válida), guardar y quitar.
- `scripts/comprobar-bloqueos.py` (Chromium real, escritorio 1280 px claro y móvil 390 px oscuro táctil, con 3D y sin 3D): todo lo anterior también tocando el modelo 3D; pegatinas unidas en 3D (4 en la pareja, 8 en el 1x2x2, 36 en el CAB); sin errores en consola ni scroll horizontal. Capturas en `docs/capturas/bloqueos-*.jpg`.

### Pendiente / para decidir
- ~~Un 4x4 vendado necesitaría seguir la identidad de las piezas iguales en el estado.~~ Hecho en la noche 13 (también el 5x5).

## Noche 9

### 1. Corrección: el primer "Resolver" tras cargar la página
- **Causa** (reproducida en Chromium real, caché vacía): el puzzle inicial se elegía cuando los dos Workers respondían al ping (~1 s en escritorio, ~1,6 s con la CPU a ×4). En ese tiempo los botones ya estaban activos y el clic en *Resolver* llegaba con `st.p = null`: un `TypeError` dentro de una promesa y nada en pantalla. El segundo clic sí funcionaba. Detalles en DECISIONES.md.
- **Ahora**: el puzzle inicial se elige al momento (las peticiones esperan en la cola del motor), los botones empiezan desactivados en el HTML hasta que hay puzzle, y *Resolver* nunca ignora un clic: si las tablas se están generando muestra **"Generando tablas… X s · la solución aparecerá al terminar."** y la solución aparece sola.
- **Tests**: dos nuevos en la prueba de humo (Worker simulado con ping de 1,5 s y tablas de 1,2 s): un clic nada más cargar, y un clic con un scramble cargado mientras se generan las tablas. Los dos **fallan con el código antiguo** (el segundo con el mismo `TypeError`) y pasan con el nuevo.
- **Chromium real** (`scripts/comprobar-primer-resolver.py`; contexto nuevo con la caché desactivada; escritorio y móvil con la CPU a ×4): un solo clic en cuanto el botón está activo, en el 3x3 resuelto, el 3x3 con scramble y el 5x5 con scramble (tablas de ~9 s): los 6 casos responden sin otro clic, con "Generando tablas… X s" mientras tanto y sin errores en consola (`docs/capturas/primer-resolver.json`).

### 2. Modo aprender en más puzzles
| Puzzle | Método | Etapas |
|---|---|---|
| **5x5** | Reducción (3x3 por capas o CFOP) | Centro blanco: X · Centro blanco: cruz · Centro amarillo: X · Centro amarillo: cruz · Últimos cuatro centros: X · Últimos cuatro centros: cruz · Aristas (tredges, con la **paridad de aristas** del 5x5 cuando aparece) · las del 3x3 elegido |
| **Pyraminx** | Principiantes | Puntas · Centros · Primera capa (3 aristas) · Última capa (ciclo de tres aristas, voltear dos aristas) |
| **Skewb** | Principiantes | Primera capa (arriba: la de la esquina que no se mueve) · Esquinas de abajo (sledgehammers) · Centros |
| **Square-1** | Principiantes | Forma de cubo · Orientar esquinas · Orientar aristas · Permutar esquinas (y capa del medio) · Paridad (si hace falta) · Permutar aristas |

Resultados (`tests/aprender.test.mjs` con `CASOS=500`; cada solución se aplica movimiento a movimiento y **tras cada etapa se comprueba su objetivo** con comprobaciones del test, independientes del método; estados al azar y el puzzle girado entero al azar):

| Puzzle / método | Resueltos | Giros (media / máx.) | Rotaciones (media) | Tiempo medio |
|---|---|---|---|---|
| 5x5 reducción + capas | **500/500** | 424,5 / 494 | 31,5 | 0,36 s |
| 5x5 reducción + CFOP | **500/500** | 336,5 / 394 | 28,9 | 0,43 s |
| Pyraminx principiantes | **500/500** | 26,4 / 37 | — | 8 ms |
| Skewb principiantes | **500/500** | 22,0 / 29 | — | 11 ms |
| Square-1 principiantes | **500/500** | 60,4 / 85 (WCA: cada (x,y) y cada "/" = 1) | — | 0,11 s |
| 4x4, 3x3, 2x2 (de nuevo) | **500/500** en los seis métodos | como en la noche 8 | | |

Por etapa (media): 5x5 (CFOP): centros 4,1 + 16,5 + 7,6 + 25,0 + 12,3 + 45,6 · aristas 192 (con las rotaciones para tener delante cada arista) · el resto como el 3x3. Pyraminx: puntas 2,7 · centros 2,0 · primera capa 9,9 · última capa 11,7. Skewb: primera capa 7,6 · esquinas 5,5 · centros 8,9. Square-1: forma de cubo 9,0 · orientar esquinas 3,9 · orientar aristas 8,5 · permutar esquinas 10,1 · paridad 27 movimientos cuando aparece (~la mitad de las veces) · permutar aristas 15,4.

- **5x5**: con la X de un centro hecha, las piezas en cruz opuestas solo se mueven juntas con giros de caras y capas del medio; por eso la cruz usa conmutadores de una capa interior y una del medio (`Uw U' 3Rw Rw' 3Rw Rw' U Uw' Rw 3Rw' Rw 3Rw'`). Los dos primeros centros se hacen con una búsqueda exacta y se explican pieza a pieza; los cuatro últimos, en dos pasos (separar colores por parejas de caras y cada uno a su cara), como el 4x4. Las aristas, trabajando en la de la izquierda hasta completarla, con la pieza que falta a la derecha y `Uw' R U R' F R' F' R Uw`. Lo más largo son las aristas (~165 giros + rotaciones).
- **Skewb**: el orden es el de los métodos de principiantes habituales (capa → esquinas → centros), no "centros antes que esquinas" como decía la tarea: los algoritmos de centros que no mueven esquinas son los que se enseñan; lo contrario necesita algoritmos de esquinas que respeten los centros. Y la primera capa es la de arriba porque con la notación WCA la esquina de arriba delante a la derecha no se mueve nunca (DECISIONES.md).
- **Square-1**: el algoritmo de paridad (14 barras) lo calcula el solver al iniciar y está comprobado; no es uno de los de memoria de la comunidad. Su estado no es una lista de pegatinas, así que no se resaltan piezas.
- **Megaminx, 6x6 y 7x7: no hechos** (el selector no aparece). Prioricé dejar bien los otros cuatro; el porqué, en DECISIONES.md.
- Fallo corregido de paso: en `datosNxN` las dos caras de algunas aristas iban en orden contrario (en el 4x4 no se notaba; en el 5x5, sí).

### 3. Números de las OLL
- Las **57** OLL llevan ahora su número (antes solo 21–27 y 45), comprobado contra **dos referencias** de la comunidad en `tests/oll-numeros.test.mjs`: el caso de cada referencia se calcula sobre el cubo (aplicando su inversa al resuelto), las dos referencias coinciden en los 57 números y son 57 casos distintos, y cada algoritmo de la app resuelve el caso de su número.
- Al comparar salieron dos errores de una de las fuentes (su "OLL 20" es la 28; llama 26 a la Sune) y uno nuestro: la variante de OLL 20 que se descartaba al cargar no era una OLL. Corregida (`r U R' U' M2 U R U' R' U' M'`): pasan las 61 y los 216 casos de orientación se resuelven con **un solo** algoritmo (el test ya no admite dos).

### Comprobaciones
- Prueba de humo (jsdom, en 2D): modo aprender en 3x3 (×2), 2x2 (×2), 4x4, **5x5, Pyraminx, Skewb y Square-1**: selector, explicación, longitud frente a la óptima, piezas resaltadas (salvo Square-1), algoritmos con nombre, hasta "Resuelto" con el puzzle resuelto; el 6x6 no muestra el selector.
- `npm run test:rapido`: **146/146** (16 min); antes de empezar, 137/137. `tests/aprender.test.mjs` con `CASOS=500`: 13/13 (incluidos los seis métodos de 2x2, 3x3 y 4x4 otra vez, porque cambió código compartido del 4x4).
- Chromium real (`scripts/comprobar-aprender.py`, escritorio 1280×900 y móvil 390×844, WebGL por SwiftShader): los 9 casos (3x3 ×2, 2x2 ×2, 4x4, 5x5, Pyraminx, Skewb, Square-1) llegan a "Resuelto" paso a paso y a ×8, sin scroll horizontal ni errores de consola; piezas resaltadas en 3D en todos los pasos salvo los de girar el cubo entero (y en ninguno del Square-1, que no resalta). Capturas en `docs/capturas/aprender-*.jpg`.

## Noche 8: modo aprender

Además de la solución por ordenador, una solución por un **método humano**, explicada paso a paso para aprender a resolver el puzzle. Selector **Solución** encima de *Resolver*: *Solución óptima (por ordenador)* o *Aprender (método …)*.

### Qué hay
| Puzzle | Métodos | Etapas |
|---|---|---|
| **3x3** | Principiantes (por capas) | Cruz · Primera capa (R U R' U' repetido) · Segunda capa (algoritmos de la derecha y la izquierda) · Cruz amarilla (F R U R' U' F') · Cara amarilla (Sune) · Esquinas amarillas (A-perm) · Aristas amarillas (U-perm) |
| | CFOP | Cruz (planificada entera) · F2L (4 parejas) · OLL (un algoritmo) · PLL (un algoritmo) |
| **2x2** | Principiantes (por capas) | Preparación (esquina de referencia) · Primera capa · Cara amarilla (Sune) · Esquinas amarillas (T-perm) |
| | Ortega | Cara · OLL (7 casos) · PBL |
| **4x4** | Reducción (3x3 por capas) y Reducción (3x3 con CFOP) | Centro blanco · Centro amarillo · Últimos cuatro centros · Aristas · las del 3x3 elegido, con **Paridad OLL** y **Paridad PLL** cuando aparecen |

- Cada etapa tiene nombre y una explicación de su objetivo; cada bloque de movimientos dice qué consigue ("Lleva la arista blanca y roja abajo…", "Pareja 2: junta la esquina blanca, roja y verde con la arista roja y verde…", "Añade otra pieza amarilla al centro de arriba (3/4) con el conmutador Fw U Fw'…") y el nombre del algoritmo cuando es uno conocido (Sexy move, Sune, PLL T-perm, OLL 27 (Sune), Paridad OLL…). Tocar un paso de la lista salta a su final.
- **Piezas resaltadas** en cada paso, en 3D (las demás atenuadas) y en 2D.
- **Longitud total** frente a la óptima, p. ej. "Método CFOP: 56 giros (+ 5 giros del cubo entero) · solución óptima: 20 giros".
- Rotaciones del cubo entero (`x`, `y`, `z`) en los NxN: el método sujeta el cubo con el blanco abajo y gira el cubo para trabajar delante a la derecha, como una persona; se animan en 3D y no cuentan como giros.
- Textos en español; F2L, OLL, PLL, T-perm, Sune… en inglés. Algoritmos estándar escritos a mano y comprobados al cargar; los casos se describen a partir del estado (no de una tabla), así que no pueden contradecir lo que se ve.
- **No hecho**: 5x5 (los centros con dos órbitas no salen con el método de pieza en pieza del 4x4; ver DECISIONES.md), Pyraminx, Skewb, Square-1 y Megaminx. En esos puzzles el selector no aparece.

### Resultados (`tests/aprender.test.mjs`, 500 casos por método, estado al azar y cubo en cualquier orientación)
Cada solución se aplica movimiento a movimiento con el modelo de pegatinas; **tras cada etapa se comprueba su objetivo** (cruz hecha, primera capa, dos capas, cruz/cara amarilla, esquinas en su sitio salvo un giro de U, centros, aristas emparejadas, paridades arregladas…), y que etapas y bloques sean contiguos, cubran la solución y tengan texto.

| Puzzle / método | Resueltos | Giros (media / máx.) | Rotaciones (media) | Óptima (ref.) | Tiempo medio |
|---|---|---|---|---|---|
| 3x3 principiantes | **500/500** | 145,4 / 208 | 7,4 | ~20 | 2 ms |
| 3x3 CFOP | **500/500** | 56,0 / 70 | 4,6 | ~20 | 20 ms |
| 2x2 principiantes | **500/500** | 69,9 / 115 | 3,0 | ~9 | 1 ms |
| 2x2 Ortega | **500/500** | 23,0 / 32 | 0,1 | ~9 | 11 ms |
| 4x4 reducción + capas | **500/500** | 269,9 / 329 | 7,6 | ~55 | 1,4 s |
| 4x4 reducción + CFOP | **500/500** | 182,6 / 215 | 5,0 | ~55 | 1,5 s |

Por etapa (media de giros): 3x3 CFOP: cruz 5,8 · F2L 28,4 · OLL 10,6 · PLL 15,0. 3x3 principiantes: cruz 8,5 · primera capa 53,2 · segunda capa 38,7 · cruz amarilla 10,3 · cara amarilla 17,3 · esquinas 9,3 · aristas 14,6. 4x4 (CFOP): centros 5,7 + 10,5 + 12,3 · aristas 84,1 · paridad OLL 9,9 (18 giros, la mitad de las veces) · paridad PLL 4,5 (9 giros, la mitad de las veces) · el resto como el 3x3.

Además:
- Las 21 PLL respetan las dos capas y son de su familia; 60 de las 61 OLL escritas pasan la comprobación (la que no, se descarta). Resuelven en un solo algoritmo los **216** casos de orientación y los **288** de permutación de la última capa.
- Un cubo ya resuelto no da ningún giro.
- Prueba de humo (jsdom, sin WebGL, en 2D): 3x3 por los dos métodos, 2x2 por los dos y 4x4 con CFOP: selector, explicación, resumen con la longitud óptima, piezas resaltadas en la mayoría de los pasos, nombres de algoritmos, saltar a un paso, hasta "Resuelto" con el cubo resuelto; volver a la solución óptima quita la explicación; el Skewb no muestra el selector.
- **Chromium real** (`scripts/comprobar-aprender.py`, escritorio 1280 px y móvil 390 px): los cinco casos anteriores en 3D, paso a paso (en cada paso, la explicación del bloque actual y piezas resaltadas en la vista 3D en todos menos el último), entera a ×8 y en 2D; sin errores en consola ni scroll horizontal. Capturas en `docs/capturas/aprender-*.jpg`.
- `npm run test:rapido`: 137 tests, 137 pasan (~17 min con 2 núcleos; el modo aprender con 100 casos por método). Los tests anteriores siguen pasando.

### Ideas / pendiente
- (Noche 9: hechos 5x5, Pyraminx, Skewb y Square-1.) Faltan Megaminx y 6x6/7x7.
- 4x4: las aristas (~84 giros) son lo más largo; con el método "3-2-3" o eligiendo mejor qué arista emparejar se podrían acortar.
- Elegir el color de la cruz (ahora siempre blanca) y mostrar el "caso" de F2L con su dibujo.

## Corrección (noche 7): cambio de puzzle y scrambles precargados

- **Fallo corregido**: al cambiar de puzzle, el panel del scramble seguía mostrando el anterior hasta que el Worker acababa (el scramble esperaba a las tablas del solver: hasta ~8 s en el 7x7), y los clics en otro puzzle se ignoraban mientras había algo en marcha. Ahora **los dos paneles cambian a la vez y al momento**. Si no hay scramble listo, se ve el puzzle nuevo resuelto (en 2D o 3D) con "Generando scramble…", y copiar, cargar y el reproductor desactivados.
- **Scrambles precargados**: uno listo por puzzle. Al mostrar uno se pide el siguiente; los demás se precargan con prioridad baja, de más rápido a más lento, y solo con el Worker de fondo libre. **Dos Workers**: el principal (tablas del solver, validar, resolver) nunca recibe precargas, y lo que pide el usuario va siempre primero. En el móvil no se precargan los scrambles pesados (Square-1, 3x3) hasta elegir ese puzzle. Las tablas del solver (las grandes del 6x6/7x7) nunca se precargan.
- **Respuestas obsoletas**: cada petición lleva un id; una respuesta de un puzzle que ya no está elegido no se muestra (un scramble se guarda como precargado de su puzzle). Igual con "Resolver" y con el aviso de tablas.
- **Textos**: descripciones del panel "Resolver" al día (4x4 en tres fases sin paridades, 5x5–7x7 con centros por búsqueda y aristas con macros, Square-1 en dos fases, Megaminx ~90 giros) y avisos de tablas nuevos (ya no "Preparando los conmutadores").
- **Tests** (`npm run test:rapido`: 128 tests, 128 pasan, ~9,5 min). Nuevos, en la prueba de humo:
  - Cambios rápidos (Pyraminx → 7x7 → Skewb → Megaminx y otra secuencia de 5) sin Worker y con los Workers reales. Tras cada cambio del DOM y cada 5 ms, los dos paneles son del puzzle elegido y llevan su etiqueta, y el scramble final es de ese puzzle.
  - Una respuesta tardía del Pyraminx (Worker simulado que tarda 1,2 s) no cambia la vista del Skewb; al volver al Pyraminx, sale al momento.
  - Etiqueta del tipo de scramble en los 10 puzzles.
  - Scramble precargado: el cambio lo muestra al momento.
- **Chromium real** (`scripts/comprobar-cambios.py`, escritorio 1280 px y móvil 390 px):
  - 3 vueltas a 10 puzzles cambiando cada ~120 ms, con 4 comprobaciones tras cada clic: 0 fallos y sin errores en consola.
  - En la 3.ª vuelta, el scramble de los 10 puzzles estaba precargado y salió al momento.
  - Capturas en `docs/capturas/cambios-escritorio.jpg` y `cambios-movil.jpg`.
- Nota: la tarea habla de 11 puzzles; la app tiene 10 (2x2–7x7, Pyraminx, Skewb, Square-1, Megaminx), y los tests recorren todos los que hay en el registro.

## Noche 7: vista 3D

### Qué hay
- **Vista 3D de los 10 puzzles** (2x2–7x7, Pyraminx, Skewb, Square-1, Megaminx) que se gira arrastrando con el ratón o el dedo (*Vista inicial* la devuelve a su sitio).
- **Vista previa del scramble en 3D** (por defecto) con su propio reproductor: ⇤ resuelto, ‹ ›, ▶/❚❚, ⇥ y velocidad ×1…×8; empieza con el scramble aplicado. En el Megaminx, los movimientos Pochmann se animan tal cual y al final el puzzle gira entero hasta la orientación de referencia (la de la imagen y la nota).
- **Solución en 3D con giros animados**: velocidad ×1…×8, pausa, paso atrás animado, saltos a cualquier movimiento o al final de una fase. En el Megaminx, las letras de las caras sobre sus centros (como en 2D).
- **Botones 2D / 3D** en la vista previa y en el editor. El editor sigue en la red 2D para pintar; al resolver pasa a 3D. Con el editor en 3D **se puede pintar tocando el modelo** (también rellenar cara, mover piezas del Square-1 con la primera pieza resaltada y voltear la capa del medio).
- **Resaltar piezas** (`resaltarPiezas`, modos brillo y transparencia) para el modo aprender.
- Interfaz común: `vista3D(estado)` y `giro3D(estado, mov)` (+ `reorientar3D` en el Megaminx). La vista no sabe de ningún puzzle; ver ARQUITECTURA.md, "Vista 3D".
- **Sin librerías**: WebGL 1 propio (~23 KB; la app pasa de 320 a 345 KB, sigue siendo un único HTML). Sin conexión funciona igual (comprobado con Chromium sin red). **Sin WebGL**, todo en 2D con un aviso (comprobado en Chromium con WebGL desactivado y en jsdom).

### Tests (`npm run test:rapido`: 124 tests, 124 pasan, ~9 min)
- `tests/vista3d.test.mjs` (26 tests, sin navegador):
  - **Cada giro animado acaba exactamente en el estado del modelo**: para todos los movimientos de cada puzzle (NxN: todas las caras, capas anchas y sentidos; Pyraminx con puntas; Skewb; Megaminx: giros de cara y Pochmann) desde estados al azar, y en el Square-1 cientos de `(x,y)` y `/` desde formas de todo tipo. Se giran las pegatinas su ángulo completo y se compara color por posición (centro 3D) con `vista3D` del estado siguiente. Si se cambia a propósito el sentido de un giro o se quita una pegatina, falla.
  - **Reproducción completa** con el reproductor real de la app y la escena real (la misma que dibuja WebGL): scramble y solución en los 10 puzzles, adelante hasta el final y 12 pasos atrás; al empezar y al acabar cada animación lo que se ve es el estado del modelo (incluida la reorientación final del Megaminx).
  - Orientación de referencia (blanco arriba, verde delante; Square-1 azul delante y corte según 12c1; Pyraminx verde delante y amarillo abajo; Megaminx con los 12 colores verificados en sus caras), número de piezas para resaltar, y elegir pegatina por rayo (también con una capa a medio girar).
- Prueba de humo: nueva prueba sin WebGL (todo en 2D, reproductor del scramble paso a paso y con play). Las anteriores siguen pasando.

### Comprobado en Chromium real (`scripts/comprobar-3d.py`)
Escritorio 1280 px y móvil 390 px (pantalla ×3, táctil), tema claro y oscuro, los 10 puzzles: scramble animado, cargar, resolver, solución animada hasta el final a ×8, paso atrás y adelante, pieza resaltada, pintar tocando el modelo. Sin errores en consola ni scroll horizontal. Capturas en `docs/capturas/` (una hoja por configuración: scramble a medio girar, solución a medio girar, pieza resaltada; y la página).

FPS de las animaciones (aquí Chrome dibuja WebGL **por software**, SwiftShader con 2 núcleos y sin GPU: peor que un móvil real; 60 es el máximo del navegador):

| Configuración | Puzzle | Movs. solución | Solución a ×8 | FPS medios scramble / solución | Fotograma más lento |
|---|---|---|---|---|---|
| escritorio claro | 2x2 | 8 | 0,6 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | 3x3 | 20 | 1,4 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | 4x4 | 53 | 3,7 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | 5x5 | 104 | 7,2 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | 6x6 | 236 | 18,7 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | 7x7 | 416 | 35,2 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | Pyraminx | 11 | 0,8 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | Skewb | 9 | 0,6 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | Square-1 | 23 | 1,6 s | 60,0 / 60,0 | 17 ms |
| escritorio claro | Megaminx | 87 | 6,2 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | 2x2 | 9 | 0,6 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | 3x3 | 20 | 1,5 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | 4x4 | 50 | 4,0 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | 5x5 | 98 | 8,1 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | 6x6 | 219 | 19,2 s | 60,0 / 59,5 | 33 ms |
| movil oscuro | 7x7 | 395 | 35,9 s | 59,7 / 59,5 | 33 ms |
| movil oscuro | Pyraminx | 12 | 0,8 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | Skewb | 9 | 0,7 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | Square-1 | 27 | 2,1 s | 60,0 / 60,0 | 17 ms |
| movil oscuro | Megaminx | 93 | 8,6 s | 59,2 / 58,6 | 83 ms |

Los 7x7 y Megaminx van a 60 FPS de media también en el móvil; el fotograma más lento (33–83 ms) es puntual, al cambiar de paso (se rehacen los buffers: unos 3.500 vértices en el 7x7).

### Pendiente / ideas
- Modo aprender (noche 8) con `resaltarPiezas`.
- En el móvil, la página no hace scroll si el dedo empieza sobre el lienzo 3D (para poder girarlo); hay margen alrededor para hacer scroll.
- Las letras de las caras en 3D solo están en el Megaminx (en los cubos la notación es la de siempre).

## Noche 6: 5x5, 6x6 y 7x7 más cortos

### Resultado (`npm test`: 100 tests, 100 pasan, 52 min con 2 núcleos)
Mismos casos que en la noche 4 (500 en 4x4 y 5x5, 100 en 6x6 y 7x7, misma semilla, cubo reorientado al azar; cada solución se aplica movimiento a movimiento). Longitudes en OBTM.

| Cubo | Antes (noche 4) | Cociente antes | **Ahora** | **Cociente ahora** | Objetivo | Long. máx. (antes → ahora) |
|---|---|---|---|---|---|---|
| 4x4 | 54,8 | 1,57 | **54,8** | **1,57** | ≤ 2,0 ✅ (sin cambios) | 216 → 216 |
| 5x5 | 159,6 | 3,07 | **109,1** | **2,10** | ≤ 3,0 (≤ 155) ✅ | 257 → 208 |
| 6x6 | 357,6 | 4,77 | **256,2** | **3,42** | ≤ 3,5 (≤ 260) ✅ (justo) | 392 → 291 |
| 7x7 | 436,5 | 4,41 | **355,7** | **3,59** | ≤ 4,0 (≤ 400) ✅ | 556 → 495 |

Por fase (longitud media, antes → ahora):

| Cubo | Centros | Aristas | Paridad | 3x3 |
|---|---|---|---|---|
| 5x5 | 36,5 → 36,4 | **103,7 → 54,3** | 0 → 0,02 | 19,4 → 18,5 |
| 6x6 | 159,6 → 150,6 | **174,2 → 85,0** | 4,4 → 2,2 | 19,4 → 18,5 |
| 7x7 | 228,6 → 219,8 | **188,2 → 117,2** | 0,1 → 0,1 | 19,6 → 18,7 |

Tiempos por solución (media / máximo; en el test, 2 hilos en 2 núcleos):

| Cubo | Antes | Ahora | Tablas (1.ª vez) |
|---|---|---|---|
| 4x4 | 1,1 s / 13,0 s | 1,2 s / 13,3 s | 2,8 s |
| 5x5 | 1,1 s / 5,1 s | 2,2 s / 6,7 s | 3,6 s (2.880 macros) |
| 6x6 | 1,3 s / 3,0 s | 3,5 s / 5,3 s | 4,4 s (6.048) |
| 7x7 | 4,2 s / 11,8 s | 6,6 s / 12,2 s | 8,2 s (8.496) |

El peor caso de todos sigue por debajo de los 13,7 s de antes (13,3 s, un 4x4 que acaba en el método de respaldo). Las tablas nuevas son pocas: las macros de aristas ocupan unos cientos de KB; nada cerca del límite de 100 MB.

### Qué ha cambiado
- **Aristas por búsqueda voraz con macros que no mueven los centros** ("aristas libres"): `S · A M A⁻¹ · S⁻¹` (S una capa ancha o interior; A un giro de una cara de alrededor; M un giro de una cara del eje de S). Se generan solas al inicializar. En cada paso, un giro de cara opcional + una macro, lo que más wings coloca por movimiento, con un paso de anticipación (primero rápido, luego fino para los mejores). Coloca casi todo; lo que queda, con los 3-ciclos de antes. Detalles en DECISIONES.md.
- **6x6 (N par)**: las wings se emparejan entre sí (no con su sitio final) y al acabar se elige qué arista entera va en cada ranura; la paridad PLL se decide con esa asignación. Fue lo que más ayudó en el 6x6 (aristas 172 → 92 con el voraz).
- 3x3 final con objetivo 18 (−1,2), conmutadores dobles un poco más largos en 6x6/7x7 y el voraz de centros mirando más candidatos (−2 en oblicuos), y límite de tiempo (`tiempoMax`, 10 s) que recorta lo opcional si hace falta.
- **No funcionó** (y lo dejé fuera): emparejar las aristas del 5x5 por fases tipo dominó con búsqueda exacta. Las aristas solas salen en ~30 movimientos, pero con los centros resueltos la búsqueda no termina (explicación y cifras en DECISIONES.md).

### Tests más rápidos
- Los tests largos de solver (4x4–7x7, Megaminx) reparten los casos entre **worker_threads** (`tests/paralelo.mjs`); los ficheros van de uno en uno para que los hilos no compitan por los núcleos (los solvers con límite de tiempo darían soluciones distintas).
- `npm test`: 52 min aquí con 2 núcleos (antes, 64 min con el Megaminx y con las soluciones NxN más rápidas que ahora); el solver del Megaminx pasa de 23 a ~11 min. Con más núcleos baja casi en proporción (el resto, Schreier–Sims del 7x7, última capa exhaustiva, la app, es ~12 min). `HILOS=n` fija el número de hilos. `npm run test:rapido`: 8 min.
- `TAMANOS=4,5 npm test` (o con `node --test tests/cubo-grande.test.mjs`) prueba solo esos tamaños.

### Qué limita ahora
- **6x6 y 7x7: los centros oblicuos** (~120 y ~140 movimientos de 3-ciclos): son ya la mitad de la solución. Cualquier movimiento que los mueve mueve también centros en X o en cruz, así que no se pueden buscar por parejas como los demás, y con las aristas aún libres tampoco hay macros cortas que solo los muevan a ellos (las que no mueven X no son más que 3-ciclos).
- El 6x6 queda en 3,42 con el objetivo en 3,5: cumple, pero con poco margen (en muestras de 30 casos salió entre 255 y 260).

## Noche 5 (corrección): `R++` del Megaminx y vista previa del scramble
- **Fallo corregido**: `R++`/`R--` giraban alrededor del eje de R dejando quieta la cara opuesta a R (DBL). Según la WCA (notación Pochmann) y TNoodle, se sujeta la cara **L** y se gira todo lo demás (eje de DBR). Los scrambles se aplicaban mal: un scramble hecho en un Megaminx real no coincidía con la vista previa. `D++` y `U` estaban bien.
- **Los centros se mueven, y es lo correcto**: los movimientos Pochmann giran casi todo el puzzle, así que tras el scramble los centros acaban en otro sitio (60 (todas) orientaciones distintas en 1000 scrambles, siempre rotaciones rígidas). La vista previa ahora se muestra **siempre en la orientación de referencia** (blanco arriba, verde oscuro delante), y debajo se indica dónde quedan el blanco y el verde y que hay que girar el puzzle entero para que coincida. *Cargar scramble actual* carga ese estado reorientado.
- Tests nuevos (`tests/megaminx-pochmann.test.mjs`):
  - Las pegatinas que no mueve `R++` (falla con el código antiguo).
  - Los centros tras cada movimiento Pochmann, contra TNoodle.
  - Rigidez de los centros y vista previa fija en 1000 scrambles.
  - Validador y solver sobre el estado reorientado: 1000/1000.
- `npm run test:rapido`: 96/96 (7 min). Detalles en DECISIONES.md.

## Noche 5: Megaminx

### Resultado (`npm test`: 93 tests, 93 pasan, 64 min; tras el último cambio del solver se repitió el fichero del Megaminx: 13/13, 23 min; y otra vez tras corregir `R++`, con los scrambles ya bien aplicados: 13/13 + 5/5 de `megaminx-pochmann`, 26 min — estas son las cifras de abajo; con el `R++` erróneo la media era 88,05)
500 casos: scramble Pochmann → puzzle reorientado al azar (una de sus 60 orientaciones) → validador → solver → la solución se aplica giro a giro con el modelo de pegatinas → cada pegatina queda con el color de su centro. Además, sin giros que se puedan unir y con las etapas cubriendo toda la solución.

| | Valor |
|---|---|
| Resueltos | **500/500 (100 %)** |
| Longitud media (giros de cara) | **89,53** |
| Longitud mínima / máxima | 82 / 94 |
| Cota inferior por conteo (calculada aquí) | **48** |
| **Cociente media / cota inferior** | **1,87** |
| Tiempo medio / máximo por solución | 2,6 s / 3,0 s |
| Orientaciones probadas (media) | 22,5 de 60 |
| Tablas (1.ª vez) | 1,2 s: 59 tablas de poda (409 ms) + 10.765 macros de última capa (822 ms); 2,9 MB en memoria |
| Etapas que necesitaron el respaldo (partirse en sub-etapas) | 0 de 169.255 |

Métrica: cualquier giro de una cara (72° o 144°, en cualquier sentido) = 1. Objetivo orientativo (< 200): ✅, con margen.

Longitud media por etapa:

| Base 1 | Base 2 | Base 3 | Base 4 | Anillo 1 | Anillo 2 | Anillo 3 | F2L 1 | F2L 2 | F2L 3 | Última capa |
|---|---|---|---|---|---|---|---|---|---|---|
| 7,13 | 5,44 | 5,44 | 9,43 | 5,48 | 9,16 | 8,81 | 8,89 | 5,49 | 9,40 | 14,85 |

- **Base 1–4**: la cara D y las aristas del anillo inferior (15 piezas); **Anillo 1–3**: las piezas de BL, L y BR que tocan el anillo inferior (13); **F2L 1–3**: las 12 piezas de F y R que no son de U, solo con U, F, R; **Última capa**: las 10 piezas de U con dos macros. Detalle en DECISIONES.md.
- Evolución durante la noche (20 casos): primera versión 95,0 → tablas que cubren todos los pares (más orientaciones en el mismo tiempo) 92,1 → orientaciones ordenadas por sus primeras etapas 91,0 → varias soluciones por etapa 88,2.

### Restricciones demostradas (Schreier–Sims, 2,5 s)
| Grupo | Orden calculado | Significa |
|---|---|---|
| Esquinas | 20!/2 · 3¹⁹ | permutación par y giro total ≡ 0 (mód. 3) |
| Aristas | 30!/2 · 2²⁹ | permutación par y número par de volteos |
| Puzzle entero | producto ≈ 1,0067·10⁶⁸ | esquinas y aristas independientes: **no hay relación de paridad entre ellas** |

Todos los scrambles pasan el validador (1000); los estados alterados fallan.

### Estados imposibles probados
Rechazados, con su mensaje: esquina girada; arista volteada; dos esquinas intercambiadas; dos aristas intercambiadas; dos esquinas **y** dos aristas intercambiadas a la vez (dos mensajes); pieza especular ("…tiene los colores de una esquina real pero en orden especular"); pieza inexistente o repetida; colores de más o de menos ("Hay 12 pegatinas de color azul y debería haber 11"); centros repetidos; centros con los opuestos mal ("…están en caras opuestas, pero en el Megaminx el opuesto del rojo es el naranja") y centros en orden especular.
Aceptados y resueltos: dos esquinas giradas en sentidos opuestos, dos aristas volteadas, 3-ciclos de esquinas y de aristas, dos parejas intercambiadas, y el puzzle pintado en cualquiera de sus 60 orientaciones.

### Última capa: comprobada en todos los casos
Los 4.665.600 estados posibles de la última capa (con el resto resuelto): 4.661.530 se resuelven con dos macros y los 4.070 restantes con una macro corta delante y dos más; el test los recorre todos y comprueba cada solución (75 s). Una última capa al azar sale en ~18 giros; en el solver, ~15.

### Interfaz
- Editor y "Resolver" activos en el Megaminx. Vistas **Red / Arriba (U) / Abajo (D)** (en el móvil, pegatinas de ~11 px en la red y ~30 px en cada flor), **Rellenar cara** y **Deshacer** (nuevo, en todos los puzzles; también Ctrl+Z).
- Leyenda "Notación: qué cara es cada letra" (red con las letras y explicación de R, R', R2, R2') y, durante la reproducción, las letras en los centros del editor. Barra de etapas coloreada por grupo y "Paso 36/90 · Anillo 3".
- Prueba de humo (jsdom): Megaminx sin Worker (vistas, rellenar, deshacer, leyenda, etapas, reproducción completa) y con el Worker real.
- **Comprobado en Chromium real** (Chrome 1280 px y móvil 390 px, tema claro y oscuro): tablas en el Worker (~1,3 s), solución en ~2,5–3 s, reproducción hasta el final, sin errores en consola ni scroll horizontal.

## Noche 4: soluciones NxN más cortas

### Referencia: número de Dios y cotas (comprobadas)
Todas en **OBTM** (métrica de la WCA: un giro de cara o de bloque exterior = 1; una capa interior suelta = 2), que es en la que se cuentan nuestras soluciones.

| Cubo | Número de Dios | Cota inferior | Cota superior / estimación | Estado |
|---|---|---|---|---|
| 2x2 | 11 | 11 | 11 | Demostrado (búsqueda completa; 11 HTM = OBTM, 14 QTM). |
| 3x3 | 20 | 20 | 20 | Demostrado (Rokicki, Kociemba, Davidson, Dethridge, 2010; 20 HTM = OBTM). |
| 4x4 | desconocido | 35 | 55 (demostrada) / ~36–48 (estimada) | Cota inferior 35: conteo (hilo de speedsolving.com) y **recalculada aquí**. 55: demostrada (7+12+16+20). En 2026 se ha publicado en speedsolving.com una prueba asistida por ordenador de **54**, pendiente de verificación independiente. Estimación: **sin confirmar en OBTM** (Hirata, 2024: 41 en una métrica de capas sueltas). |
| 5x5 | desconocido | 52 | 130 (demostrada) / ~60–80 (estimada) | 52: **calculada aquí** (no encontré fuente publicada con ese valor). 130: xyzzy, speedsolving.com, 2018. Estimación: **sin confirmar** (Hirata: 58 en otra métrica; el solver de xyzzy reduce en ~70–75). |
| 6x6 | desconocido | 75 | ~90–120 (estimación teórica) | 75: **calculada aquí** (un conteo más tosco en speedsolving da 73). Estimación: **sin confirmar** (no encontré ninguna fuente). |
| 7x7 | desconocido | 99 | ~120–160 (estimación teórica) | 99: **calculada aquí** (el conteo tosco da 95). Estimación: **sin confirmar**. |
| FTO (noche 12) | desconocido | 21 | — | 21: **calculada aquí** (conteo con 8 caras × 2 giros; solo conmutan las opuestas; 3,14·10²² posiciones). Solver: 27,0 de media (cociente 1,29). |

Cálculo de las cotas inferiores (test en `tests/cubo-grande.test.mjs`): posiciones con los centros de un color indistinguibles frente a secuencias canónicas de n movimientos (los del mismo eje conmutan: por eje, C(N−1, j)·3^j elementos con j movimientos). Sale exactamente 35 / 52 / 75 / 99 (y 9 / 18 para 2x2 / 3x3, las cotas clásicas por conteo).

### Resultado (`npm test`: 81 tests, 81 pasan, 45 min)
500 casos en 4x4 y 5x5, 100 en 6x6 y 7x7, con el cubo reorientado al azar; cada solución se aplica movimiento a movimiento y se comprueba que el cubo queda resuelto y sin tramos simplificables.

| Cubo | Long. media | Long. máxima | Cociente (media / cota inf.) | Objetivo | Cota sup. / estimación | Distancia de la media a ella | Antes (noche 3) |
|---|---|---|---|---|---|---|---|
| 4x4 | **54,8** | 216 | **1,57** | ≤ 2,0 ✅ | 55 (demostrada) · ~36–48 | −0,2 · +7 a +19 | 195,1 |
| 5x5 | **159,6** | 257 | **3,07** | ≤ 3,0 ❌ (por 0,07) | 130 (demostrada) · ~60–80 | +29,6 · +80 a +100 | 269,0 |
| 6x6 | **357,6** | 392 | **4,77** | ≤ 3,5 ❌ | ~90–120 (sin confirmar) | +238 a +268 | 527,1 |
| 7x7 | **436,5** | 556 | **4,41** | ≤ 4,0 ❌ | ~120–160 (sin confirmar) | +277 a +317 | 686,9 |

Por fase (longitud media) y tiempos:

| Cubo | Centros | Aristas | Paridad | 3x3 | Tiempo medio (máx.) | Tablas (1.ª vez) |
|---|---|---|---|---|---|---|
| 4x4 | 14,8 (fases 1–2) | 20,6 (fase 3) | 0 | 19,4 | 1,2 s (13,7 s) | 4,1 s |
| 5x5 | 36,5 | 103,7 | 0 | 19,4 | 1,1 s (5,1 s) | 3,7 s |
| 6x6 | 159,6 | 174,2 | 4,4 | 19,4 | 1,3 s (3,0 s) | 4,0 s |
| 7x7 | 228,6 | 188,2 | 0,1 | 19,6 | 4,2 s (11,8 s) | 7,9 s |

El tiempo ha subido (antes 30–180 ms por solución): es búsqueda en vez de conmutadores. Sigue siendo en el Web Worker (la página no se bloquea) y con límites: si una búsqueda no termina, se pasa al método de conmutadores, que siempre funciona. En el 4x4 eso ocurre en ~3 de cada 500 casos (de ahí el máximo de 216 movimientos).

### Qué limita y qué haría falta
- **4x4 (objetivo cumplido)**: la media está en la cota superior demostrada (55). El TPR original llega a ~44 con una tabla de aristas de 12!/16 estados (~30 millones, varios segundos de generación); aquí la fase 3 está partida en dos con tablas pequeñas. Para bajar a ~45–48: esa tabla grande (con simetrías), o más candidatos entre fases.
- **5x5 (3,07 frente a 3,0)**: limitan las **aristas** (104 de 160 movimientos): se emparejan con 3-ciclos puros (~4,5 movimientos por wing). Con una muestra de 30 casos salió 2,97, así que está en el límite. Haría falta emparejar con búsqueda (fases tipo "dominó" como el solver de xyzzy, que reduce en ~70–75) en vez de con conmutadores.
- **6x6 (4,77)**: los **centros oblicuos** (~130 movimientos) se hacen con 3-ciclos porque están en las capas 2 y 3 a la vez y no se pueden aislar para la búsqueda por parejas de órbitas; una búsqueda conjunta de 4 órbitas necesitaría tablas combinadas de cientos de MB (lo que hace, p. ej., el solver de dwalton76). Las **aristas** (174) igual que en el 5x5.
- **7x7 (4,41)**: igual que el 6x6: oblicuos (~150) y aristas (188).
- Lo probado que no funcionó está en DECISIONES.md.

## Noche 3: 4x4, 5x5, 6x6 y 7x7 completos

Llegué a los cuatro tamaños: el mismo código, parametrizado por N, pasa todos los tests en los cuatro.

### Resultados (`npm test`: 79 tests, 79 pasan, 17,6 min)

Casos con el cubo reorientado al azar (la solución se aplica movimiento a movimiento con el modelo de pegatinas y se comprueba que el estado final es exactamente el resuelto; además, que no tenga tramos simplificables y que las fases cubran toda la solución).

| Tamaño | Casos | Resueltos | Long. media (máx.) | Tiempo medio (máx.) | Tablas |
|---|---|---|---|---|---|
| 4x4 | 1000 | **100 %** | 195,1 (250) | 27 ms (388 ms) | 1,6 s |
| 5x5 | 1000 | **100 %** | 269,0 (326) | 47 ms (162 ms) | 1,0 s |
| 6x6 | 200 | **100 %** | 527,1 (586) | 121 ms (222 ms) | 1,1 s |
| 7x7 | 200 | **100 %** | 686,9 (759) | 178 ms (351 ms) | 1,3 s |

Por fase: longitud media (máx.) · tiempo medio (máx.). "Paridad" suma la de wings (al principio) y la PLL (N par); entre paréntesis, en cuántos casos hizo falta alguna.

| Tamaño | Paridad | Centros | Aristas | 3x3 |
|---|---|---|---|---|
| 4x4 | 5,3 (13) · 658/1000 | 67,2 (106) · 7 ms (38) | 102,4 (125) · 9 ms (32) | 20,3 (22) · 12 ms (305) |
| 5x5 | 0,6 (4) · 320/1000 | 144,1 (189) · 19 ms (56) | 103,0 (123) · 12 ms (26) | 21,2 (22) · 18 ms (240) |
| 6x6 | 6,2 (14) · 150/200 | 291,7 (345) · 83 ms (143) | 208,8 (240) · 29 ms (45) | 20,4 (22) · 15 ms (113) |
| 7x7 | 1,0 (4) · 93/200 | 455,9 (524) · 142 ms (223) | 208,7 (236) · 33 ms (50) | 21,2 (22) · 17 ms (151) |

Los tiempos varían un ±10 % entre ejecuciones (los de esta tabla son los de `tests/resultados/`). Los de "Tablas" incluyen las de Kociemba (~1 s) si aún no estaban; la búsqueda de conmutadores y setups en sí tarda 0,1–0,4 s.

### Restricciones demostradas (Schreier–Sims; detalles en DECISIONES.md)
| Tamaño | Orientación | Paridad visible | Cómo |
|---|---|---|---|
| 4x4 | esquinas: giro total ≡ 0 (mod 3); las wings nunca se voltean | **ninguna** (la de esquinas = centros no se ve: los centros de un color son iguales) | \|H\| calculado = predicho (0,6 s) |
| 5x5 | ídem + aristas centrales: volteos pares | **esquinas = aristas centrales** | ídem (3,6 s) |
| 6x6 | como el 4x4 | **ninguna** | ídem (25 s) |
| 7x7 | como el 5x5 | **esquinas = aristas centrales** | ídem (72 s) |

El test calcula el orden del grupo con Schreier–Sims sobre todas las pegatinas y comprueba que coincide exactamente con el que predicen las órbitas por separado más las relaciones de paridad: eso demuestra que no hay más restricciones. También comprueba los números de estados conocidos del 3x3, 4x4 y 5x5.

### Paridades encontradas
- **Paridad de wings** (todas las N): la permutación de cada órbita de wings puede ser impar; se arregla con un cuarto de vuelta de su capa interior (`Rw R'` para las exteriores, `3Rw Rw'` para las interiores del 6x6/7x7). En N par es la paridad OLL (una arista "volteada" al final); en N impar, la de "dos aristas" del 5x5. En el 6x6 y el 7x7 cada órbita de wings tiene la suya, independiente.
- **Paridad PLL** (N par): esquinas con permutación impar y aristas resueltas. `r2 U2 r2 Uw2 r2 Uw2 U2` (r = capas 2..N/2, Uw = N/2 capas) intercambia las aristas UF y UB enteras; verificado al inicializar en 4x4 y 6x6.
- En N impar no hay paridad PLL (esquinas y aristas centrales van ligadas, como en el 3x3).

### Estados imposibles probados (por tamaño)
Rechazados, con su mensaje: esquina girada; wing volteada en su sitio ("Una wing está en una posición imposible (volteada en su sitio): …"); wing inexistente (colores opuestos o repetidos); número de pegatinas de un color; centros de dos órbitas mezclados ("Faltan centros blancos: hay 3 centros en X blancos y debería haber 4", 5x5+); y en N impar: arista central volteada, dos aristas centrales intercambiadas, dos esquinas intercambiadas, centros fijos especulares o no opuestos.
Aceptados y resueltos (no hay restricción): dos wings intercambiadas; dos centros de distinto color intercambiados; en N par, dos esquinas intercambiadas y una arista entera volteada.

### Interfaz
- Editor y "Resolver" activos en 4x4–7x7, con la orientación libre (como el 3x3).
- **Rellenar cara** (herramienta de la paleta: un toque pinta toda la cara con el último color elegido) y **cara ampliada** (botones "Red · U · R · F · D · L · B"): en el móvil (390 px) la red del 7x7 deja pegatinas de ~10 px; ampliada, ~45 px.
- Reproducción: barra de fases (Paridad, Centros, Aristas, 3x3; cada botón salta al final de su fase), movimientos coloreados por fase, "Paso 584/818 · Aristas", velocidad ×1/×2/×4/×8 y la lista sigue al movimiento actual.
- Prueba de humo (jsdom): sin Worker resuelve todos los puzzles con solver (también 6x6 y 7x7); test nuevo de 4x4 y 5x5 (vistas, rellenar cara, validador, fases, velocidad, reproducción completa); con Worker real, 4x4 y 5x5 pasan por él.
- **Comprobado en Chromium real** (Chrome 1280 px y móvil 390 px, tema claro y oscuro): 4x4–7x7 con scramble cargado, resueltos en el Worker y reproducidos hasta el final; sin errores en consola ni scroll horizontal.

## Noche 2

- **Square-1 completo**: modelo corregido según la Regulación 12c1, validador con mensajes claros, solver en dos fases que solo genera movimientos posibles, scramble de estado aleatorio según 4b3d y editor pensado para el móvil (mover piezas con dos toques, pintar, girar capas, capa del medio). La reproducción paso a paso se ve en la vista del editor.
- **Web Worker** (nuevo): todas las tablas, los scrambles de estado aleatorio, la validación y las búsquedas se hacen en un Worker creado desde un blob (la app sigue siendo un único HTML sin servidor, ~160 KB). Mientras se generan las tablas se ve "Generando… X s" y al final el tiempo y dónde se calcularon. Si el Worker no existe, no arranca en 4 s o falla, todo sigue en el hilo principal.
- `npm run bench` funciona (benchmark de todos los solvers).
- Comprobado en Chromium real (escritorio 1280 px y móvil 390 px, tema claro y oscuro): sin errores, sin scroll horizontal, con el Worker activo.

## Resultados de los tests de los demás puzzles (noche 2; siguen igual en la noche 3)

1000 casos por puzzle.

| Puzzle | Scrambles válidos sin redundancias | Long. media scramble | Resueltos | Long. media solución (máx.) | Tiempo medio solución (máx.) | Tablas |
|---|---|---|---|---|---|---|
| 2x2 | 1000/1000 | 8,72 (4–10) | **100 %** | 8,76 (10) | 1,0 ms (13 ms) | 0,4 s |
| 3x3 | 1000/1000 | 20,72 (17–21) | **100 %** | 19,80 (21) | 64 ms (1,0 s) | 0,8 s |
| Pyraminx | 1000/1000 | 10,53 (7–13) | **100 %** | 10,56 (13) | 0,02 ms (0,7 ms) | 0,3 s |
| Skewb | 1000/1000 | 8,44 (7–10) | **100 %** | 8,42 (10) | 0,16 ms (4 ms) | 0,1 s |
| **Square-1** | 1000/1000 | 11,68 barras · 24,18 WCA · 32,48 giros | **100 %** | 11,38 barras (15) · 23,67 WCA (31) · 32,01 giros (45) | 207 ms (456 ms) | 0,9 s (+0,2 s el conjunto para la longitud mínima) |
| Megaminx | 1000/1000 (formato Pochmann) | 77 | — | — | — | — |

Métricas del Square-1: **barras**; **WCA** = Regulación 12c4 (cada `(x,y)` y cada "/" cuentan 1); **giros** = cada capa girada y cada "/" cuentan 1. El solver busca la primera solución (~7 ms) y luego la mejora durante 200 ms; de ahí el tiempo medio.

### Square-1 en detalle
- **Scrambles**: los 1000 estados pasan el validador, todas las barras son legales (el modelo lanza error ante cualquier "/" ilegal), sin redundancias, con x, y en −5..6. Todos permiten "/" sin girar antes y requieren **al menos 11 movimientos** (comprobado de forma exacta en cada uno; el más corto salió de 13).
- **Distribución**: uniforme entre los 3.678 · 2 · 8!² ≈ 1,2·10¹³ estados alcanzables en los que se puede hacer "/" (como exige 4b3d); test de chi cuadrado sobre las formas, la paridad y la capa del medio.
- **Solver**: 1000/1000 resueltos aplicando los movimientos uno a uno con el modelo que lanza error ante cualquier "/" ilegal, y comprobando que el estado final es exactamente el resuelto. En 418 de los casos se empezó desde una alineación en la que el "/" es imposible.
- **Paridad (demostrada)**: no hay ninguna restricción, tampoco con la capa del medio (Schreier–Sims: el grupo en forma de cubo es 8!·8!·2; BFS: las 19.305 formas con las 4 combinaciones de paridad y capa del medio). Detalles en DECISIONES.md.
- **Estados imposibles rechazados**, con su mensaje: pieza inexistente, pieza especular, esquina girada, arista volteada, pieza repetida (y la que falta), capa que no suma 12 casillas, número de colores, pegatina sin pintar y capa del medio no válida. Y aceptados: dos aristas intercambiadas (no hay paridad) y estados en los que no se puede hacer "/" sin girar antes.

### Cómo se han cubierto los giros imposibles
- El modelo (de ids y de colores) **lanza un error** ante un "/" ilegal; no se ha desactivado en ningún test.
- La fase 1 solo genera los `(x,y)` que dejan el "/" legal en la forma actual, y la fase 2 trabaja en las dos alineaciones de la forma de cubo en las que "/" es legal; nunca se calcula una solución "en abstracto".
- **Formas**: hay **29 formas de capa** (sin contar giros: 1 con 6 esquinas, 3 con 5, 10 con 4, 10 con 3 y 5 con 2), **170 combinaciones** arriba/abajo, y **19.305 combinaciones contando los giros** (322 máscaras de capa). El test recorre **las 19.305**: genera directamente (no por scramble) un estado de cada una con piezas al azar y lo resuelve aplicando la solución movimiento a movimiento. **Todas cubiertas**; 15.627 de esos estados empezaban sin "/" posible. Incluye las 216 combinaciones con la estrella (6 esquinas, 0 aristas) y las 216 con una capa de 2 esquinas y 8 aristas.
- La prueba de humo de la interfaz construye con el editor una capa en estrella, la gira a una alineación sin "/" posible, voltea la capa del medio, resuelve y reproduce hasta el final.

### Prueba de humo de la interfaz (`tests/app.test.mjs`, jsdom)
- Sin Worker: cada puzzle con solver carga el scramble, resuelve, reproduce hasta "Resuelto" y el validador se queja tras pintar una pegatina.
- Editor del Square-1 (estrella, giros, capa del medio, estado imposible, cargar scramble, reproducción paso a paso).
- Con Worker: el código empaquetado real del Worker se ejecuta en `worker_threads`; Square-1, 3x3 y Skewb pasan por él (ping, tablas, scramble, validar, resolver).
- Worker que no se puede crear y Worker que falla al primer mensaje: la app pasa al hilo principal y sigue funcionando.

## Problemas conocidos
- Los scrambles de la noche 1 del Square-1 partían de un estado resuelto incorrecto (capa de arriba desplazada una casilla); ya corregido (ver DECISIONES.md).
- El solver del Square-1 no es óptimo: ~11,4 barras de media (los de TNoodle suelen tener 11–13). La primera solución sale en ~7 ms, pero en algún caso raro tarda más (máximo medido 1,3 s, en una de las 19.305 formas).
- La primera vez que se elige el Square-1 se tarda ~1 s en generar las tablas (en el Worker, la página no se bloquea). En el hilo principal (sin Worker) ese segundo sí bloquea.
- El editor del Square-1 supone la orientación de referencia (blanco arriba, azul delante, corte según 12c1); no reorienta colores como el de los cubos.
- La suite completa tarda ~52 min con 2 núcleos (en paralelo con worker_threads; menos con más núcleos); `npm run test:rapido` tarda ~8 min (20 casos por tamaño de NxN y de Megaminx, Schreier–Sims solo hasta el 5x5, muestra de 1.000 últimas capas).
- Soluciones NxN: 55 / 109 / 256 / 356 de media (noche 4: 55 / 160 / 358 / 437); ver la sección de la noche 6. Resolver tarda 1–7 s de media (máximo medido 13,3 s en un 4x4 que acaba usando el método de respaldo) y las tablas 3–8 s la primera vez.
- Los scrambles de 4x4–7x7 siguen siendo de movimientos aleatorios (TNoodle usa estado aleatorio en el 4x4).
- Megaminx: los scrambles siguen siendo de movimientos aleatorios (Pochmann, como exige la WCA). Resolver tarda ~2,5–3 s porque prueba orientaciones hasta agotar el tiempo (`tiempoMax`); la primera vez se generan sus tablas (~1,3 s). En el móvil la red completa queda pequeña: para pintar, mejor las vistas "Arriba (U)" y "Abajo (D)".

## Siguiente paso recomendado (después de la noche 9)
0. **Modo aprender en Megaminx** (por capas: estrella, primera capa, F2L de las capas del medio y la última capa en cuatro pasos) y en **6x6/7x7** (reducción como el 5x5 más los centros oblicuos). En el 5x5, acortar las aristas (~165 giros) eligiendo mejor qué arista completar.
1. **Oblicuos del 6x6/7x7**: son lo que más pesa. Ideas no probadas: construir primero "barras" (oblicuo A + oblicuo B del mismo color, que con giros de hasta dos capas viajan juntos) y resolver luego el 6x6 como un 5x5 virtual (capas 1, 2, bloque 3–4, 5, 6) con la búsqueda de centros del 5x5.
2. **Megaminx más corto**: etapas más grandes o búsqueda en haz entre etapas; macros de última capa con más caras.
3. **4x4**: scramble de estado aleatorio (las tablas de `tpr4.js` sirven de base).
