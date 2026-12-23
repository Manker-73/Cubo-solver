<!-- índice: Bloqueos (puzzles vendados) -->
> Parte de [ARQUITECTURA.md](../../ARQUITECTURA.md). Texto movido sin cambios.

## Bloqueos (puzzles vendados)

El usuario agrupa piezas que quedan pegadas; un giro es **legal** solo si, para cada bloque, mueve
todas sus piezas o ninguna. Es una capa genérica sobre la interfaz común:

```js
import { puzzleConBloqueos } from './core/bloqueos.js';
const vendado = puzzleConBloqueos(cubo3, [['UFR', 'UF'], ['U', 'UL']]); // un puzzle más (definirPuzzle)
```

`puzzleConBloqueos(puzzle, bloques)` devuelve otro puzzle con la misma interfaz: `aplicarMovimiento`
lanza un error con los giros ilegales, `generarScramble` y `resolver` solo usan giros legales,
`validar` comprueba además que los bloques estén enteros y que el estado sea alcanzable, y `vista3D` /
`renderizar` dibujan unidas las pegatinas vecinas de un mismo bloque. Extra: `analisis()` (geometrías,
estados, avisos), `movimientoLegal(estado, mov)`, `bloquesIntactos(estado)`, `geometriaResuelta(estado)`.
Sin bloques, delega todo en el puzzle original (mismo scramble y misma solución).

### Qué necesita del puzzle: `soporteBloqueos`
Nada de la capa sabe de cubos. El puzzle describe sus piezas y sus giros con **puntos** (las pegatinas y,
si hace falta, puntos sin pegatina como el núcleo del 3x3):

| Campo | Qué es |
|---|---|
| `puntos`, `nPegatinas` | número de puntos (los primeros `nPegatinas` son las pegatinas del estado) |
| `piezas` | `[{ clave, tipo, puntos }]`: puntos de cada pieza en el puzzle resuelto (el primero, de referencia) |
| `busqueda` | giros de los scrambles y las búsquedas (en el 3x3, los 18 de cara) |
| `mapa(mov)`, `enCapa(mov)` | a dónde va cada punto; qué posiciones mueve el giro (también M/E/S y rotaciones) |
| `rotaciones` | mapas de las rotaciones del puzzle entero (son libres: la solución sirve en cualquier orientación) |
| `adyacentes(a, b)` | regla de validación de los bloques (piezas vecinas) |
| `identificar(estado)`, `estadoDesde(donde)` | posiciones de los puntos a partir de los colores (piezas distinguibles) y al revés |
| `ejeDe(familia)`, `pegatinas2D` | (opcionales) redundancias U D U; polígonos de la red para dibujar unidos los bloques |
| `busquedaRapida(mod, S, opciones)` | (opcional) búsqueda directa propia del puzzle; en el 3x3, Kociemba con legalidad |
| `iguales` | (opcional, noche 13) clases de piezas iguales (índices): se ven igual y se cuentan una vez |
| `todos` | (opcional) todos los giros con nombre, para traducir una solución a la orientación del usuario |
| `notacion(movs)` | (opcional) reescribe una secuencia (4x4: `3Uw` → `D` + rotación, y traduce lo que sigue) |

Dos soportes:
- `soporteBloqueosNxN(N)` (`nxn-bloqueos.js`): N = 2 y 3, estado de **colores** (las piezas se distinguen por sus colores). Es el del 3x3 vendado; no ha cambiado.
- `soporteBloqueosIdentidad(N)` (`nxn-identidad.js`, noche 13): N ≥ 4, estado de **identidades** (`estado[pos]` = número de la pegatina que hay ahí; su color es ⌊i/N²⌋). Piezas con nombre (`UFR`, `UF1`/`UF2` o `UF1`/`UF`/`UF3`, `U11`…, `U`, `núcleo`), giros de búsqueda (4x4: U, R, F de 1 a 3 capas, con la esquina DBL fija; 5x5: las 6 caras de 1 y 2 capas y las capas interiores `2U`…, con los centros fijos), núcleo vecino de los seis centros fijos y `iguales` = los centros por tipo y color. Lo usa `crearCuboConIdentidad(colores, N)`, el puzzle base del 4x4/5x5 vendado (ids `vendado-4x4`, `vendado-5x5`): sin bloques delega en el cubo normal pasando a colores; pintar está desactivado (`pegatinasEditables` vacío y `avisoPintar`).

Ya no queda nada específico del cubo en la capa (`src/core/bloqueos.js`): lo que cambia entre el 3x3 y el 4x4/5x5 lo dice el soporte (`iguales`, `todos`, `notacion`). Con `iguales`, la capa además cuenta los estados distinguibles, busca el resuelto «a la vista», usa Schreier–Sims aleatorio y construye las tablas de Minkwitz; sin él (3x3), hace exactamente lo de antes.

### Modelo (`crearModeloBloqueos`)
- Estado interno `S`: posición del punto seguido de cada pieza que se mueve con los giros de búsqueda
  (en el 3x3, 20: esquinas y aristas; los centros y el núcleo quedan fijos porque se normaliza la
  orientación). La legalidad mira la capa de las posiciones de las piezas de cada bloque.
- **Geometría**: posiciones de las piezas de los bloques, bloque a bloque (orientación incluida), con
  los bloques **congruentes** (misma forma por una rotación) ordenados, porque no se distinguen. Decide
  la legalidad y se mueve con los giros sin mirar las piezas sueltas.
- **Grupo de la fase 2**: las secuencias que salen de la geometría resuelta y vuelven a ella forman un
  grupo (aunque el puzzle entero no lo sea). Se genera con los lazos del árbol del BFS de geometrías y
  se cuenta con Schreier–Sims (`schreier.js`). Estados alcanzables = |geometrías| · |grupo de la fase 2|
  (demostración en DECISIONES.md; el BFS completo da la misma cifra en todos los casos probados).

### Análisis, scramble y solver
1. `crearAnalisisBloqueos`: validación de los bloques, giros legales en el resuelto (si no hay, *totalmente
   bloqueado*), BFS de geometrías (hasta 400.000), grupo de la fase 2, número de estados, BFS completo si
   caben (≤ 2 millones: tabla hash con estados empaquetados en bits) y, si no, tablas de poda por
   proyecciones (grupos de 4 piezas, legalidad relajada a lo que se ve de cada bloque).
   Con piezas iguales (noche 13): grupo de la fase 2 por Schreier–Sims aleatorio con la base empezando por
   todo lo que no son centros iguales sueltos (`schreier.js`: opciones `prefijo` y `sinSchreier`,
   `completarAleatorio`), estados distinguibles (`contarSimetriaIguales`: estados / |K|), estados con el
   aspecto del resuelto (objetivos del BFS) y, en espacio grande, las tablas de Minkwitz de la fase 2
   (`tablasFase2` → `src/core/minkwitz.js`: generadores = los lazos más cortos que generan el grupo, como
   palabras de giros legales; base en el orden aristas centrales, centros en cruz, esquinas, aristas,
   centros).
2. Scramble: espacio pequeño → estado uniforme de la tabla del BFS (y su solución óptima, invertida);
   grande → paseo al azar "perezoso" con giros legales (palabra reducida; longitud medida con
   `scripts/mezcla-bloqueos.mjs`).
3. `resolverBloqueos(A, S)` ejecuta las dos estrategias dentro del límite de tiempo y se queda con la
   más corta (si no hay ninguna, sigue con más tiempo hasta `msDuro`):
   - **A, búsqueda directa**: BFS (óptima) o, si el espacio es grande, la `busquedaRapida` del puzzle
     (3x3: Kociemba con cada giro filtrado por la legalidad del estado de su profundidad, con las
     tablas del 3x3 normal, que siguen siendo cotas inferiores) e IDA* con las tablas de proyecciones.
   - **B, geometría y luego permutación**: varias soluciones de la fase 1 sobre la tabla exacta de
     geometrías (las más cortas y hasta 2 más largas, en forma canónica) y, para cada una, la fase 2
     desde la geometría resuelta (BFS, búsqueda rápida, tablas de Minkwitz en el 4x4/5x5 o IDA* con poda
     max(geometría, proyecciones)).
   - El envoltorio comprueba **toda** solución giro a giro sobre el estado del usuario antes de devolverla
     (`solucionComprobada`); si no pasa, devuelve un error.
4. En el 3x3 la solución se traduce al marco del usuario (si el cubo está girado por M/E/S o x/y/z).

### Configuraciones que no caben en el BFS de geometrías (sesión «validador con muchas geometrías»)
Con más de `LIMITES.geometrias` (400.000) geometrías la tabla es solo una bola alrededor de la resuelta
(`geo.completo` = false; el BFS para al llegar al límite). Entonces `crearAnalisisBloqueos` añade:
- `crearBuscadorGeometria(mod, geo)` → `A.buscador`: `caminoABola(G)` (best-first con f = g + 2·h, h = suma
  por bloque de la distancia de su colocación a una casa de su clase) y `caminoAResuelta(S)`.
- Grupo de la fase 2: pocos lazos de la bola + `lazosAlAzar` (paseo + vuelta) hasta `cotaGrupoFase2`
  (|R| · |H0|: ver DECISIONES.md); `info.grupoFase2Exacto` si llega. Cadenas con `completarAleatorio({ todos })`.
- Tablas de Minkwitz con esos lazos (`tablasFase2(…, extra)`), y scrambles `tipoScramble: 'fase2'`
  (`scrambleFase2`: estado uniforme de la fase 2 + paseo de `PASOS_GEOMETRIA_GRANDE` pasos, escrito como la
  inversa de una solución comprobada). Si no: paseo perezoso de `PASOS_PASEO_GRANDE` pasos.
- `resolverBloqueos`: si la geometría no está en la tabla, la fase 1 empieza con `caminoABola`.

### Geometrías difíciles y topes (sesión «análisis que no acaba»)
- Las geometrías son filas de bytes (la colocación de cada bloque); `geo.buscar`, `geo.fila(i)`, `geo.camino(i)`.
- `info.geometriaDificil` (sonda con semilla propia): `buscador.usarPatrones`, lazos cortos, `refinarCota`
  (`info.cotaRefinada`) y `practicoDirigido`. Los lazos al azar tienen topes (`PRESUPUESTO_LAZOS`); si se agotan,
  `info.lazosAgotados` y, si el grupo no llega a la cota, `grupoFase2Exacto: false`: resultado parcial, y la interfaz lo dice.
- `info.sinMezclado`: no se puede escribir un estado mezclado; la interfaz no lo ofrece.
- `opciones.alProgreso(fase, fracción)`: fases `geometrias`, `grupo`, `tablas`, `permutaciones` y `mezcla`.
- `datosDeAnalisis(A)` / `analisisDesdeDatos(...)`: el análisis como datos puros y al revés. Se guarda también cuántos
  números se habían pedido al generador con semilla, para que las soluciones sigan siendo las mismas.

### Validación: tres resultados
`validar(estado, { secuencia })` → `{ valido, errores, resultado: 'valido' | 'imposible' | 'sin-comprobar', avisos }`.
'valido' e 'imposible' están demostrados; 'sin-comprobar' (no se encontró a tiempo un camino de geometría, o el
grupo encontrado no se sabe si es el entero) nunca se muestra como imposible: es un aviso y `resolver` lo
intenta igual. `secuencia` (el scramble de la app cargado sin tocar, que `main.js` guarda en `st.secuenciaEditor`):
si aplicarla al resuelto con giros legales da exactamente el estado, es válido por construcción. `servicio.js`
pasa las opciones y el resultado; `Validacion` y `OpcionesValidar` en `tipos.d.ts`.

### Interfaz y Worker
- `servicio.js`: las peticiones pueden llevar `bloqueos`; el Worker crea (y guarda, las 3 últimas) la
  versión vendada de ese puzzle, con sus tablas. Los puzzles se buscan con `cargarPuzzle` y `existePuzzle` (los del registro
  y las bases del modo vendado, `BANDAGED` en `src/puzzles/index.js`).
- Bandaged Cubes (noche 13): selector 3x3 / 4x4 / 5x5 (`BANDAGED`), `#/bandaged?puzzle=4x4&bloqueos=…`
  (sin `puzzle`, el 3x3), bloques aplicados y guardados por puzzle, firmas solo en el 3x3. `inicializar` devuelve además el análisis. Los
  scrambles de un puzzle vendado van a su Worker (el que tiene las tablas).
- Worker «vendado» (`motor.js`): se crea la primera vez que hace falta. Durante el análisis manda `{ id, progreso }`;
  `motor.cancelar(filtro)` mata el Worker con la tarea en marcha y rechaza sus promesas con `cancelado: true`. Cambiar
  de configuración cancela el análisis de la anterior.
- `analisis-guardado.js` (IndexedDB, desde el Worker): `servicio.js` lo lee antes de analizar y lo escribe después de
  responder. La versión la pone `construir.mjs` (huella del bundle); sin build no se guarda nada.
- `main.js`: con bloques aplicados, `st.p` es el puzzle envuelto y las cachés (scrambles precargados,
  tablas) usan `id#bloques` como clave. `bloqueos-ui.js` lleva la sección "Bloqueos" y, mientras se
  editan, el editor (2D o 3D) enseña el cubo resuelto con cada bloque de un color.
- Vista 3D: una pegatina con `expandir: [bool por lado]` llega hasta el borde por esos lados (sin el
  hueco negro); en 2D, `svgDePegatinas(..., { expandir })` hace lo mismo con la red.

### Algoritmos para un 3x3 bandaged (sesión «conmutadores y conjugados para tu 3x3 bandaged»)
- `src/core/bloqueos-algoritmos.js`: `buscarAlgoritmos(p)` sobre un `PuzzleVendado` del 3x3 (usa `modeloBloqueos` y el
  análisis interno: grupo de la fase 2 y, si lo hay, el BFS completo con `caminoOptimo` / `distanciaOptima` de
  bloqueos.js). Devuelve `{ giros, tipos, grupo, trabajo }`: giros del resuelto (libre, qué bloques lo impiden, qué
  bloques se lleva), por tipo el estado (`encontrados`, `imposible`, `sin-cortos`, `sin-comprobar`, `sin-piezas`), el
  motivo, el mínimo exacto si hay BFS y los algoritmos `{ alg, largo, forma, clase, efecto, descripcion }`.
  `conjugadoParaPieza(p, { tipo, pieza, algoritmos })`, `comprobarAlgoritmo(p, alg, efecto)`. Decisiones y demostración
  del filtro en DECISIONES.md.
- Servicio: ops `algoritmos` y `conjugado` (con bloqueos; el progreso usa la fase `algoritmos` de `FaseAnalisis`).
- Interfaz: `src/tutoriales/con-tu-cubo.js` (sección «Con tu cubo» de los consejos, `Tutorial.conTuCubo`), con la API
  `bandaged` que le da `main.js` (`algoritmos`, `conjugado`, `cancelar`, `bloquesDelCubo`, `ejemplos`) y la consulta de la
  ruta (`leerRuta` ya la devuelve también en `#/tutoriales/...`). Sus «Ver en el puzzle» usan el reproductor de `ui.js`
  (se registran en el mismo mapa de algoritmos).
