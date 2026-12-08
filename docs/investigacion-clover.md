# Investigación: QiYi Clover Cube con jumbling (noche 18, 01–02/12/2026)

Sesión de investigación: **la app no cambia** (`src/` igual que en main). Los prototipos están en la rama
`investigacion/clover` (directorio `investigacion/clover/`, con un README de cómo reproducir cada uno). Punto de
partida: main en `54891d1`.

**En pocas frases**
- Las fuentes que se pueden leer dicen poco del Clover en concreto (diseñador Yukang Wu, fabricante QiYi MoFangGe,
  «variante del Curvy Copter»). Lo demás sale de un modelo geométrico con parámetros, **validado contra las cifras
  publicadas del Helicopter Cube** (grupo exacto) y del Curvy Copter. La hipótesis que encaja con todo lo publicado es:
  **Curvy Copter con las esferas de corte más pequeñas, de modo que las esquinas no se mueven** («un Curvy Copter sin
  esquinas», según un usuario de speedsolving). Hay que confirmarla con el puzzle físico (sección 1.4).
- Sin jumbling (solo giros de 180°): 12 aristas que solo giran + 24 centros en 4 órbitas de 6; **|G| = 6!⁴·2⁸ =
  68.797.071.360.000**, demostrado con Schreier–Sims.
- Jumbling: un giro de **arccos(1/3) = 70,53°** (o 109,47°) alinea las esferas de dos aristas vecinas y las libera;
  bloquea otras cuatro. Con jumbling y forma de cubo, los centros pasan a una sola órbita de 24: **24!·2¹¹**
  elementos, 13.298.362.520.002.560.000 posiciones a la vista. Las formas alcanzables crecen ×2,7 por giro (589.767
  formas a 7 giros) sin dar señales de acabarse.
- Propuesta: primero el Clover **sin jumbling** (una noche, usable: estado por pegatinas, validador, «Colocar
  piezas», solver en dos fases de ~45 giros, dibujo de superficies curvas); después el jumbling (estado = postura de
  cada pieza, legalidad por una regla exacta, scramble en forma de cubo).

---

## 1. Identificación

### 1.1 Lo que dicen las fuentes

| Dato | Fuente |
|---|---|
| «QiYi Mofangge Clover Cube — designed by Yukang Wu. A variant of the Curvy Copter.» Sección *Edge-turning Order 2* (giros por las aristas, de orden 2). | [Rob's Puzzle Page, *Rearrangement*](https://www.robspuzzlepage.com/rearrangement.htm) |
| «QiYi Mofangge Clover Cube Plus — A variant of the Curvy Copter, hybridized with a 2x2x2.» | ídem |
| «The Curvy Copter functions like a Helicopter cube, but it exposes central edge pieces that must be correctly oriented.» (Curvy Copter: Tom van der Zanden, fabricado por Meffert's) | ídem; [Jaap's Puzzle Page, *Helicopter Cube / Curvy Copter*](https://www.jaapsch.net/puzzles/helicopter.htm) |
| Clover Cube: inventor Yukang Wu, presentado en noviembre de 2014, primera muestra en febrero de 2015, producido por MoFangGe en 2015; la ficha lo clasifica como «Hybrid (face- and edge-turning hexahedron)». | TwistyPuzzles, museo, pkey 5804 (solo el extracto del buscador: la página devuelve 403 a lectores automáticos) |
| Un usuario lo describe como «un Curvy Copter sin esquinas», que se puede mezclar con o sin jumbling; sin jumbling es una resolución muy sencilla; con jumbling, aparece una «paridad» en la que todos los centros están en su órbita, pero hay que cambiar dos. | [Speedsolving, hilo «Qiyi Clover Cube»](https://www.speedsolving.com/threads/qiyi-clover-cube.78230/) (extracto del buscador; la página devuelve 403) |
| Clover Cube Plus: añade giros de 2x2; con ciertos giros cambia de forma; los jumbling pueden dejar piezas bloqueadas. | Fichas de tienda de TheCubicle (extractos del buscador; la página devuelve 429) |
| «Clover 3x3»: **no aparece en ninguna fuente leída.** Hay otros «Clover» de otras marcas (Verypuzzle Clover Cube / Clover Cube II, LanLan Master Clover Cube, QiYi Clover Pyraminx) que son puzzles distintos. | Rob's Puzzle Page; [PuzzleMad, Master Clover Cube](http://www.puzzlemad.co.uk/2022/02/no-need-to-fear-it.html) |
| csTimer no tiene scramble de Clover; el de Curvy Copter (`helicv`) es el mismo que el de Helicopter: **40 giros de 180° al azar por las aristas, sin jumbling** (máscara de aristas vecinas para no repetir). | código de csTimer, `src/js/scramble/utilscramble.js` (`case "heli": case "helicv"`) |

Lo que **no** se ha podido leer: las fichas completas de TwistyPuzzles y de las tiendas, y los vídeos (bloquean a
lectores automáticos). No se han usado cifras de memoria.

Contradicción que resolver con el puzzle físico: TwistyPuzzles llama «híbrido (caras y aristas)» al Clover Cube de
2015, mientras que Rob's Puzzle Page reserva el «híbrido con 2x2x2» para el Clover Cube **Plus**. La hipótesis de
este informe (esquinas fijas) solo es compatible con un Clover que **no** gira caras.

### 1.2 El modelo (prototipo `geo.mjs`)
Cubo de lado 2 ([-1, 1]³). Cada una de las 12 aristas tiene un eje por su punto medio (dirección a = (1, 1, 0)/√2,
etc.) y un corte esférico: **esfera de centro s·a y radio r**; gira lo que queda dentro. Con s → ∞ y el plano por los
centros de las caras vecinas sale el Helicopter Cube. En el modelo, la esfera pasa por los dos centros de cara vecinos
(r² = 1 + s² − √2·s), salvo que se diga otra cosa.

**Validación del modelo** (`piezas.mjs`, `paridades.mjs`):
- Helicopter (s = 1000): 8 esquinas (3 pegatinas) + 24 centros; grupo de 180° = **11.848.661.611.315.200.000 =
  8!·3⁷·6!⁴/2**, que es exactamente 24 × las 493.694.233.804.800.000 posiciones de Jaap (él divide entre las 24
  orientaciones del cubo entero). ✔
- Curvy Copter (s = 2,5): 8 esquinas + 12 aristas (2 pegatinas) + 24 centros; grupo **3.033.257.372.496.691.200.000
  = 8!·3⁷·6!⁴·2⁷**, el **doble** de lo que da Jaap (8!·3⁷·6!⁴·2⁶). El prototipo muestra por qué: cada giro de 180° hace
  exactamente una transposición en **dos** órbitas de centros distintas (`paridades.mjs`), así que la restricción
  «la paridad de todos los centros es par» que Jaap cuenta aparte ya se deduce de «la paridad de cada órbita coincide
  con los giros de las aristas de esa órbita»: Jaap divide entre 2 una vez de más. Lo calculado es el orden exacto
  del grupo del modelo (Schreier–Sims), el mismo método que reproduce su cifra del Helicopter.

### 1.3 Cómo cambia el puzzle con el corte (`barrido.mjs`)
| Corte | Piezas | Grupo de 180° |
|---|---|---|
| s > √2 (Curvy Copter) | 8 esquinas (3 casquetes), 12 aristas, 24 centros | 8!·3⁷·6!⁴·2⁷ |
| **√2 > s, esferas por los centros de cara** (hipótesis Clover) | **esquinas fijas** (no están en ningún casquete), 12 aristas, 24 centros | **6!⁴·2⁸** |
| las 4 esferas de una cara **no llegan** al centro | además, un centro de cara fijo | 6!⁴·2⁸ |
| las 4 esferas **se pasan** del centro | aparecen un centro de cara (4 casquetes) y piezas pequeñas de 3 casquetes | mucho mayor (10³⁹–10⁴⁷) |

Con esquinas fijas, cada cara muestra un **trébol**: los cuatro círculos de las aristas de esa cara pasan por su
centro; donde se cortan dos círculos queda un «pétalo» (un centro, apunta a una esquina), cada círculo forma una «hoja»
(la arista, con una pegatina en cada cara vecina) y las cuatro esquinas quedan fuera (fijas). Ver la captura
«resuelto» (sección 4).

**Piezas del Clover (hipótesis)**: 1 núcleo fijo con las 8 esquinas (24 pegatinas, 3 por esquina); 12 aristas con 2
pegatinas (hojas); 24 centros con 1 pegatina (pétalos). 72 pegatinas.

### 1.4 Qué medir en el puzzle físico (antes de la primera noche de implementación)
1. **¿Se mueven las esquinas?** Haz cualquier giro de 180°: si la esquina sigue en su sitio, las esquinas son fijas
   (hipótesis). Si se mueve, es tipo Curvy Copter (s > √2).
2. **¿Gira alguna cara 90°?** (si sí, es el «híbrido» de TwistyPuzzles o un Plus, y el modelo cambia).
3. **¿Los 4 arcos de una cara pasan exactamente por su centro?** Si se cruzan antes, hay un centro de cara (pieza
   nueva); si no llegan, un centro fijo.
4. **El círculo de un arco sobre una cara**: con un calibre o una foto cenital con regla, mide el **radio ρ del arco**
   y la **distancia d de su centro al centro de la cara** (lado de la cara = L). En el modelo (lado 2): el centro de la
   esfera está a s/√2 del centro de la cara hacia la arista y a 1 − s/√2 por debajo del plano de la cara, así que
   d = (L/2)·s/√2 y ρ² = (L/2)²·(r² − (1 − s/√2)²). Con d y ρ salen s y r. Basta medir dos o tres arcos y promediar.
5. **Ángulo de jumbling**: gira una arista poco a poco hasta que una vecina se suelte; anota el ángulo (debería ser
   ~70,5°, ver 2.1) y **qué aristas se sueltan** (con UF girado 70,5° en sentido horario, en el modelo se sueltan UL y FR).
6. Contar piezas: pétalos por cara (4), hojas (12), y si hay alguna pieza más pequeña.

---

## 2. Giros

### 2.1 Ángulos y por qué
- **180°**: el giro de 180° alrededor del eje de una arista es una simetría del cubo; lleva el sistema de cortes en sí
  mismo, así que siempre deja la forma de cubo.
- **Jumbling**: al girar el casquete de la arista A, las piezas de dentro llevan consigo trozos de las esferas de las
  aristas vecinas. Una esfera de corte B (centro s·b) girada coincide con la de otra arista C cuando la rotación
  lleva b a c. Para A = UF, B = UR y C = FL, las proyecciones de b y c sobre el plano perpendicular a a forman un ángulo
  de **arccos(1/3) = 70,5288°**. `piezas.mjs` enumera todos los ángulos alrededor de UF que llevan direcciones de
  arista a direcciones de arista: **70,5288°, 109,4712°, 180°, 250,5288°, 289,4712°**, iguales para cualquier s y r
  (la condición solo depende de las direcciones). Tras otros jumbling aparecen otros ángulos (p. ej. 141,06° =
  2 × 70,53°): las piezas llevan esferas en direcciones nuevas (`jumbling.mjs`, `angulos()`).

### 2.2 Cuándo un giro está permitido (`jumbling.mjs`, `libres()`)
**Regla exacta**: el giro de la arista C se puede hacer si **ninguna pieza queda partida por la esfera de corte de
C** (cada pieza está entera dentro o entera fuera). Lo de dentro gira sin chocar con lo de fuera porque ambos lados
están separados por la esfera, que es de revolución alrededor del eje de C.
Para una pieza de firma m (los casquetes que la contienen en el cubo resuelto) y postura R (rotación acumulada):
- si Rᵀ·c_C es el centro de un corte f, la pieza es entera respecto a C: dentro si el bit f de m está activo;
- si no, se decide geométricamente (en el prototipo, con los vóxeles de la pieza, con caché por pieza y centro).

Comprobado desde el resuelto (modelo Clover, s = 1), girando UF:

| Ángulo de UF (antihorario) | Bloqueados |
|---|---|
| 10°, 45°, 135° (cualquiera) | UR UB UL FR FL DF |
| **70,53°** | UB UL FR DF (**se liberan UR y FL**) |
| **109,47°** | UR UB FL DF (**se liberan UL y FR**) |
| 180° | ninguno |

Lo mismo en el Curvy Copter (s = 2,5), salvo que a ángulos pequeños UB y DF aún no chocan.

### 2.3 Notación
- Comunidad (Jaap y csTimer): una arista se nombra con dos caras (**UF, UR, UB, UL, FR, BR, BL, FL, DF, DR, DB,
  DL**); el nombre solo es el giro de 180°. csTimer no tiene giros jumbling.
- Jaap usa **UF+ / UF−** en sus algoritmos con jumbling sin definir el ángulo en el texto. Con el prototipo
  (`secuencias.mjs`), sus dos algoritmos («UF+ DR+ FR DR− UF−» y «FR− UL− UF FR+ UL+ UF») **solo son legales y
  vuelven a la forma de cubo** si «+» es 70,53° en sentido horario (o, lo que deja la misma forma, 109,47° en el
  antihorario), mirando la arista desde fuera. Los dos cambian dos pares de centros **entre órbitas** (lo que Jaap
  usa para «arreglar órbitas»). El sentido exacto de «+» (horario o antihorario) hay que confirmarlo con el físico: el
  modelo solo fija que + y − son ±70,53°, y cuál de los dos casa con los algoritmos.
- Propuesta para la app: `UF` (180°), `UF+` y `UF-` (±70,53°), y para los ángulos que aparecen tras varios jumbling,
  el giro hasta la siguiente alineación (en la interfaz: arrastrar y que encaje).

---

## 3. Estado y grupo

### 3.1 Sin jumbling (demostrado, `piezas.mjs`, `solver.mjs`)
- Órbitas de pegatinas: 4 × 6 (centros), 12 × 2 (aristas), 24 × 1 (esquinas, fijas).
- **|G| = 68.797.071.360.000 = 6!⁴·2⁸** (Schreier–Sims). Restricciones: cada órbita de centros tiene un centro de
  cada color (los 24 centros se distinguen); la paridad de cada órbita = la paridad de los giros de las 6 aristas que
  la tocan (4 restricciones independientes de las 2¹² orientaciones de aristas). Cada giro: una transposición en dos
  órbitas + girar su arista. No hay giro del cubo entero (las esquinas fijas dan la orientación).
- No hay cifra publicada específica del Clover con la que contrastar; la del modelo Curvy Copter se contrasta arriba.

### 3.2 Con jumbling
- **Forma de cubo** (`grupo-jumbling.mjs`): los 180° + los dos algoritmos de Jaap en sus 48 variantes rotadas (todas
  legales y de vuelta al cubo) generan **24!·2¹¹ = 1.270.678.326.749.674.371.809.280.000**: los centros pasan a **una
  sola órbita de 24** (con un solo algoritmo, 6 + 12 + 6; con los dos, 18 + 6), la permutación de los centros es
  siempre par y las aristas giran libremente. **A la vista** (4 centros iguales de cada color): **24!·2¹²/4!⁶ =
  13.298.362.520.002.560.000**. Es una cota inferior del grupo de verdad (puede haber más secuencias), pero ya es
  todo A₂₄ × 2¹² salvo una paridad, así que solo podría duplicarse.
- **Piezas que cambian de órbita**: sí, los centros (pétalos). Las aristas no cambian de sitio en forma de cubo (son
  de otra forma). **Piezas que se «parten»**: en el modelo ideal no (las piezas son rígidas); lo que pasa es que,
  fuera de la forma de cubo, las piezas sobresalen y dejan huecos (capturas).
- **Formas** (BFS, `jumbling.mjs`; formas = colocación de piezas sin colores, orientación del núcleo fija; en cada eje
  libre, solo los ángulos de alineación que liberan algún eje nuevo, más el de 180°):

| Profundidad | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| Clover: formas nuevas | 24 | 264 | 1.880 | 10.224 | 42.690 | 142.950 | 391.734 |
| Clover: total | 25 | 289 | 2.169 | 12.393 | 55.083 | 198.033 | **589.767** |
| Curvy Copter: nuevas (mismo criterio) | 24 | 168 | 632 | 2.172 | 3.936 | 5.100 | 5.880 |

  El Clover crece ~×2,7 por giro (no se acaba a profundidad 7; la BFS se cortó en 600.000 formas); el Curvy
  Copter crece despacio (52.797 formas a profundidad 12). Posturas distintas de piezas: 15, 115, 272, 303, 334
  (profundidades 1–5): **unos cientos de rotaciones**, que caben en un índice de un byte o dos.
  Para comparar con Matt Galla (citado por Jaap: 14.098 formas del Curvy Copter salvo simetría, 28.055 contando las
  imágenes especulares), la BFS del Curvy Copter con todos los ángulos y salvo las 48 simetrías está en
  `resultados/bfs-curvy-todos-48.txt` (resultado al final, «Comparación con Galla»): con criterios de «parada» distintos no tiene por qué coincidir.
- **Pegas del modelo**: piezas ideales (sólidos limitados por las esferas, sin el mecanismo interior: en el Clover,
  46 regiones interiores sin pegatinas no se cuentan). Un mecanismo de verdad puede bloquear más. Las cifras de
  formas son del modelo, no del puzzle físico.

### 3.3 Representación del estado (propuesta)
**Sin jumbling (primera noche)**: `EstadoPegatinas` de 72 colores (como los puzzles de `geopuzzle.js`), giros =
permutaciones de pegatinas (salen de la geometría: `permGiro180`).
- Validación: 12 pegatinas de cada color; esquinas fijas con sus colores; cada arista con los dos colores de sus caras
  (en una de 2 orientaciones); cada órbita de centros con un centro de cada color; paridad de cada órbita = giros de sus
  6 aristas. Un rechazo por restricción, como el validador de los shape mods.
- «Colocar piezas»: huecos fijos (las esquinas no se mueven), `colocarPiezas.generadores` = los 12 giros de 180°.
- Resuelto: el array de colores del resuelto.

**Con jumbling (segunda noche)**: `{ postura: Uint16Array(36) }` = índice, en una tabla de rotaciones, de la postura
de cada una de las 36 piezas que se mueven (pieza = identidad; el núcleo con las esquinas es fijo). La tabla de
rotaciones se construye sobre la marcha (cientos de entradas) y se guarda en el estado serializado como lista de
giros desde el resuelto si hace falta compartirlo. La forma es función de las posturas; los colores, de qué pieza
está dónde.
- **Resuelto** = «se ve como el cubo resuelto» (como en los shape mods): forma de cubo y cada hueco muestra su color
  (centros iguales intercambiables; aristas en su orientación).
- Compatible con la interfaz común: `aplicarMovimiento` (comprueba la regla de 2.2 y lanza error si está
  bloqueado), `movimientosLegales(estado)` (como los vendados), `vista3D` con geometría nueva por forma (como el
  Square-1), `validar` y «Colocar piezas» **solo en forma de cubo** (con jumbling, la validación pasa a 24!·2¹¹: centros
  en cualquier hueco, paridad de centros libre a la vista).

---

## 4. Dibujo

### 4.1 Prototipo (`malla.mjs`, `escenas.mjs`, `dibujo/index.html`, `captura.py`; WebGL puro, Chromium real)
- **Pegatinas**: rejilla de triángulos sobre cada cara del cubo; el triángulo que cruza un corte se **recorta por la
  superficie implícita** g(x) = |x − c|² − r² (punto de corte por interpolación + 6 bisecciones). Los bordes son curvas
  suaves, no escaleras.
- **Caras de corte**: trozos de las 12 esferas dentro del cubo (recortados por las caras del cubo y un núcleo),
  emitidos **dos veces**, uno por lado (pieza de dentro y de fuera), con normales opuestas y **normales de la esfera**
  (sombreado suave). Solo se ven a mitad de un giro o tras un jumbling.
- **Bordes negros**: cada vértice lleva su distancia al borde de la pegatina (a la esfera más cercana y a las aristas
  del cubo); el sombreador oscurece con `smoothstep`. Encoger la pegatina hacia su centro (lo que hace hoy
  `escena3d.js` con `ENCOGER`) no sirve para pétalos y hojas, que no son convexos.
- Orientación de triángulos: se corrige con la normal (si no, la cara de arriba desaparecía por el *culling*).
- Tamaño: 121.844 triángulos (34.704 de pegatinas, 87.140 de caras de corte) con la rejilla del prototipo; se genera
  en 0,8 s en Node. Para la app hay que bajarlo (rejilla adaptativa: fina solo cerca de los arcos; caras de corte con
  menos resolución): objetivo 15–25 mil.
- Las escenas solo usan giros permitidos (`comprobar-escenas.mjs`).

Capturas (en la rama; WebGL por software, 640 × 640):
[resuelto](https://github.com/Manker-73/Cubo-solver/blob/investigacion/clover/investigacion/clover/capturas/resuelto.png) ·
[a mitad de UF (90°)](https://github.com/Manker-73/Cubo-solver/blob/investigacion/clover/investigacion/clover/capturas/mitad-180.png) ·
[tras UF+ (jumbling)](https://github.com/Manker-73/Cubo-solver/blob/investigacion/clover/investigacion/clover/capturas/jumbling-UFp.png) ·
[UF+ y FR a medias](https://github.com/Manker-73/Cubo-solver/blob/investigacion/clover/investigacion/clover/capturas/jumbling-UFp-FR-mitad.png) ·
[UF+ FR](https://github.com/Manker-73/Cubo-solver/blob/investigacion/clover/investigacion/clover/capturas/jumbling-UFp-FR.png) ·
[mezcla legal de 8 giros con jumbling](https://github.com/Manker-73/Cubo-solver/blob/investigacion/clover/investigacion/clover/capturas/mezcla-jumbling.png)

### 4.2 Qué cambia en el motor
- `Pegatina3D` (tipos) admite una malla ya teselada: `malla?: { posiciones, normales, borde }` (Float32Array). Si
  está, `escena3d.js` la usa en vez de triangular `puntos` en abanico y encogerlos; el borde va por un atributo y el
  sombreador (como el material `metal`, opcional: los demás puzzles no cambian). `puntos` sigue siendo un polígono
  aproximado para elegir con el ratón (`elegir`) y para el centro.
- Las caras de corte son pegatinas sin color (`indice: null`, color de plástico) de la pieza correspondiente: giran
  con ella en `giro3D` y la regla de los tests («girar las pegatinas de giro3D su ángulo completo deja vista3D del
  estado siguiente») se cumple igual: posiciones por centroides.
- Jumbling: `vista3D` da **una geometría por forma** (como el Square-1), construida con las mallas de cada pieza
  (calculadas una vez) y su postura; `giro3D` de `UF+` es una parte de 70,53°: la animación acaba exactamente en la
  forma nueva.
- Generalizar en `src/core/`: un módulo de cortes esféricos (firma por esferas, teselado con recorte implícito,
  piezas por firma). Los planos son el caso límite: el mismo código serviría para el Helicopter.

### 4.3 Vista 2D
- **En forma de cubo**: red desplegada del cubo con los arcos exactos (cada arco es un círculo en su cara: centro y
  radio de 1.4.4, en SVG/canvas con `arc`). Es la vista para pintar y para «Colocar piezas».
- **Fuera de la forma de cubo**: no hay red. Propuesta: sin 2D (mensaje «la vista 2D solo está en forma de cubo») en
  la segunda noche; si hace falta, la proyección de dos vistas de los shape mods más adelante.

---

## 5. Solver y scramble

### 5.1 Métodos que existen
- Humanos (Jaap, Ruwix, speedsolving): **primero volver a la forma de cubo** («desjumblear»), luego colocar los
  centros en sus órbitas con algoritmos jumbling cortos (los de Jaap, 5–6 giros), y después resolver como sin
  jumbling (por capas: centros y aristas de una cara, etc.). La «paridad» de speedsolving (todos en su órbita, dos
  centros cambiados) se arregla con un centro auxiliar.
- Por ordenador: no se ha encontrado ningún solver publicado del Clover. Lo publicado son recuentos (Jaap, Galla).

### 5.2 Medido con los prototipos (Node, un hilo, este portátil)
| Solver (sin jumbling) | Longitud | Tiempo | Tablas |
|---|---|---|---|
| Óptimo, IDA* con tablas de pares de órbitas + aristas | ≥ 16 (cota de las tablas) | **> 5 min por estado**: no viable | 3,1 MB |
| Minkwitz (`src/core/minkwitz.js`, 3–10 s de tablas) | media **132–135**, máx. 208–242 | 0,01 ms | en memoria |
| **Dos fases**: centros óptimos (IDA*, tablas de pares) + tabla de las aristas | **15,7 + 29,2 ≈ 45** de media (fase 2: máx. 42) | fase 1: **1,4 s de media**, máx. ~10 s (20 casos; 5,5 M nodos de media) | 3,1 MB (0,9 s) + 512 palabras |

- Fase 1 (`CENTROS=1`): 20 estados al azar, longitudes 14:2, 15:7, 16:6, 17:5 (óptimas para los centros).
- Fase 2 (`FASES=1`): con los centros resueltos solo quedan 2⁹ = 512 patrones de aristas giradas. Un BFS hasta 8
  giros (3,2 M estados de centros, 8 GB) da 27 palabras que dejan los centros igual; combinándolas (los patrones
  forman un grupo con XOR) hay palabra para los 512: media 29,2, máx. 42 (sin simplificar). Se calcula una vez y va en
  el código como datos (~15 KB).
- Móvil con CPU ×4 (estimado ×4): tablas ~4 s; fase 1 ~6 s de media y hasta ~40 s en los peores casos medidos:
  **demasiado**. Hace falta un presupuesto de nodos y, al agotarse, una fase 1 no óptima (p. ej. órbitas de dos en
  dos con las tablas de pares) o mejores tablas. Riesgo principal de la primera noche.
- **Un solver óptimo completo no cabe** con tablas pequeñas (la tabla de tres órbitas sería de 373 M entradas).

### 5.3 Con jumbling
- La app solo necesita resolver estados **en forma de cubo** si el scramble acaba en forma de cubo (propuesta 5.4).
  Solver: fase 0 = llevar cada centro a su órbita con las 48 variantes de los algoritmos de Jaap (macros de 5–6
  giros; búsqueda pequeña sobre «qué centro está en qué órbita») y después el solver sin jumbling. Estimado: 10–30
  giros más.
- Si el usuario deja el puzzle fuera de la forma de cubo y pide resolver: volver a la forma de cubo deshaciendo sus
  giros que cambiaron la forma (no es «trampa»: la forma se ve) o una búsqueda sobre formas con IDA* (el número de
  formas no cabe en una tabla: ≥ 590.000 a 7 giros y creciendo).

### 5.4 Scramble
- Estándar: **no hay** (csTimer no tiene Clover; su Curvy Copter son 40 giros de 180° al azar, sin jumbling).
- Propuesta: dos tipos, como csTimer para otros puzzles:
  - **sin jumbling** (por defecto): estado al azar del grupo de 180° (uniforme, con la cadena de Schreier–Sims),
    scramble = solución invertida, ~45 giros;
  - **con jumbling**: estado al azar en forma de cubo del grupo 24!·2¹¹, scramble = solución invertida (contiene
    giros jumbling y acaba en forma de cubo). Así el usuario siempre parte de un cubo.

---

## 6. Plan

### Noche A — Clover sin jumbling (primer paso utilizable)
1. Confirmar la geometría con las medidas de 1.4 (s, r y que las esquinas son fijas).
2. `src/core/`: cortes esféricos (firma, piezas, pegatinas teseladas con recorte implícito, normales y distancia al
   borde) — de `geo.mjs` y `malla.mjs`, con rejilla adaptativa.
3. `src/puzzles/clover.js`: estado por pegatinas (72), 12 giros de 180° de la geometría, validador (un rechazo por
   restricción), «Colocar piezas» (generadores), scramble de estado al azar, solver en dos fases en el Worker con
   presupuesto de nodos.
4. Motor 3D: `Pegatina3D.malla` opcional en `escena3d.js` (bordes por atributo); 2D: red con arcos.
5. Registro en la categoría `others` (desbloquear la sección Others con el Clover; el resto «pronto»).
6. Tests: huellas nuevas, sabotaje, grupo (6!⁴·2⁸), soluciones aplicadas giro a giro, validador, vista3d (regla de
   giro3D), Chromium.
**Reutiliza**: `geopuzzle`/`modelo3d` (pegatinas), `grupo.js`/`schreier.js`, «Colocar piezas» (huecos fijos), el
validador por restricciones y la vista 2D en proyección de los shape mods, el Worker.

### Noche B — Jumbling
1. Estado por posturas (tabla de rotaciones), `aplicarMovimiento` con la regla de 2.2 (exacta cuando las esferas
   están alineadas; geométrica con caché en el resto: tabla por tipo de pieza y centro de esfera relativo, calculada
   sobre la marcha).
2. Giros `UF+`/`UF-` y los ángulos posteriores; `movimientosLegales` (como los vendados); `vista3D` con geometría por
   forma; animación de giros parciales.
3. Scramble «con jumbling» (estado al azar en forma de cubo) y fase 0 del solver (órbitas de centros con las 48
   macros).
4. Validación en forma de cubo con el grupo grande (24!·2¹¹).
**Reutiliza**: de los vendados, la legalidad según el estado y la búsqueda en el grafo de estados (`bloqueos.js`); de
los shape mods, «resuelto = se ve resuelto».

### Noche C (si hace falta)
Interacción de giros parciales en la vista 3D (arrastrar hasta que encaje), 2D fuera de la forma de cubo, modo
aprender (método por capas con la fase de órbitas), comprobaciones en Chromium, rendimiento en móvil.

### Riesgos
- **La geometría real**: si las esquinas se mueven o hay giros de cara, cambian piezas, grupo y solver (el código del
  modelo es paramétrico, pero el plan de la noche A cambia).
- El tiempo de la fase 1 del solver en móvil (5.2).
- El mecanismo interior real puede bloquear jumbling que el modelo ideal permite: comprobarlo con el físico.
- El número de triángulos del dibujo en móvil.

---

## Comparación con Galla (Curvy Copter, formas salvo simetría)
BFS del modelo Curvy Copter (s = 2,5) con **todos** los ángulos de alineación en cada eje libre y las formas contadas
salvo las 48 simetrías del cubo (`TODOS=1 CANON=48 node investigacion/clover/jumbling.mjs 2.5 40 2000000`):
**27.475 formas**, la BFS se cierra en la profundidad 28 (ninguna forma nueva en la 29; 2 h 25 min en el portátil).
Por profundidad: 1, 1, 12, 91, 436, 1015, 1629, 1707, 2009, 2302, 2891, 2384, 2454, 2236, 1819, 1229, 506, 245, 243, 263,
249, 252, 379, 691, 1119, 785, 437, 63, 27. Formas expandidas por número de ejes libres: 1: 768 · 2: 11.347 · 3: 12.007 ·
4: 2.959 · 5: 165 · 6: 216 · 7: 9 · 8: 3 · 12: 1 (el resuelto).

- **No coincide con Galla**: 27.475 es 1,95 veces sus 14.098 formas salvo simetría y queda a un 2 % de sus 28.055
  contando las imágenes especulares. Lo más probable es una diferencia de criterio que no he podido aclarar sin la
  fuente original: qué cuenta como forma distinta (nuestra clave mira solo la geometría de las piezas, y alguna forma
  quiral puede no fundirse con su imagen) o cuándo se considera alineado un eje. Que la cifra sea finita y del mismo
  orden es compatible con el modelo de jumbling (ejes libres = ninguna pieza cruza la esfera), pero no lo valida: hay que
  contrastarlo con el puzzle físico.
- **Para el Clover**: con el criterio de la tabla de 3.2 (sin reducir por simetría), a profundidad 7 el Clover lleva
  589.767 formas y el Curvy Copter 17.913 (33 veces menos), y el Clover sigue creciendo ×2,7 por nivel. No se ha podido
  contar su total; el estado con jumbling no debe ser un índice de formas precalculado sino las posturas de las piezas
  (sección 3.3).
