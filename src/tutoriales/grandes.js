// @ts-check
// Tutoriales de los cubos grandes, 4x4–7x7 (sesión «Tutorials»): reducción a un 3x3, emparejar aristas y paridades.
// Los algoritmos salen de src/tutoriales/algoritmos.js, comprobados en tests/tutoriales.test.mjs). Textos propios.

import { EMPAREJAR_ARISTAS, PARIDAD_ARISTA_5, PARIDAD_OLL_4, PARIDAD_PLL_4, PARIDADES_GRANDES } from './algoritmos.js';

/** @import { Tutorial, AlgoritmoTutorial, EtapaTutorial } from '../core/tipos.js' */

const RESUMEN = {
  4: 'Sin centro fijo ni aristas de una pieza: se reduce a un 3x3 (centros, aristas emparejadas) y aparecen dos paridades que el 3x3 no tiene.',
  5: 'Como el 4x4, pero con centro fijo: los centros tienen X y cruz, cada arista tiene tres piezas y hay una sola paridad, al emparejar.',
  6: 'Reducción con centros de 4x4 y aristas de cuatro piezas. Las paridades del 4x4, con capas anchas de tres, y las de una capa de aristas, como en el 7x7.',
  7: 'El más grande de la WCA: centros de 5x5 y aristas de cinco piezas, con la paridad de aristas del 5x5 en cada capa.',
};

/**
 * @param {number} N
 * @returns {Tutorial}
 */
function tutorialGrande(N) {
  const id = `${N}x${N}`;
  const impar = N % 2 === 1;
  /** @type {AlgoritmoTutorial[]} */
  const emparejar = [
    { nombre: 'Emparejar', alg: EMPAREJAR_ARISTAS[0].alg, texto: 'El giro ancho alinea dos piezas de la misma arista, R U R\' F R\' F\' R cambia lo que hay en el hueco de delante a la derecha (lo voltea y mueve aristas de arriba) y el giro ancho de vuelta devuelve los centros a su sitio. No toca los centros.', efecto: { sinCambiar: ['centros'], mueve: ['aristas'] }, inicio: 'resuelto' },
    { nombre: 'Emparejar dos', alg: EMPAREJAR_ARISTAS[4].alg, texto: 'El mismo esquema, más corto: giro ancho, cambiar la arista del hueco y giro ancho de vuelta. Tampoco toca los centros.', efecto: { sinCambiar: ['centros'], mueve: ['aristas'] }, inicio: 'resuelto' },
  ];
  if (N >= 6) emparejar.push({ nombre: 'Emparejar (capa 3)', alg: "3Uw' R U R' F R' F' R 3Uw", texto: 'Lo mismo moviendo tres capas: junta las piezas de la tercera capa de la arista.', efecto: { sinCambiar: ['centros'], mueve: ['aristas'] }, inicio: 'resuelto' });
  /** @type {AlgoritmoTutorial[]} */
  const paridades = N === 4 ? [
    { nombre: 'Paridad OLL', alg: PARIDAD_OLL_4, texto: 'Voltea la arista de arriba delante entera (sus dos piezas). Solo cambia la capa de arriba.', efecto: { capa: 'U', sinColor: { cara: 'U', tipo: 'aristas', n: 2 } } },
    { nombre: 'Paridad PLL', alg: PARIDAD_PLL_4, texto: 'Intercambia dos aristas enteras de arriba (y mueve esquinas de arriba, que se colocan con la PLL). La cara de arriba sigue de su color.', efecto: { capa: 'U', caraIgual: ['U'] } },
  ] : N === 5 ? [
    { nombre: 'Paridad de aristas', alg: PARIDAD_ARISTA_5.alg, texto: 'Cambia entre sí las dos piezas de los lados de la arista de arriba delante (la del medio no se mueve). No toca nada más.', efecto: { capa: 'U', cambia: { aristas: 2 }, soloGiran: true } },
  ] : N === 6 ? [
    { nombre: 'Paridad de aristas (capa 2)', alg: PARIDADES_GRANDES.arista7capa2, texto: 'Al emparejar: cambia entre sí las dos piezas de fuera (segunda capa) de la arista de arriba delante. No toca nada más.', efecto: { capa: 'U', cambia: { aristas: 2 }, soloGiran: true } },
    { nombre: 'Paridad de aristas (capa 3)', alg: PARIDADES_GRANDES.arista7capa3, texto: 'La misma con la capa 3 (3Rw Rw\' en lugar de Rw R\'): las dos piezas de dentro.', efecto: { capa: 'U', cambia: { aristas: 2 }, soloGiran: true } },
    { nombre: 'Paridad OLL (6x6)', alg: PARIDADES_GRANDES.oll6, texto: 'La del 4x4 con 3Rw: voltea las cuatro piezas interiores de la arista de arriba delante. Solo cambia la capa de arriba.', efecto: { capa: 'U', sinColor: { cara: 'U', tipo: 'aristas', n: 4 } } },
    { nombre: 'Paridad PLL (6x6)', alg: PARIDADES_GRANDES.pll6, texto: 'La del 4x4 con 3Rw y 3Uw: intercambia las partes interiores de dos aristas de arriba. La cara de arriba sigue de su color.', efecto: { capa: 'U', caraIgual: ['U'] } },
  ] : [
    { nombre: 'Paridad de aristas (capa 2)', alg: PARIDADES_GRANDES.arista7capa2, texto: 'La del 5x5: cambia entre sí las dos piezas de la segunda capa de la arista de arriba delante.', efecto: { capa: 'U', cambia: { aristas: 2 }, soloGiran: true } },
    { nombre: 'Paridad de aristas (capa 3)', alg: PARIDADES_GRANDES.arista7capa3, texto: 'La misma con la capa 3 (3Rw Rw\' en lugar de Rw R\'): las dos piezas de la tercera capa.', efecto: { capa: 'U', cambia: { aristas: 2 }, soloGiran: true } },
  ];
  /** @type {EtapaTutorial[]} */
  const etapas = [
    {
      titulo: 'Centros',
      texto: [
        impar
          ? `Cada centro tiene ${(N - 2) ** 2} piezas y la del medio no se mueve: marca el color de esa cara. Empieza por el blanco (abajo) y el amarillo (arriba) y luego los cuatro de los lados, sin romper los anteriores.`
          : `Cada centro tiene ${(N - 2) ** 2} piezas y ninguna está fija: tú decides dónde va cada color, respetando el orden de un 3x3 (blanco opuesto al amarillo y, con el blanco abajo y el verde delante, el naranja a la derecha).`,
        'Las piezas se suben de los lados a la cara de arriba con giros como Rw U Rw\': la columna sube, U aparta la pieza que ya está arriba y la columna vuelve a bajar sin ella. Los centros que ya están hechos no se tocan si solo mueves capas que no los cruzan.',
      ],
      algoritmos: [
        { nombre: 'Subir una pieza de centro', alg: "Rw U Rw'", texto: 'Mueve piezas de centro entre caras (y otras piezas que todavía no importan).', efecto: { mueve: ['centros'] }, inicio: 'resuelto' },
      ],
    },
    {
      titulo: 'Aristas',
      texto: [
        `Cada arista tiene ${N - 2} piezas, que hay que juntar. Se busca una pieza que encaje con otra, se alinean con un giro ancho (${N >= 6 ? 'Uw o 3Uw' : 'Uw'}), se cambia la arista del hueco por otra sin terminar y se deshace el giro ancho: los centros vuelven a estar como antes.`,
        N === 4 ? 'Al final quedan dos aristas que se emparejan a la vez.' : 'Al final quedan dos aristas que se emparejan a la vez; si en la última quedan dos piezas al revés, es la paridad de aristas.',
      ],
      algoritmos: emparejar,
    },
    {
      titulo: 'Como un 3x3',
      texto: [
        'Con los centros hechos y las aristas emparejadas, el cubo se resuelve como un 3x3 (tutorial del 3x3): solo se giran las caras, nunca las capas interiores, para no romper lo que has juntado.',
      ],
    },
    {
      titulo: 'Paridades',
      texto: impar
        ? [N === 5
          ? 'El 5x5 tiene una sola paridad, al emparejar: una arista con sus dos piezas de los lados al revés. Se arregla con su algoritmo antes de seguir. Después, como un 3x3, no hay sorpresas.'
          : 'Como en el 5x5, la paridad aparece al emparejar: dos piezas de una capa de la arista al revés. Hay una versión del algoritmo para cada capa de piezas de la arista.']
        : [
          'Pueden salir dos situaciones imposibles en un 3x3: una sola arista volteada al orientar la última capa (paridad OLL) o dos aristas intercambiadas solas al permutarla (paridad PLL). Se arreglan con su algoritmo y se sigue como un 3x3.',
          ...(N === 6 ? ['En el 6x6, además, cada capa de piezas de las aristas puede tener su paridad. Si al emparejar la última arista dos de sus cuatro piezas quedan al revés, usa el algoritmo de su capa: el de la 2 para las de fuera y el de la 3 para las de dentro. La paridad OLL y la PLL, con las aristas ya emparejadas, mueven las cuatro a la vez.'] : []),
        ],
      algoritmos: paridades,
    },
  ];
  return {
    id,
    nombre: id,
    tipo: 'basico',
    puzzle: id,
    herramienta: `#/wca/${id}`,
    resumen: RESUMEN[/** @type {4|5|6|7} */ (N)],
    vista: 'z2',
    notacion: {
      texto: [
        'Las caras, como en el 3x3: U, D, R, L, F y B, con \' para el sentido contrario y 2 para media vuelta.',
        `Con w se giran dos capas a la vez: Rw es la cara derecha y la capa de detrás de ella.${N >= 6 ? ' Con un número delante, esas capas: 3Rw gira tres.' : ''}`,
        'x, y y z giran el cubo entero. En los dibujos, el amarillo está arriba.',
      ],
      giros: ['R', "R'", 'R2', 'Rw', "Rw'", 'Rw2', ...(N >= 6 ? ['3Rw'] : []), 'U', 'Uw', ...(N >= 6 ? ['3Uw'] : []), 'F', 'Fw', 'x', 'y', 'z'],
      otros: [{
        titulo: 'Los demás giros de los algoritmos',
        plegado: true,
        giros: ['U2', "Uw'", ...(N === 4 ? ['Uw2'] : []), "F'", 'Dw', "Dw'", 'Lw',
          ...(N >= 5 ? ["Lw'", 'L', "L'", 'F2', 'B2'] : []),
          ...(N >= 6 ? ["3Rw'", '3Rw2', '3Lw', "3Lw'", "3Uw'"] : []), ...(N === 6 ? ['3Uw2'] : [])],
      }],
    },
    partes: [{
      titulo: 'Reducción',
      texto: ['La idea es convertirlo en un 3x3 grande: centros de un color, aristas de una pieza (todas sus partes juntas) y después, como un 3x3.'],
      etapas,
    }],
    fuentes: [
      'Método de reducción (centros, aristas y 3x3), el habitual para cubos grandes.',
      'Algoritmos de paridad: los de uso común en la comunidad (r U2 x r U2 r U2 r\' U2 l U2 r\' U2 r U2 r\' U2 r\' y r2 U2 r2 Uw2 r2 Uw2), en notación WCA.',
    ],
  };
}

export const TUTORIALES_GRANDES = [4, 5, 6, 7].map(tutorialGrande);
