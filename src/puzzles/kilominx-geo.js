// @ts-check
// Kilominx: geometría (60 pegatinas), piezas (20 esquinas) y giros. Es un Megaminx con solo las esquinas: el
// dodecaedro, los nombres y colores de las caras y la red salen de megaminx-geo.js.
//
// Cada cara tiene cinco pegatinas con forma de cometa (del centro de la cara a un vértice, entre los puntos medios
// de sus dos aristas). Los cortes del puzzle real son curvos por dentro (dos cometas vecinas no se separan con un
// plano), así que las pegatinas se dan hechas y no salen de cortar las caras; lo que gira con una cara son las
// pegatinas cuyo centro está por encima de UMBRAL en su dirección: las de sus cinco esquinas.

import { crearGeoPuzzle } from '../core/geopuzzle.js';
import { centroide, dot } from '../core/geometria.js';
import { crearModeloPiezas } from '../core/piezas.js';
import { caras, normales as NORMALES, CARAS, IDX as IDX_MEGA, MOVS_CARA, SUFIJOS, VECINAS } from './megaminx-geo.js';

/** @import { Vec3 } from '../core/tipos.js' */

/** Índice de cada cara por su nombre. @type {Record<string, number>} */
export const IDX = IDX_MEGA;
/** Normal (hacia fuera) de cada cara. */
export const normales = /** @type {Vec3[]} */ (NORMALES);
/** Giros de una cara como permutación de pegatinas. @type {(m: string) => number[]} */
export const permDe = (m) => /** @type {Record<string, number[]>} */ (geo.perms)[m];

const medio = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.map((x, k) => (x + b[k]) / 2);

/** @type {ReturnType<typeof import('../core/geometria.js').construirPegatinas>} */
const pegatinas = [];
caras.forEach((/** @type {{ poligono: number[][] }} */ { poligono: P }, /** @type {number} */ cara) => {
  const c = centroide(P);
  P.forEach((v, i) => {
    const poligono = [c, medio(P[(i + 4) % 5], v), v, medio(v, P[(i + 1) % 5])];
    pegatinas.push({ cara, poligono, centro: centroide(poligono) });
  });
});

// altura de los centros en la dirección de una cara: las 15 pegatinas de sus esquinas, por encima; el umbral, a
// medio camino entre la más baja de esas 15 y la más alta de las otras 45
const alturas = pegatinas.map((p) => dot(p.centro, normales[0])).sort((a, b) => b - a);
if (alturas[14] - alturas[15] < 0.05) throw new Error('Kilominx: las pegatinas de una cara no se separan de las demás');
export const UMBRAL = (alturas[14] + alturas[15]) / 2;

const T = (2 * Math.PI) / 5;
/** @type {Record<string, { eje: number[], ang: number, umbral: number }>} */
const giros = {};
CARAS.forEach((c, f) => SUFIJOS.forEach((s, k) => {
  // k + 1 quintos de vuelta en sentido horario visto desde fuera (72°, 144°, −144°, −72°), como en el Megaminx
  giros[c + s] = { eje: normales[f], ang: k < 2 ? -(k + 1) * T : (4 - k) * T, umbral: UMBRAL };
}));

export const geo = crearGeoPuzzle({
  caras,
  pegatinas,
  cortes: normales.map((n) => ({ n, h: UMBRAL })),
  giros,
  rotaciones: [{ eje: normales[IDX.U], ang: T }, { eje: normales[IDX.F], ang: T }],
  red: {
    hueco: 0.08,
    arboles: [
      { raiz: IDX.U, arriba: [0, 0, -1], hijos: VECINAS[IDX.U].map((/** @type {number} */ i) => [i, IDX.U]), origen: [0, 0] },
      { raiz: IDX.D, arriba: [0, 0, 1], hijos: VECINAS[IDX.D].map((/** @type {number} */ i) => [i, IDX.D]), origen: [5.2, 0.6] },
    ],
  },
  encoger: 0.93,
});
if (geo.n !== 60 || geo.rotaciones.length !== 60) throw new Error('Kilominx: la geometría no da 60 pegatinas y 60 orientaciones');

/** Las 20 esquinas: sus caras (en orden creciente) y sus pegatinas en sentido horario visto desde fuera. */
export const ESQUINAS = geo.piezasPor((/** @type {number[]} */ c) => normales.map((n, f) => (dot(c, n) > UMBRAL ? f : -1)).filter((f) => f >= 0).join(','))
  .map((g) => ({ caras: /** @type {number[]} */ (g.clave.split(',').map(Number)), pegatinas: /** @type {number[]} */ (g.pegatinas) }))
  .sort((a, b) => a.caras[0] - b.caras[0] || a.caras[1] - b.caras[1] || a.caras[2] - b.caras[2]);
if (ESQUINAS.length !== 20 || ESQUINAS.some((e) => e.pegatinas.length !== 3 || e.caras.length !== 3)) throw new Error('Kilominx: se esperaban 20 esquinas');
export const nombreEsquina = (/** @type {number} */ p) => ESQUINAS[p].caras.map((f) => CARAS[f]).join('-');

export const modelo = crearModeloPiezas({
  orbitas: [{ nombre: 'esquinas', piezas: ESQUINAS.map((e) => e.pegatinas) }],
  movimientos: Object.fromEntries(MOVS_CARA.map((m) => [m, permDe(m)])),
  coloresResuelto: geo.resuelto,
});
