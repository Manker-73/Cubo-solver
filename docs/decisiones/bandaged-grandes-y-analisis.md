<!-- índice: Decisiones: 4x4/5x5 bandaged, geometrías y análisis -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Noche 13, validador con muchas geometrías, 509 giros, scramble práctico y análisis que no acaba. Texto movido sin cambios, en orden cronológico.

# Noche 13: 4x4 y 5x5 vendados (24/11/2026)

## Paso 0: la trampa de `vista3D`
El envoltorio de bloqueos definía siempre `vista3D`, aunque el puzzle de debajo no la tuviera (la interfaz habría creído que había 3D). Ahora solo existe si el de debajo la tiene (`PuzzleVendado.vista3D` pasa a opcional en los tipos). Test con el 3x3 sin `vista3D`: el envoltorio no la tiene, y el dibujo 2D, el scramble y la solución siguen funcionando; sin el arreglo, el test falla.

## Identidad de las piezas iguales
- **El problema**: en el 3x3 cada pieza se deduce de sus colores. En el 4x4 hay cuatro centros de cada color (en el 5x5, cuatro en X y cuatro en cruz por color) que no se distinguen; con bloques, sí importa cuál es cuál (un centro blanco pegado a una wing y otro suelto se ven igual). Las wings no son problema: no se pueden voltear en su sitio, así que el orden de sus dos colores las distingue (24 distintas).
- **Decisión**: dentro del modo vendado, el estado no es de colores sino de **identidades**: `estado[posición] = número de la pegatina que hay ahí` (la pegatina i es la que está en la posición i en el resuelto; su color es ⌊i / N²⌋). Los giros mueven los números como movían los colores; el dibujo, la vista 3D y «resuelto» se calculan con los colores de siempre. Es un puzzle base propio (`crearCuboConIdentidad`, ids `vendado-4x4` y `vendado-5x5`, en `src/puzzles/nxn-identidad.js`) que envuelve al 4x4/5x5 normal: sin bloques delega en su solver pasando a colores (su solución vale para el estado de identidades). Se descartó llevar la identidad «aparte» del estado de colores: todas las funciones que reciben un estado (Worker, reproductor, editor, URL) tendrían que llevar las dos cosas.
- **Pintar un estado mezclado: desactivado**, con un mensaje («no se puede pintar: hay centros del mismo color y, con colores, no se sabe cuál es cuál»). No hay forma de deducir la identidad de los centros sin ambigüedad (tampoco eligiendo «la más probable»: con bloques, la elección decide si el estado es alcanzable). El estado siempre sale de giros (scramble, cargar, reproducir).
- **«Resuelto»** = cada cara de un color y, si hay bloques con piezas iguales, cada uno de esos bloques en las posiciones del resuelto. Lo segundo lo encontró un test: en el 5x5, un bloque centro fijo + centros en X y en cruz girado en su sitio tiene los mismos colores, pero otro pegado.

## Giros y legalidad
La regla es la de siempre (un giro es legal si mueve todas las piezas de cada bloque o ninguna), con los mapas y capas que da el soporte: caras, anchos (`Uw`, `3Uw`), capas interiores (`2U`, notación SiGN) y rotaciones. El test compara `movimientoLegal` con la regla aplicada directamente a los puntos de cada bloque, con todos esos giros, en todas las configuraciones.

Las búsquedas usan un conjunto reducido de giros; está demostrado (y comprobado con BFS) que no se pierde nada:
- **4x4** (N par): giros de U, R y F de 1, 2 y 3 capas (27). La esquina DBL no se mueve nunca y fija la orientación (el estado se normaliza con la rotación que la deja en su sitio). Los bloques son conexos por caras, así que un bloque que tiene piezas a ambos lados de un plano de corte tiene dos piezas vecinas a ambos lados: un giro de las capas i..j es legal ⇔ ningún bloque cruza los dos planos que lo limitan. Por eso cualquier giro (una capa interior `2U` = `Uw U'`, una cara opuesta `D` = `3Uw` salvo la rotación `y`…) es, salvo una rotación, un producto de giros de búsqueda legales a la vez que él.
- **5x5** (N impar): los centros fijos quedan fijos (como en el 3x3) con los giros de las 6 caras de 1 y 2 capas **y las capas interiores `2U`…** (54). Las capas interiores no sobran: el núcleo está unido a los seis centros fijos, así que un bloque `U + núcleo + D` cruza los planos de la capa 2 sin tener piezas en ella. Ahí `2U` es legal aunque `U` y `Uw` no lo sean. Con eso, todo giro de capas contiguas (también las que contienen la capa del medio, que son una rotación por el resto) se escribe con giros de búsqueda legales.
- Comprobación (test): en configuraciones pequeñas, BFS con **todos** los giros con nombre (caras opuestas, anchos de N−1 capas, capas interiores y rotaciones), normalizando la orientación, llega exactamente a los mismos estados que el BFS con los giros de búsqueda. En el 5x5 con `U + núcleo + D`, `2U` es legal y `U`, `Uw` no.
- **Notación**: en el 4x4, `3Uw` es `D` más una rotación `y` (libre). Las soluciones y los scrambles se escriben con `D` y los giros siguientes se traducen a la orientación nueva (`notacion` del soporte); el estado final es el resuelto girado. Test: 30–200 secuencias al azar dan el mismo estado salvo rotación y nunca queda un `3Xw`.
- Redundancias: con varias familias por eje (U, Uw, 3Uw), `U Uw D` no es redundante (cada plano de corte cambia de ángulo) y el criterio «tres del mismo eje» del 3x3 no sirve. Para el 4x4 y el 5x5: redundante si en un tramo de giros del mismo eje se repite una familia. Las reglas internas (forma canónica, palabra reducida del paseo, `redundante` del BFS) se escribieron de forma que en el 3x3 dan exactamente lo mismo que antes.

## Reglas de validación de los bloques
- **Vecinas** = cubies que comparten una cara (la misma regla que el 3x3). En el 4x4 eso deja fuera: esquina y centro (solo un vértice), centros en diagonal y **centros de caras distintas** (en un 4x4 nunca se tocan).
- **N par: no hay núcleo ni centro fijo.** No se puede pegar nada «al núcleo» ni unir centros opuestos directamente; solo a través de una cadena de piezas de la superficie (que sí es un bloque válido, como en el 3x3 desde la noche 10).
- **N impar**: un punto sin pegatina para el núcleo, vecino **solo de los seis centros fijos** (están montados sobre él). Así se pueden unir centros opuestos a través del núcleo (`U + núcleo + D`, como el Bandaged Cube de Meffert en el 3x3). El núcleo no es vecino de los centros en X ni en cruz.
- **Totalmente bloqueado** ⇔ cada plano de corte (3·(N−1)) lo cruza algún bloque; basta un plano libre para tener un giro. Test: con todas las piezas en un bloque, bloqueado; con todo menos la capa U, solo gira U.

## Recuento: estados distinguibles
- Como en el 3x3, estados (con identidades) = |geometrías| · |grupo de la fase 2|. Pero eso cuenta como distintos estados que se ven igual (centros del mismo color cambiados).
- Dos estados se ven igual si se pasa de uno a otro cambiando entre sí piezas iguales sin cambiar qué posiciones están pegadas. Sea **K** el conjunto de esos reetiquetados h con los que el resuelto (reetiquetado) sigue siendo alcanzable. Reetiquetar conmuta con los giros y no cambia la legalidad, así que K es un grupo y cada estado alcanzable tiene exactamente |K| versiones alcanzables con su aspecto: **distinguibles = estados / |K|**.
- |K| = |K libres| · n_bloq:
  - **K libres** (centros iguales que no están en ningún bloque): son los elementos del grupo de la fase 2 que solo mueven esos centros (Gc) y conservan los colores. Para tener Gc, la cadena de Schreier–Sims empieza por **todos los demás puntos** (prefijo de la base): los niveles siguientes son exactamente Gc. |K libres| = |Gc| / |órbita de la coloración|. Si Gc contiene el alternado de cada una de sus órbitas (se comprueba con el orden del subgrupo que solo mueve esa órbita: ≥ n!/2) y en cada órbita se repite algún color, la órbita es «todas las colocaciones con los mismos colores en cada órbita» (un multinomial por órbita). Si no se cumple, el número se marca como aproximado (no ha pasado en ninguna configuración probada).
  - **n_bloq** (centros iguales dentro de bloques): se enumeran los reetiquetados que llevan cada bloque, por una rotación rígida, sobre otro de la misma forma y colores (o sobre sí mismo), y para cada uno se comprueba si el resuelto así reetiquetado es alcanzable salvo un reetiquetado de los libres: geometría en la tabla, transporte por el camino del árbol y criba por los niveles del prefijo; el resto solo mueve centros libres y vale si cada órbita de Gc conserva sus colores.
- **Comprobación**: sin bloques salen exactamente las cifras publicadas: 4x4 **7.401.196.841.564.901.869.874.093.974.498.574.336.000.000.000** y 5x5 **282.870.942.277.741.856.536.180.333.107.150.328.293.127.731.985.672.134.721.536.000.000.000.000.000**. En los espacios pequeños, el BFS completo da los mismos estados y el mismo número de aspectos distintos (colores + qué posiciones están pegadas), también con |K| = 4 (un bloque de los cuatro centros de U que puede girar con el resto resuelto).
- **Schreier–Sims aleatorio**: el determinista tardaba 1,5–3 s en el 4x4 y 10–16 s en el 5x5. Con piezas iguales se usa el aleatorio: los lazos del más corto al más largo hasta que 3.000 seguidos no amplían el grupo, elementos al azar del grupo (product replacement) hasta que 50 seguidos no lo amplían, y 5.000 lazos más al azar que tienen que estar dentro. Si el grupo construido fuera menor, un elemento uniforme del grupo de verdad caería fuera con probabilidad ≥ 1/2, así que el orden es exacto salvo con probabilidad ≤ 2⁻⁵⁰. Test: da lo mismo que el determinista y que otra semilla. El 3x3 sigue con el determinista (mismas cifras publicadas).

## Solver
- **Espacio pequeño** (BFS completo de hasta 2 millones de estados con identidades): solución **óptima a la vista**. La distancia del BFS es a «el resuelto con estas etiquetas», pero se puede acabar en cualquier reetiquetado de K: los estados con el aspecto del resuelto se buscan en la tabla (son |K|, se comprueba) y se resuelve el reetiquetado de S más cercano. Test: en todos los estados de dos configuraciones pequeñas por tamaño, la longitud es la del BFS de aspectos (en el 4x4 «casi bloqueado» el diámetro baja de 18 con etiquetas a 12 a la vista).
- **Espacio grande: estrategia B con tablas de Minkwitz** (`src/core/minkwitz.js`). Ni la búsqueda directa ni la fase 2 por IDA* llegan a resolver un 4x4 (sin solución en 30 s, medido): solo sirven cerca del resuelto. La fase 2 (desde la geometría resuelta) es un problema de grupos de permutaciones con generadores conocidos y legales: los lazos del BFS de geometrías, que son palabras de giros legales (camino del árbol + giro + camino de vuelta). Minkwitz (1998) da, para cada pieza en el orden de una base, una tabla de palabras cortas que la llevan a su sitio sin mover las anteriores; resolver es aplicar una entrada por pieza. Las tablas se llenan cribando productos al azar de generadores y productos de dos entradas, quedándose con la palabra más corta.
  - **Legalidad**: las entradas son lazos (salen y vuelven a la geometría resuelta), y la legalidad solo depende de la geometría, así que cualquier entrada es legal desde cualquier estado de la fase 2. Las palabras se simplifican uniendo giros de la misma cara dentro de un tramo del mismo eje: los giros de un eje no cambian qué planos de ese eje cruzan los bloques, así que la legalidad de cada giro no depende de su orden dentro del tramo.
  - **Generadores cortos**: con miles de geometrías hay cientos de miles de lazos de hasta 2·diámetro+1 giros. Se ordenan por longitud y se toman 200, 400, 800… hasta que el grupo que generan tiene el orden de la fase 2 (en el 5x5 «varios», de no llenar las tablas a ~460 giros por solución).
  - **Orden de la base** (medido): al final van las piezas con 3-ciclos puros cortos (wings, centros en X); las últimas tablas solo admiten elementos que no mueven nada más. En el 5x5, con las aristas centrales y los centros en cruz al final, las tablas no se llenaban en 6 s y las soluciones salían de 1.400–2.800 giros (o ninguna); al principio, se llenan en 3 s y bajan a ~400. En el 4x4, esquinas–aristas–centros fue lo mejor medido (con las aristas al final, un 25 % más largo).
  - **Límite de longitud** de lo que se criba: 60 (con 250, un 15 % más largo en el mismo tiempo), salvo en un modo de rescate al final si falta alguna entrada (se admiten palabras largas en los niveles que faltan; la mejora las acorta).
  - **Centros iguales**: en el nivel de un centro suelto vale cualquier centro libre de su color; se elige el de palabra más corta (si con eso se llega a un nivel sin entrada, se resuelve sin elegir). De ~700 a ~510 giros en el 4x4.
  - **Varios intentos**: además se prueba a empezar por un lazo corto (prefijo) y se queda la más corta; y se combinan varias soluciones de la fase 1. La frontera entre fases se recoloca tras simplificar la unión.
  - **Nunca se muestra una solución sin comprobar**: el envoltorio aplica la solución giro a giro sobre el estado del usuario (cada giro legal en su momento, ningún bloque roto, final resuelto) antes de devolverla; si no pasa, devuelve un error y no la solución. La de la otra estrategia (que la interfaz deja ver) también se comprueba.
- Tiempos: tablas de Minkwitz 3 s (más 1–2 s del resto del análisis) por configuración; resolver, ~1 s.

## Scramble
- Espacio pequeño: estado uniforme de la tabla del BFS (uniforme también a la vista: cada aspecto tiene |K| estados), descartando los que están a menos de 2 giros **a la vista**.
- Espacio grande: el paseo al azar perezoso de pasos fijos de siempre. Medido con `scripts/mezcla-bloqueos.mjs 1500 4x4` y `5x5`: el criterio del 3x3 (TV por pieza) no sirve en el 4x4 (con 24–72 posiciones por pieza, el ruido de muestreo es ~0,07 y «pasa» con 25 pasos). Se añadió un criterio escalar con poco ruido: la media de piezas que se ven en su sitio, frente a paseos de 6.400 pasos, con margen de 3 errores estándar. Hacen falta 50–100 pasos en todas las configuraciones medidas; se usa **max(200, 4·d²)** (el doble), que da scrambles de ~140 giros en el 4x4. En el 3x3 nada cambia (max(80, 4·d²)).

## Interfaz
- Bandaged Cubes tiene un selector 3x3 / 4x4 / 5x5. La URL lleva el puzzle (`#/bandaged?puzzle=4x4&bloqueos=…`); sin `puzzle`, el 3x3, así que los enlaces de antes siguen igual (test). Las firmas del Bandaged Cube Explorer son solo del 3x3: en el 4x4 y el 5x5 no aparecen y una `firma=` en la URL se ignora.
- Cada puzzle recuerda sus bloques (al cambiar de uno a otro y en el navegador; la clave del 3x3 es la de siempre). Las configuraciones guardadas llevan su puzzle (las de antes, sin él, son del 3x3).
- El editor de bloques es el mismo: se toca el cubo resuelto en 2D o 3D. Pintar el estado: desactivado en el 4x4 y el 5x5, con el motivo en lugar de la paleta y al tocar una pegatina.
- El análisis dice los estados distinguibles (y los que serían contando los centros iguales como distintos) y avisa de que las soluciones de los espacios grandes son largas.

## Lo que no funcionó / límites
- **Búsqueda directa e IDA* en espacio grande**: sin solución en 30 s para un 4x4 mezclado con una sola pareja (medido); por eso Minkwitz.
- **Minkwitz con palabras sin límite / con los lazos largos / rellenando con palabras largas desde el principio**: tablas con entradas de cientos de giros (media 105) y soluciones de 700–900.
- **Vendados reales que simulan cuboides** (twistypuzzles: «2x4x4 (bandaged 4x4x4)», «3x4x4 (bandaged 4x4x4)», Cubetwist): pegan por parejas las piezas a ambos lados de uno o dos cortes, así que **todas** las piezas están en bloques y la geometría es casi el estado entero: más de 400.000 geometrías (límite del BFS) en 40 s. Sin la tabla completa de geometrías no hay estrategia B ni tablas de Minkwitz, y el solver no llega. Se pueden construir con `bloquesSinCortes` (en `nxn-identidad.js`), pero no están entre los ejemplos de la interfaz. Para esos haría falta tratar los bloques como piezas de un puzzle reducido (pendiente).
- **Ejemplos reales en la interfaz**: los vendados de 4x4 y 5x5 más conocidos (AI Cube, Wall Cube, Chimera…) tienen patrones que no encontré descritos con exactitud pieza a pieza, o son de los que todas las piezas están en bloques (ver el punto anterior). Los ejemplos de la interfaz son configuraciones propias (pareja, barra, bloque de centros, varios bloques y, en el 5x5, centros opuestos por el núcleo).

## Sesión «orden de Bandaged Cubes» (24/11/2026)
- **Orden por sección moviendo los nodos, no con CSS `order`.** Antes, Tus bloques iba primero solo por `order: -1`: se veía primero pero el tabulador (y un lector de pantalla) lo recorría el último (Scramble → Resolver → Tus bloques; lo detectó la comprobación en Chromium). Ahora `ordenarPaneles(seccion)` (main.js, llamado desde `aplicarRuta`) coloca los paneles: en Bandaged Cubes, Tus bloques → Resolver → Scramble; en WCA Puzzles, el orden de siempre. Se mueven los mismos nodos (no se recrean): escuchadores, estado y lienzos WebGL se conservan, y la prueba de humo lo comprueba (mismo `#vista-editor` al ir y volver).
- **Envoltorio `.paneles-par`** (Tus bloques + Resolver en Bandaged; Scramble + Resolver en WCA). En WCA es `display: contents`, así que la maqueta de WCA es exactamente la de antes (la misma rejilla `auto-fit` de dos columnas). En Bandaged, desde **1000 px** es una rejilla de dos columnas iguales (el cubo del Resolver a la derecha) y el Scramble va debajo a todo el ancho; por debajo, una sola columna en el mismo orden (tablet y móvil). Elegí 1000 px porque con el padding de la app cada columna queda en ~460 px, donde el 3D (380 px de alto) y los botones del Resolver aún caben en una fila o dos; a 900 px el panel de bloques se volvía demasiado estrecho para sus filas de botones.
- **«Tus bloques» más alto que el cubo** (pasa en cuanto hay 3–4 bloques o se abre «Guardar, compartir e importar»: 1.163 px frente a 687 del Resolver en el 3x3 con «Varios bloques»). En escritorio el panel Resolver es `position: sticky; top: 16px`: al bajar por la lista el cubo sigue al lado y se puede seguir tocando piezas. Por qué el panel entero y no solo el lienzo: un lienzo fijo se montaría sobre los botones y la solución que tiene debajo. Por qué dentro de `.paneles-par`: un elemento sticky no sale de su contenedor, así que el Resolver nunca baja hasta tapar el Scramble (comprobado en Chromium). Solo se fija si **cabe entero en la ventana** (clase `.cabe`, que pone un `ResizeObserver` en main.js): con una solución larga mostrada (cientos de giros en el 4x4/5x5) el panel es más alto que la pantalla y fijarlo escondería su propio final (reproductor) hasta acabar la lista. En móvil y tablet no hay nada fijo.
- No he tocado nada de la lógica de bloqueos, solvers ni scrambles: solo plantilla, CSS y `ordenarPaneles`/`vigilarResolverFijo` en main.js.

# Sesión «validador con muchas geometrías» (25/11/2026)

## El fallo
Configuración: 5x5 con 16 bloques (las tres columnas de centros de F, R, B y L, cada una pegada a la arista de D de debajo, y las cuatro aristas verticales con su esquina de D: 16 barras de 4 piezas). Scramble de la propia app: `2R2 2B 2F' Fw' F Bw2 B2 R2 2B2 Bw' Fw F B L' B`. Al cargarlo en Resolver: «Este estado no es posible» + «No se pudo comprobar la forma (demasiadas geometrías)».

## Diagnóstico (con datos)
- **El estado es alcanzable**: cada giro del scramble es legal en su momento y los bloques siguen enteros (test «el scramble de la app … se carga sin errores», `aplicarComprobando` giro a giro).
- **Causa**: el BFS de geometrías se cortaba en 400.000 (`LIMITES.geometrias`) a distancia 7. La geometría del estado no estaba en esa tabla incompleta, y `analizar` devolvía `valido: false` con el texto «No se pudo comprobar la forma»; la interfaz trata todo `valido: false` como «Este estado no es posible». Es decir: **se rendía al llegar al límite del BFS y lo trataba como «no alcanzable»**. Con el código de antes, el test nuevo falla (`valido` es false).
- **Geometrías: 80.452.680 exactas, diámetro 31.** BFS en C fuera de la app (cada barra se codifica por su colocación: 16 o 24 colocaciones por clase; la geometría = el conjunto de colocaciones de cada clase, en el sistema combinatorio: 51 bits) en 4 min y ~1,5 GB. Los niveles 0–9 coinciden con el BFS de la app (1, 36, 494, 3.656, 19.662, 79.166, 242.184, 614.385, 1.265.592, 2.308.108); el más poblado es el 14 (10.301.832). La estimación por muestreo que hice antes (`scripts/geometrias-bloqueos.mjs`: 36 millones, IC 95 % 32–42 M) **se quedó en menos de la mitad**: los paseos de 25.600 pasos no mezclaban la geometría (ver «Mezcla»). Lo dejo como aviso: un intervalo de confianza no protege de un muestreo sesgado.
- **Grupo de la fase 2: 14.092.289.066.888.331.264.000 (demostrado)**: |R| · |H0| con R = 13.824 permutaciones de las barras y |H0| = 1.019.407.484.583.936.000 (ver «Cota superior»). Estados = 80.452.680 · 1,409·10²² ≈ 1,134·10³⁰ (contando los centros iguales como distintos).

## Tres resultados del validador
`validar(estado, { secuencia })` devuelve `resultado`: **'valido'** (demostrado: hay un camino de giros legales), **'imposible'** (demostrado) o **'sin-comprobar'**. `valido` es true solo con 'valido'; 'sin-comprobar' lleva `avisos` y ningún error, y la interfaz lo muestra como aviso (`.mensaje.aviso`) y **deja resolver**: si sale una solución, se comprueba giro a giro, y eso demuestra que era alcanzable.
- Imposible (demostrado): el validador del cubo sin bloques (colores, paridades), bloques rotos, geometría fuera de la tabla **completa**, o fuera del grupo de la fase 2 sabiendo que el grupo encontrado es el entero (BFS completo y exacto, o cota superior alcanzada).
- Sin comprobar: no se encuentra a tiempo un camino de la geometría a la tabla, o el estado no está en el grupo encontrado y no se sabe si ese grupo es el entero. Antes, ese segundo caso (posible en el 3x3 con más de 300.000 lazos) se daba como **válido** sin serlo; ahora es «sin comprobar». En los scrambles de las configuraciones de siempre no cambia nada (están en el grupo).
- **Un scramble de la app cargado sin tocar es alcanzable por construcción**: `main.js` guarda la secuencia al pulsar «Cargar scramble actual» y la manda al validar y al resolver; el Worker aplica la secuencia al resuelto con giros legales y comprueba que da exactamente ese estado. Si el usuario lo ha editado, no coincide y se valida como siempre (la comprobación está en el Worker, no en la interfaz).

## Alcanzabilidad sin enumerar las geometrías
- **Método: búsqueda best-first (A* con peso, f = g + 2·h) desde la geometría del estado hasta cualquier geometría de la tabla** (la bola de radio ~7 que sí cabe), y de ahí el camino del árbol. h = suma, por bloque, de la distancia de su colocación a la casa más cercana de un bloque de su clase moviéndolo solo a él (16 y 24 colocaciones por barra; se calcula al analizar). Luego se lleva el estado a la geometría resuelta por ese camino y se mira si está en el grupo de la fase 2.
- **Por qué esto y no IDA* o BFS desde los dos extremos**: no hace falta el camino más corto, solo uno legal, y la bola ya es un BFS desde la resuelta de 400.000 nodos (el «otro extremo» ya está hecho). Una cota admisible (máximo por bloque) da 1: IDA* no podaría nada. Medido: 50 geometrías de paseos de 200 / 5.000 / 30.000 pasos, todas encontradas, 5 / 45 / 78 ms de media (máx. 0,6 s). Con la voraz pura (f = h) los caminos salían de ~63 giros (máx. 157) en geometrías mezcladas; con f = g + 2·h, ~20 (máx. 27; la distancia exacta media es 14,5) y más rápido. Límite: 3 s al validar; si no llega, 'sin-comprobar'.

## Grupo de la fase 2 cuando el BFS no cabe
- **Los lazos de la bola no generan el grupo entero**: con las aristas de los 400.000 nodos salía 3,9·10²⁰ (36 veces menos). Se añaden **lazos al azar** (paseo perezoso de 400 pasos + vuelta con el buscador, comprobados giro a giro) de 40 en 40 hasta llegar a la cota (118–158 lazos en el 5x5).
- **Cota superior**: todo lazo es un elemento del grupo SIN bloques que lleva cada barra, ranura a ranura, sobre una barra de su clase. Esos elementos son |R| · |H0|: H0 = estabilizador punto a punto de las ranuras (cadena con prefijo), R = permutaciones de las barras (dentro de cada clase) que algún elemento del grupo sin bloques realiza. |R| se cuenta sin enumerarlo (R es un grupo: producto de las órbitas de cada barra fijando las anteriores, decidiendo cada una con una búsqueda en profundidad que criba la imagen de las ranuras nivel a nivel). Si el grupo encontrado tiene ese orden, es el entero: `info.grupoFase2Exacto`. 5x5 de 16 barras: R = 13.824 (de 4!⁴ = 331.776); 2x4x4: R = 8,19·10¹² y |g2| = 1,65·10¹⁷.
- **Un fallo que encontré en `completarAleatorio`**: la tupla del product replacement se llenaba solo con los 30 primeros generadores. Con miles de lazos, esos 30 pueden generar un subgrupo propio y la cadena se da por completa sin estarlo (aquí, un factor 3: la misma cadena daba 1,3·10²⁰ o 3,9·10²⁰ según el orden de la base). Opción nueva `todos`: la tupla empieza con subproductos aleatorios de TODOS los generadores (Babai). Solo se usa en el caso nuevo; sin la opción, todo igual que antes (las configuraciones de la noche 13 están contrastadas con BFS y con el Schreier–Sims determinista, así que no las toco, pero queda anotado como riesgo en configuraciones con muchos lazos).

## Mezcla y longitud del scramble
- **Sí: los 15 giros salían cortos por el diámetro**. Con la tabla cortada, `diametroGeometria` = 7 (el de la bola) y max(200, 4·7²) = 200 pasos del paseo perezoso → palabra reducida de ~14 giros.
- **Medido** (criterio de `mezcla-bloqueos.mjs`, piezas en su sitio frente a paseos muy largos): 200 pasos → 34,3 piezas en casa; 12.800 → 25,8; 102.400 → 21,2; 204.800 → 21,0 (convergido). Y la geometría, con la distribución EXACTA de la distancia (BFS en C) como referencia: TV 0,62 / 0,29 / 0,19 / 0,066 / **0,040** / 0,033 con 1.600 / 12.800 / 25.600 / 102.400 / **204.800** / 409.600 pasos. El criterio por proyecciones que probé antes (TV de la colocación de cada barra frente a paseos de 25.600) «pasaba» con 6.400 pasos: comparaba contra una referencia que tampoco estaba mezclada. Lo que no funcionó, anotado.
- **Scramble nuevo cuando el BFS no cabe** (y el grupo es exacto y hay tablas de Minkwitz): estado = h uniforme en el grupo de la fase 2 (elemento uniforme de la cadena) seguido de un paseo perezoso de **409.600 pasos** (el doble de lo medido) para la geometría; el scramble es la **inversa de una solución rápida** de ese estado (camino de geometría + Minkwitz), comprobada giro a giro. Dada la geometría, el estado es uniforme (h ↦ h·w es una biyección); la geometría del paseo está a TV 0,033 de la uniforme. Piezas en casa de estos scrambles: 20,2 ± 0,6 (referencia 21,0 ± 1,0). Escribir el estado como «palabra de h + paseo» daba ~980 giros; así, ~600. Si no hay tablas o el grupo no es exacto: paseo perezoso de 409.600 pasos (miles de giros; no pasa en las configuraciones probadas).
- **Longitudes**: 5x5 de 16 barras, ~600 giros (370–930); 2x4x4, ~150. Tiempo: ~0,2 s por scramble en Node. Las tablas de Minkwitz tienen límite de tiempo, así que los scrambles de este caso no se repiten byte a byte con la misma semilla en máquinas distintas (las soluciones ya no se repetían antes).

## Solver
Estrategia B con la fase 1 del buscador (camino hasta la bola y luego las soluciones de siempre desde ahí) y la fase 2 con tablas de Minkwitz hechas con los lazos de la bola y los lazos al azar (antes no había tablas sin el BFS completo). Toda solución se comprueba giro a giro. El scramble del fallo: 9 giros (solo geometría). Ver ESTADO.md para las cifras de 200 casos.

## Velocidad del análisis (solo cambia en las configuraciones que no caben)
- `canonica` sin crear arrays (inserción sobre una copia): mismo resultado, el BFS de geometrías 3 veces más rápido. Esta sí afecta a todas, pero da exactamente lo mismo (comparado: análisis, 15 scrambles con semilla y soluciones por BFS de las 9 configuraciones del 3x3 y las 12 del 4x4/5x5, idénticos antes y después).
- El BFS para del todo al llegar al límite (antes seguía recorriendo los 400.000 nodos solo para anotar aristas: el 75 % del tiempo) y el grupo de la fase 2 coge menos lazos de la bola (los completa con los al azar). 5x5 de 16 barras: de 67 s a ~13 s en Node (~16 s en Chromium de escritorio).

## Otras configuraciones con el mismo problema
Simulaciones de cuboides sobre el 4x4 (`bloquesSinCortes`): **2x4x4** (sin los cortes 1|2 y 3|4 de y) y **3x4x4** (sin el corte 1|2). Las dos daban más de 400.000 geometrías y en la noche 13 quedaron como «no llega». Ahora: tablas en 11–14 s, grupo exacto, scrambles de ~150 y ~310 giros, todos válidos, y el solver las resuelve (20/20 cada una en las pruebas: ~73–130 y ~260 giros). El 2x4x4 está en los tests.

## Lo que no funcionó
- Estimar el número de geometrías y la mezcla con paseos de 25.600 pasos (sesgados hacia la resuelta: ver arriba).
- La búsqueda voraz pura: caminos 3 veces más largos.
- Contar R enumerándolo (con barras de clases grandes, como el 2x4x4, eran 48 s; con el producto de órbitas, 0,15 s).

# Sesión «509 giros, determinismo y scramble práctico» (26/11/2026)

## Bloque 1: los 509 giros
**Síntoma** (GitHub Pages, Chromium de escritorio, 5x5 de 16 barras): cuatro scrambles distintos (783, 575, 793 y 972 giros) daban siempre una solución de 509 giros.

**Investigación** (desde aquí no se llega a github.io por el proxy; lo reproduje con el `dist/` del mismo commit que publica Pages, en Chromium con Playwright, `herr/inv509*.py`):
- *Unicidad de estados*: 20 scrambles (semilla 11) → 20 estados distintos (md5 del estado). En Chromium, 5 scrambles con «Cargar» cada vez → 5 estados distintos en el editor y 5 soluciones distintas (552, 472, 791, 782 y 673 giros). El generador no repetía estados.
- *Estado objetivo*: lo mismo pero pulsando «Cargar» solo la primera vez (Nuevo scramble → Resolver directamente): **el estado del editor tenía la misma huella las cuatro veces** (746d25d8) y las soluciones salieron de 286, 286, 288 y 285 giros con los mismos 12 primeros giros (dos idénticas byte a byte; las otras cambian unos pocos giros porque Minkwitz prueba prefijos al azar). Era el patrón de los 509: el solver resolvía bien, pero un estado residual, el del scramble cargado antes.
- *Las soluciones*: todas comprobadas giro a giro (legales, dejan el resuelto). No había ningún fallo en el solver.
- *Trazado del solver* con scrambles legales cortos desde el resuelto (Node): 1 giro (`L2`) → 1 giro, estrategia A (IDA*); 3 (`Lw' R' L'`) → 3, A; 5 (`2F' B F2 Bw2 2B2`) → 3, A; 10 → 162, estrategia B (geometría 5 + Minkwitz 157). Las cuatro geometrías están en la tabla; ninguna pasa por un plan de respaldo.

**Causa raíz**: «Nuevo scramble» no tocaba el editor. Con un scramble cargado, «Resolver» resolvía otra vez el estado del scramble ANTERIOR, aunque el panel mostrase uno nuevo; la solución vieja además seguía a la vista. No es propio de los vendados (pasa en todos los puzzles), pero en el 5x5 de 16 barras, donde cada solución tiene cientos de giros, «siempre la misma longitud» salta a la vista.

**Corrección** (`seguirScrambleEnEditor` en `main.js`): al llegar un scramble nuevo, si el editor tiene el scramble cargado antes sin tocar (se compara su huella), pasa al nuevo y se quita la solución vieja; si el usuario lo ha editado, se le deja y sale un aviso: «pulsa “Cargar scramble actual” si quieres resolver el scramble». Test: `app: tras un scramble nuevo, Resolver no resuelve el estado del scramble anterior` (fallaba antes: «el editor sigue con el estado del scramble anterior»). En Chromium, sin pulsar «Cargar»: 4 scrambles → 4 estados en el editor y 4 soluciones distintas.

**Una corrección del informe anterior**: dije que en Node los scrambles salían de ~550 giros y las soluciones de ~466. Esas cifras eran de dddb725; el commit siguiente (4c4aa6e: lazos al azar con paseos cada vez más largos) alargó los generadores de Minkwitz y, con el código que quedó publicado (7bb398d), salen **1.106 de media (410–7.137) y 809 (328–1.293)** (200 casos, semilla 11, medidos ahora). El máximo de 7.137 es la vuelta al paseo largo cuando la solución rápida no sale. No lo medí después del último cambio, y debía haberlo hecho.

## Bloque 2: el mismo scramble con la misma semilla en cualquier máquina
**Auditoría** (lo que llegaba a los scrambles del caso grande y dependía de la máquina):
- el análisis usaba `opciones.rng` o, en el Worker, `Math.random` (sin semilla): grupo de la fase 2, lazos al azar, generadores y tablas de Minkwitz;
- las tablas de Minkwitz se llenaban durante `msMax` ms (3 s): una máquina más lenta las llena menos y da otras palabras;
- los lazos al azar paraban a los 20 s; el buscador de geometría de `scrambleFase2` y de los lazos, a los 2 s y 1 s;
- `resolverS` elegía los prefijos con el rng interno de las tablas (gastado según lo que se hubiera resuelto antes).

**Cambios** (solo en las configuraciones cuyo BFS no cabe; las demás no se tocan):
- semilla fija para todo el análisis de esas configuraciones (`SEMILLA_GRANDES`);
- Minkwitz con **presupuesto en pasos** (`{ productos: 100.000, mejoras: 60.000 }`) en vez de milisegundos: en una máquina lenta tarda más, pero da las mismas tablas (en Node ~3 s, en un móvil con la CPU ×4 más lenta, ~4 veces más);
- buscador con límite de nodos (2 millones) y sin límite de tiempo; lazos sin límite de tiempo (40 vueltas como mucho);
- `resolverS(S, intentos, rng)` con el rng del scramble.
- `fijarRelojBloqueos(f)` (solo para tests) cambia el reloj del módulo.

**Test**: dos «máquinas» con semilla de análisis distinta (7 y 4242), `msMinkwitz` 3.000 y 150, y la segunda con el reloj 25 veces más rápido: los mismos scrambles mezclados y prácticos byte a byte (fallaba antes del cambio). El solver sigue teniendo límite de tiempo (no hace falta que sea determinista y en una máquina lenta debe cortar igual).

## Bloque 3: scramble práctico y scramble mezclado
- **Cuándo**: si mezclar necesita más de 10.000 pasos de paseo perezoso (`info.pasosMezcla`: 409.600 en las configuraciones que no caben; con el BFS completo, max(80, 4·d²) ≤ 2.304 en todas las probadas) **y** el scramble mezclado mide más de 200 giros (`info.longitudMezclado`, media de 3 con semilla fija, calculada al analizar; en el 5x5 de 16 barras, 687). Si el mezclado ya es corto, es mejor y no hace falta el práctico. Con el código actual pasa en el 5x5 de 16 barras y en el 2x4x4 (su mezclado mide ~300 de media, aunque hay de 83).
- **Práctico (por defecto)**: 100 giros legales al azar, cada uno elegido uniformemente entre los legales del estado al que se llega, y la palabra se reduce en cada paso hasta tener exactamente 100 (sin cancelaciones ni giros seguidos que se junten). Aviso en el panel: «Configuración muy restringida: scramble práctico de giros al azar, no de estado aleatorio. Mezclar de verdad necesita unos 409.600 pasos de un paseo al azar.»
- **Mezclado (a petición)**: botón «Scramble de estado mezclado (unos 687 giros)», que dice la longitud antes de pedirlo; con él activo, cada «Nuevo scramble» es mezclado (no sale de las precargas, que son prácticas) y el botón pasa a «Volver al scramble práctico (100 giros)».
- **Generadores de Minkwitz**: con los lazos al azar solo entran los más cortos que hacen falta (primer bloque de 2^k, por longitud, que completa el grupo). Bajó la media del mezclado de ~1.000 a ~900; probé también más prefijos (200 en vez de 20) y más rondas de mejora (400.000): ninguno cambió la longitud.

**Calidad de la mezcla del práctico** (distancia de la forma al resuelto frente a la distribución exacta de las 80.452.680 geometrías; `herr/c/bfs3.c`): 2.000 scrambles prácticos: **distancia media 9,99 frente a 14,49 exacta, TV 0,567**; el 61 % está a distancia ≤ 10, frente al 10,5 % de las geometrías; el más lejano, a 21 (el diámetro es 31). 300 mezclados: media 14,58, TV 0,109 (con 300 muestras, del orden del ruido). Es decir: el práctico deja la forma claramente más cerca de la resuelta que un estado al azar; sirve para practicar, no para competir, y así lo dice la interfaz.

## Bloque 4: CI
- Fuera `.github/workflows/suite-bloqueos.yml`. La rama remota `suite/bloqueos` no se pudo borrar desde la sesión (el proxy corta el `git push --delete`): hay que borrarla a mano en GitHub (Branches). para lanzar la suite de bloqueos sin permisos de `workflow_dispatch`, después de ejecutarla una última vez con este código: ejecución 45815805833, ✔). La suite completa se lanza a mano desde «Tests (rápido)» con el nivel `completo` (ver ESTADO.md).

# Sesión «longitud del scramble práctico» (26/11/2026)

- **Longitud por defecto = la del scramble WCA del tamaño**: la de la app (`LONGITUD_WCA` de nxn.js, comprobado generando scrambles): **40 en el 4x4 y 60 en el 5x5** (25 en el 3x3, donde el práctico no sale en ninguna configuración probada). `puzzleConBloqueos` la toma del puzzle base (`longitudScramble`), así que vale igual en la interfaz, el Worker y los tests. El umbral para usar el práctico no cambia (mezclar > 10.000 pasos y mezclado > 200 giros).
- **Selector** (solo con el práctico): `30 · 60 (WCA) · 100 · Mezclado (unos N)`; en el 4x4, `30 · 40 (WCA) · 100 · …`. Junto a él, la calidad de la elegida: «Mezcla de la forma: 36 % (distancia media de la forma al resuelto 9,38, frente a 14,49 en un estado al azar)». La elección va en la URL (`&scramble=30|40|60|100|mezclado`) y se recuerda en el navegador (`localStorage['cubo-solver:scramble-practico']`); prioridad: URL, navegador, WCA. Una longitud que la configuración no ofrece (60 en un 4x4) cuenta como la WCA. Las configuraciones sin práctico no muestran nada ni llevan `scramble=` en la URL aunque haya una elección guardada (test).
- **Longitud anunciada del mezclado**: la media de 3 del análisis (que decide si se usa el práctico, y no la cambio para no mover ese umbral) se quedaba corta: 687 frente a 922 de media con 200 en el 5x5. El selector anuncia la media medida (`longitudMedia` en la tabla de calidad: 922 y 171) y, si la configuración no está medida, la estimación del análisis.
- **Determinismo**: `generarScramble(rng, { giros })` solo depende de la semilla (paseo sobre los giros legales); el test de las dos «máquinas» comprueba 30, la WCA, 100 y el mezclado.
- **Calidad por longitud** (200 scrambles por longitud, semilla 77; distancia de la forma al resuelto frente a la distribución EXACTA: BFS completo en C, `herr/c/bfs5.c`; el 2x4x4 tiene **807.003 geometrías, diámetro 11**). «Mezcla» = 1 − TV entre las dos distribuciones de distancia; con 200 muestras la TV tiene un ruido de ~0,05–0,1, por eso el mezclado no llega al 100 %. Los valores se guardan en `src/core/calidad-practico.js` (solo de estas dos configuraciones; las demás no muestran la calidad).

| Configuración | Longitud | Mezcla de la forma | Distancia media (exacta) | % de formas a distancia ≤ 10 (exacta) |
| :--- | :--- | :--- | :--- | :--- |
| 5x5 de 16 barras | 30 | 24 % | 8,03 (14,49) | 86,0 % (10,5 %) |
| 5x5 de 16 barras | **60 (WCA)** | **36 %** | 9,38 (14,49) | 69,5 % (10,5 %) |
| 5x5 de 16 barras | 100 | 46 % | 10,21 (14,49) | 58,0 % (10,5 %) |
| 5x5 de 16 barras | mezclado (~922 giros) | 90 % | 14,46 (14,49) | 12,5 % (10,5 %) |
| 2x4x4 (4x4) | 30 | 86 % | 7,81 (8,08) | 100 % (100 %) |
| 2x4x4 (4x4) | **40 (WCA)** | **90 %** | 7,90 (8,08) | 100 % (100 %) |
| 2x4x4 (4x4) | 100 | 93 % | 7,97 (8,08) | 100 % (100 %) |
| 2x4x4 (4x4) | mezclado (~171 giros) | 96 % | 8,04 (8,08) | 100 % (100 %) |

  En el 2x4x4 el «% a distancia ≤ 10» no distingue nada (el diámetro es 11): la forma mezcla casi del todo ya con 30 giros. En el 5x5 de 16 barras, ni 100 giros se acercan (46 %); el de 100 de la sesión anterior dio 43 % con 2.000 muestras y otra semilla (la diferencia es ruido).

# Sesión: análisis que no acaba (10/12/2026)

El caso: un 5x5 vendado de TheMaoiSha («RUBIK BANDAGED 555 RUF 2», https://youtu.be/p8F3ApBOzqE; 14 bloques, uno de 13
piezas) que llevaba más de 20 minutos analizándose, sin decir en qué fase iba ni poder cancelarlo.

## Diagnóstico (código anterior, Node)

| Fase | Tiempo |
|---|---|
| Geometrías (BFS hasta 400.000; llega a distancia 12) | 4,7 s |
| Grupo de la fase 2 con los lazos de la bola | 0,7 s (orden **1**) |
| Cota superior del grupo | 0,3 s |
| **Lazos al azar hasta llegar a la cota** | **1.282 s y seguía (vuelta 27 de 40); parado a mano, ~2,5 GB** |
| Scramble mezclado (detrás, sin llegar a verse) | 14–50 s cada uno, sin resultado |

- El bucle solo acababa al alcanzar la cota o tras 40 vueltas, con paseos de hasta 25.600 pasos y búsquedas de hasta 2
  millones de nodos: presupuestos en pasos que no suponían ningún tope real.
- **Por qué lo dispara esta configuración**: la cota mira qué elementos del 5x5 *sin bloques* dejan los bloques en su sitio,
  no si se llega a ellos con giros legales. Las 5 esquinas sueltas solo se mueven con un grupo de 20 permutaciones
  (AGL(1,5), como las esquinas con solo R y U), no con las 120: la cota era 6 veces el grupo real y no se alcanza nunca.
- Además, los 300 lazos más cortos son la identidad (giros que conmutan), y el buscador de formas de siempre no encuentra
  la vuelta desde una forma bien mezclada. Más de 60 millones de formas hasta distancia 18 (×1,83 por nivel): no se pueden
  enumerar.

## Decisiones
- **Formas como colocaciones** (`bloqueos-geo.js`): cada bloque rígido tiene pocas posiciones; una forma son unos bytes y un
  giro, una consulta por bloque. El BFS pasa de 4,7 a 0,7 s.
- **Cota fina** (`refinarCota`): quitando los bloques sin piezas de un tipo O queda un problema con menos restricciones que
  se enumera entero; si V es su grupo, |G| ≤ |V sobre O| · |U| / |U sobre O|. Con las esquinas, la cota coincide con el grupo
  encontrado, así que queda **demostrado**: 2.142.406.668.435.698.976.030.720.000.000.
- **Lazos cortos que hacen algo** (`lazosCortos`): los de la bola sin la identidad ni repetidos. Los 200 primeros ya generan
  el grupo entero. Se usan en las geometrías difíciles y, en las demás, si las tablas de permutaciones no se llenan.
- **Bases de patrones y búsqueda en haz**: distancias exactas con solo algunos bloques; su suma guía un haz de 1.000 formas.
  30 de 30 vueltas encontradas, 60 giros de media.
- **Topes de verdad**: vueltas sin crecer (6) y nodos (1,5 M) para los lazos; *trabajo* (elementos procesados), no pasos, para
  el rescate de Minkwitz. Si el grupo no se demuestra entero, el resultado es **parcial** y la app lo dice.
- **Sin mezclado imposible**: si no se puede escribir un estado mezclado (tablas incompletas o buscador que no llega), no se
  ofrece. Antes se escribía el paseo entero, miles de giros.
- **Práctico dirigido**, solo en geometrías difíciles: se elige una forma al azar (paseo de 409.600 pasos) y se va hacia ella
  por un camino corto; si sobran giros, lazos cortos delante y giros al azar detrás. Sigue sin ser de estado aleatorio.
- **Cancelar = matar el Worker**: el cálculo es síncrono y no hay otra forma de pararlo de verdad. Por eso los vendados tienen
  Worker propio: los demás puzzles no pierden sus tablas. Sin Worker no se puede cancelar, y la app no enseña el botón.
- **Análisis guardado en IndexedDB** (ocupa ~10 MB: no cabe en localStorage). La versión es la huella del bundle, no un número
  que haya que acordarse de subir. Se guardan los 6 últimos. Las pequeñas (BFS completo) no: se analizan en menos de 2 s.
- **BFS completo de estados** (configuraciones pequeñas): giros legales por geometría y claves tabuladas. El 3x3 de Meffert
  pasa de 13 s a 1,7 s, con los mismos estados en el mismo orden (test).

## Calidad del scramble (200 por fila, semilla 77; `scripts/calidad-dificil.mjs`)

Las formas no se pueden contar, así que es una **estimación**: se compara la suma de las bases de patrones con la de 1.500
paseos de 1.638.400 pasos. «Vuelta» son los giros que encuentra el buscador hasta la forma resuelta, no la distancia.

| Giros | Mezcla, al azar (antes) | Mezcla, dirigido | Vuelta, antes → ahora | Piezas en su sitio, antes → ahora |
|---|---|---|---|---|
| 30 | 26 % | 46 % | 13 → 28 | 26,0 → 23,7 |
| 60 (por defecto) | 35 % | 80 % | 16 → 47 | 22,7 → 17,1 |
| 100 | 47 % | 84 % | 21 → 57 | 21,7 → 16,5 |
| Mezclado (910 de media) | no salía | 90 % | → 57 | → 15,0 |

Con 200 muestras el ruido hace que ni el mezclado llegue al 100 %. 409.600 pasos bastan: con 1,6 y 6,5 millones la suma media
no sube de forma apreciable (18,1; 18,5; 18,3).

## Otras configuraciones
Con 37 configuraciones al azar (bloques de las difíciles y parejas sueltas) aparecieron más casos lentos, hasta 164 s. Tras los
topes, la peor tarda unos 20 s en Node y la mayoría, 10 s o menos. **Las peores no cumplen el objetivo de 10 s**: acaban, se
ve el progreso y se pueden cancelar. En unas pocas (grupo parcial o tablas incompletas) el solver se rinde a los 30 s y lo dice.

De las 26 de referencia, 25 dan los mismos análisis, scrambles y soluciones con la misma semilla. Cambia el **3x4x4 simulado en
el 4x4**: sus tablas se llenaban por el rescate con palabras de 271 giros de media; con los lazos cortos son de 8,5, y el
mezclado baja de 6.237 a 226 giros.

## Lo que no funcionó
- A* con peso y las bases de patrones: fallaba a menudo donde el haz llega siempre.
- Más productos al azar en Minkwitz: las soluciones no se acortan de forma fiable.
- Bajar el tope del haz a 500.000 nodos: no ganaba tiempo y cambiaba scrambles.
- **Refrescar el panel de progreso cada 100 ms** (así se hizo primero). Con la vista 3D dibujada por software (sin GPU), repintar la
  página 10 veces por segundo le quitaba CPU al Worker. Las configuraciones cuyas geometrías caben en la tabla siguen
  haciendo sus tablas de Minkwitz con 3 s de *reloj*, y salían peores: en la barra del 5x5, soluciones de 997–1.731 giros en
  vez de 455–545. Lo encontró `comprobar-bloqueos.py`. Ahora se refresca una vez por segundo o al cambiar de fase
  (472–539). Pasar también esas tablas a presupuesto en pasos lo evitaría de raíz, pero cambiaría sus resultados: no se ha hecho.
- Contrastar con el vídeo: solo se pudo leer la ficha (título, descripción y capítulos; subtítulos vacíos). Habla de un par de
  meses de diseño y cuatro de resolución, sin cifras de formas ni de estados. No se ha contrastado lo que se dice hablando.

# Sesión «repaso general, parte 2» (23/12/2026): cota con centros iguales
- **NUC-4**: las piezas con iguales no entran en las tablas de proyección: la distancia a SU casilla no es una cota inferior, y podaba
  soluciones de 4 giros (y «óptima» no estaba demostrado). Los análisis guardados en el navegador se rehacen solos (`__VERSION_CALCULO__`).
