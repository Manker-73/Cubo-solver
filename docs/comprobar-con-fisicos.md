# Lo que falta por comprobar con los puzzles físicos

La única lista (28/12/2026). Al comprobar algo, se quita de aquí y se apunta, con la fecha, en el fichero de su área de `docs/decisiones/`.
Cada enlace abre la web con esos giros ya hechos: compáralo con tu puzzle después de hacer los mismos desde el resuelto. «Horario» es
siempre mirando de frente lo que se gira.

## Clover Cube con jumbling
U arriba y F delante. Los botones tachados de «Girar a mano» son las aristas que la app da por bloqueadas. Las pruebas 1, 2 y 4 ya
coincidieron (23/12/2026); se conserva la numeración de `decisiones/clover.md`.

| # | Giros desde el resuelto | Qué debe verse | Enlace |
|---|---|---|---|
| 3 | UF horario hasta el segundo punto en que se suelta una vecina | 109,47° (algo más de 1/4 de vuelta). Libres UR y FL; bloqueadas UL y FR | [UF+109.47](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B109.47) |
| 5 | `UF+ UL+` (`+`: horario hasta el primer punto, 70,53°) | Bloqueadas UF, UR, BL y FL; las otras ocho, libres | [UF+ UL+](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B%20UL%2B) |
| 6 | `UF+ BL+ UL` (`UL`: media vuelta) | Bloqueadas UR, UB, FL y DL; las otras ocho, libres | [UF+ BL+ UL](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B%20BL%2B%20UL) |
| 7 | `UF+ DR+ FR DR- UF-` | Todos los giros se pueden hacer; acaba con forma de cubo, sin resolver, con los colores de la app | [UF+ DR+ FR DR- UF-](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=UF%2B%20DR%2B%20FR%20DR-%20UF-) |
| 8 | `FR- UL- UF FR+ UL+ UF` | Igual que la 7 | [FR- UL- UF FR+ UL+ UF](https://manker-73.github.io/Cubo-solver/#/otros/clover-jumbling?caso=FR-%20UL-%20UF%20FR%2B%20UL%2B%20UF) |

Y cinco preguntas:
- ¿Se bloquea algo que la app dé por libre (topes, clics, piezas de dentro)?
- ¿Se para también en ángulos raros (31,59°, 38,94°, 77,88°…) con varias aristas a medio girar?
- Y desde el resuelto, ¿se queda parado UF a 77,88° o a 102,12° de manera que gire otra arista? La app dice que ahí no se alinea nada y rechaza esos giros.
- ¿Hay una pieza escondida en cada esquina que se mueve con el giro?
- Un scramble de la app, hecho entero, ¿deja lo mismo que la imagen? ¿Y su solución lo resuelve?

## Siamese 3
Blanco arriba y naranja delante en los dos cubos, con la barra común detrás a la derecha del cubo A (el de los giros sin «b»). Colores,
comprobados el 28/12/2026.

**Qué capas giran.** Cubo A: solo F, L, M y S (no giran U, D, R, B ni E). Cubo B: solo bR, bB, bM y bS (no giran bU, bD, bF, bL ni bE).

| Giro | Qué debe verse en ese cubo | Enlace |
|---|---|---|
| `F` | La fila de delante de la cara blanca pasa a azul | [F](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=F) |
| `L` | La columna izquierda de la cara naranja pasa a blanco | [L](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=L) |
| `M` | La columna del medio de la cara naranja pasa a blanco (gira como L) | [M](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=M) |
| `S` | La fila del medio de la cara blanca pasa a azul (gira como F) | [S](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=S) |
| `bR` | La columna derecha de la cara naranja pasa a amarillo | [bR](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=bR) |
| `bB` | La fila de detrás de la cara blanca pasa a verde | [bB](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=bB) |
| `bM` | La columna del medio de la cara naranja pasa a blanco | [bM](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=bM) |
| `bS` | La fila del medio de la cara blanca pasa a azul | [bS](https://manker-73.github.io/Cubo-solver/#/siameses/siamese3?caso=bS) |

Y un scramble de la app entero: que deje lo mismo que la imagen.

## Siamese 6 (Óscar no lo tiene)
Rojo arriba y blanco delante en los dos cubos. Los colores son una decisión (la misma configuración que el Siamese 3 con el bloque más grande).

**Qué capas giran.** Cubo A: solo D, L y M. Cubo B: solo bU, bR y bM. El escalón, como en la imagen.

| Giro | Qué debe verse en ese cubo | Enlace |
|---|---|---|
| `D` | La fila de abajo de la cara blanca pasa a azul | [D](https://manker-73.github.io/Cubo-solver/#/siameses/siamese6?caso=D) |
| `L` | La columna izquierda de la cara blanca pasa a rojo | [L](https://manker-73.github.io/Cubo-solver/#/siameses/siamese6?caso=L) |
| `M` | La columna del medio de la cara blanca pasa a rojo | [M](https://manker-73.github.io/Cubo-solver/#/siameses/siamese6?caso=M) |
| `bU` | La fila de arriba de la cara blanca pasa a verde | [bU](https://manker-73.github.io/Cubo-solver/#/siameses/siamese6?caso=bU) |
| `bR` | La columna derecha de la cara blanca pasa a naranja | [bR](https://manker-73.github.io/Cubo-solver/#/siameses/siamese6?caso=bR) |
| `bM` | La columna del medio de la cara blanca pasa a rojo | [bM](https://manker-73.github.io/Cubo-solver/#/siameses/siamese6?caso=bM) |

## Kilominx
Blanco arriba, verde oscuro delante y rojo a la derecha. Los colores son los del Megaminx de Óscar: mirar también que el Kilominx los lleve igual.

| Giro | Qué debe verse | Enlace |
|---|---|---|
| `U` | Un quinto de vuelta horario: las dos pegatinas de arriba de la cara verde oscuro pasan a rojo | [U](https://manker-73.github.io/Cubo-solver/#/otros/kilominx?caso=U) |
| `R` | Dos pegatinas de la cara blanca pasan a verde oscuro | [R](https://manker-73.github.io/Cubo-solver/#/otros/kilominx?caso=R) |
| `F` | Dos pegatinas de la cara blanca pasan a morado, y dos de la roja, a blanco | [F](https://manker-73.github.io/Cubo-solver/#/otros/kilominx?caso=F) |

Y un scramble de la app entero: que deje lo mismo que la imagen.

## Shape Mods
- **Windmill** ([abrir](https://manker-73.github.io/Cubo-solver/#/shapemods/windmill)): blanco arriba. ¿El molinillo de la cara blanca gira en el mismo sentido que en la imagen (el espejo es otro
  puzzle)? ¿Y tiene cada lateral solo dos columnas, porque los cortes pasan por las aristas verticales?
- **Axis** ([abrir](https://manker-73.github.io/Cubo-solver/#/shapemods/axis)): ¿las dos esquinas de tres colores son blanco–verde–rojo y amarillo–azul–naranja? Hay marcas con otros colores.
- **Mastermorphix** ([abrir](https://manker-73.github.io/Cubo-solver/#/shapemods/mastermorphix)): el redondeo y el tamaño de los centros de cara (cortes a 1/5) están puestos a ojo.
  ¿Se parecen a los del tuyo? ¿Están los cuatro colores en el mismo orden (el del Pyraminx)?

## Puppet Cube V2 (oculto)
Sujeto con la esquina pequeña arriba, delante y a la derecha; amarillo arriba, naranja delante y azul a la derecha. Sin forzar ningún giro. `U2'` es media vuelta antihoraria.

| # | Giros desde el resuelto | Qué debe pasar | Enlace |
|---|---|---|---|
| 1 | `U F` | D solo gira un cuarto en sentido horario, igual que U. No estaba entre lo probado | [U F](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2?caso=U%20F) |
| 2 | `U R2 F U'` | De las seis caras solo queda libre un cuarto de cuatro: U y D en horario; F y B en antihorario. R y L, nada | [U R2 F U'](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2?caso=U%20R2%20F%20U%27) |
| 3 | `U2' R' F2' R F' R' F2' R2' U' R' U'` | Todos los giros pasan sin tocar nada y vuelve a ser un cubo, con dos bloques de 2x2 cambiados: arriba se ve azul delante a la izquierda y naranja detrás a la derecha | [Dos bloques](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2?caso=U2%27%20R%27%20F2%27%20R%20F%27%20R%27%20F2%27%20R2%27%20U%27%20R%27%20U%27) |
| 4 | `M U M' U2 M U M'` | Sigue siendo un cubo y solo cambian tres aristas de arriba: las de la derecha, delante y la izquierda | [Tres aristas](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2?caso=M%20U%20M%27%20U2%20M%20U%20M%27) |
| 5 | Un scramble de la app, entero | Ningún giro se bloquea en el sentido que dice, y queda como la imagen, junto y separado. Después, meter solo las esquinas con «Colocar piezas» y pulsar «Resolver» | [Abrir](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2) |
| 6 | La solución de ese scramble, sin sujetar la capa del medio en la fase 1 | Aunque se arrastre M, E o S, acaba en cubo con las esquinas en su sitio. En la parada, poner los colores que se ven; las preguntas solo giran M, E y S | [Abrir](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2) |
| 7 | La fase 2, sujetando la capa del medio en los giros de cara | Nunca hay más de una cara fuera de su sitio, nada se bloquea y acaba resuelto. ¿Se arrastra algo aun sujetándola? | [Abrir](https://manker-73.github.io/Cubo-solver/#/shapemods/puppet-v2) |

## Bandaged 3x3 con una barra
Con las piezas DFL, DL y DBL pegadas (vale con cinta): la barra de abajo a la izquierda. Son dos algoritmos encontrados por la app.

| Algoritmo | Giros | Qué debe verse | Enlace |
|---|---|---|---|
| `[D B U F, R]` | `D B U F R F' U' B' D' R'` | La barra no impide ningún giro. Solo cambian tres aristas: la de DR pasa a DF, la de DF a FR y la de FR a DR | [D B U F R F' U' B' D' R'](https://manker-73.github.io/Cubo-solver/#/bandaged?bloqueos=DFL.DL.DBL&caso=D%20B%20U%20F%20R%20F%27%20U%27%20B%27%20D%27%20R%27) |
| `[D F' L2 F D', R2]` | `D F' L2 F D' R2 D F' L2 F D' R2` | Igual, sin giros impedidos. Solo giran sobre sí mismas dos esquinas, UFR y DBR | [D F' L2 F D' R2 D F' L2 F D' R2](https://manker-73.github.io/Cubo-solver/#/bandaged?bloqueos=DFL.DL.DBL&caso=D%20F%27%20L2%20F%20D%27%20R2%20D%20F%27%20L2%20F%20D%27%20R2) |

Y los [consejos de los bandaged](https://manker-73.github.io/Cubo-solver/#/tutoriales/bandaged): ¿se entienden con el puzzle en la mano?

## Skewb 2x2
Resuelto, con blanco arriba, verde delante y rojo a la derecha. Vale con un vídeo en el que se vean estos giros. `URF` es la esquina de arriba a la derecha delante.

| # | Giros desde el resuelto | Qué debe verse | Enlace |
|---|---|---|---|
| 1 | Ninguno | En cada cara, ocho triángulos: cuatro en las esquinas y cuatro que forman un rombo. Los colores, los de un cubo de la WCA | [Resuelto](https://manker-73.github.io/Cubo-solver/#/otros/skewb-2x2) |
| 2 | `U` | Gira como un 2x2: la mitad de arriba de la cara verde pasa a rojo, con sus triángulos de centro | [U](https://manker-73.github.io/Cubo-solver/#/otros/skewb-2x2?caso=U) |
| 3 | `URF` (120° en sentido horario mirando la esquina) | Gira medio cubo: el rombo blanco pasa a verde, el rojo a blanco y el verde a rojo. Arriba, la esquina de detrás a la izquierda sigue blanca | [URF](https://manker-73.github.io/Cubo-solver/#/otros/skewb-2x2?caso=URF) |
| 4 | `U F' DFR' U UBR F' U UBR U' DFR'` | Solo tres triángulos de centro cambiados: uno verde arriba (delante a la derecha), uno blanco en la cara roja (abajo delante) y uno rojo en la verde (abajo a la derecha) | [Ciclo de tres](https://manker-73.github.io/Cubo-solver/#/otros/skewb-2x2?caso=U%20F'%20DFR'%20U%20UBR%20F'%20U%20UBR%20U'%20DFR') |
| 5 | Mezclado del todo, cualquier cara y cualquier esquina | Ningún giro se bloquea (en la WonderZ, los de esquina sí) | |
