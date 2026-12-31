<!-- índice: Cómo añadir un puzzle (y notas de cada familia) -->
> Parte de [ARQUITECTURA.md](../../ARQUITECTURA.md). Texto movido sin cambios.

## Cómo añadir un puzzle

1. Crear `src/puzzles/mipuzzle.js` que exporte `definirPuzzle({...})`, con `// @ts-check` en la primera línea (ver "Tipos").
2. Añadir su entrada en `REGISTRO` (`src/puzzles/index.js`): `id`, `nombre`, `costeScramble`, `capacidades` y `crear: async () => (await import('./mipuzzle.js')).default` (el registro es perezoso: ver «Carga»). `tests/registro.test.mjs` comprueba que la entrada dice lo mismo que el puzzle construido. Si tiene campos propios, añadirlos a `EXTRAS` en ese test.
3. Crear `tests/mipuzzle.test.mjs` usando `probarScrambles`, `probarSolver` y `debeRechazar` de `tests/util.mjs`.
4. `npm run tipos` (menos de 1 s) y `npm run test:solo -- <área>`.

La interfaz (`src/app/main.js`) solo usa la interfaz común: no hay que tocarla. Las tablas se
generan donde las pida `servicio.js` (Worker o hilo principal) llamando a `inicializar()`; un
puzzle no necesita saber nada del Worker, pero su estado debe poder copiarse con
`postMessage` (arrays y objetos simples).

### Herramientas para puzzles nuevos
- **Puzzle de cortes planos** (Megaminx, FTO, Dino…): `crearGeoPuzzle({caras, cortes, giros, rotaciones, red})` da pegatinas, permutaciones de cada giro, rotaciones del puzzle entero y la red 2D.
- **Validador y solver**: `crearModeloPiezas({orbitas, movimientos, coloresResuelto})` identifica piezas por colores (detecta piezas inexistentes y especulares) y da coordenadas; `crearBuscador({coords, movs, ejes, podas, objetivo})` genera tablas de poda por BFS y resuelve con IDA*. Las tablas también sirven para decidir si una coordenada es alcanzable (validador). Las coordenadas pueden ser propias (`{nombre, tam, codificar(estadoPiezas), mover(idx, mov)}`; el FTO usa subconjuntos, tríos y paridades). Con `cierre: [índices de movs]` el objetivo es el subgrupo que generan esos giros (fases tipo Kociemba): cada tabla empieza con distancia 0 en lo que se alcanza desde `objetivo` con ellos y el objetivo se da por alcanzado cuando todas las tablas dan 0 (quien lo usa debe comprobar que basta).
- **Orientación libre al pintar**: `permutacionesDeColor(rotaciones, …)` + `reetiquetar`.

### Square-1 (cómo está hecho)
- Casillas de 30° numeradas desde el corte por el frente; "/" legal si ninguna esquina cruza el corte (el modelo lanza error si no).
- Fase 1: búsqueda por formas (máscaras de 12 bits) hasta la forma de cubo con la paridad adecuada; fase 2: en forma de cubo, con las dos alineaciones en las que "/" conserva el cubo. Detalles y demostraciones en DECISIONES.md.

### Cubos grandes (cómo está hecho)
- `nxn-piezas.js` agrupa las pegatinas en piezas (por cubie) y órbitas (por movimientos); vale para cualquier N.
- `cubo-grande.js`: al inicializar busca 3-ciclos puros de cada órbita de centros y wings (conmutadores [X, A·B·A⁻¹] cuyos soportes se cortan en una pieza) y calcula, para cada trío de posiciones, el setup más corto; también conmutadores "múltiples" (2–4 3-ciclos a la vez).
- Resolver (noche 4):
  - **4x4**: `tpr4.js` reduce el cubo (centros + aristas emparejadas, sin paridad OLL ni PLL) en tres fases de búsqueda con tablas que se generan al inicializar; luego 3x3 con `cubo3.js`.
  - **5x5–7x7**: centros con `nxn-centros.js` y `nxn-haz.js` (haz por etapas y remate con conmutadores, también los oblicuos; deja además la paridad de las wings arreglada) → si no saliera, 3-ciclos simples y múltiples → **aristas libres** (noche 6): voraz con macros `S · A M A⁻¹ · S⁻¹` que no mueven ningún centro, un giro de cara de preparación y anticipación de un paso; se generan al inicializar (2.880 / 6.048 / 8.496) y cada una guarda qué comparaciones de pegatinas cambia → lo que quede, con 3-ciclos simples y múltiples (N par: hacia la asignación de aristas enteras a ranuras que se elige al acabar el voraz) → paridad PLL (N par, según la paridad de esa asignación) → 3x3 (objetivo 18).
  - Límite de tiempo `tiempoMax` (10 s): recorta los pasos opcionales (anticipación, tiempo del 3x3, segundo intento del 4x4) si los anteriores ya han tardado; siempre devuelve una solución completa.
  - Si una búsqueda no termina dentro de su límite, se usa el método de conmutadores de la noche 3 para lo que falte (siempre correcto). Detalles y cifras en DECISIONES.md y ESTADO.md.

### Cuboides (cómo está hecho, noche 15)
- **Una línea por cuboide** en el registro: `crearCuboide(a, b, c, { id, nombre, costeScramble })` con a = ancho (x, R/L),
  b = fondo (z, F/B), c = alto (y, U/D); categoría `cuboids`. Todo lo demás se deduce de las medidas.
- `cuboide-geo.js`: caja de lado 2/max por cubito, caras U R F D L B (los colores de `PALETA_CUBO`), planos de corte entre
  capas. Por eje: n capas; giros de capa si n ≥ 2, de 90°/180° si la sección es cuadrada y solo de 180° si no (nombres
  `U U' U2`, `R2`; sin el 2 si el puzzle no tiene ningún giro de 90°: 3x3x1); M/E/S en la capa del medio de 3, 2R… en las
  interiores; rotaciones x, y, z (las que conservan la forma) y alias de lectura (`R` = `R2`…). **Giros de búsqueda**: todas
  las capas menos la del medio (n impar) o la del lado negativo (n = 2): mismos conjuntos que csTimer y misma métrica que con
  todos los giros exteriores (ver DECISIONES.md). Piezas = cubitos, con sus pegatinas en orden U, D, F, B, R, L (la primera es
  la de referencia); tipo esquina/arista/centro por cuántos ejes está en un extremo; nombre de posición (`UFR`, `FR`, `R`…).
  Vista 3D con `modelo3DPegatinas` (giros con su eje y su capa).
- `cuboide-grupo.js`: imágenes de los giros, cadena de Schreier–Sims del grupo de búsqueda (orden, pertenencia, elemento
  uniforme), rotaciones que están en el grupo, **colocaciones** de cada pieza (órbita de su tupla de pegatinas; la posición de la
  referencia determina la tupla), órbitas de huecos, rasgos ℤ₂ (paridad por órbita, volteos en órbitas de 2 formas) y
  restricciones = núcleo; `previsto` = orden si solo hay esas (los tests lo igualan al de Schreier–Sims). `identificar(colores)`
  da la imagen de pegatinas o errores tipados (inexistente, repetida, falta, especular, órbita, orientación).
- `cuboide-solver.js`: coordenadas = variaciones de las posiciones de referencia de las piezas de una órbita, con tabla de
  movimientos; tabla exacta (BFS) si el espacio cabe (≤ 30 M índices) o bases de patrones (órbita entera + piezas de otra,
  ≤ 3 M) con IDA*; todas las tablas desde los objetivos (resuelto y rotaciones del grupo); poda de ejes por orden de capa.
- `cuboide.js`: validador con los 8 reetiquetados de colores (orientación libre, como el Skewb) y mensajes; `resolver`;
  scramble = elemento uniforme → solución óptima → inversa (`cuboide.scrambleDetallado` da además el estado elegido);
  `colocarPiezas` con las rotaciones entre los generadores; campo propio `cuboide` (geometría, grupo, solver, analizar…).
- **Piezas con los mismos colores** (a partir de 4 capas): `identificar` empareja huecos y piezas; las que no se distinguen nunca
  (`iguales`: los dos centros de cada lado) las elige la app, con el intercambio que cumple las restricciones, y las
  restricciones que dependen de ellas no se ven (`restriccionesVisibles`). `posiciones()` = las que se distinguen a la vista.
- **Cuboides grandes** (`cuboide-2x2x4.js`, `cuboide-3x3x4.js`, `cuboide-3x3x5.js`): `crearCuboide` con `crearSolver: (G, Gr) =>
  SolverCuboide` propio y, si tarda, `progresoResolver` (progreso y «Cancelar»). 2x2x4: óptimo, marco fijo con la esquina
  DLB (girar D = girar en bloque las otras tres capas) y tabla de distancias por simetría hasta 13 giros. 3x3x4 y 3x3x5:
  dos fases por el subgrupo de las medias vueltas con las coordenadas de `cuboide-fases.js`; 3x3x4 con la fase 2 entera
  tabulada; 3x3x5 con una tabla de fase 1 que sirve para las tapas y para las capas 2 y 4. Presupuesto en nodos.
- Con 4 capas pares se buscan las cuatro (no se quita la del lado negativo). Nombres: `2U`/`2D` = solo esa capa; piezas de las
  capas interiores, con la capa en el nombre (`FR (capa 2)`) y su `clase` (de las tapas, laterales, del medio).

### Super Floppy (cómo está hecho, sesión «carga con caché + Super Floppy», 15/12/2026)
- Modelo propio en `super-floppy.js` (no `crearCuboide`: la forma cambia con los giros, como en el Square-1). Estado =
  colores por «cara de casilla»: 17 casillas (centro, 4 aristas, 12 sitios de esquina: los 4 del plano y encima/debajo de
  cada arista) × 6 caras, −1 donde no hay pegatina. Cada giro (R, L, F, B × 90°/180°/−90°) es una permutación fija; un
  lado sin ninguna esquina está bloqueado (versión oficial): `aplicarMovimiento` y `giro3D` lanzan, `sePuedeGirar(e, m)` lo dice.
  `crearSuperFloppy({ id, nombre, bloqueo: false })` da el Super Floppy V2, sin ese bloqueo (id `superfloppy-imitacion`).
- Al construir se comprueba que la orientación de una esquina depende solo de su sitio; el estado compacto es (sitio de
  cada esquina, orientación de cada arista): 12⁴·256 índices, 3.041.280 válidos. `inicializar()` hace el BFS completo
  (un byte por índice, 5,3 MB; ~1,8 s en un portátil) y el solver baja por la tabla (óptimo). Scramble = estado uniforme →
  solución → inversa.
- Vista 3D: un cubo por pieza con sus seis caras (las de plástico con `sinPegatina`), algo encogido para que las caras que
  se tocan no coincidan; la geometría se guarda por forma. 2D: vistas desde arriba y desde abajo, con borde grueso en las
  piezas que sobresalen. Pintar y «Colocar piezas» (noche 19): se pintan las pegatinas de los sitios ocupados; «Colocar»
  usa un adaptador que dibuja los 17 sitios y `colocarPiezas.sitios` (los 12 sitios de esquina son huecos aunque en el
  resuelto solo se usen 4).

### Clover Cube (cómo está hecho, noche 19)
- **Geometría** (`src/core/cortes-esfericos.js`): cubo [-1,1]³ y una esfera por arista con centro en su punto medio y
  radio 1 (pasa por las dos esquinas de la arista y es tangente a las otras en el centro de cada cara). La firma de un punto
  (máscara de las esferas que lo contienen) identifica la pieza: pétalo = 2 bits (1 pegatina), hoja = 1 bit (2 pegatinas).
  `regionesCaras` da las 48 pegatinas con su malla; `trozosCortes`, los 84 trozos de esfera que se ven al girar.
- **Estado = 48 colores**; cada giro, una permutación (`DESTINO`) sacada de la rotación de 180° sobre el eje de la arista
  (se comprueba que lleva centros a centros). `reducir()` pasa a (permutación de cada órbita de 6 pétalos, volteo de cada
  hoja) con los mensajes del validador.
- **Solver** (`inicializar()` en el Worker, ~1 s): tablas de pares de órbitas (Int8, 6 × 720²), IDA* de la fase 1 que sigue
  buscando para minimizar el total, fase 2 por Dijkstra sobre los 512 patrones de hojas (`clover-datos.js`), búsqueda
  ponderada y respaldo que siempre acaba; todo con presupuesto de nodos.
- **3D**: `Pegatina3D.malla` (triángulos con normal y distancia al borde por vértice); escena3d.js la dibuja en lugar del
  polígono y vista3d.js oscurece el borde con `a_bor`. El plástico de los cortes son trozos `sinPegatina` duplicados (pieza
  de dentro y de fuera). `giro3D`: los elementos con el bit de la arista, 180° alrededor de su eje.
- **2D**: red en cruz con caminos SVG (arcos de radio 1).

### Clover Cube con jumbling (cómo está hecho, 23/12/2026)
- **Estado = 44 posturas** (cuaterniones enteros en 16 bits; `clover-jumbling-geo.js`): 12 hojas, 24 pétalos y 8 esquinas escondidas.
  `bloqueadas(P)` da las aristas cuya esfera parte alguna pieza; `paradas(P, e)`, los ángulos en los que puede parar una arista.
- **Scramble**: estado aleatorio con forma de cubo y 5 giros que lo deforman (`tramoDeformado`).
- **Solver** (`clover-jumbling-solver.js`): haz de formas hasta el cubo, bucles de 5 giros para las órbitas y `clover.js`.
- **3D**: las mallas de `clover.js` giradas por la postura de su pieza; `giro3D` con cualquier ángulo. 2D, solo con forma de cubo.
- **Piezas reutilizables**: `OCULTOS` (puzzle en beta, solo por enlace; ahora vacío), `nota` (lo que hay que saber, encima de los paneles) y `girosManuales(estado)` (botones «Girar a
  mano», con el motivo si la arista está bloqueada). «Colocar piezas» usa un adaptador sobre los 48 colores.

### Kilominx (cómo está hecho, sesión «Kilominx», 23/12/2026)
- **Geometría** (`kilominx-geo.js`): las caras de `megaminx-geo.js` con cinco cometas cada una, dadas a `crearGeoPuzzle` en
  `pegatinas` (sus cortes no son planos). Gira con una cara todo lo que tiene el centro por encima de `UMBRAL` en su dirección.
- **Estado = 60 colores, en cualquier orientación**: `reducir()` da posición y giro de las 20 esquinas sin reetiquetar.
- **Solver** (`kilominx-solver.js`): hueco = posición·3 + orientación; una rotación es el hueco al que lleva `BASE`, y `ROT`/`ROTI`
  dan las 60. Con la primera cara hecha se elige un `marco` que la pone abajo, y las tablas de las fases 2 y 3 valen para todas.
- **Scramble**: la solución al revés con las caras renombradas según la orientación en que acaba (`scrambleDetallado`).

### Mixup Cube (cómo está hecho, sesión «Mixup Cube 3x3x3», 24/12/2026)
- **Geometría** (`mixup-geo.js`): 18 huecos (6 de cara y 12 de arista) con cuatro facetas cada uno, una por dirección perpendicular; cada giro es
  una permutación de 96 facetas sacada de su rotación. `tipoEnHueco` dice si hay un centro, una arista o una arista cruzada por las
  `MARCA`s del estado. Con forma de cubo, `estado.slice(0, 54)` es un estado del 3x3 (`desde54` hace lo contrario).
- **3D**: las caras de cada pieza en cada hueco se calculan (18 × 3 tipos) y la geometría es la misma mientras no cambie la forma.
- **Solver** (`mixup-solver.js`): `crearTablas` (distancia exacta a la forma de cubo, por simetría), `volverAlCubo` (candidatos que un 3x3
  resuelve), `crearArreglos` (paridades y centros con forma de cubo) y `simplificar` (quita los giros del cubo entero).
- **Interfaz**: `girosManuales` sin capas bloqueadas y `textoGirosManuales`; se pinta también deformado, en 3D (`pegatinasEditables(estado)`).

### Puppet Cube V2 (cómo está hecho, sesión «Puppet Cube V2», 29/12/2026)
- **Estado**: los 54 colores del 3x3 de dentro (−1, no se sabe); la forma sale de las esquinas (`puppet-geo.js`: `bloqueo(e, capa, cuartos)` da las dos piezas que chocan; `tapadas`, lo que no se ve).
- **Solver** (`puppet-solver.js`): marco fijo a la esquina pequeña (`alMarco` / `desdeMarco`), `crearFormas` (distancia exacta), lazos y `resolverMarco`; `aGiros` les pone nombre y sentido. `resolverMarco` solo hace los scrambles.
- **La solución** (`puppet-dentro.js`): `resolverEsquinas` (fase 1, solo giros de cara) y `resolverDentro` (fase 2, los mínimos de cara). `resolver` devuelve `parada: { en, faltan, mira }` y la app se para ahí (`pintarParada` en `main.js`; `inicial` en `colocar-ui.js`).
- **Con piezas sin ver** (`puppet-parcial.js`): `analizar` (cuántos repartos y qué colores), `porDecir` y `hastaVer`. `resolver` devuelve `pregunta` y la app la hace.
- **Para otros puzzles**: `GiroManual.giros[].motivo` (un sentido bloqueado, tachado, con su porqué), `Geometria3D.separable` (vista separada; el control, en `separar-ui.js`), `colocarPiezas.guiado` y `ResolverOk.pregunta`.
- **Mientras estuvo oculto** (hasta el 31/12/2026): los tests genéricos recorren también `OCULTOS` (`todosConOcultos` de `tests/util.mjs`); `consejosVisibles` deja sus consejos fuera de la lista.

### Skewb 2x2 (cómo está hecho, sesión «Skewb + 2x2 (SuperZ)», 29/12/2026)
- **Estado** (`skewb-2x2-geo.js`): 48 colores; 0–23, las pegatinas de esquina en el orden del 2x2, y 24 + q, el triángulo de centro junto a la pegatina q. Los polígonos salen de `construirPegatinas`
  con los siete planos y se reordenan antes de `crearGeoPuzzle`.
- **Solver** (`skewb-2x2-solver.js`): `crearPasos` (0–3 giros de cara y uno de esquina, con los seis triángulos que separa), `buscarHaz` y el final con `crearTablas` y `codificarEsquinas` de
  `time-machine-solver.js` (`giroTotal` ≠ 0: no es un 2x2 resoluble y el haz sigue). Cerca del resuelto, `busqueda-corta.js`.

### Time Machine (cómo está hecho, sesión «Time Machine», 29/12/2026)
- **Estado** (`time-machine-geo.js`): 96 colores, las 24 pegatinas de un 2x2 y 24 + cara·12 + k para el sector k (en sentido horario desde arriba de la cara en la red).
- **Solver** (`time-machine-solver.js`): `crearTablas` (distancia de las esquinas), `buscarHaz` (giros compuestos, por clases de esquinas) y `buscarCerca` (óptima hasta 5 giros).
  La DBL no se mueve: `normalizar` cambia los colores para que esté en su sitio, y así vale cualquier orientación.
- **Para puzzles con muchas piezas iguales**: `herramientas[].mantener` (la herramienta sigue puesta al elegir color) y `colocarPiezas.repetir` (el grupo sigue elegido).
  `Pegatina3D.encima`: una pegatina sobre otra, para los dibujos de la notación.

### Siamese Cubes (cómo está hecho, sesión «Siamese Cubes», 20/12/2026)
- **Geometría** (`crearSiames`): los 27 cubitos de A y los de B = A + `desplazamiento`; la unión, el bloque (intersección)
  y las pegatinas que se ven (una cara tapada por un cubito de la unión no es pegatina; las del bloque, una vez). `mapa[h][i]`
  lleva la pegatina i del 3x3 del cubo h a la de la unión (−1 si está tapada).
- **Giros**: para cada cubo, las capas sin cubitos del bloque (y las anchas), como permutación del 3x3 (`permCapa`) llevada
  a la unión; prefijo «b» en el cubo B. Se comprueba al construir que ninguno mueve el bloque ni mezcla cubos.
- **Solver** (`siames-solver.js`, genérico para una mitad: recibe sus giros como permutaciones de 54 pegatinas): dos fases
  con H1 = cuartos del eje con más capas libres y medias vueltas del resto; el cubo B se pasa al A con `comoA` (rotación
  del cubo entero hallada sola y cambio de colores) y la solución se traduce.
- **3D**: geometría hecha a mano (cubitos de la unión); `giro3D` da la parte con `centro` = centro del cubo de ese giro
  (`ParteGiro3D.centro`, genérico), y el sentido del ángulo se elige comparando con la permutación.
- **2D**: dos redes del 3x3 lado a lado; tapadas de fondo; el bloque marcado y copiado en la red de B (no editable).
- Para otro par de cubos siameses basta otro `desplazamiento` y registrarlo en `index.js`: los giros libres, la rotación
  que lleva B a A y el H1 del solver (el eje con más capas libres) salen solos. Hay que añadir sus huellas, sus giros
  esperados en `tests/siameses.test.mjs` y medir sus tablas.

### Shape mods (cómo está hecho, noche 16)
- **Una definición por shape mod** en el registro: `crearShapeMod({ id, nombre, cortes, material })`, categoría `shapemods`.
  `cortes = { corte, semilado, centro, ejes?, colores?, cuerpo?, redondeo? }`: planos del mecanismo a ±corte (iguales en los tres ejes: si
  no, no giraría), cubo exterior de semilado dado con su centro (y, si está inclinado, sus ejes) en el marco del
  mecanismo. `redondeo` solo cambia el dibujo 3D (`shapemod-redondeo.js`).
- `shapemod-geo.js` (numérico, sin @ts-check): pieza de cada hueco = caja grande recortada por los planos de su celda
  y los del cuerpo; `colocacion(estado)` da pieza y
  rotación de cada hueco desde `cp, co, ep, eo, ct` (convención de kociemba.js); `periodos` (orientación visible de
  cada centro por la simetría de su forma); `encajes()` (qué pieza y orientación deja en cada hueco la forma del
  resuelto). Huecos 0–7 esquinas, 8–19 aristas, 20–25 centros, en el orden de kociemba.js.
- `shapemod.js`: estado `{ cp, co, ep, eo, ct }`; giros con `MOV_CUBO`; **marcas** (54 pegatinas + marcas de
  orientación de los centros que se ven) con las permutaciones de los giros y de las 24 rotaciones
  sacadas de la geometría; `normalizar` (marcas sujetadas de cualquier forma → estado de referencia y rotación Q);
  validador (piezas que faltan o repetidas, centros imposibles, giro de esquinas, volteo de aristas, paridad y, si
  todos los centros visibles tienen periodo par, la de los centros); `estaResuelto` = se ve como el cubo resuelto.
  Solver: Kociemba (con `aceptar` y `filtroFase1` si hay centros que se ven) + `shapemod-centros.js`; la solución se
  traduce a la orientación del usuario. 3D: cada cara de pieza es una pegatina (`material: 'metal'`), `giro3D`: un
  giro de cara. 2D: proyección del modelo 3D (dos vistas). «Colocar piezas»:
  `colocarPiezas.adaptador` (puzzle cuyo estado son las marcas) y `desdeColocar`.
- `kociemba.js`: ganchos opcionales `aceptar(sol)` y `filtroFase1(cam, n1)` en `resolverKociemba` (sin ellos, nada cambia).
- Genérico nuevo: `colocarPiezas.{adaptador, desdeColocar, nombrePieza, miniatura}` (colocar.js / colocar-ui.js /
  main.js), `avisoPintar` en los tipos, `Geometria3D.material` (shader de vista3d.js; hueco vacío más oscuro en escena3d.js).
- **Con colores** (sesión «Shape Mods con colores»: Fisher, Windmill, Axis): `cortes.colores = true`. Las caras
  exteriores llevan `color` (la cara del cuerpo: `ejes[0]` R/L, `ejes[1]` U/D, `ejes[2]` F/B → paleta del 3x3); las
  de corte que quedan a la vista son plástico (`Pegatina3D.sinPegatina`: escena3d.js no dibuja la pegatina).
  `mismaPieza` (forma + colores) decide `periodos` de los centros y `oriInvisible` de esquinas y aristas;
  `canonico` lleva cada estado a su representante (orientaciones invisibles a 0, sumas arregladas, centros módulo
  su periodo). Pintar: índice fijo por (pieza, cara) que viaja con la pieza; estado pintado = piezas + `pintura`;
  `reconocer` busca en cada hueco la pieza/orientación con esa forma y esos colores. «Colocar piezas»: la vista del
  adaptador da `colores` (dibujo: paleta del adaptador = marcas + 6 colores + plástico) y `Vista3D.valores`
  (identidades sin la orientación que no se ve, `valorVisible`), que `colocar.js` prefiere. Marcas de centro: tantas
  por casilla como el mayor periodo. Registro: `shapeModGirado(id, nombre, eje, grados, corte, semilado)` con
  `cuboGirado` (shapemod-geo.js).
- **Tetraedros** (sesión «más shape mods»): `cortes.cuerpo = 'tetraedro'` (inscrito en el cubo de `semilado`) y `paleta` propia; piezas
  que se ven iguales en `G.representante` (`canonico` las reparte y la bandeja las junta). `cortes.mecanismo = 2` (con `corte: 0`) = un 2x2
  por dentro: solo los huecos 0–7 (`G.nHuecos`), marco por la pieza DBL y `shapemod2-solver.js`; pide que el giro de DBL no se vea.
  Registro: `shapeModTetraedro(id, nombre, corte, mecanismo, costeScramble)`.

### Megaminx (cómo está hecho)
- `megaminx-geo.js`: el motor geométrico da las 132 pegatinas, la red (dos flores), los 48 giros de cara (`R`, `R'`, `R2`, `R2'`…), los de Pochmann (`R++`, `D--`, `U`) y las 60 rotaciones. `megaminx-piezas.js` agrupa las pegatinas en piezas por las capas en las que están y crea el modelo de piezas; los centros pintados dan la orientación (se reetiquetan los colores).
- `megaminx-busqueda.js`: una etapa = caras permitidas + piezas objetivo. Los huecos (posición·orientación) se numeran dentro de la región de la etapa; tablas de poda exactas de grupos de ≤ 3 piezas que cubren todos los pares; IDA* con la heurística del máximo, que puede devolver varias soluciones de la longitud mínima.
- `megaminx-solver.js`: 10 etapas que van retirando caras (Base 1–4, Anillo 1–3, F2L 1–3; ver DECISIONES.md), última capa con `megaminx-ultima.js` (dos macros de una biblioteca de ~10.800, encontradas al inicializar por colisiones de secuencias de U, F, R), todo en varias de las 60 orientaciones mientras quede tiempo; simplificación con conmutación de caras no vecinas.
- Restricciones y cota inferior: `megaminx-grupo.js` (los tests las comprueban).

### FTO (cómo está hecho)
- `fto-geo.js`: octaedro con un corte por cara a 1/3 del inradio (`crearGeoPuzzle`), notación del Reglamento WCA 2027 (12f), colores de TNoodle, red de dos cuadrados (delante y detrás). Las piezas salen de las capas de cada pegatina. Las caras forman dos **tétradas** que no se tocan, A = {U, F, BR, BL} y B = {R, L, B, D}; ordenando las pegatinas de cada pieza desde una cara A, las aristas nunca se voltean y las esquinas solo giran media vuelta. Los triángulos son dos órbitas de 12 (los de A y los de B) y se tratan por su color (los tres de una cara son iguales).
- `fto-grupo.js`: Schreier–Sims (órdenes por órbita, total = producto, 12 rotaciones en el grupo, |⟨R, L, B, D⟩| = 933.120), posiciones (3,14·10²²) y cota inferior por conteo (21).
- `fto.js`: el FTO no tiene ninguna pieza fija. El validador elige el reetiquetado de colores (una de las 24 rotaciones) por las aristas (qué colores hacen de tétrada A) y da el estado de piezas en las 12 orientaciones del grupo. `resolver` reparte el tiempo entre ellas (rondas de 40 ms, ×3) y se queda con la solución más corta en `tiempoMax` (1 s).
- `fto-solver.js`: tres fases (G0 → ⟨U, R, L, B, D⟩ → ⟨R, L, B, D⟩ → resuelto, como `fto3phase` de TNoodle) con coordenadas propias y `crearBuscador` (la fase 2 con `cierre`); tablas: 96.800 + 11,3 M + 4 × 35.200 + 3,7 M bytes (~2 s en escritorio). Una búsqueda propia sobre las tablas del buscador enumera varias soluciones de la fase 1, salta giros de caras opuestas en orden decreciente (conmutan) y comprueba que la fase 2 llega a G2.
- Scramble de estado aleatorio exacto: se resuelve el estado elegido en 12 marcos girados (conjugación: girar el puzzle entero y traducir los nombres de los giros), así la solución lleva siempre al resuelto de referencia y el reparto es uniforme.
- Vista 3D: `modelo3DGeo` (cámara casi de frente al vértice delantero, como se sujeta para mezclar).
