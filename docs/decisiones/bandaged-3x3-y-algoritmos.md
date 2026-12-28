<!-- índice: Decisiones: 3x3 bandaged y sus algoritmos -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Noche 10 (3x3 bandaged) y las sesiones de conmutadores y conjugados. Texto movido sin cambios, en orden cronológico.

# Noche 10: 3x3 vendado (bloqueos definidos por el usuario)

## Modelo genérico: una capa sobre la interfaz común
- `puzzleConBloqueos(puzzle, bloques)` (en `src/core/bloqueos.js`) devuelve otro puzzle con la misma interfaz. La capa no sabe de cubos: el puzzle aporta un `soporteBloqueos` (piezas como conjuntos de puntos, a dónde va cada punto con cada giro y qué posiciones mueve cada giro). La regla es siempre la misma, sin casos especiales: un giro es legal si, para cada bloque, mueve todas sus piezas o ninguna. Se ha probado con el 2x2 (`soporteBloqueosNxN(2)`) sin tocar la capa.
- El estado sigue siendo el de colores del 3x3: las piezas se identifican por sus colores (todas son distintas), así que el editor, el validador y el dibujo de siempre sirven. Lo único que no es genérico es esto: en un 4x4 hay piezas iguales (centros, wings) y habría que llevar su identidad en el estado.
- **Núcleo**: el 3x3 tiene un punto sin pegatina para el núcleo (está en las tres capas centrales y en ninguna de cara). Hace falta para importar las firmas de la comunidad, que unen centros con el núcleo (un centro unido al núcleo es una cara bloqueada). En la interfaz no se puede tocar (no se ve); si un bloque importado lo lleva, aparece como "núcleo" en su lista.

## Giros: M, E, S y rotaciones
- `aplicarMovimiento` acepta los giros de cara, M/E/S (notación WCA: M como L, E como D, S como F) y x/y/z, y lanza un error con un giro ilegal ("rompería el bloque UFR+UF"). Las rotaciones son libres (mueven todos los bloques enteros).
- Los scrambles y las soluciones usan solo los 18 giros de cara. No se pierde nada: **M es legal ⇔ R y L son legales** (un bloque que impide M tiene piezas en la capa del medio y en la de R o la de L, así que también impide R o L; y si R y L son legales, ningún bloque cruza las fronteras R|M ni M|L, así que M lo es), y M = R L' x' (salvo rotación, que es libre). En la métrica de la WCA (OBTM), M cuenta 2, igual que R L'.
- Como las capas centrales mueven los centros, el estado puede estar girado; para buscar se normaliza con la rotación que deja los centros en su sitio y la solución se traduce al marco del usuario (test "capas centrales y rotaciones").

## Validación de la configuración
- Un bloque tiene que ser **conexo por caras** en el cubo resuelto (cubies que comparten una cara: la esquina UFR y el centro U no lo son, solo se tocan en una arista del cubie).
- **Centros opuestos**: se permiten (decisión de Óscar, cambiando lo que decía la especificación). Existen cubos reales así, a través del núcleo o de aristas: la firma 1680008C2FB461, el Bandaged Cube de Meffert, tiene un bloque L + DL + D + DR + R + núcleo, y la app da exactamente las cifras publicadas en el foro de twistypuzzles: 32 formas y 58.320 permutaciones (1.866.240 estados). La regla general (mover todas las piezas del bloque o ninguna) ya basta para que se comporte bien; con L y R en el mismo bloque, por ejemplo, L, R, D, M y E son ilegales y S es legal.
- Totalmente bloqueado: ningún giro legal en el resuelto. Muy limitado: un tercio de los giros o menos en el resuelto, o menos de 100.000 estados; el aviso dice cuántas geometrías y cuántos estados.

## Geometría y estados alcanzables
- **Geometría** = dónde está cada bloque y con qué orientación (las posiciones de sus piezas, en orden), sin las piezas sueltas y sin distinguir bloques congruentes (misma forma por una rotación del cubo): las tuplas de los bloques de una misma clase se ordenan. La legalidad depende solo de la geometría.
- Las firmas de twistypuzzles cuentan "formas" sin orientación: en el *Most signatures* (10840080200C21) salen exactamente el doble (184.352 = 2 · 92.176) porque sus barras 1x1x3 son simétricas por un giro de 180° y aquí cuenta la orientación, como pide la especificación. En el CAB Cube (sin bloques simétricos) coincide: 15.704.
- **Estados = |geometrías| · |grupo de la fase 2|**. El puzzle entero no es un grupo (no se puede componer cualquier secuencia con cualquier otra), pero las secuencias que salen de la geometría resuelta y vuelven a ella sí lo son (el grupo de vértice del grupoide). Se genera con los lazos camino(u) · m · camino(v)⁻¹ de las aristas del BFS de geometrías que no están en el árbol, y se cuenta con Schreier–Sims (`schreier.js`). Para cada geometría g, el camino del árbol hasta g es una biyección entre los estados de g y los de la resuelta (la legalidad de una secuencia solo depende de las geometrías por las que pasa), así que todas tienen los mismos estados. Comprobado con el BFS completo en todos los espacios pequeños (el CAB: 15.704 · 10 = 157.040, igual que lo publicado: "15.704 formas y solo 10 permutaciones").
- Con más de 300.000 lazos (configuraciones con muchísimas geometrías) se criban en orden aleatorio hasta que 2.000 seguidos no amplían el grupo, y el número se marca como aproximado.

## Scramble
- **Espacio pequeño** (BFS completo de hasta 2 millones de estados): estado uniforme (una entrada al azar de la tabla) y el scramble es la inversa de su solución óptima. La tabla guarda los estados empaquetados en bits (5 bits por pieza en el 3x3) en una tabla hash: el Bandaged Cube de twistypuzzles (1.108.800 estados) son ~4,6 s y ~80 MB en Node.
- **Espacio grande**: paseo al azar "perezoso" de un número **fijo** de pasos: en cada paso se elige uno de los 18 giros y, si es ilegal, no se hace nada. Así la matriz de paso es simétrica y la distribución límite es **uniforme sobre los estados**, aunque el número de giros legales cambie de una geometría a otra (si se eligiera solo entre los legales, los estados con más giros saldrían más). El scramble es la palabra reducida del paseo (U + U = U2, U + U' = nada, U D U = U2 D): el estado no cambia por escribirlo así, y la legalidad de la palabra se vuelve a comprobar.
- **Lo que no funcionó**: parar cuando la palabra reducida llega a L giros. Ese momento no es independiente del estado (se para justo después de un giro "nuevo", lejos de las geometrías sin salida), y la distribución queda sesgada: en el *Most signatures* la distancia a la geometría resuelta se quedaba a TV ≈ 0,14 de la uniforme con L = 30, 100 o 300. Con pasos fijos converge (TV 0,029 con 3.200 pasos).
- **Criterio, medido** (`node scripts/mezcla-bloqueos.mjs 2000`): N = 2.000 paseos por longitud; TV de la distancia a la geometría resuelta frente a la exacta de un estado uniforme (todas las geometrías tienen los mismos estados, así que es la del BFS de geometrías), y TV media de la posición de cada pieza frente a paseos de 6.400 pasos (ruido de muestreo ≈ 0,05–0,06). Pasos mínimos con TV(geometría) ≤ 0,05 y TV(piezas) ≤ ruido + 0,02:

  | Configuración | Diámetro geometrías | Pasos mínimos | Giros (palabra reducida) | Pasos usados = max(80, 4·d²) | Giros del scramble |
  |---|---|---|---|---|---|
  | Pareja UFR+UF | 3 | 50 | ~29 | 80 | ~46 |
  | 1x2x2 | 1 | 50 | ~21 | 80 | ~33 |
  | Varios bloques | 7 | 100 | ~21 | 196 | ~40 |
  | Most signatures | 24 | 1.600 | ~58 | 2.304 | ~75 |

  Un paseo al azar tarda del orden de d² en recorrer un grafo de diámetro d, de ahí la fórmula, con margen sobre lo medido.

## Solver: dos estrategias y la más corta
- **A, búsqueda directa**: BFS (óptima) si el espacio es pequeño. Si es grande, IDA* con tablas de poda calculadas para la configuración (proyecciones sobre grupos de 4 esquinas o 4 aristas; en la proyección, un bloque solo impide un giro si separa las piezas que se ven de él, así la tabla sigue siendo una cota inferior), que encuentra la óptima si el estado está cerca, y **Kociemba con legalidad**: el algoritmo de dos fases de siempre con cada giro filtrado por la legalidad del estado de su profundidad. Sus tablas de poda son las del 3x3 sin bloqueos y siguen siendo cotas inferiores (con menos giros nunca se llega antes). Funciona sorprendentemente bien incluso en configuraciones muy restringidas (2x2x2 con solo D, L, B: ~20 giros).
- **B, geometría y luego permutación** (como el Square-1): fase 1 con la tabla exacta de distancias de las geometrías (BFS completo), enumerando las soluciones más cortas y hasta dos giros más largas (como en Kociemba, porque una fase 1 más larga puede dejar una fase 2 más corta); fase 2 desde la geometría resuelta con BFS, Kociemba con legalidad o IDA* con poda max(distancia a la geometría resuelta, proyecciones).
- Las búsquedas usan forma canónica (no U U, no D U —se escribe U D—, nunca U D U): U y D conmutan también con bloques, porque la legalidad de uno no depende del otro. En la unión de las dos fases se evita la redundancia; si todos los caminos desde la geometría resuelta empiezan deshaciendo el último giro de la fase 1, esa fase 1 no sirve para la B (pasa en algún estado del CAB, con solo dos caras libres; el test lo cuenta).
- Límite de tiempo (2,5 s por defecto): se devuelve la mejor encontrada. Si en ese tiempo no hay ninguna (pasa en los estados más difíciles del *Most signatures* con poco tiempo), se sigue con el doble de tiempo cada vez hasta 30 s.
- **Cuándo gana cada una (datos, 500 casos por configuración; tabla completa en ESTADO.md)**:

  | Configuración | Espacio | A (media) | B (media: fase 1 + fase 2) | Gana A / B |
  |---|---|---|---|---|
  | Pareja UFR+UF | grande | 20,27 | 22,02 (1,92 + 20,10) | 491 / 9 |
  | 1x2x2 | grande | 19,78 | 20,89 (0,75 + 20,14) | 487 / 13 |
  | Varios bloques | grande | 24,14 | 29,24 (5,17 + 24,07) | 475 / 25 |
  | Most signatures | grande | 22,38 | 30,07 (12,07 + 18,00) | 488 / 12 |
  | Bicube | pequeño | 18,29 (óptima) | 20,26 (3,93 + 16,33) | 500 / 0 |
  | Bandaged Cube de Meffert (1680008C2FB461) | pequeño | 22,22 (óptima) | 24,76 (2,88 + 21,88) | 500 / 0 |
  | Bandaged Cube (33EC01800846) | pequeño | 18,53 (óptima) | 21,33 (5,59 + 15,74) | 500 / 0 |
  | CAB Cube | pequeño | 33,77 (óptima) | 54,11 (23,77 + 30,34) | 500 / 0 |

  En espacio pequeño la A es óptima y la B no puede ganar (sirve de comparación). En espacio grande, la B gana en un 2–5 % de los casos. La especificación esperaba que la B ganase en los vendados complejos; no pasa porque la búsqueda directa ya respeta la legalidad en cada giro y no paga la fase 1 por separado: cuanto más larga es la fase 1 (el *Most signatures*: 12 giros), más pierde la B. Se dejan las dos y se elige en cada caso; en la interfaz se puede pedir una en concreto.
- **Comparación sin bloqueos**: la óptima del mismo estado sin bloqueos por IDA* con la cota de la fase 1 de Kociemba (solo da tiempo en estados cercanos); si no, la de Kociemba, marcada como tal.

## Formato de la comunidad: la firma del Bandaged Cube Explorer
- La comunidad (twistypuzzles, el Bandaged Cube Explorer de Andreas Nortmann y los programas que lo siguen) describe un 3x3 vendado con **54 uniones** posibles entre cubies vecinos (incluido el núcleo), como un número de 54 bits en hexadecimal. El orden de las uniones no está documentado en ningún sitio; lo tomé del código de `paul_cube_bandaged_graph` (que lo dejó escrito para generar sus dibujos) y lo comprobé con las cifras publicadas: CAB Cube 22006F100000C6 → 15.704 formas y 10 permutaciones (exacto), *Most signatures* 10840080200C21 → 92.176 formas (el doble, por la orientación, ver arriba).
- Importar: firma → uniones → bloques (componentes conexas). Exportar: todas las uniones entre vecinos de un mismo bloque. Ida y vuelta comprobada en el test.

## Interfaz
- Sección "Bloqueos" debajo de los dos paneles, solo en los puzzles con soporte (el 3x3). Mientras se editan los bloques, el editor (2D o 3D) enseña el cubo resuelto con las piezas sueltas atenuadas y cada bloque de un color; tocar una pieza la pone o la quita del bloque que se edita (y la quita de cualquier otro). Los errores (piezas no vecinas, centros opuestos) salen al momento; *Aplicar* manda la configuración al Worker, que hace el análisis y las tablas.
- "No hay interruptores": con bloques aplicados, el 3x3 es el puzzle envuelto y todo (scramble, cargar, resolver, reproducir) va igual que siempre. El modo aprender se oculta (no hay métodos humanos para cubos vendados).
- Se guardan en `localStorage` (con try/catch) la configuración aplicada y las que el usuario guarda con nombre. Enlace: `#bloqueos=UF.UFR-DB.DBL` (piezas separadas por puntos, bloques por guiones); también se acepta `?firma=...`.

# Sesión: conmutadores y conjugados para vendados sencillos (18/12/2026)

## El nombre del 3x3 con una barra 3x1x1
- No tiene un nombre comercial propio. Jaap Scherphuis («Bandaged Rubik's Cube / Siamese Cubes»,
  jaapsch.net/puzzles/siamese.htm) lo describe como un cubo vendado hecho pegando las tres piezas de una arista: «one
  large 1x1x3 moving piece». En las listas de vendados de la comunidad aparece como «1x1x3 Block» (nombre informal).
- «Siamese Cube(s)» es otro puzzle: dos cubos unidos por una arista que comparten tres piezas (Tony Fischer; según la
  misma página, Ideal lo produjo en 1983 como «Rubik's Mate»). Cada mitad es exactamente este puzzle: el texto lo
  aclara.
- La barra «cómoda» abajo a la izquierda (DL) es la de la guía de Jaap («the bandaged piece lies along the bottom left
  edge, between the D and L faces»).

## Lo que pedía el prompt y no existe: un conmutador de tres esquinas con la barra
- Con la barra en su sitio, las seis esquinas sueltas solo tienen **120 colocaciones** (de 720): demostrado con
  Schreier–Sims (lazos legales de hasta 4 giros que dejan la barra igual generan un grupo de orden 595.954.630.656.000,
  el `grupoFase2` exacto del análisis, y su proyección en las esquinas tiene 120 elementos). Ninguna colocación salvo
  la identidad deja quietas tres o más: no hay algoritmos que muevan solo dos o tres esquinas. La herramienta lo dice
  igual (la A-perm da «no se puede llegar»). Es el mismo grupo que el de las esquinas con dos caras (<R, U>), y por lo
  mismo: con la barra en DL, solo U y R giran sin tocarla.
- En su lugar: «Dos parejas de esquinas» ((R U R' U') tres veces, lo mínimo posible) y el texto explica por qué. El
  test lo comprueba (orden del grupo, 120, ninguna con 1–3 esquinas movidas, A-perm inalcanzable).
- Tampoco hay ningún conmutador [A, B] de hasta 16 giros (A hasta 6, B un giro, con legalidad) que mueva solo tres
  aristas de arriba: el de tres aristas es [R U R' U', U' R2 U] (arriba detrás y las dos de la derecha del medio), y
  para las tres de arriba se da la U-perm de dos caras (no es un conmutador; se dice).
- Con dos barras (UF y DB), las cuatro esquinas sueltas parecen tener solo 4 colocaciones (lazos de hasta 7 giros), pero
  no está demostrado que esos lazos generen todo el grupo (orden la mitad de `grupoFase2`, que cuenta también las barras
  cambiadas): el texto no lo afirma.

## Cómo se buscaron los ejemplos
- Búsqueda exhaustiva de conmutadores [A, B] y conjugados con legalidad giro a giro sobre el modelo de los vendados
  (scripts temporales, no en el repo), eligiendo los más cortos y explicables. El más bonito: «Girar dos esquinas» =
  [L' F D2 F' L, U2], donde A saca la barra (L' la pone de pie, F se la lleva) y la devuelve. La vuelta de la barra
  (al revés en su sitio) se hace con L' F' D' (o D F L); la barra tiene 24 posiciones y el diámetro es 3.
- Cada ejemplo declara sus piezas exactas (`efecto.piezas`) además del número por tipo, y la legalidad se comprueba
  desde el resuelto y desde el caso que ve el reproductor (que tiene que acabar resuelto).

## La herramienta
- Bandaged Cubes lee ahora `?caso=` (como las demás herramientas desde la sesión «Tutorials»). No cambia nada más: sin
  `caso` la ruta hace lo mismo que antes, y los scrambles y las soluciones son los mismos con la misma semilla (tests
  de bloqueos y humo sin cambios).
- El reproductor dibuja con `puzzleConBloqueos` que la app pasa en la `api`: importarlo en el script de los tutoriales
  habría duplicado `bloqueos.js` (~100 KB) en ese script.


# Sesión «conmutadores y conjugados para tu 3x3 bandaged» (18–19/12/2026)

## Qué se busca y cómo
- Algoritmos que salen de la forma resuelta, son legales giro a giro, dejan **cada bloque exactamente en su sitio** (no
  vale cambiar dos bloques iguales entre sí) y mueven 2–4 piezas sueltas: 3-ciclo de aristas o de esquinas, girar dos
  esquinas, voltear dos aristas, dos parejas de esquinas o de aristas.
- **Conmutadores [A, B]** con B = un giro de cara o dos caras opuestas a la vez (U D', lo que mueve dos barras
  paralelas) y A por profundización iterativa desde el resuelto (primero las A cortas; así los resultados son los más
  cortos de cada nivel y no dependen del orden de la búsqueda).
  - **Filtro necesario** (demostración): sea T el conjunto de piezas que mueve B (todas las de sus capas) y α la
    permutación de posiciones de A. [A, B] = A B A⁻¹ B⁻¹ mueve como mucho T ∪ α⁻¹(T). Cada pieza q ∈ α⁻¹(T) \ T se
    mueve (α⁻¹βα la lleva a otra de α⁻¹(T), y β⁻¹ no la devuelve porque q ∉ T), y cada r ∈ T \ α⁻¹(T) también (α⁻¹βα
    la fija y β⁻¹ la mueve). Las dos diferencias tienen el mismo tamaño d, así que el conmutador mueve al menos 2·d
    piezas. Como los tipos mueven ≤ 4, solo se prueban las A con d ≤ 2 para esa B.
  - **Comprobación rápida**: con la inversa de A como permutación de puntos (se mantiene en la búsqueda), el efecto de
    [A, B] sobre cada pieza son 4 consultas. Solo lo que mueve 2–4 piezas sueltas se simula con la legalidad giro a giro.
    Esto bajó el coste por candidato unas 10 veces; antes, con el mismo presupuesto, A llegaba a un giro menos y se
    perdían los volteos de aristas.
- **Potencias** de conmutadores muy cortos ((R U R' U') ×3 con la barra) y **conjugados [S: X]** (S ≤ 3 giros, sin S
  que se funda con el principio de X) de los 4 mejores de cada tipo.
- **Óptimos**: si la configuración tiene el BFS completo de estados (espacio pequeño, p. ej. Meffert), para los tipos con
  menos de 6 conmutadores/conjugados se toman los efectos de menor distancia y su camino óptimo. Además se da el mínimo
  exacto de cada tipo («el más corto posible tiene N giros»).
- **Presupuesto en pasos** (20 M; un paso ≈ un giro aplicado o una legalidad), nunca en tiempo: la misma configuración da
  lo mismo en cualquier máquina (test con `conRelojLento` y con otro puzzle). 70 % para los conmutadores, el resto para
  los conjugados. Escritorio ~1 s; Chromium con CPU ×4 hasta ~9 s con el análisis incluido.
- **Selección** de los 6 que se muestran por tipo: primero conmutadores y conjugados, luego potencias, luego óptimos sin
  forma; a igual clase, los más cortos. Primera pasada con piezas distintas y «raíz» distinta (la A de [A, B]): sin eso
  los 6 primeros eran casi siempre `[D B U F, R]`, `[D B U F, R']`, `[D B U F, R2]`…

## Qué no existe (demostrado)
- Para cada tipo se generan todos sus elementos posibles sobre las piezas sueltas (cada pieza de a sobre b con las
  biyecciones de pegatinas de las rotaciones del cubo que llevan a sobre b: 3 por esquina, 2 por arista) y se criban en
  la cadena de Schreier–Sims del grupo de la fase 2 (las secuencias que salen de la forma resuelta y vuelven a ella).
  Ninguno dentro y grupo exacto → **imposible**, con el motivo (colocaciones de las esquinas o aristas sueltas:
  proyección de los generadores del grupo y otra cadena). Alguno dentro pero ningún algoritmo → **existe, pero no es
  corto**. Grupo no exacto (geometrías que no caben y cota no alcanzada, p. ej. «Most signatures») → **sin comprobar**.
- **Una pareja de esquinas y otra de aristas** no se busca: es impar en esquinas y en aristas, y un conmutador (y sus
  potencias y conjugados) es siempre par en cada órbita, porque el signo es un homomorfismo. Saldría siempre «ninguno
  corto», que confunde; para la paridad, un giro de cara antes.

## Comprobación
- Antes de devolver un algoritmo, `comprobarAlgoritmo` lo aplica con el puzzle (`aplicarMovimiento`, que lanza un error
  si rompe un bloque) y saca el efecto de los colores, por otro camino que el buscador. Si no coincide, no se muestra.
- Los tests lo comprueban por un tercer camino (colores pieza a pieza) y desarrollan la forma escrita ([A, B], [S: X],
  (W) ×k) para ver que da el mismo algoritmo.
- Sabotaje: anotar los ciclos al revés → la comprobación interna los tira todos; el test genérico no lo veía (sin
  algoritmos, «ninguno corto» parecía válido). Ahora exige los algoritmos conocidos de los consejos (3-ciclos de 8 giros
  con la pareja, etc.) y lo detecta.

## Interfaz
- «Con tu cubo» va en los consejos de los bandaged (`#/tutoriales/bandaged?bloqueos=…`), no en la herramienta: es
  contenido para aprender y el script de los tutoriales ya tiene el reproductor con bloques. La herramienta enlaza con
  «Conmutadores y conjugados para tus bloques →» (solo 3x3 con bloques).
- El cálculo va al Worker de los vendados (op `algoritmos` y `conjugado`); «Cancelar» lo mata (como el análisis) y se
  pierden sus tablas, que se rehacen al pedirlas. Al cambiar de página, la búsqueda en marcha se cancela.
- (Los bloques, comprobados por Óscar mirando su vídeo, el 28/12/2026.) El ejemplo del 5x5 de TheMaoiSha lleva `credito` (autor, título y enlace del vídeo); «Tus bloques» lo muestra cuando
  los bloques aplicados son los del ejemplo, también si se llega por un enlace.

# Sesión «repaso general, parte 2» (23/12/2026): Kociemba desde los tres ejes
- **NUC-1**: la fase 2 de Kociemba necesita cuartos de vuelta de las dos caras de su eje; con un bloque `UF+F+DF` (U y D impedidas) casi nunca
  acaba. `busquedaRapida` prueba los tres ejes, primero el que tiene más caras libres, y los otros con la cuarta parte del tiempo. A igualdad
  empieza el U-D de siempre. No se han añadido las tablas de Minkwitz al 3x3 (opción B del hallazgo): 3 s más de análisis y 59–76 giros.
- **NUC-2, NUC-3**: los textos de «Con tu cubo» dicen solo lo demostrado, y el conjugado de un algoritmo óptimo sale como tal.
