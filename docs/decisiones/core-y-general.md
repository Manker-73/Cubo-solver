<!-- índice: Decisiones: núcleo y generales -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Modelo común de pegatinas y piezas, orientación libre, scrambles en general, colocar piezas (noche 14). Texto movido sin cambios, en orden cronológico.

# Decisiones tomadas sin consultar (noche 1)

Decisiones que he tomado yo cuando había dudas, para que puedas revisarlas.

## Repositorio
- Durante la noche 1 la sesión no tenía permiso de escritura en `Manker-73/Cubo-solver`, así que trabajé en un repositorio git local con commits frecuentes y publiqué una copia (código, tests, docs y `git bundle`) como artifact. Cuando se instaló la app de GitHub de Claude, subí todo el historial, unido con el "Initial commit" del repositorio.

## Arquitectura y herramientas
- Código en módulos ES (`src/`), probado directamente con Node (`node --test`), y empaquetado con **esbuild** en un único HTML autocontenido (`dist/index.html`), que se abre con doble clic sin servidor. esbuild y jsdom son solo dependencias de desarrollo.
- Estado de los puzzles de pegatinas = array de colores por pegatina. Así el editor, el dibujo y los movimientos son comunes; los solvers convierten pegatinas → piezas.
- Pyraminx, Skewb (y en el futuro Megaminx) salen de un **motor geométrico 3D**: caras + planos de corte → pegatinas; un giro = rotar las pegatinas a un lado de un plano. Las permutaciones y la red desplegada se calculan solas, lo que evita errores de transcripción a mano.
- El **modelo de piezas** es genérico: a partir de las permutaciones de pegatinas deduce posiciones/orientaciones de piezas, identifica piezas por sus colores (validador) y genera coordenadas y tablas de poda para IDA*.

## Orientación del puzzle al pintar
- El usuario puede pintar el puzzle sujetándolo en cualquier orientación. En vez de exigir una orientación, se **reetiquetan los colores** con la rotación adecuada (24 en cubos/Skewb, 12 en Pyraminx), y la solución queda en el sistema de referencia del usuario:
  - 3x3: la marcan los centros.
  - 2x2: la esquina DBL (el solver usa solo U, R, F, como los scrambles WCA).
  - Skewb: la esquina URF (la que no mueven R, U, L, B en notación WCA).
  - Pyraminx: las piezas centrales (no cambian de sitio).
- Esquema de color: el estándar WCA (blanco arriba, verde delante; Pyraminx verde/rojo/azul/amarillo).

## Scrambles
- Estado aleatorio: 2x2, 3x3, Pyraminx, Skewb. Longitud mínima (como TNoodle): 2x2 ≥ 4, 3x3 ≥ 2, Pyraminx ≥ 6 sin puntas, Skewb ≥ 7. Las puntas del Pyraminx van al final.
- 2x2 y Pyraminx: el scramble es la inversa de una solución **óptima** del estado aleatorio. 3x3: inversa de la solución de Kociemba con objetivo ≤ 21.
- Skewb: el estado aleatorio es **exactamente uniforme**: se elige una configuración de esquinas al azar entre las 8.748 alcanzables (salen de la tabla BFS) y una permutación par de centros. Un test comprueba que centros y esquinas son independientes (3.149.280 = 360 × 8.748).
- Movimientos aleatorios 4x4–7x7: longitudes 40/60/80/100. Capas anchas hasta ⌊N/2⌋ en las seis caras (`Rw` en 4x4/5x5; `Rw` y `3Rw` en 6x6/7x7).
- Redundancias en NxN: en un tramo de movimientos del mismo eje, como mucho un movimiento por cara, y las dos caras opuestas no pueden cubrir entre las dos las N capas (evita `R L R`, `Rw R`, y `Rw Lw` en 4x4, que es una rotación).


# Noche 2

## Otros
- `npm run bench`: creado (`scripts/bench.mjs`), benchmark de todos los solvers.
- La herramienta de Schreier–Sims (`src/core/grupo.js`) queda disponible para demostrar invariantes en los próximos puzzles.

# Noche 14: introducir el estado de un cubo físico colocando piezas y bloques (26/11/2026)

## Punto de partida (cómo era antes de esta noche)
- **WCA Puzzles**: el estado se introduce **pintando pegatinas** (paleta + herramientas como *Rellenar cara*, en 2D o tocando el modelo 3D) o con *Cargar scramble actual*. *Resolver* manda el estado al Worker (`validar`): colores mal contados, «hay N pegatinas sin pintar», paridades y orientaciones con mensajes por pieza; si es imposible, no se resuelve.
- **Bandaged Cubes 3x3**: igual (estado de colores; las piezas se distinguen por sus colores), más el validador de tres resultados (válido / imposible / sin comprobar) del envoltorio `puzzleConBloqueos` (bloques enteros, geometría alcanzable, grupo de la fase 2).
- **Bandaged Cubes 4x4 y 5x5**: **pintar desactivado** (`avisoPintar`): el estado es de identidades y, con colores, no se sabe qué centro es cuál. El estado solo podía salir de un scramble.

## Interacción
- Un modo nuevo, **Colocar piezas** (botón junto a *Cargar scramble actual*), en todos los puzzles con pegatinas fijas de las dos secciones: 2x2–7x7, Pyraminx, Skewb, Megaminx, FTO y los vendados 3x3/4x4/5x5. Pintar sigue donde estaba. El **Square-1 no**: sus piezas no tienen huecos fijos (la forma cambia); para él ya existe el editor de piezas de la noche 2.
- **Pantalla completa**: una capa fija que ocupa la ventana (`position: fixed; inset: 0`; `html.colocando` quita el scroll de la página) y, si el navegador la da, la API Fullscreen sobre esa capa (`requestFullscreen` en el mismo clic del usuario; si se niega, la capa ya ocupa todo). Se sale con *Cancelar*, Escape o *Aplicar y salir* (que sale también de la pantalla completa). Es un `role="dialog"` modal: el foco va al título al abrir, el tabulador no sale de la capa y al cerrar vuelve al botón.
- **Una mano en el móvil**: arriba solo lo que se mira (título, «Faltan N», 2D/3D, Cancelar); en medio el puzzle; abajo, en la zona del pulgar, lo elegido con sus botones (lista de piezas del hueco, *Girar*, *Siguiente posición*, *Quitar*), la bandeja (la única parte que se desplaza: lo elegido nunca se esconde) y la barra *Deshacer · Vaciar · Aplicar y salir*. En escritorio (≥ 900 px), el puzzle a la izquierda y el panel a la derecha. Todos los botones miden ≥ 44 px (lo mide la comprobación en Chromium).
- **Flujo**: bloques primero (elegir en la bandeja + tocar un hueco; o tocar el hueco y luego el bloque) y luego piezas sueltas (tocar un hueco + elegir en la lista; o elegir en la bandeja + tocar el hueco). Volver a tocar el hueco elegido lo deselecciona.
- **Validación en vivo**: en cuanto no falta nada se pide `validar` al Worker con prioridad alta; el resultado (válido / imposible con sus motivos / sin comprobar con su aviso) se muestra en el panel, y *Aplicar y salir* solo se activa si no es imposible.

## Modelo genérico (`src/core/colocar.js`)
- **Piezas** = las pegatinas de cada pieza del modelo 3D (`vista3D(resuelto)`: `pieza` e `indice`), en un orden fijo (su tupla). **Hueco k** = la casa de la pieza k. No hace falta nada específico de cada puzzle salvo los **generadores** (`colocarPiezas.generadores`) y, opcionalmente, los nombres de los tipos.
- **Dónde y cómo cabe cada pieza = la órbita de su tupla con los generadores** (BFS de tuplas; la permutación de cada giro se saca aplicándolo a un array 0..n−1). Así salen solas todas las reglas sin escribirlas: los centros del 3x3 no se mueven con giros de cara (se colocan solos), las wings no se pueden voltear (una sola orientación por hueco), el Skewb tiene dos órbitas de esquinas y una esquina fija con los giros WCA, las puntas del Pyraminx giran en su sitio, el FTO tiene dos órbitas de triángulos… Cálculo: ≤ 45 ms (7x7).
- **Generadores elegidos**: 3x3 y 5x5/7x7, las caras (y anchos), con lo que los centros fijos quedan fijos y se colocan solos (en un cubo real van unidos al núcleo); 2x2 `U R F` (la esquina DBL queda fija, como en los scrambles WCA: el usuario sujeta su 2x2 con esa esquina ahí); Megaminx, las 12 caras (no los giros Pochmann, que mueven los centros); Pyraminx, caras + puntas; Skewb y FTO, sus giros WCA.
- **Bandeja por grupos**: piezas sueltas del mismo tipo y los mismos colores son un grupo (los 4 centros blancos de un 4x4; también las **dos wings blanco-verde**, imágenes especulares: en un hueco solo cabe una de cada forma). Elegir un grupo en un hueco pone su primera disposición; **Girar recorre las disposiciones de colores distintas** que caben ahí (en una wing, cambiar a la gemela; en una esquina, sus 3 giros). Si la gemela ya está colocada en otro hueco, Girar las intercambia (así se arregla sin quitar nada). Qué pieza concreta del grupo se usa lo decide la app.
- **Bloques**: sus colocaciones son las **rotaciones rígidas del puzzle entero** (`soporteBloqueos.rotaciones`) en las que cada pieza del bloque cae en su órbita (un giro legal mueve un bloque entero con la rotación de su capa, así que un bloque entero está siempre en una de ellas). Con centros fijos (3x3) un bloque con un centro solo puede girar alrededor de ese centro, y lo da la misma regla. Solo se ofrecen las que **caben** (sin chocar con lo colocado); *Girar* recorre las que pasan por el hueco tocado y *Siguiente posición*, todas. Un bloque nunca se rompe al colocarlo (sus piezas no están en la bandeja).
- **Colocación automática**: un hueco se rellena solo si en él cabe un único grupo **y de una sola forma**, y además ese grupo es de piezas fijas o ya no quedan bloques por colocar (si quedan, el hueco podría ser de un bloque). Al tocar un hueco en el que solo cabe un grupo, se coloca sin pasar por la lista.

## Validación respecto a un estado conocido
- Se reutiliza el validador de siempre (el de cada puzzle y el de tres resultados de los vendados); no se ha duplicado nada. Todos comprueban **alcanzabilidad desde el estado conocido = el resuelto de esa configuración**:
  - WCA: invariantes por órbita (colores contados, paridades de permutación, sumas de orientación…), demostrados con Schreier–Sims en cada puzzle (noches 3, 5 y 12): un estado cumple los invariantes ⇔ está en la órbita del resuelto bajo el grupo.
  - Vendados: geometría en la tabla (o camino de giros legales hasta ella) + pertenencia al grupo de la fase 2 tras transportar el estado a la geometría resuelta.
- **Por qué basta con el resuelto**: los giros son invertibles, así que «alcanzable desde E₀» es una relación de equivalencia; para cualquier estado conocido alcanzable K (por ejemplo, un scramble de la app), alcanzable desde K ⇔ alcanzable desde el resuelto. En los vendados el puzzle no es un grupo (no se puede componer cualquier secuencia), pero las secuencias legales siguen siendo invertibles giro a giro, así que es la misma componente conexa del grafo de estados. Un scramble de la app sin tocar ya era válido por construcción (`vieneDeSecuencia`); un estado colocado se valida con la comprobación completa.

## Piezas iguales (4x4, 5x5 y mayores)
- **WCA** (estado de colores): no hay nada que elegir: dos estados que solo difieren en qué centro blanco está dónde son literalmente el mismo array, y el validador de colores ya decide la paridad de los centros por su cuenta (test).
- **Vendados 4x4/5x5** (estado de identidades): la sesión pone cualquier identidad de su grupo y el validador, con la opción nueva **`validar(estado, { elegirIguales: true })`**, busca la asignación que lo hace alcanzable y la devuelve (`Validacion.estado`); *Aplicar* usa esa. Método (`elegirIguales`, dentro de `puzzleConBloqueos`):
  1. x = el estado transportado a la geometría resuelta (x[p] = posición del punto p). Reetiquetar con σ (permutación de los centros sueltos que conserva tipo y color) da x' = σ·x.
  2. La cadena de Schreier–Sims del grupo de la fase 2 ya tiene la base empezando por todos los demás puntos (prefijo, noche 13). Cribar por esos niveles da lo mismo para x y x' (σ fija esos puntos) y deja un resto r con x' ∈ G2 ⇔ σ·r ∈ Gc (Gc = lo que solo mueve centros sueltos).
  3. Para cada órbita O de Gc, σ(O) tiene que ser r⁻¹(O) conservando la clase (si los colores no cuadran, ninguna asignación sirve: imposible). Se construye σ así y se prueban las 2^k combinaciones de paridad (k = órbitas con dos centros de la misma clase: cambiar dos centros iguales de O cambia la paridad de σ sobre O) con la pertenencia exacta (`cadena.contiene`).
- **Demostración de que no rechaza estados alcanzables**: si alguna σ₀ funciona (σ₀·r ∈ Gc), entonces π = σ·σ₀⁻¹ deja cada órbita O en sí misma y conserva las clases; dentro de O, π es par o impar. Como Gc contiene el alternado de cada órbita **por separado** (lo comprueba el recuento de distinguibles de la noche 13: el subgrupo que fija los demás centros sueltos tiene orden ≥ |O|!/2), π ∈ Gc salvo su vector de paridades, y una de las 2^k combinaciones lo corrige (en una órbita sin dos centros de la misma clase, π es la identidad). Si el recuento no pudo demostrar el alternado (`distinguiblesExacto` falso; no pasa en ninguna configuración probada), un fallo de la búsqueda se da como **sin comprobar**, nunca como imposible.
- **Empírico**: con los centros sueltos barajados al azar, sin la opción salían válidos 0–6 de cada 8 estados alcanzables según la configuración; con la opción, 8/8 en las 9 configuraciones de ejemplo, y todos los del test de ida y vuelta. En el 4x4, dos esquinas cambiadas **son** alcanzables (la paridad de las esquinas se compensa con una permutación impar de los centros iguales) y la app lo encuentra; una esquina girada no lo es nunca.
- **No cubierto**: bloques que se ven exactamente igual (misma forma y colores, p. ej. dos parejas de centros del mismo color). Se colocan como bloques distintos de la bandeja y la app no prueba a intercambiarlos; si el usuario los pone cambiados, el estado puede salir imposible. No hay ningún ejemplo así en la app.

## Lo que no funcionó
- **Colocar sola la última pieza con la primera orientación**: el relleno automático ponía la última esquina o la última wing «de cualquier manera» y el estado quedaba distinto del físico (lo cazó el test de ida y vuelta). Ahora solo se coloca sola si hay una única forma.
- **Dos wings gemelas**: si las dos estaban colocadas al revés, Girar no podía arreglarlo (la otra disposición necesitaba la gemela, ya usada). Ahora Girar las intercambia.
- **Elegir un bloque con un hueco ya elegido** lo intentaba poner ahí aunque no cupiera; ahora, si no cabe, el bloque queda elegido y se explica por qué.
- (Tests) En jsdom los polígonos SVG no tienen `click()`: se manda el evento.
