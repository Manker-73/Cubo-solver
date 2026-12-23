<!-- índice: Decisiones: Kilominx (sección Otros) -->
> Parte de [DECISIONES.md](../../DECISIONES.md) (índice por áreas). Puzzles de la sección Otros, salvo el Clover (clover.md).

# Sesión «Kilominx» (23/12/2026)

## Fuentes
- **Posiciones**: 19!·3¹⁸/2 = **23.563.902.142.421.896.679.424.000** ≈ 2,36·10²⁵. Jaap's Puzzle Page la da para el Impossiball
  (`jaapsch.net/puzzles/impossi.htm`), que «is equivalent to a megaminx with only corners and no edges or centres»; Wikipedia
  (Impossiball) da la misma y dice que equivale al Kilominx. Jaap no tiene página del Kilominx.
- **Notación y scramble**: csTimer (`src/js/solver/megaminx.js`, `solveKlmCubie`; tipo `klmso`) mezcla con un estado aleatorio y
  lo escribe con las 12 caras U, R, F, L, BL, BR, DR, DL, DBL, B, DBR, D y los sufijos «», 2, 2', ': los mismos nombres que ya
  usaban las soluciones del Megaminx. No es puzzle de la WCA: no hay formato oficial (Pochmann es solo del Megaminx).
- No se pudieron leer el README de `kilosolver` (404) ni la wiki de speedsolving (403).

## Modelo
- Del Megaminx salen el dodecaedro, los nombres y colores de las caras y la red. `megaminx-geo.js` solo exporta algo más (`caras`).
- **Pegatinas**: cinco cometas por cara, hechas a mano (centro, dos medios de arista y vértice). Dos cometas vecinas no las separa
  ningún plano (el corte real es curvo), así que no salen de `construirPegatinas`: `crearGeoPuzzle` acepta ahora `pegatinas` ya hechas.
- Un test compara cada uno de los 48 giros, y secuencias de 40, con las esquinas del Megaminx.

## Orientación del puzzle entero
- Sin centros, nada dice qué cara es cuál: un estado son 60. **Se cuenta y se compara respecto a la esquina
  blanco-verde oscuro-rojo** (`respectoAEsquina` la lleva a U-F-R). Schreier–Sims: los giros dan 20!/2·3¹⁹ y las 60 rotaciones
  están dentro del grupo (no lo agrandan); entre 60, la cifra de Jaap.
- Por eso **se puede pintar en cualquier orientación sin reetiquetar nada**: las rotaciones son pares y no cambian la suma de giros,
  así que las dos restricciones (paridad y giro) se comprueban tal cual. «Resuelto» = cada cara de un color.
- Las 12 caras se pueden girar (no se fija una esquina quitando tres): las soluciones usan la notación de siempre y pueden acabar en
  otra orientación.
- **El scramble no es la solución al revés sin más**: si la solución acaba girada, su inversa desde el resuelto da el estado con los
  colores renombrados, no el elegido, y el reparto deja de ser uniforme. Se renombran las caras según cómo acaba. Lo encontró el
  test «exactos», con la primera versión.

## Solver (`kilominx-solver.js`)
- Tres fases, la misma división que csTimer: (1) las cinco esquinas de una cara, (2) cinco más con las seis caras que no la tocan,
  (3) las diez últimas con ⟨U, F, R⟩ (grupo completo, 10!/2·3⁹).
- **Tablas** (16 MB): fase 1, cuatro esquinas seguidas de una cara respecto a la primera (60³; vale para las 12 caras y sus cinco
  giros); fase 2, dos patrones de cuatro esquinas (45⁴ cada uno); fase 3, un patrón de cinco (7,3 M) que se consulta tres veces,
  girado 120° alrededor de U-F-R: entre las tres, las diez esquinas.
- **Combinar**: hasta 4.000 soluciones de la fase 1 (12 caras), 60.000 de la 2 (cada cara, en sus cinco giros) y la fase 3 por
  longitud total, en todas a la vez: la primera que sale es la más corta de esas combinaciones. No es óptimo.
- **Búsqueda directa** antes (IDA* con las 12 caras, 60.000 nodos): los estados a pocos giros salen con su solución más corta.
- Todo en nodos; si se acaban, siempre se termina la combinación más prometedora.
- Presupuesto elegido (60 estados): 1.500/6.000 → 20,95 giros y 109 ms; **4.000/60.000 → 20,63 y 241 ms**; 10.000/100.000 →
  20,55 y 509 ms (no compensa).

## Supuestos (por comprobar con un Kilominx físico)
- Colores: los del Megaminx de Óscar. Otras marcas pueden cambiarlos (se pueden personalizar, pero no el orden de las piezas).
