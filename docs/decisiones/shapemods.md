<!-- índice: Decisiones: shape mods -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Mirror Blocks, Ghost Cube (quitado el 28/12/2026: última sección), Fisher, Windmill, Axis, Mastermorphix y Pyramorphix. Texto movido sin cambios, en orden cronológico.

# Noche 16: Shape Mods — Mirror Blocks y Ghost Cube (27/11/2026)

## Modelo: un 3x3 por dentro, otro cuerpo por fuera
- **Los planos de corte del mecanismo están siempre a la misma distancia en los tres ejes** (x, y, z = ±c). No es
  una elección: tras un giro de 90° alrededor de x, los cortes de y pasan a z; si no coincidieran, el puzzle no
  podría girar dos veces seguidas. Lo que cambia en un shape mod es el CUERPO (un cubo desplazado y, en el Ghost,
  inclinado). Cada pieza = celda del mecanismo ∩ cuerpo: un poliedro convexo (intersección de semiespacios), que
  `shapemod-geo.js` calcula recortando una caja grande plano a plano. Se calcula una vez y viaja con la pieza.
- **Estado por piezas** = el de `kociemba.js` (`cp, co, ep, eo`, con su convención: la pegatina j de la pieza de la
  posición i está en la pegatina (j + co) mod 3 de la posición) + `ct` (giro de cada centro, 0 si no se ve) y, en el
  Ghost, `cubo` (forma de cubo o capas alineadas). El 3x3 de WCA no se toca. La rotación de cada pieza se deduce del
  estado (llevando las direcciones de sus pegatinas a las de su hueco); `vista3d.test.mjs` comprueba con todos los
  giros que la animación acaba exactamente donde dice el modelo.
- **Entrada del usuario («marcas»)**: identidad de cada pegatina del 3x3 (54) + p marcas por centro con periodo
  visible p ≥ 2 (+ la forma en el Ghost). Las permutaciones de los giros sobre las marcas salen de la geometría
  (rotar huecos y direcciones), no se escriben a mano; los tests comprueban la ida y vuelta marcas ↔ piezas. Con
  las marcas se valida un estado introducido con el puzzle sujetado de cualquier forma (los seis centros son
  distintos: dicen la rotación) y la solución se traduce a la orientación del usuario.
- «Colocar piezas» trabaja sobre un **puzzle adaptador** cuyo estado son las marcas (así `colocar.js` sirve tal
  cual): ganchos genéricos nuevos `colocarPiezas.adaptador / desdeColocar / nombrePieza / miniatura` (la bandeja
  enseña la forma de cada pieza). Como los centros no se mueven entre sí pero el usuario puede sujetarlo de
  cualquier forma, los generadores incluyen las rotaciones x, y.

## Geometría: fuentes y supuestos
- **Mirror Blocks** (Hidetoshi Takeji, 2006): no he encontrado medidas en mm publicadas (Wikipedia y ruwix solo dicen
  que cada pieza es un prisma rectangular distinto; speedsolving y twistypuzzles no se pudieron leer, 403). Usado:
  tamaño 57 mm (la referencia de 3dcubesolver.com, «Mirror cube solver») y el **orden de grosores** de esa misma
  página: de la capa más fina a la más gruesa U, L, F, B, R, D (opuestas suman 7 en el orden), con la capa del
  medio de 19 mm (57/3, la de un 3x3: el mecanismo no cambia). **Supuesto**: pasos iguales entre grosores →
  U 9,5 · L 12,67 · F 15,83 · B 22,17 · R 25,33 · D 28,5 mm (cuerpo desplazado (1/3, −1/2, −1/6) capas). Comprobado
  por Óscar con el suyo (28/12/2026).
- **Ghost Cube** (Adam G. Cowan, 2008; Meffert's): ninguna fuente da medidas ni ángulos oficiales. Lo que sí dicen
  varias fuentes independientes (ruwix, Eridian Shores, un blog de PSU): es un 3x3 normal con los ejes de giro
  desplazados e inclinados, **el resuelto es un 3x3 «a mitad de giro»** (las capas de arriba y abajo de un eje
  están giradas un ángulo cualquiera: para girar cualquier otra cara hay que alinearlas primero) y **la orientación
  de los centros importa** («más bien un supercubo»). Medidas usadas: las de un modelo ajustado a una foto
  (onexmac/ad, PR #163, «The Cubes 0.6.45»): eje de apilado (−0,607; 0,484; 0,63) en coordenadas del cubo (cerca de
  una diagonal larga), giro de 63,3° de los otros dos ejes, centro del mecanismo desplazado (0,034; 0,075; −0,038)
  semilados, capas de abajo / medio / arriba giradas −27,5° / 0 / 26,7°. **Supuestos**: (1) esos números (ajuste a
  ojo, no del fabricante); (2) los planos de corte a 1/3 del semilado (proporciones de un 3x3; el modelo citado no
  lo dice). Con ellos el resultado es coherente con lo publicado: piezas todas irregulares, una esquina es un
  tetraedro, los centros llegan a 2–3 caras del cubo (Eridian Shores: «square-ish pieces with 2 to 3 colors»).
- **Notación del Ghost**: la del 3x3 en el marco del mecanismo (U = el eje en el que está «a mitad de giro») y
  `A` / `A'` = alinear las capas de arriba y abajo / volver a la forma de cubo. Con la forma de cubo solo giran U y
  D. Las soluciones empiezan con `A` (si está en forma de cubo) y acaban con `A'`; los scrambles al revés.
  «Colocar piezas» en el Ghost se hace con las capas alineadas.

## Lo demostrado (tests/shapemods.test.mjs)
- **Centros con orientación visible**: el menor giro de 90°·k que deja la forma del centro igual (comparando
  poliedros). Mirror: ninguno (sus centros son prismas de base cuadrada de 19 × 19 mm: el corte es igual en los dos
  ejes, ver arriba; da igual el grosor). Ghost: los seis, con los cuatro giros visibles (ninguna simetría).
- **Grupo de estados distinguibles** (Schreier–Sims sobre las marcas, `grupo.js`): Mirror 43.252.003.274.489.856.000
  (= 3x3; lo publicado: Wikipedia, mismo número de posiciones que el cubo de Rubik); Ghost
  88.580.102.706.155.225.088.000 = 3x3 × 4⁶ / 2 (el del supercubo; para el Ghost no he encontrado cifra publicada).
  La restricción nueva del Ghost: la suma de los giros de los centros (en cuartos) tiene la paridad de la
  permutación de las esquinas (cada giro de cara cambia las dos). En el Mirror no hay ninguna nueva.
- **Estados con la forma de cubo resuelto**: en cada hueco de esquina o arista solo encaja su pieza sin girar
  (todas distintas; comparando poliedros); en los centros, las orientaciones que no se ven. Distinguibles: 1 en los
  dos. Del mecanismo: 2.048 en el Mirror (4⁶ orientaciones de centros / 2 por la paridad) y 1 en el Ghost. Por eso
  `estaResuelto` mira la forma: en el Mirror ignora `ct`, en el Ghost exige además la forma de cubo.

## Solver
- **Mirror**: Kociemba tal cual (los centros no se ven): ~20 giros.
- **Ghost**: Kociemba + fase de centros. Primero busqué algoritmos puros de centros por meet-in-the-middle sobre
  TODAS las secuencias de hasta 5 + 7 giros (621.649 estados de un lado): hay medias vueltas (dos centros en 10
  giros, uno en 12, los cuatro de un ecuador en 12) pero **ningún giro de 90° puro en ≤ 12 giros**. Así que los
  cuartos de vuelta los arregla Kociemba: con dos ganchos opcionales nuevos en `resolverKociemba` (`filtroFase1`: la
  paridad de R, F, L, B se sabe tras la fase 1 porque la fase 2 solo los gira media vuelta; `aceptar`: la de U y D
  al final) solo se aceptan soluciones que dejan cada centro a medias vueltas, y entre ellas la de menor total con
  la fase de centros (Dijkstra sobre las 64 combinaciones de medias vueltas con los algoritmos y sus 24 conjugados).
  Como el algoritmo de centros no mueve otras piezas, se inserta en el punto de la solución que más giros cancela.
  Presupuesto: 150.000 nodos de la fase 1 (en nodos, no en ms: misma solución en cualquier máquina). Medido
  (40 casos): 20.000 nodos → 39,9 giros de media; 150.000 → 35,5 (93 ms); 400.000 → 34,6 (177 ms). Sin el filtro
  de la fase 1, lo mismo costaba ~1,3 s.
- Lo que no se hizo (y por qué): una búsqueda de dos fases con los centros dentro (supercubo) daría ~25 giros, pero
  exige otras tablas de poda y tocar el corazón de Kociemba; con los ganchos, `kociemba.js` no cambia para el 3x3.
- Los ganchos no cambian nada sin ellos: `tests/kociemba-referencia.json` guarda 40 scrambles y soluciones del 3x3
  de WCA de antes del cambio (semilla 16) y el test comprueba que salen idénticos.
- Scramble de estado aleatorio: piezas al azar (con las paridades del 3x3) + centros visibles al azar respetando la
  restricción → solución (presupuesto en nodos) → inversa; comprobado exacto en 200 casos por puzzle.

## Vista 3D y 2D
- Cada cara de cada pieza es una «pegatina» del modelo 3D (la escena dibuja el cuerpo negro y la cara encogida: así
  los bordes de las piezas son líneas oscuras). Material `metal` (nuevo, opcional, solo lo usan los shape mods): luz
  principal más fuerte, luz de relleno desde abajo a la izquierda y brillo especular, para que las caras de un mismo
  color se distingan también a mitad de un giro. Plateado por defecto en los dos (los originales: Rubik's Mirror
  Blocks plateado; el Ghost de Meffert's, plateado). Los huecos vacíos de «Colocar piezas», azul oscuro.
- Las caras de corte de dos piezas vecinas coinciden: el «centro» de cada cara se mete un 0,1 % del radio hacia
  dentro de su pieza para que la comparación de posiciones de los tests no las confunda.
- **2D**: proyección del modelo 3D desde delante-arriba-derecha y desde detrás-abajo-izquierda (algoritmo del
  pintor), con las mismas sombras. Una red desplegada no tiene sentido (las piezas sobresalen al mezclar), pero un
  dibujo sí: sirve sin WebGL y para «Colocar piezas» en 2D.
- Pintar está desactivado (`avisoPintar`, como en los vendados 4x4/5x5): de un solo color no hay nada que pintar.

# Sesión: Shape Mods con colores — Fisher, Windmill y Axis (12/12/2026)

## Geometría (fuentes y supuestos)
Los tres son un 3x3 por dentro y un cubo por fuera **girado** respecto al mecanismo, centrado, con los seis colores
del 3x3 (cada cara del cuerpo, la de su cara del 3x3; paleta `PALETA_CUBO`). En el registro son una línea cada uno
(`shapeModGirado(id, nombre, eje, grados, corte, semilado)` en `src/puzzles/index.js`; `cuboGirado` en
`shapemod-geo.js` da los ejes del cuerpo). Fuentes leídas (twistypuzzles, speedsolving y la web de Jaap dieron
403/404 o no tienen página de estos puzzles):
- **Axis Cube**: cuerpo = el cubo girado **60° alrededor de la diagonal (1, 1, 1)**, cortes a ±0,5 con semilado 1,5
  (1/3), sin desplazamiento: código publicado de `jstar0/axis-cube-solver` (`src/geometry.js`: `R = Rot((1,1,1), 60°)`,
  `HALF = 1.5`, `CUT = 0.5`, colores rojo +x, blanco +y, verde +z…); cubesimulator.com/axis («the mechanism is a
  completely standard 3×3×3 core - only the cuts are tilted»). La notación es la del mecanismo antes de girarlo
  (como en jstar0). **Comprobado**: las piezas salen exactamente como las enumera su README (dos pirámides de tres
  colores en la diagonal —blanco-verde-rojo y amarillo-azul-naranja—, seis triángulos de un color, seis aristas de
  un color y seis de dos, seis centros de dos colores).
- **Fisher Cube**: cuerpo girado **45° alrededor de U** (ruwix: «a Rubik's Cube twisted 45º around a central axis»;
  cubesimulator.com/fisher: las caras laterales apuntan a las aristas verticales). **Supuesto**: cortes a 1/3 del
  semilado (como el Axis publicado y el Ghost; ninguna fuente da la medida; comprobado por Óscar con el suyo, 28/12/2026). Orientación: el cuerpo con F entre las
  caras R y F del mecanismo, así R gira la arista vertical delantera derecha, F la delantera izquierda, L y B las de
  detrás (la notación de cubesimulator: U, E, D horizontales; R, L, F, B, los lados a 45°). **Comprobado** con
  ruwix: esquinas = triángulos de dos colores, aristas de arriba y abajo = «casas» de tres colores, las cuatro del
  medio = centros de un color, los cuatro centros del medio = piezas de dos colores «que parecen aristas».
- **Windmill Cube**: cuerpo girado **atan(1/2) ≈ 26,57° alrededor de U** (cubesimulator.com/windmill: «~26.6°»).
  **Deducido** (no publicado): los cortes pasan exactamente por las aristas verticales del cuerpo (c = h·(cos θ −
  sen θ) = h/√5): es lo único que da lo que describe ruwix («the sides only have six distinct pieces: the center, the
  two edges above and below it, and the edge and two corners to the side of one of the center rows»; «corners and
  edges show one colour besides white»); con cortes a 1/3 cada lateral tendría nueve piezas, una de ellas una tira
  finísima. En U, cada corte va de una esquina al punto medio del lado opuesto (el molinillo clásico, centro de área
  1/5). **Supuesto**: el sentido de giro del molinillo (θ positivo alrededor de y); el espejo es otro puzzle.

## Lo que se ve: deducido de la forma Y los colores de cada pieza
- Una orientación de una pieza no se ve si la pieza (forma y colores) es igual girada en su casa
  (`mismaPieza` = mismo poliedro y cada cara de color en el mismo sitio con el mismo color). Antes solo se miraba
  en los centros; ahora también en esquinas y aristas (`G.oriInvisible`), porque en el Fisher las cuatro aristas
  del medio son un cuadrado de un color centrado en un lateral, simétrico por la media vuelta que las voltea.
- Resultado: Fisher, centros U y D (cuadrados girados 45° de un color) y las 4 aristas del medio; Windmill, centros
  U y D; Axis, nada (las pirámides tienen la forma simétrica de 120°, pero tres colores). Los centros laterales del
  Fisher y del Windmill y los seis del Axis tienen periodo 4. Coincide con lo publicado: ruwix, Fisher: «the four
  middle-layer centres have to be orientated correctly» y «with a Fisher Cube there are only 16 [solved states], as
  two of the centres still don't have an orientation»; Windmill: «a supercube»; jstar0, Axis: los centros
  «are then turned upright, because on this puzzle their orientation is visible».
- **Representante canónico** (`canonico`): las piezas de orientación invisible, sin girar, y si eso rompe una suma
  (giros de esquinas, volteos de aristas) la arregla la primera de ellas; el giro de cada centro, módulo su periodo.
  Así el estado que llega a Kociemba es uno del mecanismo y «resuelto» = se ve resuelto. En Mirror y Ghost (sin
  piezas así) es una copia: sus scrambles y soluciones no cambian (comprobado: 50/50 idénticos a los de antes con la
  misma semilla, también con el puzzle reorientado).
- **Restricciones**: la de la suma de volteos desaparece si hay una arista de volteo invisible (Fisher: voltear una
  arista que se ve vale, la compensa una del medio), y la de la paridad de los centros, si algún centro no tiene
  periodo par (Fisher y Windmill: el giro de U o D, que no se ve, la compensa). Quedan: Fisher, giro de esquinas y
  paridad de la permutación; Windmill, además el volteo de aristas; Axis, además un centro a un cuarto de vuelta.

## Tamaño del grupo (demostrado en los tests)
|G| con Schreier–Sims sobre las marcas (pegatinas del 3x3 + 4 marcas por centro) = 3x3 × 4⁶/2 (el supercubo) en los
tres. Estados distinguibles = |G| / |H ∩ G|, con H = los cambios que solo tocan orientaciones que no se ven
(enumerados y cribados con la cadena: `crearCadena(…).contiene`). Coincide con la fórmula (orientaciones que se ven,
restricciones que quedan):
| | Se ven resueltos (del mecanismo) | Distinguibles | Publicado |
|---|---|---|---|
| Fisher | 64 | 3x3 × 32 = **1.384.064.104.783.675.392.000** | no encontrado (ruwix: 16 orientaciones de centros que se ven resueltas, sin contar paridades) |
| Windmill | 8 | 3x3 × 256 = **11.072.512.838.269.403.136.000** | no encontrado |
| Axis | 1 | 3x3 × 2048 = **88.580.102.706.155.225.088.000** | = supercubo |

## Pintar sobre la forma que se ve
Con colores, pintar sí tiene sentido, pero un shape mod cambia de forma: no hay una red fija de pegatinas. Decidido:
se pinta **sobre la forma que se ve** (la del estado del editor). Cada cara de color de cada pieza tiene un índice
fijo (pieza × 16 + cara) que viaja con la pieza al girar; el estado pintado = el de piezas + `pintura` ({ índice:
color }). Al validar, en cada hueco se busca qué pieza y orientación tienen esa forma y esos colores (`reconocer`);
si ninguna, «En el hueco X no hay ninguna pieza con esa forma y esos colores»; si una sale dos veces, se dice. Para
cambiar la forma: girar o «Colocar piezas». Alternativas descartadas: pintar sobre el cubo resuelto (no
representaría un puzzle mezclado) o desactivar pintar (el prompt lo pide).

## «Colocar piezas» con colores
El adaptador de marcas no cambia (identidades), pero la vista devuelve dos cosas: `colores` (lo que se dibuja: los
seis colores y el plástico, detrás de las marcas en la paleta del adaptador, así `trasladarPaleta` les pone los
colores del usuario) y `valores` (la identidad de cada cara; `colocar.js` usa `valores ?? colores`). En `valores`, la
parte de la orientación que no se ve se quita (`valorVisible`), así «Girar» no ofrece giros que no cambian nada.
Las marcas de los centros: todas las casillas de centro tienen tantas como el mayor periodo (con periodos distintos,
como en el Fisher, un giro del puzzle entero lleva un centro de periodo 4 a la casilla de U, que antes no tenía).

## Reorientación en los tests
«Con el puzzle reorientado al azar (solo rotaciones que conserven la forma)»: de las 24 rotaciones del mecanismo, las
que dejan el cubo exterior igual: Fisher 8 (D4), Windmill 4 (solo los giros de U: el molinillo tiene sentido) y
Axis 6 (D3: 120° alrededor de la diagonal y medias vueltas perpendiculares). (Mirror y Ghost se siguen probando con
las 24, como en la noche 16.)

## Lo que no funcionó / descartado
- Comprobar en los tests un intercambio doble (dos esquinas y dos aristas iguales de forma) pintado: en el Axis no
  existe ninguno válido con la forma de cubo (con sus seis centros de periodo 4, la paridad pediría girar un centro
  un cuarto de vuelta, y eso cambia la forma). Se usa un ciclo de tres esquinas iguales de forma.
- `HUELLAS=actualizar` rehace también la secuencia del Square-1 (su scramble depende del tiempo): se restauraron sus
  líneas para que el diff de `tests/huellas.json` solo traiga los tres nuevos.

# Sesión «repaso general, parte 2» (23/12/2026): centros a un cuarto de vuelta
- **OTR-4**: con las piezas casi resueltas y dos centros a 90° no hay soluciones cortas con esa paridad, y Kociemba buscaba ~80 s. Tras un millón
  de nodos sin solución (`nodosSinSolucion`) se resuelven las piezas sin pedirla y los centros con una tabla de todos sus giros (hasta 4096
  estados, 5–46 ms, solo cuando hace falta), con cinco algoritmos puros de 14 y 16 giros.
- En 3000 estados al azar la primera solución llega antes de 530.000 nodos: los scrambles y las soluciones de siempre no cambian (480
  comparados, 0 distintos).

# Sesión «más shape mods» (23/12/2026): Mastermorphix y Pyramorphix

## Geometría (fuentes y supuestos)
- Cuerpo: el tetraedro regular inscrito en el cubo de semilado h (vértices en URF, ULB, DLF y DRB). Los centros del 3x3 son los
  puntos medios de sus seis aristas; las otras cuatro esquinas, los centros de sus caras. Piezas = las de Wikipedia
  («Pyramorphix»): 4 puntas, 4 centros de cara, 6 piezas de arista y 12 de cara. Pyramorphix: un corte por eje, por el centro (Jaap,
  pyramorf.htm: «each face is divided into 4 smaller triangles»).
- **Supuesto** (Mastermorphix; en 3D, redondeado desde el 28/12/2026, al final): caras planas (el de Meffert's es abombado; planos los hay de aficionados, según Wikipedia) y
  cortes a h/5; ninguna fuente leída da medidas. Con h/3 o más los centros de cara desaparecen. No cambia el grupo.
- **Supuesto**: colores del Pyraminx en su mismo orden (verde delante-abajo, rojo a la izquierda, azul a la derecha, amarillo en la cara
  opuesta a la punta URF). Notación: la del cubo de dentro, con esa punta hacia quien mira; cada letra gira alrededor de una arista del tetraedro.

## Lo que se ve (deducido de la forma y los colores)
- Los seis centros tienen dos colores: se ven sus cuatro giros. No se ve el giro de los cuatro centros de cara (triángulos de un color).
  El volteo de una arista sí (cambia la forma).
- **Piezas iguales**, nuevo: las tres aristas de cada cara son idénticas. `G.representante` las agrupa comparando poliedros y colores;
  `canonico` las reparte siempre igual y, si la paridad no sale, cambia dos iguales. En los cinco shape mods de antes no hay ninguna (test).
- Restricciones que quedan. Mastermorphix: volteo de aristas y paridad de los centros = la de las esquinas (la de Jaap, cubevari.htm).
  Pyramorphix: **ninguna**; solo se rechazan piezas que no existen, repetidas o que faltan.
- Cifras. Mastermorphix: |G| del supercubo / 17.496 disposiciones que se ven resueltas = 5.062.877.383.753.728.000 = Wikipedia
  (8!·3⁴·12!·2¹⁰·4⁶/6⁴). Jaap da 136.697.689.361.350.656.000 = 27 veces más: cuenta como distintos los giros de los centros de cara
  (3⁷ en vez de 3⁴). Pyramorphix: 8!·3⁴/24 = 136.080, con el mismo reparto por número de giros que la tabla de Jaap (máximo 9, media 6,6337).

## El 2x2 por dentro
- Mismo estado `{ cp, co, ep, eo, ct }`, con las aristas y los centros quietos y sus piezas sin forma. Descartado un módulo aparte:
  pintar, «Colocar piezas», 2D y 3D son los mismos.
- Sin centros no hay marco: `normalizar` gira el puzzle hasta dejar DBL en su sitio. DBL es un centro de cara y su giro no se ve, así
  que hay tres formas: se toma la de clave menor, y la tabla sale de los tres resueltos (408.240 estados = 3 × 136.080).
- Scramble: la solución puede acabar con el puzzle sujetado de otra forma; sus giros se renombran a ese marco (sin eso no era exacto).

## Cerca del resuelto
- El reparto canónico de las aristas iguales puede dejar un estado a un giro del resuelto lejos de él para Kociemba. Solo si hay
  piezas iguales se prueban antes todas las secuencias de hasta 3 giros mirando el aspecto. No se aprovecha la libertad de repartir las
  iguales para acortar las demás soluciones (posible mejora).

# Sesión «cubos casi resueltos» (23/12/2026)
- **Mirror (OTR-3)**: la misma búsqueda corta que el 3x3 (ver `nxn-y-kociemba.md`), en `resolverCerca`. Vale para todos los que no tienen piezas
  iguales: con centros que se ven, solo acepta soluciones que también los dejen bien.
- **Fisher (OTR-2)**: la búsqueda corta parte de los 8 estados del mecanismo que se ven igual (volteos pares de las 4 aristas del
  medio). `canonico` elegía uno solo, y tras un F ese queda a 16 giros del resuelto.
- **Los volteos, solo cerca del resuelto.** Probados también en los mezclados, dentro de una única llamada a Kociemba y con el mismo
  presupuesto (100 scrambles): media 28,8 → 28,0 en el mismo tiempo, pero 25 de 100 salían más largas (hasta 13 giros). Con ocho veces más
  nodos, 26,8 en 354 ms (hoy ~60) y 21 más largas. La condición era no alargar ni frenar ningún mezclado: siguen idénticos.
- **Ghost**: con la forma de cubo, U y D se deshacen sin alinear antes (1 giro en vez de 3). Lo vio el test nuevo.
- Los scrambles no pasan por aquí: con la misma semilla salen iguales.

# Sesión «correcciones con los puzzles reales» (28/12/2026)
- **Pyramorphix**: en el de Óscar, el verde y el rojo van al revés que en el Mastermorphix. `shapeModTetraedro` recibe el orden de los
  colores; el Mastermorphix sigue igual. Lo demás del Pyramorphix, scramble incluido, comprobado por Óscar.
- **Mirror y Fisher**: medidas comprobadas por Óscar con los suyos.
- **Mastermorphix redondeado**: el habitual, y el de Óscar, tiene las esquinas romas. `cortes.redondeo` (3,5) y `shapemod-redondeo.js`: cuerpo
  Σ max(0, nᵢ·x/d)^3,5 ≤ 1 (el centro de cada cara no se mueve; las aristas entran un 18 % y las puntas un 27 %), con las aristas de color y los
  cortes en su sitio. **A ojo**, de la foto del de Meffert's en Wikimedia Commons («Master Pyramorphix solved.jpg»; Wikipedia lo llama
  «pillowed»); ninguna fuente leída da medidas, y las tiendas y twistypuzzles.com no dejaron leer sus páginas.
- Es **solo el dibujo 3D**: `G.formas` (caras planas) sigue decidiendo qué pieza es cada una, lo que se ve y la validación, así que
  estados, giros, soluciones, enlaces e índices de pintar no cambian. En 2D y en las miniaturas, caras planas: proyectadas, las curvas
  dejaban el contorno con ondas. 3.456 triángulos, ~70 ms la primera vista y ~3 ms las demás (Node). Test: se toca y se pinta cada pegatina.
- **Ghost Cube, quitado** (decisión de Óscar): sus medidas no son las reales (estaban ajustadas a una foto) y cuesta demasiado identificar
  las piezas para que el solver sirva. Con él se va lo que solo usaba él: capas desfasadas (`desfase`, `cuboInclinado`), los giros `A` / `A'`,
  `cubo` en el estado y la marca de la forma. Lo que se cuenta de él más arriba queda como historia; el código, en git (hasta `cddc4f8`).
  La fase de centros y su restricción se quedan (las usan Axis, Fisher, Windmill y Mastermorphix); sus tests, ahora con el Axis.
- **Enlaces antiguos**: `#/shapemods/ghost` abre Shape Mods, con o sin `?caso=…`. Un caso de un puzzle que no existe ya no se aplica al que
  se abre en su lugar (antes se le habría intentado aplicar al Mirror); vale para todas las secciones. Haberlo dejado como último puzzle, o con colores propios, no falla (test).

# Sesión «remates del repaso» (28/12/2026): Mastermorphix casi resuelto
- **Encuentro a mitad de camino sobre el aspecto**: una tabla con los 46.741 aspectos a cuatro giros o menos del resuelto y, desde el estado, tres giros
  más. Óptimo hasta 7. Subir a 4 o 5 la búsqueda de antes habría multiplicado por 13 cada giro el gasto, que un estado mezclado paga entero.
- **Tope de 3.501 nodos** (todos los de hasta tres giros), los mismos que gastaba antes un mezclado. Si no encuentra nada, sigue el solver de siempre: las
  soluciones de los mezclados y los scrambles no cambian.
- El **aspecto** es un número (suma de uno al azar fijo por hueco, clase de pieza y orientación visible), sin pasar por `canonico`. Dos podrían coincidir:
  toda solución se comprueba antes de darla.
- La tabla se hace en `inicializar`, con las de Kociemba. A 5 giros serían 622.000 aspectos y ~5 s: no compensa.
- A 8 giros o más vuelve a ~33 giros de media.

# Sesión «Puppet Cube V2» (29/12/2026): un 3x3 con siete esquinas agrandadas, oculto
Id `puppet-v2`, en `OCULTOS`: solo por su enlace (`#/shapemods/puppet-v2`). Publicarlo es mover su entrada a `REGISTRO` (y quitar los tests que dicen que está oculto).
- **Fuentes**: geometría y bloqueos, de Óscar (fotos y el suyo en la mano). Fabricante, MoYu (MeiLong), 2020. Diseñador **sin confirmar**: solo una tienda dice Guan Yang; la página lo cuenta así.
  Método, con palabras propias: V. Nardozza, «Solving Rubik's Cubes», viXra 2201.0038v3, sección 11. Los algoritmos de los consejos se buscaron y comprobaron en el modelo.
- **Bloqueos por sentido**: solo chocan las partes que sobresalen, a la altura de la capa del medio, durante el giro. Cada bloque ocupa casillas de un anillo de 16 y una tabla dice en qué
  arco choca cada pareja (holgura 0,06, supuesta). Coincide con un modelo aparte (cuadrados que giran de 2 en 2 grados) en 3.600 estados guardados (`tests/puppet-modelo.json`) y otros 3.000.
  El motor de bandaged no vale: allí un bloqueo no depende del sentido.
- **Tras `U F`**, D también queda con un solo sentido (igual que U: girar una capa o la contraria es lo mismo para los bloques). La lista de Óscar no la nombra; está en sus comprobaciones.
- **Notación**: `R2` es media vuelta horaria y `R2'`, antihoraria. Se escribe `R2` cuando valen las dos.
- **Posiciones**: 474.264 formas (de 7!·3⁶ = 3.674.160; máximo 21 giros) × 24·12!·2¹⁰ repartos de aristas y centros (Schreier–Sims) = 5,58·10¹⁸.
- **Solver**: caminos al cubo de menor a mayor (tabla exacta de formas) y, al acabar cada uno, una tabla de *lazos* (1,15 M secuencias de hasta 8 giros que vuelven al cubo, con 12 simetrías). Gana la suma más corta.
  Tablas: 15,7 MB y ~2,1 s en este PC (~8,4 s con CPU ×4, calculado). Presupuesto: 2 M de nodos para acortar; sin solución aún, sigue hasta dar con ella.
  - No funcionó: encadenar dos lazos (los cortos son casi todos de M, E y S, y lento). Sin el lazo vacío en la tabla, un caso a 6 giros tardaba 79 s.
  - **Con la forma cerca del cubo** (sobre todo, cubo ya formado y lo de dentro mezclado) los caminos se parecen y aciertan menos: hasta 100 M de nodos. Tras 4 M sin nada, se aleja cuatro giros
    y sigue desde ahí. Más larga (27,9 de media con el cubo formado, 35 la más larga vista), pero en 30 M de nodos como mucho.
- **Scramble**: forma y reparto sorteados por igual, nunca con forma de cubo, y la solución al revés.
- **Lo que no se ve**: con las esquinas puestas se cuentan los repartos que encajan (sin enumerarlos) y qué colores admite cada pegatina. Dos repartos distintos nunca se resuelven con los mismos giros, así que
  no hay solución que valga para todos: se lleva al usuario por el camino más corto hasta que asoma algo, y se pregunta (6,6 preguntas de media, 9 como mucho en 60 casos).
- **Vista separada**: genérica (`Geometria3D.separable`, `desplazar` y `encoger` en las caras). Las esquinas se alejan en diagonal unidas a su hueco por una varilla; lo tapado se dibuja más pequeño.
  Al reproducir se junta sola. En «Colocar piezas» se abre separada, y lo que se pregunta se marca en rosa sin apagar lo demás.
- **`colocarPiezas.guiado`** (esquinas, colores que se ven, «no lo veo»), también genérico: el puzzle dice qué falta y la app lo pide.

# Sesión «Puppet Cube V2, soluciones cómodas» (29/12/2026)
Óscar lo probó con el suyo: al girar una cara, las esquinas agrandadas arrastran a veces la capa del medio, y una solución que lo mezcla todo ya no vale. Prefiere una más larga que se pueda seguir. Sustituye a la anterior.
- **Dos fases** (`puppet-dentro.js`). 1, «Esquinas»: los giros justos hasta el cubo, solo con R L U D F B; si se arrastra algo, no importa. 2, «Aristas y centros»: los mínimos giros de cara y, a igualdad, los menos de M, E y S.
- **Elegir la fase 1**: en cada paso vale una capa o la contraria (misma forma, otro reparto dentro), así que hay miles de caminos igual de cortos. Se miran hasta 200.000 y se queda el que deja la fase 2 más corta: de 7,5 giros de cara a 5,1 de media.
- **Tabla de la fase 2**: entre dos caras, M, E y S solo corren tres anillos de cuatro aristas, y correrlos antes o después no cambia los giros de cara. Se guarda una clase de cada 64×64 (y eje, y espejo): 658.585 huellas, 2,1 MB, ~1 s, hasta 5 giros de cara; más allá se busca hacia delante.
  Los centros van aparte: se cuadran al final, eligiendo cómo se hacen los giros de M, E y S. Dos clases con la misma huella solo hacen mirar de más: nunca esconden una solución más corta.
- **Una sola capa fuera de su sitio cada vez**, y deshacerla después: **compensa**. Dejando deformarlo más hay unas 2 veces más posiciones a 5 giros de cara (762.433 frente a 368.579), y cada giro multiplica por ~18: el ahorro es de medio giro como mucho (estimado). A cambio, todo queda libre siempre y el cubo casi formado.
- **Mínimos**: los giros de cara de la fase 2 lo son entre los caminos con una sola capa fuera. Los de M, E y S, entre las soluciones que caben en 1,5 M de nodos.
- **La parada**: `resolver` devuelve `parada` y la app se para ahí, gira la vista hacia la esquina pequeña (lo de dentro solo se ve por sus tres caras) y pregunta si coincide. Al corregir, «Colocar piezas» se abre con las esquinas puestas y lo que se ve; se cambia lo que no sea igual. Lo tapado se da por no sabido en cuanto se cambia algo.
  Seguir reproduciendo sin contestar vale como un «sí».
- **Con las esquinas basta** para empezar (`basta` en `AnalisisGuiado`). Las preguntas tras la parada solo giran M, E y S.
- **No funcionó**: elegir qué capa girar para mirar por lo que más aclara, en vez de por lo que más enseña: las mismas preguntas (6,3) y más giros (3,6 frente a 2,1). Quedan casi las mismas que antes (6,4 frente a 6,6): hay seis aristas de las que se ve un solo lado y tres tapadas, y eso hay que preguntarlo.
- **Cerca del resuelto puede dar un rodeo**: tras `L' F' E` lo corto sería deshacer E primero, pero la fase 1 no usa M, E ni S: 13 giros. Es el precio de separar las fases, y se deja así (topes propios en `tests/cercanos.test.mjs`).
- **El buscador de antes** (`resolverMarco` y sus lazos) queda solo para los scrambles, que no cambian.

# Sesión «Publicar el Puppet» (31/12/2026)
- **Publicado**: Óscar lo probó con el suyo y lo da por bueno. Su entrada pasa de `OCULTOS` al final de Shape Mods en `REGISTRO`. El aviso de pruebas se va solo; el de sujetar la capa del medio se queda en la descripción.
- **`OCULTOS` se conserva, vacío**, con su aviso y sus tests, para otra vez.
