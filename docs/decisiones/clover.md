<!-- índice: Decisiones: Clover Cube -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Investigación del jumbling, Clover sin jumbling y Clover con jumbling (beta). Texto movido sin cambios, en orden cronológico.

# Investigación: QiYi Clover Cube con jumbling (noche 18, 01–02/12/2026) — pendiente de decidir

Informe completo, con fuentes, cifras y el plan por noches: `docs/investigacion-clover.md`; prototipos en la rama
`investigacion/clover` (no fusionada, con README de cómo reproducir cada uno). `src/` no cambia.

## Lo que se sabe
- Fuentes legibles: diseñador Yukang Wu, QiYi MoFangGe, «variante del Curvy Copter» (Rob's Puzzle Page); «un Curvy
  Copter sin esquinas» (speedsolving). TwistyPuzzles, speedsolving y las tiendas bloquean la lectura automática: solo
  extractos del buscador. csTimer no tiene Clover (su Curvy Copter: 40 giros de 180° al azar, sin jumbling).
- Modelo paramétrico (12 esferas de corte con centro en el eje de cada arista), validado: reproduce exactamente el grupo
  del Helicopter de Jaap. Para el Curvy Copter da el doble que Jaap: su restricción «paridad total de los centros par»
  ya se deduce de las de cada órbita (cada giro hace una transposición en dos órbitas); comprobado con el prototipo.
- Hipótesis del Clover: esferas más pequeñas que en el Curvy Copter, **esquinas fijas**; 12 aristas (2 pegatinas) + 24
  centros (1) + núcleo con las esquinas. Sin jumbling **|G| = 6!⁴·2⁸ = 68.797.071.360.000** (Schreier–Sims).
- Jumbling: arccos(1/3) = 70,53° (y 109,47°); regla exacta de legalidad: ninguna pieza partida por la esfera del eje.
  Los algoritmos de Jaap funcionan en el modelo si «+» = 70,53° horario. En forma de cubo con jumbling: 24!·2¹¹ (una
  órbita de 24 centros). Formas: 589.767 a 7 giros, ×2,7 por giro.
- Solver sin jumbling: óptimo no viable con tablas pequeñas; Minkwitz ~133 giros; **dos fases** (centros óptimos +
  tabla de 512 patrones de aristas) ~45 giros, pero la fase 1 tarda 1,4 s de media en Node (hasta ~10 s).
- Dibujo: teselado con recorte por la superficie implícita, normales de esfera, borde por atributo; capturas en la rama.

## Decisiones pendientes (del usuario)
1. **Confirmar la geometría con el puzzle físico** (informe, 1.4): ¿esquinas fijas?, ¿giros de cara?, ¿los arcos
   pasan por el centro de la cara?, radio y centro de un arco, ángulo de jumbling y qué aristas suelta. Sin esto no
   conviene empezar la noche A.
2. **Primero sin jumbling** (recomendado): una noche, usable, en Others.
3. **Scramble**: dos tipos, «sin jumbling» por defecto y «con jumbling» (estado al azar en forma de cubo).
4. **Solver**: no óptimo (dos fases, ~45 giros) con presupuesto de nodos en móvil; óptimo descartado.
5. Notación: `UF` (180°), `UF+`/`UF-` (±70,53°); el sentido de «+», a confirmar con el físico.

## Lo que no funcionó
- IDA* óptimo con tablas de pares de órbitas: > 5 min por estado; búsqueda ponderada (×1,5, ×2, ×3): tampoco (la cota
  empieza baja y las soluciones son de ~25 giros).
- BFS de formas «solo si libera algo»: Helicopter y Curvy Copter dan las mismas cifras por profundidad y no se acercan
  a las de Galla: su criterio de formas es otro (ver la comparación al final del informe).



# Noche 19: Super Floppy con pintar y «Colocar piezas»; Clover Cube sin jumbling (16/12/2026)

## Clover Cube: geometría
- **Parámetros**: s = √2 (distancia del centro del cubo al centro de cada esfera: el punto medio de la arista) y r = 1
  (medio lado = 1). Fuentes: el simulador de Ruwix («los cortes pasan por los centros de las caras y por las esquinas»,
  «un Curvy Copter con las esquinas escondidas», notación por aristas, giros de 180°; no modela el jumbling) y las tres
  comprobaciones del usuario con el físico (un giro de 180° voltea la hoja y sus 4 pétalos; los arcos son tangentes en el
  centro de la cara; 4 pétalos por cara y 12 hojas, sin piezas más pequeñas). Tamaño publicado: 68–69 mm (TheCubicle,
  Cubezz, ZiiCube); da igual, el modelo es adimensional.
- **Es el caso límite del modelo de la investigación (noche 18)**: con r = 1 la esfera pasa justo por las dos esquinas de su
  arista, así que no hay pegatinas de esquina (las esquinas quedan dentro, fijas) y las piezas que se mueven son las
  mismas: 12 hojas de 2 pegatinas y 24 pétalos de 1. No contradice el modelo: no hacía falta parar.
- **Diseñador**: Rob's Puzzle Page dice Yukang Wu (QiYi MoFangGe); Ruwix atribuye el diseño a Leslie Le. Se cita a los dos
  sin decidir.
- **Jumbling (no se implementa)**: el ángulo solo depende de las direcciones de los ejes, así que sigue siendo
  arccos(1/3) = 70,53° (y su suplementario 109,47°). No se ha encontrado qué aristas quedan libres tras un giro parcial en
  el Clover concreto (las reseñas solo dicen que se traba si no está alineado y que el LanLan Master Clover bloquea dos
  aristas de una cara). A confirmar con el puzzle físico.
- **Notación**: la de la comunidad para el Curvy Copter/Helicopter: el nombre de la arista (UF, UR… DL), 180°, sin
  sentido (Jaap's Puzzle Page, Ruwix). csTimer no tiene Clover.

## Clover Cube: grupo
- **|G| = 6!⁴·2⁸ = 68.797.071.360.000**, demostrado con Schreier–Sims sobre las 48 pegatinas (test `clover: grupo`). Las
  órbitas: 4 de 6 pétalos y 12 hojas que solo giran en su sitio. Cada giro hace una transposición en dos órbitas de pétalos
  y voltea una hoja, así que la paridad de cada órbita = número de hojas volteadas de las aristas que la mueven (mod 2):
  los volteos son libres (2¹²) y fijan las 4 paridades, de ahí 6!⁴/2⁴ · 2¹² = 6!⁴·2⁸. El validador comprueba,
  en este orden, longitud, sin pintar, 8 de cada color, colores de cada hoja, un pétalo de cada color por órbita y la
  paridad de cada órbita (solo si lo demás está bien), con un mensaje por restricción.
- **Estado = pegatinas** (48 índices de color), como los puzzles de cortes planos: la vista 3D, el reproductor, las huellas
  y «Colocar piezas» funcionan sin código propio. El solver trabaja con el estado reducido (permutación de cada órbita +
  volteo de cada hoja) que da `reducir()`.

## Clover Cube: solver
- **Dos fases** (lo que la investigación recomendó) con un IDA* de pétalos «a lo Kociemba»: la fase 1 lleva los pétalos a
  su sitio con la cota de las tablas de pares de órbitas (6 tablas de 720² en Int8, 3,1 MB) y, cuando encuentra una
  solución, sigue buscando unas cuantas más largas que dejen menos trabajo a la fase 2 (minimiza el total).
- **Fase 2**: los 512 patrones de hojas volteadas que dejan los pétalos en su sitio, con palabras precalculadas
  (`clover-datos.js`, 26 palabras base, generado por `scripts/clover-datos.mjs` con un BFS de encuentro en el medio) y
  Dijkstra sobre los 512 patrones al cargar: media 29,2 giros, máximo 42.
- **Presupuesto de nodos** (no de tiempo): 1,5 M para la fase 1 óptima, 0,6 M para la mejora y 0,8 M para una búsqueda
  ponderada (peso 2) si la óptima no acaba. Si tampoco, un **respaldo** que siempre termina: órbitas 0 y 1 por las tablas
  y las otras dos con macros que no tocan las anteriores (Dijkstra de 720 estados por órbita), ~57 giros. Así la solución
  no depende de la velocidad del móvil. Las tablas del respaldo, solo la primera vez que hacen falta.
- **Simplificación**: dos giros iguales se cancelan aunque haya giros que conmutan con ellos en medio.
- **Medidas (Node, portátil, suite completa)**: tablas ~1 s; 1000 scrambles y 1000 estados al azar resueltos, cada solución
  aplicada giro a giro; media 38,9 giros, máximo 61; 129 ms por estado de media, máximo 399 ms; 958 por la fase 1 óptima y
  42 por la ponderada, ninguno por el respaldo. En Chromium, ver ESTADO.md.
- **Scramble**: estado al azar uniforme (permutación por órbita, volteos con la paridad que toca) y la inversa de su
  solución, como el 3x3.
- **Descartado**: el óptimo (la investigación: > 5 min por estado) y Minkwitz (~133 giros).

## Clover Cube: dibujo con cortes esféricos (`src/core/cortes-esfericos.js`)
- **Módulo genérico**: un puzzle de cubo con cortes esféricos se describe por sus esferas (centro y radio); la «firma» de un
  punto es el conjunto de esferas que lo contienen y una pieza es una firma. `regionesCaras` tesela cada cara con una
  rejilla (16 × 16 en el Clover), recorta los triángulos por los círculos (raíz exacta de la cuerda) y agrupa por firma; `trozosCortes` hace lo mismo sobre cada esfera (rejilla en θ, φ alrededor del eje hacia el centro del
  cubo), recortada por el cubo y por las otras esferas: es el plástico que se ve al girar.
- **Centros simétricos**: la comprobación de los giros 3D compara centros con tolerancia 1e-6, así que el centro de cada
  pegatina o trozo sale de un muestreo simétrico respecto a los giros, no de los triángulos (que no lo son).
- **Malla en la escena** (`Pegatina3D.malla`: posiciones, normales y distancia al borde por vértice): la escena dibuja la
  malla en vez del polígono, con normales por vértice y el borde oscuro en el shader con el atributo `a_bor` (1 en los
  demás puzzles: no cambian). Elegir con el ratón usa un rayo contra los triángulos (Möller–Trumbore).
- **Plástico**: cada trozo de esfera va dos veces (pieza de dentro y de fuera, normales opuestas, centro separado 0,02), así
  el número de elementos no cambia con los giros. Las regiones de dentro sin pegatinas forman la pieza «interior».
- **Rejilla uniforme, no quadtree**: el quadtree (refinar solo donde cruza un arco) dejaba uniones en T y, por sus
  grietas, se veían puntitos del plástico negro de detrás. Y la distancia al borde se interpola por triángulo: una arista
  entre dos vértices de borde distintos (un arco y el lado de la cara) que cruza por dentro salía oscura entera (cuñas
  negras). Se parte cada arista cuyo punto medio esté lejos de lo interpolado; la decisión depende solo de la arista,
  así que no abre grietas nuevas.
- **Triángulos**: 9.156 de pegatinas + 11.864 de plástico = 21.020 en la vista 3D. La geometría 3D se construye la primera
  vez que se pide (el Worker no la necesita).
- **2D**: red en cruz; pétalo = lente de dos arcos; hoja = trozo de arista + dos arcos (radio 1 → 36 px).

## Preparado para el jumbling (lo que cambiaría)
- **Estado por postura**: con giros de 70,53° la forma cambia y las pegatinas ya no tienen sitios fijos; el estado pasaría a
  ser (pieza, sitio, orientación) por postura, como el Square-1. Las firmas de `cortes-esfericos.js` sirven igual: una
  pieza es una firma también en las otras formas.
- **Legalidad**: regla 2.2 de la investigación (ninguna pieza partida por la esfera del eje), que se calcula con las firmas
  y los centros de las piezas, sin tablas.
- **`vista3D` por forma**: la malla de cada pieza ya está separada por firma; habría que girar cada pieza en vez de cada
  pegatina fija (el reproductor ya anima por pegatinas: bastaría con que `giro3D` acepte ángulos ≠ π).
- **Tabla de formas**: recalcular la de la noche 18 con s = √2 exactamente (se calculó con esferas más pequeñas).
- **Notación** prevista: `UF+`/`UF-` = ±70,53°; el sentido de «+», a confirmar con el físico.

## Lo que no funcionó
- **Respaldo con pares de palabras**: emparejar todas las palabras cortas por claves de dos órbitas y un Dijkstra sobre el
  producto tardaba 93 s; por órbitas sueltas (720 estados cada una, macros que fijan las anteriores), 1,4 s.
- **Quadtree en las caras**: ver «Rejilla uniforme» arriba (grietas y cuñas oscuras, vistas en las capturas de Chromium).
- **Centros de la malla**: la media de los vértices de los triángulos no es simétrica y la regla de giro3D fallaba por
  1e-4; el muestreo simétrico lo resuelve.

# Sesión «Clover Cube con jumbling (beta)» (23/12/2026)

Puzzle `clover-jumbling`, en beta y oculto: <https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling>. El Clover sin
jumbling (`clover.js`) no se ha tocado y es la última fase del solver.

## Geometría y estado
- **Medidas**: las ya fijadas (medio lado 1, s = √2, r = 1). No se ha supuesto ninguna más.
- **Piezas**: 12 hojas, 24 pétalos y 8 **esquinas escondidas** (lo que queda dentro de tres esferas; por fuera solo asoman como
  un punto). En los estados mirados (tras un giro) bloquean lo mismo contándolas o sin contarlas.
- **Estado = postura de cada pieza** (cuaternión entero exacto, en 16 bits), no colores: sin forma de cubo no hay sitios fijos.
- **Regla**: una arista gira si su esfera no parte ninguna pieza; distancias exactas, holgura 1e-6. Los roces miden < 1e-6 y los
  cortes de verdad ≥ 0,03, sin nada en medio en la muestra mirada.
- **Ángulos**: en 6,8 M de giros al azar solo salen 696 posturas y nueve ángulos: 31,59 / 38,94 / 70,53 / 77,88 / 102,12 /
  109,47 / 141,06 / 148,41 / 180°. Es una observación, no una demostración.
- **Notación**: `UF`, media vuelta; `UF+` / `UF-`, 70,53° horario / antihorario mirando la arista desde fuera; los demás, con
  sus grados (`UF+109.47`). Con ese sentido son legales los algoritmos de Jaap.
- **Diferencia con la investigación** (calculada con s = 1): allí, a medio giro de UF, también se bloqueaban UB y DF; con la
  geometría confirmada sus esferas son tangentes y quedan libres. Formas nuevas a 1–4 giros: 24, 408, 4432 y 33.510 (antes, 24, 264,
  1880 y 10.224); las cuatro, iguales con un prototipo por vóxeles independiente.

## Grupo (con forma de cubo)
- Con Schreier–Sims: **24!·2¹¹ = 1.270.678.326.749.674.371.809.280.000**; distinguiendo solo lo que se ve,
  13.298.362.520.002.560.000 (= investigación). Sin jumbling, 6!⁴·2⁸ = 68.797.071.360.000.
- Es el grupo que generan los bucles encontrados: una **cota inferior**. En ~135.000 bucles de hasta 6 giros nunca sale una
  permutación impar de pétalos ni una hoja cambiada de sitio, pero no está demostrado que no exista. El validador usa ese grupo.

## Solver: tres fases
1. **Volver al cubo**: búsqueda en haz por formas (anchos 120, 600 y 2400; 60 giros como mucho), sin saber qué giros se hicieron.
   No tiene garantía teórica; no ha fallado en ningún caso probado y, si falla, lo dice.
2. **Pétalos a su órbita**: 720 bucles de 5 giros (`UF+ UL+ UB`, `UF+ UL- UF`, `UF+ BL+ UL` y su cierre, con las simetrías).
3. **Clover sin jumbling**, con su solver de siempre.
- La solución no es óptima. No se pinta: se gira con «Girar a mano», se abre un enlace con `?caso=` o, con forma de cubo, se usa
  «Colocar piezas». Un cubo físico sin forma de cubo solo se puede introducir repitiendo sus giros.

## Beta oculta
- `OCULTOS` en `src/puzzles/index.js`: `entradaDe` los encuentra, pero no están en `REGISTRO` (ni menú, ni portada, ni «último
  puzzle»). El campo `beta` del puzzle es el texto del aviso. Para publicarlo: pasarlo a `REGISTRO` y quitar `beta`.

## Lista de comprobaciones para Óscar (con el cubo físico)
Sujeta el cubo con U arriba y F delante. «Horario» es mirando la arista desde fuera. Cada enlace carga el caso en el editor
(«Resolver»), y los botones tachados de «Girar a mano» son las aristas que el modelo da por bloqueadas.

**Comprobadas por Óscar con su cubo (23/12/2026): la 1, la 2 y la 4 (✔); coinciden con el modelo.** Las demás, y las preguntas de
debajo de la tabla, siguen pendientes (desde el 28/12/2026, en `docs/comprobar-con-fisicos.md`).

| # | Haz esto desde el cubo resuelto | Según el modelo | Enlace |
|---|---|---|---|
| 1 ✔ | UF horario hasta el primer punto en que se suelte una vecina | Son 70,53° (algo menos de 1/4 de vuelta). Libres UL y FR; **bloqueadas UR y FL** | [UF+](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B) |
| 2 ✔ | Lo mismo, antihorario | Al revés: libres UR y FL; **bloqueadas UL y FR** | [UF-](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF-) |
| 3 | UF horario hasta el segundo punto | Son 109,47° (algo más de 1/4 de vuelta). Libres UR y FL; bloqueadas UL y FR | [UF+109.47](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B109.47) |
| 4 ✔ | UF a medias, lejos de esos dos puntos (p. ej. 39°) | Bloqueadas UR, UL, FR y FL; **UB y DF siguen libres** | [UF+38.94](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B38.94) |
| 5 | `UF+ UL+` | Bloqueadas UF, UR, BL y FL; las otras ocho, libres | [UF+ UL+](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B%20UL%2B) |
| 6 | `UF+ BL+ UL` | Bloqueadas UR, UB, FL y DL; las otras ocho, libres | [UF+ BL+ UL](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B%20BL%2B%20UL) |
| 7 | `UF+ DR+ FR DR- UF-` (de Jaap) | Todos los giros se pueden hacer; vuelve a la forma de cubo, sin resolver, con los colores de la app | [caso](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B%20DR%2B%20FR%20DR-%20UF-) |
| 8 | `FR- UL- UF FR+ UL+ UF` (de Jaap) | Igual que el 7 | [caso](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=FR-%20UL-%20UF%20FR%2B%20UL%2B%20UF) |

Preguntas que solo responde el físico:
- ¿El mecanismo bloquea más de lo que dice el modelo (topes, clics, piezas internas)? El modelo solo mira si un corte parte una pieza.
- ¿Existen los ángulos raros (31,59°, 38,94°, 77,88°…)? Salen con varias aristas a medio girar. Si no, hay que quitarlos.
- ¿Hay de verdad una pieza escondida en cada esquina, y se mueve con el giro?
- ¿Un scramble de la app deja en el cubo lo mismo que la imagen? ¿Y su solución lo resuelve?

Si falla el 1, el 2 o el 4, están mal los bloqueos y hay que revisar la geometría antes de publicar nada.

## Lo que no funcionó
- **Cruzar más de dos pétalos de una vez**: no hay bucles de hasta 6 giros que lo hagan; la fase 2 encadena bucles cortos.
- **`estadoColocar` (gancho de pruebas)** daba las posturas en vez de los colores y `comprobar-colocar.py` esperaba sin fin.

# Sesión «publicar el Clover con jumbling» (23/12/2026)

- **Publicado**: su entrada pasa de `OCULTOS` a `REGISTRO`, justo después del Clover Cube. Las pruebas 1, 2 y 4 de la lista (las que
  decidían si los bloqueos estaban bien) coinciden con el cubo físico de Óscar. Las otras cinco siguen pendientes.
- **Los dos Clover se quedan**: el normal no cambia (se pinta, tiene consejos en Tutoriales y es la última fase del solver del otro).
- **`nota` en lugar de `beta`**: un campo del puzzle que la herramienta enseña encima de los paneles (`#nota-puzzle`), sin la palabra
  «beta»: qué es el jumbling, que no se pinta y que un cubo deformado se introduce con «Girar a mano».
- **`OCULTOS` se conserva, vacío**, para futuras betas: solo por enlace, sin precarga y sin recordarse como último puzzle (ahora por no
  estar en `REGISTRO`, no por un campo). El aviso de una beta iría en su `nota`.
- **Los mensajes de `?caso=`** dependen de `girosManuales`: son los puzzles en los que un caso puede tener giros bloqueados.
- **Huellas**: se añaden las suyas a `tests/huellas.json` a mano. `HUELLAS=actualizar` regenera también las secuencias de los demás
  (salen de scrambles nuevos), y así se perdería la referencia.

# Sesión «scramble deformado y tutorial del FTO» (23/12/2026): el scramble del Clover con jumbling

- **El scramble acaba siempre deformado** (decisión de Óscar: el jumbling es la seña de identidad de este puzzle). Sin selector: para
  acabar en cubo ya está el Clover normal, que no cambia.
- **Cómo**: el estado aleatorio con forma de cubo de antes (mezcla los colores) y un **tramo de 5 giros** al azar, legales, el primero
  siempre a medias. Se rechaza el tramo si algún giro se junta con otro o con lo anterior, o si deja menos de 12 de las 44 piezas fuera
  de los sitios del cubo. Tope de 60 intentos (sale en 1,1 de media); si no llega, vale el mejor y, en el peor caso, un solo giro
  a medias, que ya nunca es un cubo.
- **Por qué 5** (2000 tramos por fila, mínimo de 12 piezas fuera):

  | Giros | Formas distintas | Piezas fuera, media | Giros para volver al cubo |
  |---|---|---|---|
  | 4 | 1634 | 18,7 | 2,9 |
  | **5** | **1814** | **20,0** | **4,1** |
  | 6 | 1901 | 20,7 | 4,3 |

  Con 2 o 3 salen pocas formas (309 y 710 de 1000) y desde 6 casi no mejora.
- **Medidas** (200 scrambles): scramble 54,4 → **59,4** giros de media (máximo 71 → 76); solución 54,4 → **58,1** (71 → 79), todas
  aplicadas giro a giro. El test completo (otras semillas), 59,1 de media y 80 de máximo.
- **El reparto de las formas no es uniforme**: los colores sí salen de un estado uniforme; la forma, de un paseo corto.
- **Imagen**: la red 2D solo existe con forma de cubo, así que la imagen del scramble es siempre la 3D (`scrambleSolo3D`), sin el
  conmutador 2D/3D. Sin WebGL queda el texto que lo explica.
- **«Colocar piezas»** con el cubo deformado no se abre: dice por qué y qué hacer (`colocarPiezas.noDisponible`).
- **Sabotaje**: sin tramo, sin mirar si los giros se juntan y sin el mínimo de deformación, los tests fallan los tres.
- Ejemplo: <https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=DL%20DB%20BL%20DL%20DB%20BL%20DL%20DB%20BL%20UF%20FL%20DF%20UB%20UL%20BL%20DL%20DR%20FR%20UL%20UR%20UF%20UL%20FL%20BR%20FR%20UF%20FL-109.47%20DL-109.47%20BL%20DL%2B109.47%20FL%2B109.47%20DB%20FL%2B%20UF-109.47%20FR%20UF%2B109.47%20FL%2B109.47%20DR%2B%20DB-109.47%20DL%20DB%2B109.47%20DR%2B109.47%20BL-109.47%20FR%20UL%2B%20BR%2B%20DF%2B109.47>

# Sesión «repaso de lo nuevo» (28/12/2026)
- **Los ángulos raros solo valen desde donde llevan a una parada**: `UF+77.88` desde el resuelto dejaba una postura fuera de las 696 y la app fallaba
  por dentro (editor roto y, al cambiar de puzzle, el scramble de otro). Ahora `aplicarMovimiento` lo rechaza diciéndolo (`PosturaDesconocida`).
  «Girar a mano», los scrambles y el solver nunca los daban: solo llegaban escritos en un enlace. Las formas y enlaces de siempre no cambian.
- **El `+` sin codificar en `?caso=`**: es de la notación si le sigue otro `+`, un espacio (o `%20`), un ángulo o el final; pegado a otro giro sigue siendo
  un espacio, como en cualquier URL. Los enlaces ya existentes (`%2B`, `%20`) se leen igual.
- **Cada giro del scramble, en una sola línea**: partido por el guion, `UL-109.47` se leía `UL-`, que es otro giro.
