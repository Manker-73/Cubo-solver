<!-- índice: Decisiones: modo aprender y Tutoriales -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Soluciones humanas por métodos y sección Tutoriales. Texto movido sin cambios, en orden cronológico.
>
> **El modo aprender ya no existe** (sesión «quitar el modo Aprender», 22/12/2026, al final de este fichero): lo de las noches 8 y 9
> queda como historia. `src/aprender/algoritmos.js` es ahora `src/tutoriales/algoritmos.js`.

# Noche 8: modo aprender

## Alcance
- Prioridad pedida: 3x3 > 2x2 > 4x4–5x5 > el resto, y "mejor pocos puzzles muy bien explicados que todos a medias". Hecho: **3x3** (principiantes y CFOP), **2x2** (principiantes y Ortega) y **4x4** (reducción, con el 3x3 por capas o CFOP). **No hecho**: 5x5 (ver abajo), Pyraminx, Skewb, Square-1 y Megaminx; el selector solo aparece en los puzzles que tienen modo aprender.
- 5x5: probé el mismo método de los centros del 4x4 (de pieza en pieza con macros) y no encuentra cómo seguir a partir de unas cuantas piezas del primer centro: con centros en X y en cruz a la vez, las macros de tres pasos no bastan y con cuatro la búsqueda es demasiado grande. Haría falta tratar las dos órbitas por separado (como en el solver por ordenador) con macros propias; lo dejo para otra noche antes que dejarlo a medias.

## Cómo se genera una solución "humana"
- No es la solución óptima recortada: cada etapa se resuelve como la resolvería una persona que sigue el método, y así se explica.
  - **Recetas** donde el método es una receta (principiantes): girar el cubo para tener el hueco delante a la derecha, poner la esquina encima, repetir R U R' U' hasta que baje bien; las aristas de la segunda capa con el algoritmo de la derecha o el de la izquierda según su color de arriba; si una pieza está atascada en otro hueco, se saca primero.
  - **Búsqueda** donde una persona "piensa" (cruz, parejas de F2L, cara del Ortega): la más corta con los giros que usaría. La cruz de CFOP se planea entera (≤ 8 giros, como en competición); la de principiantes, arista a arista, empezando por la más cercana. F2L: para cada pareja pendiente se gira el cubo (`y`) para tener su hueco delante a la derecha y se busca con R y U; con R, U y F solo si sale más corto. Se elige la pareja más corta (cada rotación cuenta medio giro al comparar). Si una pieza está atascada en un hueco que no es el suyo, se saca con R U R'.
  - **Algoritmos** en la última capa: búsqueda de coste uniforme sobre "ajuste de U + algoritmo (+ ajuste)", de modo que sale el caso con su algoritmo, como lo haría alguien que se los sabe.
- **Rotaciones**: el método sujeta el cubo con el blanco abajo (`z2` desde la orientación de referencia) y gira el cubo entero (`y`) para trabajar delante a la derecha. Para que eso se vea y se anime, los NxN entienden ahora `x`, `y`, `z` (con `'` y `2`). Las rotaciones no cuentan como giros en la longitud (se muestran aparte).
- **Marco del 2x2**: no tiene centros; se elige una esquina blanca de referencia (la que menos rotación necesita), se deja abajo con el blanco hacia abajo y sus colores dicen qué color va en cada lado. En el Ortega se elige el lado en el que la cara blanca sale más corta.

## Algoritmos
- Escritos a mano (los estándar de la comunidad, en notación WCA y sin `M`: `M = Rw' R`). Al cargar se comprueba cada uno: que respete las dos primeras capas y, en las PLL, que su efecto sea de su familia (U, H, Z, A, E, G, N; T/F, J/R y V/Y se distinguen solo por nombre). Un algoritmo que no pase se descarta (de las 61 OLL escritas se descarta una, una variante de la OLL 20 mal recordada; el caso lo cubre otra). Los tests comprueban que las OLL resuelven en un algoritmo los **216** casos de orientación y las PLL los **288** de permutación.
- **Nombres**: PLL con su nombre (T-perm, Ua…). En las OLL solo pongo número donde es inequívoco (21–27, la OCLL, y la 45); en el resto el texto describe el caso calculado ("dos aristas en L, 0 esquinas con el amarillo arriba") y dice "el algoritmo de OLL para este caso". Prefiero eso a arriesgarme a poner un número equivocado.
- Los textos de los casos (cuántas aristas/esquinas orientadas, qué piezas hay que intercambiar, si hay "faros") se calculan del estado real, no de una tabla escrita a mano, para que no puedan contradecir lo que se ve.
- 2x2: la OLL del Ortega usa los siete casos de la OCLL con versiones sin capas anchas (en el 2x2 una capa ancha es girar el cubo entero). PBL: T-perm, Y-perm, R2 F2 R2, doble contigua, contigua+diagonal en los dos sentidos, y las de solo abajo como T-perm o Y-perm entre `x2 … x2`; se comprueba que respeten las caras blanca y amarilla.

## 4x4
- Centros: el blanco abajo (donde ya haya más piezas blancas), el amarillo arriba con conmutadores tipo `Rw U Rw'` sin romper el blanco, y los cuatro de los lados en el orden que marcan las esquinas (verde, naranja, azul y rojo alrededor, con el blanco abajo), eligiendo el giro de ese orden que más piezas tenga ya bien. Los cuatro últimos, en dos pasos exactos con giros que no tocan los centros de arriba y abajo (F, R, B, L, Uw, Dw): separar los colores por parejas de caras opuestas y luego cada color a su cara. Con el método de pieza en pieza de los otros centros la búsqueda se quedaba sin salida.
- Aristas: de una en una (o dos) con `Uw' R U R' F R' F' R Uw` y `Dw R F' U R' F Dw'` (y sus simétricos) más giros de cara para colocar las piezas; los algoritmos se comprueban: no mueven los centros.
- Paridades (se detectan en el 3x3 virtual): **OLL** si hay un número impar de aristas volteadas (`Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'`, tras las dos primeras capas); **PLL** si esquinas y aristas tienen distinta paridad (`r2 U2 r2 Uw2 r2 Uw2` con `r` = la capa interior, en WCA `Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2`, tras orientar). La versión con `Rw2` (dos capas) rompe los centros; está comprobado.
- Longitudes en OBTM, como el resto del 4x4 (una capa interior suelta cuenta 2).

# Noche 9: primer "Resolver", modo aprender en más puzzles y números de las OLL

## 5x5: los centros en X y en cruz por separado
- Cada centro del 5x5 tiene 4 piezas en X, 4 en cruz y la del medio (fija con los giros que se usan). Orden: **centro blanco: X**, **centro blanco: cruz**, **centro amarillo: X**, **centro amarillo: cruz**, **últimos cuatro centros: X**, **últimos cuatro centros: cruz**. El color de cada cara lo marca su pieza del medio.
- **Una propiedad que lo condiciona todo (comprobada con BFS)**: con la X de una cara ya hecha, los giros de caras y de las capas del medio mueven las piezas en cruz **de dos en dos**: las dos de lados opuestos de una cara viajan siempre juntas (un giro de cara las lleva a otra pareja opuesta; una capa del medio las cambia de cara a la vez). Para separarlas hace falta una capa interior (la de la X), y para que la X vuelva a su sitio, un conmutador **[capa interior, capa del medio]**, p. ej. `Uw U' 3Rw Rw' 3Rw Rw' U Uw' Rw 3Rw' Rw 3Rw'` (u M2 u' M2). Por eso los primeros intentos (macros de una capa) se quedaban sin salida con 2–3 piezas por poner. Se generan solos al iniciar y solo se quedan los que no mueven ninguna X ni pieza del medio.
- **Los dos primeros centros, de forma exacta**: el estado de cada parte es solo en qué casillas están las cuatro piezas de ese color (C(24,4) = 10.626 estados como mucho); con las macros que no sacan nada de lo ya hecho se busca la secuencia más corta (Dijkstra por movimientos) y se explica pieza a pieza. Antes, una búsqueda de macros pieza a pieza tardaba ~6 s en el centro amarillo (y en algún caso no terminaba).
- **Últimos cuatro centros**: la X como los centros del 4x4 (dos pasos con tablas de 2¹⁶: separar colores por parejas de caras opuestas y luego cada uno a su cara, con F R B L Uw Dw); la cruz igual, pero con giros de F R B L, conjugados de la capa del medio horizontal (`3Uw Uw' R Uw 3Uw'`) y los conmutadores de antes que solo tocan la cruz de los lados (separar: 52 operaciones; cada color a su cara: las 28 que no mezclan delante/detrás con derecha/izquierda). Se comprobó que las 12.870 separaciones y los 4.900 estados del segundo paso son alcanzables. Las tablas se calculan hacia atrás desde el objetivo con las inversas de las macros (los conmutadores no tienen su inversa en la lista).
- **Aristas (tredges)**: como una persona: se gira el cubo para tener a la izquierda (FL) una arista incompleta y se trabaja en ella hasta completarla; con giros de R, U, B y D (que no la tocan) se lleva la pieza que falta a la derecha y se hace `Uw' R U R' F R' F' R Uw` o sus variantes (en el 5x5, este algoritmo cambia la pieza de la fila 1 de FL por la de la fila 3 de FR). Elegir "lo que más parejas junta" en todo el cubo (el voraz del 4x4) se quedaba atascado: en el 5x5 la pieza que falta suele estar emparejada con otra pieza del medio, y moverla no sube el total.
- **Paridad de aristas del 5x5**: `r2 B2 U2 l U2 r' U2 r U2 F2 r F2 l' B2 r2` con r y l solo la segunda capa (en WCA, `Rw R'`): cambia entre sí las dos piezas de los lados de la arista UF y nada más (comprobado: 4 pegatinas de arista, ningún centro). La versión con `Rw` de dos capas (la del 4x4) rompe los centros del 5x5. Sale en ~60 % de los casos.
- **Fallo encontrado y corregido**: en `datosNxN`, las pegatinas de los dos lados de cada arista iban en el orden de su cara, que en algunas aristas es el contrario. En el 4x4 daba igual (dos piezas); en el 5x5 se contaban parejas de piezas distintas. Ahora `a[j]` y `b[j]` son siempre de la misma pieza (se emparejan por la posición 3D de su pieza).

## Pyraminx
- Por capas, con la cara de abajo como primera capa: puntas (u, l, r, b; cada una como la pieza central de debajo, comprobado por pegatinas), centros (L, R, B con el color de abajo abajo), las tres aristas de abajo de una en una (la secuencia más corta con U, L, R, B que la mete sin romper lo hecho: R' U' R y parecidas) y la última capa con dos algoritmos escritos a mano y comprobados al cargar: **ciclo de tres aristas** (`R U R' U R U R'` y sus variantes) y **voltear dos aristas** (`R' L R L' U L' U' L` y variantes), más el giro final de U.
- Se trabaja con los colores normalizados del validador (sirve con el puzzle sujeto de cualquier manera) y los textos usan los colores reales.

## Skewb
- **La primera capa es la de arriba**: con la notación WCA (R, U, L, B = los vértices DRB, ULB, DLF y DBL) la esquina URF no se mueve nunca. Los conmutadores de cuatro movimientos ("sledgehammer") que respetan una capa son `R' B R B'`, `L B' L' B` y sus inversos, y la capa que respetan es la de arriba (la de URF). Así que se hace primero la capa de arriba (su esquina URF ya está) y la última capa es la de abajo. Sin rotaciones del puzzle entero (el modelo del Skewb no las tiene) es lo natural; los textos lo explican.
- **Orden: primera capa → esquinas de la última capa → centros**. La tarea decía "primera capa, centros de la última, esquinas"; seguí el orden de los métodos de principiantes habituales porque los algoritmos de centros que no mueven esquinas son los que se enseñan (y cierran el método), mientras que colocar esquinas sin tocar unos centros ya hechos necesita algoritmos que no se enseñan a principiantes.
- Primera capa pieza a pieza (la secuencia más corta que añade una esquina sin romper lo hecho); esquinas de abajo con combinaciones de sledgehammers (orientar y, si hace falta, colocar); centros con la secuencia más corta del solver óptimo desde ese estado (un algoritmo de centros: las esquinas salen y vuelven). El caso de centros se describe con sus ciclos (tres en ciclo, dos parejas, cinco en ciclo).

## Square-1
- Etapas: **forma de cubo** (ignorando la paridad), **orientar esquinas**, **orientar aristas**, **permutar esquinas** (y la capa del medio), **paridad** si hace falta, **permutar aristas** y el giro final.
- Forma de cubo: BFS sobre clases de forma (las máscaras de arriba y abajo salvo giros, 322²) con la distancia en barras; en cada paso, el giro más pequeño que acerca una barra. El texto dice cuántas esquinas hay arriba y abajo y cuántas barras faltan.
- En forma de cubo se usan las coordenadas y los generadores de la fase 2 del solver ((3,0), (0,3) y "/" en las dos alineaciones que conservan el cubo) y una IDA* propia con objetivo por etapa: orientación con tablas exactas nuevas (70 y 4.900 estados), permutación de esquinas con la tabla A del solver (esquinas × aristas de arriba × medio, exacta) y de aristas con las dos.
- **Paridad**: en forma de cubo solo se puede terminar si la paridad del estado es la del marco (la misma comprobación que usa la fase 1 del solver); si no, hace falta salir de la forma de cubo. El algoritmo de paridad lo calcula el propio solver al iniciar: la inversa de la solución del estado "resuelto con las aristas de delante y detrás de arriba cambiadas" (14 barras); intercambia esas dos aristas y deja todo lo demás. No es uno de los de memoria de la comunidad, pero hace lo mismo y está comprobado.
- El estado del Square-1 no es una lista de pegatinas, así que no se resaltan piezas (la interfaz ya lo admitía: bloques sin `piezas`).

## Números de las OLL
- Antes solo tenían número 21–27 y 45. Ahora las 57, comprobadas: `tests/oll-numeros.test.mjs` lleva dos referencias con un algoritmo por número (A: solvethecube.com, que sigue la numeración del wiki de speedsolving.com; B: zeroplay.io, el wiki de speedsolving.com, cubefreak.net, ca.speedcube.com.au y r/Cubers), calcula el **caso** de cada una aplicando su inversa a un cubo resuelto (qué pegatinas de la capa de arriba tienen el color de arriba, salvo el giro de U) y comprueba que las dos referencias coinciden en los 57 números y que son 57 casos distintos. Después, que cada algoritmo de `algoritmos.js` resuelve el caso de su número.
- Lo que salió al comparar: en zeroplay.io la "OLL 20" es en realidad la 28 (se tomó la 20 del wiki de speedsolving.com), y zeroplay llama 26 a la Sune y 27 a la Antisune, al revés que el wiki y que cubefreak (aquí, como el wiki: 26 Antisune, 27 Sune). Y la variante de OLL 20 que se descartaba al cargar no era una OLL: ahora es `Rw U R' U' Rw2 R2 U R U' R' U' Rw R'` (r U R' U' M2 U R U' R' U' M'), así que pasan las 61 y los 216 casos de orientación se resuelven con **un solo** algoritmo (el test lo comprueba así; antes admitía dos macros).
- Los textos siguen describiendo el caso (aristas en L, esquinas…) y ahora dicen el número: "Algoritmo: OLL 33".

## No hecho: Megaminx, 6x6 y 7x7
- Megaminx por capas (estrella, primera capa, segunda… como un 3x3 extendido) necesita búsquedas pieza a pieza con muchas piezas protegidas (el motor de etapas del solver crea tablas por grupos de tres piezas y crece con el número de piezas que hay que respetar) y algoritmos de última capa propios. Empezarlo a estas alturas de la noche era dejarlo a medias; prioricé terminar y comprobar bien los otros cuatro y la corrección.
- 6x6 y 7x7: además de lo del 5x5 hacen falta los centros oblicuos, que son lo más difícil también para el solver por ordenador. Quedan para otra noche.

# Sesión: sección «Tutorials» (16–17/12/2026)

## Contenido en otro script, cargado al entrar
- Los textos y la interfaz de los tutoriales (`src/tutoriales/`, ~58 KB sin comprimir) son un segundo bundle de esbuild
  (`src/tutoriales/entrada.js` → `globalThis.cuboTutoriales`). En `dist/index.html` y `dist/artifact.html` va como
  `<script type="text/plain" id="codigo-tutoriales">`: el navegador no lo analiza ni lo ejecuta hasta que se entra en
  `#/tutorials` (se crea un `<script>` con su texto). En Pages es `tutoriales-<hash>.js` (`data-src`), que solo se
  descarga al entrar. El script de la app no crece salvo el enrutado (+5 KB).
- El script de la app va antes que ese elemento en el HTML: si se abre `#/tutorials` directamente, la ruta se aplica
  antes de que el elemento exista. Lo encontró la comprobación en Chromium (jsdom no lo reproducía): `cargarTutoriales`
  espera a `DOMContentLoaded` si el documento aún se está leyendo.
- El índice de la sección sale de dos listas de `secciones.js` (`TUTORIALES_BASICOS`, `TUTORIALES_CONSEJOS`)
  y no construye puzzles; un tutorial construye solo su puzzle (para la notación y el reproductor).

## Una sola fuente para los algoritmos
- Las constantes de los métodos (OLL del 2x2, PBL, última capa del Pyraminx, emparejar aristas, paridades del 4x4 y 5x5)
  pasan de `metodos-*.js` a `src/aprender/algoritmos.js` con el mismo texto y orden; los métodos las importan. El modo
  aprender no cambia (mismos guiones, mismos tests). Los tutoriales usan esas mismas constantes y las nuevas que solo
  ellos necesitan (Skewb, Square-1, Megaminx, paridades del 6x6 y del 7x7) van en el mismo fichero.
- Los del Square-1 los ha buscado el solver de la app (`scripts/tutoriales-square1.mjs`, reproducible): para cada caso
  (dos esquinas entre capas, paridad, ciclo de aristas…), la solución con menos barras. Las de los centros del Skewb,
  también buscadas (las más cortas para su caso).
- La paridad OLL del 6x6 con `Rw` rompe los centros (comprobado); la de `3Rw` es la correcta. En el Megaminx,
  `R U' L' U R' U' L U` no hace nada (R y L no son vecinas): el ciclo de esquinas es `R U2' L' U2 R' U2' L U2`.

## Cómo se comprueba que un algoritmo «hace lo que dice»
- Cada algoritmo lleva un `efecto` declarativo (`respeta`, `capa`, `cambia` por tipo, `soloGiran`, `caraIgual`,
  `orientaCara`, `sinColor`, `orden`, `enCara`, `bloques`, `square1`, `centros`) y `tests/tutoriales.test.mjs` lo
  comprueba sobre el modelo del puzzle. Nivel de colores (no de ids): piezas del modelo 3D agrupadas por `pieza`, tipo
  por número de pegatinas (con nombres propios en el Floppy, el Super Floppy, el Pyraminx y el Clover), y la cara de
  cada pieza por los colores del resuelto. Así se comprueba igual en todos los puzzles sin tocar sus motores.
- Algoritmos con rotaciones (x, y, z) a mitad (p. ej. la V-perm): se compara probando las 24 orientaciones del cubo,
  como cuando una persona vuelve a coger el cubo.
- Square-1: con ids (`square1-motor.js`), porque las piezas iguales no se distinguen por colores. Shape mods: con su
  estado por piezas (`cp/co/ep/eo/ct`). Vendados: legalidad giro a giro con `movimientoLegal` (`aplicarSecuencia`
  del modelo vendado no rechaza los giros bloqueados).
- Toda secuencia de dos o más movimientos escrita en los textos tiene que ser un trozo de un algoritmo comprobado del
  mismo tutorial (test aparte). Con eso salieron frases con secuencias sueltas (p. ej. «R U R', R U' R'…») que se
  reescribieron sin ellas.
- Un test comprueba que el comprobador detecta efectos falsos (T-perm que «no cambia aristas», Sune «de la capa D»,
  orden equivocado, giro bloqueado, paridad del Square-1 con cuatro aristas, centros con otro orden…).
- Las etapas de «Practicar» se comprueban contra el modo aprender: el método existe y el nombre de la etapa aparece al
  resolver scrambles con semilla.

## «Ver», «Abrir en la herramienta» y «Practicar»
- «Ver en el puzzle» reproduce en 2D dentro de la tarjeta (sin WebGL ni Worker): desde el caso (algoritmo al revés
  desde el resuelto) o desde el resuelto si el algoritmo es una herramienta (`inicio: 'resuelto'`).
- «Abrir en la herramienta»: `#/wca/3x3?caso=<movimientos>` carga el caso en el editor con un aviso. «Practicar»:
  `?aprender=<método>&etapa=<nombre>` elige el método, carga el scramble, resuelve con el modo aprender y salta a esa
  etapa. La consulta se quita de la URL al aplicarla (no cambia enlaces guardados: solo añade parámetros nuevos).
- Megaminx: no tiene modo aprender, así que su tutorial no tiene «Practicar». Los consejos de los vendados reproducían
  sobre un 3x3 normal (sin los bloques); desde la sesión «conmutadores de vendados» se dibujan con sus bloques.

## Lo que no se hizo
- FTO (se pidió dejarlo fuera). Consejos de los vendados con un ejemplo del 4x4/5x5 (solo el 3x3 con un 2x2x2).

# Sesión «diagramas de los algoritmos» (20/12/2026)

## Calculados, nunca dibujados a mano
- `src/tutoriales/diagrama.js` (en el trozo de los tutoriales; sin dependencias): `crearDiagramas(p)` prepara una vez
  por puzzle la geometría 3D (`vista3D`: centro, normal y vértices de cada pegatina), las piezas (agrupadas por `pieza`,
  como `tests/tutoriales-efecto.mjs`) y sus nombres (UFR, UF…; en Megaminx `U·F·R`; sin nombre si se repiten, como en
  los cubos grandes, o en el Clover). `calcular(alg)` aplica el algoritmo a la **identidad** (cada pegatina, su número):
  sale la permutación de pegatinas y de ahí los ciclos de piezas y los giros en su sitio. Si gira el cubo entero
  (x, y, z), se vuelve a sujetar como al principio (la rotación que deja menos pegatinas de otro color).
- Qué pieza «cambia» se decide por los **colores** (lo que se ve, igual que `efecto`): dos centros iguales que se
  cambian no cuentan. Si a una pieza que cambia le llega otra desde un sitio que no cambia (centros iguales), se empareja
  por colores con la que se va; si le llega una igual (dos aristas iguales del 5x5), se marca como giro (se ve la arista
  volteada), como dice el tutorial (`soloGiran`).
- Sentido de los giros: visto desde fuera de la pieza, con el producto vectorial de los centros de la pegatina de
  origen y la de destino sobre el eje de la pieza. Comprobado con los colores: tras `(R' D' R D)×2` la pegatina U de UFR
  tiene el color de R → la de U baja hacia F → antihorario.
- Los colores que se dibujan son los del **caso** (o los del resuelto si `inicio: 'resuelto'`), con la `vista` del
  tutorial (z2: amarillo arriba): en el origen de cada flecha se ve la pieza que el algoritmo lleva al destino, como en
  los diagramas de PLL y como empieza «Ver en el puzzle».

## Vistas
- **Cenital** (cubos 2x2–7x7 y Megaminx, sin bloques, si todas las piezas que cambian tienen pegatina en la cara U):
  la cara U y las pegatinas laterales de las piezas de esa capa, desplegadas alrededor de la arista que comparten con la
  cara U (giro de Rodrigues sobre la recta de corte de los dos planos) y estrechadas a la mitad, F abajo. Genérico: el
  Megaminx sale con el mismo código (sus caras laterales a 63°).
- **Red** en todo lo demás: la del propio puzzle (`renderizar`), con los colores del caso y un color provisional para
  las grises que se cambia por la variable del tema; las flechas se colocan sobre los centros de las pegatinas leídos del
  SVG (polígonos y caminos con `data-i`; los arcos del Clover, por sus extremos). En los bandaged, siempre la red y
  dibujada por el puzzle con los bloques (`conBloqueos`), unidos como en la herramienta, aunque solo toquen la capa U.
- Una flecha por pieza que cambia de sitio (de la pegatina representante del origen a la del destino: la de U en la
  vista cenital; en la red, la más cercana a U y luego a F); los intercambios, una sola flecha con dos puntas; las demás,
  algo curvas para que las de un ciclo no se tapen. Marcas: arco de 270° con punta (horario / antihorario en pantalla) y
  doble flecha hacia la otra pegatina (volteo).
- «Girar la vista» (solo cenitales): gira el dibujo 90° (72° en Megaminx) por vueltas, como hacer AUF para verlo desde
  donde se aplica; las flechas se recalculan sobre los centros girados (las puntas no se deforman).

## Colores
- Solo van a color las piezas que mueve o gira el algoritmo; el resto, `--color-diagrama-gris` (ink-500, el mismo en
  los dos temas y en todos los diagramas: 4,4:1 sobre el lienzo oscuro y 3,1:1 sobre el claro). Flechas y marcas
  `--color-diagrama-flecha` (ink-950) con halo `--color-diagrama-halo` (blanco del cubo): sobre cualquier pegatina,
  el gris o el lienzo, uno de los dos pasa de 3:1 (test en `tests/diseno.test.mjs` con las paletas de los puzzles de los
  tutoriales). Los colores personalizados de cada puzzle llegan por `api.paleta` (main.js, `paletaEfectiva`).

## Colocación y carga
- Junto al nombre y la notación de cada algoritmo (también en las tablas y en «Con tu cubo»): botón de 96 px (112 en
  `sm`) sobre `bg-lienzo`; al tocarlo, a todo el ancho de la tarjeta (máx. 320 px). La descripción calculada (ciclos con
  nombres, giros y su sentido) va en `aria-label` del botón y `title`; el texto del tutorial se queda debajo, sin cambios.
- Perezosos: `IntersectionObserver` (200 px de margen) dibuja cada uno al verse; los de las tablas plegadas, al abrirlas;
  sin `IntersectionObserver` (jsdom), todos al momento. `crearDiagramas` se hace una vez por puzzle.

## Diagramas del Square-1 (sesión «anclas y diagramas del Square-1», 20/12/2026)
- Diagrama propio, `src/tutoriales/diagrama-square1.js` (su estado son capas de piezas de 30° y 60°, no una lista de
  pegatinas): la capa de arriba vista desde arriba y la de abajo vista desde abajo, una junto a la otra, con la misma
  geometría y el mismo espejo que la vista 2D de la herramienta (`renderizar` del Square-1), la línea del corte (/)
  rayada en las dos (`--color-diagrama-corte` = cube-red, sobre el halo) y la capa del medio debajo (gris; a color y
  con marca de volteo si el algoritmo la voltea, que ninguno de los 7 hace).
- Se calcula con el propio puzzle (modelo de colores, `p.aplicarSecuencia`), no con `square1-motor.js`: el trozo de
  los tutoriales no carga el motor (tablas, solver) y el test sí lo usa, como segundo camino independiente. Cada hueco
  es la casilla donde empieza una pieza en el resuelto (8 por capa; las piezas se distinguen por sus colores, todas
  distintas); un algoritmo que no acabe en forma de cubo no tendría diagrama (ninguno de los tutoriales).
- Como los demás: colores del caso que resuelve el algoritmo (el algoritmo invertido aplicado al resuelto), solo a
  color lo que se mueve, flechas del hueco de origen al de destino (dos puntas en los intercambios, de `diagrama.js`,
  que ahora exporta `flecha` y `marca`), nombres UF, UFR… en la descripción (`aria-label` y `title`), mismo botón,
  tamaño y ampliación. Sin «Girar la vista» (el Square-1 no tiene AUF de 90°).
- Comprobación (`tests/diagramas.test.mjs`): contra el motor de ids, piezas a color = huecos que cambian, flechas =
  dónde acaba cada pieza, capa del medio; el caso se resuelve con el algoritmo; SVG con los colores del caso, el gris del
  tema, las flechas y el corte; y el `efecto` del tutorial (esquinas y aristas). Sabotajes: el algoritmo cambiado
  (último giro), otro algoritmo, flechas al revés, pieza de menos, pieza gris a color, flecha de menos.

## Sin diagrama (se queda con el texto)
- **Axis** (1 algoritmo): estado por piezas (`cp/co/ep/eo/ct`) y lo único que hace es girar centros, que en su dibujo 2D
  no se distinguen por pegatinas numeradas.

## Cómo se comprueba
- `tests/diagramas.test.mjs`: para los 169 algoritmos con diagrama, (1) las piezas a color = las que cambian según los
  colores tras aplicarlo (`tutoriales-efecto.mjs`, otro camino que la permutación); (2) cada una es destino de una flecha
  o una marca, una sola vez; (3) lo que había en el origen de cada flecha está en su destino tras el algoritmo; (4) las
  marcadas no se mueven, giran, y en ese sentido (ángulo con `atan2` en el plano de la pieza); (5) lo que dibuja coincide
  con el `efecto` escrito en el tutorial (tipos, piezas por nombre, solo giros, capa, caras que respeta); (6) en el SVG,
  las pegatinas a color son exactamente las de las piezas afectadas, con el color del caso, y el resto lleva la variable
  del gris; las flechas y marcas del SVG son las calculadas (también girado); (7) el algoritmo aplicado a los colores
  del diagrama da la base. Sabotajes: el diagrama de la T-perm con la Y-perm, flechas al revés, giro cambiado, pieza de
  menos, una pegatina gris a color y una flecha borrada. Cambiar la T-perm de `algoritmos.js` por la Ua hace fallar el
  test (comprobado).

# Sesión «quitar el modo Aprender» (22/12/2026)
- **Por qué**: el modo Aprender aplicaba los tutoriales a un caso concreto, paso a paso, y no dejaba libertad: se seguía una
  solución hecha, no se aprendía. Decisión de Óscar. Tutoriales (`#/tutoriales`) queda como el único sitio para aprender. No
  volver a proponerlo para los puzzles que no lo tenían (Megaminx, 6x6/7x7, FTO, cuboides, shape mods, siameses).
- **Qué se conserva**: solo `algoritmos.js`, lo único que usaba Tutoriales; pasa a `src/tutoriales/` con los mismos algoritmos y
  orden. Los solvers no usaban nada de `src/aprender/` (la dependencia era al revés).
- **Qué se quita**: guion, motor, objetivos y métodos; `metodosAprender`/`aprender` de la interfaz de puzzle y la operación del
  Worker; el selector «Solución», la explicación y el resaltado de piezas de la herramienta; «Practicar» de los tutoriales (no
  llevaba a otro sitio que al modo Aprender). La vista 3D conserva `resaltar` (bloqueos y «Colocar piezas»).
- **Portada**: el titular sigue siendo «Mezcla. Resuelve. Aprende.»; la función «Modo aprender» y el paso 04 hablan ahora de
  Tutoriales y los enlazan.
- **Rutas**: el modo no tenía ruta propia, sino parámetros de la herramienta: `#/<catálogo>/<id>?aprender=…[&etapa=…]` →
  `#/tutoriales/<tutorialDe>` o, sin tutorial (FTO, siameses) o sin puzzle, `#/tutoriales`. Lo hace `leerRuta` con `rutaAntigua`,
  como las rutas en inglés. La etapa se pierde: las etapas de los tutoriales no tienen ancla.
- **Datos guardados**: `cubo-solver:metodos` (localStorage) ya no se lee ni se escribe; no se borra de los navegadores.
- **Tests**: la cobertura de las OLL (216 casos) y las PLL (288), que estaba en `aprender.test.mjs`, pasa a
  `tests/ultima-capa.test.mjs`, sin el motor que se ha borrado. `oll-numeros`, `tutoriales` y `diagramas` solo cambian el import,
  salvo la parte de `tutoriales` que comprobaba «Practicar». El de nombres propios de los colores comprueba ahora los mensajes.

# Sesión «mantenimiento: pendientes pequeños» (22/12/2026): diagrama del Axis

- **Ya tiene diagrama** (`src/tutoriales/diagrama-shapemod.js`), así que todos los algoritmos de Tutoriales tienen el suyo.
  Aparte de `diagrama.js` por lo mismo que el Square-1: su estado va por piezas.
- **Calculado**: se aplica el algoritmo al resuelto y se mira cuánto gira cada centro. Si se mueve otra pieza no hay diagrama
  (quedaría a medias). Se dibuja el modelo 3D del puzzle proyectado: a color, los centros que giran; el resto, en gris.
- **Una marca por centro que gira**, sobre sus pegatinas: arco con punta en un cuarto de vuelta (horario o antihorario visto
  desde fuera) y dos arcos que se persiguen en la media vuelta, donde el sentido da igual. El del tutorial es media vuelta.
- **Solo las vistas (delante, detrás) con algún centro que gira**, algo inclinadas hacia él: en la vista 2D normal el centro es
  pequeño y la marca lo tapaba.
- **Test por otro camino**: el ángulo entre las caras del centro antes y después, medido en la geometría 3D, no los contadores
  del estado. Con cuartos de vuelta en los dos sentidos y sabotaje (otro algoritmo, sentido cambiado, centro o marca de menos).

# Sesión «repaso general, parte 2» (23/12/2026): textos de los tutoriales
- Diez correcciones (TUT-1 a TUT-10), cada una comprobada sobre el modelo en `tests/tutoriales.test.mjs` o `tests/diagramas.test.mjs`: también
  las frases que dicen qué caso sale o con qué frecuencia, no solo los algoritmos.
- 2x2 Ortega: los PBL dicen qué pareja hay arriba y abajo (`parejas`), y el caso que faltaba es `x2 R U' R F2 R' U R' x2`.
- En los diagramas, un volteo se reconoce por las pegatinas y no se dibuja como un giro; el comprobador tenía la misma suposición.

# Sesión «notación con flechas» (28/12/2026)
- **Un solo dibujante para todos los puzzles**, sobre `vista3D` y `giro3D`: la capa, el eje y el ángulo son los de la animación 3D.
- **El puzzle, antes del giro**, no a medias: en pequeño, una capa a medio girar mezcla los colores y no dice cuánto falta. A color, lo que se
  mueve; lo demás, en el gris de los diagramas (se sabe qué se mueve sin mirar la flecha ni distinguir colores).
- **La flecha recorre el ángulo real** por fuera de la capa; con **144° o más, punta doble** (R2, U2, `/`, el Clover). Debajo, los grados y el
  sentido. Entre varias alturas y principios se elige el arco que no queda tapado y pasa sobre la propia capa.
- **La cámara de siempre**, para no cambiar de punto de vista; desde detrás (y se dice) solo si lo que se mueve ocupa menos del 2 % del
  dibujo: DB en el Clover y alguna cara de abajo del Megaminx.
- Contraste: la flecha y el halo de los diagramas, que ya se comprueban con todas las paletas y los dos temas (`tests/diseno.test.mjs`).
- **A la vista, uno de cada tipo**; el resto de los que usan los algoritmos, plegado. En el Square-1 cada (x,y) cuenta como un giro.
- Se amplían como los diagramas (en su sitio, ocupando la fila), con la explicación en palabras.
- El modelo de los cuboides describía U' como 270° en el sentido de U: el dibujo toma el camino corto. Lo encontró el test (corregido en la sesión «repaso de lo nuevo»).
- **Test por otro camino**: se lee la flecha del SVG, se deshace la proyección, se giran las pegatinas a color con el ángulo medido y se compara
  con `aplicarMovimiento`. Sabotajes: flecha al revés, pieza de menos y giro sin dibujar.

# Sesión «repaso de lo nuevo» (28/12/2026)
- **FTO, qué cara va arriba**: mezclado no hay cara blanca. Vale cualquiera de las cuatro con triángulos blancos, verdes, grises o naranjas; con una del otro grupo (12 de
  las 24 formas de cogerlo) la primera arista amarilla entra volteada y no hay salida. El test lo prueba desde las 24, con los colores leídos del texto.

# Sesión «remates del repaso» (28/12/2026): notación
- **Desde qué lado se dibuja un giro** (sustituye al 2 % del dibujo): si con la cámara de siempre se ve menos de **1/10 de la capa** (superficie de sus
  pegatinas en el dibujo entre la que tienen), desde detrás o desde abajo, lo que enseñe más, y se dice al pie y al ampliar.
- Se mide sobre la propia capa y no sobre el dibujo entero: la punta del Pyraminx ocupa un 11 % como mucho desde cualquier lado, y el Skewb B, que apenas
  enseña su capa, un 12,5 %. Con el 10 % del dibujo cambiarían las puntas y no el Skewb B.
- Cerca del corte: 6x6 B (9,7 %) cambia; Axis B (10,6 %) y 5x5 B (10,8 %), no.
- Las tres cámaras tienen lo de arriba arriba y ninguna es un espejo. El test lo comprueba y mide la capa en el SVG, en todos los tutoriales del índice.
- **Ampliar, en una hoja encima**, como «Colores», y no con `grid-flow-row-dense` (la propuesta): quitaba el hueco, pero las demás tarjetas seguían
  moviéndose. Se cierra con ✕, Escape, tocando fuera o el dibujo; el foco vuelve al dibujo, a la misma altura de la pantalla. En apaisado, el texto al lado.
- La barra de scroll solo se reserva si ocupa sitio: `scrollbar-gutter` siempre puesto movía la página 7 px donde no la hay.
- Los diagramas de los algoritmos se siguen ampliando en su tarjeta.
