# Repaso general (22–23/12/2026)

Dos sesiones: la primera revisó todo el proyecto sin cambiar nada (sobre el commit d16817d) y dejó 42 hallazgos; la segunda confirmó
los que eran fallos y los arregló. Resultado: **31 fallos, los 31 confirmados y arreglados** (INT-4, en parte), ninguno descartado
ni pendiente, y **11 mejoras** que no se han hecho y quedan como propuestas.

IDs: NUC, núcleo y bandaged; WCA, puzzles WCA; OTR, los demás puzzles; INT, interfaz; TUT, tutoriales; TST, tests y herramientas.

| ID | Hallazgo | Gravedad | Estado | Commit |
|---|---|---|---|---|
| NUC-1 | Bandaged 3x3: con un solo bloque arista + centro + arista (`UF+F+DF`), el solver falla tras ~31 s | alta | arreglado | cf12e7a |
| OTR-1 | Siamese 3: «No se encontró una solución» a 2 o 3 giros del resuelto | alta | arreglado | 3a13794 |
| OTR-4 | Axis, Ghost, Windmill y Fisher: ~80 s con las piezas resueltas y dos centros laterales vecinos a un cuarto de vuelta | alta | arreglado | c9afe4d |
| INT-1 | Si se cambia el editor mientras se busca, sale una solución que no resuelve ese estado | alta | arreglado | 2db37c7 |
| TUT-1 | 4x4 y 6x6: orden de colores de los centros equivocado (a la derecha va el naranja) | alta | arreglado | aaf5c31 |
| TUT-2 | 2x2 Ortega: el PBL «Diagonal arriba y contigua abajo» es el otro caso | alta | arreglado | d3350c6 |
| TST-1 | Un scramble muy sesgado de 2x2, Pyraminx, Skewb, shape mods o siameses pasa todos sus tests | alta | hecha (sesión «no perder lo pintado») | f0de9c9 |
| TST-2 | Ningún test comprueba `estaResuelto`, el juez de los tests de solver | alta | hecha (sesión «no perder lo pintado») | 5ce2434 |
| TST-4 | Casi ningún test resuelve estados a 1–3 giros del resuelto | alta | hecha (sesión «cubos casi resueltos») | — |
| WCA-3 | 4x4: ~1,5 % de los scrambles dan 170–220 giros tras 9–12 s | media-alta | arreglado | 28eaabd |
| NUC-4 | Bandaged 4x4 y 5x5: un cubo a 4 giros da 100–260 si entra con «Colocar piezas» | media | arreglado | 6d7c3db |
| WCA-2 | 4x4 y 6x6: un giro de L, D o B se resuelve con 11–17; en 5x5–7x7, dos anchos dan hasta 122 | media | hecha (sesión «cubos casi resueltos») | — |
| OTR-2 | Fisher: un giro de F o B se resuelve con 16 o 22 | media | hecha (sesión «cubos casi resueltos») | — |
| INT-2 | «Colocar piezas» en el móvil: la lista de piezas del hueco se corta y no se desplaza | media | arreglado | 874be2f |
| INT-3 | Bandaged: al editar bloques tras cambiar de tamaño se dibuja el cubo anterior | media | arreglado | 8c4d71e |
| INT-4 | Al dejar un puzzle mientras se resuelve, la búsqueda abandonada sigue y retrasa al siguiente | media | arreglado | 2db37c7 y sesión «no perder lo pintado» |
| INT-5 | Reproductor: pausar y reproducir enseguida deja dos bucles a la vez | media | arreglado | 9ce71d1 |
| INT-6 | Un enlace con un `%` suelto deja la página sin puzzle (también el tutorial bandaged) | media | arreglado | 29b4bd4 |
| INT-7 | Bandaged: «Resolver» mientras se editan los bloques da una solución que no se ve en el cubo | media | arreglado | 2db37c7 |
| INT-8 | El estado del editor se pierde sin aviso al ir al tutorial y volver, o al pulsar el chip del mismo puzzle | media | hecha (sesión «no perder lo pintado») | 076ce6b |
| TUT-3 | Shape mods: se llama error a un centro girado un cuarto de vuelta, y es normal | media | arreglado | 316927c |
| TUT-4 | 6x6: falta la paridad de una sola capa de aristas | media | arreglado | f4991d1 |
| TUT-5 | 3x3: `Fw R U R' U' Fw'` desde el punto da la línea, no la L | media | arreglado | 82a2135 |
| TUT-6 | 3x3, esquinas amarillas: con los faros detrás solo sirve Aa, y no se dice | media | arreglado | 82a2135 |
| TUT-7 | Skewb: se niega el caso final más frecuente (ciclo de cinco centros) | media | arreglado | 33a5e91 |
| TUT-8 | Pyraminx: la última capa calla el caso más frecuente | media | arreglado | 0b576ff |
| TST-3 | Si falla la importación de jsdom, los tests de la app se saltan y todo sale en verde | media | arreglado | 5b41e38 |
| TST-5 | Ningún test ve soluciones más largas en muchos puzzles, y nadie compara `tests/resultados/*.json` | media | arreglado | c2c5624 |
| TST-6 | `test:solo` dice «todo pasa» con Tutoriales o «Colocar piezas» rotos | media | arreglado | 5eaa65f |
| TST-7 | `comprobar-primer-resolver.py` sale con código 0 aunque falle, y puede no acabar | media | arreglado | 3573072 |
| TST-8 | La app no tiene tests de «Cancelar», de los siameses ni de tocar cosas mientras se resuelve | media | hecha (sesión «no perder lo pintado») | — |
| WCA-1 | 3x3: un tercio de los estados a 2–3 giros se resuelve con 7–10 | media-baja | hecha (sesión «cubos casi resueltos») | — |
| OTR-3 | Mirror Blocks: un giro de R, F, L o B se resuelve con 8 | media-baja | hecha (sesión «cubos casi resueltos») | — |
| NUC-2 | «Con tu cubo»: el motivo de un 3-ciclo imposible afirma algo falso | baja | arreglado | 673cfe8 |
| NUC-3 | «Con tu cubo»: el conjugado sale como conmutador con la forma vacía | baja | arreglado | 6276281 |
| WCA-4 | FTO y Square-1: mezclas muy cortas con hasta 11 y 27 movimientos | baja | hecha (sesión «cubos casi resueltos») | — |
| INT-9 | Panel «Colores»: tras escribir un nombre se pierde el primer clic, y el tabulador se sale | baja | arreglado | 748cbcf |
| INT-10 | Un valor inesperado de los bloques en localStorage impide arrancar la app | baja | arreglado | 29b4bd4 |
| TUT-9 | Bandaged «Dos barras»: la explicación de dónde quedan las barras es falsa | baja | arreglado | e7707fa |
| TUT-10 | Diagrama del Floppy: los volteos se dibujan como giros | baja | arreglado | 042a1b9 |
| TST-9 | Documentación que ya no es cierta (juntas) | baja | arreglado | 0295767 |
| TST-10 | Código que nadie usa (unos 15 nombres) | baja | hecha (sesión «no perder lo pintado») | — |

## Cómo se ha confirmado
Cada fallo se ha reproducido con su script o con un test nuevo que falla con el código de antes y pasa con el de ahora. TST-9 es
documentación: comprobada leyendo el código. Del bucle sin fin de TST-7 solo se vio el código, no se dejó colgado a propósito.

## Lo que no se cambia
- **INT-4 (c)**, solo con `file://`: el puzzle siguiente espera a que acabe la búsqueda abandonada. Por http se corta con una señal, sin matar
  el Worker (sesión «no perder lo pintado», `docs/decisiones/app-y-ui.md`).

## Medidas de los arreglos

| ID | Antes | Ahora |
|---|---|---|
| NUC-1 | un bloque `UF+F+DF`: sin solución tras 31 s | se resuelve (Kociemba desde los tres ejes) |
| NUC-4 | 4 giros o 104–125, según qué centro igual ocupa cada casilla | 4 siempre |
| OTR-1 | Siamese 3 a 2–3 giros: «no se encontró una solución» | todos los estados a 1–2 giros y los de 3 que fallaban |
| OTR-4 | dos centros a un cuarto de vuelta: ~80 s, 33 giros | 0,53 s como mucho en Node, 14 giros |
| WCA-3 | 198 scrambles del 4x4: media 58,8, máximo 223, 8 de más de 65; p90 4,2 s | media 53,2, máximo 58, ninguno; p90 2,1 s |
| INT-2 | móvil 390×844: 8 de 12 aristas alcanzables | todas, también a 360×640 y en apaisado |

## Propuestas (las mejoras, sin hacer)
Por orden de lo que más vale la pena:

1. **WCA-1 y OTR-3** — búsqueda óptima corta (tope de profundidad 8) antes de Kociemba en el 3x3 y el Mirror Blocks: un giro se
   resuelve con uno. Función ya hecha (`resolverOptimoKociemba`); ojo con `tests/kociemba-referencia.json`. Coste pequeño.
2. **OTR-2** — Fisher: probar las 8 variantes de volteos que no se ven: un giro de F o B sale en 1 (hoy 16–22) y la media baja de
   29,2 a 25,0. Coste medio: hay que repartir los nodos entre las variantes.
3. **TST-2 y TST-1** — tests del juez (`estaResuelto`) y del reparto de los scrambles (χ²). Son los dos huecos altos: hoy todo está
   bien, pero un fallo ahí no lo vería nadie. Coste medio, solo tests.
4. **TST-4** — un test con todos los estados a 1 giro y una muestra a 2 y 3 de cada puzzle, con su máximo. Habría visto seis de los
   hallazgos. Coste pequeño, mejor junto con WCA-1, WCA-2 y OTR-2.
5. **INT-8** — no perder lo pintado en el editor al ir al tutorial y volver, o al pulsar el chip del mismo puzzle. Coste medio.

Después: **WCA-2** (NxN a uno o dos giros), **TST-8** (tests de «Cancelar» y de los siameses en la app; lo de tocar cosas mientras se
resuelve ya tiene los suyos, con INT-1, INT-4 e INT-7), **WCA-4** (FTO y Square-1 casi resueltos) y **TST-10** (unos 15 nombres sin uso).

# Segunda parte: lo añadido desde el 23 de diciembre (28/12/2026)

Se revisó solo `git diff 542fe91..fca769a`, por áreas, y cada hallazgo se reprodujo antes de tocar nada. Resultado: **12 hallazgos y uno ya conocido, los 13 confirmados y
arreglados**; ninguno descartado ni pendiente. Ocho son fallos de la app o de los textos y cinco, de los tests. TST2-5 lo destapó la Action al cerrar.

| ID | Hallazgo | Gravedad | Estado | Commit |
|---|---|---|---|---|
| CLO-1 | Clover con jumbling: un enlace con `UF+77.88` o `UF+102.12` desde el resuelto da errores internos y deja el editor roto | alta | arreglado | 9f81766 |
| TUT2-1 | Tutorial del FTO: no dice qué cara va arriba; con 12 de las 24 formas de cogerlo no sale la primera etapa | media-alta | arreglado | bcba316 |
| CLO-2 | `?caso=UF+` con el `+` sin codificar se lee como UF, media vuelta, sin avisar | media | arreglado | 8eb7d19 |
| PUZ-1 | Mixup: una arista volteada suelta sale en 8 giros si es la FR y en 10–22 si es otra | media | arreglado | bfa365e |
| INT2-1 | Clover con jumbling: los giros del scramble se parten por el guion (`UL-` / `109.47`) y se leen como otro | media | arreglado | 65b469f |
| INT2-2 | Ctrl+Z en la portada o en Tutoriales deshace lo pintado sin que se vea | media | arreglado | 65b469f |
| GIR-1 | Cuboides (el ya conocido) y también Super Floppy: 32 giros con ' se animan 270° | baja | arreglado | e7ac31a |
| SOL-1 | El avance de una búsqueda abandonada se enseña como si fuera el de la siguiente | baja | arreglado | c6e9dbb |
| TST2-1 | Los tests de la notación no ven capas en gris, pies falsos ni nombres de capa cambiados | media | arreglado | f8589b9 |
| TST2-3 | Nada comprueba que el Clover con jumbling rechace una hoja en el sitio de otra | media | arreglado | 41bbc3d |
| TST2-2 | Se pueden invertir las reglas escritas del tutorial del FTO sin que falle nada | media-baja | arreglado | bcba316 |
| TST2-5 | El test de cortar la búsqueda al dejar un puzzle falla de vez en cuando: si el Siamese 3 al azar sale en menos de 200 ms (8 %), espera para siempre | media | arreglado | 1d7f585 |
| TST2-4 | Nada comprueba que un bandaged conserve la secuencia cargada al volver a él | baja | arreglado | 41bbc3d |

## Revisado y sin fallos
- Miles de estados de Kilominx, Mixup, Mastermorphix, Pyramorphix y Clover con jumbling (al azar, a pocos giros, girados enteros e imposibles), con cada solución aplicada giro a giro.
- Búsqueda corta en 3x3, Mirror, Fisher, NxN, FTO y Square-1; unos 250 scrambles de 5x5–7x7 con los centros por haz; y cortar la búsqueda en los 31 puzzles.
- Los puzzles nuevos de principio a fin en Chromium, a 360, 390, 768 y 1280 px, por http y `file://`.

## Sin revisar
- Firefox, Safari, un móvil de verdad, apaisado y sin WebGL; cancelar muy tarde en las búsquedas más largas.
- Sabotajes de `cercanos` y de parte de `app.test.mjs`.

## Propuestas (las tres, hechas en la sesión «remates del repaso», 28/12/2026)
1. **Mastermorphix cerca del resuelto**: a 4 giros, 19 de 40 estados salen con 35–40, porque la búsqueda corta con piezas iguales llega a 3. Subirla a 4 o 5.
2. **Dibujos de la notación que casi no enseñan su capa** (Megaminx D, BL y DBL; Pyraminx `b`): verlos desde detrás a partir de un 10 % de superficie visible, no del 2 %.
3. **Al ampliar un dibujo de la notación** queda un hueco en su fila y la tarjeta salta abajo: `grid-flow-row-dense`.
