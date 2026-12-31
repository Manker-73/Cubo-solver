<!-- índice: Decisiones: interfaz, vista 3D y diseño -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Interfaz, WebGL, rediseño, Tailwind, colores personalizados, secciones. Texto movido sin cambios, en orden cronológico.

# Decisiones tomadas sin consultar (noche 1)

## Interfaz
- Al pintar se elige un color de la paleta y se toca la pegatina. Los centros del 3x3 también se pueden pintar (se usan para la orientación).
- La reproducción de la solución se hace sobre la vista del editor.

# Noche 7: vista 3D

## Sin three.js: un dibujo WebGL propio (~350 líneas)
- three.js tiene licencia MIT (se podría empaquetar), pero aquí no hace falta: todos los puzzles son polígonos planos de colores lisos, sin texturas ni modelos. Con un solo shader (WebGL 1) y dos matrices uniformes para las capas que giran, la vista entera ocupa ~23 KB en el HTML (la app pasa de 320 a 345 KB); three.js, incluso sin lo que no se usa, serían varios cientos de KB. Tampoco hay que vigilar versiones ni cambios de su API. Funciona igual sin conexión: no se carga nada de fuera (las fuentes de Google que ya había son opcionales; sin conexión se usan las del sistema).
- **WebGL 1**, no 2: lo tiene cualquier móvil; no hace falta nada de WebGL 2.
- Se dibuja **solo cuando algo cambia** (animación, arrastre, estado nuevo), no en un bucle continuo: en el móvil no gasta batería con el puzzle quieto.
- **Si no hay WebGL** (o se pierde el contexto): los botones 2D/3D se ocultan, aparece "3D no disponible…" y todo va en 2D (la prueba de humo con jsdom, que no tiene WebGL, lo comprueba).

## La geometría la da cada puzzle; la vista es genérica
- Dos métodos nuevos en la interfaz común: `vista3D(estado)` (pegatinas como polígonos 3D, con su normal, su pieza y el índice que entiende el editor) y `giro3D(estado, mov)` (partes que giran: eje, ángulo, pegatinas). Detalles en ARQUITECTURA.md.
- La animación gira las pegatinas del estado de antes y, al acabar, la vista pasa a mostrar el estado siguiente del modelo. Para que eso no se note, la regla de la interfaz es que **girar del todo las pegatinas de `giro3D` dé exactamente `vista3D` del estado siguiente** (posiciones y colores). Lo comprueba un test para todos los movimientos de todos los puzzles; si el sentido de un giro estuviera al revés, o faltara una pegatina, el test falla (lo probé a propósito).
- Cubos, Pyraminx, Skewb y Megaminx usan **la misma geometría con la que ya se calculaban las permutaciones** (posiciones de las pegatinas del NxN; caras + planos de corte del motor geométrico). Así la vista 3D no puede contradecir al modelo: no hay una segunda descripción a mano.
- **Square-1**: la forma cambia con el estado, así que su `vista3D` construye la geometría en cada estado. Las casillas de 30° están en el mismo sitio que en el dibujo 2D (el frente en el ángulo de casilla 15°) en las dos capas, y "/" es un giro de 180° alrededor del eje horizontal perpendicular al corte: con eso, la casilla k de arriba va a la 5−k de abajo, que es justo lo que hace el modelo (lo comprueba el test en cientos de "/" desde formas de todo tipo). La capa del medio tiene el corte según 12c1 (la superficie pequeña a la izquierda del frente) y su mitad derecha aparece volteada cuando `medio = 1`. Las piezas no son "cuñas dentro de un cubo": cada pieza conserva su forma, así que en las formas que no son cubo sobresalen, como en el puzzle real.
- **Piezas para resaltar**: en los puzzles de geometría fija, una pieza = las pegatinas que están al mismo lado de todos los planos de corte (sale sola: 26 piezas en el 3x3, 62 en el Megaminx, 218 en el 7x7…); en el Square-1, las piezas de su estado. Modos: **brillo** (el resto se oscurece y pierde color) y **transparencia** (el resto casi transparente, dibujado en una segunda pasada sin escribir profundidad).

## Megaminx: el scramble animado acaba en la orientación de referencia
- Los movimientos Pochmann giran casi todo el puzzle; se animan tal cual (`R++` = todo menos la capa L, 144° alrededor del eje de DBR). Al acabar el último, el **puzzle entero gira** (animado) hasta la orientación de referencia, y así coincide con la vista previa fija (blanco arriba, verde oscuro delante) y con la nota de cómo sujetarlo. `reorientar3D` da ese giro: se buscan las 60 rotaciones como matrices (cierre de dos generadores) con su eje y ángulo, y se elige la que deja los centros en su sitio (la misma que usa `estadoVistaScramble`; un test comprueba que llevan al mismo estado).
- Pensé en animar el scramble ya en la orientación de referencia (allí `R++` equivale a `L2`, `D++` a `U2`), pero se vería girar otra cara distinta de la que gira la mano: confunde más.
- Durante la solución, en 3D también salen las **letras de las caras** sobre sus centros (como en 2D), en HTML encima del lienzo, y solo las de las caras que miran hacia ti.

## Interfaz
- **Vista previa**: en 3D por defecto, con su propio reproductor (⇤ resuelto, ‹ ›, ▶, ⇥, velocidad). Empieza en el scramble ya aplicado, como antes. En 2D el reproductor también funciona (sin animación).
- **Editor**: sigue en la red 2D para pintar (es lo más cómodo para ver todas las caras a la vez); al aparecer una solución pasa a 3D. Los dos se recuerdan por separado (`localStorage`): si quitas el 3D durante una solución, la siguiente también saldrá en 2D. Con el editor en 3D se puede **pintar tocando el modelo** (también con las herramientas: rellenar cara, mover piezas del Square-1 —la primera pieza tocada se resalta—, voltear la capa del medio). Tocar sin arrastrar pinta; arrastrar más de 5 px gira.
- La velocidad (×1…×8) es la misma para el scramble y la solución: un giro dura 420 ms / velocidad, con 70 ms / velocidad de pausa entre giros. Paso atrás = el giro al revés, animado. Si se pulsa › varias veces seguidas, cada animación pendiente se acaba al momento para no ir por detrás.
- Al girar el puzzle con el dedo, la página no hace scroll sobre el lienzo (`touch-action: none`); fuera de él, sí.
- `window.cuboSolver` da acceso a las vistas 3D (para el modo aprender de la noche siguiente y para las comprobaciones en Chromium).

## Comprobación en Chromium
- `scripts/comprobar-3d.py` (Python + Playwright; no es parte de `npm test` porque necesita Chrome): cuatro configuraciones (escritorio 1280 px y móvil 390 px con pantalla ×3 y táctil; tema claro y oscuro) × diez puzzles: scramble animado, cargar, resolver, solución animada hasta el final a ×8, paso atrás y adelante, resaltar una pieza, pintar tocando el modelo. Mide los FPS de las animaciones y guarda capturas en `docs/capturas/`.
- Aquí Chrome dibuja WebGL por software (SwiftShader, 2 núcleos, sin GPU), así que es un caso más lento que un móvil real.

# Corrección (noche 7): cambio de puzzle y scrambles precargados

## El problema
`seleccionar` cambiaba el panel de resolver al momento, pero el scramble se pedía después de `asegurarTablas()`: con un puzzle de tablas grandes (7x7: ~8 s), el panel del scramble seguía enseñando el puzzle anterior (y la etiqueta ya decía la del nuevo). Además, mientras había algo en marcha (`st.ocupado`), los clics en otro puzzle se ignoraban.

## Decisiones
- **El scramble no espera a las tablas del solver.** Los scrambles de 4x4–7x7 y Megaminx no necesitan tablas; los de estado aleatorio generan las suyas dentro de `generarScramble` (0,1–1,2 s la primera vez). Las del solver se piden después, en el Worker principal.
- **Dos Workers** (principal y de fondo) en vez de uno con prioridades: un Worker no se puede interrumpir, así que con uno solo una precarga en marcha (hasta ~1 s) retrasaría lo que pide el usuario, y las tablas del 7x7 (~8 s) retrasarían cualquier scramble. Las tablas de los scrambles de estado aleatorio pueden acabar en los dos Workers (unos pocos MB más); las del solver solo en el principal.
- **Cola en el hilo principal, una tarea por Worker**: así una petición del usuario solo puede esperar a la tarea que ya está en marcha, nunca a una cola de precargas.
- **Orden de las precargas**: por `costeScramble` (medido aquí: 0 en 4x4–7x7 y Megaminx, Skewb ~100 ms, Pyraminx ~230, 2x2 ~280, 3x3 ~800, Square-1 ~1.200).
- **Móvil**: lo que pedía la tarea ("no precargar las tablas grandes del 6x6/7x7") se cumple siempre, también en el ordenador: las precargas son solo scrambles, y los del 6x6/7x7 no necesitan tablas. Además, en el móvil no se precargan los scrambles de más de 500 ms (Square-1, 3x3) hasta que el usuario elige ese puzzle.
- **Sin Worker** (hilo principal) solo se precargan los que no necesitan tablas, para no bloquear la página sin que el usuario lo pida.
- **Respuesta obsoleta de un scramble**: no se muestra, pero se guarda como precargada (si ese puzzle no tenía ya una). Las de "Resolver" obsoletas se descartan (`st.sel`), aunque se haya vuelto al mismo puzzle: el editor ya no es el mismo.
- **"Nuevo scramble" mientras se genera otro del mismo puzzle**: no se pide otro; se espera al que está en camino.
- **Textos**: descripciones del panel "Resolver" con los métodos actuales (4x4 en tres fases sin paridades, 5x5–7x7 con centros por búsqueda y aristas con macros, Square-1 en dos fases, Megaminx con longitudes y tiempos) y avisos de tablas ("Generando las tablas de la reducción del 4x4…", "…de centros y las macros de aristas del 5x5…" en vez de "Preparando los conmutadores").


# Noche 9: primer "Resolver", modo aprender en más puzzles y números de las OLL

## Corrección: el primer "Resolver" tras cargar la página no hacía nada
- **Causa (reproducida en Chromium real con la caché vacía, clic en *Resolver* nada más cargar)**: el puzzle inicial se elegía en `motor.listo.then(() => seleccionar(inicial))`, es decir, cuando los dos Workers respondían al ping. Eso tarda ~1 s en Chromium de escritorio y ~1,6 s con la CPU a ×4 (más en un móvil de verdad). Durante ese tiempo la página ya se veía con los botones activos, pero `st.p` era `null`: el clic en *Resolver* llamaba a `resolver()`, que hacía `puedeResolver(null)` y lanzaba un `TypeError` dentro de una promesa (en la consola, "Cannot read properties of null (reading 'capacidades')"); en pantalla, nada. El segundo clic, ya con el puzzle elegido, funcionaba. Con *Cargar scramble* pasaba lo mismo.
- **Corrección**:
  - El puzzle inicial se elige al momento, sin esperar al ping: las peticiones esperan en la cola del motor (el ping va primero a cada Worker) y, si un Worker no arranca, lo pendiente se rehace en el otro o en el hilo principal, como antes. Las precargas de los demás puzzles sí esperan a `motor.listo` (sin Worker solo se precargan las baratas, y hasta el ping no se sabe).
  - *Resetear*, *Cargar*, *Resolver*, *Nuevo scramble* y *Copiar* empiezan desactivados en el HTML (entre que se pinta la página y se ejecuta el script no hacen nada, y ahora se ve).
  - `resolver()` ya no puede perder un clic: sin puzzle, ocupado o sin solucionador dice por qué; todo lo demás va dentro del `try`.
  - Si las tablas no están, el clic espera a ellas con el mensaje **"Generando tablas… X s · la solución aparecerá al terminar."** (el tiempo cuenta desde que empezaron a generarse) y la solución aparece sola al terminar. `asegurarTablas` se comparte: un único aviso con su reloj aunque se llame desde la selección y desde *Resolver* (antes, dos relojes escribían en el mismo aviso).
- **Tests** (`tests/app.test.mjs`, Worker simulado con el ping a 1,5 s y las tablas a 1,2 s): un solo clic nada más cargar → "Generando tablas… X s" → "ya está resuelto", una sola petición de tablas y de resolver; y con un scramble cargado mientras se generan las tablas. Con el código antiguo fallan los dos (el segundo con el mismo `TypeError`).

## Noche 11: rediseño visual (portada, secciones, tema oscuro)

### Navegación y secciones
- **Hash, no rutas**: la app sigue siendo un único HTML que se abre con doble clic (`file://`) y en GitHub Pages; con `#/…` no hace falta servidor ni reescrituras. Rutas: `#/` portada, `#/como-funciona` (portada con el foco en esa parte), `#/wca` y `#/wca/<id>`, `#/bandaged` y `#/bandaged?bloqueos=…`.
- **Una sola lista** (`src/app/secciones.js`, `SECCIONES`): id, nombre, descripción, estado `disponible` | `bloqueada`. La portada pinta una tarjeta por sección; desbloquear una es cambiar su `estado` (y, si trae herramienta nueva, decir en `main.js` qué muestra). Las bloqueadas son `<li>` sin enlace ni botón (no se enfocan) y por URL redirigen a la portada (`history.replaceState`, sin dejar la ruta mala en el historial).
- **Una sola herramienta en el DOM**: WCA Puzzles y Bandaged Cubes usan los mismos paneles (scramble, resolver) con los mismos ids; cambia qué se muestra: en WCA el selector de puzzles y sin bloques; en Bandaged, el 3x3 fijo, sin selector y con «Tus bloques» primero (CSS `order`). Duplicar el DOM habría duplicado también `main.js` y los tests. Consecuencia: **el 3x3 de WCA Puzzles es siempre el normal** aunque haya bloques aplicados en Bandaged Cubes (`puzzleActivo` solo envuelve con `puzzleConBloqueos` en esa sección); los bloques se conservan al volver.
- **La herramienta arranca al entrar**: en la portada no se elige puzzle ni se generan tablas (antes, al cargar la página, se generaban las del 3x3). Al entrar en una sección el puzzle se elige al momento, como desde la noche 9 (el arreglo del primer «Resolver» sigue igual: los tests lo comprueban en `#/wca`).
- **Enlaces antiguos**: `#bloqueos=…`, `#firma=…`, `?bloqueos=…` y `?firma=…` abren Bandaged Cubes con esa configuración y la URL pasa a `#/bandaged?…` (sin `?firma` en la búsqueda). Busqué otros enlaces que la app genere o lea: no hay más (el único `location` era el de los bloqueos; el puzzle elegido va en `localStorage`, no en la URL). «Copiar enlace» genera ahora `#/bandaged?bloqueos=…`, y la URL de Bandaged Cubes refleja siempre los bloques aplicados (recargar o compartir la barra de direcciones los conserva).
- Elegir un puzzle en WCA Puzzles cambia la URL con `replaceState` (no llena el historial de «atrás» con cada chip); entrar en una sección sí añade una entrada.
- El **FTO** aparece como chip bloqueado «FTO · pronto» (`<span class="chip-pronto">`, no es botón) a partir de `PUZZLES_PRONTO` del registro. `#/wca/fto` deja el puzzle actual. El registro tiene ahora `categoria` (`'wca'`) en cada puzzle; lo añade `src/puzzles/index.js`, no los módulos (la interfaz común no cambia).

### Tema
- **Oscuro por defecto aunque el sistema esté en claro** (pedido): ya no se mira `prefers-color-scheme`. Las variables de `:root` son las oscuras; `:root[data-theme="light"]` las claras. La elección va a `localStorage` (`cubo-solver:tema`) dentro de try/catch: si el navegador no deja, el tema dura la página. En `dist/index.html` un script de una línea en `<head>` aplica el claro antes de pintar (sin parpadeo); en el artifact lo aplica `main.js` al arrancar.
- Colores exactos de la propuesta D. El resto (error, ok, lienzo, aviso) los elegí yo y los comprueba el test de contraste: **todos los pares texto/fondo ≥ 4,5:1** en los dos temas (los más justos, en claro: verde de «ok» sobre su fondo 4,71:1 y `--tenue` sobre el lienzo 5,02:1).
- **Lienzo y contornos**: el cuerpo de las piezas es negro (`#1b1b1f` / `#111` en los dibujos de los puzzles, que no se tocan), así que en oscuro un fondo casi negro lo borraba. El lienzo oscuro es `#1d2230` y, solo en oscuro, la vista 2D y el lienzo 3D llevan un contorno claro muy fino (`filter: drop-shadow` con `--contorno`). Los colores de las pegatinas no cambian.
- El botón: en escritorio icono + «Modo claro»/«Modo oscuro» (lo que hará); en el móvil solo el icono, 44×44, con `aria-label` «Cambiar a modo …».

### Fuentes (decidido con números)
| Opción | `dist/index.html` | gzip |
|---|---|---|
| Antes (Archivo/IBM Plex de Google Fonts por red, opcional) | 605,7 KB | 223,9 KB |
| Pilas del sistema (sin incrustar) | 625,3 KB | 228,8 KB |
| **Subconjuntos woff2 incrustados (elegida)** | **703,7 KB** | **289,8 KB** |

- Incrustadas: Inter variable (35,2 KB), Bricolage Grotesque 800 (17,0 KB), JetBrains Mono 500 (7,7 KB) = 59,9 KB en woff2, **78,5 KB en base64** (+12,9 % del HTML; +61 KB comprimido, porque el base64 de un woff2 ya comprimido no se comprime más). Subconjunto: ASCII, Latin-1 (tildes, ñ, ¿¡, ·, ×), rayas, comillas, «…», la prima y las flechas de los reproductores (`scripts/fuentes.sh`, con fonttools, a partir de los paquetes de Fontsource; licencias OFL en `src/app/fuentes/LICENCIAS.txt`).
- Por qué: el diseño D se apoya en la tipografía (titular de 64 px en Bricolage, notación en JetBrains Mono); con las pilas del sistema la portada se veía genérica y la notación cambiaba de ancho entre sistemas. 78 KB son ~1/8 del HTML, que ya pesa por las tablas y los solvers, y la app sigue sin **ninguna petición de red** (antes pedía Google Fonts; sin conexión caía a las del sistema). Inter variable (35 KB) sale más barata que tres estáticas (400/500/600: 48,7 KB).
- `font-display: swap` y pilas de respaldo en las tres variables por si una fuente no carga. Comprobado en Chromium con toda la red bloqueada: las tres fuentes `loaded` y ninguna petición.
- Nota: Inter dibuja «2x2» como «2×2» (alternativa contextual de la fuente); el texto sigue siendo «2x2».

### Accesibilidad
- Objetivos táctiles ≥ 44 px en todo lo interactivo visible (botones, chips, conmutadores 2D/3D, colores de la paleta, selects, desplegables, enlaces de la cabecera); lo mide `scripts/comprobar-diseno.py`. Foco visible global (`:focus-visible`, contorno de acento) y enlace «Saltar al contenido». Al navegar a una sección el foco va a su título.
- Botones deshabilitados: antes `opacity: .45` (texto por debajo de 4,5:1); ahora borde discontinuo y texto `--tenue`, que sí pasa.
- **No hecho**: los movimientos de la solución (`#movs li`) y los pasos de la explicación del modo aprender siguen siendo `<li>` con clic, no botones (cambiarlos afecta a muchos tests; se pueden usar igual con los botones del reproductor).

### Qué cambió en los selectores (DOM) y en los tests
- Ids de la herramienta: **ninguno cambia**. Nuevos: `app`, `contenido`, `portada`, `secciones-disponibles`, `secciones-bloqueadas`, `como-funciona`, `herramienta`, `t-seccion`, `intro-seccion`, `tema`, `tema-texto`. `#selector` ahora está dentro de la cabecera de la sección (oculto en Bandaged). El título del panel de bloques pasa de «Bloqueos» a «Tus bloques» (el id `t-bloqueos` sigue).
- La clase `herramienta` ya existía (herramientas del editor: «Mover», «Rellenar cara»…): el contenedor de las secciones se llama `seccion-herramienta`. Lo vi en la primera captura (la cabecera de la sección salía con el borde y la altura de 44 px de un botón de herramienta).
- `tests/app.test.mjs`: `abrir()` abre `#/wca` (antes `/`: ahora es la portada) y admite `esperarHerramienta: false` para la portada; `abrirSinEsperar()` (primer «Resolver») también `#/wca`; las pruebas de bloqueos abren `#/bandaged` y, en vez de pulsar el chip del 3x3, esperan a que la sección esté lista y comprueban que no hay selector. La de enlaces antiguos comprueba además la sección, la URL nueva y que el 3x3 de WCA no tiene bloques (y prueba también `?bloqueos=`, `#firma=` y el enlace nuevo). Ninguna comprobación se quita.
- `scripts/comprobar-*.py`: la URL de los de WCA es `…index.html#/wca`; `comprobar-bloqueos.py` abre `#/bandaged` y, en vez del clic en el chip del 3x3, comprueba que no hay selector.

### Lo que no funcionó / descartado
- `window.scrollTo` al cambiar de sección: jsdom no lo implementa y llenaba la salida de los tests de avisos; se usa `scrollingElement.scrollTop = 0`.
- Tarjetas con `auto-fill` (como el lienzo de diseño): en 1200 px dejaban una tercera columna vacía junto a las dos secciones disponibles; `auto-fit` las estira.

# Sesión: colores personalizados por puzzle (09/12/2026)

- **Solo presentación**: los estados siguen guardando índices de la paleta de cada puzzle. Los colores propios se
  aplican al dibujar (`opciones.paleta` en `renderizar`, `miniatura` y `leyendaNotacion`; la paleta de la escena 3D) y
  al mostrar textos (un renombrador). Así no se toca ni la orientación WCA, ni los scrambles, ni los solvers, ni la
  validación, y no hay que migrar nada guardado. Descartado: cambiar `p.paleta` del puzzle (lo comparten el Worker,
  los validadores y las huellas).
- **Renombrador en una pasada** (`crearRenombrador`): una sola expresión regular con todas las formas (blanco, blanca,
  blancos, blancas) de los nombres que cambian, de la más larga a la más corta y sin letras alrededor. Una pasada
  permite intercambiar nombres (blanco ↔ amarillo) sin pisarse. El género de los nombres que no lo marcan («verde»)
  sale de la palabra anterior (lista corta de femeninas del vocabulario de la app: cara, pieza, arista…). Descartado:
  reescribir los guiones con marcadores de color (mucho cambio en `src/aprender/` y en cada puzzle para el mismo resultado).
- **Guardado por id del puzzle** (`cubo-solver:colores:<id>`, `{ v: 1, colores: [{ hex?, nombre? } | null] }`), solo
  lo que difiere del estándar. Los vendados comparten el id de su puzzle base: es el mismo puzzle físico.
  localStorage siempre en try/catch; si no se puede, los cambios quedan en memoria hasta recargar y el panel lo dice.
- **Aviso de parecidos**: distancia CIE76 en Lab, umbral ΔE < 12 («casi igual»; 0 = «el mismo color»). Con la paleta
  estándar de todos los puzzles registrados no salta (comprobado, también en el Megaminx de 12 colores). Solo avisa (no impide): puede haber puzzles físicos así a propósito.
- **Hoja desde abajo** con 16 colores sugeridos (incluye negro, dorado, plateado y crema, los que más se ven en puzzles
  reales) y el selector del sistema como «Otro»; objetivos de 44–52 px, en la zona del pulgar.
- **Shape mods**: la paleta tiene un solo color, el material; el dibujo lo sombrea por cara, igual que antes con el gris.

# Sesión: portada nueva con el diseño de la landing de la misión 5 (14/12/2026)
Fuente: la landing de Cubo Solver de la misión 5 (repositorio `Manker-73/misiones_web`, commit 9056b22, carpeta
`mision5`: `index.html`, `src/style.css`, `src/main.js` y el README con su sistema de diseño). Cómo está hecho:
ARQUITECTURA.md («Interfaz: portada, cabecera y pie con Tailwind»).

## Tailwind CSS v4 en compilación
- `tailwindcss`, `@tailwindcss/node` y `@tailwindcss/oxide` (4.3.5) como `devDependencies`. `scripts/construir.mjs`
  (`construirTailwind`) compila `src/app/tailwind.css` con las clases que el escáner de Tailwind encuentra en los
  ficheros de sus `@source` (la plantilla y `src/app/portada.js`) y lo minimiza; `build.mjs` lo incrusta en un
  `<style>` después de `estilos.css` (marcador `/*TAILWIND*/`). Nada de Tailwind llega al navegador salvo ese CSS.
  Se usa la API de Node en vez de la CLI: sin procesos aparte y sin ficheros intermedios.
- **Sin preflight**: solo `theme.css` y `utilities.css`, y un reinicio mínimo dentro de `.tw` (márgenes de títulos y
  listas, enlaces y botones heredan) con especificidad de elemento (`:where(.tw) a`).
- **Utilidades sin capa** (`@import "tailwindcss/utilities.css"` sin `layer(...)`). `estilos.css` no usa capas, y
  cualquier regla sin capa gana a cualquiera con capa: con las utilidades en `@layer utilities`, `a { color }` de
  `estilos.css` le ganaba a `text-cube-white` en un enlace. Sin capa, gana la más específica, como siempre. Las
  variables del tema sí van en `@layer theme` (no chocan con nada).
- **Tema**: `@custom-variant dark (&:where(:root:not([data-theme="light"]) *))`: el oscuro sigue siendo el de por
  defecto (sin `data-theme`, como en el artifact antes de arrancar `main.js`) y el claro, el mismo `data-theme="light"`
  y la misma clave `cubo-solver:tema` de `tema.js`. La landing usaba la clase `.dark`; no se cambia el mecanismo de
  la app. Variante `portada:` para lo que solo pasa en la portada (la cabecera fija al bajar: en las herramientas,
  dos filas fijas en el móvil quitarían sitio al puzzle).
- **Tokens en un único `@theme static`**: neutros `ink-*` y `paper-*` y los seis `cube-*` en oklch (los de la
  landing, tal cual), fuentes, `leading-titular`, radios `pip`/`sticker`, `aspect-bar`, espaciado de sección,
  `container-app` (1200 px), la sombra azul y las animaciones. `static` para que se emitan todos como variables:
  `estilos.css` comparte las fuentes (`--f-texto: var(--font-texto)`, `--f-mono: var(--font-mono)`, mismos valores).
  Los colores de las herramientas (`--fondo`, `--acento`…) no se tocan: el resto de la app tenía que verse igual.
- Recortes de tamaño (el CSS de Tailwind pasó de 22,5 KB / 4,6 KB gzip a 17,8 KB / 4,1 KB): `backdrop-blur` de la
  cabecera → fondo al 95 % (traía 9 variables `--tw-backdrop-*` con su `@property`); `shadow-cube` → utilidad propia
  `sombra-cubo` (las `shadow-*` traen el sistema de sombras y anillos para una sombra fija); `hover:brightness-110` del
  botón azul → `hover:bg-acento-claro` (traía todo el sistema de filtros).

## Qué se tomó de la landing y qué se adaptó
- **Tal cual**: estructura (titular con el cubo y el scramble, «01 · Puzzles» con tarjetas, «02 · Funciones» en
  bloques alternos, «03 · Cómo funciona» en cuatro pasos con el borde de color, llamada final amarilla, pie), los
  tokens, las animaciones `fade-up` y `sticker-pop` con `stagger-*` y `motion-safe:` (con «reducir movimiento», nada
  se mueve), el menú compacto bajo la cabecera en el móvil y el escalonado mobile-first.
- **Tipografía**: Space Grotesk solo en títulos (700, un peso); el texto sigue en Inter (ya incrustada; la landing lo
  ponía todo en Space Grotesk 400/500, que serían otros dos ficheros) y la notación en JetBrains Mono 500, la única
  cara incrustada: los `font-semibold` en mono de la landing pasan a `font-medium` (si no, negrita sintética).
- **Datos reales en vez de texto escrito a mano**: las tarjetas salen de `SECCIONES` (nombre, `resumen` nuevo,
  estado) y del registro (nombres de los puzzles de cada categoría, sin construir ninguno); WCA con sus 11 (FTO
  incluido), Bandaged con 3x3/4x4/5x5 (`BANDAGED`), Shape Mods y Cuboids disponibles (en la landing, bloqueadas) con
  sus puzzles y «más pronto» si `PUZZLES_PRONTO` anuncia más, y Others bloqueada. El número de puzzles de cada
  tarjeta, contado. La etiqueta del titular son las secciones disponibles.
- **Enlaces**: rutas internas. La landing enlazaba anclas (`#puzzles`): en la app el hash es la ruta, así que
  `#puzzles` llevaba a la portada «redirigida». `#/como-funciona` ya existía (portada con esa parte arriba y el
  foco); se añaden **`#/puzzles` y `#/funciones`** con el mismo mecanismo (`ANCLAS_PORTADA` en `secciones.js`) para
  que la navegación de la cabecera funcione desde cualquier sección. «Ver la guía completa» (a `#/como-funciona`
  desde la propia sección «Cómo funciona») se quita: enlazaba a sí misma. Las tarjetas enlazan `#/wca`,
  `#/bandaged`… y la llamada final, `#/wca`; GitHub, el repositorio. Un clic en un enlace a la ruta en la que ya se
  está vuelve a aplicarla (si no, «Puzzles» no hacía nada tras bajar).
- **Funciones al día**: además de pintar, «Colocar piezas» y la comprobación de estados imposibles; el modo aprender
  en los puzzles que lo tienen (2x2–5x5, Pyraminx, Skewb, Square-1); y una fila «Y además»: tus propios bloques
  (Bandaged), tus colores, formas raras (shape mods y cuboides) y todo en el navegador, sin conexión.
- **Iconos**: el candado y la marca de «hecho» son SVG (la landing usaba 🔒 y ✓); el botón de tema, los SVG de sol y
  luna de siempre (la landing usaba ☀/☾).
- **Contraste** (≥ 4,5:1 en todo; lo comprueba `tests/diseno.test.mjs` leyendo el `@theme` en oklch, también los
  chips semitransparentes compuestos sobre su tarjeta): dos pares de la landing no llegaban. El azul del cubo como
  texto sobre `paper-100` (4,32:1, «02 · Funciones» en claro) → token nuevo `acento-claro` (oklch 50 % 0,19 260:
  5,37:1); y los números de «Cómo funciona» de color en oscuro (rojo 4,20, azul 3,70 sobre `ink-900`) → en el color
  del texto en los dos temas (el color lo pone el borde). Las tarjetas nuevas: Shape Mods en verde y Cuboids en rojo,
  con texto `ink-950` (rojo: 4,53:1; el blanco daba 4,03) y chips claros (`cube-white/40`), que suben el contraste
  (los oscuros de la landing lo bajaban sobre fondos con texto oscuro). La insignia «N puzzles» de WCA, con el mismo
  fondo oscuro que sus chips (la landing la ponía clara: blanco sobre azul aclarado, < 4,5).
- **Foco**: en `.tw` el contorno es del color del texto (el azul de acento de la app no se veía sobre la tarjeta
  azul). Objetivos ≥ 44 px (el botón de tema de la landing era de 36 px).
- **Se dejó fuera**: el pie «Misión 5 · Web Development I · U-tad» (era de la asignatura) → la nota de la notación y
  el modo de cálculo de siempre; el desenfoque de la cabecera (tamaño); el `scroll-behavior: smooth` global (cambiaría
  el desplazamiento de las herramientas: el suave se pide solo al ir a una parte de la portada, y no con «reducir
  movimiento»).

## El scramble del titular
Uno de 3x3 de 20 movimientos aleatorios generado al cargar con el generador de la app (`movimientosAleatorios`, el de
los scrambles de 4x4–7x7, sin redundancias) con `Math.random`: con `rngSeguro` gastaba números de
`crypto.getRandomValues` al cargar, y con la semilla de los tests (y de `comparar-secciones.py`) los scrambles de
verdad de las herramientas salían otros (lo vi en la primera comparación de capturas: todas distintas). No es el de la sección WCA (de estado aleatorio):
ese necesita construir el 3x3 y sus tablas de Kociemba, y la portada no construye nada. La cara del cubo de encima
es decorativa (la de la landing), no el resultado de ese scramble: calcularla pediría el modelo del 3x3.

## Space Grotesk; Bricolage se queda
- Space Grotesk 700, mismo subconjunto de caracteres que las demás (`scripts/fuentes.sh`): 12,8 → 7,3 KB woff2.
- Bricolage Grotesque **sigue**: los títulos de las herramientas (WCA Puzzles, Scramble, Resolver…) la usan y no se
  rediseñan esta sesión. Si se unifican con el estilo nuevo, se podrá quitar (−13,5 KB woff2).

## Cabecera, pie y ancho de las herramientas
La cabecera y el pie ocupan todo el ancho (como en la landing), así que `.app` ya no tiene el ancho máximo ni los
márgenes: los tiene `.seccion-herramienta` (mismos 1200 px y los mismos márgenes laterales) y la portada, la cabecera
y el pie usan la utilidad `contenedor`, con los mismos valores, para quedar alineados. Comprobado píxel a píxel que el
contenido de cada herramienta no cambia (`scripts/comparar-secciones.py`).

## Tests cambiados (sin quitar comprobaciones)
- `app.test.mjs`: el titular es «Mezcla. Resuelve. Aprende.»; el nombre de cada tarjeta se busca en su `article` (el
  enlace ya no es la tarjeta entera, sino «Abrir …» dentro de ella, como en la landing); «Más en camino» (antes, una
  tarjeta aparte que no cabía en la rejilla de la landing) se comprueba en la introducción de «01 · Puzzles».

## Carga: `content-visibility` en la portada
Medido con `medir-carga.py` y trazas de Chromium (CPU ×4): la portada en frío con Fast 3G ×4 queda +0,12–0,21 s
(pedido: ~0,2), pero con caché +0,4–0,6 s. Ya no hay script antes de la primera maquetación: el navegador maqueta la
portada entera (316 objetos) antes de ejecutar `main.js`, y esa maquetación decodifica las fuentes de la primera
pantalla (Inter, Space Grotesk y JetBrains Mono): 606 ms frente a 273. Se probó:
- quitar cada fuente: −20 a −160 ms, dentro del ruido; quitar todas, ~−120 a −450 según la tanda;
- quitar las animaciones: −100 a −240 ms en las trazas, pero casi nada en `medir-carga.py`. Se quedan (pedidas, y
  con «reducir movimiento» no corren);
- **`content-visibility: auto`** (utilidad `diferido`, altura estimada `auto 900px`) en «01 · Puzzles», «02 ·
  Funciones», «03 · Cómo funciona» y la llamada final: la primera maquetación baja a ~350 ms. **Se queda**. Las anclas
  siguen cayendo bajo la cabecera (`comprobar-diseno.py`), y el contenido sigue en el árbol de accesibilidad y en la
  búsqueda de la página.
Lo que falta con caché queda anotado en ESTADO.md; no se quitó nada de la landing para llegar.


# Sesión: herramientas con el estilo de la portada nueva (14–15/12/2026)

## Un solo juego de tokens
- La paleta (ink/paper, los seis `cube-*`, `acento-claro` y unos tonos de estado nuevos: `azul-noche/niebla`,
  `rojo-claro/oscuro/noche/niebla`, `verde-oscuro/noche/niebla`, `ambar`, todos en oklch) y los **colores con
  significado** de las herramientas (`fondo`, `superficie`, `realce`, `linea`, `borde`, `tinta`, `tenue`, `acento`,
  `acento-tinta`, `acento-hover`, `acento-texto`, `acento-suave`, `error(-suave)`, `ok(-suave)`, `aviso`, `lienzo`,
  `raya-1/2`) están en el mismo `@theme static` de `tailwind.css`. Cada color con significado es `var()` de uno de la
  paleta (el tema oscuro, por defecto); el bloque `:root[data-theme="light"]` de debajo del `@theme` solo elige otros.
  Así ningún color se escribe dos veces, Tailwind tiene `bg-superficie`, `text-tenue`… que ya cambian con el tema (las
  herramientas no necesitan `dark:`) y `estilos.css` usa las mismas variables (`var(--color-fondo)`). Se descartó
  `@theme inline` con variables propias por tema (dos juegos de nombres para lo mismo).
- Valores pedidos (propuesta 2): fondo ink-950 / paper-50, paneles ink-900 / paper-100. El acento de texto es el de la
  portada: amarillo del cubo en oscuro, `acento-claro` en claro; los botones principales, el azul del cubo con texto
  blanco. `tenue`: ink-400 / ink-700 (ink-600 o ink-500 en claro no llegan a 4,5 sobre `realce`/`lienzo`).
- El test de contraste (`tests/diseno.test.mjs`) ya no lee hexadecimales de `estilos.css`: resuelve cada color con
  significado en los dos temas desde el `@theme` y comprueba los pares (más pares que antes: `realce`, `acento-hover`,
  textos sobre `error-suave`/`ok-suave`, mensajes de «Colocar piezas» sobre su panel). Test nuevo: `estilos.css` no
  define colores (solo `--contorno` y el fondo de las etiquetas 3D, transparencias que no son de la paleta). Sabotaje:
  `tenue` claro = ink-500 → falla con 7 pares (3,34–4,30:1).
- `theme-color` y el favicon pasan a ink-950 y amarillo; `tema.js` pone ink-950 / paper-50 en la barra del navegador.

## Space Grotesk en todos los títulos; fuera Bricolage
Los títulos de las herramientas (WCA Puzzles, Scramble, Resolver, Tus bloques, «Colocar piezas», «Colores», el modo
aprender, «Próximamente») pasan de Bricolage Grotesque 800 a Space Grotesk 700, la de la portada. Bricolage se quita
del build, de `scripts/fuentes.sh` y de las licencias (−13,5 KB woff2). `comprobar-diseno.py` comprueba ahora que
Bricolage NO está.

## Componentes con Tailwind: `src/app/clases.js`
- **Utilidades en el HTML** (lo pedido: «migrar a Tailwind lo que se rediseñe»), no `@apply` ni `@utility` con los
  estilos de antes: los componentes que crea el código son cadenas enteras en `clases.js` (y la plantilla copia las
  mismas, comprobado por un test). Las que dependen del estado: mapas de cadenas completas (`MENSAJE[tipo]`,
  `FASE[tono]`, `MOV[tono]`, `PASO_APRENDER`, `BLOQUE`, las filas de la hoja de colores, los botones de la bandeja) o
  variantes de atributo (`aria-pressed:`, `aria-checked:`, `disabled:`, `enabled:hover:`, `in-aria-pressed:` para el
  punto del chip elegido). Nada de clases construidas por partes.
- **Clases gancho**: cada cadena empieza por la clase de siempre (`boton principal`, `chip`, `mensaje error`, `fase
  f-centros actual`, `pieza-boton`, `color-muestra`…), sin estilos. El código, 70+ selectores de los tests y los
  scripts de Chromium las usan; cambiarlas por `data-*` habría sido tocar el funcionamiento.
- El color de cada fase de la solución estaba repartido en ~30 reglas (`.fase.f-cruz`, `.movs li.f-pll`…): ahora un
  mapa `tonoFase` (clave → tenue/acento/ok/aviso/error) y dos mapas de clases. Una diferencia pequeña: el subrayado
  ámbar de los movimientos de la fase «geometría» de los vendados se extiende a las demás fases ámbar (OLL y las del
  último paso de Ortega/Square-1), que antes iban sin color; así todas las fases tienen su marca.
- **Base nueva en `estilos.css`**: `[hidden] { display: none !important }` (las utilidades `flex`/`inline-flex`
  ganarían al `hidden` del navegador; antes había una regla `[hidden]` por componente y solo `dist/index.html` la tenía
  global, no el artifact) y `:where(button) { border: 0 solid; background: none; padding: 0; color: inherit }`
  (especificidad cero: los botones sin borde propio —2D/3D, «Copiar»— salían con el borde gris del navegador en la
  primera captura).
- Lo que se queda en `estilos.css` (7 KB de 30): la base, la maqueta de los paneles por sección (Bandaged, sticky), el
  texto del scramble y sus estados (`largo`, `generando`), el spinner de `cargando`, `desactivado`, los SVG de
  `render.js` (tamaño, contorno, resaltado) y el lienzo 3D, la flecha de los `<details>` y lo que se pone en `<html>`
  (`colocando`, `con-hoja`). Son estilos de cosas que no se escriben en HTML (SVG generado, pseudo-elementos) o
  estados que pone el código con una clase; pasarlos a variantes propias no ahorraba nada.
- `box-shadow` con valores arbitrarios se escribe como propiedad arbitraria (`[box-shadow:…]`) y no como
  `shadow-[…]`: las `shadow-*` traen el sistema de sombras y anillos de Tailwind (variables `--tw-*` con `@property`),
  que la sesión «portada nueva» ya evitó por tamaño.

## Etiqueta «WCA · 3x3»
`SECCIONES` gana `etiqueta` (WCA, Bandaged, Shape Mods, Cuboids) y `secciones.js` `etiquetaHerramienta(seccion,
puzzle)`. Encima del título, en mono y en el color de acento, como «01 · Puzzles» en la portada. Se pone al elegir el
puzzle con el nombre del registro (sin esperar a construirlo); en Bandaged, 3x3/4x4/5x5.

## Tamaño y carga
- HTML gzip −9,1 KB (Bricolage −13,5 KB de woff2; clases en el HTML y el JS +4,4 KB). Las clases repetidas de la
  plantilla comprimen bien; el CSS total baja de 11,1 a 9,8 KB gzip.
- Portada con caché (Fast 3G ×4): igual que antes de la sesión (1,63 → 1,67 s; otra tanda 1,72 → 1,64), no los
  1,2–1,4 s deseados. Quitar Bricolage no ayuda ahí: no se usaba en la portada (Chromium no decodifica una fuente
  incrustada que no se usa). Cota medida: sin ninguna fuente incrustada, 1,36 s. Se probó limitar el eje de Inter a
  400–600 (`fontTools.varLib.instancer`, 28,6 → 20,1 KB): −0,29 s en una tanda y nada en la siguiente, dentro del ruido
  (±0,15 s), y cambia el suavizado; **descartado**. Queda anotado en ESTADO.md como pendiente.

## Scripts de Chromium arreglados
- `comprobar-cuboides.py`, `comprobar-shapemods.py` y `comprobar-fto.py` miraban el texto de `a.tarjeta-seccion`,
  que desde la sesión «portada nueva» es solo «Abrir …»: ahora leen su `article` (como ya hacía `app.test.mjs`).
- `comprobar-primer-resolver.py`: con `wait_until='commit'` podía evaluar `getElementById('resolver').disabled` antes
  de que el botón estuviera en el DOM (TypeError, no reintenta): la condición tolera `null`.

# Sesión: botones de las secciones y nombres en español (18/12/2026)

## Qué cambia de nombre y qué no
- Solo lo visible: «Cuboides», «Otros», «Tutoriales» y «bandaged» en lugar de «vendado». Los ids internos (`cuboids`,
  `others`, `tutorials`), los nombres de ficheros, funciones y variables (`vendado.js`, `crear3x3Vendado`…) y los .md
  no cambian (lo pedía la sesión). La URL es visible, así que también cambia: `SECCIONES[i].ruta`.
- Gramática: «bandaged» va como adjetivo invariable en inglés: «cubo bandaged», «cubos bandaged», «3x3 bandaged».
  «Vendados» sustantivado pasa a «los bandaged» («consejos para los bandaged»).
- La cita de Jaap Scherphuis queda «bandaged cube», sin la traducción «(cubo vendado)».

## Rutas antiguas
- Se leen en `leerRuta` (con `rutaAntigua: true`) y `aplicarRuta` reescribe la URL con `replaceState` (no deja la
  antigua en el historial). Se guardan subruta y parámetros (`?caso=`, `?aprender=`…): lo que haya detrás del nombre
  de la sección no cambia. Los enlaces guardados por los usuarios siguen funcionando.

## Botones de la portada
- Un solo `BOTON_SECCION` (el de WCA Puzzles); la tarjeta solo elige su margen. Se le añade `ring-1 ring-ink-950/20`:
  en el tema oscuro la tarjeta de Tutoriales es casi blanca (`paper-100`) y el botón blanco no se distinguía.
- Los enlaces del menú y del pie no son «botones de sección»: se quedan como enlaces de navegación de texto.

## Cómo se buscan los textos visibles
- `tests/textos-visibles.mjs` tokeniza el JS de `src/` (salta comentarios y expresiones regulares) y toma las cadenas
  con espacios (prosa; los identificadores sueltos como `'vendado'` no son texto visible), el texto y los atributos
  visibles de `plantilla.html` y la cabecera de `scripts/build.mjs`. Los nombres en inglés se buscan como palabra
  entera y con mayúscula (`Others` no salta con «others» en un id).

# Sesión «color de Tutoriales y botones con transparencia» (19/12/2026)

- **Morado de Tutoriales**: `--color-morado: oklch(55% 0.2 300)` (#864ad2) en el `@theme`. No se llama `cube-…`
  porque no es un color de pegatina (el test exige seis). Misma luminosidad que el azul de WCA (55 %) y la saturación
  de los demás (0,17–0,22). Con el texto oscuro (ink-950) como las tarjetas claras daba 3,7:1, así que lleva el texto
  blanco como WCA: **4,91:1**; los chips y la notación, `bg-ink-950/25` (oscurecen: 7,16:1), como los de WCA. Con
  L = 52 % daba 5,6:1, pero se rompía la línea de luminosidad; 55 % ya pasa.
- Dónde: el color de cada sección solo se usa en su tarjeta de la portada (fondo, texto, chips, insignia, dibujo y
  botón); dentro de las secciones todas usan el acento general (azul/amarillo). Tutoriales sigue igual: su página no
  cambia, para no tener un caso distinto de las demás. La tarjeta ya no depende del tema (antes, ink-900 en claro y
  paper-100 en oscuro).
- **Botones de las tarjetas** (`BOTON_SECCION`): `bg-cube-white/70` en reposo, `hover:bg-cube-white/90`,
  `active:bg-cube-white` (opaco). En reposo, el texto va de 11,7:1 (tarjeta roja) a 16,6:1 (amarilla); sobre
  la morada, 12,1:1. El amarillo del ratón de antes se quita: sobre la tarjeta amarilla no se
  distinguía. Foco: `focus-visible:outline-ink-950` (el contorno general es amarillo/azul y desaparecía sobre las
  tarjetas de esos colores); ≥ 3,7:1 contra cada tarjeta.
- Test: además de los pares de `PARES_TW`, uno nuevo lee las clases de verdad (`ESTILO_TARJETA`, `BOTON_SECCION`) y,
  en cada tema, mide texto, chips y el botón en reposo / ratón / pulsado con su transparencia (≥ 4,5:1) y el foco
  (≥ 3:1); exige que la transparencia baje con el ratón y al pulsar. Sabotaje: morado a L = 70 % → falla (2,68:1);
  botón al 10 % → falla (4,43:1 sobre el morado).

# Sesión «anclas y diagramas del Square-1» (20/12/2026): anclas de la portada

- Problema: a 360 px la cabecera fija mide 154 px (el menú de debajo ocupa dos filas) y las partes de la portada tenían
  `scroll-mt-28` (112 px): `#/puzzles`, `#/funciones` y `#/como-funciona` quedaban tapadas. Cualquier cifra fija se
  desajusta si la cabecera cambia (menú en una o dos filas según el ancho, otra fuente, otro enlace).
- Solución: `main.js` mide la cabecera (`medirCabecera`: alto real con su borde) en la variable `--alto-cabecera` de
  `<html>` al arrancar, con un `ResizeObserver` y justo antes de cada salto; las tres partes usan
  `scroll-mt-(--alto-cabecera)` (sin variantes por ancho). Sin JavaScript no hay anclas (el hash es la ruta), así que no
  hace falta un valor por defecto. `scroll-padding-top` en `<html>` se descartó: también afectaría al scroll de las
  herramientas y de Tutoriales, donde la cabecera no es fija.
- Al entrar con la URL que ya trae el ancla, el salto se hace antes de que carguen las fuentes incrustadas; al cargar, el
  titular crece (a 768 px, 44 px) y la parte quedaba más abajo (la corrección del navegador no lo arreglaba). Se vuelve a
  colocar cuando `document.fonts.ready`, solo si la ruta es la misma y nadie ha movido la página entretanto.
- Comprobación: `scripts/comprobar-anclas.py` (Chromium, 360/768/1280, oscuro y claro: entrando con la URL y con cada
  enlace visible de la página a cada ancla, desde arriba y desde abajo; la cabecera sigue fija y `#/wca` no cambia);
  `sabotaje` quita el margen y debe fallar. En Node, `tests/diseno.test.mjs` comprueba que las tres partes usan la
  variable, sin márgenes fijos, y que `main.js` la mide.

# Sesión «repaso general, parte 2» (23/12/2026)
- **Mientras se busca, el editor no se puede cambiar** (INT-1): la solución es siempre la del estado que se ve, que se copia al pulsar
  «Resolver». Tampoco se resuelve mientras se editan los bloques (INT-7).
- **La marca de «ocupado» es de cada búsqueda** (INT-4): al dejar un puzzle se suelta. No se mata el Worker para cortar la búsqueda
  abandonada: se perderían todas las tablas, y el siguiente puzzle tardaría más que esperando.
- **«Colocar piezas» en pantallas pequeñas** (INT-2): con la lista de piezas de un hueco se desplaza la lista y se esconde la bandeja, que
  enseña las mismas. Matiza «la bandeja, la única parte que se desplaza». Móvil apaisado (600–899 px): dos columnas.
- **Enlaces y datos guardados estropeados** (INT-6, INT-10): se ignora lo que no se entiende y la app arranca. El formato no cambia.

# Sesión «no perder lo pintado, y tests que faltan» (23/12/2026)
- **Lo que hay en el editor se conserva mientras la página está abierta** (INT-8), por sección y puzzle: al ir al tutorial, a otro puzzle o
  a la portada y volver sigue el estado, con «Deshacer», la solución, el paso y el scramble. Solo en memoria: ni el navegador ni los
  enlaces guardan nada nuevo. Pulsar el chip del puzzle que ya está puesto no hace nada. Un enlace `?caso=…` manda, y «Deshacer» devuelve
  lo de antes. «Colocar piezas» a medias no se conserva.
- **La búsqueda abandonada se corta sin matar el Worker** (INT-4; matiza la decisión de «repaso general, parte 2»). El Worker calcula sin
  parar y no lee mensajes; lo único que puede mirar es una petición síncrona. La página crea una URL de blob por cada «Resolver» y la
  revoca al dejar el puzzle (`abandonar` de `motor.js`); los solvers llaman a `siCancelada()` donde ya cuentan nodos y, cada 200 ms
  como mucho, el Worker mira si la URL existe. Si no, lanza `BusquedaCancelada` y se queda con sus tablas.
  - **Coste**: ~1 ms por consulta (Chrome y Edge). Los solvers, con la señal puesta y sin ella, tardan lo mismo dentro del ruido (tabla en el
    historial) y dan las mismas soluciones.
  - **Efecto** (Chrome, dejar un 7x7 resolviéndose y resolver un 2x2): ~6 s sin señal, 0,15–0,7 s con ella. El Worker es el mismo y
    conserva sus tablas.
  - **Con `file://` no hay señal**: el navegador no deja leer el blob desde el Worker (ni con `importScripts`). Se distingue con una URL
    testigo que nunca se revoca; si tampoco se lee, la búsqueda acaba cuando acabe, como antes. Firefox y Safari, sin probar: en el
    peor caso se quedan así.
  - **Descartado**: `SharedArrayBuffer` (exige cabeceras COOP/COEP, que GitHub Pages no permite poner); solvers por trozos con `await` (habría
    que reescribir todas las recursiones); otro Worker para lo siguiente (rehace allí las tablas).
  - Solo se consulta en las búsquedas, nunca al generar tablas: una a medias quedaría para siempre.
- **«Cancelar» sigue matando el Worker**: así funciona también con `file://` y es inmediato. Sus tablas se rehacen al volver a resolver.

# Sesión «repaso de lo nuevo» (28/12/2026)
- **Ctrl+Z solo con la herramienta a la vista**: el editor se conserva al salir, y en la portada o en Tutoriales se deshacía a ciegas.
- El avance de una búsqueda abandonada no se enseña (con `file://` salía como si fuera el de la siguiente).

# Sesión «controles de la solución bajo el cubo» (29/12/2026)
- **Siete velocidades, en una lista** (`src/app/velocidad-ui.js`: `VELOCIDADES`): un botón que las recorre de una en una pide hasta seis toques.
  Es un menú de opciones excluyentes (`menuitemradio`): flechas, Inicio, Fin y Escape. Se abre bajo la barra de los controles y, si no cabe
  en la ventana, encima: nunca tapa los controles. La velocidad es la misma en el scramble y en la solución, y no se guarda: se abre en ×1. En
  los tutoriales, cada algoritmo tiene la suya.
- **Al cambiarla, nada empieza de nuevo**: el giro sigue desde la fracción del último fotograma (`cambiarDuracion` de `vista3d.js`) y la pausa,
  desde lo que llevaba (`crearPausa`).
- **La barra de la solución es la de siempre, cambiada de sitio** (`#barra-solucion`, justo tras el dibujo), con el giro que toca en grande y los
  siguientes. Mientras se gira, el grande es el que se está haciendo. Alturas fijas: al reproducir no se mueve nada. En «Scramble», igual que antes.
- **Los mensajes cambian de sitio, no se repiten** (`ubicarMensajes`): con solución o con una pregunta del Puppet Cube V2, bajo los controles; si no, tras
  los botones del editor. Dos copias se leerían dos veces con un lector de pantalla.
- **Colocar la página** (`verSolucion`): solo si el dibujo y los controles no se ven ya enteros. «El usuario la ha movido» es un desplazamiento
  después de rueda, dedo, teclas o barra; comparar la posición no sirve, porque el navegador la cambia solo al quitar la solución de antes.
  Si no cabe todo (un móvil apaisado), mandan los controles.
- Al volver a resolver, la solución de antes se quita en el momento: seguía a la vista, sin responder, hasta que llegaba la nueva.

# Sesión «Publicar el Puppet» (31/12/2026)
- **La web no anuncia lo que viene**: ni «pronto», ni «Más en camino», ni «Próximamente» en «Resolver» (todos los puzzles tienen solucionador). `PUZZLES_PRONTO` desaparece. Lo vigila `tests/diseno.test.mjs` con `ANUNCIO` (`tests/textos-visibles.mjs`), que no confunde un «pronto» normal.
- **Las secciones bloqueadas siguen existiendo en el código** (`estado: 'bloqueada'`, tarjeta con candado y «Próximamente»): es otro mecanismo, también del router, y no hay ninguna, así que no se ve.
