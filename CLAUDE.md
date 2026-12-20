# CLAUDE.md

## Descripción del Proyecto
Simulador, scrambler, validador, solver y plataforma de aprendizaje de puzles tipo cubo de Rubik y poliedros de cortes planos, en **JavaScript puro (ES Modules)** sin dependencias de renderizado ni álgebra, con tipos por JSDoc/`tsconfig.json` y empaquetado en un único HTML autónomo (`dist/index.html`, `dist/artifact.html`) con WebGL y Web Workers.

## Documentación (lee solo lo necesario; `grep` antes de abrir un fichero entero)
* `ESTADO.md` (≤ 12 KB): situación por áreas y últimas líneas de progreso; historial en `docs/historial/estado-sesiones.md`.
* `DECISIONES.md` (índice ≤ 6 KB) → `docs/decisiones/<área>.md`: consúltalo antes de refactorizar, para no revertir decisiones cerradas.
* `ARQUITECTURA.md` (con índice) y su detalle en `docs/arquitectura/`.
* Skills (`.claude/skills/`): `puzzle-nuevo`, `cierre-de-sesion`, `comprobacion-visual`.

## Invariantes del dominio (detalle en `docs/arquitectura/estructura-de-archivos.md`)
* Registro **perezoso** (`src/puzzles/index.js`, `crear()` con `import()`, `cargarPuzzle(id)`): nada debe construir puzzles al cargar la página (`tests/registro.test.mjs`, `tests/app.test.mjs`).
* Bandaged: todo análisis con topes de **trabajo real** (nodos, elementos), no solo de pasos, y diciendo si el resultado es parcial; todo algoritmo se comprueba con el puzzle antes de mostrarse.
* Tutoriales: algoritmos de `src/aprender/algoritmos.js`, cada uno con su `efecto` comprobado (`tests/tutoriales.test.mjs`); ninguna secuencia escrita a mano sin comprobar; sus diagramas 2D, calculados aplicando el algoritmo (`src/tutoriales/diagrama.js`, `tests/diagramas.test.mjs`), nunca dibujados a mano.
* Textos visibles: «bandaged», nunca «vendado»; rutas en español (`#/cuboides`, `#/otros`, `#/siameses`, `#/tutoriales`; las antiguas redirigen) con los ids internos de siempre (`tests/diseno.test.mjs`).
* `docs/capturas/` no se sube a git; ninguna captura en el repositorio salvo una que la documentación necesite.

## Convenciones y Reglas de Desarrollo

1. **Cero dependencias en producción, salvo Tailwind CSS en compilación**: No introducir librerías externas (ni Three.js, ni frameworks UI, ni librerías matemáticas) en `src/`. Todo el renderizado WebGL, matemáticas vectoriales/matriciales y algoritmos de búsqueda deben mantenerse autocontenidos. Única excepción: **Tailwind CSS v4** como `devDependency`, solo en tiempo de compilación (integrado en `scripts/build.mjs`):
   * El CSS que genera va incrustado en `dist/index.html` y `dist/artifact.html`; nada de CDN ni JavaScript de Tailwind en tiempo de ejecución.
   * Sin el "preflight" global (o limitado a las partes que usan Tailwind), para no cambiar el aspecto de lo que ya usa `estilos.css`.
   * Clases siempre escritas enteras en el código (nunca construidas por partes en JS), para que Tailwind las encuentre.
   * Los tokens de diseño (colores, fuentes, radios, sombras, animaciones) en un único `@theme`, compartidos con las variables de `estilos.css`.
   * Lo nuevo puede usar Tailwind; lo existente no se migra salvo que una sesión lo pida expresamente (la portada, la cabecera, el pie y las herramientas ya están migradas).
   * Ningún color escrito fuera del `@theme`: `estilos.css` y las clases usan los colores con significado (`bg-superficie`, `text-tenue`…), que ya cambian con el tema (sin `dark:` en las herramientas); un color de texto nuevo necesita su par en `tests/diseno.test.mjs`.
2. **Idioma y tipos**: Todo el código nuevo (nombres de archivos, variables, funciones, comentarios) y los textos de la interfaz / modo Aprender deben redactarse en **español**, manteniendo coherencia con el proyecto y respetando el chequeo de tipos de `tsconfig.json` / `src/core/tipos.d.ts`.
3. **Separación de hilos (UI vs. Cálculo)**: Cualquier generación de tablas de poda (*pruning tables*), algoritmo de Schreier–Sims/Minkwitz o búsqueda IDA* pesada debe ejecutarse dentro de `src/app/worker.js` y comunicarse vía mensajes con la UI.
4. **Integridad matemática y validación**: Todo puzle nuevo valida los estados que introduce el usuario (conteo de pegatinas, paridades de permutación/orientación y alcanzabilidad por el grupo o tablas de estados) antes de llamar a su solver y, si sus piezas tienen huecos fijos, da `colocarPiezas.generadores` («Colocar piezas»; en los vendados `validar(estado, { elegirIguales: true })`). Skill `puzzle-nuevo`.
5. **Compatibilidad con el empaquetado único**: Evitar cargas dinámicas de recursos externos en tiempo de ejecución que puedan romper la generación de `dist/index.html` y `dist/artifact.html`.
6. **Sincronización documental**: con un puzle, motor, solver o cambio arquitectónico nuevo, actualiza `ESTADO.md` (≤ 12 KB) y el historial, las decisiones en `docs/decisiones/<área>.md`, `ARQUITECTURA.md` / `docs/arquitectura/` y este `CLAUDE.md` (≤ 10 KB) si cambia la estructura o una invariante.

## Flujo de Verificación
Antes de dar por terminado un cambio:
1. **Tests en Node.js**: en local, `npm run test:humo` y `npm run test:solo -- <área>` de lo que se haya tocado, sin regresiones respecto a `tests/resultados/*.json` ni `tests/huellas.json`. **No lances `test:rapido` en local** (en este portátil tarda más de 15 min): lo ejecuta la Action «Tests (rápido)» en cada push y su resultado es la comprobación limpia. La suite completa (`npm test`) se lanza en GitHub (Action «Tests (rápido)», Run workflow, nivel `completo`) si se tocaron solvers, modelos o bloqueos.
   * **Ningún test puede depender de la velocidad de la máquina**: nada de esperas o aserciones en milisegundos de reloj. En la app, `hasta(cond, ms)` (vueltas ociosas, no reloj); en solvers con límite de tiempo, afirmar solo lo que se cumple aun sin tiempo (comprobarlo con `conRelojLento` de `tests/util.mjs`) o usar presupuestos en nodos.
   * **Salida de los tests**: el log completo a un fichero del scratchpad; en la conversación, solo los fallos y el resumen.
2. **Tipos**: `npm run tipos` limpio, sin `any` ni `@ts-ignore` sin un comentario que lo justifique.
3. **Comprobaciones visuales / E2E (Python)**: si cambia la UI, WebGL (`src/app/`), bloqueos o el modo Aprender, skill `comprobacion-visual` (escritorio y móvil, oscuro y claro, sin errores de consola ni scroll horizontal). No abras más capturas que las necesarias.
4. **Build autónomo**: `npm run build`; `dist/index.html` y `dist/artifact.html` sin errores.

## Flujo de una sesión de trabajo ("noche")
El prompt de cada sesión solo trae su objetivo, restricciones y verificación; esta sección se aplica SIEMPRE, aunque no lo repita.

### Permisos (lo primero de todo)
Nadie aprobará permisos durante la sesión: en los primeros minutos, ANTES de trabajar, pide de una vez todos los que puedas necesitar: ejecutar npm/node/python, instalar paquetes, git commit y push, consultar GitHub Actions y Pages, y republicar el artifact. Si alguno no se concede, sigue con lo que no lo necesite y apúntalo en el resumen final.

### Antes de empezar
1. `git status` y `git fetch`. Si hay cambios sin commitear o commits sin subir, PARA y explica qué son antes de tocar nada. Si está limpio, `git pull`.
2. Lee `ESTADO.md`, el índice de `DECISIONES.md` y solo los ficheros de `docs/decisiones/` (y secciones de `ARQUITECTURA.md`) de las áreas de la noche; `grep` antes de leer ficheros enteros.
3. `npm run test:humo` como referencia de partida.
4. Si la sesión anterior dejó pendiente el resultado de una Action o de la suite completa, compruébalo y anótalo en `ESTADO.md`. Si falló, arréglalo antes de seguir.
5. Un commit pequeño ("ESTADO: empieza la noche N") y push, para confirmar que se puede subir.

### Durante la sesión
- Por orden de prioridad del prompt; si no da tiempo a todo, deja lo hecho funcionando y escribe qué falta.
- Commit y push tras cada hito: nunca dejes trabajo importante solo en local.
- Si lanzas algo en segundo plano, compruébalo tú cada pocos minutos (o espera en primer plano si es lo último que queda): si el turno termina con un proceso en marcha, nadie lo retomará.
- `npm run test:solo -- <área>` mientras trabajas y `npm run test:humo` tras cada hito.
- No esperes respuestas del usuario: toma la decisión más razonable y documéntala en el fichero de su área de `docs/decisiones/`. Excepción: algo irreversible o destructivo (reescribir el historial de git, borrar ramas o datos, cambiar el formato de enlaces o datos guardados de los usuarios). Ahí, prepara todo, explica la decisión y PARA.
- Los cambios propios del usuario (te lo dirá) van en commits aparte y no se tocan sin preguntar.
- Restricciones de grupos (paridades, orientaciones, tamaño): se demuestran con `src/core/grupo.js` / `schreier.js` y se comprueban empíricamente, nunca se suponen. Las cifras se contrastan con las publicadas cuando existan.
- Tests nuevos: los de solver aplican cada solución movimiento a movimiento. Para cada arreglo, un test que falle antes y pase después. Para puzzles o giros nuevos, huellas en `tests/huellas.json` y prueba de sabotaje (skill `puzzle-nuevo`).
- Mide el tamaño de `dist/index.html` y el tiempo de las tablas nuevas (móvil, CPU ×4); avisa si el HTML crece mucho o una tabla pasa de ~20 MB o ~10 s.

### Si la sesión se corta (límite de uso, reinicio)
`git status` y `git log` (local y `origin/main`), push de lo que falte, comprobar lo que esté a medias (`tipos`, `test:solo`), relanzar lo necesario y seguir.

### Sesiones rápidas
Si el prompt lo dice, o el cambio es pequeño y solo de aspecto o de texto (sin tocar solvers, modelos, scrambles, bloqueos ni la estructura de la app): sin commit de prueba al empezar; al terminar, `cierre-de-sesion` sin esperar a la Action y con la línea de progreso corta.

### Al terminar
Skill `cierre-de-sesion`: verificación; la sección de la noche al principio de `docs/historial/estado-sesiones.md`, `ESTADO.md` actualizado sin pasar de 12 KB y las decisiones en el fichero de su área; commits, push, Action, Pages, artifact y resumen en español.
