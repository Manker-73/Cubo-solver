// @ts-check
// Skewb 2x2 (SuperZ) (#/otros/skewb-2x2; docs/decisiones/otros.md): geometría, giros y notación.
//
// Un cubo cortado por siete planos que pasan por el centro: los tres del 2x2 y los cuatro del Skewb. Cada cara queda con un
// rombo partido en cuatro triángulos y otros cuatro triángulos en las esquinas. Todos los giros son rotaciones del cubo que
// llevan los siete planos sobre sí mismos: ningún giro se bloquea y nunca cambia de forma.
//
// Estado: 48 colores. 0–23, las pegatinas de las ocho esquinas, en el orden de las de un 2x2 (cara·4 + fila·2 + columna, como
// nxn.js); 24 + q, el triángulo de centro que está al lado de la pegatina q (misma cara y mismo cuarto de la cara).
//
// Notación: las caras, como en el 2x2 (U R F D L B, con 2 y '). Los giros de Skewb, con el nombre entero de la esquina, sus
// tres caras: URF es un tercio de vuelta horario mirando esa esquina de frente, y URF', antihorario. No se ha encontrado una de la
// comunidad; con tres letras no se confunden con las caras ni con las del Skewb de la WCA (ahí R, U, L y B son esquinas).

import { crearGeoPuzzle } from '../core/geopuzzle.js';
import { carasDesdeVertices, construirPegatinas } from '../core/geometria.js';
import { CARAS, baseNxN } from './nxn.js';
import { NOMBRES_ESQUINAS } from './cubo-comun.js';

/** @import { Movimiento, Vec3 } from '../core/tipos.js' */

const NORMAL = /** @type {Vec3[]} */ ([[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]]); // U R F D L B
const VERTICES = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
/** Dirección de una esquina por su nombre. @param {string} nombre */
const direccion = (nombre) => [0, 1, 2].map((k) => [...nombre].reduce((s, c) => s + NORMAL[CARAS.indexOf(c)][k], 0));
const caras = carasDesdeVertices(VERTICES, NORMAL);
const cortes = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]].map((n) => ({ n: n.map((x) => x / Math.hypot(...n)), h: 0 }));

/** Las 48 pegatinas en el orden del estado. */
const pegatinas = (() => {
  const sueltas = construirPegatinas(caras, cortes), pos2 = /** @type {number[][]} */ (baseNxN(2).geo.pos);
  const cuarto = (/** @type {number} */ q, /** @type {number[]} */ c) => c.every((x, k) => x * pos2[q][k] > 0);
  // en la esquina de la cara, |x| + |y| + |z| > 2; en el rombo, menos
  const buscar = (/** @type {number} */ q, /** @type {boolean} */ esquina) => sueltas.filter((s) => s.cara === q >> 2 && cuarto(q, s.centro)
    && (s.centro.reduce((/** @type {number} */ a, /** @type {number} */ x) => a + Math.abs(x), 0) > 2) === esquina);
  const lista = [true, false].flatMap((esquina) => Array.from({ length: 24 }, (_, q) => {
    const [p, ...mas] = buscar(q, esquina);
    if (!p || mas.length) throw new Error('Skewb 2x2: cada cuarto de cara tiene un triángulo de esquina y uno de centro');
    return p;
  }));
  if (sueltas.length !== 48) throw new Error('Skewb 2x2: se esperaban 48 pegatinas y hay ' + sueltas.length);
  return lista;
})();

/** @type {Record<string, { eje: number[], ang: number, umbral: number }>} */
const giros = {};
CARAS.forEach((/** @type {string} */ c, /** @type {number} */ f) => {
  giros[c] = { eje: NORMAL[f], ang: -Math.PI / 2, umbral: 0 };
  giros[c + "'"] = { eje: NORMAL[f], ang: Math.PI / 2, umbral: 0 };
  giros[c + '2'] = { eje: NORMAL[f], ang: -Math.PI, umbral: 0 };
});
for (const e of NOMBRES_ESQUINAS) {
  giros[e] = { eje: direccion(e), ang: (-2 * Math.PI) / 3, umbral: 0 };
  giros[e + "'"] = { eje: direccion(e), ang: (2 * Math.PI) / 3, umbral: 0 };
}

export const geo = crearGeoPuzzle({
  caras,
  cortes,
  pegatinas,
  giros,
  rotaciones: [{ eje: [1, 0, 0], ang: Math.PI / 2 }, { eje: [0, 1, 0], ang: Math.PI / 2 }],
  red: { hueco: 0.12, arboles: [{ raiz: 2, arriba: [0, 1, 0], hijos: [[0, 2], [3, 2], [4, 2], [1, 2], [5, 1]] }] },
  encoger: 0.88,
});
/** Permutación de cada giro (nuevo[i] = viejo[P[i]]). */
export const PERMS = /** @type {Record<Movimiento, number[]>} */ (geo.perms);

/** @param {Movimiento} m */
export function permDe(m) {
  const P = Object.hasOwn(PERMS, m) ? PERMS[m] : null;
  if (!P) throw new Error(`Movimiento no válido: "${m}"`);
  return P;
}
/** @param {Movimiento} m */
export function invertirMovimiento(m) {
  permDe(m);
  return m.endsWith("'") ? m.slice(0, -1) : m.endsWith('2') ? m : m + "'";
}
/** Las letras de una esquina en cualquier orden → su nombre. */
const POR_LETRAS = new Map(NOMBRES_ESQUINAS.map((e) => [[...e].sort().join(''), e]));
/** U2' es U2; las letras de una esquina valen en cualquier orden (FRU es URF), y dos tercios de vuelta son uno al revés. @param {string} texto */
export const parsear = (texto) => texto.trim().split(/\s+/).filter(Boolean).map((t) => {
  const m = t.replace(/[’′]/g, "'").replace(/^([URFDLB]2)'$/, '$1'), [, letras, fin] = /^([URFDLB]{3})(2'|2|')?$/.exec(m) || [];
  const esquina = letras && POR_LETRAS.get([...letras].sort().join(''));
  return esquina ? esquina + (fin === '2' || fin === "'" ? "'" : '') : m;
});
/** Eje de un giro: una cara y la opuesta, o una esquina y la opuesta, cortan por el mismo plano. @param {Movimiento} m */
export function ejeDe(m) {
  const { eje } = giros[permDe(m) && m], s = eje.find((x) => x !== 0) ?? 1;
  return eje.map((x) => Math.sign(x * s)).join();
}
