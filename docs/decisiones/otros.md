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
