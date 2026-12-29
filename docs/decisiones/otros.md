<!-- índice: Decisiones: Kilominx (sección Otros) -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Puzzles de la sección Otros, salvo el Clover (clover.md).

# Sesión «Kilominx» (23/12/2026)

## Fuentes
- **Posiciones**: 19!·3¹⁸/2 = **23.563.902.142.421.896.679.424.000** ≈ 2,36·10²⁵. Jaap's Puzzle Page la da para el Impossiball
  (`jaapsch.net/puzzles/impossi.htm`), que «is equivalent to a megaminx with only corners and no edges or centres»; Wikipedia
  (Impossiball) da la misma y dice que equivale al Kilominx. Jaap no tiene página del Kilominx.
- **Notación y scramble**: csTimer (`src/js/solver/megaminx.js`, `solveKlmCubie`; tipo `klmso`) mezcla con un estado aleatorio y
  lo escribe con las 12 caras U, R, F, L, BL, BR, DR, DL, DBL, B, DBR, D y los sufijos «», 2, 2', ': los mismos nombres que ya
  usaban las soluciones del Megaminx. No es puzzle de la WCA: no hay formato oficial (Pochmann es solo del Megaminx).
- No se pudieron leer el README de `kilosolver` (404) ni la wiki de speedsolving (403).

## Modelo
- Del Megaminx salen el dodecaedro, los nombres y colores de las caras y la red. `megaminx-geo.js` solo exporta algo más (`caras`).
- **Pegatinas**: cinco cometas por cara, hechas a mano (centro, dos medios de arista y vértice). Dos cometas vecinas no las separa
  ningún plano (el corte real es curvo), así que no salen de `construirPegatinas`: `crearGeoPuzzle` acepta ahora `pegatinas` ya hechas.
- Un test compara cada uno de los 48 giros, y secuencias de 40, con las esquinas del Megaminx.

## Orientación del puzzle entero
- Sin centros, nada dice qué cara es cuál: un estado son 60. **Se cuenta y se compara respecto a la esquina
  blanco-verde oscuro-rojo** (`respectoAEsquina` la lleva a U-F-R). Schreier–Sims: los giros dan 20!/2·3¹⁹ y las 60 rotaciones
  están dentro del grupo (no lo agrandan); entre 60, la cifra de Jaap.
- Por eso **se puede pintar en cualquier orientación sin reetiquetar nada**: las rotaciones son pares y no cambian la suma de giros,
  así que las dos restricciones (paridad y giro) se comprueban tal cual. «Resuelto» = cada cara de un color.
- Las 12 caras se pueden girar (no se fija una esquina quitando tres): las soluciones usan la notación de siempre y pueden acabar en
  otra orientación.
- **El scramble no es la solución al revés sin más**: si la solución acaba girada, su inversa desde el resuelto da el estado con los
  colores renombrados, no el elegido, y el reparto deja de ser uniforme. Se renombran las caras según cómo acaba. Lo encontró el
  test «exactos», con la primera versión.

## Solver (`kilominx-solver.js`)
- Tres fases, la misma división que csTimer: (1) las cinco esquinas de una cara, (2) cinco más con las seis caras que no la tocan,
  (3) las diez últimas con ⟨U, F, R⟩ (grupo completo, 10!/2·3⁹).
- **Tablas** (16 MB): fase 1, cuatro esquinas seguidas de una cara respecto a la primera (60³; vale para las 12 caras y sus cinco
  giros); fase 2, dos patrones de cuatro esquinas (45⁴ cada uno); fase 3, un patrón de cinco (7,3 M) que se consulta tres veces,
  girado 120° alrededor de U-F-R: entre las tres, las diez esquinas.
- **Combinar**: hasta 4.000 soluciones de la fase 1 (12 caras), 60.000 de la 2 (cada cara, en sus cinco giros) y la fase 3 por
  longitud total, en todas a la vez: la primera que sale es la más corta de esas combinaciones. No es óptimo.
- **Búsqueda directa** antes (IDA* con las 12 caras, 60.000 nodos): los estados a pocos giros salen con su solución más corta.
- Todo en nodos; si se acaban, siempre se termina la combinación más prometedora.
- Presupuesto elegido (60 estados): 1.500/6.000 → 20,95 giros y 109 ms; **4.000/60.000 → 20,63 y 241 ms**; 10.000/100.000 →
  20,55 y 509 ms (no compensa).

## Supuestos (lo que falta por mirar, en `docs/comprobar-con-fisicos.md`)
- Colores: los del Megaminx de Óscar (corregidos el 28/12/2026: `wca-otros.md`, al final). Otras marcas pueden cambiarlos (se pueden personalizar, pero no el orden de las piezas).

# Sesión «Mixup Cube 3x3x3» (24/12/2026)

Un 3x3 cuyas capas M, E y S también se paran a 45°. `#/otros/mixup`; `mixup-geo.js`, `mixup-solver.js`, `mixup.js`. Óscar no lo tiene
físico y decidió publicarlo sin beta ni avisos en la web; lo que se dedujo se comprobó después con vídeos (al final).

## Fuentes
- [twistypuzzles, pkey 1507](https://twistypuzzles.com/app/museum/museum_showitem.php?pkey=1507): autores, fechas y las dos cifras de posiciones.
- [wikiwiki.jp/rubik, Mixup 3x3x3](https://wikiwiki.jp/rubik/Mixup%203x3x3): notación y algoritmos con diagrama.
- Patente [SU1191088A1](https://patents.google.com/patent/SU1191088A1/ru) (solicitud 3626736, 22/7/1983; publicada el 15/11/1985): «giros en ángulos
  múltiplos de 45°» y contacto entre capas inclinado. Firman Serguéi Dmítrievich Makárov y Dmitri Makárovich Makárov; la web da el
  crédito a Sergey Makarov (como twistypuzzles) y a Oskar van Deventer (2009, por su cuenta). WitEden lo fabricó en serie desde 2013.
- [ruwix](https://ruwix.com/simulators/mixup-cube/) y [mbrown1413/Mixup-Cube-Solver](https://github.com/mbrown1413/Mixup-Cube-Solver): sentidos de M, E y S, y si hay bloqueos.

## Geometría: 18 huecos iguales y ningún giro bloqueado
- **Corte a tan(22,5°) = 0,414** (medio lado 1). Ninguna fuente da la medida: es una deducción. Es el único corte en el que el alero de una
  arista, (1 − t)/√2, mide lo mismo que medio centro, t: con otro (1/3, 1/2) una pieza en el hueco ajeno atraviesa un corte (test).
- **No hay bloqueos.** El espacio común a todas las piezas en un hueco (una pirámide hacia dentro y una columna de lado 2t) queda a un lado
  de los seis cortes en los 18 huecos, también con aristas cruzadas. ruwix dice que «una pieza inclinada atravesada en un corte bloquea
  la capa»; en contra, el programa de mbrown1413 no tiene bloqueos y los algoritmos de wikiwiki giran caras con centros en huecos de
  arista y con aristas cruzadas. Óscar lo ha visto en vídeos de uno real (28/12/2026): no se bloquea.
- Las caras de fuera giran solo a 90°: a 45°, las esquinas no caen en ningún hueco.
- Por tanto, **es un grupo**.

## Número de posiciones
- Schreier–Sims: 8!·3⁷·18!·4¹⁸/2. Entre las 24 maneras de sujetarlo, **808 255 992 612 650 482 991 250 800 640 000** (8,08·10³²), exactamente la
  cifra de twistypuzzles con todas las piezas distinguibles.
- Como se ve (el giro de un centro no se nota): 8!·3⁷·18!·4¹²/24 = **394 656 246 392 895 743 648 071 680 000** (3,95·10²⁹), su otra cifra. La
  restricción de paridad (÷2) relaciona las esquinas con los giros de las piezas y la absorben los centros: a la vista, lo único
  imposible es una esquina girada. Una arista volteada o dos piezas cambiadas son posibles.

## Notación
- «/» = 45° y «//» = 135° tras el giro, como wikiwiki. En inglés es más corriente m, e, s para 45° (ruwix, foro de twistypuzzles), pero en
  esta web las minúsculas se confundirían con los giros anchos, y no hay forma corta para 135°.
- M como L, E como D y S como F: wikiwiki no lo dice; ruwix y mbrown1413, sí, y con ese sentido coinciden sus algoritmos.
- wikiwiki escribe M'/ y E/' para lo mismo. Se leen las dos y se guarda M/'.

## Contraste con los algoritmos de wikiwiki
- Coinciden: `E/ R2 E/'` (centros F y R), `E'/ M' U2 M E/ M' U2 M` (solo la arista FR), `M'/ U' R U R' M/` y los tres de aristas cruzadas (FL; FL y BR; las cuatro
  del ecuador).
- `(R U' R' E'/ R U R' E'/)x5` cambia UF y FR, como su diagrama, **pero deja la capa E a 45°**: hace falta un E/ más, que la página no escribe.

## Estado y solver
- **96 facetas**: cuatro por hueco (una por cada giro de la pieza en él) y tres por esquina. Las aristas llevan una marca en las dos que no son
  pegatinas. Las 54 primeras son las pegatinas del 3x3, así que con forma de cubo se reutilizan su dibujo, su validador y su solver.
- **Fase 1, la forma**: IDA* con la distancia exacta a la forma de cubo de las 76 millones de formas, guardada por simetría (471 clases ×
  4.096 = 1,9 MB). La mayor distancia es 9. No se para en el primer cubo, sino en uno que un 3x3 sabe resolver (1 de cada 120): así
  las paridades no necesitan algoritmos aparte.
- **Lo que no funcionó**: esperar siempre a que esa búsqueda encuentre uno. Con forma de cubo y una arista volteada la distancia vale 0, no
  poda nada y no acababa. Ahora el tope de nodos es estricto (1,5 millones; con 400.000 alguna solución pasaba de 30 giros) y, si se agota, se arregla la clase del cubo (orden de los centros, volteo
  y paridad: 2.880) con una tabla de secuencias cortas. La mitad de las clases necesita un número impar de giros de 45°, y un BFS de
  encuentro no encuentra ninguna así de menos de 9 giros.
- Con forma de cubo se prueba también el arreglo directo: una arista volteada suelta son 8 giros, los de wikiwiki (sin eso salían 21).
- **La tabla de formas** se calcula con el paso de cada (clase, giro) guardado como permutación de bits y XOR: 1,0 → 0,5 s, la misma tabla.
- **Tiempo de las tablas con CPU ×4** (sin Worker, porque el freno de Chromium no le llega): ~10 s, de los que ~2 son del Mixup; el resto son las de
  Kociemba, que el 3x3 ya necesitaba (medido igual, el 3x3 solo: ~13 s; la medida tiene bastante ruido).
- **Fase 2**: el 3x3 (Kociemba) con hasta 8 candidatos, 3.000 nodos cada uno, y se queda la más corta tras juntar giros y quitar los del cubo entero.
  Con 1 candidato, 29,0 giros; con 6, 27,9; con 12, 27,4; con 30, 27,0 (y el triple de tiempo).
- **Cerca del resuelto**, la óptima (`busqueda-corta.js`, hasta 4 giros).
- **Scramble**: estado al azar exacto, todos con la misma probabilidad menos los que tienen forma de cubo (1 de 76 millones: se sortea otro). La solución al
  revés, con las capas renombradas según cómo acaba girado el cubo (como en el Kilominx).

## Comprobado con vídeos de uno de verdad (Óscar, 28/12/2026): sin bloqueos, la forma y los colores
1. Que ninguna capa se bloquee con las piezas en huecos ajenos o cruzadas.
2. El ancho de los centros (el 41,4 % del lado de la cara) y que centros y aristas sobresalgan como en la vista 3D.
3. Los colores (los del 3x3 de la WCA; el de WitEden puede traer otros).

# Sesión «repaso de lo nuevo» (28/12/2026)
- **Mixup, una arista volteada suelta: 8 giros sea cual sea**. La tabla guarda un arreglo por clase, y voltea una arista concreta (la FR); con las otras
  once salían de 10 a 22. Con forma de cubo se prueba ese arreglo desde las 48 simetrías y pasan al 3x3 los cuatro que dejan menos pegatinas fuera de su cara.

# Sesión «Time Machine» (29/12/2026)
Un 2x2 con un dial de 12 sectores en cada cara, de Li Chung Man (SmaZ). Se hace la versión **sin números**.

## Fuentes y qué confirma cada una
- **TwistyPuzzles, pkey=2354** (por archive.org): «A 2x2x2 with 6 rings with 12 segments each», de Li Chung Man, en serie por LeFun. Año **2009** (primero «Pipe Connector»);
  la colección de Jim Storer (archive.org) dice «Designed by Li Chung Man, sold by SMAZ, 2012»: 2009 es el diseño y 2012 la venta.
- **Que no se bloquea**: pkey=1864, «has 12 segments per circle and therefore does not behave bandaged».
- **Colores**: Storer, «yellow opposite white, blue opposite green, red opposite orange»; en las fotos de TheCubicle, el mismo reparto que un 3x3 de la WCA.
- **Cortes**: en esas fotos, dos de los 12 cortes de cada dial coinciden con la cruz del 2x2 y el disco del centro es de las cuatro esquinas.
- **Notación de los diales** (wikiwiki.jp, «Time Machine 2012»): letra minúscula de la cara, número de sectores y apóstrofo. **La página no se pudo abrir** (rechaza la
  lectura automática): sale de los extractos del buscador.
- **Deducido, sin fuente**: el ancho del dial (de 0,5 a 0,92 de media cara) y lo que sobresale (0,3), a ojo sobre las fotos.

## Posiciones
- Schreier–Sims con la DBL fija: orden 7!·3⁶·72!, el producto entero. **No hay paridades**: un paso de dial es un ciclo de 12 (impar) y no toca las esquinas.
- Con los 12 sectores de cada color iguales: 3.674.160 · 72!/(12!)⁶ = **18.626.538.786.765.444.207.944.714.576.335.954.792.135.560.242.193.561.600.000** (1,86·10⁵⁸). La hipótesis
  de partida era correcta.
- Cifra publicada de esta versión: **no se ha encontrado**. Para la de números, una ficha de MakerWorld (solo por el buscador) da 2,24·10¹⁰⁹; 3.674.160·72! es 2,25·10¹¹⁰: las mismas
  cifras con un factor 10 de diferencia, probablemente una errata suya; sin confirmar.

## Notación
- Capas en mayúscula y diales en minúscula: `u`, `u3'`, `u6`. En la web los giros anchos se escriben con w, así que no se confunden. `u1` y `u6'` se leen, y se guardan `u` y `u6`.

## Solver
- **Una sola búsqueda en haz para esquinas y diales**, por número de giros. Un paso es un giro de capa con los cuatro diales de alrededor recolocados (12⁴ maneras, con poda) o
  un `X d X'`. Valor de un estado: cambios de color en cada dial, sectores fuera de su cara y distancia exacta de las esquinas (tabla del 2x2).
- Cada capa toca cuatro diales, así que se arreglan varios colores a la vez. 60 estados: **65,3 giros de media, máximo 74**; ~4,3 s en un portátil (algún caso, 15).
- **Lo que no funcionó**: (1) sin repartir el haz por la distancia de las esquinas, se quedaba con los diales casi hechos y las esquinas mal; ahora hay nueve clases.
  (2) Evaluar cada pareja aplicándola costaba 8 ms por nodo; con sumas acumuladas de los cambios de color, 1,3–2,4.
- Anchura 36: doblarla quita unos dos giros y dobla el tiempo. Todo el trabajo va en nodos; si el haz se agota, hasta tres intentos más, más anchos.
- **A 5 giros o menos, óptima**: encuentro a mitad de camino (2 desde el resuelto, 3 desde el estado).
- **CPU ×4** (tiempo del escritorio × 4, no medido en un móvil): tablas ~3 s y 3,7 MB, scramble ~9 s, solución ~17 s con progreso y «Cancelar».

## Scramble
- **Estado aleatorio exacto** (χ², `tests/azar.test.mjs`): el mismo solver con anchura 12, al revés. 68,3 giros de media, de 60 a 75; ~2,4 s. Unos 70 giros a mano son muchos, pero
  con giros al azar harían falta bastantes capas para que se repartieran 72 sectores, y no serían exactos.

## Interfaz
- **Pintar**: «Rellenar dial» se queda puesta al elegir color (`mantener`): 13 toques para los seis diales, y después los sectores sueltos. Tocarla otra vez la quita. En el móvil, la
  red deja sectores de 14 px: para corregir están las vistas de una cara.
- **«Colocar piezas», sí**: con tantas piezas iguales la bandeja es corta (7 esquinas y 6 colores con su contador), y evita esquinas imposibles. Para que no sean dos toques por
  sector, el color sigue elegido (`colocarPiezas.repetir`). Para los diales es más rápido pintar.
- El validador no tiene nada más que comprobar en los diales que 12 sectores de cada color.
- Dibujos de la notación: el dial va en el plano de la cara (`encima`: se pinta después de las esquinas).

## Conmutador de los consejos
- Buscado entre los `[X d X', e]`: `U f U' r U f' U' r'` hace **dos intercambios** (F8–R8 y R1–R2) y nada más. Si R1 y R2 son del mismo color, solo se ve un sector de cada dial cambiado.
- Orden recomendado (esquinas y después diales): el de la comunidad, por los extractos del buscador (wikiwiki.jp y un vídeo).

## Comprobada con la física (29/12/2026)
- Óscar la ha comparado con la suya y **coincide**. La resuelve primero como un 2x2 y después los diales, el orden que ya recomiendan los consejos.

# Sesión «Skewb + 2x2 (SuperZ)» (29/12/2026)
Un cubo que gira a la vez como un 2x2 y como un Skewb, sin restricciones. Id `skewb-2x2`, visible como «Skewb 2x2 (SuperZ)».

## Fuentes y qué confirma cada una
- **Rob's Puzzle Page** (leída): «Skewb + 2x2x2 (aka Super-O, SuperZ, Skew-by-2, Skewb-by-2)»; el SuperZ es «a mass-produced 2x2x2 + Skewb by Limcube», que «catches a lot»; la WonderZ,
  «a version with internal constraints on the Skewb moves».
- **Foro de TwistyPuzzles** (leído): t=23569, versión magnética de Vladimir Yaroslavskiy (24/4/2012); en 2014 el diseño se atribuye a Evgeniy Grigoriev, y la colocación de los imanes a
  Yaroslavskiy. t=15591, el de Adam Cowan (diciembre de 2009). t=12189, un intento anterior (enero de 2009) que no funcionó.
- **Museo de TwistyPuzzles** (pkey=3270): **rechaza la lectura automática**; por los extractos del buscador: inventor, Adam G. Cowan; primer ejemplar que funcionó, de Jason Smith (diciembre de
  2009); Yaroslavskiy lo llamó «Super Z» por el Super X; en serie desde 2021. Su ficha técnica dice `C4.4 X12.12`: se lee como que cada giro separa 4 esquinas de 4 y 12 triángulos de 12, igual que el modelo.
- **«Twisted corner parity»**: la descripción de un tutorial de YouTube (extracto del buscador) habla de ella: coincide con que una sola esquina se puede girar.
- **Sin fuente (deducido)**: los siete cortes por el centro y las 32 piezas salen de la geometría de los dos puzzles, no de una descripción; los colores son los del cubo de la WCA. No se ha podido
  abrir ninguna foto del SuperZ (TheCubicle responde 429).

## Geometría y posiciones
- La hipótesis de partida era correcta: siete planos por el centro, 48 pegatinas, 8 esquinas y 24 triángulos. Cada giro es una rotación del cubo y lleva los siete planos sobre sí mismos (test), así que
  no hay bloqueos ni cambios de forma.
- Schreier–Sims con la DBL fija: orden **7!·3⁷·24!/2**. Las esquinas, de cualquier manera, **también una sola girada**: cada giro de Skewb cambia en ±1 el giro total. El 2 es la paridad que
  une esquinas y triángulos; con cuatro triángulos iguales por color no se nota.
- Posiciones distintas: 7!·3⁷·24!/(4!)⁶ = **35.786.361.061.884.232.800.000** (3,58·10²²). Cifra publicada: **no se ha encontrado**.

## Notación
- Caras, como en el 2x2. Esquinas, con sus tres caras: `URF`, `URF'` (los nombres que ya usa la web). No se ha encontrado una de la comunidad. No se puede confundir con las caras ni con el Skewb de la
  WCA (una letra). Se aceptan las tres letras en cualquier orden.

## Solver
- **La idea**: en cada cuarto de cara hay una pegatina de esquina y un triángulo. Un giro de cara lleva los cuartos enteros; uno de esquina solo separa seis triángulos. Resolver es juntar los 24
  cuartos y acabar como un 2x2, con la tabla exacta que ya tenía la Time Machine.
- **Haz por número de giros**: cada paso son de 0 a 3 giros de cara y uno de esquina (3.080). Se guardan los 400 con más cuartos juntos; el desempate, lo que promete el mejor paso corto siguiente.
  Cada vez que se juntan los 24 se suma lo que falta del 2x2 y gana la suma más corta.
- 100 estados: **24,9 giros de media, máximo 27**; ~1,04 s de media y 1,2 el peor, en un portátil. Óptima a 7 giros o menos (encuentro a mitad de camino, 4 + 3).
- **Lo que no funcionó**: valorar los estados con distancias exactas de cada color, de parejas y de tríos de colores, o con una suma aprendida de más de 17.000 pesos: con haces de 4.000 estados no siempre llegaba
  al final, y si llegaba, con 35–45 giros.
- Anchura: 200 da 25,7 giros en 0,55 s; 800, 24,2 en 2,1 s.
- **CPU ×4** (tiempo del escritorio × 4, no medido en un móvil): tablas ~2,8 s (3,7 MB la del 2x2, más 55.000 estados cercanos), scramble ~1,4 s, solución ~4,2 s con progreso y «Cancelar».

## Scramble
- Estado aleatorio exacto (χ²) con el mismo solver a anchura 120, al revés: 25,8 giros de media, máximo 29; ~0,35 s. Siempre lleva giros de los dos tipos en lo probado.

## Consejos
- Orden: esquinas como en un 2x2 y después triángulos. Deducido (al revés, las esquinas deshacen los centros), no sacado de un tutorial.
- Una esquina girada: un giro de Skewb alrededor de ella y otra vez el 2x2 (comprobado en los tests).
- **Ciclo de tres**: `U F' DFR' U UBR F' U UBR U' DFR'`, 10 giros. Búsqueda completa hasta 10: hay 240 y ninguno más corto. Los conmutadores [A, B] más cortos encontrados tienen 12 (`[U R U', F' UBR R]`).

# Sesión «controles de la solución bajo el cubo» (29/12/2026)
- **El Skewb 2x2 se llama así en toda la web**, sin «SuperZ» (decisión de Óscar). El nombre queda solo en estas notas, como dato de las fuentes; los créditos a
  sus autores siguen en la nota del puzzle. La ruta no cambia. Lo comprueba `tests/diseno.test.mjs` con `tests/textos-visibles.mjs`.
