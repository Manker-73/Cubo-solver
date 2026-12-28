// @ts-check
// Tutoriales de Pyraminx, Skewb, Square-1 y Megaminx (sesión «Tutorials»). Los algoritmos salen de
// src/tutoriales/algoritmos.js, comprobados en tests/tutoriales.test.mjs. Textos propios.

import { ULTIMA_CAPA_PYRAMINX, SKEWB, SQUARE1, MEGAMINX } from './algoritmos.js';

/** @import { Tutorial } from '../core/tipos.js' */

/** @type {Tutorial} */
export const TUTORIAL_PYRAMINX = {
  id: 'pyraminx',
  nombre: 'Pyraminx',
  tipo: 'basico',
  puzzle: 'pyraminx',
  herramienta: '#/wca/pyraminx',
  resumen: 'Una pirámide con muy pocas piezas: las puntas y los centros se colocan con un giro cada uno, y el resto son seis aristas.',
  notacion: {
    texto: [
      'Se sujeta con una cara delante y otra abajo. U, L, R y B son los vértices de arriba, izquierda, derecha y atrás: cada letra gira las dos capas de ese vértice un tercio de vuelta, en el sentido de las agujas del reloj mirando el vértice desde fuera; con \' al revés.',
      'En minúscula (u, l, r, b) solo gira la punta.',
    ],
    giros: ['U', "U'", 'L', "L'", 'R', "R'", 'B', "B'", 'u', "u'", 'l', 'r', 'b'],
  },
  partes: [{
    titulo: 'Por capas',
    texto: ['Las puntas y los centros están siempre junto a su vértice, así que se arreglan primero y nunca se pierden: luego solo quedan las aristas.'],
    etapas: [
      { titulo: 'Puntas', texto: ['Gira cada punta (su letra en minúscula) hasta que sus colores coincidan con los de la pieza central que tiene debajo. Como mucho un giro cada una.'] },
      { titulo: 'Centros', texto: ['Elige el color de abajo y gira los vértices L, R y B para que sus piezas centrales lo tengan hacia abajo. Así quedan también a juego entre sí.'] },
      { titulo: 'Primera capa', texto: ['Coloca las tres aristas de abajo entre las piezas centrales, de una en una. Con la arista arriba, un giro de U la pone encima de su hueco y se baja con tres giros: apartar el vértice de al lado, girar U y devolver el vértice.'] },
      {
        titulo: 'Última capa',
        texto: [
          'Quedan las tres aristas de arriba. Gira U para ver cuántas encajan: pueden estar en ciclo, en su sitio con dos volteadas o las dos cosas a la vez, que es lo más frecuente (la mitad de los casos).',
          'Si solo es una de las dos cosas, basta su algoritmo. Si son las dos, haz primero el ciclo, ajusta U y voltea después las dos que queden al revés. Al final, ajusta U.',
        ],
        algoritmos: [
          { nombre: 'Ciclo de tres aristas', alg: ULTIMA_CAPA_PYRAMINX[0].alg, texto: 'Mueve las tres aristas de arriba en ciclo sin tocar la capa de abajo.', efecto: { respeta: ['D'], cambia: { aristas: 3 } } },
          { nombre: 'Ciclo al revés', alg: ULTIMA_CAPA_PYRAMINX[1].alg, texto: 'El mismo ciclo en el otro sentido.', efecto: { respeta: ['D'], cambia: { aristas: 3 } } },
          { nombre: 'Voltear dos aristas', alg: ULTIMA_CAPA_PYRAMINX[4].alg, texto: 'Voltea dos aristas de arriba sin moverlas de sitio.', efecto: { respeta: ['D'], cambia: { aristas: 2 }, soloGiran: true } },
        ],
      },
    ],
  }],
  fuentes: ['Método por capas (puntas, centros, primera capa y última capa), el de principiantes más extendido.'],
};

/** @type {Tutorial} */
export const TUTORIAL_SKEWB = {
  id: 'skewb',
  nombre: 'Skewb',
  tipo: 'basico',
  puzzle: 'skewb',
  herramienta: '#/wca/skewb',
  resumen: 'Gira por las esquinas, cortando el cubo por la mitad en diagonal. Una capa, las esquinas de la otra con el sledgehammer y los centros.',
  notacion: {
    texto: [
      'Cada giro mueve medio cubo alrededor de una esquina, un tercio de vuelta. Con la notación de la WCA, R, U, L y B giran alrededor de las esquinas de abajo a la derecha detrás, arriba a la izquierda detrás, abajo a la izquierda delante y abajo a la izquierda detrás; con \' al revés.',
      'La esquina de arriba a la derecha delante no se mueve nunca: sirve de referencia.',
    ],
    giros: ['R', "R'", 'U', "U'", 'L', "L'", 'B', "B'"],
  },
  partes: [{
    titulo: 'Por capas',
    etapas: [
      { titulo: 'Primera capa', texto: ['Un centro y sus cuatro esquinas, con los colores de los lados a juego. Es intuitivo: cada esquina se coloca con dos o tres giros sin mover las anteriores.'] },
      {
        titulo: 'Esquinas de la otra capa',
        texto: ['Con la capa hecha arriba, las cuatro esquinas de abajo ya están en su sitio: solo pueden estar giradas. El sledgehammer (cuatro giros) las gira sin tocar la capa de arriba; repítelo, también desde otro lado, hasta que todas tengan su color hacia abajo.'],
        algoritmos: [
          { nombre: 'Sledgehammer', alg: SKEWB.sledgehammer, texto: 'Gira esquinas de abajo (y mueve centros) sin tocar la capa de arriba.', efecto: { respeta: ['U'], orden: 6 } },
          { nombre: 'Sledgehammer espejo', alg: SKEWB.sledgehammerEspejo, texto: 'El mismo con la otra mano.', efecto: { respeta: ['U'], orden: 6 } },
        ],
      },
      {
        titulo: 'Centros',
        texto: [
          'Con todas las esquinas bien, solo quedan centros: tres en ciclo, dos parejas cambiadas o, lo más frecuente (24 de las 60 colocaciones), los cinco en ciclo. Estos algoritmos mueven solo centros: las esquinas salen y vuelven a su sitio.',
          'Con un solo algoritmo salen los casos que coinciden con él: tres centros que comparten una esquina o dos parejas de centros opuestos. Sujeta el cubo hasta que encaje. En los demás, aplica «Tres centros» a tres de los que están mal y vuelve a mirar: eligiendo bien, nunca hacen falta más de cuatro algoritmos.',
        ],
        algoritmos: [
          { nombre: 'Tres centros', alg: SKEWB.centros3, texto: 'Tres centros que comparten una esquina, en ciclo; nada más cambia.', efecto: { cambia: { centros: 3 } } },
          { nombre: 'Dos parejas', alg: SKEWB.centros2y2, texto: 'Dos parejas de centros opuestos intercambiadas (arriba con abajo e izquierda con derecha); nada más cambia.', efecto: { cambia: { centros: 4 } } },
        ],
      },
    ],
  }],
  fuentes: ['Método por capas del Skewb (primera capa, esquinas con sledgehammer y centros), el de principiantes habitual; notación de la WCA.', 'Los algoritmos de centros los ha buscado el solver de la app (los más cortos para cada caso).'],
};

/** @type {Tutorial} */
export const TUTORIAL_SQUARE1 = {
  id: 'square1',
  nombre: 'Square-1',
  tipo: 'basico',
  puzzle: 'square1',
  herramienta: '#/wca/square1',
  resumen: 'Cambia de forma: primero se devuelve a cubo y después se orientan y colocan las piezas sin perder esa forma.',
  notacion: {
    texto: [
      '(x,y) gira la capa de arriba x doceavos de vuelta y la de abajo y doceavos (30° cada uno; negativo, al revés). Una esquina ocupa dos doceavos y una arista uno.',
      '/ gira media vuelta la mitad derecha del puzzle. Solo se puede si ninguna pieza atraviesa el corte.',
    ],
    giros: ['(3,0)', '(-3,0)', '(6,0)', '(1,0)', '(0,3)', '(0,-3)', '(-3,3)', '/'],
    otros: [{
      titulo: 'Los demás giros de los algoritmos',
      plegado: true,
      giros: ['(0,2)', '(0,-2)', '(0,5)', '(1,1)', '(2,2)', '(4,4)', '(1,4)', '(4,1)', '(1,-4)', '(1,-5)', '(2,-2)', '(3,-2)', '(3,-4)', '(4,-4)', '(5,2)', '(6,-2)',
        '(-1,2)', '(-1,3)', '(-1,5)', '(-1,6)', '(-1,-4)', '(-3,4)', '(-3,6)', '(-3,-2)'],
    }],
  },
  partes: [{
    titulo: 'Principiantes',
    texto: ['Casi todos los algoritmos se hacen con el puzzle en forma de cubo: por eso es lo primero. La paridad (dos aristas cambiadas solas) se deja para el final.'],
    etapas: [
      { titulo: 'Forma de cubo', texto: ['Sin mirar colores: junta en una capa las esquinas que puedas, pásalas a un lado del corte y ve llevando la otra capa a la misma forma. Cada forma tiene su camino corto; al principio basta con probar giros y / hasta tener dos cuadrados.'] },
      {
        titulo: 'Orientar esquinas',
        texto: ['Las cuatro esquinas de arriba con el color de arriba, y las de abajo abajo. Este algoritmo cambia dos esquinas de arriba por dos de abajo sin perder la forma.'],
        algoritmos: [{ nombre: 'Esquinas entre capas', alg: SQUARE1.esquinasEntreCapas, texto: 'Cambia dos esquinas de arriba por dos de abajo.', efecto: { square1: { esquinas: 4, aristas: 0 } } }],
      },
      {
        titulo: 'Orientar aristas',
        texto: ['Lo mismo con las aristas, sin deshacer las esquinas.'],
        algoritmos: [{ nombre: 'Aristas entre capas', alg: SQUARE1.aristasEntreCapas, texto: 'Cambia dos aristas de arriba por dos de abajo (solo tres barras).', efecto: { square1: { esquinas: 0, aristas: 4 } } }],
      },
      {
        titulo: 'Permutar esquinas',
        texto: ['Cada esquina a su sitio dentro de su capa. Como en el Ortega del 2x2: mira en cada capa si hay dos esquinas contiguas que ya encajan.'],
        algoritmos: [
          { nombre: 'Contiguas', alg: SQUARE1.esquinasContiguas, texto: 'Intercambia dos esquinas contiguas arriba y dos abajo.', efecto: { square1: { esquinas: 4, aristas: 0 } } },
          { nombre: 'Diagonal', alg: SQUARE1.esquinasDiagonal, texto: 'Intercambia dos esquinas en diagonal arriba y dos abajo.', efecto: { square1: { esquinas: 4, aristas: 0 } } },
        ],
      },
      {
        titulo: 'Paridad',
        texto: ['Si al final quedan dos aristas cambiadas solas, no hay forma de arreglarlo sin salir de la forma de cubo: es la paridad, con su algoritmo largo. Mejor hacerlo antes de permutar las aristas.'],
        algoritmos: [{ nombre: 'Paridad', alg: SQUARE1.paridad, texto: 'Intercambia dos aristas opuestas de arriba y nada más.', efecto: { square1: { esquinas: 0, aristas: 2 } } }],
      },
      {
        titulo: 'Permutar aristas',
        texto: ['Las aristas a su sitio, como la PLL de un 3x3: tres en ciclo o dos parejas.'],
        algoritmos: [
          { nombre: 'Ciclo de tres aristas', alg: SQUARE1.cicloAristas, texto: 'Tres aristas de arriba en ciclo.', efecto: { square1: { esquinas: 0, aristas: 3 } } },
          { nombre: 'Dos parejas', alg: SQUARE1.dosParesAristas, texto: 'Dos parejas de aristas opuestas de arriba intercambiadas.', efecto: { square1: { esquinas: 0, aristas: 4 } } },
        ],
      },
    ],
  }],
  fuentes: ['Método de principiantes por pasos (forma, orientación, permutación y paridad), el habitual del Square-1; notación de la WCA.', 'Los algoritmos los ha buscado el solver de la app: los de menos barras (/) para cada caso.'],
};

/** @type {Tutorial} */
export const TUTORIAL_MEGAMINX = {
  id: 'megaminx',
  nombre: 'Megaminx',
  tipo: 'basico',
  puzzle: 'megaminx',
  herramienta: '#/wca/megaminx',
  resumen: 'Doce caras de cinco lados, pero se resuelve como un 3x3 por capas, con más pasos intuitivos y los mismos trucos en la última capa.',
  notacion: {
    texto: [
      'Para resolverlo se nombran las caras: U arriba, F delante, R y L a los lados, BR y BL detrás arriba, D abajo y las de la fila de abajo (DR, DBR, B, DBL, DL).',
      'Una letra gira esa cara una quinta parte de vuelta (72°) en el sentido de las agujas del reloj; con \' al revés; R2 son dos quintos (144°) y R2\', dos al revés.',
      'Los scrambles usan otra notación (R++, D--), que gira medio puzzle: no se usa para resolver.',
    ],
    giros: ['R', "R'", 'R2', "R2'", 'U', "U'", 'U2', "U2'", 'F', "F'", 'L', "L'", 'DR', "DR'"],
    otros: [{ titulo: 'Las demás caras', plegado: true, giros: ['BR', 'BL', 'D', 'DL', 'DBR', 'B', 'DBL'] }],
  },
  partes: [{
    titulo: 'Por capas',
    texto: ['Como un 3x3 de principiantes, pero con más capas: la cara de abajo, la fila de en medio en dos partes y la última capa con cuatro algoritmos.'],
    etapas: [
      { titulo: 'Estrella y primera cara', texto: ['Las cinco aristas de la cara de abajo (una estrella) y después sus cinco esquinas, como la cruz y las esquinas del 3x3. Las esquinas se meten repitiendo R U R\' U\'.'], algoritmos: [{ nombre: 'R U R\' U\'', alg: MEGAMINX.sexy, texto: 'Como en el 3x3: saca y mete la esquina de delante a la derecha; seis veces vuelven al principio.', efecto: { orden: 6 }, inicio: 'resuelto' }] },
      { titulo: 'Capas del medio', texto: ['Las aristas y esquinas de las dos filas de en medio, cara a cara. Es lo más largo y casi todo intuitivo: junta cada esquina con su arista y mételas como en el F2L.', 'Las aristas de la última fila (las que tocan la cara de arriba) se meten como en la segunda capa del 3x3.'], algoritmos: [{ nombre: 'Arista a la derecha', alg: MEGAMINX.derecha, texto: 'Baja la arista de arriba al hueco entre F y R sin tocar nada de la mitad de abajo.', efecto: { respeta: ['D', 'DR', 'DBR', 'B', 'DBL', 'DL'] } }] },
      { titulo: 'Estrella de arriba', texto: ['Las cinco aristas de arriba con su color hacia arriba. Como la cruz amarilla del 3x3, con el mismo algoritmo repetido hasta tener la estrella.'], algoritmos: [{ nombre: 'Estrella', alg: MEGAMINX.estrella, texto: 'Cambia la orientación de dos aristas de arriba sin tocar el resto.', efecto: { capa: 'U', sinColor: { cara: 'U', tipo: 'aristas', n: 2 } } }] },
      { titulo: 'Aristas de arriba', texto: ['Cada arista a su sitio, con Sune: mueve tres aristas en ciclo. Las esquinas se descolocan, pero aún no importan.'], algoritmos: [{ nombre: 'Sune', alg: MEGAMINX.sune, texto: 'Tres aristas de arriba en ciclo (y esquinas de arriba, que se arreglan después).', efecto: { capa: 'U', cambia: { esquinas: 4, aristas: 3 }, sinColor: { cara: 'U', tipo: 'aristas', n: 0 } } }] },
      { titulo: 'Esquinas de arriba', texto: ['Cada esquina a su sitio (aunque esté girada) con un ciclo de tres esquinas que no toca las aristas.'], algoritmos: [{ nombre: 'Ciclo de esquinas', alg: MEGAMINX.esquinas, texto: 'Tres esquinas de arriba en ciclo; las aristas no se mueven.', efecto: { capa: 'U', cambia: { esquinas: 3 } } }] },
      { titulo: 'Girar las esquinas', texto: ['Con la esquina que falta delante a la derecha, repite R\' DR\' R DR hasta que tenga el color de arriba arriba (dos o cuatro veces); gira solo U para traer la siguiente y repite. La mitad de abajo se desordena por el camino y vuelve sola al terminar la última esquina.'], algoritmos: [{ nombre: 'Girar esquina', alg: MEGAMINX.girarEsquina, texto: 'De la capa de arriba solo toca la esquina de delante a la derecha; seis veces dejan todo como estaba.', efecto: { orden: 6, enCara: { cara: 'U', n: 1 } }, inicio: 'resuelto' }] },
    ],
  }],
  fuentes: ['Método por capas del Megaminx (estrella, primera cara, capas del medio y última capa en cuatro pasos), el habitual para principiantes.', 'Notación de Megaminx para resolver: caras U, F, R, L, BR, BL, D…, de 72°.'],
};
