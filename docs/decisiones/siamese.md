<!-- índice: Decisiones: Siamese Cubes -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Siamese Cubes (Siamese 3 y Siamese 6), en orden cronológico.

# Sesión «Siamese Cubes» (20/12/2026)

## Modelo
- **Dos 3x3 que comparten un bloque que no se mueve nunca** (`src/puzzles/siames.js`, `crearSiames({ id, nombre,
  desplazamiento })`): el cubo B es el A desplazado; los cubitos de los dos forman la unión y el bloque es la
  intersección. Una capa que toca el bloque, aunque sea en parte, no gira en ninguno de los dos cubos; las demás giran
  con normalidad, cortes (M, E, S) incluidos. **Los giros legales salen de la geometría**, no están escritos a mano: para
  cada cubo, cada capa sin cubitos del bloque (más las capas anchas que la contienen: Lw = L + M). Cada giro se
  comprueba al construir: ninguno mueve una pegatina del bloque ni pasa una de un cubo al otro.
- **Estado**: colores de las pegatinas que se ven de la unión (Siamese 3: 94; Siamese 6: 86). Las caras tapadas por un
  cubito del otro cubo no son pegatinas; las del bloque se cuentan una vez (las de A).
- **Desplazamientos** (B = A + d, en el marco de la app: x = R, y = U, z = F): Siamese 3 `[2, 0, 2]`, Siamese 6
  `[2, 1, 0]`. Con esa geometría el Siamese 3 comparte la barra de la arista **de atrás a la derecha** del cubo A
  (UBR-BR-DBR), y por eso sus giros libres son L, M, F, S: el «z = 2» del prompt cuenta z hacia atrás. Es el mismo puzzle
  que con la barra delante (una rotación del conjunto); se eligió el marco en el que los giros coinciden con lo esperado.
- **Giros libres** (comprobados en el test contra la lista del prompt; coinciden):
  Siamese 3: A **L, M, F, S**; B **R, M, B, S**. Siamese 6: A **L, M, D**; B **R, M, U**. Más las anchas (Lw, Fw, bRw,
  bBw / Lw, bRw).
- **Colores**: los dos cubos con el esquema estándar del 3x3 (blanco U, verde F) y la misma orientación; las pegatinas
  del bloque son las mismas para los dos. ~~Supuesto~~: **no era así**; corregido el 28/12/2026 (al final).

## Notación
- Giros del cubo A con las letras de siempre; los del cubo B con una **«b» delante** (`bR` = R del cubo B, `bM'` = M' del
  cubo B, `bRw2`). M sigue a L, E a D y S a F, como en el 3x3. Una línea de ayuda en la herramienta (`notaScramble`) y
  en la descripción lo explica con los giros libres de cada cubo. Se descartaron `R'b`/`R_B` (se leen mal junto al
  apóstrofo) y los subíndices (no se escriben con el teclado).

## Grupo (Schreier–Sims, `tests/siameses.test.mjs`)
- **Siamese 3**: cada mitad **14.302.911.135.744.000 = 12!·5!·2¹⁰·3⁵**, exactamente la cifra de Jaap's Puzzle Page
  («Siamese Cubes»: las esquinas solo permiten PGL(2,5), 5!·3⁵). Total = el cuadrado (las mitades son independientes).
- **Siamese 6**: cada mitad **5.417.769.369.600** (no publicada: Jaap solo trata el tipo de la barra). Contrastada con el
  motor de bloqueos del 3x3 bandaged (`crear3x3Vendado` con el bloque 3x2x1, marco de los centros), que da la misma
  cifra; igual que para la barra con la cifra de Jaap. Las esquinas de cada mitad, también 5!·3⁵ (medido).
- Las dos mitades de cada puzzle tienen el mismo grupo (simetría), y la conjugación de la mitad B a la A lo confirma.

## Solver (`src/puzzles/siames-solver.js`)
- **Por qué no el de los bandaged**: el motor de bloqueos resuelve con Kociemba filtrando giros ilegales; su fase 2 usa
  cuartos de U/D y medias vueltas del resto. Con la barra del Siamese 3 el eje entero de U/D está bloqueado y la fase 2
  no encuentra nada (31 s sin solución). Con el Siamese 6 funcionaba (16–22 giros por mitad, ~3 s), pero un solo solver
  para los dos es más sencillo de mantener.
- **Dos fases por mitad**, con H1 = cuartos del eje con más capas libres + medias vueltas en los otros:
  Siamese 3 H1 = ⟨L, M, F2, S2⟩ (58.060.800; 246.343.680 cosets); Siamese 6 H1 = ⟨L, M, D2⟩ (691.200; 7.838.208 cosets).
  Fase 1 IDA* hasta H1 (la pertenencia se comprueba con una cadena de Schreier del subgrupo), fase 2 IDA* con giros de
  H1. Coordenadas genéricas por proyección (etiquetas + orientación respecto a una pegatina de las caras del eje de los
  cuartos), enumeradas por BFS con un índice hash propio; tablas de poda combinadas con un tope de tamaño.
- **Presupuesto en nodos, nunca de reloj** (3 millones, hasta 3 reintentos más largos); regla de sucesores canónica
  (mismo eje solo «capa 0 y luego capa 1»; tampoco tras el último giro de la fase 1). Las anchas cuentan como un giro.
- **El cubo B con las tablas del A**: se busca sola una rotación del cubo entero que lleva los giros libres de B a los de
  A (Siamese 3: tipo y2; Siamese 6: tipo z2) y se conjuga (L → bR, M → bM'…); las tablas se generan una vez.
- Medido (Node, 40 estados al azar): Siamese 3 tablas 2,1 s (4,9 MB), solución media **39,3** giros (19,8 + 19,5), máx.
  42, 1,25 s de media; Siamese 6 tablas 0,6 s (2,9 MB), solución media **40,4** (20,4 + 20,0), máx. 47, 0,19 s. En
  Chromium, en el Worker (360 px con CPU ×4, 768 y 1280): tablas del Siamese 3 1,8–4,9 s y del Siamese 6 0,5–2,4 s.
- **Scramble de estado aleatorio**: cada mitad, un elemento al azar de su grupo (`cadenaG.aleatorio`), resuelta e
  invertida; media 40,2 / 40,5 giros.

## Validador
- Por mitades: conteo de colores, pegatinas del bloque en su sitio, identificación de cada pieza de cada cubo (una pieza
  con los colores de una del bloque del otro cubo es «del otro cubo»; espejos, inexistentes y repetidas), giros de
  esquinas, volteos, paridad total y, al final, pertenencia al grupo con un mensaje que nombra los giros libres.
- **Lo que no se puede distinguir**: como los dos cubos tienen los mismos colores, una pieza de A y la misma de B se ven
  iguales; intercambiarlas da el mismo estado de colores y no importa para resolver. Solo se detecta «del otro cubo»
  cuando la pieza no existe en este cubo (las del bloque).

## App
- Sección **Siamese Cubes** (`#/siameses`, id interno `siamese`), con su color **turquesa** (`--color-turquesa:
  oklch(74% 0.13 195)`, #00c4c4) y texto `ink-950`: 9,16:1 (AAA), chip 11,6:1, igual en los dos temas (la tarjeta no
  cambia). Tutoriales pasa a ocupar dos columnas en escritorio para que la rejilla quede llena.
- Genérico, para cualquier puzzle: `ParteGiro3D.centro` (eje de giro que no pasa por el origen; lo usan la animación, el
  toque en 3D y los centros tras un giro), `progresoResolver` (avisos de progreso del solver con «Cancelar», que mata el
  Worker; un «Cancelar» antes de que la petición salga también vale).
- 2D: las dos redes lado a lado (el SVG del editor tiene un máximo de 520 × 340 px: una encima de la otra no da pegatinas
  más grandes); las caras tapadas, de fondo; el bloque con una marca discontinua dentro de la pegatina (se ve sobre
  cualquier color y en los dos temas) y, en la red de B, copias no editables de las pegatinas del bloque.
- «Colocar piezas»: una sección de la bandeja por cubo y tipo («Esquinas del cubo A»…); las piezas de un cubo no caben en
  los huecos del otro (sale solo de las órbitas). Las que no se mueven se colocan solas.

## Para Óscar (solo tiene el Siamese 3; lo que falta, en `docs/comprobar-con-fisicos.md`)
1. ~~Colores~~: respondido el 28/12/2026 (al final).
2. Siamese 3: ¿con la barra detrás a la derecha del cubo A giran L, M, F, S en A y R, M, B, S en B?
3. Siamese 6: ¿giran L, M, D en A y R, M, U en B, y el escalón de 5 columnas se ve como en la portada?
4. Sentido de los giros del cubo B (`bR` como el R normal de B mirándolo de frente) y si la «b» se lee bien.
5. Un scramble de la app sobre los cubos físicos deja lo mismo que la vista previa.

# Sesión «repaso general, parte 2» (23/12/2026)
- **OTR-1**: cerca del resuelto, la fase 1 más corta puede no tener ninguna fase 2 dentro del tope. Mientras no hay solución, la fase 2
  admite 14 giros, y el tercer intento, 60 en total; con una solución ya encontrada, los topes de siempre.

# Sesión «correcciones con los puzzles reales» (28/12/2026): colores
- **Óscar solo tiene el Siamese 3.** En el suyo, blanco y amarillo son opuestos en los dos cubos y el bloque es la arista verde–roja de un
  cubo y la naranja–azul del otro. Con blanco arriba, los dos cubos llevan F naranja, R verde, B rojo, L azul (D amarillo).
- **Siamese 6**: la misma configuración con el bloque más grande (decisión de Óscar, sin cubo con el que comprobarla): F blanco, B amarillo,
  U rojo, R verde, D naranja, L azul. El bloque lleva la arista UR de A (verde–roja), que es la DL de B (naranja–azul).
- `crearSiames` recibe `colores` (nombres de las caras U R F D L B). Solo cambia la paleta; estados, giros y enlaces, iguales. Dos tests:
  las piezas del bloque en cada cubo y que las ocho esquinas son las del 3x3 (en un espejo, los colores irían en el otro sentido).
