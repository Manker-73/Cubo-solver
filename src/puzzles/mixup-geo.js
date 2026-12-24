// @ts-check
// Geometría del Mixup Cube 3x3x3 (docs/decisiones/otros.md). Un 3x3 cuyos cortes están a T = tan(22,5°) del centro (medio
// lado 1): así las capas del medio se pueden parar también a 45°, y centros y aristas comparten los 18 huecos.
//
// Un hueco es una dirección d (6 de cara y 12 de arista) y una pieza puede estar en él girada 0°, 90°, 180° o 270°
// alrededor de d. Estado: 96 facetas, 4 por hueco (una por cada dirección u perpendicular a d) y 3 por esquina:
//  - pieza de centro: sus cuatro facetas, de su color (cómo está girada no se ve);
//  - pieza de arista: su color en las dos facetas de sus pegatinas y MARCA en las otras dos (los extremos de la arista);
//  - las facetas 0–53 son las pegatinas de un 3x3: con forma de cubo, `estado.slice(0, 54)` es el estado del 3x3.
// Cada giro es una permutación de las facetas. No hay giros bloqueados: el espacio que toda pieza de un hueco puede
// ocupar (`dentroDeHueco`) queda siempre a un lado de cada corte (demostrado en tests/mixup.test.mjs).

import cubo3 from './cubo3.js';
import { cruz, dot, esc, res, rotacion, sum, centroide, unit } from '../core/geometria.js';
import { CAMARA_CUBO } from '../core/modelo3d.js';

/** @import { EstadoPegatinas, Movimiento, Pegatina3D, Vec3, ParteGiro3D, Vista3D } from '../core/tipos.js' */

/** Corte: tan(22,5°) = √2 − 1. El ancho de un centro (2T) es el del octógono regular circunscrito a la cara. */
export const T = Math.SQRT2 - 1;
/** Color de las facetas de los extremos de una arista (no se ve ni se pinta: dice cómo está puesta). */
export const MARCA = 6;
export const N = 96;

/** Direcciones de los 18 huecos: 6 de cara (U R F D L B) y 12 de arista. @type {Vec3[]} */
export const HUECOS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
export const NOMBRE_HUECO = ['U', 'R', 'F', 'D', 'L', 'B'];
for (const n of ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR']) {
  NOMBRE_HUECO.push(n);
  HUECOS.push(unit(sum(HUECOS[NOMBRE_HUECO.indexOf(n[0])], HUECOS[NOMBRE_HUECO.indexOf(n[1])])));
}
const casi = (/** @type {Vec3} */ a, /** @type {Vec3} */ b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-6;

// ---------- facetas ----------
/** @typedef {{ d: Vec3, u: Vec3, hueco: number }} Faceta  hueco −1: de una esquina (d = la esquina, u = la cara) */
/** @type {Faceta[]} */
export const FACETAS = [];
(() => {
  const v = /** @type {import('../core/tipos.js').Vista3D} */ (cubo3.vista3D && cubo3.vista3D(cubo3.estadoResuelto()));
  const porIndice = new Map(v.geometria.pegatinas.map((q) => [q.indice, q]));
  for (let i = 0; i < 54; i++) {
    const q = /** @type {Pegatina3D} */ (porIndice.get(i)), n = q.normal;
    const c = centroide(q.puntos), lado = res(c, esc(n, dot(c, n)));
    // hacia dónde se aparta la pegatina del centro de su cara: 0, 1 o 2 ejes = centro, arista o esquina
    const s = /** @type {Vec3} */ (lado.map((x) => (Math.abs(x) < 1e-6 ? 0 : Math.sign(x)))), k = s.filter(Boolean).length;
    if (k === 2) FACETAS.push({ d: sum(n, s), u: n, hueco: -1 });
    else if (k === 1) { const d = unit(sum(n, s)); FACETAS.push({ d, u: unit(res(n, s)), hueco: HUECOS.findIndex((h) => casi(h, d)) }); }
    // (de las cuatro facetas de un centro, la primera: hacia +x o, si la cara es R o L, hacia +y)
    else FACETAS.push({ d: n, u: Math.abs(n[0]) > 0.5 ? [0, 1, 0] : [1, 0, 0], hueco: HUECOS.findIndex((h) => casi(h, n)) });
  }
  HUECOS.forEach((d, hueco) => {
    const u0 = /** @type {Faceta} */ (FACETAS.find((f) => f.hueco === hueco)).u, w = cruz(d, u0);
    for (const u of [u0, w, esc(u0, -1), esc(w, -1)]) if (!FACETAS.some((f) => f.hueco === hueco && casi(f.u, u))) FACETAS.push({ d, u, hueco });
  });
  if (FACETAS.length !== N || FACETAS.some((f) => f.hueco < 0 && Math.abs(dot(f.d, f.d) - 3) > 1e-6)) throw new Error('Mixup: facetas mal contadas');
})();
const buscarFaceta = (/** @type {Vec3} */ d, /** @type {Vec3} */ u) => FACETAS.findIndex((f) => casi(f.d, d) && casi(f.u, u));
/** Las cuatro facetas de cada hueco, en orden de giro; en los de arista, la 0 y la 2 son las pegatinas de una arista en su sitio. */
export const DE_HUECO = HUECOS.map((d, h) => {
  const i = FACETAS.findIndex((f) => f.hueco === h), u = FACETAS[i].u, w = cruz(d, u);
  return [i, buscarFaceta(d, w), buscarFaceta(d, esc(u, -1)), buscarFaceta(d, esc(w, -1))];
});
const RESUELTO3 = cubo3.estadoResuelto();
/** Estado del Mixup con forma de cubo a partir de las 54 pegatinas de un 3x3. @param {ArrayLike<number>} e @returns {EstadoPegatinas} */
export function desde54(e) {
  const r = new Array(N).fill(MARCA);
  for (let i = 0; i < 54; i++) r[i] = e[i];
  for (let h = 0; h < 6; h++) for (const i of DE_HUECO[h]) r[i] = r[DE_HUECO[h][0]];
  return r;
}
export const RESUELTO = desde54(RESUELTO3);

// ---------- giros ----------
/** Capas: eje (0 x, 1 y, 2 z), lado (+1, 0 la del medio, −1) y sentido del giro sin apóstrofo respecto al eje positivo. */
/** @type {Record<string, { eje: number, lado: number, signo: number }>} */
export const CAPAS = {
  R: { eje: 0, lado: 1, signo: -1 }, M: { eje: 0, lado: 0, signo: 1 }, L: { eje: 0, lado: -1, signo: 1 }, // M, como L
  U: { eje: 1, lado: 1, signo: -1 }, E: { eje: 1, lado: 0, signo: 1 }, D: { eje: 1, lado: -1, signo: 1 }, // E, como D
  F: { eje: 2, lado: 1, signo: -1 }, S: { eje: 2, lado: 0, signo: -1 }, B: { eje: 2, lado: -1, signo: 1 }, // S, como F
};
/** Sufijo de cada giro en octavos de vuelta (45°): 1 a 7. */
const SUFIJOS = ['', '/', '', '//', '2', "//'", "'", "/'"];
/** @param {string} capa @param {number} octavos (1–7; las caras, 2, 4 o 6) */
export const nombreGiro = (capa, octavos) => capa + SUFIJOS[octavos];
/** @type {Map<string, { capa: string, octavos: number }>} */
const LEIDOS = new Map();
for (const c of Object.keys(CAPAS)) for (let k = 1; k < 8; k++) if (!CAPAS[c].lado || k % 2 === 0) LEIDOS.set(nombreGiro(c, k), { capa: c, octavos: k });
/** Todos los giros: 18 de cara y 21 de las capas del medio. */
export const GIROS = [...LEIDOS.keys()];
/** @param {Movimiento} m */
export function leerGiro(m) {
  const g = LEIDOS.get(m);
  if (!g) throw new Error(`Movimiento no válido: "${m}"`);
  return g;
}
const EJES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Ángulo (radianes, regla de la mano derecha respecto al eje positivo). @param {{ capa: string, octavos: number }} g */
export const anguloDe = ({ capa, octavos }) => CAPAS[capa].signo * (octavos > 4 ? octavos - 8 : octavos) * (Math.PI / 4);
/** ¿Está la dirección d (hueco o esquina) en la capa? @param {Vec3} d @param {string} capa */
const enCapa = (d, capa) => { const { eje, lado } = CAPAS[capa]; return lado ? d[eje] * lado > 0.1 : Math.abs(d[eje]) < 0.1; };
/** Permutación (r[i] = e[P[i]]) de una transformación de las facetas que cumplen `dentro`. @param {(v: Vec3) => Vec3} f @param {(d: Vec3) => boolean} [dentro] */
function permutacion(f, dentro = () => true) {
  const P = FACETAS.map((_, i) => i);
  FACETAS.forEach((x, i) => { if (dentro(x.d)) { const j = buscarFaceta(f(x.d), f(x.u)); if (j < 0) throw new Error('Mixup: una faceta no cae en otra'); P[j] = i; } });
  return P;
}
/** @type {Map<string, number[]>} */
export const PERMS = new Map(GIROS.map((m) => {
  const g = leerGiro(m);
  return [m, permutacion(rotacion(EJES[CAPAS[g.capa].eje], anguloDe(g)), (d) => enCapa(d, g.capa))];
}));
/** @template T @param {ArrayLike<T>} e @param {ArrayLike<number>} P @returns {T[]} */
export const permutar = (e, P) => { const r = new Array(P.length); for (let i = 0; i < P.length; i++) r[i] = e[P[i]]; return r; };
/** @param {EstadoPegatinas} e @param {Movimiento} m */
export function aplicar(e, m) { leerGiro(m); return permutar(e, /** @type {number[]} */ (PERMS.get(m))); }

/** Las 48 simetrías del cubo: matrices con signo; las 24 primeras son las rotaciones. */
export const SIMETRIAS = (() => {
  /** @type {Array<{ f: (v: Vec3) => Vec3, perm: number[], rota: boolean }>} */
  const r = [];
  for (const [p, par] of /** @type {Array<[number[], number]>} */ ([[[0, 1, 2], 1], [[1, 2, 0], 1], [[2, 0, 1], 1], [[0, 2, 1], -1], [[1, 0, 2], -1], [[2, 1, 0], -1]])) {
    for (let s = 0; s < 8; s++) {
      const g = [0, 1, 2].map((k) => ((s >> k) & 1 ? -1 : 1));
      const f = (/** @type {Vec3} */ v) => [0, 1, 2].map((k) => g[k] * v[p[k]]);
      r.push({ f, perm: permutacion(f), rota: par * g[0] * g[1] * g[2] > 0 });
    }
  }
  return r.sort((a, b) => Number(b.rota) - Number(a.rota));
})();
export const ROTACIONES = SIMETRIAS.slice(0, 24).map((s) => s.perm);

// ---------- forma ----------
/** Pieza de cada hueco: 0 centro, 1 arista puesta como en su sitio (o con el lomo en la dirección de referencia), 2 arista cruzada. @param {ArrayLike<number>} e @param {number} h */
export const tipoEnHueco = (e, h) => (e[DE_HUECO[h][1]] === MARCA ? 1 : e[DE_HUECO[h][0]] === MARCA ? 2 : 0);
/** ¿Tiene forma de cubo? (los seis centros en las caras y ninguna arista cruzada) @param {ArrayLike<number>} e */
export function tieneFormaDeCubo(e) {
  for (let h = 0; h < 18; h++) if (tipoEnHueco(e, h) !== (h < 6 ? 0 : 1)) return false;
  return true;
}
/** Piezas (de 26) que no están como en un cubo. @param {ArrayLike<number>} e */
export const fueraDeForma = (e) => HUECOS.reduce((n, _, h) => n + (tipoEnHueco(e, h) !== (h < 6 ? 0 : 1) ? 1 : 0), 0);

/**
 * ¿Está el punto x en el espacio que puede ocupar una pieza en el hueco h? Es lo que cabe siempre: una pirámide de punta en
 * √2·T hasta la altura 1 y, por encima, la columna de lado 2T. Todas las piezas, en cualquier hueco, están dentro.
 * @param {number} h @param {Vec3} x
 */
export function dentroDeHueco(h, x) {
  const [a, b] = DE_HUECO[h], r = dot(x, HUECOS[h]);
  const l = Math.max(Math.abs(dot(x, FACETAS[a].u)), Math.abs(dot(x, FACETAS[b].u)));
  return l <= T + 1e-9 && r >= Math.SQRT2 * T + l - 1e-9;
}

// ---------- vista 3D ----------
/** Polígonos de una pieza en un hueco. `lado`: faceta (0–3) de la pegatina; −1, plástico. @param {number} h @param {number} tipo */
function carasDeHueco(h, tipo) {
  const d = HUECOS[h], [a, b] = DE_HUECO[h].map((i) => FACETAS[i].u);
  const p = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y) => sum(esc(d, r), sum(esc(a, x), esc(b, y)));
  const punta = p(Math.SQRT2 * T, 0, 0), base = [p(1, T, T), p(1, -T, T), p(1, -T, -T), p(1, T, -T)];
  /** @type {Array<{ puntos: Vec3[], lado: number }>} */
  const caras = base.map((q, k) => ({ puntos: [punta, q, base[(k + 1) % 4]], lado: -1 }));
  if (tipo === 0) return [...caras, { puntos: base, lado: 0 }];
  // una arista: el tejado de dos aguas (sus dos pegatinas) sobre la pirámide; el lomo, en la dirección de las MARCAS
  const giro = tipo === 1 ? 0 : 1, eje = giro ? a : b, cuesta = giro ? b : a, s = Math.SQRT2;
  const q = (/** @type {number} */ r, /** @type {number} */ c, /** @type {number} */ l) => sum(esc(d, r), sum(esc(cuesta, c), esc(eje, l)));
  return [...caras,
    { puntos: [q(1, T, -T), q(1, T, T), q(s, 0, T), q(s, 0, -T)], lado: giro },
    { puntos: [q(1, -T, -T), q(1, -T, T), q(s, 0, T), q(s, 0, -T)], lado: giro + 2 },
    { puntos: [q(1, T, T), q(1, -T, T), q(s, 0, T)], lado: -1 },
    { puntos: [q(1, T, -T), q(1, -T, -T), q(s, 0, -T)], lado: -1 }];
}
/** Caras de las 8 esquinas (un cubo de T a 1): tres pegatinas y tres de plástico. @type {Pegatina3D[]} */
const CARAS_ESQUINA = [];
FACETAS.forEach((f, i) => {
  if (f.hueco >= 0) return;
  const k = f.u.findIndex((x) => Math.abs(x) > 0.5), [m, n] = [0, 1, 2].filter((x) => x !== k);
  for (const alto of [1, T]) {
    const puntos = [[T, T], [1, T], [1, 1], [T, 1]].map(([x, y]) => { const v = [0, 0, 0]; v[k] = f.d[k] * alto; v[m] = f.d[m] * x; v[n] = f.d[n] * y; return v; });
    const fuera = alto === 1;
    CARAS_ESQUINA.push({ puntos, normal: esc(f.u, fuera ? 1 : -1), centro: centroide(puntos), indice: fuera ? i : null, pieza: `e${f.d.map((x) => (x > 0 ? 1 : 0)).join('')}`, ...(fuera ? {} : { sinPegatina: true }) });
  }
});
/** Caras ya hechas de cada pieza en cada hueco (18 × 3). @type {Map<number, Pegatina3D[]>} */
const HECHAS = new Map();
/** @param {number} h @param {number} tipo */
function pegatinasDeHueco(h, tipo) {
  const clave = h * 3 + tipo;
  let r = HECHAS.get(clave);
  if (!r) {
    const medio = esc(HUECOS[h], 0.95); // (un punto de dentro de la pieza: para saber qué lado es fuera)
    r = carasDeHueco(h, tipo).map(({ puntos, lado }) => {
      const c = centroide(puntos);
      let n = unit(cruz(res(puntos[1], puntos[0]), res(puntos[2], puntos[0])));
      if (dot(n, res(c, medio)) < 0) n = esc(n, -1);
      return { puntos, normal: n, centro: c, indice: lado < 0 ? null : DE_HUECO[h][lado], pieza: `h${h}`, ...(lado < 0 ? { sinPegatina: true } : {}) };
    });
    HECHAS.set(clave, r);
  }
  return r;
}
/** Las últimas geometrías: el mismo objeto mientras no cambie la forma. @type {Map<string, Vista3D['geometria']>} */
const FORMAS = new Map();
const RADIO = Math.sqrt(3);
/** @param {EstadoPegatinas} e @returns {Vista3D} */
export function vista3D(e) {
  const tipos = HUECOS.map((_, h) => tipoEnHueco(e, h)), clave = tipos.join('');
  let g = FORMAS.get(clave);
  if (!g) {
    g = { pegatinas: [...CARAS_ESQUINA, ...tipos.flatMap((t, h) => pegatinasDeHueco(h, t))], radio: RADIO, camara: CAMARA_CUBO };
    if (FORMAS.size >= 6) FORMAS.delete(/** @type {string} */ (FORMAS.keys().next().value));
    FORMAS.set(clave, g);
  }
  return { geometria: g, colores: g.pegatinas.map((q) => (q.indice == null || e[q.indice] == null ? -1 : e[q.indice])) };
}
/** @param {EstadoPegatinas} e @param {Movimiento} mov @returns {ParteGiro3D[]} */
export function giro3D(e, mov) {
  const g = leerGiro(mov);
  const peg = vista3D(e).geometria.pegatinas;
  const dentro = (/** @type {Pegatina3D} */ q) => {
    const id = /** @type {string} */ (q.pieza);
    return enCapa(id[0] === 'h' ? HUECOS[Number(id.slice(1))] : [...id.slice(1)].map((x) => (x === '1' ? 1 : -1)), g.capa);
  };
  return [{ eje: EJES[CAPAS[g.capa].eje], angulo: anguloDe(g), pegatinas: peg.flatMap((q, k) => (dentro(q) ? [k] : [])) }];
}
