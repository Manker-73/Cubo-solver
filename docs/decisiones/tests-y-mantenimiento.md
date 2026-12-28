<!-- índice: Decisiones: tests y mantenimiento -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Velocidad de la suite, tests sin depender del reloj y capturas. Texto movido sin cambios, en orden cronológico.

# Fase 0: tests más rápidos (mantenimiento, 23/11/2026)

## Diagnóstico (medido, `test:rapido` de partida: 18 min 24 s con 2 núcleos)
Casi todo el tiempo es de **solvers con límite de tiempo**: cada caso consume (casi) todo su presupuesto, así que el tiempo es casos × presupuesto / hilos, más las tablas, que se regeneran en cada proceso, en cada worker_thread y en cada ventana de jsdom.
- **Vendados** (367 s): cada caso ~1,1 s (estrategia A, B y la comparación sin bloqueos, cada una con su límite); en los de espacio pequeño A y B son instantáneas (BFS) y lo que cuesta es la comparación sin bloqueos (~0,4 s) y la tabla del BFS completo, que se generaba 3 veces (hilo principal y 2 hilos; 6 s cada una en el de Meffert).
- **App** (221 s): cada test abre una ventana nueva y la app genera en el hilo principal las tablas de cada puzzle que visita (~16 s si los recorre todos) y resuelve con los límites de la app. Perfilado: cálculo puro del bundle (2 s de espera en 44 s).
- **Cubos grandes** (207 s): 6x6/7x7 ~3–5 s por caso; el método de respaldo (12 resoluciones en un hilo).
- **Modo aprender** (178 s): el 4x4 ~1,2 s por caso (una reducción completa), 100 casos × 2 métodos.
- **Square-1** (50 s): el scramble de estado aleatorio es una búsqueda (~0,15 s) y el solver ~0,3 s.

## Qué se recortó y por qué es seguro
- Solo en `test:rapido`/`test:solo`: **número de casos** de los tests caros (`casosPor(completo, rapido)` en `tests/util.mjs`; la lista está en ARQUITECTURA.md → Tests). Ninguna comprobación desaparece: cada test sigue comprobando lo mismo en cada caso, y `npm test` usa exactamente los casos de antes (la rama completa de cada `casosPor` es la expresión anterior). Todos los casos salen de semillas fijas.
- **Compartir trabajo**: en rápido, los vendados de espacio pequeño se resuelven en el hilo principal, que ya tiene la tabla del BFS (en completo siguen en paralelo: con 500 casos compensa).
- `humo.test.mjs`: en rápido y completo solo las huellas; el resto es un subconjunto de los demás ficheros.
- Las ejecuciones con menos casos ya **no pisan `tests/resultados/`** (van a `tests/.resultados-parciales/`, ignorado): antes había que restaurarlos a mano tras cada `test:rapido`.

## Comprobaciones nuevas (encontradas al sabotear)
- **Huellas de los giros** (`tests/huellas.json`): un giro invertido (probado con R del Skewb) **no lo detectaba ningún test**, ni en la suite completa: scramble, validador, solver, vista 3D y modo aprender salen del mismo modelo y siguen siendo coherentes. Ahora se compara el estado tras cada giro básico con el guardado. `test:solo` las incluye siempre.
- **Test inestable encontrado en GitHub**: «app: modo aprender» falló una vez (`muestra el nombre de algún algoritmo`) y pasó en la ejecución anterior con el mismo código. La app saca los scrambles de `crypto.getRandomValues`, así que cada ejecución probaba casos distintos, y alguno no usa ningún algoritmo con nombre. Ahora, en jsdom, `crypto.getRandomValues` es una secuencia con semilla fija (`APP_SEMILLA`, por defecto 20261123): todos los tests de la app sin Worker prueban siempre los mismos casos. Los que usan Workers reales (worker_threads) siguen con el crypto de Node; lo que comprueban no depende del caso.
- La prueba de humo de la app solo miraba el texto «Resuelto» al final de la solución: una interfaz que perdiera el último giro pasaba (comprobado). Ahora también `cuboSolver.resuelto()`.

## Lo que no funcionó / descartado
- Recortar "sin aristas libres" a un tamaño: no ahorra nada. En el proceso completo ese test tarda ~12 s con cualquier número de tamaños (solo, con el 5x5, son 2 s): es el coste de la memoria acumulada por las tablas de 4x4–7x7 del hilo principal, no de las resoluciones. Se deja con 5x5, 6x6 y 7x7 en todos los niveles.
- La app no se puede acelerar desde los tests: compartir una ventana entre tests cambiaría lo que se prueba (estado limpio, tablas generándose) y las tablas viven dentro del bundle. Queda como suelo de `test:rapido` (~3,6 min de ~8).
- **Caché de tablas en disco** (punto 5): no se hizo. Con los números de arriba ahorraría como mucho las tablas de los worker_threads de cubos grandes y aprender (~30–40 s en rápido), no la app (las tablas están dentro del bundle) ni los vendados (las tablas dependen de la configuración); y necesita serializar tablas en `src/`, con riesgo de servir tablas viejas tras un cambio. No compensa ahora.
- Ejecutar ficheros en paralelo: no (ver "Tests más rápidos", noche 6: los solvers con límite de tiempo darían otros resultados).

# Sesión de mantenimiento: tests que dependían de la máquina y tamaño del repo (27/11/2026)

## Regla
Ningún test puede pasar en una máquina y fallar en otra por velocidad. Un límite en milisegundos solo puede
cambiar *cuánto tarda* un test, no *si pasa*. Orden de preferencia: presupuesto en pasos (nodos, vueltas) →
esperar a eventos → límite generoso solo donde es inevitable (y documentado aquí).

## Qué dependía del tiempo y cómo queda
| Test | Antes | Ahora |
| :--- | :--- | :--- |
| `tests/app.test.mjs`: todas las esperas (`hasta(cond, ms)`, 43 llamadas; las 3 de `test:rapido` que fallaban en este PC: «sin Worker, construye…», «cambiar rápidamente de puzzle (sin Worker)» y «modo aprender (sin WebGL)») | `ms` de reloj: el tiempo que el hilo principal pasaba generando tablas o resolviendo contaba | **Vueltas ociosas** (`crearHasta`): una vuelta de 20 ms solo cuenta si el hilo no estaba bloqueado (si lo está, el temporizador no salta) y ningún Worker tiene una petición sin responder. Se espera a la app lo que haga falta; solo cuenta el tiempo en que no hace nada |
| Worker real de los tests (`instalarWorker`) | Arrancar = evaluar el bundle en worker_threads; si pasaba de 4 s (el ping de la app, `PING_MS`), la app se pasaba al hilo principal | El constructor espera (Atomics.wait) a que el código esté evaluado: el ping solo mide la ida y vuelta, como en un navegador. Cuenta las peticiones pendientes para `crearHasta` |
| `cambiosRapidos` (con Worker) | `assert(secuencia < 1000 ms de reloj)` | Quitado: el ritmo lo fija el propio test (120 ms entre clics); medía la máquina |
| `cambiosRapidos` | `assert(comprobaciones > 20)`, contando vueltas de un `setInterval` de 5 ms (menos cuanto más bloqueado el hilo) | `comprobaciones ≥ número de clics` (cada clic cambia el DOM y dispara el MutationObserver) |
| reproductor del scramble (play en 2D) | dormir 1,3 s y mirar | esperar al primer paso con `hasta` |
| `3x3: scrambles … ≤ 22` (y el scramble de la app) | Kociemba con 1 s de límite: con un reloj de máquina muy lenta salían hasta 24 movimientos | **Presupuesto en nodos** (`nodosMax` en `resolverKociemba`, `NODOS_SCRAMBLE_3X3 = 500.000` en `cubo3.js`): medido en 2.100 scrambles, mediana 837 nodos, máximo 221.865, ninguno > 21. Misma semilla → mismo scramble en cualquier máquina (test nuevo con reloj lento) |
| `FTO: … ≤ 40 giros` (`tiempoMax: 300`) | Dependía de cuántas orientaciones daba tiempo a probar | Sin cambios en el solver: con reloj de máquina muy lenta, máximo 31 (media 28,0) en 100 casos. Test nuevo que lo comprueba con `conRelojLento` |
| Bloqueos: «0 sin resolver» (3x3, NxN y grandes) | El solver se rinde a los `msDuro` (≥ 30 s): en una máquina 30 veces más lenta habría fallos | Los tests pasan `msDuro: Infinity`: la calidad la sigue marcando `msMax` (y la solución se comprueba giro a giro), pero el test nunca falla por no llegar a tiempo |
| «bloqueos grandes: el scramble de la app del 5x5 de 16 bloques» | Acepta «resuelto» o «no a tiempo» | Sin cambios (pasa en los dos casos) |
| Square-1, Megaminx, 2x2, Pyraminx, Skewb, NxN | — | No dependen: con tiempo 0 devuelven igualmente una solución (sus tests ya lo usan) o son óptimos/sin límite |

**Límites que quedan (generosos e inevitables)**: los `{ timeout }` de `node:test` (10–180 min por test) son una
red de seguridad contra cuelgues, con margen amplio sobre lo medido con la CPU cargada (p. ej. «4x4 y 5x5
vendados»: 91 s frente a 10 min; «colocar piezas»: 102 s frente a 15 min); los tests sin `timeout` no tienen límite. `PING_MS = 4 s` de la app
es comportamiento del producto (un Worker que no responde se abandona), no del test.

**`conRelojLento(fn)`** (`tests/util.mjs`): ejecuta `fn` con un reloj que avanza 1 s más en cada lectura
(`performance.now` y `Date.now`): todo presupuesto en ms se agota en cuanto se mira. Es la «máquina infinitamente
lenta» para comprobar que un resultado no depende de la velocidad. (Para el módulo de bloqueos ya existía
`fijarRelojBloqueos`.)

**Descartado**: sustituir el reloj de todos los solvers por un reloj de pasos. Cada solver mira el reloj cada
256–4096 nodos de coste muy distinto: un único «ms por lectura» cambiaría lo que hacen en los tests respecto a
la app. Se ha hecho solo donde el resultado del test dependía de ello (scramble del 3x3).

## Capturas y tamaño del repositorio
- Medido al empezar: `.git` 61 MB (pack 51,7 MiB + 8 MiB sueltos), 118 commits; `docs/capturas/` 47 MB en
  disco, 411 ficheros. En el historial, las capturas son **56 MB de ~60 MB** (507 versiones de JPG/JSON:
  cada ejecución de un `comprobar-*.py` añadía o reescribía decenas de capturas).
- **Política**: `docs/capturas/` deja de estar en git (`.gitignore`; `git rm --cached`, los ficheros siguen en
  local). Los scripts siguen escribiendo ahí y sobrescriben (no acumulan). Las capturas de una versión se
  obtienen con la Action manual **«Capturas (Chromium)»** (`.github/workflows/capturas.yml`): construye, ejecuta
  los `comprobar-*.py` elegidos con el Chrome del runner y sube `docs/capturas/` como artifact (30 días). Así el
  repositorio deja de crecer por las capturas.
- **No se ha reescrito el historial** (pendiente de decisión del dueño): los 56 MB siguen en commits antiguos y
  cada clon los descarga. Quitarlos del historial (`git filter-repo --path docs/capturas --invert-paths`, y
  `git push --force` de `main`) dejaría el repositorio en unos 5–8 MB, pero cambia los hashes de todos los
  commits: cualquier copia o clon existente tendría que volver a clonarse.

# Sesión «dieta de documentación y skills del proyecto» (20/12/2026)

- **Por qué**: cada sesión leía ~577 KB de documentación (DECISIONES 284 KB, ESTADO 179 KB, ARQUITECTURA 92 KB, CLAUDE 21 KB).
- **Cómo se partió**: solo se mueve texto, nunca se reescribe. DECISIONES por áreas (12 ficheros; bandaged en dos porque
  junto ocupaba 69 KB); dentro de cada fichero, orden cronológico. Cuando una noche trataba varias áreas (1, 2, 9, 19 y
  «carga con caché + Super Floppy»), sus subsecciones van a su área con la cabecera de la noche repetida. ESTADO: el
  fichero entero al historial (ya estaba de la más reciente a la más antigua) y un ESTADO.md nuevo escrito a mano.
  ARQUITECTURA: solo las tres secciones de más de 13 KB salen a `docs/arquitectura/`; las demás (≤ 5 KB) se quedan.
- **Límites**: ESTADO.md ≤ 12 KB, índice de DECISIONES ≤ 6 KB, CLAUDE.md ≤ 10 KB (en bytes, de 1000 en 1000).
- **CLAUDE.md**: las reglas se quedan; los procedimientos (cerrar una sesión, puzzle nuevo, comprobación visual) pasan a
  skills de `.claude/skills/`, que se cargan solo cuando hacen falta. El mapa de `src/` (9,5 KB) pasa a
  `docs/arquitectura/estructura-de-archivos.md`, y en CLAUDE.md quedan solo sus invariantes.
- **Comprobación**: `scripts/comprobar-docs.py` (líneas enteras contadas con repeticiones contra todos los .md y las
  skills; enlaces relativos sin contar los de bloques de código). Se queda en el repositorio para cuando se vuelva a mover documentación.
- **Lo que no se tocó**: los comentarios de `src/` que dicen «ver DECISIONES.md» (la sesión no podía tocar `src/`; el
  índice lleva al área) y las referencias dentro del historial, que se mueven sin cambios.

# Sesión «tests que no frenan cada cambio» (22/12/2026)

- **Por qué**: la rápida tardaba 23–31 min y la completa 114, con todos los ficheros en fila en una máquina.
- **Reparto por ficheros enteros y, si uno pesa demasiado, por tests**. `app` tardaba él solo ~12 min en la rápida y `bloqueos` ~37 en la
  completa: sin partirlos no se bajaba de ahí. Trozos de hasta 0,6 veces la carga media de una máquina.
- **Partir con un `test` envuelto** (`tests/trozos.mjs`) y no con `--test-name-pattern`: los nombres llevan números de casos y un test
  nuevo podría no casar con ningún patrón y no ejecutarse. El envoltorio asigna cada test a un trozo y solo a uno, y cuenta los que ve.
- **Los tiempos guardados solo equilibran**: nunca deciden si algo se ejecuta. Sin tiempo, un fichero cuenta como la media.
- **El resultado no se fía del reparto**: «Resultado» comprueba con los informes que cada fichero, trozo y test se ha ejecutado una vez.
- **`paths-ignore`** y no un trabajo que decida: así un push de documentación tampoco cancela los tests del commit de código anterior
  (con `cancel-in-progress` los habría cancelado y ese código se quedaría sin probar). Ese commit no lleva ✔/✘ de tests.
- **Las máquinas de GitHub varían mucho**: el mismo fichero tardó hasta 1,6 veces más de una ejecución a otra.
- **Fichero de tests nuevo**: ponlo en un área de `scripts/areas.mjs` (si no, falla `reparto.test.mjs`).
- **Suelo actual de la completa**: un solo test, el solver del FTO (1000 casos, ~12 min en un hilo). Para bajar más, pasarlo a
  `resolverEnParalelo`; en la rápida, partir en dos los tests más largos de `app`.

# Sesión «mantenimiento: pendientes pequeños» (22/12/2026): scripts de Chromium sin esperas fijas

- **Problema**: `comprobar-diagramas.py` dio 32 diagramas «sin dibujar a tiempo» con la máquina cargada. Bajaba por la página a
  60 ms por pantalla y daba 30 s de plazo. Los demás scripts tenían ~70 esperas de 35–2500 ms y plazos de 5–180 s.
- **`scripts/esperas.py`**, para todos: `esperar` (una condición, dure lo que dure), `cumple` (sí o no, con el plazo en
  vueltas ociosas de la página, no en segundos), `asentar` (página quieta: fuentes, animaciones, DOM y desplazamiento) y
  `fotogramas` (capturas a mitad de una animación). El tope de 10 min solo corta un cuelgue de verdad.
- **`ir`**: con `goto()` a otro hash del mismo documento, el contenido de la página anterior sigue ahí un momento y la condición
  se cumplía con él. Ahora se espera a que la app atienda el cambio de ruta.
- **`cumple` no sirve para lo que responde el Worker** (la página está ociosa mientras calcula): ahí, `esperar`.
- **`caja_de`** en vez de `bounding_box()`, que da None si el elemento aún no se ve: con la máquina cargada, `comprobar-siameses.py`
  fallaba al tocar el lienzo 3D.
- **`solucion`**, tras «Resolver»: el solver de Bandaged Cubes tiene un límite de tiempo real y, con la máquina al 90 %, contesta «No se
  encontró solución en el tiempo disponible». No es un fallo de lo que se comprueba: se vuelve a pulsar y, si
  sigue sin llegar, se prueba con otro scramble. En Node, el 4x4 con la barra resolvió 29 de 29 casos con la máquina libre y 2 de 4
  encareciendo cada lectura del reloj 5 ms.
- **`acaba`**, tras «Reproducir»: hasta «Resuelto» o hasta que el paso deja de avanzar, y entonces dice dónde.
- **Sin explicar**: una vez, con la máquina al máximo, la reproducción de un 5x5 con la barra no llegó al final en 10 min (libre, 36 s).
  No se ha repetido en las pasadas siguientes. Perder el contexto WebGL a mitad de giro, provocado, no la para. Si vuelve, `acaba` dirá el paso.
- **`comprobar-bloqueos.py nxn` se reparte** con `TAMANOS` y `SOLO=movil/claro/3d`: 16 partes, ~6 min en vez de ~20.
- **Estrategia B de los bandaged**: si no le da tiempo, el solver da la A, y `comprobar-bloqueos.py` fallaba. Ahora usa un caso corto
  (`B2 U2 D B2 U2`) en el que la B sale con sus dos fases (2 + 7 giros) también con el reloj acelerado.
- **`HERRAMIENTA_LISTA`** en `comprobar-colores.py`, `comprobar-3d.py` y `comprobar-fto.py`: miraban un botón activo y podían leer
  el scramble antes de que llegara el nuevo.
- **`comprobar-diagramas.py` exige además un diagrama por algoritmo**: si uno fallaba al dibujarse, la app quita su hueco y antes no se veía.
- **`tests/comprobaciones.test.mjs`** falla si un script vuelve a tener una espera o un plazo de reloj.
- Se quedan los tiempos que solo se miden (`time.time()`): ninguno decide si la comprobación pasa.

# Sesión «repaso general, parte 2» (23/12/2026): tests que no veían fallos
- **Un test omitido es un fallo en la Action** (TST-3): si jsdom no se cargaba, los tests de la app se saltaban y todo salía en verde.
- **Longitud de las soluciones** (TST-5): `comprobarLongitudes` con topes que valen también con `conRelojLento`; en el 3x3, además, un test con
  `conRelojDeTrabajo` (1 ms por lectura: presupuesto de trabajo) que ve si se deja de mejorar la primera solución. 2x2, Pyraminx y Skewb,
  contra un BFS hasta 4 giros. `tests/resultados/` son medidas, no una comprobación; la completa las sube como artifact.
- **`test:solo`** (TST-6): `app` y `colocar` son también compartidos. Con áreas de NxN o bandaged tarda unos minutos más.
- **Scripts de Chromium** (TST-7): todos salen con error si fallan y ninguno tiene `while True`.
- No lances varias copias de `app.test.mjs` a la vez en el mismo checkout: cada una hace `build` sobre `dist/` y se pisan.

# Sesión «cubos casi resueltos» (23/12/2026): TST-4
- `tests/cercanos.test.mjs` recorre el registro: todos los estados a 1 giro y 12 a 2 y a 3 (60 en la completa), semilla fija, solución aplicada
  giro a giro y **de no más giros que la mezcla**. No hay excepciones; un puzzle nuevo entra solo. Antes fallaban 11 de 31.
- En los cuboides se mezcla con los giros que cuenta su solver: en el 3x3x4 y el 3x3x5, `M2` son dos (`R2 L2`) y `3U`, cuatro. Con los suyos
  ya eran óptimos: no era un fallo.
- Es compartido en `test:solo` (como `colocar`): cada área prueba también sus casos cercanos. El Megaminx es el más lento (~2 min).
- Para repartir `test:solo` en procesos a la vez, los ficheros sueltos y **una sola** `app.test.mjs`: cada `test:solo -- <área>` incluye la app.

# Sesión «no perder lo pintado, y tests que faltan» (23/12/2026)
- **El juez tiene juez** (TST-2, `tests/esta-resuelto.test.mjs`): `estaResuelto` de cada puzzle frente a otro que solo mira el dibujo 3D
  (planos exteriores, áreas y un color por cara), con el resuelto, sus rotaciones, estados a un giro, pegatinas cambiadas y piezas
  cambiadas. Encontró un fallo real en el Square-1 (`wca-otros.md`). Hueco conocido: quitar `hojasEnCasa` en el Clover con jumbling no lo ve.
- **Reparto de los scrambles de estado aleatorio** (TST-1, `tests/azar.test.mjs`): χ² por hueco y por parejas, semillas fijas y tope de 5
  desviaciones (Wilson–Hilferty), y además que el scramble deje el estado sorteado. Sin sesgos reales; nueve sabotajes, los nueve detectados.
  4000 scrambles en la rápida y 12000 en la completa. El Clover con jumbling no está.
- **Cancelación** (`tests/cancelacion.test.mjs`): cada solver, cortado en varias consultas, da luego la misma solución. En la app, la señal
  se simula con memoria compartida (`registro.senales` de `instalarWorker`): la primera consulta espera a que la página deje el puzzle.
- **«Cancelar» y los siameses en la app** (TST-8): con Worker simulado (a mitad y antes de que salga la petición) y con los reales.
- **Código sin uso** (TST-10): fuera 14 nombres; cada uno, buscado en `src`, `tests` y `scripts`. Se quedan `BOTON_ICONO_PRINCIPAL`,
  `BOTON_VELOCIDAD` y `TITULO_PANEL` de `clases.js`: nadie los importa, pero la plantilla copia sus clases y `tests/diseno.test.mjs` las compara.
- No midas tiempos quitando y poniendo un parche mientras corren tests en el mismo checkout: leen los ficheros a medio cambiar.

# Sesión «repaso de lo nuevo» (28/12/2026)
- Las frases del tutorial del FTO que dicen hacia dónde va cada pieza se comparan con el modelo: antes se podían invertir y todo seguía en verde.
- En la notación se comprueban también el color de lo que se mueve, el pie del dibujo y el nombre de cada capa (frente a la dirección de su eje).
- Dos huecos más, con su sabotaje: una hoja en el sitio de otra (Clover con jumbling) y la secuencia de un bandaged al volver a él.
- **No lances a la vez dos ficheros de tests de la app con `dist/` sin construir**: cada uno hace el build y chocan. Antes, `npm run build`.
