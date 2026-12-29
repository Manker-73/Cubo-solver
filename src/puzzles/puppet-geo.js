// @ts-check
// Puppet Cube V2 (MoYu): geometría, giros y bloqueos (docs/decisiones/shapemods.md).
//
// Un 3x3 con siete esquinas agrandadas. Unidades: el lado de una pieza del 3x3 de dentro, con su centro en el origen (x hacia R,
// y hacia U, z hacia F). El 3x3 ocupa de −1,5 a 1,5 y el cubo entero, resuelto, de −2,5 a 1,5: sobresale por L, D y B. Cada unidad
// que sobresale es de la esquina que sale de cambiar sus coordenadas (0 y 1 → 0; 2 y 3 → 2, contando desde la esquina pequeña, URF).
//
// Estado: las 54 pegatinas del 3x3 de dentro (el índice de color es la cara de la que sale). La forma sale de las esquinas.
//
// Bloqueos: una esquina nunca pasa de la capa del medio, así que las de una capa y las de la contraria solo se encuentran en
// ella, en el ANILLO de 16 unidades que rodea al 3x3. Al girar una capa, sus unidades del anillo barren un arco: si en él hay
// una de las otras, chocan. Depende del sentido, no solo de adónde se llega. Las aristas y los centros pasan por debajo.

import { identidad, componer } from '../core/perm.js';
import { geometriaNxN, CARAS } from './nxn.js';
import { piezasCubo } from './cubo-comun.js';

/** @import { EstadoPegatinas, Movimiento, Vec3 } from '../core/tipos.js' */

export const ESQUINAS = /** @type {number[][]} */ (piezasCubo(3).esquinas);
export const ARISTAS = /** @type {number[][]} */ (piezasCubo(3).aristas);
export const CENTROS = [4, 13, 22, 31, 40, 49];
/** Normal de cada cara, en el orden U R F D L B. @type {Vec3[]} */
export const NORMAL = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const suma = (/** @type {Vec3[]} */ l) => [0, 1, 2].map((k) => l.reduce((s, v) => s + v[k], 0));
/** Sitio de cada pieza en el 3x3 de dentro. */
export const SITIO_ESQUINA = ESQUINAS.map((f) => suma(f.map((i) => NORMAL[Math.floor(i / 9)])));
export const SITIO_ARISTA = ARISTAS.map((f) => suma(f.map((i) => NORMAL[Math.floor(i / 9)])));

// ---------- capas y notación ----------
/** Capas: eje, capa (coordenada) y el lado desde el que se mira el sentido horario (M como L, E como D, S como F). */
export const CAPAS = /** @type {Record<string, { eje: number, capa: number, lado: 1 | -1 }>} */ ({
  R: { eje: 0, capa: 1, lado: 1 }, L: { eje: 0, capa: -1, lado: -1 }, U: { eje: 1, capa: 1, lado: 1 }, D: { eje: 1, capa: -1, lado: -1 }, F: { eje: 2, capa: 1, lado: 1 }, B: { eje: 2, capa: -1, lado: -1 },
  M: { eje: 0, capa: 0, lado: -1 }, E: { eje: 1, capa: 0, lado: -1 }, S: { eje: 2, capa: 0, lado: 1 },
});
export const ORDEN_CAPAS = ['U', 'D', 'R', 'L', 'F', 'B', 'M', 'E', 'S'];
/** Cuartos de vuelta de cada sufijo, positivos en sentido horario: R2 y R2' acaban igual, pero no pasan por el mismo sitio. */
const CUARTOS = /** @type {Record<string, 1 | 2 | -1 | -2>} */ ({ '': 1, 2: 2, "'": -1, "2'": -2 });
/** @param {Movimiento} mov */
export function leerGiro(mov) {
  const m = /^([URFDLBMES])(2'|2|')?$/.exec(mov);
  if (!m) throw new Error(`Movimiento no válido: "${mov}"`);
  return { capa: m[1], cuartos: CUARTOS[m[2] || ''] };
}
/** @param {string} capa @param {number} cuartos */
export const nombreGiro = (capa, cuartos) => capa + (cuartos === 1 ? '' : cuartos === 2 ? '2' : cuartos === -1 ? "'" : "2'");

/** Permutación (nuevo[i] = viejo[P[i]]) de un cuarto horario de cada capa. @type {Record<string, number[]>} */
export const CUARTO = (() => {
  const g = geometriaNxN(3), inv = (/** @type {number[]} */ P) => { const r = identidad(54); P.forEach((x, i) => { r[x] = i; }); return r; };
  /** @type {Record<string, number[]>} */
  const r = {};
  for (const c of CARAS) r[c] = g.cuarto(c, 1);
  for (const [m, c] of [['M', 'L'], ['E', 'D'], ['S', 'F']]) r[m] = componer(g.cuarto(c, 2), inv(g.cuarto(c, 1)));
  return r;
})();
/** @type {Map<Movimiento, number[]>} */
const PERMS = new Map();
/** Permutación de un giro. @param {Movimiento} mov @returns {number[]} */
export function permDe(mov) {
  let P = PERMS.get(mov);
  if (!P) {
    const { capa, cuartos } = leerGiro(mov);
    P = identidad(54);
    for (let i = 0; i < (cuartos + 4) % 4; i++) P = componer(P, CUARTO[capa]);
    PERMS.set(mov, /** @type {number[]} */ (P));
  }
  return /** @type {number[]} */ (P);
}

// ---------- las esquinas y su forma ----------
/** Unidades de cada esquina en el resuelto (centros). La primera, la del 3x3 de dentro. @type {Vec3[][]} */
export const UNIDADES = SITIO_ESQUINA.map((s) => {
  const l = [s];
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) {
    const c = [x, y, z];
    if (c.includes(3) && c.every((i, k) => 1 - (i < 2 ? 0 : 2) === s[k])) l.push(c.map((i) => 1 - i));
  }
  return l;
});
/**
 * Giro de la esquina de un sitio: adónde va cada eje (columnas), sacado de sus colores (el color q estaba en la cara q).
 * @param {number} pos @param {number[]} colores los de sus tres pegatinas @returns {{ pieza: number, eje: Vec3[] } | null}
 */
export function posturaEsquina(pos, colores) {
  const pieza = ESQUINAS.findIndex((f) => colores.every((c) => f.some((i) => Math.floor(i / 9) === c)));
  if (pieza < 0 || new Set(colores).size !== 3) return null;
  /** @type {Vec3[]} */
  const eje = [];
  colores.forEach((c, j) => {
    const de = NORMAL[c], a = NORMAL[Math.floor(ESQUINAS[pos][j] / 9)], k = de.findIndex((x) => x !== 0);
    eje[k] = a.map((x) => x * de[k]);
  });
  return { pieza, eje };
}
/** @param {Vec3[]} eje @param {Vec3} v @returns {Vec3} */
export const girarVector = (eje, v) => [0, 1, 2].map((k) => eje[0][k] * v[0] + eje[1][k] * v[1] + eje[2][k] * v[2]);

// ---------- anillo: qué unidades chocan al girar ----------
/** Las 16 unidades del anillo (coordenadas en el plano de giro). */
export const ANILLO = (() => {
  /** @type {Array<[number, number]>} */
  const l = [];
  for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) if (Math.max(Math.abs(b), Math.abs(c)) === 2) l.push([b, c]);
  return l;
})();
/** Holgura de cada unidad por cada lado: con las medidas exactas, dos unidades vecinas ya se rozarían. */
const HOLGURA = 0.06, VUELTA = 2 * Math.PI;
/** Ángulos que ocupa una unidad del anillo a distancia r del eje, o null. @param {number[]} u @param {number} r */
function arco([b, c], r) {
  const h = 0.5 - HOLGURA, centro = Math.atan2(c, b);
  let min = Infinity, max = -Infinity;
  const punto = (/** @type {number} */ x, /** @type {number} */ y) => {
    if (Math.abs(x - b) > h + 1e-9 || Math.abs(y - c) > h + 1e-9) return;
    let a = Math.atan2(y, x) - centro;
    if (a > Math.PI) a -= VUELTA; else if (a < -Math.PI) a += VUELTA;
    min = Math.min(min, a); max = Math.max(max, a);
  };
  for (const s of [-h, h]) {
    const x = b + s, y = c + s;
    if (Math.abs(x) <= r) { const w = Math.sqrt(r * r - x * x); punto(x, w); punto(x, -w); }
    if (Math.abs(y) <= r) { const w = Math.sqrt(r * r - y * y); punto(w, y); punto(-w, y); }
  }
  return min > max ? null : [centro + min, centro + max];
}
/** Giros que se miran: cuartos con la regla de la mano derecha alrededor del eje. */
const ANGULOS = [1, 2, -1, -2];
/** CHOCAN[g][i] = máscara de las unidades quietas que golpea la unidad i del anillo en el giro ANGULOS[g]. */
export const CHOCAN = (() => {
  const T = ANGULOS.map(() => new Uint16Array(16));
  const mitad = VUELTA / 2;
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    if (i === j) continue;
    let mas = Infinity, menos = Infinity; // cuánto gira hasta tocarla, en cada sentido
    for (let r = 1.5; r < 3.6; r += 0.01) {
      const m = arco(ANILLO[i], r), q = arco(ANILLO[j], r);
      if (!m || !q) continue;
      const d = (((q[0] - m[1]) % VUELTA) + VUELTA) % VUELTA;
      mas = Math.min(mas, d); menos = Math.min(menos, VUELTA - d - (q[1] - q[0]) - (m[1] - m[0]));
    }
    ANGULOS.forEach((a, g) => { if ((a > 0 ? mas : menos) <= (Math.abs(a) * mitad) / 2) T[g][i] |= 1 << j; });
  }
  return T;
})();
/** Qué unidades del anillo del eje ocupa una esquina. @param {number} eje @param {{ pieza: number, eje: Vec3[] }} postura */
export function enAnillo(eje, postura) {
  let m = 0;
  for (const u of UNIDADES[postura.pieza]) {
    const v = girarVector(postura.eje, u), i = v[eje] === 0 ? ANILLO.findIndex(([b, c]) => b === v[(eje + 1) % 3] && c === v[(eje + 2) % 3]) : -1;
    if (i >= 0) m |= 1 << i;
  }
  return m;
}
/** ¿Choca al girar? movil y quieto: máscaras del anillo; angulo: 1, 2, −1 o −2 cuartos alrededor del eje. @param {number} movil @param {number} quieto @param {number} angulo */
export function choca(movil, quieto, angulo) {
  const T = CHOCAN[ANGULOS.indexOf(angulo)];
  for (let m = movil; m; m &= m - 1) if (T[31 - Math.clz32(m & -m)] & quieto) return true;
  return false;
}

// ---------- con las 54 pegatinas ----------
/** Postura de la esquina de cada sitio (null si no está o no existe). @param {EstadoPegatinas} e */
export const posturas = (e) => ESQUINAS.map((f, pos) => (f.some((i) => !(e[i] >= 0)) ? null : posturaEsquina(pos, f.map((i) => e[i]))));
/**
 * Esquinas que se estorban en un giro: [la que gira, la quieta], o null si se puede hacer. M, E y S no llevan esquinas: nunca.
 * @param {EstadoPegatinas} e @param {string} capa @param {number} cuartos @returns {[number, number] | null} piezas
 */
export function bloqueo(e, capa, cuartos) {
  const { eje, capa: nivel, lado } = CAPAS[capa];
  if (!nivel) return null;
  const l = posturas(e).map((p, pos) => (p ? { pieza: p.pieza, dentro: SITIO_ESQUINA[pos][eje] === nivel, m: enAnillo(eje, p) } : null));
  for (const a of l) for (const b of l) if (a && b && a.dentro && !b.dentro && choca(a.m, b.m, -lado * cuartos)) return [a.pieza, b.pieza];
  return null;
}
/** Pegatinas de aristas y centros que tapa alguna esquina con el cubo junto. @param {EstadoPegatinas} e @returns {Set<number>} */
export function tapadas(e) {
  const llenas = new Set(posturas(e).flatMap((p) => (p ? UNIDADES[p.pieza].map((u) => girarVector(p.eje, u).join()) : [])));
  /** @type {Set<number>} */
  const r = new Set();
  const mirar = (/** @type {number} */ i, /** @type {Vec3} */ sitio) => { if (llenas.has(suma([sitio, NORMAL[Math.floor(i / 9)]]).join())) r.add(i); };
  ARISTAS.forEach((f, k) => f.forEach((i) => mirar(i, SITIO_ARISTA[k])));
  CENTROS.forEach((i, k) => mirar(i, NORMAL[k]));
  return r;
}
