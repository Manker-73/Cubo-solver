# Prototipos de la investigación del Clover Cube (noche 18)

Rama `investigacion/clover`, sin fusionar. El informe está en main: `docs/investigacion-clover.md`.
Nada de aquí lo usa la app. Requisitos: Node ≥ 20; para las capturas, Python con Playwright y Chrome instalado
(o `CHROME=/ruta/al/navegador`).

Modelo común (`geo.mjs`): cubo [-1, 1]³; para cada arista, una esfera de centro s·a (a = eje de la arista) y radio r;
lo que gira es lo que queda dentro. Por defecto la esfera pasa por los centros de las dos caras vecinas
(r² = 1 + s² − √2·s). **s < √2: las esquinas no se mueven (Clover)**; s > √2: Curvy Copter; s → ∞: Helicopter.

| Prototipo | Qué responde | Cómo reproducirlo | Tiempo |
|---|---|---|---|
| `piezas.mjs` | piezas, pegatinas, grupo con giros de 180° y ángulos de jumbling | `node investigacion/clover/piezas.mjs` (o `... piezas.mjs 1.0`) | ~1 s |
| `paridades.mjs` | transposiciones de cada giro por órbita (por qué el recuento de Jaap del Curvy Copter sale la mitad) | `node investigacion/clover/paridades.mjs 2.5` | ~1 s |
| `barrido.mjs` | qué piezas salen según s y r (qué hay que medir) | `node investigacion/clover/barrido.mjs` | ~5 s |
| `jumbling.mjs` | ejes libres según la forma; BFS de formas | `node investigacion/clover/jumbling.mjs 1.0 7 600000` (Clover) · `TODOS=1 CANON=48 node ... jumbling.mjs 2.5 40 2000000` (Curvy, para comparar con Galla) | de segundos a horas |
| `secuencias.mjs` | algoritmos jumbling de Jaap: legalidad, forma final y piezas que cambian de órbita | `node investigacion/clover/secuencias.mjs 1.0` | ~3 s |
| `solver.mjs` | solver óptimo sin jumbling (IDA* + tablas de pares de órbitas); `CENTROS=1` solo centros; `FASES=1 D=8` tabla de la fase de aristas | `CENTROS=1 DETALLE=1 node investigacion/clover/solver.mjs 20 1` · `FASES=1 CENTROS=1 D=8 node --max-old-space-size=8000 investigacion/clover/solver.mjs 1 1` | 30 s · 20 s (8 GB) |
| `minkwitz.mjs` | solver por tablas de Minkwitz (`src/core/minkwitz.js`) | `node investigacion/clover/minkwitz.mjs 200 3000` | ~4 s |
| `malla.mjs`, `escenas.mjs`, `escenas-def.mjs`, `dibujo/index.html`, `captura.py` | dibujo con superficies curvas en WebGL | `node investigacion/clover/escenas.mjs && python investigacion/clover/captura.py` (PNG en `capturas/`) | ~1 min |
| `comprobar-escenas.mjs` | que las escenas del dibujo solo usan giros permitidos | `node investigacion/clover/comprobar-escenas.mjs` | ~3 s |

`resultados/`: salidas de las BFS largas (`bfs-helicopter.txt` está cortada: se paró a mano al ver que daba lo mismo que
el Curvy Copter por profundidad).
