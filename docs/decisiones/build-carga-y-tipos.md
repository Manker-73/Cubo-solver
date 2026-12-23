<!-- índice: Decisiones: build, carga y tipos -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Worker, empaquetado, carga, fuentes, Pages y TypeScript con JSDoc. Texto movido sin cambios, en orden cronológico.

# Noche 2

## Web Worker
- `servicio.js` atiende las peticiones (tablas, scrambles, validación, búsquedas); lo usan el Worker y el hilo principal, así que el comportamiento es idéntico.
- `scripts/build.mjs` empaqueta el Worker aparte y lo incrusta como texto en la app; la app lo crea desde un blob (sigue siendo un único HTML sin servidor, ~160 KB).
- Al arrancar se le hace un "ping"; si no responde en 4 s, si el constructor falla o si da un error, la app pasa al hilo principal y rehace lo que estuviera pendiente. Las tablas viven en el Worker, así que validar (el Skewb usa tablas) y resolver también van al Worker.
- Mientras se generan tablas se ve "Generando… X s" con un indicador; al acabar, el tiempo y dónde se calcularon. Los tests de Node siguen llamando a los solvers directamente.

# TypeScript, paso 0: tipos con JSDoc sin renombrar ficheros (23/11/2026)

### JSDoc + `.d.ts` frente a pasar a `.ts`
- **Ahora, JSDoc**: los ficheros siguen siendo `.js`, Node y esbuild los ejecutan sin cambios, y los tipos son comentarios (`@param`, `@returns`, `@type`, `@import`). Se puede tipar fichero a fichero (`// @ts-check`) y nada de lo que se ejecuta cambia: **el bundle minificado sale idéntico byte a byte** (comprobado en cada hito comparando `dist/index.html` y `dist/artifact.html` con una copia hecha antes de empezar).
- **Los contratos en un `.d.ts` (`src/core/tipos.d.ts`), no en `@typedef`**: la sintaxis de TypeScript es más clara para interfaces con métodos opcionales, genéricos (`Puzzle<E>`), uniones discriminadas (`Peticion`, `ResultadoResolver`) y tipos indexados (`RespuestasPorOperacion[op]`); está todo en un sitio, y en el paso 1 ese fichero sirve tal cual (pasaría a `tipos.ts`). Los tipos internos de un módulo (numéricos) se quedan en ese módulo con `@typedef`.
- **TypeScript 7** (el compilador nativo, estable desde julio de 2026): `npm run tipos` tarda ≈ 0,3–0,5 s con 11 ficheros comprobados (el proyecto entero se lee igualmente).
- **`strict` con `noImplicitAny`**: no se puede activar por fichero, así que cada fichero con `@ts-check` lleva sus firmas anotadas. Sin `noImplicitAny`, casi todo lo que viene de fuera del literal de un puzzle sería `any` y no se comprobaría nada.

### Reglas que se han seguido
- Ningún `any` escrito ni ningún `@ts-ignore`/`@ts-expect-error` (0 y 0).
- **Casts** (`/** @type {X} */ (expr)`): ~100 en los 11 ficheros (65 en `bloqueos.js`). La mayoría son el tipo de un literal vacío (`/** @type {number[]} */ ([])`) o un `Map.get` justo después de comprobar `has`. Los que afirman algo que el comprobador no puede ver llevan un comentario al lado; son de cuatro clases:
  1. **Tablas que son null hasta `inicializar()`** (`buscador` del Skewb, Pyraminx y 2x2; el análisis `A` de `puzzleConBloqueos`): se declaran sin null (cast vía `unknown`, 10 en total). Todo lo que las usa llama antes a `inicializar()`.
  2. **`capacidades.validar` ⇒ existe `validar()`** (y lo mismo con `resolver`) en `servicio.js`: lo comprueba `definirPuzzle` en ejecución; el tipo no relaciona las dos cosas.
  3. **El puzzle con bloqueos tiene estado de pegatinas y vista 3D** (el 3x3): `servicio.js` y `bloqueos.js`.
  4. **Narrowing que TypeScript no ve**: dentro de funciones de un closure (`sop` tras el `throw`, `nueva` tras `unir()`), con índices variables (`b[j].fija`), y que `r.res.B` existe con la estrategia B.
- **Nunca se cambia código para contentar al comprobador**: dos veces lo hice sin darme cuenta (una desestructuración en `caminoBFS` y una constante nueva en `idaGenerico`) y la comparación del bundle lo detectó (el minificador renombraba variables y salían 14 caracteres más); se deshicieron y quedaron como casts.

### Lo que no funcionó
- **esbuild lee `tsconfig.json` por su cuenta**: con `strict` añadía `"use strict"` al IIFE de la app (cambia lo que se ejecuta: el código de la página no estaba en modo estricto). `scripts/construir.mjs` le pasa ahora un tsconfig vacío (`tsconfigRaw: '{}'`): la build no depende de la configuración de los tipos.
- **`definirPuzzle<E, D extends DefinicionPuzzle<E>>(def: D & DefinicionPuzzle<E>): D & Puzzle<E>`** (la primera firma): si faltaba un obligatorio, la inferencia de `D` caía a la restricción y el error era engañoso (`'obtenerBuscador' does not exist in type 'DefinicionPuzzle<any>'` al quitar `estaResuelto`). La firma buena es `definirPuzzle<E, X extends object>(def: DefinicionPuzzle<E> & X & { [extra: string]: unknown }): Puzzle<E> & X`: deduce `E`, permite los campos propios del puzzle, los conserva en el resultado y el error dice `Property 'estaResuelto' is missing`. Precio: un nombre mal escrito de un campo **opcional** (`metodosAprendr`) no se detecta.
- **Un campo mal escrito en lo que devuelve `resolver`** (`fasses`) no lo detecta la firma de `definirPuzzle` si `resolver` es una función aparte (TypeScript no comprueba propiedades de más en un objeto que no es un literal en ese punto). Se detecta anotando la función con `@returns {ResultadoResolver}`; por eso los puzzles tipados lo llevan.
- **El estado de un puzzle salía `any`** cuando venía de un módulo sin tipar (`geo.resuelto` de `geopuzzle.js`): se fija con un cast en `estadoResuelto`.

### Qué encontró el comprobador (ningún bug real)
- `aprender(estado)` también devuelve `{ ok: false, errores }` si el estado no es válido (Skewb, Pyraminx, 2x2…); la tabla de ARQUITECTURA.md no lo decía. Ahora `ResultadoAprender` es la unión y está documentado.
- El envoltorio de bloqueos añade `estrategia: 'sin bloqueos'` también a un resultado con `ok: false`.
- `puzzleConBloqueos` define siempre `vista3D`, aunque el puzzle de debajo no tenga vista 3D (fallaría al llamarla). Hoy solo se venda el 3x3, que la tiene: no es un bug, pero lo será si se vende un puzzle sin 3D.
- `enB[dib.indice[k]]` con `indice` null: da `undefined` y la comparación sale `false`, que es lo correcto.
- `capacidades` está en la tabla de campos obligatorios de ARQUITECTURA.md, pero `definirPuzzle` lo rellena si falta. En los tipos es obligatorio (todos los puzzles lo dan).

### Plan del paso 1: pasar a `.ts` (no hecho)
**Cómo se ejecutaría**: Node 22.23 (el de la Action y el de esta máquina) ya ejecuta `.ts` por defecto quitando los tipos («type stripping», `process.features.typescript === 'strip'`), sin compilar. Así que los tests (`node --test`, los `worker_threads` de `tests/trabajador.mjs`) importarían los `.ts` directamente, y esbuild empaqueta `.ts` sin configuración. **No haría falta un paso de compilación.** Condiciones: solo sintaxis «borrable» (nada de `enum`, `namespace` ni propiedades en parámetros de constructor; `tsconfig`: `erasableSyntaxOnly`, `verbatimModuleSyntax`), `import type` para los tipos, e imports con la extensión `.ts` (`allowImportingTsExtensions` + `rewriteRelativeImportExtensions` para que `tsc` lo acepte). Alternativa si algo falla: compilar con esbuild a una carpeta temporal antes de los tests (más lento y con mapas de código).

**Orden** (de lo más estable y más usado a lo más grande; un hito con push cada vez, y en cada uno: tipos, `test:humo`, bundle idéntico salvo nombres):
1. `core/tipos.d.ts` → `core/tipos.ts`; `core/puzzle.ts`, `core/perm.ts`, `core/rng.ts`, `aprender/guion.ts`, `app/secciones.ts`, `puzzles/index.ts`, `app/servicio.ts` + `app/worker.ts` (pequeños y ya tipados: casi solo mover las anotaciones a la sintaxis de TS).
2. `core/piezas.ts`, `core/modelo3d.ts`, `core/geometria.ts`, `core/geopuzzle.ts` (con `geopuzzle` tipado desaparecen los casts de `geo.perms` y `geo.resuelto` de los puzzles).
3. Puzzles pequeños: `skewb`, `pyraminx`, `cubo2` (ya tipados), y sus métodos de `aprender/`.
4. `core/bloqueos.ts` + `puzzles/nxn-bloqueos.ts` + `cubo3-bloqueos.ts`.
5. `nxn.ts`, `cubo3.ts`, `kociemba.ts`, `cubo-grande.ts` y los del 4x4–7x7; `square1*`; `megaminx*`.
6. `app/main.ts`, `motor.ts`, `vista3d.ts`, `escena3d.ts`, `reproductor.ts`, `bloqueos-ui.ts`, `tema.ts` (el DOM: el más largo de tipar bien).
7. Tests: pueden seguir en `.mjs` (importan los `.ts`); tiparlos es opcional.

**Riesgos**: (1) los imports con extensión: cada `import './x.js'` pasa a `./x.ts` y un olvido solo se ve al ejecutar (lo detectaría `tsc` con `allowImportingTsExtensions`); (2) `tests/trabajador.mjs` y `tests/util.mjs` importan los módulos por ruta: hay que cambiar las rutas; (3) el bundle ya no saldrá idéntico byte a byte si se cambia sintaxis (p. ej. `satisfies`); la comprobación pasa a ser «mismo código salvo nombres» (comparar la build con `minifyIdentifiers: false`, como se hizo aquí para encontrar las dos diferencias); (4) los `@typedef` con `ReturnType<typeof f>` hay que convertirlos en interfaces explícitas si se quieren mensajes de error legibles; (5) la «type stripping» de Node sigue siendo experimental en algunas versiones: fijar la versión de Node en la Action (hoy `node-version: 22`).

**Estimación**: pasos 1–3, una sesión (~3 h); paso 4, media sesión; paso 5, una o dos sesiones (los solvers grandes tienen mucho código numérico: tipos mínimos); paso 6, una sesión. Total ≈ 4–5 sesiones.

# Investigación: tamaño y carga de la app (27/11/2026) — decidido: a, c y b hechos (ver «Sesión: carga más rápida»)

Informe completo, con método, cifras y cómo reproducirlo: `docs/investigacion-carga.md`; prototipos en la rama
`investigacion/carga` (no fusionada). main no cambia de comportamiento (solo se añaden `scripts/medir-carga.py` y
`scripts/servidor-pages.mjs`).

## Lo medido (Chromium real, móvil, mediana de 5)
- `dist/index.html` 937 KB → **376 KB con gzip**. **GitHub Pages solo sirve gzip** (no brotli, aunque se pida) y
  `Cache-Control: max-age=600` (comprobado con las cabeceras).
- Portada (= usable) con Fast 3G: 3,0 s (CPU ×1) y **4,2 s (CPU ×4)**; Slow 3G ×4: 11,0 s; con caché ×4: 2,1 s.
- **El texto del Worker repite el 98,5 % del script principal**: 136 de los 376 KB descargados.
- La CPU no se va en parsear (compilar ~0,1 s ×1) sino en **ejecutar**: el registro construye los 16 puzzles al
  cargar (~0,35 s ×1, ~1,7 s ×4), y el Worker lo repite (~0,5 s). La portada solo ejecuta 26 KB del JS.
- Fuentes: 60 KB de woff2 (78 KB en base64); Inter variable 100–900 cuando se usan 400–600. Minificación: ya al
  máximo de esbuild. Código muerto: < 1 KB.

## Opciones (prototipo medido; portada con Fast 3G y CPU ×4)
| Opción | KB | Portada | Con caché | Trabajo / riesgo |
|---|---|---|---|---|
| main | 376 | 4,16 s | 2,08 s | — |
| a · el Worker se crea con el mismo script (sin copia como texto) | 242 | 3,40 s | 2,13 s | bajo / bajo (comprobar `document.currentScript` en el artifact) |
| b · fuentes: español + Inter 400–600 | 356 | 4,09 s | 2,33 s | muy bajo / muy bajo |
| c · registro perezoso (no construir puzzles hasta usarlos) | 383 | 3,34 s | 1,55 s | medio / medio |
| **a + b + c** (un solo HTML: artifact, sin conexión) | **223** | **2,27 s** | 1,29 s | |
| + e2 · la portada no crea un contexto WebGL ni fuerza maquetación | 223 | 2,24 s | 1,54 s | muy bajo (ganancia dentro del ruido) |
| d · varios ficheros solo para Pages (con a + b + c) | 224 | 3,20 s | **0,71 s** | medio; frío peor (una ida y vuelta más), visitas siguientes mejor |
| e1 · a + b + c con brotli (otro alojamiento) | 194 | 2,02 s | 1,15 s | dejar Pages: no compensa |

## Recomendación (pendiente de decidir)
- **Ya**: a, luego c (con constructores perezosos en el registro, sin `Proxy`) y b. −153 KB y −1,9 s en la portada
  del móvil, sin cambiar la arquitectura (un único HTML para Pages y el artifact, sin conexión, tablas en el Worker).
- **Con la PWA**: build en varios ficheros para Pages (d, con hash en los nombres) que guarda el service worker; las
  visitas siguientes bajan a ~0,7 s y funciona sin conexión. Los trozos por puzzle (registro asíncrono) solo si la
  descarga vuelve a crecer mucho.
- **Descartado**: evaluación diferida del código por secciones dentro del HTML (parsear no es el problema; lo que
  costaba era ejecutar, y lo arregla c), terser (1–3 %), cambiar de alojamiento solo por brotli.
- Pendiente de investigar: **maquetar** la portada (~0,12 s ×1, ~0,6 s ×4) es lo siguiente que más pesa.

# Sesión: carga más rápida (27–28/11/2026) — Worker sin duplicar, registro perezoso, fuentes, e2

Lo que recomendó la investigación (arriba), hecho en main paso a paso, con un commit y una medición por paso
(`scripts/medir-carga.py`, versiones intercaladas: ver «Medir con la máquina cargada»). Cifras: ESTADO.md.

## a · La página y el Worker son el mismo script
- `src/app/entrada.js` es el punto de entrada de los dos. En la página, `document.currentScript.textContent` se lee
  al empezar (síncrono: después ya no vale) y es el código con el que `motor.js` crea el Worker desde un blob. En el
  Worker (`typeof document === 'undefined'`) se carga `worker.js`. Con `import()` y sin *code splitting*, esbuild
  deja cada lado en una función que solo se ejecuta si se llama: el Worker no ejecuta la interfaz y la página no
  ejecuta `worker.js`.
- Por qué funciona en todas partes: GitHub Pages, file:// y el artifact sirven el HTML con el script en línea (el
  artifact lo mete en un iframe con sandbox y otro origen; los blobs siguen valiendo). Si `currentScript` no está o
  es un `<script src>` (no es el caso de ningún build), `codigoWorker` es null y se calcula en el hilo principal,
  como sin Worker. Comprobado en Chromium con `scripts/comprobar-entornos.py` (los cuatro entornos).
- Test: el código de los solvers va una sola vez en el HTML y el Worker se crea con el mismo texto que el script.

## c · Registro perezoso (sin Proxy)
- `REGISTRO` son entradas con lo que necesitan la portada, los selectores y las precargas (id, nombre, categoría,
  coste del scramble, capacidades) y `crear()`, que hace `import()` del módulo del puzzle. Importar estático no
  basta: el código de nivel superior de los módulos (geometrías, tablas de piezas, la comprobación de los
  algoritmos de OLL/PLL…) se ejecutaría igual al cargar (medido en Node: ~170 ms con todo, 115 ms sin construir,
  33 ms solo con las fábricas). Por eso `cargarPuzzle` es asíncrona.
- Sin `Proxy` (lo pidió el prompt): `puzzleCargado(id)` da el puzzle ya construido y la app lo usa así después de
  `await cargarPuzzle(id)` en `seleccionar`; `servicio.js` (Worker o hilo principal) hace lo mismo con cada
  petición, y `atender` pasó a ser asíncrona.
- Carreras: `seleccionar` lleva un turno; si mientras se construía se eligió otro puzzle, la construcción se
  descarta (queda hecha para la próxima vez).
- Tests que cambiaron de forma (y siguen comprobando lo mismo):
  - Los que recorrían `PUZZLES` (lista de puzzles construidos) ahora usan `await todosLosPuzzles()` (los construye
    todos, en el mismo orden) o `cargarPuzzle(id)`; las aserciones no cambian.
  - En `app.test.mjs`, la interfaz arranca en una microtarea (por el `import()` de entrada.js): después de crear
    la ventana de jsdom se cede una vuelta (`trasArrancar`) antes de mirar el DOM. «Etiqueta del tipo de scramble» y
    «respuesta tardía» hacían clic en un chip y miraban el resultado en la misma vuelta; la primera vez que se elige
    un puzzle ahora hay que esperar a construirlo (microtareas), así que vacían las microtareas
    (`vaciarMicrotareas`, sin reloj) antes de mirar. Lo que comprueban («al momento», sin esperar al Worker) sigue
    igual: con el puzzle ya construido no hay ninguna espera.
  - Nuevos: importar el registro no construye nada; cada entrada dice lo mismo que su puzzle construido; cada
    puzzle se construye una vez; la portada no construye ningún puzzle (página y Workers, `op: 'construidos'`) y al
    entrar en el 3x3 solo se construye ese.
- Mismos scrambles y soluciones con la misma semilla: el orden de las peticiones al Worker no cambia y las huellas
  (`tests/huellas.json`) y las referencias de los solvers no se tocaron.

## c (ajuste) · Primer uso de un puzzle
- Medido (`scripts/medir-primer-uso.py`, de elegirlo a ver su scramble): con c tal cual, la primera vez la página
  construía el puzzle y SOLO ENTONCES pedía el scramble al Worker, que lo construía otra vez: el 3x3 con CPU ×4
  pasaba de 1,30 a 1,44 s y el 4x4 vendado de 0,28 a 0,41 s.
- Arreglo: si el puzzle no tiene bloques, el scramble se pide al Worker en cuanto se elige (la misma petición que
  haría `nuevoScramble`, que la encuentra en camino; mismo orden, mismos scrambles), y los dos lo construyen a la vez.
- Lo que no funcionó: pedir a los Workers un `op: 'construir'` aparte. Los ocupaba, y la petición del scramble, que
  esperaba en la cola del motor, solo se enviaba cuando el hilo principal quedaba libre, es decir, después de que
  la página acabara de construir: más lento (3x3 ×4: 1,57 s). Se quitó.
- Lo que queda: los puzzles rápidos (7x7, Megaminx, 4x4 vendado) tardan 30–50 ms más con CPU ×1 y hasta ~70 ms más
  con ×4 la primera vez (construirlos en la página, que antes se hacía al cargar). Por debajo de lo que se nota y muy por
  debajo de lo que se gana en la portada (~1 s con ×4). El 3x3 tarda lo mismo que en main.

## b · Fuentes
- Inventario de lo que se ve de verdad (`scripts/comprobar-fuentes.py inventario`, todas las pantallas): Inter 400,
  500 y 600 (la cursiva de 400 es sintética), Bricolage Grotesque 800 y JetBrains Mono 500 (y 400, que se dibuja con
  la única cara, la de 500). Bricolage y JetBrains ya eran un fichero de un peso.
- Caracteres: de todo Latin-1 a ASCII + el español en las dos cajas + los signos de la interfaz (lista en
  `scripts/fuentes.sh`).
- **Inter se deja con el eje de peso entero (100–900)**. Limitarlo a 400–600 (`fontTools.varLib.instancer`) la
  dejaba en 20 KB en vez de 29 KB, pero recalcula las variaciones con redondeo: el suavizado de algunas letras
  cambiaba (~150 píxeles por pantalla; a la vista, igual). Se pidió el mismo aspecto, y se comprobó píxel a píxel
  (`scripts/comprobar-fuentes.py comparar`, ver ESTADO), así que solo se recorta el juego de caracteres.

## e2 · La portada no comprueba WebGL ni lee la maquetación
- `st.webgl` se calcula la primera vez que se pregunta (al abrir un puzzle con vista 3D); el aviso «3D no
  disponible» solo se decide con un puzzle a la vista. `vigilarResolverFijo` deja que el `ResizeObserver` haga la
  primera medida (después de maquetar) en vez de leer `offsetHeight` al arrancar, que forzaba una maquetación.
- Test: en la portada no se llama a `getContext`; al abrir el 3x3 sí (y en jsdom, sin WebGL, sale el aviso). La
  espera hasta que el arranque termina es por condición (el motor sabe dónde calcula) y vaciando tareas, sin reloj.

## Medir con la máquina cargada
- Las primeras mediciones de la sesión salían más lentas que las de la investigación con el mismo HTML (4,9 frente
  a 4,2 s) porque el portátil tenía otras aplicaciones abiertas. `medir-carga.py` y `medir-primer-uso.py` aceptan
  varias versiones (`--dir … --etiqueta …`) y las miden intercaladas (una repetición de cada una por turno): las
  comparaciones son justas aunque el ruido cambie. Las tablas comparan cada paso con el anterior medido a la vez.
- Los scripts fallan si su servidor no arranca (un puerto ocupado por un servidor de otra medición servía otra
  versión sin avisar).


# Sesión: carga con caché de la portada + Super Floppy (15/12/2026)

## Carga con caché: varios ficheros solo en Pages
- **Por qué**: Chromium guarda el código ya compilado (code cache) de un script externo, pero no el de uno incrustado en
  el HTML; y una fuente en un fichero aparte se guarda decodificada y lista, mientras que en base64 dentro del CSS se
  vuelve a leer en cada visita. Medidas las tres opciones pedidas (tabla en ESTADO.md): solo fuentes aparte baja la
  caché a ~1,7 s; solo JS/CSS, a ~2,3 s; **las dos juntas, a ~0,95 s**, y además la portada en frío llega antes.
  Aplicada «las dos».
- **Hash en el nombre** (8 cifras del sha256 del contenido): el HTML siempre pide los ficheros de su versión. Pages da
  `max-age=600` a todo (no se puede cambiar): pasados 10 min el navegador revalida (304) y conserva el código compilado.
- **Worker**: con el script en un fichero, `document.currentScript.src` da su URL y el Worker se crea con ella (el mismo
  fichero, ya en caché); con el script incrustado, como antes, con un blob.
- **Sin service worker** (pedido). `dist/index.html` y `dist/artifact.html`, un solo fichero como siempre.
- **No resuelto**: el primer pintado en frío llega 0,4–0,75 s más tarde (la portada completa, antes). Probado el CSS
  dentro del HTML con JS y fuentes aparte: diferencias dentro del ruido. Se queda la versión más simple (todo aparte).

# Sesión «mantenimiento: pendientes pequeños» (22/12/2026): el CSS de Pages, dentro del HTML

- **Decisión**: en `dist/pages` el JavaScript y las fuentes siguen aparte; el CSS (~10 KB comprimido) vuelve al HTML
  (`VARIANTE_PAGES = 'js-fuentes'`). En su fichero, el navegador no pinta nada hasta recibir otra petición, que compite con el
  script y las fuentes precargadas.
- **Medido** (`medir-carga.py`, medianas intercaladas; 7 repeticiones en Fast 3G ×4, 5 en Fast 3G ×1, 3 en Slow 3G; ms):

| Condición | Primer pintado en frío | Portada en frío | Primer pintado, caché | Portada, caché |
|---|---|---|---|---|
| Fast 3G, CPU ×4 | 1948 → **1384** | 2870 → 2807 | 432 → 348 | 503 → 528 |
| Fast 3G, CPU ×1 | 1572 → **824** | 2683 → 2646 | 96 → 88 | 90 → 86 |
| Slow 3G, CPU ×4 | 5568 → **2372** | 9609 → 9443 | 376 → 452 | 556 → 678 |
| Slow 3G, CPU ×1 | 5156 → **2288** | 9473 → 9263 | 108 → 92 | 82 → 92 |

- El primer pintado en frío mejora sin solape: en Fast 3G ×4, 1888–2416 antes y 1280–1492 después. Las diferencias con caché
  van en los dos sentidos y son del tamaño del ruido (con 3 repeticiones, Slow 3G ×4 no permite afinar más).
- El HTML único, en la misma tanda (Fast 3G ×4): 1012 de primer pintado y 2392 de portada en frío, 1206 con caché. Quedan
  ~0,37 s de diferencia en frío, a cambio de la caché.
- **Corrige** lo anotado el 15/12 («diferencias dentro del ruido»): entonces se midió con otra versión; ahora es clara.
- **Probado y descartado**: además, precargar el script con `fetchpriority="low"` (1348 de primer pintado: dentro del ruido).
- **Test**: `tests/build.test.mjs` construye en una carpeta temporal (`SALIDA`) y exige el CSS dentro y lo demás con su hash.

# Sesión «publicar el Clover con jumbling» (23/12/2026): se retira el artifact de claude.ai

- **Decisión** (pedida por Óscar): `scripts/build.mjs` ya no escribe `dist/artifact.html`, el fichero sale del repositorio y ninguna
  sesión vuelve a publicarlo.
- **Por qué**: era una copia de la web que no aportaba nada. GitHub Pages se publica sola en cada push, y `dist/index.html` ya cubre
  el uso sin conexión; el artifact había que republicarlo a mano y se quedaba atrás cuando faltaba la herramienta.
- **Lo que no cambia**: `dist/index.html` y `dist/pages/` salen idénticos byte a byte (comparados antes y después).
- **`comprobar-entornos.py`** pierde el entorno del iframe con sandbox; quedan Pages, file:// y sin Worker. `PUERTO` permite lanzar
  varias partes a la vez.
- Las menciones de decisiones anteriores se quedan como estaban. Los «artifacts» de GitHub Actions son otra cosa y siguen igual.
- El artifact ya publicado en claude.ai lo borra Óscar.
