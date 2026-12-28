<!-- índice: Decisiones: Square-1, Megaminx y FTO -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Los WCA que no son cubos NxN (Pyraminx y Skewb están en core-y-general y aprender-y-tutoriales). Texto movido sin cambios, en orden cronológico.

# Decisiones tomadas sin consultar (noche 1)

## Square-1 (scramble de movimientos aleatorios, de momento)
- Longitud: **40 en métrica de giros** (cada `/` cuenta 1 y cada capa girada en un `(x,y)` cuenta 1), que era el estándar de los scrambles de movimientos aleatorios; salen unas 15 barras de media (los de estado aleatorio de TNoodle tienen ~11-13).
- Cada `(x,y)` se elige al azar entre los que dejan el `/` siguiente legal (ninguna esquina cruzando el corte en ninguna capa); nunca `(0,0)`, y nunca dos `/` seguidos. x, y en −5..6.
- Formato `(x,y)/ (x,y)/ …`; cada unidad termina en `/`.
- Vista previa: capa de arriba vista desde arriba y capa de abajo vista desde abajo, con la línea de corte; la barra de abajo indica si la capa del medio está volteada.

## Megaminx
- Notación Pochmann: 7 líneas de 10 movimientos R/D alternos (empezando por R), cada uno `++` o `--` al azar, y la línea termina en `U` si el último fue `D++` o en `U'` si fue `D--` (como TNoodle).
- ~~`R++` gira todo menos la capa de la cara opuesta a R, 144° en sentido horario visto desde R~~ **(mal; corregido en la noche 5: ver "Corrección: R++ y vista previa del scramble")**; `D++` gira todo menos la capa de U, 144° en sentido horario visto desde D. La vista previa se calcula con el motor geométrico (132 pegatinas, dos "flores").
- Los 12 colores eran orientativos en la noche 1 (no hay un esquema único oficial). ~~**Noche 5: confirmados** con un Megaminx físico~~ (**mal**: había dos parejas de caras cambiadas; corregido el 28/12/2026, al final de este fichero). La red sí (ver abajo).

# Noche 2

## Square-1: corrección del estado resuelto (cambio respecto a la noche 1)
- El modelo de la noche 1 tenía la capa de arriba **desplazada una casilla** respecto a la de abajo: en su "resuelto", "/" conservaba la forma de cubo, lo que en el puzzle real no pasa. Comprobado con la página de Jaap Scherphuis (desde el cubo hace falta `(1,0)/(-1,0)` o `(0,-1)/(0,-1)` para seguir en forma de cubo) y con la Regulación WCA 12c1 (una de las superficies pequeñas de la capa del medio a la izquierda del frente). Consecuencia práctica: los scrambles de la noche 1 empezaban desde un estado que no es el resuelto real.
- Ahora las dos capas resueltas son `A E E A E E …` (A = arista, E = mitad de esquina) empezando en la casilla 0, alineadas. Desde resuelto, `(1,0) /` es legal y `(-1,0) /` no. Se actualizó el test de modelo con esta explicación.
- Colores: blanco arriba, esquema occidental. Por la Regulación 4d3 (se mezcla con el color más oscuro delante, de los dos posibles), el frente es el **azul** (la noche 1 tenía el verde).

## Square-1: representación
- **Motor** (`square1-motor.js`): ids de pieza por casilla, como en la noche 1 (las funciones de giro y "/" eran correctas y se conservan). Las formas se representan con máscaras de 12 bits (bit = empieza una pieza): 322 máscaras válidas, 19.305 combinaciones arriba/abajo.
- **Estado público** (`square1.js`, el que usan la interfaz y el editor): cada capa es una lista de piezas con sus colores (`[cara, lateral]` o `[cara, lateral1, lateral2]`) y la casilla inicial. Así el validador puede detectar piezas inexistentes, especulares, giradas, repetidas y capas que no suman 12 casillas, cosas que con ids no se pueden ni representar. Un test comprueba que los dos modelos coinciden en 300 secuencias legales.
- Interfaz común: hacía falta `clonar(estado)` (el estado ya no es un array) y que `pegatinasEditables(estado)` pueda depender del estado (los índices dependen de la forma). Ambos son **opcionales con valor por defecto**, así que los demás puzzles no cambian.

## Square-1: paridad (demostrada, no supuesta)
- **No hay ninguna restricción de paridad**, tampoco con la capa del medio. Demostración en los tests:
  1. BFS sobre (forma, paridad, capa del medio) con `(1,0)`, `(0,1)` y "/": las 19.305 formas aparecen con las 4 combinaciones de paridad y capa del medio (77.220 estados).
  2. Schreier–Sims en la forma de cubo: el grupo de los movimientos que conservan el cubo es exactamente el de todas las permutaciones **pares** con la capa del medio libre (8!·8!). Con (1) se alcanza también la paridad impar, así que en cada forma hay 8!·8!·2 estados.
- Por tanto el validador no tiene comprobación de paridad; un test verifica que dos aristas intercambiadas, o solo la capa del medio volteada, se aceptan y se resuelven. (Queda en el validador una comprobación de alcanzabilidad de la forma como seguro; nunca falla.)

## Square-1: solver
- Dos fases, minimizando el número de barras:
  - **Fase 1**: llegar a la forma de cubo con la paridad correcta. Búsqueda sobre el estado real, podada con una tabla exacta forma×paridad (máximo 7 barras). Solo se prueban los giros `(x,y)` que dejan el "/" legal en esa forma, así que nunca se genera un movimiento imposible.
  - **Fase 2**: en forma de cubo, con `(3a,3b)` y "/" en las **dos** alineaciones en las que "/" es legal y conserva el cubo (la de "/" directo y la de `(1,1) / (-1,-1)`). Con una sola alineación, cada esquina queda pegada a una arista (grupo de 8!·2 elementos, comprobado): por eso hacen falta las dos. IDA* con dos tablas de poda combinadas (esquinas × qué aristas están arriba × capa del medio, y al revés; 5,6 millones de entradas cada una).
- Las tablas se generan en el navegador (~1 s) con un BFS por niveles (giros con coste 0, "/" con coste 1). Sustituí un primer BFS 0-1 con deque porque el deque podía desbordarse sin avisar.
- Tras la primera solución (~7 ms de media) sigue buscando otras más cortas durante 200 ms (80 ms para los scrambles). Los giros consecutivos se unen y se quitan `(0,0)` y "/ /".

## Square-1: scramble de estado aleatorio
- **Distribución**: uniforme entre los estados alcanzables en los que se puede hacer "/" sin girar antes (Regulación 4b3d). Como todas las formas tienen el mismo número de estados (8!·8!·2), basta con elegir una de las 3.678 formas "cortables" al azar y luego permutaciones y capa del medio al azar. Un test de chi cuadrado lo comprueba.
- **Longitud mínima**: 11 movimientos en la métrica 12c4 (Regulación 4b3d). La longitud de mi solución no basta (no es óptima), así que se comprueba **de forma exacta**: encuentro a mitad de camino con los estados a ≤ 6 movimientos del resuelto (precalculados como hashes) y una búsqueda de ≤ 4 desde el estado, podada con la distancia exacta en barras. Con hashes, un falso positivo solo puede hacer que se descarte un estado válido, nunca que se acepte uno corto. Calculé que, sin esta comprobación, hasta 1 de cada ~16.000 estados podría incumplir la regla (cota: 7,4·10⁸ secuencias de ≤ 10 movimientos).
- El scramble es la inversa de la solución; formato `(x,y)/ (x,y)/ …` con x, y en −5..6. Puede acabar en "/" o en un giro.

## Square-1: editor
- Pensado para el móvil: la herramienta **Mover piezas** (elegida por defecto) intercambia dos piezas con dos toques. Si una es esquina y la otra arista, se intercambian los bloques que empiezan en cada una, ampliados con las piezas siguientes hasta ocupar lo mismo (por ejemplo, esquina+arista ↔ arista+esquina). Así se puede cambiar la forma sin que sobre ni falte ninguna pieza; al cambiar de capa, una esquina conserva su quiralidad. Una primera versión ("esquina ↔ dos aristas seguidas") no permitía salir de la forma de cubo, donde nunca hay dos aristas juntas.
- También: pintar pegatinas con la paleta, botones para girar cada capa 30° y voltear la capa del medio (o tocar su barra).
- Para esto añadí a la interfaz común, todo opcional: `herramientas`, `usarHerramienta`, `herramientaInicial`, `indicesInmediatos`, `accionesEditor` y `aplicarAccion`. Servirán para otros puzzles (4x4, Megaminx).

## Métricas
- Se informa en **barras**, en **movimientos WCA** (Regulación 12c4: cada `(x,y)` cuenta 1 y cada "/" cuenta 1) y en **métrica de giros** (cada capa girada cuenta 1, como en la noche 1).

# Noche 5: Megaminx (validador, solver y editor)

## Colores y red: confirmados (los colores, mal: corregidos el 28/12/2026, al final de este fichero)
- El esquema de colores y la red (dos "flores": U con sus 5 vecinas vistas desde arriba y D con las suyas vistas desde abajo) están **comprobados con un Megaminx físico**. No se han tocado: color *i* = cara *i* (U blanco, F verde oscuro, R rojo, BR morado, BL amarillo, L azul, D gris, DR verde claro, DBR rosa, B crema, DBL naranja, DL celeste).
- Lo único que ha cambiado en `megaminx-geo.js` (la geometría salió de `megaminx.js` sin cambios) son los **nombres internos** de las caras del anillo inferior, que estaban desplazados una posición (la cara 7, que está delante a la derecha, se llamaba "DBR"). Solo eran nombres internos (no salían en ningún sitio); ahora se calculan comprobados con un test (vecinas de cada cara).

## Notación de las soluciones
- Los **scrambles siguen en Pochmann** (`R++`, `D--`, `U'`…), sin cambios.
- Las **soluciones** usan notación de caras: **U, F, R, BR, BL, L** (arriba y su anillo, en sentido horario visto desde arriba, F delante) y **D, DR, DBR, B, DBL, DL** (abajo y su anillo: DR debajo de F y R, B detrás y opuesta a F). Giros: `R` = 72° horario mirando la cara R de frente, `R'` = 72° antihorario, `R2` = 144° horario, `R2'` = 144° antihorario.
- Elegí esta convención porque es la más extendida en algoritmos y simuladores (es la que leen, por ejemplo, el simulador de ruwix y el solver de cubzor, y la que se usa en los hilos de algoritmos de speedsolving.com). Alternativas que existen: DFR/DFL/DB en vez de DR/DL/B (preferida por algún usuario de speedsolving para que todas las de abajo empiecen por D) y la de Randelshofer, con UR/UL y el puzzle sujeto de otra forma.
- La interfaz tiene una **leyenda** ("Notación: qué cara es cada letra": la red con la letra de cada cara en su centro y la explicación de los sentidos) y, durante la reproducción, el editor muestra esas letras en los centros.
- **Métrica**: cualquier giro de una cara (72° o 144°, en cualquier sentido) cuenta 1. Todas las longitudes de esta noche están en esta métrica.

## Modelo de piezas (`megaminx-piezas.js`)
- No está escrito a mano: una pegatina pertenece a la pieza formada por las caras en cuya capa está su centro (1 cara = centro, 2 = arista, 3 = esquina). Salen 12 centros, 20 esquinas y 30 aristas; las pegatinas de cada pieza, en sentido horario visto desde fuera. Sobre eso, `crearModeloPiezas` (el mismo de los demás puzzles) da posiciones y orientaciones (3 en esquinas, 2 en aristas).
- Los 48 giros de cara se calculan con el motor geométrico (`crearGeoPuzzle`, mismos cortes que los de Pochmann). Un test comprueba que pegatinas y piezas coinciden tras 300 giros al azar, que `X X = X2`, que las caras no vecinas conmutan y las vecinas no, etc.
- **Orientación libre**: el motor geométrico da también las 60 rotaciones del puzzle entero. Si los centros pintados son una de ellas, se reetiquetan los colores para que cada centro tenga "el de su cara" y la solución sale en el sistema de referencia de quien sujeta el puzzle (como en los cubos). Los scrambles Pochmann mueven los centros (`R++` es una rotación más un giro), así que esto se usa siempre.

## Restricciones: demostradas (`megaminx-grupo.js`, test "restricciones demostradas")
- Con Schreier–Sims (`src/core/grupo.js`) sobre los 12 giros de cara (que no mueven los centros), 2,4 s:
  - grupo de las esquinas (sus 60 pegatinas): **20!/2 · 3¹⁹** exactamente;
  - grupo de las aristas (60 pegatinas): **30!/2 · 2²⁹** exactamente;
  - grupo entero: **el producto** = 100.669.616.553.523.347.122.516.032.313.645.505.168.688.116.411.019.768.627.200.000.000.000 ≈ 1,0067·10⁶⁸.
- Cada giro es un 5-ciclo de esquinas y otro de aristas (permutaciones pares) y no cambia la suma de giros de las esquinas (mód. 3) ni la de volteos de las aristas (mód. 2); el test lo comprueba en los 48 giros. Como el conjunto de estados que cumplen esas cuatro condiciones tiene exactamente ese tamaño, **no hay ninguna otra restricción**. En particular, **las paridades de esquinas y aristas son independientes**: a diferencia del 3x3, dos esquinas y dos aristas intercambiadas a la vez **también** es imposible.
- Consecuencias en el validador: esquina girada, arista volteada, dos esquinas intercambiadas y dos aristas intercambiadas son imposibles; dos esquinas giradas en sentidos opuestos, dos aristas volteadas, un 3-ciclo y dos parejas intercambiadas son posibles (los tests los resuelven).
- Comprobación empírica: todos los scrambles pasan el validador (1000 en `npm test`) y los estados alterados fallan con su mensaje.

## Validador
En orden: 11 pegatinas de cada color (y ninguna sin pintar); centros de colores distintos; centros que sean una orientación del esquema (si no, se dice qué pareja de opuestos está mal o, si los opuestos están bien, que el orden es especular); cada esquina y arista debe existir (combinación de colores real, no especular) y aparecer una sola vez (si no: "aparece 2 veces (en … y en …) y falta la …"); y las cuatro restricciones demostradas. Los nombres de posición (p. ej. "la esquina de BL-L-DBL") son los del sistema de referencia de quien pinta.

## Cota inferior del número de Dios (`cotaInferiorConteo`)
- **48 giros de cara**, calculada aquí por conteo. Las caras no vecinas conmutan (sus capas no comparten piezas), así que cuento secuencias en **forma normal de Foata**: pasos = conjuntos de caras no vecinas entre sí (cada una con 4 giros); cada cara de un paso tiene que ser vecina de alguna del paso anterior (si no, se podría adelantar) y distinta de todas ellas (si no, se unirían). Todo estado a distancia n tiene una secuencia así de n giros, así que el menor n con N(0)+…+N(n) ≥ |G| es una cota inferior. N(1) = 48, N(2) = 1.536 (60 parejas de vecinas ordenadas + 36 de no vecinas, ·16), N(3) = 43.520; sale **48**.
- Coincide con la cifra que se suele citar para el Megaminx en esta métrica (no he encontrado la fuente original, así que la doy como calculada aquí).

## Solver (`megaminx-solver.js`, `megaminx-busqueda.js`, `megaminx-ultima.js`)

### Etapas con búsqueda
Cada etapa resuelve unas pocas piezas con IDA* usando un conjunto de caras que se va reduciendo. La idea: cuando se deja de usar una cara, las piezas que solo están en caras ya retiradas no se vuelven a mover, así que **ninguna etapa deshace las anteriores sin necesidad de protegerlas**. En las etapas finales, en las que las caras permitidas tocan piezas ya resueltas, esas piezas entran en el objetivo de la búsqueda (se protegen).

| Etapa | Caras permitidas | Piezas nuevas |
|---|---|---|
| Base 1 | todas menos D (11) | D-B, D-DBL, DBL-B, D-DBL-B |
| Base 2 | sin D, B, DBL (9) | D-DL, DBL-DL, D-DBL-DL |
| Base 3 | sin D, B, DBL, DL (8) | D-DR, DR-DL, D-DR-DL |
| Base 4 | U, anillo superior y DBR (7) | las 5 piezas que quedan de D y del anillo inferior |
| Anillo 1–3 | U + anillo superior, quitando BL, L y BR | las piezas de BL, L y BR que tocan el anillo inferior (3, 5 y 5) |
| F2L 1 | U, F, R | las 5 piezas de F que no son de U ni de R |
| F2L 2 | U, F, R | F-R, F-R-DR, R-DR (protegiendo las 5 anteriores) |
| F2L 3 | U, F, R | las 4 de R que quedan (protegiendo las 8 anteriores) |
| Última capa | — | las 10 piezas de U, con macros |

- **Tablas de poda**: para grupos de ≤ 3 piezas, distancia exacta (BFS con los giros de la etapa). Los grupos **cubren todos los pares de piezas** de la etapa (tríos solapados: 4 tablas para 5 piezas, 26 para 12): la heurística (el máximo) es mucho más fuerte que con una partición — en la etapa Base 4 bajó de ~3 millones de nodos (120 ms) a ~40.000 (4 ms). Los huecos se numeran solo dentro de la región de la etapa, así que las tablas son pequeñas: 59 tablas, **2,9 MB** en total.
- **Elegir la más corta**: (1) IDA* da la solución más corta de cada etapa con sus giros; (2) de cada etapa se sacan hasta 6 soluciones de esa longitud mínima y se queda la que deja la siguiente etapa más fácil (cota de sus tablas) o, en la última de F2L, la que deja la última capa más corta; (3) todo se hace con el puzzle visto en sus 60 orientaciones: las 3 primeras etapas en las 60 (son baratas) y, por orden de lo que han costado, se terminan tantas como quepan en el tiempo; se queda la solución más corta. Las soluciones se simplifican (giros de la misma cara separados solo por caras que conmutan con ella se unen).
- **Tiempo**: límite de 2,5 s por defecto (`tiempoMax`); siempre se termina al menos una orientación, así que siempre hay solución. Cada orientación tarda ~60–120 ms; en `npm test`, 2,6 s de media y 3,0 s como máximo.
- **Respaldo**: si una etapa pasa de su límite de nodos (4·10⁷), se parte en sub-etapas de una pieza nueva cada una (con las demás protegidas), que siempre son mucho más fáciles. El test lo fuerza con un límite de 50 nodos y comprueba que la solución sigue siendo correcta.
- **Orientaciones atascadas**: en la primera ejecución de `npm test`, 1 de 163.570 etapas llegó al límite y esa solución tardó 10,8 s (buscar hasta el límite y luego el respaldo). Ahora, cuando ya hay una solución, una orientación en la que alguna etapa pase de 2·10⁶ nodos **se abandona** (no aporta nada esperarla); solo la primera orientación que se termina usa los límites normales y el respaldo. Con eso, en los 500 casos: 0 respaldos en 170.523 etapas y 3,0 s de máximo. Además, en dos pruebas aparte de 3.000 casos cada una con una sola orientación (6.000 soluciones), ningún fallo (máximo 113 giros).
- Comprobación interna: la solución se aplica al estado del usuario y, si no lo resolviera, se devolvería un error en vez de una solución incorrecta.

### Última capa: macros encontradas por búsqueda
- **Generación** (~0,7 s): se recorren todas las secuencias canónicas de hasta 6 giros de U, F, R (449.389) y se guarda, para cada "huella" (dónde quedan las 12 piezas de F y R que no son de U), la primera secuencia p que la produce; cada secuencia c con la misma huella da la **macro p · c⁻¹**, que deja todo en su sitio salvo la última capa. (La primera versión usaba c⁻¹ · p: salían "macros" de 3 giros que no lo eran; ahora cada macro se comprueba sobre las 40 piezas que no son de U.) Se añaden sus inversas, sus imágenes especulares (R↔L, BR↔BL, con los sentidos cambiados) y todas giradas alrededor de U, y de cada efecto en la última capa se guarda la más corta: **10.765 efectos**, con macros de 1 a 12 giros.
- **Resolver**: para cada macro a de la biblioteca se busca en una tabla hash si el estado que deja es el efecto de otra macro b; la solución es a·b⁻¹, la más corta (también probando antes U, U2, U2', U'). Tarda ~6 ms.
- **Demostración (test exhaustivo en `npm test`)**: se recorren los **4.665.600** estados posibles de la última capa (5!/2 · 3⁴ · 5!/2 · 2⁴): **4.661.530** se resuelven con dos macros (calculado como conjunto de todos los a⁻¹·b) y los **4.070** restantes con una macro corta delante y dos más; el test resuelve esos 4.070 y comprueba cada solución. `test:rapido` comprueba una muestra de 1.000.
- Longitud media de la última capa: ~18 giros en un estado al azar; en el solver, ~15 (porque se elige la última etapa de F2L que la deja más corta).

### Lo que no funcionó
- **7 piezas solo con U y R** (la etapa "R" como subgrupo de dos caras, como en un F2L 2-gen): más de 3·10⁷ nodos sin terminar. Se hace con U, F, R protegiendo lo anterior.
- **Fusionar Base 2 y Base 3** (6 piezas a la vez): ahorra ~2,5 giros pero tarda ~0,7 s y a veces no termina. Sí fusioné las dos primeras (ahorra ~1,6 giros y tarda ~3 ms).
- **Macros de hasta 7 giros** (3,1 millones de secuencias): la última capa baja solo de 18,5 a 18,3 y la generación tarda varios segundos.
- **Más soluciones por etapa** (12 en vez de 6): igual longitud (más tiempo por orientación, menos orientaciones probadas).

## Interfaz
- Editor y "Resolver" activos en el Megaminx (era el último "próximamente"). Vistas **Red / Arriba (U) / Abajo (D)**: en el móvil (390 px) la red completa deja pegatinas de ~11 px; cada flor ampliada, de ~30 px.
- **Rellenar cara** (como en el NxN) y **Deshacer** (nuevo, para todos los puzzles: botón y Ctrl+Z; deshace pintar, herramientas, acciones, *Resetear* y *Cargar scramble*, hasta 200 pasos).
- Reproducción: las etapas en la barra de fases (Base 1–4, Anillo 1–3, F2L 1–3, Última capa; coloreadas por grupo), "Paso 36/90 · Anillo 3" y las letras de las caras en los centros del editor.
- Campos nuevos (opcionales) de la interfaz común: `leyendaNotacion()` (`{svg, texto}`, se muestra en un desplegable bajo las fases; abierto por defecto en pantallas anchas), `renderizar(estado, {etiquetas})` y `fases[].grupo` (clase de color de la fase).

# Noche 5 (corrección): R++ y vista previa del scramble

## Problema
En la vista previa del scramble del Megaminx, los centros cambiaban de color de un scramble a otro (siempre los 12 colores, como si el puzzle entero estuviera girado).

## Diagnóstico: las dos cosas a la vez
**(a) Que los centros se muevan es lo correcto.** Los movimientos Pochmann `R++` y `D++` giran todo el puzzle salvo una capa, así que equivalen a una rotación del puzzle entero más un giro de esa capa: tras el scramble, los centros están en otro sitio respecto a como se empezó (blanco arriba, verde delante). En un Megaminx real pasa lo mismo, y TNoodle dibuja así su imagen (no la reorienta). Comprobado en un test con 1000 scrambles: la disposición de los centros es siempre una de las 60 rotaciones rígidas del esquema (las vecinas siguen siendo vecinas y en el mismo orden). En 1000 scrambles aparecen las 60 orientaciones.

**(b) Pero además había un fallo en `R++`.** Se definía como "todo menos la capa de la cara opuesta a R (DBL), girado alrededor del eje de R". La definición de la WCA (notación de Stefan Pochmann) es **sujetar la cara L y girar todo lo demás**, 2/5 en sentido horario visto desde la derecha. En TNoodle (`MegaminxPuzzle.java`), `R` es `bigTurn(DBR)`: todo menos la capa opuesta a DBR, que es L, girado como la cara DBR. Así que nuestro `R++` giraba el bloque equivocado y alrededor del eje equivocado. Un scramble hecho en un Megaminx real no coincidía con nuestra vista previa, aunque fuera un estado válido. Ni el validador ni el solver lo notaban: un estado válido se resuelve igual. `D++` (todo menos U, visto desde abajo) y `U` sí estaban bien.
- No pude ejecutar el código de TNoodle aquí (el entorno no deja ejecutar código descargado), así que lo usé como referencia leída. De `bigTurn` (los `swapCenters` y `swapWholeFace`) saqué cómo se mueven los centros en un quinto de `R` y de `D`, y los tests comparan con eso.
- El test de `D++` contra los ciclos de TNoodle pasaba ya con el código antiguo. Eso confirma que nuestro sentido de giro y el de TNoodle coinciden, y que el fallo estaba solo en `R++`.

## Corrección
- `megaminx-geo.js`: `R++`/`R--` giran ahora las pegatinas que no son de la capa L alrededor del eje de DBR (`eje: DBR, umbral: −H`).
- Tests nuevos (`tests/megaminx-pochmann.test.mjs`):
  - Tras `R++`, las únicas pegatinas que no se mueven son la capa L y el centro de DBR (con el código antiguo eran la capa DBL y el centro de R: **el test falla con el código antiguo y pasa con el nuevo**).
  - `R++ L2'` es una rotación del puzzle entero.
  - Los centros tras `R++`, `R--`, `D++` y `D--` coinciden con los de TNoodle.
  - Rigidez de los centros en 1000 scrambles.
- **Vista previa**: después de aplicar el scramble, se aplica al estado la rotación del puzzle entero (una de las 60) que devuelve los centros a la orientación de referencia (blanco arriba, verde oscuro delante; los colores comprobados con el Megaminx físico). Solo cambia cómo se muestra: el scramble es el mismo. Es el campo opcional `estadoVistaScramble(estado)` de la interfaz común; `main.js` lo usa para la vista previa y para *Cargar scramble actual*, que carga ese mismo estado reorientado.
- **Indicación bajo la vista previa** (`notaScramble(movs)`): "Empieza con el blanco arriba y el verde oscuro delante. Al terminar, el centro blanco queda en X y el verde oscuro en Y: gira el Megaminx entero hasta poner el blanco arriba y el verde oscuro delante, y coincidirá con la imagen." X e Y se calculan para cada scramble.
- Verificación: en 1000 scrambles la vista previa tiene siempre los mismos colores de centro en las mismas posiciones. El estado reorientado pasa el validador y el solver lo resuelve en el 100 % de 1000 casos (con una orientación, para que el test no tarde). La prueba de humo comprueba la vista previa en tres scrambles, la indicación y que el editor tras *Cargar* muestra exactamente la vista previa.

# Noche 12: FTO (Face-Turning Octahedron)

## Notación: la del Reglamento WCA 2027 (12f)
La WCA aprobó el FTO el 24/06/2026 como modalidad oficial desde el 2 de enero de 2027 (media de 5). El texto del reglamento aún no está en la versión publicada (1/4/2026); está en la rama `drafts2027` de github.com/thewca/wca-regulations (PR #31, «P002-FTO», último commit 16/11/2026):
- **12f1**: «The puzzle is oriented with four faces visible, and the corner between them facing the scrambler.»
- **12f2/12f3**: U (arriba), F (delante), R, L, B (detrás), D (abajo), BR (detrás a la derecha), BL (detrás a la izquierda); 120° en sentido horario, con `'` antihorario.
- **4d6**: se mezcla con blanco arriba y verde delante. **4b3**: el FTO **no** está entre las excepciones, así que el scramble tiene que ser de **estado aleatorio** (uniforme entre los estados que necesitan al menos 2 giros). **10f3**: desalineación máxima de 60°.

Con el vértice hacia quien mezcla, las cuatro caras de delante son U (arriba), R, F (abajo) y L; detrás, B es la vecina de U, BR la de R, BL la de L y D la de F. Opuestas: U–D, F–B, R–BL, L–BR (los tests lo comprueban sobre la geometría).

**csTimer usa las mismas letras** (`U D F B L BR R BL` con `'`; en su scramble de movimientos aleatorios agrupa justo esas parejas opuestas), así que no hay diferencia que explicar. csTimer tiene además notaciones propias para practicar (giros dobles, `Rw`, `T`, rotaciones entre corchetes) que no forman parte de la notación WCA: no las usamos.

## Colores: los de TNoodle
El reglamento solo exige un color distinto por cara (3a3). El esquema por defecto es el del programa oficial de scrambles, TNoodle (`FaceTurningOctahedronPuzzle.getDefaultColorScheme`): U blanco, F verde, R rojo, L morado, B azul, D amarillo, BR gris, BL naranja. Cumple 4d6 (verde comparte esquina con blanco). Con tonos de la paleta de la app (morado y gris, los del Megaminx). **Pendiente de comprobar con un FTO físico** (la mayoría de FTO de la comunidad, p. ej. el DianSheng, usan este esquema, pero no lo he podido verificar).

## Modelo
- `crearGeoPuzzle` con el octaedro (vértices en (0,0,±1) y (±1,±1,0)/√2) y un plano de corte por cara a 1/3 del inradio: 72 pegatinas, 27 por giro. Red 2D como la imagen de TNoodle: dos cuadrados (las caras de delante de frente y las de detrás vistas desde atrás).
- Piezas por las capas en las que está cada pegatina: 4 caras = esquina (6), 2 = arista (12), 3 = triángulo (24).
- **Tétradas**: las caras se reparten en A = {U, F, BR, BL} y B = {R, L, B, D}, que no se tocan entre sí. Cada arista une una cara A y una B, y alrededor de una esquina se alternan. Ordenando las pegatinas de cada pieza desde una cara A, ningún giro voltea una arista y las esquinas solo giran 0 o 2 pasos (de 4): eso hace las coordenadas mucho más simples.
- El FTO **no tiene ninguna pieza fija**: el estado son las 72 pegatinas tal como se sujeta, y está resuelto si cada cara es de un color (en cualquier orientación).

## Restricciones: demostradas (`fto-grupo.js`)
Schreier–Sims sobre las pegatinas: esquinas 6!/2·2⁵ = 11.520, aristas 12!/2, cada órbita de triángulos (los de las caras A y los de las B, nunca se mezclan) 12!/2, y el puzzle entero **exactamente el producto**: 158.260.810.061.489.362.698.240.000.000. No hay ninguna otra restricción.
- De las 24 rotaciones del puzzle entero, **12 están en el grupo** (las de la tétrada, que no cambian A por B); las otras 12 cambian a la vez la paridad de esquinas, aristas y triángulos.
- Posiciones distintas = |G| / (648² · 12) = **31.408.133.379.194.880.000.000** (648 = 3!⁴/2: en cada órbita de triángulos, los cambios pares entre triángulos iguales; 12: las orientaciones que se ven igual). Coincide con la de Wikipedia (6!·2⁶·12!·(12!)²/(2·4·3!⁸·12)). Las dos fórmulas cuentan lo mismo de dos maneras: Wikipedia habla de «paridades iguales de esquinas y aristas» porque deja libre la orientación; con la orientación fijada por las tétradas, las dos son pares.
- Comprobación empírica en los tests: 2000 giros al azar sobre el modelo de piezas cumplen todas las invariantes.
- **Cota inferior por conteo: 21** giros (8 caras × 2 sentidos; solo conmutan las opuestas, que se cuentan en un solo orden).

## Validador
Sin centros fijos, la orientación se deduce de las piezas: la mayoría de las aristas dice qué colores hacen de tétrada A (si hay empate, los triángulos), y entre las 12 rotaciones de esa mitad se elige la que deja más pegatinas en su sitio. Mensajes: pieza inexistente o especular, repetida o que falta, arista volteada, esquina girada un cuarto, triángulos en caras imposibles (de una tétrada a la otra), dos esquinas o dos aristas intercambiadas, número impar de esquinas giradas media vuelta, colores mal contados.

## Solver: fases
**Lo que hay publicado**: el scrambler oficial de TNoodle usa `fto3phase` (Levi Gibson), tres fases tipo Kociemba: G0 = todos los giros → G1 = ⟨U, R, L, B, D⟩ (aristas y triángulos de D en D) → G2 = ⟨R, L, B, D⟩ (aristas en su cara B, triángulos B, y los de A «pegados» a las esquinas) → resuelto (esquinas 6!/2·2⁵ × aristas 3⁴). csTimer (`ftocta.js`, de cs0x7f) tiene otro solver propio y métodos de entrenamiento de la última capa (L3T, TCP). Elegí las fases de fto3phase porque están pensadas para el estado aleatorio (lo que exige 4b3) y porque comprobé con Schreier–Sims que **G2 tiene 933.120 elementos tanto sobre todas las pegatinas como sobre esquinas + aristas**: dentro de G2 los triángulos no añaden nada, y la fase 3 cabe en una tabla exacta. Las coordenadas y las tablas son nuestras (`crearBuscador`):
1. **G0 → G1** (16 giros): posiciones y paridad de las 3 aristas de D (440) × posiciones de los 3 triángulos amarillos (220). Tabla exacta de 96.800.
2. **G1 → G2** (10 giros): aristas por cara B con la paridad de los tríos de R y L (6720) × triángulos de R, L y B (1680) = **11,3 M** (la tabla más grande, 11,3 MB; como la «TxE» de fto3phase), y una tabla por cara A: posiciones de sus 3 esquinas, en cuál de sus dos huecos A está la pegatina de esa cara (160) × posiciones de sus 3 triángulos (220). El objetivo es un subgrupo: **`crearBuscador` admite ahora `cierre`** (los giros que generan el subgrupo): las tablas empiezan con distancia 0 en todo lo que se alcanza desde el resuelto con ellos. Sin `cierre`, nada cambia para los demás puzzles.
3. **G2 → resuelto** (8 giros): esquinas (720 · 2⁶) × aristas (3⁴) = 3,7 M, exacta: óptima en G2 (como mucho 11 giros).
- Se toman las 20 primeras soluciones de la fase 1 (la más corta y una más) y se busca la fase 2 por longitud total creciente; al llegar a G2 (comprobado con la tabla de la fase 3) se hace la fase 3 y se comprueban las piezas.
- **Orientaciones**: el FTO se puede resolver desde cualquiera de sus 12 orientaciones del grupo, y la fase 2 cuesta muy distinto en cada una (de 30 ms a varios segundos para el mismo estado). El solver reparte el tiempo en rondas (40 ms por orientación, luego ×3) y se queda con la más corta dentro de `tiempoMax` (1 s por defecto). En los tests, 300 ms.
- **Scramble**: estado de piezas uniforme (esquinas y aristas en permutación par, número par de esquinas giradas, triángulos en cualquier orden), descartando los que están a menos de 2 giros. Para no sesgar el reparto, la solución tiene que llevar exactamente al resuelto de referencia (blanco arriba, verde delante), no a uno girado. Por eso no se reetiquetan colores: se gira el puzzle entero con una de las 12 rotaciones del grupo (conjugación), se resuelve en ese marco y se traducen los nombres de los giros. Todas llevan al mismo resuelto, así que se puede probar en los 12 marcos y quedarse con la primera (test: el scramble da exactamente el estado elegido).

## Lo que no funcionó
- **Coordenada de las esquinas de cada cara A con solo su media vuelta** (como fto3phase, que guarda `nCr(6,3)·2³`): en nuestro modelo la orientación depende de qué esquina es, así que no basta. Hay que guardar en qué hueco A está la pegatina de esa cara.
- **Aristas de la fase 2 sin la paridad de los tríos** (1680 en vez de 6720): muchos estados daban 0 en todas las tablas sin estar en G2 (hasta 116 rechazos en un estado y más de 8 s). Con las paridades, ningún rechazo en las pruebas.
- **Tablas extra de aristas o triángulos B × triángulos de cada cara A** (369.600 cada una): no podan más y cada nodo hace más consultas; más lento.
- **Más candidatas de la fase 1** (40–60): igual de largo y más lento que 20. Menos (8–10) alarga ~0,5 giros.
- La tabla de aristas sin paridades × triángulos B (2,8 M) generaba en 1,2 s, pero cada solución tardaba ~1,5 s de media con colas de más de 8 s. La de 11,3 M tarda ~1,8 s en generarse (×4 en móvil: ~8,4 s, dentro del límite de ~10 s acordado) y baja la media a ~0,25 s por orientación.

## Interfaz
Ningún cambio en `main.js`: el FTO entra por el registro (sale de `PUZZLES_PRONTO`, que queda vacío) y la interfaz común. La portada ya no dice «FTO pronto» y el pie lo cuenta entre los scrambles de estado aleatorio. Modo aprender: pendiente (ver ESTADO.md).

## Registro: campos mal escritos
`tsc` no ve un campo opcional mal escrito en la definición de un puzzle (cae en los campos propios). `tests/registro.test.mjs` lee `DefinicionPuzzle` y `Puzzle` de `src/core/tipos.d.ts` y comprueba que cada campo de cada puzzle del registro es de la interfaz o está en la lista de campos propios permitidos de ese puzzle (y que la lista no tiene campos que ya no existen). Comprobado: `avisoInicialisacion` en el FTO pasa `npm run tipos` y este test lo detecta.

## Colores del Square-1 (27/11/2026, commits 400faca y f57aa71 deshechos)
- **Qué hacía la reordenación**: en `square1.js` los índices de `PALETA` son caras: 0 = arriba, 1 = abajo y
  `LADOS = [4, 5, 2, 3]` = frente, derecha, detrás, izquierda. Antes: arriba blanco, abajo amarillo, frente azul,
  derecha naranja, detrás verde, izquierda rojo. `400faca` cambió los cuatro laterales (frente rojo, derecha verde,
  detrás naranja, izquierda azul) con el blanco arriba: eso es el esquema **especular** (la esquina de arriba-frente-
  derecha pasaba a blanco-rojo-verde en el sentido contrario al del cubo). `f57aa71` cambió además arriba y abajo:
  amarillo arriba, blanco abajo, rojo delante, verde a la derecha, naranja detrás, azul a la izquierda. Eso vuelve a
  ser el esquema occidental de siempre, **girado**: es exactamente la otra orientación que permite la 12c1 (dar la
  vuelta al puzzle sobre el eje de las dos superficies pequeñas de la capa del medio).
- **Regulación 4d3** (texto oficial, `thewca/wca-regulations`): «Square-1 is scrambled starting with the darker color
  on front (out of the 2 possible scrambling orientations)». No fija el color de arriba ni hay un esquema de colores
  obligatorio (3a3 solo pide un color distinto por cara). Con este esquema, los frentes posibles según 12c1 son azul o
  verde (blanco arriba) y rojo o naranja (amarillo arriba); el más oscuro es el **azul**: blanco arriba, azul delante.
  La orientación de la reordenación (rojo delante) no es la de 4d3, así que se deja la WCA por defecto y se deshacen
  los dos commits. Si un Square-1 físico tiene otro esquema, lo correcto es una opción de colores por puzzle (pendiente
  en ESTADO.md), no cambiar el de referencia.
- El `dist` de la noche 15 (db4ea5f), Pages y el artifact llevaban el amarillo arriba: se construyeron desde `main`,
  que ya tenía los dos commits (lo que no cambiaba el dist era solo una errata posterior en un comentario,
  «detrásgit», sin commitear). Este commit reconstruye el dist con el blanco arriba.

# Sesión «cubos casi resueltos» (23/12/2026): FTO y Square-1 (WCA-4)
- **FTO**: `src/core/busqueda-corta.js` con tabla a 3 giros + 3 desde el estado: la más corta hasta 6 giros, ~4 ms por estado mezclado. De paso, cerca
  del resuelto ya no se gasta el segundo entero de búsqueda.
- **Square-1**: `solucionCorta` da la solución con menos movimientos (12c4) si hay una de 10 o menos. Usa la misma búsqueda exacta que descarta
  scrambles cortos (~1,3 ms en un estado al azar) y luego saca el camino. El final solo prueba giros que dejan hacer «/»: sin eso tardaba
  hasta 1,2 s; ahora, 0,2 s como mucho.
- Mínimos movimientos, no barras: el solver normal minimiza barras, pero a esta distancia lo que se compara es la mezcla.
- El conjunto de estados cercanos (~0,18 s, una vez) lo crea el primer scramble; quien solo resuelve lo paga en su primera solución.

# Sesión «no perder lo pintado, y tests que faltan» (23/12/2026)
- **`estaResuelto` del Square-1 mira también la capa del medio**: antes daba por resueltos `(6,6)`, `(3,-3)` y `(-3,3)` desde el resuelto,
  con las dos capas giradas respecto a la del medio. El solver ya daba el giro que falta; era el juez (y el texto «Resuelto») el que fallaba.

# Sesión «scramble deformado y tutorial del FTO» (23/12/2026): reglamento de 2027 y tutorial

## Reglamento de 2027 frente a la app
- **Fuente**: rama `draft` de github.com/thewca/wca-regulations, commit `878551e7` (14/12/2026; PR #1302 «Regulation Changes for 2027»,
  fusionado). Su cabecera dice «Version: January 2, 2027»: esa es la fecha en que entra el FTO. La web oficial y la rama `official`
  siguen con la versión del 1/4/2026, sin FTO. Es, por tanto, el texto final previsto, **aún no publicado en la web** el 23/12/2026.
- La rama `drafts2027` y el PR #31 de la noche 12 ya no están en ese repositorio.

| Regla | Dice | La app |
|---|---|---|
| 12f1 | Cuatro caras a la vista y su vértice común hacia quien lo sujeta | Igual |
| 12f2, 12f3 | U F R L B D BR BL, 120° horario; con ', antihorario | Igual |
| 4d6 | Blanco arriba y verde delante | Igual |
| 4b3 | Estado aleatorio, a 2 giros o más del resuelto (sin excepción para el FTO) | Igual |
| 3a3 | Un color distinto por cara, sin esquema obligatorio | El de TNoodle |
| 10f3 | Desalineación máxima de 60° | No se usa |

- **No ha habido nada que corregir**: scrambles, enlaces y colores siguen igual. El reglamento no fija un texto para el scramble aparte de la notación.

## Tutorial: aristas, esquinas y triángulos
- **Por qué este método**: es el orden de Jaap y del curso de principiantes de StrefaKostek. Ocho secuencias, casi todas de 3 a 8 giros, y ninguna
  etapa estropea la anterior. El **Bencisco** (Ben Streeter) es mucho más corto, pero sus pasos intuitivos (tríos y centros) son lo
  difícil para quien empieza: se cita para después.
- **Aristas**: dos disparadores en espejo. Al acabar los seis huecos quedan tres aristas en ciclo (la permutación es par): un giro de U.
- **Esquinas**: U y F solo comparten un vértice y ninguna arista, así que `U F U' F'` no mueve aristas. Con «Cruzadas», «De una cara» y su
  inversa salen los 40 ciclos de tres (24 + 8 + 8).
- **Triángulos**: por encuentro en el medio, con U R F L no hay ciclos puros de menos de 10 giros (ni de 8 o menos con las ocho caras). Se
  enseña uno de 11 y su espejo: tienen dos de los tres triángulos en una misma cara, así que cada vez **entra uno bueno y no se
  estropea ninguno**, y las dos caras se ven a la vez. Los de 10 llevan una de las caras detrás.
- **Prueba de que está completo** (`tests/tutorial-fto.test.mjs`): un robot sigue las etapas con los algoritmos leídos del tutorial.
  Media de **205 giros** (6,8 + 21,3 + 9,8 + 12,9 + 154,5) y 257 como mucho en 150 scrambles; 13 secuencias de triángulos. Sabotajes: 4 de 4.
- **Diagramas**: con `diagrama` solo va a color el tipo de pieza de esa etapa. En los de triángulos se sigue cada pieza, no su
  color: dos de los tres son iguales y por colores parecería un intercambio.

## Comprobado por Óscar con un FTO (28/12/2026): colores, secuencias y tutorial
1. Los colores: blanco arriba y verde en F; rojo a la derecha, morado a la izquierda; detrás, azul (toca al blanco), gris (al rojo), naranja (al morado) y amarillo (al verde).
2. `U` en sentido horario mirando la cara blanca: la arista de detrás pasa a la derecha.
3. Desde el resuelto, `U F U' F'`: ninguna arista cambia. Con `L' R' L R` detrás, solo dos esquinas giran media vuelta (y triángulos).
4. Desde el resuelto, `L U' R U R' L F R' F' R L`: solo se ven cambiados un triángulo blanco y uno verde.
5. Resolverlo entero solo con el tutorial, y si algún texto no se entiende.

# Sesión «correcciones con los puzzles reales» (28/12/2026): colores del Megaminx
- **La nota de la noche 5 que daba los colores por confirmados estaba equivocada.** Óscar los ha comparado con su Megaminx: BR y L estaban
  cambiados (morado y azul), y DR y B también (verde claro y crema). Ahora: U blanco, F verde oscuro, R rojo, BR azul, BL amarillo, L morado,
  D gris, DR crema, DBR rosa, B verde claro, DBL naranja, DL celeste.
- Opuestas: blanco–gris, azul–celeste, rojo–naranja, verde oscuro–verde claro, morado–rosa, amarillo–crema. Coincide cara a cara con el
  esquema por defecto de TNoodle (`MegaminxPuzzle.java`, `defaultColorScheme`, leído ese día). Test en `tests/megaminx.test.mjs`.
- El Kilominx usa la misma paleta y se corrige a la vez. Solo cambian los nombres y tonos de los índices 3, 5, 7 y 9: estados, giros,
  enlaces y soluciones, iguales. Los colores personalizados se guardan por cara: siguen en la cara en la que se pusieron.
- El FTO (colores, secuencias y tutorial), comprobado por Óscar ese mismo día.
