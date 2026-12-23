<!-- índice: Decisiones: 3x3 (Kociemba) y cubos grandes NxN -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Solver 3x3, 4x4–7x7 por reducción y soluciones más cortas. Texto movido sin cambios, en orden cronológico.

# Decisiones tomadas sin consultar (noche 1)

## Solver 3x3
- Dos fases de Kociemba con tablas de poda slice×twist, slice×flip, twist×flip (fase 1) y sliceperm×cornerperm, sliceperm×edgeperm (fase 2), generadas en el navegador (~1,3 s).
- Para encontrar antes soluciones cortas se buscan a la vez **6 variantes** del mismo estado (3 orientaciones por la diagonal URF × normal/inversa), como hace min2phase. Redujo el tiempo medio para ≤ 20 movimientos de ~400 ms a ~90 ms.
- Por defecto busca ≤ 20 movimientos con un límite de 1 s; si se agota el tiempo devuelve la mejor encontrada (normalmente 21).

# Noche 3: cubos grandes (4x4–7x7) por reducción

## Modelo de piezas (`nxn-piezas.js`)
- No está escrito a mano: las pegatinas se agrupan en piezas por la posición 3D de su cubie, y las piezas en **órbitas** según los movimientos (todas las caras, todas las profundidades). Salen solas, para cualquier N: 8 esquinas, 12 aristas centrales (N impar), ⌊(N−2)/2⌋ órbitas de 24 wings, ⌊(N−2)²/4⌋ órbitas de 24 centros (X, cruz y oblicuos; los oblicuos del 6x6/7x7 son dos órbitas quirales, "A" y "B") y, en N impar, los 6 centros fijos.
- Las 48 pegatinas de cada órbita de wings forman **dos órbitas de 24 pegatinas**: ningún movimiento lleva la pegatina "primera" de una wing a la "segunda" de otra. Por eso cada wing se guarda con su pegatina primaria delante y su orientación es siempre 0.
- Nombres de posición de las wings: arista + número contando desde un extremo (p. ej. "UF n.º 1 desde L").

## Restricciones: demostradas, no supuestas (`nxn-grupo.js`, `tests/nxn-grupo.test.mjs`)
- H = movimientos que no mueven la referencia de orientación (N impar: caras hasta profundidad (N−1)/2, que no mueven los centros fijos; N par: U, R y F a cualquier profundidad, que no mueven la esquina DBL). Todo estado alcanzable es, salvo una rotación del cubo entero, un elemento de H.
- Método: para cada órbita, Schreier–Sims del grupo inducido G_i; para cada generador, la paridad de su permutación de piezas en cada órbita (vector en GF(2)); S = subespacio generado. Se comprueba que **|H| = Π|G_i| · |S| / 2^k** (k = órbitas con permutaciones impares), calculando |H| con Schreier–Sims sobre todas las pegatinas. Como H está contenido en ese conjunto de tuplas, la igualdad de órdenes demuestra que **no hay ninguna otra restricción** que las de cada órbita y las relaciones de paridad (ortogonales a S).
- Tiempos: 3x3 0,07 s, 4x4 0,6 s, 5x5 3 s, 6x6 22 s, 7x7 70 s (6x6 y 7x7 solo en `npm test`). El test también comprueba los números de estados conocidos del 3x3, 4x4 y 5x5.
- Resultados (iguales para N = 4..7 salvo lo indicado):
  - Esquinas: la suma de giros es múltiplo de 3 (factor 3). Permutación libre.
  - Aristas centrales (N impar): número par de volteos (factor 2).
  - Wings: **nunca se voltean** (factor 2²⁴: la orientación queda fijada por la posición). Permutación libre.
  - Centros de cada órbita: cualquier permutación.
  - Relaciones de paridad: 4x4: esquinas = centros. 5x5: esquinas = aristas centrales; esquinas = centros X; esquinas + wings = centros en cruz. 6x6: esquinas = centros X ext. = centros X int.; esquinas + wings ext. + wings int. = oblicuos A = oblicuos B. 7x7: las del 6x6 más esquinas = aristas centrales, esquinas + wings ext. = cruz ext., esquinas + wings int. = cruz int.
  - **Visibles**: los centros de un mismo color son indistinguibles, así que cualquier relación en la que entre una órbita de centros se cumple siempre (basta con intercambiar dos centros iguales). Quedan: **ninguna en N par** y **esquinas = aristas centrales en N impar**. En N par no hay ninguna restricción de paridad: dos esquinas intercambiadas (paridad PLL) o una arista entera volteada (paridad OLL) son estados posibles; los tests lo comprueban resolviéndolos.

## Validador
- Orientación libre, como en el 3x3: en N impar la marcan los centros fijos; en N par, la **esquina DBL** (como en el 2x2): se reetiquetan los colores con la rotación que la deja en su sitio. La solución queda en el sistema de referencia del usuario.
- Comprobaciones, en orden: número de pegatinas de cada color; centros fijos (N impar: distintos, opuestos, no especulares); esquinas y aristas centrales (inexistentes, especulares, repetidas, que faltan); wings por órbita; 4 centros de cada color en cada órbita ("Faltan centros rojos: hay 3 centros en X rojos y debería haber 4"); y solo las restricciones demostradas: giro de esquinas, volteo de aristas centrales y paridad esquinas = aristas centrales (N impar).
- Wing volteada en su sitio: como cada wing tiene una "gemela" con los colores al revés (la otra de su arista), una wing volteada se lee como la gemela repetida. El validador lo detecta y lo explica: "Una wing está en una posición imposible (volteada en su sitio): la wing blanco-azul aparece 2 veces (en … y en …) y falta la azul-blanco…".

## Solver por reducción (`cubo-grande.js`)
Elegí un método basado en **conmutadores puros** en vez de tablas de búsqueda por fases (como el TPR del 4x4) porque es el mismo código para cualquier N, siempre correcto y fácil de verificar. La contrapartida es la longitud (ver ESTADO.md).
- **Conmutadores**: al inicializar se buscan solos. X = una capa (cara, capa ancha o capa interior suelta), Y = A·B·A⁻¹ (A una cara, B una cara o capa interior). Si los soportes (en piezas) de X e Y se cortan en exactamente una pieza, [X, Y] es un 3-ciclo; se comprueba sobre las pegatinas que mueve exactamente 3 piezas de una órbita y nada más. Salen 3-ciclos de 10 movimientos (wings) y 12 (centros) para todas las órbitas de 4x4 a 7x7.
- **Setups**: por cada órbita, un recorrido (Dial) sobre los 24·23·22 tríos ordenados de posiciones, desde los tríos de todas las bases a la vez (coste = longitud de la base + 2 por movimiento de setup). Así cualquier 3-ciclo (a→b→c) sale con el setup más corto. El test comprueba que los 12.144 tríos son alcanzables en todas las órbitas.
- **Elección voraz**: en cada paso, el 3-ciclo con más piezas colocadas por movimiento; entre los 24 mejores, el que menos alarga la solución al simplificarse con el final de lo que ya hay. Siempre avanza (en los centros, al haber piezas iguales, cualquier estado con 4 de cada color se resuelve con permutaciones pares; en las wings la paridad se arregla antes).
- **Fases**:
  1. *Centros (libres)*: mientras no hay nada que proteger, movimientos sueltos o parejas que aumenten los centros colocados (mientras ganen ≥ 1 centro cada 3 movimientos). Ahorra ~15 % en centros.
  2. *Paridad*: si la permutación de una órbita de wings (respecto a su objetivo) es impar, un cuarto de vuelta de su capa interior (`Rw R'`, `3Rw Rw'`): es la paridad OLL del 4x4/6x6 y la "paridad de aristas" del 5x5/7x7. Mueve centros, pero aún no están acabados.
  3. *Centros*: 3-ciclos, órbita a órbita.
  4. *Aristas*: 3-ciclos de wings. Objetivo: en N impar, los colores de la arista central de cada arista (emparejar); en N par, directamente su sitio.
  5. *Paridad PLL* (N par): si las esquinas tienen permutación impar, `r2 U2 r2 Uw2 r2 Uw2 U2` (r = capas 2..N/2, Uw = N/2 capas), que intercambia las aristas UF y UB enteras sin tocar nada más. Se verifica al inicializar (si no, se haría con 3-ciclos). Nota: la versión que se suele escribir, `r2 U2 r2 Uw2 r2 Uw2`, deja además la capa U girada 180°; de ahí el `U2` final.
  6. *3x3*: se extrae el 3x3 reducido (esquinas, aristas y centros) y se resuelve con `cubo3.js` (Kociemba, objetivo ≤ 22 movimientos, máx. 300 ms). Las caras del 3x3 son las caras exteriores del NxN.
- **Comprobaciones internas**: al final de la reducción el cubo debe estar resuelto, y la solución simplificada se vuelve a aplicar al estado del usuario; si algo fallara devolvería un error en vez de una solución incorrecta.

## Notación y simplificación
- Solo notación WCA: `R`, `Rw`, `3Rw`… Una capa interior suelta se escribe como dos movimientos (`Rw R'`).
- Los movimientos de un mismo eje conmutan, así que cada tramo de un mismo eje es un vector de giros por capa. Se sustituye por su **forma canónica**: la descomposición con menos movimientos WCA (capas anchas desde las dos caras del eje, sin rotaciones), y con capas menos profundas a igualdad (programación dinámica sobre las fronteras entre capas).
- La regla de redundancia de los scrambles ("como mucho un movimiento por cara en un tramo") no vale para soluciones, porque `Rw R'` es la forma normal de escribir una capa interior. Para las soluciones hay un método opcional nuevo, `buscarRedundanciaSolucion` (por defecto, el de los scrambles): en el NxN comprueba que ningún tramo se pueda escribir con menos movimientos.

## Interfaz
- Editor y "Resolver" activos en 4x4–7x7 (los cuatro pasan todos los tests).
- **Rellenar cara**: lo hice como herramienta de la paleta (un toque en cualquier pegatina pinta toda su cara con el último color elegido, que se ve en el botón) en vez de con `accionesEditor`, porque una acción no sabe qué cara rellenar y la herramienta sí (la pegatina tocada). Para ello `usarHerramienta` y `aplicarAccion` reciben un tercer argumento opcional `{ color }`.
- **Vista de una cara** (nuevo campo opcional `vistasEditor` + `renderizar(estado, { vista })`): en el móvil la red del 7x7 deja pegatinas de ~10 px; ampliando una cara son de ~45 px. Botones "Red · U · R · F · D · L · B".
- **Fases en la reproducción**: `resolver` puede devolver `fases: [{nombre, inicio, fin}]`. Se muestra una barra de fases (cada botón lleva al final de su fase), los movimientos coloreados por fase, la fase actual en "Paso 37/412 · Centros" y un botón de velocidad ×1/×2/×4/×8 (las soluciones son largas). La lista de movimientos tiene scroll y sigue al movimiento actual.

# Noche 4: soluciones NxN más cortas

## Métrica y cotas de referencia
- Todas las longitudes están en **OBTM** (outer block turn metric, la de la WCA): cada giro de una cara o de un bloque de capas que incluye una cara cuenta 1; una capa interior suelta cuenta 2 (`3Rw Rw'`). Es la métrica en la que la simplificación de `nxn.js` deja las soluciones.
- Las cotas inferiores de la tabla (35, 52, 75, 99) **las he recalculado** con el argumento de conteo: número de posiciones (centros de un color indistinguibles, orientación fijada) frente al número de secuencias canónicas de n movimientos (por eje, los movimientos conmutan; un grupo de un eje con j "fronteras" distintas da C(N−1, j)·3^j elementos; grupos consecutivos de ejes distintos). Salen exactamente 35, 52, 75 y 99 (y 9 y 18 para el 2x2 y el 3x3, que son las cotas clásicas por conteo). Hay un test que lo comprueba (`tests/cubo-grande.test.mjs`).
- Fuentes y estado de cada cifra: ver la tabla de ESTADO.md. Resumen: 2x2 = 11 y 3x3 = 20 (HTM/OBTM) demostrados; 4x4 entre 35 y 55 (en 2026 se ha publicado en speedsolving.com una prueba asistida por ordenador de 54, aún sin verificación independiente); 5x5 ≤ 130 (xyzzy, 2018); las "estimaciones" de 4x4 y 5x5 se apoyan en un artículo de 2024 (Hirata: 41 y 58 en una métrica de capas sueltas, no OBTM); las de 6x6 y 7x7 no las he podido confirmar con ninguna fuente.

## 4x4: reducción por búsqueda en tres fases (`tpr4.js`)
Idea del método de Tsai / TPR de Chen Shuang (el solver que usa TNoodle); implementación propia sobre el modelo de pegatinas, no copiada. Lo comprobé antes de escribir nada con Schreier–Sims/BFS sobre el modelo (p. ej. que los movimientos de la fase 3 parten las wings en dos órbitas de 12).
- **Fase 1** (los 36 movimientos): un par de colores opuestos a las caras R/L (C(24,8) = 735.471 estados, tabla exacta). En el 4x4 los centros no fijan la orientación, así que se prueban los tres pares.
- **Fase 2** (caras, `Uw2 Dw2 Fw2 Bw2`, `Rw`, `Lw`): centros de R/L resueltos, los otros dos pares separados y la permutación de las wings par (sin paridad OLL). Tabla exacta 12.870 × 70 × 2. Además se **filtran** los finales: las dos wings de cada arista deben quedar en "mitades" distintas (las dos órbitas de 12 de la fase 3) y la permutación relativa debe ser par; si no, la fase 3 no podría emparejarlas. Se enumeran muchas soluciones de la fase 2 hasta que alguna pasa el filtro (~1 de cada 1.300).
- **Fase 3a** (U D F B, R2 L2 y capas anchas a 180°): las 4 aristas "del ecuador" (sin colores del par de U/D) a las posiciones del ecuador, y los centros a un estado alcanzable en la 3b; se exige que la permutación relativa del ecuador sea una de las 4 alcanzables (filtro, 1 de cada 6).
- **Fase 3b** (grupo "dominó": U D, R2 L2 F2 B2, capas anchas a 180°): centros resueltos y todas las aristas emparejadas. Tablas exactas: aristas = permutación relativa en el ecuador (4!) × en U/D (8!) (alcanzables 4 × 20.160) y centros (20.160 estados con la paridad PLL). La **paridad PLL** se evita aquí: el bit "paridad de aristas ≠ paridad de esquinas" va en la tabla de centros.
- En vez de la tabla de 12!/16 del TPR original (≈ 30 millones de estados con simetrías, varios segundos en generarse) partí la fase 3 en dos con tablas pequeñas. Cuesta unos movimientos (≈ 53 de media contra ≈ 44 del TPR), pero las tablas se generan en ~3 s.
- Si la reducción no termina a tiempo se reintenta con más margen y, si aun así falla, se usa el método de conmutadores de la noche 3 (siempre correcto). Pasa en ~3 de cada 500 casos: la heurística de la fase 3b (máximo de la tabla de centros y la de aristas) a veces se queda 4 o más movimientos por debajo y la búsqueda no termina.
- Tests: los casos del solver NxN bajan a 500 (4x4, 5x5) y 100 (6x6, 7x7) porque cada solución tarda ahora 1–4 s; `npm test` tarda ~45 min.

## 5x5–7x7: centros por búsqueda (`nxn-centros.js`)
- Tres etapas, como en las fases de arriba: E1 (todos los movimientos) los centros de R/L a R/L; E2 (eje R cualquiera, el resto solo caras o medias vueltas) los de U/D a U/D; E3 (caras y medias vueltas) todo resuelto. Cada órbita es una máscara de 24 bits; tablas por tipo de órbita (X, cruz, oblicuos) y etapa.
- **Dos órbitas a la vez**: con más, la búsqueda conjunta es inviable (la heurística es el máximo de las tablas de cada órbita). En la E3 además hay tablas conjuntas de las dos órbitas: por grupo de caras (70²) y por tríos de "trozos" (órbita, grupo de caras) (70³, 18 tablas); bajaron la E3 del 5x5 de ~17 a ~13 movimientos.
- Grupos: 5x5 {X, cruz}; 6x6 {X exteriores, X interiores}; 7x7 {X ext., cruz ext.} con bloques y {X int., cruz int.} **intercalado** con movimientos que no estropean lo ya hecho en el primero (la capa 3 suelta, que no toca la capa 2): E1(A), E1(B), E2(A), E2(B), E3(A), E3(B). Los oblicuos del 6x6/7x7 no se pueden aislar así (están en las capas 2 y 3) y se hacen con 3-ciclos.
- **Paridad de las wings** dentro de la búsqueda (como en la fase 2 del 4x4): la tabla de la E2 lleva los bits de paridad de cada órbita de wings, así que no hace falta el giro de capa de paridad.
- Se elige la rotación del cubo con la E1 más corta (la búsqueda se hace en el cubo girado y los movimientos se traducen).
- IDA* con un límite de nodos; si se pasa, se repite con la heurística inflada (×1,3 … ×8: soluciones algo más largas, mucho más rápido) y, si aun así no basta, ese grupo se termina con 3-ciclos (el respaldo está probado en los tests forzando límites ridículos).

## Conmutadores dobles
- Además de los 3-ciclos puros de una órbita, al inicializar se buscan conmutadores [X, A·B·A⁻¹] cuyos soportes se cortan en 2–4 piezas y que resultan ser 2–4 3-ciclos disjuntos (en una o varias órbitas del mismo tipo) sin mover nada más. Ejemplos: un 3-ciclo de oblicuos A y otro de oblicuos B en **8** movimientos (un 3-ciclo de centros suelto cuesta 12); wings exteriores + interiores (2, 3 o 4 ciclos) en 10.
- El voraz elige en cada paso, entre 3-ciclos simples (con su setup óptimo) y múltiples (base × setup de 0 o 1 movimientos), el que más piezas coloca por movimiento real (contando lo que se simplifica con el final de la solución).

## Lo que no funcionó
- **Búsqueda en haz** para muchas órbitas a la vez: se atasca con todas las órbitas a 1 movimiento de su objetivo y ninguna salida (hace falta un conmutador para acabar).
- **IDA* conjunto de 4–6 órbitas**: con la heurística del máximo, millones de nodos por nivel.
- **Mirar un paso más** en el voraz de 3-ciclos: −2 % de movimientos y el doble de tiempo; queda desactivado (opción `anticipar`).
- Una tabla de 3 aristas para la fase 3 del 4x4 sin partirla (12⁶): heurística demasiado débil (máx. 7 para fases de ~13).

# Noche 6: 5x5, 6x6 y 7x7 más cortos

## Lo que funcionó: "aristas libres" (voraz con macros que no tocan los centros)
- Con los centros resueltos, una **macro** `S · A M A⁻¹ · S⁻¹` no mueve ningún centro: S es una capa ancha o una capa interior suelta (p. ej. `Uw`, `3Rw2`, `Rw R'`), A un giro de una de las cuatro caras de alrededor del eje de S y M un giro de una de las dos caras de ese eje. Mientras S está hecho, los centros desplazados están en las caras de alrededor; `A M A⁻¹` deja esas caras como estaban (A se deshace y M no toca sus centros) y S⁻¹ los devuelve. Las wings y las aristas centrales sí se mueven. Es la idea del "freeslice" de los speedcubers, pero las macros se generan solas (con las dos caras del eje a la vez, `Uw Dw'`, también) y se comprueban sobre el cubo resuelto: 2.880 en el 5x5, 6.048 en el 6x6 y 8.496 en el 7x7 (efectos distintos sobre las aristas). Solo se usan las que no cambian la paridad de ninguna órbita de wings, para que los 3-ciclos puedan terminar.
- **Voraz**: en cada paso, un giro de cara opcional (no cambia ningún centro) más una macro: la combinación que más wings coloca por movimiento. Con **anticipación en dos niveles**: los 20 mejores candidatos se puntúan con el mejor paso siguiente sin giro de preparación (rápido) y los 5 mejores de esos, con preparación (en el 7x7, 10 y 3, porque tiene más macros). Se para cuando ya no hay ningún paso que coloque algo (umbral 0,1 wings por movimiento); lo poco que queda, con los 3-ciclos de siempre. Para evaluar rápido, cada macro guarda qué comparaciones de pegatinas cambia y con qué índices.
- **Objetivo**: en N impar, cada wing con la arista central de su ranura (como antes). En N par no hay central: cada wing se compara con la de al lado hacia el centro de su arista y las dos del medio entre sí; una ranura está hecha cuando todas sus wings muestran los mismos colores. Al acabar el voraz se **asigna** a cada ranura la arista entera que ya tiene más wings en ella (con un número par de volteos, para que sea un 3x3 posible) y los 3-ciclos terminan esa asignación. La paridad PLL se decide entonces con la permutación de la asignación (si no coincide con la de las esquinas, el intercambio de UF y UB de siempre).
- Evolución en el 5x5 (10 casos, aristas): 3-ciclos 100,8 → voraz sin anticipación (umbral 0,34) 72,5 → umbral 0,1 57,9 → con anticipación y 3x3 a 18: 53,4. En el 6x6, el objetivo relativo (en vez de llevar cada wing a su sitio) bajó las aristas de 159,5 a 92,3.

## Otros ajustes que sí ayudaron
- **3x3 final**: objetivo 18 movimientos con hasta 1,2 s (antes 20 y 0,4 s) en 5x5–7x7: −1,2 movimientos de media. (El 4x4 sigue igual.)
- **Conmutadores dobles más largos** (6x6 y 7x7): se guardan los que miden hasta 2 movimientos más que el más corto de cada pareja de órbitas (antes, solo el más corto): oblicuos −2,7 en el 6x6.
- **Voraz de 3-ciclos de centros**: evalúa con el coste real (contando lo que se simplifica) los 48 mejores candidatos en vez de 24: −1,9 en el 6x6.
- **Límite de tiempo** (`tiempoMax`, 10 s por defecto): si los centros ya han tardado más de la mitad, el voraz de aristas no anticipa, y el 3x3 usa como mucho el tiempo que quede (mínimo 150 ms). En el 4x4, el segundo intento de la reducción por búsqueda se salta si ya se ha ido el 60 % del presupuesto (si no, el método de respaldo). Lo probé primero con el 30 %: el peor caso bajaba a 5 s pero la media subía de 54,8 a 59,2 (muchos más casos acababan en el respaldo), así que lo dejé en el 60 %, que en la práctica no cambia nada (54,8, máximo 13,3 s). Siempre se devuelve una solución completa.

## Lo que no funcionó (no lo repitas)
- **Aristas del 5x5 por fases tipo dominó con los centros resueltos** (la idea del 4x4 de Tsai/TPR y del 5x5 de cs0x7f): A) cada wing a su "mitad" (12+12, las órbitas del grupo de la fase B; la mitad de cada wing depende de la orientación de su arista central, así que no hace falta orientar las centrales), con U D F B, medias vueltas, `Uw`/`Fw`… a 90° y `Rw R'` a 90°; B) las piezas de 4 aristas al ecuador con U D F B, R2 L2 y capas anchas a 180°; C) emparejar en el grupo "dominó" (U D, medias vueltas). Tablas exactas: máscara de mitades (C(24,12) = 2,7 millones), parejas de máscaras del ecuador (495²) y permutaciones relativas wings-centrales (8!·4!, tres tablas). Las aristas solas salen muy bien (A ≈ 7, B ≈ 10, C ≈ 12 movimientos, en milisegundos), pero **con los centros no termina**: la fase A con los centros en X tiene que dejarlos en su pareja de caras y en 3·10⁷ nodos no encuentra nada en 18 de 20 casos (sin los centros en X, 7 movimientos al momento). No es una restricción: Schreier–Sims da que, en el grupo de la fase A, wings y centros en X son producto directo (24!·24!); es que la heurística del máximo de tablas separadas es muy floja cuando una parte ya está resuelta y la otra no. La fase C (dominó) con centros tampoco: desde estados aleatorios del grupo, a 5·10⁶ nodos falla en 4 de 6, también con la heurística inflada (×1,5, ×2) o sumando parte de la de los centros. Separarla (C1 emparejar ignorando los centros, C2 centros con macros que no deshacen el emparejamiento) tampoco: C2 no termina nunca (el grupo dominó acopla las paridades de aristas y centros: el orden del grupo es 64 veces menor que el producto de sus proyecciones). Con alfabetos de macros que no mueven los centros (414, 210 y 94 macros de hasta 5 movimientos) la búsqueda es exacta para las aristas pero la cota queda muy por debajo (una macro de 5 movimientos avanza como 1–2) y no termina en ninguna fase. El solver de cs0x7f resuelve esto con centros y aristas a la vez y ~230 MB de tablas, fuera del límite de 100 MB.
- **Dejar que las fases de aristas estropeen los centros y arreglarlos después con 3-ciclos**: 20–34 pegatinas de centro descolocadas al acabar, demasiado caro.
- En el voraz de aristas: **preparación de dos giros** (peor que la anticipación: 89,6 frente a 85,4 en el 6x6, y 14 veces más lento) y **anticipación solo sin preparación** (rápida, pero +5 movimientos en el 6x6).
- En los centros del 6x6: elegir, entre 24 soluciones de la última etapa de búsqueda, la que deja más oblicuos ya en su cara (−1,2 en 16 casos: ruido); probar las tres rotaciones del cubo y quedarse con la más corta (−2,6 en centros pero +4,4 en aristas: ruido, y el doble de tiempo); anticipación en el voraz de 3-ciclos de centros (peor); preparación de dos giros en los conmutadores dobles (peor).
- Evitar la paridad PLL del 6x6 cambiando la asignación de dos ranuras: al acabar el voraz todas las ranuras están formadas y cambiar dos cuesta más que el algoritmo de paridad (queda en el código, con un límite de 2 wings perdidas, pero casi nunca se usa).

## Tests más rápidos
- Los tests largos del solver (4x4–7x7 y Megaminx) reparten los casos entre **worker_threads** (`tests/paralelo.mjs`, `tests/trabajador.mjs`): los scrambles se generan y las soluciones se comprueban en el hilo principal, y cada hilo genera sus tablas una vez y resuelve los casos que se le van dando. Hilos: los núcleos disponibles (o `HILOS=n`).
- `node --test --test-concurrency=1`: un fichero de tests a la vez, para que los hilos no compitan por los núcleos. Varios solvers tienen límites de tiempo (la reducción del 4x4, el Megaminx, el 3x3 final): con más hilos que núcleos darían soluciones más largas en el test que en la app.
- No he cacheado tablas entre ficheros: cada fichero es un proceso y generarlas cuesta segundos, frente a minutos de resolver.

# Sesión «repaso general, parte 2» (23/12/2026): la reducción del 4x4
Sustituye a lo dicho antes sobre los límites en ms y el segundo intento del 4x4.
- **WCA-3**: si la búsqueda no llegaba, el segundo intento repetía la misma y se acababa en los conmutadores (170–220 giros). Ahora los
  límites de `reducir` son **de nodos** (mismas reducciones en cualquier máquina) y cada intento parte de otro giro (`Fw`, `Uw`, `Rw`, `R`…),
  que se antepone y se simplifica: diez intentos cortos y, si no basta, otra ronda con cinco veces más nodos.
- **Muchos intentos cortos ganan a pocos largos** (198 scrambles; media, máximo, p90): límite de 1,5 M nodos en la fase 2, 52,7 / 56 /
  4,9 s; 300.000, 53,1 / 57 / 3,2 s; 100.000, 53,2 / 58 / 2,1 s (elegido); 60.000, 54,0 / 188 / 1,7 s (sin segunda ronda).
- `msReduccion` ya no existe. El método de conmutadores queda de respaldo.

# Sesión «cubos casi resueltos» (23/12/2026): cerca del resuelto
- **3x3 (WCA-1)**: antes de Kociemba, `resolverCortoKociemba` busca la óptima hasta 8 giros. El tope de 8 giros que proponía el repaso no
  bastaba: al azar cuesta 0,02 ms, pero en un estado que ya está en G1 (p. ej. solo la última capa) las tablas de la fase 1 no podan y
  eran ~2 s. Por eso lleva una poda por piezas fuera de sitio (un giro mueve 4 esquinas y 4 aristas) y un tope de 10.000
  nodos (~9 ms): si se agota, Kociemba como siempre. Hasta 6 giros se halló en los 300 casos probados de cada distancia.
- `tests/kociemba-referencia.json` no cambia: sus soluciones son de estados mezclados, a los que la búsqueda corta no llega.
- **4x4 a 7x7 (WCA-2)**: `src/core/busqueda-corta.js`, encuentro a mitad de camino (tabla a 2 giros + 2 giros desde el estado): la más corta
  si hay una de 4 giros o menos, contando los anchos como 1. Los estados se comparan renombrando los colores por orden de aparición, así
  que no hay que normalizar la orientación (la causa del fallo en los pares). 2–9 ms por estado mezclado; la reducción no cambia. No se
  usa cuando se pide un `metodo` (los tests del respaldo).
- Un radio mayor no se ha puesto: con 3 + 2 la tabla del 7x7 tendría ~100.000 estados para un caso que casi no se da.

# Sesión «soluciones más cortas en 4x4–7x7» (23/12/2026): centros por haz
Sustituye a la búsqueda IDA* por parejas de órbitas y a los 3-ciclos voraces en los centros del 5x5–7x7 (noches 4 y 6). El código antiguo se ha quitado.
- **Dónde se iban los giros** (24 casos, semilla fija; centros / aristas / 3x3 / paridad): 5x5 43,7 / 56,3 / 18,4 / 0,1; 6x6 151,5 / 86,3 / 19,8 / 3,5;
  7x7 209,5 / 118,3 / 18,9 / 0. En el 6x6, la búsqueda resolvía los centros en X en ~31 giros y los oblicuos costaban ~120.
- **Haz y remate** (`nxn-haz.js`): las tres etapas de siempre, con todas las órbitas a la vez en el 5x5 y el 6x6. Un haz de 2.000–3.000 estados,
  ordenado por la suma de las distancias, deja unas pocas piezas fuera; otro haz pequeño de conmutadores termina desde los 20 mejores
  estados de cualquier nivel. La nota de la noche 4 (el haz «se atasca a un giro») sigue siendo cierta: lo que lo arregla es el remate.
- Lo que más ayudó en el remate, por orden: contar los giros **reales** (lo que se anula con lo anterior; 6x6, ~135 → ~119); **recortar** el final de
  los conmutadores en las etapas 1 y 2 (lo que solo mueve piezas dentro de su clase sobra; 183 → 158); añadir [A, B] de dos capas (4 giros).
- En N impar no se recortan los giros que mueven los centros fijos: el cubo quedaba sin resolver (2 de 14 casos en el 5x5, arreglado).
- **7x7**: con las seis órbitas a la vez sale peor (220–270). Van por haz las exteriores y luego las interiores con la capa 3 suelta (~79 giros),
  y los oblicuos, al final, con el remate (ancho 40).
- **5x5**: se prueban las tres rotaciones del cubo y se queda la más corta (36,3 → 34,3), porque el haz es mucho más rápido que la búsqueda anterior.
- El trabajo es fijo (anchos y niveles), no depende del reloj. Si una etapa no sale, los 3-ciclos de siempre.
- **Limpieza final**: ya existía (`simplificarNxN` une los tramos del mismo eje de toda la solución, también entre etapas); no había nada que ganar.

## Lo que no funcionó
- Solo cambiar el voraz de los oblicuos por un haz de conmutadores, con los centros en X ya resueltos: 6x6 151 → 142.
- En el 6x6, primero los centros en X y luego los oblicuos dentro de cada etapa: 159–176. Dar más peso a las piezas fuera de sitio en las etapas 2 y 3: peor.
- Haz más ancho en las dos primeras etapas sin contar las piezas fuera: igual con 300 que con 1.000. Más estrecho (1.500) en todo: +8 giros en el 6x6 y el 7x7.
- 6x6 con dos rotaciones y un haz de 1.000: +11 giros en los centros y más lento.
- Sin probar: anchos mayores en el 7x7 (184 con el remate a 60, frente a 192 con 20, en 5 casos) y conmutadores de 10 giros (186; el doble de tiempo y de memoria).
- Lo siguiente más caro son las aristas (6x6 ~90, 7x7 ~120), que no se han tocado. En móvil, el voraz de aristas del 6x6/7x7 va sin anticipar porque los centros
  pasan de 5 s (`prisa`, por reloj): ahí hay ~6 giros en el 6x6.
