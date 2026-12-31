<!-- índice: Decisiones: cuboides y Super Floppy -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Noche 15 y Super Floppy. Texto movido sin cambios, en orden cronológico.

# Noche 15: Cuboids — 3x3x1, 3x3x2 y 2x2x3 (27/11/2026)

## Modelo: motor de cortes planos, no el NxN
`crearCuboide(a, b, c)` (`src/puzzles/cuboide*.js`) se construye sobre el motor geométrico (`carasDesdeVertices`,
planos de corte, `permDeGiro`), no sobre el modelo NxN. El NxN da por hecho un cubo: N capas en los tres ejes,
todas las capas giran 90° y las caras son N×N; adaptarlo habría sido tocar un modelo que usan seis puzzles. Con
los cortes planos, un cuboide es una caja (a·s × c·s × b·s) troceada por los planos entre capas y todo lo demás se
deduce: pegatinas, piezas (cubitos), qué capas existen y cuánto pueden girar (un giro de 90° de una capa de sección
no cuadrada ni siquiera es una permutación: `permDeGiro` lo rechaza), las rotaciones que conservan la forma y la red
2D (en cruz, la de `crearGeoPuzzle`). Los giros de capa los calcula `cuboide-geo.js` (no `crearGeoPuzzle`, que solo
gira semiespacios) para poder tener capas interiores (2U, 2R…) cuando lleguen el 2x2x4 o el 3x3x4.
- **Medidas**: a = ancho (x, R/L), b = fondo (z, F/B), c = alto (y, U/D). El 3x3x1 es (3, 3, 1), el 3x3x2
  (3, 3, 2) y el 2x2x3 (2, 2, 3): las caras cuadradas (las de la «dimensión distinta» en vertical) quedan arriba
  y abajo, como se sujetan y como los describe Jaap.
- **Comprobado, no supuesto** (`tests/cuboides.test.mjs`): 3x3x1 sin giros de U/D (una sola capa: girarla es girar
  el puzzle) y lados de 180°; 3x3x2 con U/D de 90° y lados de 180°; 2x2x3 con U, E y D de 90° y lados de 180°.
  Ningún giro de 90° en una capa de sección no cuadrada; cada media vuelta es una involución y cada cuarto de vuelta
  tiene orden 4. 8 rotaciones que conservan la forma en los tres (prisma de base cuadrada: y, x2, z2…). Sentido:
  U horario lleva a la fila de arriba de F los colores de R, como en el cubo.

## Notación: la de csTimer (y la de Jaap como alias)
Fuentes: el código de csTimer (`src/js/scramble/1x3x3.js`, tipo `133`: letras `R L F B` sin sufijo;
`megascramble.js`, tipo `233` «Domino/2x3x3»: `U U' U2`, `R2 L2`, `F2 B2`; `2x2x3.js`, tipo `223`: `U D` con
`2` o `'` y `R2 F2`) y Jaap's Puzzle Page (floppy.htm: `R L F B` son medias vueltas; domino.htm y cube223.htm: `U`,
`D` cuartos de vuelta con `2` y `'`, y los lados con la letra sola, que en esos puzzles siempre es media vuelta).
La wiki de speedsolving.com no se pudo leer (403). Hay dos escrituras de los lados de 180°: `R2` (csTimer en
Domino y Tower) y `R` (Jaap, y csTimer en el Floppy). **Elegida la de csTimer**: es la que sale en el temporizador
que usa la comunidad (los scrambles que el usuario reconocerá) y es la más explícita (`R2` no se confunde con un
cuarto de vuelta). Regla general, deducida de la geometría: si el puzzle tiene algún giro de 90°, las medias
vueltas llevan `2`; si no tiene ninguno (3x3x1), van sin él. Al leer se aceptan los alias (`R` = `R2` en el
3x3x2, `R2` = `R` en el 3x3x1, `R'`, `R2'`). Capas del medio de 3 capas: M, E, S (WCA); interiores: 2R… (SiGN).

**Colores**: el esquema del cubo de la app (U blanco, D amarillo, F verde, B azul, R rojo, L naranja) con las caras
cuadradas arriba y abajo. Las pegatinas de cada color son las de su cara (en un cuboide las caras no miden igual: el
3x3x2 tiene 9 blancas y 6 rojas).

## Métrica y giros de búsqueda
Cada giro cuenta 1 (`U`, `U2`, `R2`): la métrica de Jaap («face turn metric», HTM). El solver y los scrambles usan
**giros de búsqueda**: en cada eje todas las capas menos la del medio (n impar: los centros, fijos, son la
referencia) o menos la del lado negativo (n = 2). Resultado: 3x3x1 `R L F B`, 3x3x2 `U R2 L2 F2 B2`, 2x2x3
`U D R2 F2`: exactamente los conjuntos de csTimer. **Por qué no cambia la métrica**: las capas de un eje conmutan
y, con n = 2, `L2 = R2 · x2` y `D = U · y'`: un giro que falta es uno de búsqueda seguido de una rotación del
puzzle entero, que no cambia la posición. Así, la distancia en el grupo de búsqueda hasta «resuelto girado» es la
distancia con todos los giros exteriores (lo comprueba el oráculo del test: BFS sobre colores con los 10 giros
exteriores, también `L2`, `B2` y `D`). **Límite**: con n ≥ 4 par (2x2x4, 3x3x4) quitar una capa sí cambia la
métrica (la que falta equivale a varias); para esos habrá que buscar con todas las capas y normalizar la rotación.
Los objetivos del solver son el resuelto y sus rotaciones que están en el grupo: en el 3x3x2, `y = U D'` lo está
(4 objetivos); en el 3x3x1 y el 2x2x3, ninguna.

## Grupos, posiciones y restricciones (Schreier–Sims), frente a lo publicado
| | Grupo de búsqueda | Rotaciones dentro | Posiciones distinguibles | Jaap | Restricciones |
|---|---|---|---|---|---|
| 3x3x1 | 192 | 1 | **192** | 192 | 1 (paridad de esquinas = paridad de aristas volteadas) |
| 3x3x2 | 8!·8! = 1.625.702.400 | 4 (y) | **406.425.600** | 406.425.600 (3.251.404.800 con la orientación de los centros visible) | 0 |
| 2x2x3 | 8!·3! = 241.920 | 1 | **241.920** | 241.920 | 0 |

- **Cómo se demuestra**: rasgos ℤ₂ de un estado (paridad de la permutación de cada órbita de huecos y, en las
  órbitas en las que una pieza cabe de dos formas en su hueco, la paridad del número de volteadas); las
  combinaciones que ningún generador cambia son las restricciones (núcleo por eliminación de Gauss). El orden de
  Schreier–Sims coincide con el **previsto** (∏ órbitas de huecos (k! · formas^k) / 2^restricciones), así que no hay
  ninguna más. La orientación de cada pieza en cada hueco sale de la órbita de su tupla de pegatinas: en los tres,
  las esquinas solo caben de una forma en cada hueco (en el 3x3x1 eso hace que una esquina vaya «boca abajo» según
  el hueco); en el 2x2x3 las aristas del medio tampoco se pueden voltear; en el 3x3x1 las aristas se voltean pero
  nunca salen de su lado.
- **3x3x1**: Jaap escribe «24·4! = 384 … /2 = 192»; ese 24 es 2⁴ (4 aristas que se voltean): 2⁴·4!/2 = 192. Con
  todos los giros y las 8 rotaciones, 1.536 estados de colores = 192 · 8 (ninguna rotación está en el grupo).
- **3x3x2, la diferencia con 3.251.404.800**: Jaap da las dos cifras. 406.425.600 = 8!·8!/4 son las posiciones con
  los centros lisos (la app pinta colores: un centro no tiene orientación visible); ×8 cuenta las orientaciones de
  los dos centros cuando son dibujos (el dominó con puntos). Wikipedia da 406.425.600. No hay error: cuentan cosas
  distintas. (Casualidad: el grupo de todos los giros exteriores con las rotaciones mide 3.251.404.800 = 8!·8!·2,
  pero es otra cosa: incluye dar la vuelta al puzzle.)
- **2x2x3**: Jaap toma una pieza del medio como referencia: 8!·3!. Con todos los giros exteriores el grupo tiene
  967.680 = 4 · 241.920 (contiene x2, y2, z2) y con las rotaciones, 1.935.360 = 8 · 241.920.

## Número de Dios y solver óptimo
- **3x3x1 y 2x2x3: BFS completo** (una tabla exacta: 26.880 índices / 192 estados y 241.920 / 241.920; 1 ms y
  ~55 ms en Node). La distribución coincide **exactamente** con la de Jaap: 3x3x1 1, 4, 10, 24, 53, 64, 31, 4, 1
  (Dios 8, media 4,4271); 2x2x3 1, 8, 35, 157, 678, 2.527, 7.442, 17.088, 31.568, 44.704, 47.216, 49.792, 29.024,
  11.104, 576 (Dios 14, media 9,7372). Resolver = IDA* sobre la tabla exacta (no se desvía: solo sigue giros que
  bajan la distancia).
- **3x3x2: IDA* con dos bases de patrones** (esquinas + 2 aristas y aristas + 2 esquinas, 2.257.920 entradas cada
  una, llenas desde los 4 objetivos; ~1,1 s en Node, ~1,5 s en el Worker de Chromium). Heurística = máximo
  (admisible) y poda de ejes (dos giros seguidos del mismo eje solo en orden creciente de capa; las capas de un eje
  conmutan): la solución es óptima. Medido con 200 estados: 1,2 ms y ~5.900 nodos por solución. Con 3 piezas
  (13,5 M entradas) las tablas tardan ~10 s para ahorrar 0,4 ms por solución; con 1 pieza, 133 ms pero 3,8 ms y
  32.000 nodos por solución: se eligen 2. El BFS completo de las 406.425.600 posiciones no cabe en el navegador (un
  byte por posición) pero sí en Node: `scripts/bfs-cuboide.mjs` reproduce la distribución de Jaap y el número de
  Dios, 18 (cifras en ESTADO.md).
- El tamaño de las tablas lo decide `crearSolverCuboide` solo (tabla exacta si el producto de las coordenadas
  completas ≤ 30 M; si no, una base por órbita más las piezas de otra que quepan en 3 M), para que un cuboide nuevo
  sea una línea en el registro (con el límite de n ≥ 4 de arriba).
- **Coordenadas**: dónde está la pegatina de referencia de cada pieza (variaciones de k de r posiciones). La
  referencia es la pegatina U/D de la pieza si la tiene (luego F/B, luego R/L): así recorre pocas casillas (8 en
  las esquinas). Al construir se comprueba que esa posición determina la colocación entera.

## Validador y orientación libre
Como en el Skewb: se prueban los reetiquetados de colores de las 8 rotaciones que conservan la forma y el estado es
válido si en uno está en el grupo de búsqueda (pertenencia con la cadena de Schreier–Sims). Si en ninguno, se dan
los mensajes del reetiquetado con menos errores (primero los de piezas; luego las restricciones). Mensajes: número
de pegatinas de cada color, pieza que no existe (color repetido u opuesto), repetida o que falta, especular, pieza
fuera de su órbita («La arista … no puede estar en F: en el 3x3x1 Floppy esa pieza nunca sale de su sitio (R)»),
orientación («La esquina … en UFR está girada: en esa posición su pegatina blanca tiene que estar en la cara U») y
paridad («la permutación de las esquinas es impar y hay 0 aristas volteadas…»). El solver vuelve a validar.

## Scramble de estado aleatorio
Elemento uniforme del grupo (`cadena.aleatorio`, Schreier–Sims), su solución óptima y la inversa. La solución
puede acabar en una rotación ρ del grupo (3x3x2): entonces el scramble deja ρ⁻¹·s, que es s visto con el puzzle
girado (mismos colores tras reetiquetar con esa rotación). El test lo comprueba estado a estado («exacto») y
compara la distancia de los scrambles con la distribución exacta (variación total). Solo se descarta el resuelto
(distancia 0); en el 3x3x1, un 2 % de los scrambles son de un giro (4 de 192 posiciones), como en cualquier scramble
de estado aleatorio sin longitud mínima.

## Colocar piezas
`colocarPiezas.generadores` = un giro de cada capa exterior **y las rotaciones** (`x2`, `y`, `z2`): así las órbitas
de las tuplas admiten el puzzle sujetado de cualquier forma (sin ellas, en el 3x3x1 una esquina con el blanco arriba
en un hueco «de boca abajo» no se podría colocar aunque el puzzle solo esté girado). El validador decide la
orientación.

## Interfaz
`main.js` tenía «WCA Puzzles» escrito en el selector, la ruta y el puzzle guardado. Se ha generalizado a las
**secciones de catálogo** (`CATALOGOS = ['wca', 'cuboids']` en `secciones.js`): el selector muestra los puzzles del
registro con la `categoria` de la sección y sus anunciados (`PUZZLES_PRONTO`: 2x2x4, 3x3x4, 3x3x5); la ruta es
`#/<sección>/<id>`; el último puzzle elegido se guarda por sección (`cubo-solver:puzzle` en WCA, como siempre;
`cubo-solver:puzzle:cuboids`). Es el único cambio de `main.js`, y hacía falta porque la sección de catálogo era una
sola; WCA Puzzles se comporta igual (sus tests no cambian salvo la portada: una tarjeta disponible más y una
bloqueada menos).

## Lo que no funcionó / encontrado
- `crearModeloPiezas` (orientación = desplazamiento cíclico) no sirve: en el 3x3x1, R invierte el orden de las
  pegatinas U, R, D de la arista (no es un desplazamiento). Modelo propio: la posición de la pegatina de referencia.
- Pegatinas de una pieza ordenadas por el índice de cara (U, R, F, D…): la referencia de una esquina de abajo era su
  pegatina R, que recorre 24 casillas → coordenadas de 24!/16!. Con U/D primero, 8.
- Bajar por la tabla exacta eligiendo siempre el primer giro que baja la distancia se puede atascar con la poda de
  ejes; IDA* sobre la misma tabla hace lo mismo y retrocede si hace falta.
- `HUELLAS=actualizar` reescribe también las secuencias de los puzzles de antes (Square-1, FTO): se restauraron
  las guardadas y se añadieron solo las de los cuboides.
- **`scripts/comprobar-colocar.py` (noche 14) nunca probó el tema claro**: guardaba `light`/`dark` en
  `cubo-solver:tema`, pero la app solo entiende `claro`/`oscuro` y se quedaba en oscuro (las capturas «light» eran
  oscuras). Corregido, con una comprobación de `data-theme`; repetido para WCA 3x3 y Bandaged 3x3 (ESTADO.md).

# Sesión: carga con caché de la portada + Super Floppy (15/12/2026)

## Super Floppy: qué es (fuentes)
- **Fuente principal**: Jaap Scherphuis, «The Super 3x3x1 / The Super Floppy» (https://www.jaapsch.net/puzzles/floppy2.htm).
  Un Floppy (3x3x1, de Katsuhiko Okamoto) que además admite cuartos de vuelta: las esquinas pasan a sitios encima y
  debajo de las aristas y el puzzle cambia de forma. 4 esquinas por 12 sitios; las 4 aristas no cambian de sitio pero
  tienen 4 orientaciones. **Versión oficial**: «an internal mechanism that blocks you from twisting a side consisting of
  only an edge piece without any corners»; la imitación no lo tiene (y es más fácil). Se modela la oficial.
  Ruwix (https://ruwix.com/twisty-puzzles/super-floppy-cube/; antes «Scramble Cube») da también 3.041.280 posiciones.
- **Notación**: la de Jaap (R, L, F, B; `'` y `2`), con R = cuarto de vuelta horario mirando la cara R (como en el
  3x3: la esquina RF sube). Métrica de las soluciones: giros de cara (R2 cuenta 1), la de la tabla principal de Jaap.
- **Cifras**: Jaap da 12·11·10·9·4⁴ = 3.041.280 posiciones, todas alcanzables (en la página la fórmula sale como
  «·44»: es 4⁴ perdido el superíndice), número de Dios 15 en giros de cara (media 9,8558) y 17 contando R2 como dos;
  la imitación, 13. **El BFS completo da exactamente la misma distribución** (1, 12, 90, 536, 2341, 9616, 38855, 129156,
  344505, 665560, 816480, 637848, 308120, 81568, 6016, 576), y la media 9,8558: lo comprueba un test.

## Super Floppy: modelo y decisiones
- **Modelo propio, no `crearCuboide`**: el modelo de los cuboides supone una caja fija troceada por planos; aquí la forma
  cambia (como en el Square-1). Estado = colores por «cara de casilla» (17 casillas × 6 caras, −1 sin pegatina): cada
  giro es una permutación fija, y la vista 3D, el reproductor y las huellas funcionan como con cualquier puzzle de
  pegatinas. El Floppy normal y los demás cuboides no se tocan (mismas huellas, mismos scrambles).
- **La orientación de una esquina depende solo de su sitio**: no se supone; al construir se recorre el grafo de sitios con
  cada esquina sola y se comprueba que llega a los 12 con unos colores únicos (si no, lanza). Por eso el estado compacto
  es (sitio de cada esquina, orientación de cada arista) y el BFS cabe en 5,3 MB (un byte por índice de 12⁴·256).
- **Bloqueo**: un lado se puede girar si alguno de sus 4 sitios de esquina está ocupado. El giro inverso de uno legal es
  legal (las esquinas de la capa siguen en ella), así que el grafo es no dirigido y la tabla del BFS da soluciones óptimas.
- **BFS en `inicializar()`** (Worker): ~1,8 s en un portátil (descifrar cada estado una vez y no doce: 2,5 → 1,8 s).
- **Pintar y «Colocar piezas», pendientes**: la forma cambia con los giros y hay pegatinas tapadas (la cara U de una arista
  girada 90° puede quedar contra una esquina), así que el editor de pegatinas no basta. Se desactivan con `avisoPintar` y
  el estado se introduce cargando la mezcla. El validador sí está (lo usan el solver y los estados cargados).
- **Vista 3D**: cada pieza es un cubo con sus seis caras (plástico = `sinPegatina`), con medio lado 0,485 para que las caras
  de dos piezas que se tocan no coincidan: así el número de pegatinas no cambia con la forma (lo exige la animación) y al
  girar se ve el plástico de dentro. Primero se quitaron las caras internas: el número de pegatinas cambiaba en cada giro
  y la comprobación de la animación fallaba (descartado).
- **2D**: vista desde arriba y desde abajo (como el Square-1); la pieza que sobresale, con borde grueso y ▲/▼.

# Noche 19: Super Floppy con pintar y «Colocar piezas»; Clover Cube sin jumbling (16/12/2026)

## Super Floppy: pintar y «Colocar piezas»
- **Huecos que no son de ninguna pieza** (`colocarPiezas.sitios`, nuevo en `src/core/colocar.js`): los huecos salen de
  donde está cada pieza en el estado resuelto, pero en el Super Floppy una esquina puede estar en 12 sitios y en el
  resuelto solo ocupa 4. `sitios` es un estado con todas las caras que alguna vez llevan pegatina; las pegatinas de un
  sitio sin pieza en el resuelto forman huecos extra (agrupadas por la `pieza` de `vista3D(sitios)`). El modelo pasa a
  tener `nHuecos` ≥ número de piezas; la sesión da «completo» cuando cada pieza tiene hueco (sobran huecos vacíos) y
  `autoRellenar` no coloca la última pieza de un tipo si quedan varios huecos de ese tipo libres. Sin `sitios`, todo igual.
- **El adaptador** (`ADAPTADOR` en `super-floppy.js`): el editor usa una «vista de colocar» con los 17 sitios dibujados
  (2D y 3D), y `desdeColocar` es la identidad: el estado de pegatinas del puzzle ya cubre todos los sitios.
- **2D**: por casilla, el cuadrado grande es la cara de arriba, el pequeño de dentro la de abajo y las tiras los lados;
  tres capas (encima, plano, debajo). Todas las pegatinas dibujadas se pueden tocar; los sitios vacíos, en discontinuo.
- **Pintar**: las pegatinas editables son las de los sitios ocupados del estado que se edita; el validador de siempre
  rechaza un color mal puesto con un mensaje por restricción. Descartado pintar sobre los 17 sitios: una esquina «pintada»
  en un sitio vacío no se puede comprobar de una forma clara para el usuario; eso lo hace «Colocar piezas».

# Sesión «cuboides 2x2x4, 3x3x4 y 3x3x5» (22/12/2026)

**Versión modelada**: la que no cambia de forma (capas horizontales 90°/180°, laterales solo 180°). El 2x2x4 y el 3x3x5
físicos «fully functional» sí pueden girar los lados 90° (mrob.com, ruwix): eso no está, ni el scramble «335» de csTimer.

**Cifras** (Schreier–Sims; `previsto` = `orden`, así que no hay más restricciones que las encontradas):

| | Grupo | Posiciones a la vista | Publicada |
|---|---|---|---|
| 2x2x4 | 8!² = 1.625.702.400 | /8 rotaciones = 203.212.800 | no (Jaap no tiene página) |
| 3x3x4 | 8!⁴/2 | 8!⁴/(4·2⁴) = 41.295.442.083.840.000 | Jaap (cube334.htm), igual |
| 3x3x5 | 8!⁴·4!/4 | 8!⁴·4!/32 = 1.982.181.220.024.320.000 | no |

mrob.com da para el 3x3x4 una cifra 8 veces menor: supone un vínculo de paridad que no existe. Restricciones: 2x2x4,
ninguna; 3x3x4, una que no se ve (la compensan dos centros iguales); 3x3x5, una que se ve (esquinas + aristas de las tapas +
aristas del medio = par) y otra que no.

**Piezas iguales**: las aristas laterales con los mismos colores sí se distinguen (por cómo quedan los colores en cada
hueco, como las wings del 4x4); los dos centros de cada lado, no. Las elige la app dentro de `identificar`, sin opción
`elegirIguales`: el estado son colores, así que no hay identidades que respetar.

**Giros de búsqueda**: con 4 capas, las cuatro. Quitar D obligaría a escribirla con tres giros. **Notación**: `2U`, `2D` = solo
esa capa (SiGN); Jaap las llama u y d.

**2x2x4, óptimo** (el prompt preveía que no se podría: con 203 M de posiciones sí). BFS completo fuera de línea, repetido con
otra implementación: **número de Dios 20, media 13,987** (cada giro de una capa cuenta 1). Distribución de 0 a 20: 1, 14,
95, 571, 3900, 20553, 93134, 358850, 1109246, 2974164, 6778592, 12807920, 21350864, 30680256, 38587408, 39413408, 29902776,
14745928, 4000992, 376448, 7680. En la app, tabla de distancias hasta 13 (12,9 MB) y búsqueda desde más lejos.
Descartado: bases de patrones (esquinas + 3 o 4 aristas), con segundos o minutos en las posiciones a 18 o más.

**3x3x4 y 3x3x5, dos fases** (1: llegar al subgrupo de las medias vueltas; 2: resolver con ellas). El prototipo genérico
(tablas de 4,8 s, 21–23 giros) se quitó al tener cada uno su versión mejor; `cuboide-fases.js` guarda solo las coordenadas.
- 3x3x4: fase 2 entera tabulada (12.939.264 casillas por simetría), 4 M de nodos, 18 MB, ~20,3 giros.
- 3x3x5: tabla de fase 1 de 1,9 MB usada dos veces (girar U/D hace con las tapas lo que 2U/2D con las capas 2 y 4), 5,2 MB,
  2 M de nodos, ~22,5 giros.
- Descartado: buscar también desde la posición inversa (los centros iguales quedan en el lado malo; no medido). En el
  3x3x5, usar 3U, M2 y S2 como giros del solver: 21,55 frente a 22,28 giros, pero parte del ahorro es contar M2 como
  uno, y los scrambles tendrían giros centrales, a diferencia de los otros cuboides.

**Revisión independiente** (modelo propio de cubitos con matrices): sin giros ilegales, estados mal juzgados ni soluciones
fallidas; el BFS del 2x2x4 repite la distribución. Arreglado: en el 3x3x5 hay tres piezas con los mismos colores (dos
laterales y la del medio) y el rechazo decía «al revés» de piezas intactas (error nuevo `reparto`: «hay N … y solo puede
haber M»); cabecera y consejo que prometían «solución óptima» o «muy pocos estados» para todos; faltaba un test de
uniformidad de los scrambles; un test de pieza inexistente que solo miraba la longitud; mensaje con presupuesto agotado.
Descartado: nada de lo que señaló.

**Comprobado por Óscar el 28/12/2026** (2x2x4, 3x3x4 y 3x3x5, y el Super Floppy de imitación): colores (esquema del cubo, blanco arriba y verde delante), sentido de `2U` y `2D`
(2D, horario visto desde abajo) y que los laterales de esa marca solo giren 180° o el usuario no los gire 90°.

# Sesión «mantenimiento: pendientes pequeños» (22/12/2026)

## Scramble del 3x3x1: como poco, 3 giros
- **Problema**: el Floppy tiene 192 posiciones y el scramble es un estado uniforme: 4 de 191 (2,1 %) están a 1 giro y 10
  (5,2 %) a 2.
- **Decisión: mínimo 3** (`distanciaMinima` de `crearCuboide`, solo en el 3x3x1). Un giro o dos se deshacen a ojo, sin
  resolver nada. Con 3 se descartan 14 de 191 estados (7,3 %); con 4 serían 38 (19,9 %), demasiado en un puzzle con número
  de Dios 8. La WCA hace lo mismo con el 2x2 (scrambles de 4 giros o más).
- **Sin sesgo entre los demás**: si el estado sale demasiado cerca se saca otro. Los 177 que quedan siguen siendo
  equiprobables (χ² con 20.000 semillas en `tests/cuboides.test.mjs`). Media: 4,45 → 4,67 giros.
- Los demás cuboides no cambian: en el 2x2x3 lo cercano ya es raro (43 de 241.919 a menos de 3 giros).

## Super Floppy de imitación (`superfloppy-imitacion`)
- **Qué es**: lo dice Jaap (floppy2.htm): la imitación no tiene el mecanismo que bloquea un lado sin esquinas, así que una
  arista suelta gira sola. Mismas piezas, colores, notación y posiciones; solo cambian los giros posibles en cada forma.
- **Modelo**: `crearSuperFloppy({ id, nombre, bloqueo })` en `super-floppy.js`. El oficial es el mismo de antes (mismas
  huellas y misma tabla). Entrada propia en el registro, con enlace propio, y no un interruptor: scrambles, soluciones y
  estados guardados son de uno u otro.
- **Cifras**: el BFS completo da exactamente la tabla de Jaap para la imitación (1, 12, 90, 584, 3301, 15536, 64935, 226464,
  602629, 1027956, 861916, 230224, 7600, 32): 3.041.280 posiciones, número de Dios 13, media 9,0040.
- **Ojo con el físico**: un scramble de la imitación puede no poder hacerse en el oficial (lado bloqueado); al revés, siempre.

# Sesión «no perder lo pintado, y tests que faltan» (23/12/2026)
- **El 3x3x2 y el 2x2x4 parecen sesgados si se miran los colores por hueco** (15,8 y 19,9 desviaciones en χ²): es solo cómo queda sujeto el
  puzzle, que el scramble deja con los colores de una de sus rotaciones. Con un giro entero al azar, 40.000 scrambles dan 3,0 y 2,2
  desviaciones. `tests/azar.test.mjs` lo hace así.

# Sesión «repaso de lo nuevo» (28/12/2026)
- **Los giros con ' son −90°, no 270°** en el modelo 3D de los cuboides y del Super Floppy: el resultado es el mismo y la animación va por el camino
  corto. `tests/vista3d.test.mjs` recorre todos los puzzles: ningún giro anima más de 180° y acaba en el estado del modelo.

# Sesión «Publicar el Puppet» (31/12/2026)
- **«Super Floppy (imitación)» se llama «Super Floppy V2»** en todo lo que se ve. El id `superfloppy-imitacion` y su ruta no cambian: los usan los enlaces y lo guardado en el navegador. «La imitación» queda solo en comentarios y aquí, porque así la llama Jaap.
