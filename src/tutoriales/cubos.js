// @ts-check
// Tutoriales básicos de los cubos 2x2 y 3x3 (sesión «Tutorials»). Los algoritmos salen de src/aprender/algoritmos.js
// (los mismos que usa el modo aprender); aquí solo van las explicaciones y lo que dice cada uno (`efecto`), que
// comprueba tests/tutoriales.test.mjs sobre el modelo del puzzle. Textos propios.

import { OLL, OLL_ARISTAS, PLL, PRINCIPIANTES, OLL_2x2, PBL_2x2 } from '../aprender/algoritmos.js';

/** @import { Tutorial, AlgoritmoTutorial } from '../core/tipos.js' */

/** @param {string} nombre */
const pll = (nombre) => /** @type {{ alg: string }} */ (PLL.find((p) => p.nombre === nombre)).alg;
/** @param {number} n */
const oll = (n) => String(/** @type {{ alg: string | number }} */ (OLL.find((o) => o.n === n)).alg);

/** Notación común de los cubos (los párrafos; los giros dibujados los pone cada tutorial). */
const NOTACION_CUBO = [
  'Cada letra es una cara: U arriba, D abajo, R derecha, L izquierda, F delante y B detrás. La letra sola es un cuarto de vuelta en el sentido de las agujas del reloj, mirando esa cara de frente.',
  'Con apóstrofo (U\') el giro va al revés; con un 2 (U2) es media vuelta, y da igual el sentido.',
  'x, y y z giran el cubo entero (como R, U y F): no cambian nada del puzzle, solo cómo lo sujetas.',
];

// ---------- 3x3 ----------
/** Las 57 OLL (tabla plegada del 3x3). @type {AlgoritmoTutorial[]} */
const OLL_57 = OLL.filter((o, i, l) => o.n && l.findIndex((x) => x.n === o.n) === i)
  .map((o) => ({ nombre: `OLL ${o.n}${o.apodo ? ` (${o.apodo})` : ''}`, alg: String(o.alg), texto: '', efecto: { capa: 'U', orientaCara: 'U' } }));

/** @type {Tutorial} */
export const TUTORIAL_3x3 = {
  id: '3x3',
  nombre: '3x3',
  tipo: 'basico',
  puzzle: '3x3',
  herramienta: '#/wca/3x3',
  resumen: 'El cubo de siempre. Primero por capas, con cuatro algoritmos cortos; después, la idea de CFOP, el método de los speedcubers.',
  vista: 'z2',
  notacion: {
    texto: [...NOTACION_CUBO, 'En los dibujos el cubo está con el amarillo arriba y el verde delante, como en el resto del tutorial.'],
    giros: ['U', "U'", 'U2', 'R', "R'", 'L', 'F', 'D', 'B', 'y'],
  },
  partes: [
    {
      titulo: 'Método por capas',
      texto: ['Se resuelve de abajo arriba: la capa blanca, la del medio y la amarilla. Cada etapa respeta lo que ya está hecho, así que nunca hay que deshacer nada.'],
      etapas: [
        {
          titulo: 'Cruz blanca',
          texto: [
            'Las cuatro aristas blancas abajo, formando una cruz, y cada una con su otro color igual que el centro de su lado.',
            'No hace falta ningún algoritmo: lleva cada arista arriba encima de su centro y bájala con media vuelta (F2, R2…). Si queda al revés, sácala y vuelve a meterla desde el otro lado.',
          ],
          practicar: { metodo: 'principiantes', etapa: 'Cruz' },
        },
        {
          titulo: 'Esquinas blancas',
          texto: [
            'Las cuatro esquinas blancas, cada una entre sus dos centros. Pon la esquina arriba, justo encima de su hueco, y gira el cubo para tener ese hueco delante a la derecha.',
            'Repite R U R\' U\' hasta que la esquina baje bien colocada: como mucho cinco veces. Seis repeticiones dejan el cubo como estaba, así que nunca estropea nada para siempre.',
          ],
          algoritmos: [
            { nombre: 'R U R\' U\'', alg: PRINCIPIANTES.sexy, texto: 'Saca y mete la esquina de delante a la derecha; cada vez queda girada de otra forma. Con seis repeticiones todo vuelve a su sitio.', efecto: { orden: 6, enCara: { cara: 'D', n: 1 } }, inicio: 'resuelto' },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Primera capa' },
        },
        {
          titulo: 'Segunda capa',
          texto: [
            'Las cuatro aristas del medio (las que no tienen amarillo). Busca una arriba, gira U hasta que su color de delante coincida con el centro de delante, y mira hacia dónde tiene que bajar.',
            'Si una arista está en el medio pero mal puesta, sácala con cualquiera de los dos algoritmos y vuelve a meterla.',
          ],
          algoritmos: [
            { nombre: 'A la derecha', alg: PRINCIPIANTES.derecha, texto: 'Baja la arista de arriba delante al hueco de la derecha, sin romper la capa blanca.', efecto: { respeta: ['D'], cambia: { esquinas: 3, aristas: 5 } } },
            { nombre: 'A la izquierda', alg: PRINCIPIANTES.izquierda, texto: 'Lo mismo hacia el hueco de la izquierda.', efecto: { respeta: ['D'], cambia: { esquinas: 3, aristas: 5 } } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Segunda capa' },
        },
        {
          titulo: 'Cruz amarilla',
          texto: [
            'Arriba solo se miran las aristas con el amarillo hacia arriba: puede haber un punto, una «L» o una línea. Pon la L arriba a la izquierda (detrás e izquierda) o la línea horizontal y aplica el algoritmo; desde el punto, repítelo hasta tener la cruz.',
          ],
          algoritmos: [
            { nombre: 'Cruz', alg: PRINCIPIANTES.cruz.alg, texto: 'Cambia la forma de las aristas amarillas (punto → L → línea → cruz) sin tocar las dos primeras capas.', efecto: { capa: 'U', sinColor: { cara: 'U', tipo: 'aristas', n: 2 } } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Cruz amarilla' },
        },
        {
          titulo: 'Cara amarilla',
          texto: [
            'Ahora las esquinas, con el amarillo arriba. Con una sola esquina bien, ponla delante a la izquierda y aplica Sune; si no, gira U hasta que la esquina de delante a la izquierda tenga el amarillo mirando a la izquierda, y repite.',
          ],
          algoritmos: [
            { nombre: 'Sune', alg: PRINCIPIANTES.sune.alg, texto: 'Gira tres esquinas de arriba (y mueve aristas de arriba, que se colocan después). Respeta las dos primeras capas.', efecto: { capa: 'U', orientaCara: 'U' } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Cara amarilla' },
        },
        {
          titulo: 'Esquinas amarillas',
          texto: [
            'Cada esquina en su sitio. Si dos esquinas contiguas ya coinciden entre sí (faros), ponlas detrás; el algoritmo mueve las otras tres en ciclo. Si ninguna coincide, aplícalo una vez desde cualquier lado y vuelve a mirar.',
          ],
          algoritmos: [
            { nombre: 'Aa', alg: pll('Aa'), texto: 'Tres esquinas de arriba en ciclo; la cara amarilla y las aristas no cambian.', efecto: { capa: 'U', cambia: { esquinas: 3 }, caraIgual: ['U'] } },
            { nombre: 'Ab', alg: pll('Ab'), texto: 'El mismo ciclo, en el otro sentido.', efecto: { capa: 'U', cambia: { esquinas: 3 }, caraIgual: ['U'] } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Esquinas amarillas' },
        },
        {
          titulo: 'Aristas amarillas',
          texto: [
            'Las últimas: si hay una arista ya bien, ponla detrás y aplica uno de los dos ciclos; si ninguna está bien, aplica cualquiera y volverá a haber una.',
          ],
          algoritmos: [
            { nombre: 'Ua', alg: pll('Ua'), texto: 'Tres aristas de arriba en ciclo; las esquinas no se mueven.', efecto: { capa: 'U', cambia: { aristas: 3 }, caraIgual: ['U'] } },
            { nombre: 'Ub', alg: pll('Ub'), texto: 'El mismo ciclo, en el otro sentido.', efecto: { capa: 'U', cambia: { aristas: 3 }, caraIgual: ['U'] } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Aristas amarillas' },
        },
      ],
    },
    {
      titulo: 'CFOP',
      texto: [
        'El método de casi todos los speedcubers (Fridrich): las mismas capas, pero con menos movimientos y más algoritmos. Se aprende poco a poco: primero la cruz y el F2L intuitivo; la última capa, en dos pasos y después en uno.',
      ],
      etapas: [
        {
          titulo: 'Cruz',
          texto: ['La misma cruz blanca, pero pensada entera antes de empezar y hecha abajo desde el principio (en ocho giros o menos casi siempre).'],
          practicar: { metodo: 'cfop', etapa: 'Cruz' },
        },
        {
          titulo: 'F2L',
          texto: [
            'Las dos primeras capas a la vez, por parejas: cada esquina blanca con la arista que va a su lado. Se juntan arriba y se meten en su hueco con tres o cuatro giros, sin tocar los huecos ya hechos.',
            'Es intuitivo: busca dónde está cada pieza de la pareja y mueve solo la capa de arriba y el hueco libre.',
          ],
          practicar: { metodo: 'cfop', etapa: 'F2L' },
        },
        {
          titulo: 'OLL',
          texto: [
            'Toda la cara de arriba amarilla con un algoritmo. En dos pasos: primero la cruz (dos algoritmos) y después las esquinas (siete casos, entre ellos Sune). Hay 57 casos para hacerlo de una vez.',
          ],
          algoritmos: [
            ...OLL_ARISTAS.map((o, k) => ({ nombre: k ? 'Cruz desde el punto o la L' : 'Cruz desde la línea', alg: o.alg, texto: k ? 'Con capas anchas: desde la L la deja hecha (y desde el punto, la L).' : 'Desde la línea horizontal, la cruz.', efecto: { capa: 'U' } })),
            ...[21, 22, 23, 24, 25, 26, 27].map((n) => ({ nombre: `OLL ${n}${(OLL.find((o) => o.n === n) || { apodo: '' }).apodo ? ` (${(OLL.find((o) => o.n === n) || { apodo: '' }).apodo})` : ''}`, alg: oll(n), texto: 'Con la cruz hecha, deja la cara amarilla entera.', efecto: { capa: 'U', orientaCara: 'U' } })),
          ],
          tabla: { titulo: 'Las 57 OLL', algoritmos: OLL_57 },
          practicar: { metodo: 'cfop', etapa: 'OLL' },
        },
        {
          titulo: 'PLL',
          texto: ['Con la cara amarilla hecha, colocar las piezas de arriba con un algoritmo (21 casos). Para empezar bastan las A y las U (las del método por capas) más T e Y.'],
          algoritmos: [
            { nombre: 'T-perm', alg: pll('T'), texto: 'Intercambia dos esquinas (las de la derecha) y dos aristas (izquierda y derecha).', efecto: { capa: 'U', cambia: { esquinas: 2, aristas: 2 }, caraIgual: ['U'] } },
            { nombre: 'Y-perm', alg: pll('Y'), texto: 'Intercambia dos esquinas en diagonal y dos aristas.', efecto: { capa: 'U', cambia: { esquinas: 2, aristas: 2 }, caraIgual: ['U'] } },
          ],
          tabla: { titulo: 'Las 21 PLL', algoritmos: PLL.map((p) => ({ nombre: `${p.nombre}-perm`, alg: p.alg, texto: '', efecto: { capa: 'U', caraIgual: ['U'] } })) },
          practicar: { metodo: 'cfop', etapa: 'PLL' },
        },
      ],
    },
  ],
  fuentes: [
    'Método por capas: el de los folletos de los cubos y de la mayoría de guías de principiantes (cruz, esquinas, segunda capa y última capa en cuatro pasos).',
    'CFOP: Jessica Fridrich, «My system for solving Rubik\'s cube» (1997). Números de las OLL según el wiki de speedsolving.com.',
  ],
};

// ---------- 2x2 ----------
/** @type {Tutorial} */
export const TUTORIAL_2x2 = {
  id: '2x2',
  nombre: '2x2',
  tipo: 'basico',
  puzzle: '2x2',
  herramienta: '#/wca/2x2',
  resumen: 'Solo tiene esquinas: es como el 3x3 sin aristas ni centros. Por capas con tres algoritmos, o con el método Ortega.',
  vista: 'z2',
  notacion: {
    texto: [...NOTACION_CUBO, 'Como no hay centros, el color de cada cara lo marca la primera esquina que colocas.'],
    giros: ['U', "U'", 'U2', 'R', "R'", 'F', 'D', 'L', 'B'],
  },
  partes: [
    {
      titulo: 'Por capas',
      etapas: [
        {
          titulo: 'Primera capa',
          texto: [
            'Elige una esquina blanca y ponla abajo: ella decide qué color va en cada lado. Coloca las otras tres a su alrededor con R U R\' U\' repetido, como las esquinas blancas del 3x3.',
          ],
          algoritmos: [
            { nombre: 'R U R\' U\'', alg: PRINCIPIANTES.sexy, texto: 'Gira y baja la esquina de delante a la derecha. Seis veces seguidas dejan todo como estaba.', efecto: { orden: 6, enCara: { cara: 'D', n: 1 } }, inicio: 'resuelto' },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Primera capa' },
        },
        {
          titulo: 'Cara amarilla',
          texto: ['El amarillo arriba en las cuatro esquinas de arriba, con Sune: igual que en el 3x3, repetido si hace falta.'],
          algoritmos: [
            { nombre: 'Sune', alg: PRINCIPIANTES.sune.alg, texto: 'Gira tres esquinas de arriba sin tocar la capa de abajo.', efecto: { capa: 'U', orientaCara: 'U' } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Cara amarilla' },
        },
        {
          titulo: 'Esquinas amarillas',
          texto: ['Si dos esquinas de arriba ya encajan entre sí (faros), ponlas a la izquierda; la T-perm cambia las dos de la derecha. Si no hay faros, aplícala una vez y los habrá.'],
          algoritmos: [
            { nombre: 'T-perm', alg: pll('T'), texto: 'Intercambia las dos esquinas de la derecha de la capa de arriba; la cara amarilla no cambia.', efecto: { capa: 'U', cambia: { esquinas: 2 }, caraIgual: ['U'] } },
          ],
          practicar: { metodo: 'principiantes', etapa: 'Esquinas amarillas' },
        },
      ],
    },
    {
      titulo: 'Ortega',
      texto: ['Un método más rápido en tres pasos: una cara (sin mirar los lados), la cara de enfrente con un algoritmo y, al final, las dos capas a la vez.'],
      etapas: [
        {
          titulo: 'Cara',
          texto: ['Las cuatro esquinas blancas abajo con el blanco mirando abajo, aunque sus lados no coincidan. Es intuitivo y se hace en pocos giros.'],
          practicar: { metodo: 'ortega', etapa: 'Cara' },
        },
        {
          titulo: 'OLL',
          texto: ['La cara amarilla de una vez: son los siete casos de esquinas de la OLL del 3x3.'],
          algoritmos: OLL_2x2.map(([nombre, alg]) => ({ nombre, alg, texto: 'Deja la cara de arriba amarilla sin tocar la de abajo.', efecto: { capa: 'U', orientaCara: 'U' } })),
          practicar: { metodo: 'ortega', etapa: 'OLL' },
        },
        {
          titulo: 'PBL',
          texto: ['Las dos capas a la vez: mira si en cada una hay dos esquinas contiguas que encajan (o ninguna) y elige el algoritmo. Al final, ajusta U y D.'],
          algoritmos: PBL_2x2.map((p) => ({ nombre: p.nombre, alg: p.alg, texto: 'Coloca esquinas de arriba, de abajo o de las dos capas, sin perder las caras amarilla y blanca.', efecto: { caraIgual: ['U', 'D'] } })),
          practicar: { metodo: 'ortega', etapa: 'PBL' },
        },
      ],
    },
  ],
  fuentes: [
    'Ortega (también llamado Varasano): método de Víctor Ortega para el 2x2.',
    'Los algoritmos son los mismos del 3x3 (OCLL y PLL) que usan las guías de la comunidad.',
  ],
};
