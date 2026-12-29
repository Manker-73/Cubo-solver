// @ts-check
// Puppet Cube V2: estados a medias (docs/decisiones/shapemods.md). En un cubo mezclado hay aristas y centros tapados del todo y
// aristas de las que solo se ve un lado. Con las esquinas puestas, aquí se cuenta cuántos repartos de aristas y centros
// encajan con lo que se ve y qué colores puede tener cada pegatina.
//
// Un −1 es «no lo sé». Dos repartos distintos no se resuelven nunca con los mismos giros (con las esquinas puestas, cada estado
// es una permutación distinta y unos giros dados solo deshacen una), así que si quedan varios hay que mirar: lo que se busca
// es el camino más corto hasta que asome algo que no se sabe. Con el cubo formado, solo con M, E y S, que no arrastran nada.

import { aplicarPerm } from '../core/perm.js';
import { ARISTAS, CENTROS, ESQUINAS, bloqueo, nombreGiro, permDe, tapadas } from './puppet-geo.js';
import { ROT_CENTROS } from './puppet-solver.js';

/** @import { EstadoPegatinas, Movimiento } from '../core/tipos.js' */

const cara = (/** @type {number} */ i) => Math.floor(i / 9);
/** ¿Impar? @param {number[]} l */
export const impar = (l) => l.reduce((s, a, i) => s + l.slice(i + 1).filter((b) => b < a).length, 0) % 2 === 1;
const ROT_IMPAR = ROT_CENTROS.map(impar);
/** Qué esquina hay en cada sitio (−1 si falta o no existe). @param {EstadoPegatinas} e */
export const esquinasDe = (e) => ESQUINAS.map((f) => ESQUINAS.findIndex((g) => g.every((i) => f.some((j) => e[j] === cara(i)))));

/** Las 24 maneras de poner una arista en un hueco: pieza·2 + volteo, con sus dos colores. */
const MANERAS = ARISTAS.flatMap((f) => [[cara(f[0]), cara(f[1])], [cara(f[1]), cara(f[0])]]);
const BITS = Uint8Array.from({ length: 4096 }, (_, m) => { let n = 0; for (; m; m &= m - 1) n++; return n; });

/**
 * @typedef {{ posibles: number, colores: number[][], cuantos: number[][], estado: EstadoPegatinas }} Analisis
 *   posibles: repartos que encajan; colores: los que puede tener cada pegatina de arista o centro; cuantos: en cuántos repartos tiene cada color; estado: con lo que solo admite uno, puesto
 */
/**
 * Con las ocho esquinas puestas, los repartos de aristas y centros que encajan con lo que se sabe.
 * @param {EstadoPegatinas} e @returns {Analisis}
 */
export function analizar(e) {
  const colores = e.map(() => /** @type {number[]} */ ([]));
  const cuantos = e.map(() => [0, 0, 0, 0, 0, 0]);
  const esquinasImpares = impar(esquinasDe(e));
  const rot = ROT_CENTROS.map((_, r) => r).filter((r) => CENTROS.every((i, k) => !(e[i] >= 0) || e[i] === ROT_CENTROS[r][k]));
  const caben = ARISTAS.map(([a, b]) => MANERAS.flatMap(([x, y], v) => ((!(e[a] >= 0) || e[a] === x) && (!(e[b] >= 0) || e[b] === y) ? [v] : [])));
  // adelante[m·4 + s]: maneras de llenar los primeros huecos con las piezas de m; s = volteos impares + 2·orden impar
  const adelante = new Float64Array(16384), detras = new Float64Array(16384);
  adelante[0] = 1;
  const tras = (/** @type {number} */ m, /** @type {number} */ s, /** @type {number} */ v) => {
    const p = v >> 1;
    return (m | (1 << p)) * 4 + (s ^ (v & 1) ^ ((BITS[m >> (p + 1)] & 1) << 1));
  };
  for (let m = 0; m < 4095; m++) for (let s = 0; s < 4; s++) {
    const n = adelante[m * 4 + s];
    if (n) for (const v of caben[BITS[m]]) if (!((m >> (v >> 1)) & 1)) adelante[tras(m, s, v)] += n;
  }
  // (el orden de las aristas es par si lo es el de esquinas y centros juntos)
  let posibles = 0;
  const ordenes = [false, true].map((x) => rot.filter((r) => (ROT_IMPAR[r] !== esquinasImpares) === x).length);
  ordenes.forEach((n, x) => { detras[4095 * 4 + x * 2] = n; posibles += n * adelante[4095 * 4 + x * 2]; });
  for (let m = 4094; m >= 0; m--) for (let s = 0; s < 4; s++) {
    if (!adelante[m * 4 + s]) continue;
    let n = 0;
    for (const v of caben[BITS[m]]) {
      if ((m >> (v >> 1)) & 1) continue;
      const d = detras[tras(m, s, v)];
      if (!d) continue;
      n += d;
      ARISTAS[BITS[m]].forEach((i, k) => { cuantos[i][MANERAS[v][k]] += adelante[m * 4 + s] * d; if (!colores[i].includes(MANERAS[v][k])) colores[i].push(MANERAS[v][k]); });
    }
    detras[m * 4 + s] = n;
  }
  for (const r of rot) {
    const n = adelante[4095 * 4 + (ROT_IMPAR[r] !== esquinasImpares ? 2 : 0)];
    if (n) CENTROS.forEach((i, k) => { const c = ROT_CENTROS[r][k]; cuantos[i][c] += n; if (!colores[i].includes(c)) colores[i].push(c); });
  }
  colores.forEach((l) => l.sort((a, b) => a - b));
  return { posibles, colores, cuantos, estado: e.map((c, i) => (!(c >= 0) && colores[i].length === 1 ? colores[i][0] : c)) };
}
/** Cuánto aclara preguntar por una pegatina: repartos que quedarían de media (menos es mejor). @param {number[]} cuantos */
export const quedarian = (cuantos) => { const n = cuantos.reduce((a, b) => a + b, 0); return cuantos.reduce((a, b) => a + (b * b) / n, 0); };
/** Pegatinas de aristas y centros que se ven con el cubo junto y aún no se saben, en el orden de las caras. @param {EstadoPegatinas} e */
export function porDecir(e) {
  const t = tapadas(e), l = [...CENTROS, ...ARISTAS.flat()].filter((i) => !t.has(i) && !(e[i] >= 0));
  return l.sort((a, b) => a - b);
}
/**
 * Los giros más cortos (todos posibles) hasta que asome algo que no se sabe; entre los igual de cortos, los que más enseñan.
 * @param {EstadoPegatinas} e con lo deducible ya puesto @param {string} [capas] las que se pueden girar @returns {{ movimientos: Movimiento[], estado: EstadoPegatinas, pegatinas: number[] }}
 */
export function hastaVer(e, capas = 'MESURFDLB') {
  let capa = [{ movimientos: /** @type {Movimiento[]} */ ([]), estado: e }];
  const vistas = new Set([e.join()]);
  while (capa.length) {
    let mejor = null, n = 0;
    for (const x of capa) { const l = porDecir(x.estado); if (l.length > n) { n = l.length; mejor = { ...x, pegatinas: l }; } }
    if (mejor) return mejor;
    /** @type {typeof capa} */
    const sig = [];
    for (const x of capa) for (const c of capas) for (const q of [1, -1, 2, -2]) {
      if (q === -2 && !bloqueo(x.estado, c, 2)) continue;
      if (bloqueo(x.estado, c, q)) continue;
      const mov = nombreGiro(c, q), estado = aplicarPerm(x.estado, permDe(mov)), k = estado.join();
      if (!vistas.has(k)) { vistas.add(k); sig.push({ movimientos: [...x.movimientos, mov], estado }); }
    }
    capa = sig;
  }
  throw new Error('Puppet: nada que mirar.');
}
