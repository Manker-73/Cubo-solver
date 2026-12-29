// @ts-check
// Puppet Cube V2: formas alcanzables, tablas y solver (docs/decisiones/shapemods.md).
//
// Marco: el puzzle, sujeto por la esquina pequeña (URF). Girar R es, visto así, girar L al revés que el resto: por cada eje
// solo cuenta cuánto giran la capa contraria a URF (lejana) y la del medio respecto a la de URF. La forma son las otras siete
// esquinas (7!·3⁶ colocaciones, las del 2x2) y solo cambia con la lejana; la del medio nunca se bloquea.
//
// Solver: la tabla de formas da, exacta, la distancia al cubo. Se recorren los caminos hasta el cubo del más corto al más largo,
// eligiendo en cada paso qué capa girar (la de URF o la contraria: la forma queda igual y las aristas no) y con giros del medio
// intercalados; el reparto de aristas y centros con el que acaba cada uno se busca en una tabla de LAZOS (secuencias que
// salen del cubo y vuelven a él, así que solo cambian aristas y centros). Las dos partes se combinan: gana la suma más corta.

import { siCancelada } from '../core/cancelacion.js';
import { permDeIndice, indicePerm } from '../core/perm.js';
import { rngConSemilla } from '../core/rng.js';
import {
  ARISTAS, CAPAS, CENTROS, CUARTO, ESQUINAS, NORMAL, ORDEN_CAPAS, SITIO_ARISTA, SITIO_ESQUINA, CHOCAN, enAnillo, nombreGiro, posturaEsquina,
} from './puppet-geo.js';

/** @import { EstadoPegatinas, Movimiento, Vec3 } from '../core/tipos.js' */

/** Capa lejana, cercana (la de URF) y del medio de cada eje. */
const LEJANA = ['L', 'D', 'B'], CERCANA = ['R', 'U', 'F'], MEDIO = ['M', 'E', 'S'];
const N_PERM = 5040, N_ORI = 729;
export const N_FORMAS = N_PERM * N_ORI;
const CUBO = 0; // forma del cubo resuelto

// ---------- piezas: de pegatinas a números ----------
const caraDe = (/** @type {number} */ i) => Math.floor(i / 9);
/** Sitio y lado de cada pegatina de arista. */
const LADO_ARISTA = new Map(ARISTAS.flatMap((f, k) => f.map((i, s) => /** @type {[number, number]} */ ([i, k * 2 + s]))));
const claveArista = (/** @type {number} */ a, /** @type {number} */ b) => ARISTAS.findIndex((f) => caraDe(f[0]) === a && caraDe(f[1]) === b);
/** Arista del sitio k: pieza·2 + 1 si está volteada; −1 si no existe. @param {EstadoPegatinas} e @param {number} k */
export function leerArista(e, k) {
  const [a, b] = ARISTAS[k].map((i) => e[i]), p = claveArista(a, b);
  if (p >= 0) return p * 2;
  const q = claveArista(b, a);
  return q >= 0 ? q * 2 + 1 : -1;
}
/** Las 24 maneras de colocar los centros (color de cada cara) y su índice. */
export const ROT_CENTROS = (() => {
  const r = [[0, 1, 2, 3, 4, 5]], vistas = new Set([r[0].join()]);
  for (const x of r) for (const c of ORDEN_CAPAS.slice(6)) {
    const y = CENTROS.map((i) => x[caraDe(CUARTO[c][i])]);
    if (!vistas.has(y.join())) { vistas.add(y.join()); r.push(y); }
  }
  return r;
})();
const INDICE_ROT = new Map(ROT_CENTROS.map((x, i) => [x.join(), i]));

/** Efecto de girar k cuartos una capa sobre las aristas: de dónde viene cada una (sitio·2 + lado). @param {string} capa @param {number} k */
function efecto(capa, k) {
  const de = Array.from({ length: 12 }, (_, i) => i * 2);
  let c = [0, 1, 2, 3, 4, 5];
  for (let v = 0; v < k; v++) {
    const antes = de.slice();
    ARISTAS.forEach((f, i) => { const o = /** @type {number} */ (LADO_ARISTA.get(CUARTO[capa][f[0]])); de[i] = antes[o >> 1] ^ (o & 1); });
    c = CENTROS.map((i) => c[caraDe(CUARTO[capa][i])]);
  }
  return { de, centros: c };
}
/**
 * Los 27 giros del marco: 9 por eje. tipo 0 = la lejana, 1 = la cercana (en el marco giran la lejana y la del medio), 2 = la del
 * medio; k = 1, 2 o 3 cuartos. La cercana, vista desde su cara, gira k cuartos en el mismo sentido que la lejana desde la suya.
 */
export const OPS = (() => {
  /** @type {Array<{ eje: number, tipo: number, k: number, de: Uint8Array, rot: Uint8Array }>} */
  const l = [];
  for (let eje = 0; eje < 3; eje++) for (let tipo = 0; tipo < 3; tipo++) for (let k = 1; k < 4; k++) {
    // M gira como L y E como D, pero S gira como F: respecto a B, al revés
    const kMedio = eje === 2 ? 4 - k : k;
    const a = tipo < 2 ? efecto(LEJANA[eje], k) : efecto('U', 0), b = tipo > 0 ? efecto(MEDIO[eje], kMedio) : efecto('U', 0);
    const de = Uint8Array.from(a.de, (x, i) => (x !== i * 2 ? x : b.de[i]));
    const rot = Uint8Array.from(ROT_CENTROS, (x) => /** @type {number} */ (INDICE_ROT.get(b.centros.map((c) => x[c]).join())));
    l.push({ eje, tipo, k, de, rot });
  }
  return l;
})();
export const op = (/** @type {number} */ eje, /** @type {number} */ tipo, /** @type {number} */ k) => eje * 9 + tipo * 3 + k - 1;
/** El contrario de cada giro. */
export const INVERSO = OPS.map((o) => op(o.eje, o.tipo, 4 - o.k));

/**
 * Huellas de un reparto. El resuelto se ve igual desde 12 sitios: las 6 simetrías que dejan URF donde está (3 giros alrededor
 * de su diagonal, y en el espejo) y, de cada uno, el reparto al revés. Si un reparto sale con un lazo, los otros 11 también, así
 * que la tabla guarda uno. Cada huella es el XOR de un número por arista en su sitio y otro por los centros, y cambiar de
 * punto de vista solo cambia qué números son: se llevan las 12 a la vez y se busca la menor.
 */
const VISTAS = 12;
const H = (() => {
  const caras = [[0, 1, 2, 3, 4, 5], [1, 2, 0, 4, 5, 3], [2, 0, 1, 5, 3, 4], [1, 0, 2, 4, 3, 5], [0, 2, 1, 3, 5, 4], [2, 1, 0, 5, 4, 3]];
  const rng = rngConSemilla(20261229), n = () => (rng() * 4294967296) | 0;
  const base = [288, 288, 24, 24].map((m) => Int32Array.from({ length: m }, n));
  const r = base.map((l) => new Int32Array(l.length * VISTAS));
  /** Sitio·2 + lado de la arista k (o pieza k) vista desde s: su primera pegatina. */
  const lado = caras.map((s) => ARISTAS.map((q) => { const [a, b] = q.map((i) => s[caraDe(i)]), k = claveArista(a, b); return k >= 0 ? k * 2 : claveArista(b, a) * 2 + 1; }));
  for (let v = 0; v < VISTAS; v++) {
    const s = v % 6, alReves = v >= 6;
    for (let k = 0; k < 12; k++) for (let x = 0; x < 24; x++) {
      const [sitio, val] = alReves ? [x >> 1, k * 2 + (x & 1)] : [k, x], a = lado[s][sitio], b = lado[s][val >> 1];
      const i = (a >> 1) * 24 + (b & ~1) + ((val ^ a ^ b) & 1);
      r[0][(k * 24 + x) * VISTAS + v] = base[0][i]; r[1][(k * 24 + x) * VISTAS + v] = base[1][i];
    }
    ROT_CENTROS.forEach((c0, x) => {
      const c = alReves ? c0.map((_, i) => c0.indexOf(i)) : c0, y = c.slice();
      c.forEach((color, i) => { y[caras[s][i]] = caras[s][color]; });
      const i = /** @type {number} */ (INDICE_ROT.get(y.join()));
      r[2][x * VISTAS + v] = base[2][i]; r[3][x * VISTAS + v] = base[3][i];
    });
  }
  return { a: r[0], b: r[1], ca: r[2], cb: r[3] };
})();

// ---------- formas ----------
/** @type {null | { dist: Uint8Array, perm: Uint16Array, ori: Uint16Array, cp: Uint8Array, co: Uint8Array, anillo: Uint16Array[], formas: number, maximo: number }} */
let F = null;
/** Unidades del anillo que, al girar, golpean alguna de las quietas (en dos mitades de 8), para cada giro. */
const GOLPEAN = (() => {
  const r = new Uint16Array(2048);
  for (let g = 0; g < 4; g++) for (let mitad = 0; mitad < 2; mitad++) for (let q = 0; q < 256; q++) {
    for (let i = 0; i < 16; i++) if (CHOCAN[g][i] & (q << (8 * mitad))) r[g * 512 + mitad * 256 + q] |= 1 << i;
  }
  return r;
})();
/** Giros de la capa lejana del eje posibles en esa forma: bit 0 horario, 1 media vuelta horaria, 2 antihorario, 3 media vuelta antihoraria. @param {number} forma @param {number} eje */
export function legales(forma, eje) {
  const { cp, co, anillo } = /** @type {NonNullable<typeof F>} */ (F);
  const p = ((forma / N_ORI) | 0) * 8, o = (forma % N_ORI) * 8, t = anillo[eje];
  let lejos = 0, cerca = 0;
  for (let i = 0; i < 8; i++) {
    const m = t[(cp[p + i] * 8 + i) * 3 + co[o + i]];
    if (SITIO_ESQUINA[i][eje] < 0) lejos |= m; else cerca |= m;
  }
  // (horario mirando la capa lejana desde fuera: ángulo positivo alrededor del eje)
  const q = cerca & 255, w = 256 + (cerca >> 8);
  return ((GOLPEAN[q] | GOLPEAN[w]) & lejos ? 0 : 1) | ((GOLPEAN[512 + q] | GOLPEAN[512 + w]) & lejos ? 0 : 2)
    | ((GOLPEAN[1024 + q] | GOLPEAN[1024 + w]) & lejos ? 0 : 4) | ((GOLPEAN[1536 + q] | GOLPEAN[1536 + w]) & lejos ? 0 : 8);
}
/** ¿Se puede girar k cuartos (1, 2, 3 = antihorario) con esos giros libres? @param {number} libres @param {number} k */
export const puede = (libres, k) => (k === 1 ? libres & 1 : k === 2 ? libres & 10 : libres & 4) !== 0;

export function crearFormas() {
  if (F) return F;
  const cp = new Uint8Array(N_PERM * 8), co = new Uint8Array(N_ORI * 8);
  for (let i = 0; i < N_PERM; i++) permDeIndice(i, 7).forEach((/** @type {number} */ x, /** @type {number} */ k) => { cp[i * 8 + k + 1] = x + 1; });
  for (let i = 0; i < N_ORI; i++) {
    let s = 0;
    for (let k = 6, x = i; k > 0; k--) { co[i * 8 + k] = x % 3; s += x % 3; x = (x / 3) | 0; }
    co[i * 8 + 7] = (3 - (s % 3)) % 3;
  }
  // de dónde viene la esquina de cada sitio y cuánto gira, en los tres giros de cada capa lejana
  const perm = new Uint16Array(N_PERM * 9), ori = new Uint16Array(N_ORI * 9);
  for (let g = 0; g < 9; g++) {
    const P = CUARTO[LEJANA[(g / 3) | 0]];
    let de = ESQUINAS.map((_, i) => ({ i, o: 0 }));
    for (let v = 0; v <= g % 3; v++) {
      const antes = de;
      de = ESQUINAS.map((f) => {
        const x = P[f[0]], i = ESQUINAS.findIndex((q) => q.includes(x)), j = ESQUINAS[i].indexOf(x);
        return { i: antes[i].i, o: (antes[i].o + 3 - j) % 3 };
      });
    }
    for (let i = 0; i < N_PERM; i++) perm[i * 9 + g] = indicePerm(de.slice(1).map((d) => cp[i * 8 + d.i] - 1));
    for (let i = 0; i < N_ORI; i++) { let x = 0; for (let k = 1; k < 7; k++) x = x * 3 + ((co[i * 8 + de[k].i] + de[k].o) % 3); ori[i * 9 + g] = x; }
  }
  const anillo = [0, 1, 2].map((eje) => Uint16Array.from({ length: 192 }, (_, k) => {
    const pieza = Math.floor(k / 24), pos = Math.floor(k / 3) % 8, o = k % 3;
    const p = posturaEsquina(pos, [0, 1, 2].map((j) => caraDe(ESQUINAS[pieza][(j - o + 3) % 3])));
    return p ? enAnillo(eje, p) : 0;
  }));
  const dist = new Uint8Array(N_FORMAS).fill(255);
  F = { dist, perm, ori, cp, co, anillo, formas: 1, maximo: 0 };
  dist[CUBO] = 0;
  let capa = [CUBO];
  for (let d = 1; capa.length; d++) {
    /** @type {number[]} */
    const sig = [];
    for (const f of capa) for (let eje = 0; eje < 3; eje++) {
      const libres = legales(f, eje);
      for (let k = 1; k < 4; k++) {
        if (!puede(libres, k)) continue;
        const h = mover(f, eje, k);
        if (dist[h] === 255) { dist[h] = d; sig.push(h); }
      }
    }
    F.formas += sig.length;
    if (sig.length) F.maximo = d;
    capa = sig;
  }
  return F;
}
/** @param {number} forma @param {number} eje @param {number} k */
export function mover(forma, eje, k) {
  const { perm, ori } = /** @type {NonNullable<typeof F>} */ (F), g = eje * 3 + k - 1;
  return perm[((forma / N_ORI) | 0) * 9 + g] * N_ORI + ori[(forma % N_ORI) * 9 + g];
}
/** Giros al cubo desde esa forma (sin contar los del medio), o −1 si no se alcanza. @param {number} forma */
export const distanciaForma = (forma) => { const d = crearFormas().dist[forma]; return d === 255 ? -1 : d; };
/** Cuántas formas hay a cada distancia del cubo. */
export function repartoFormas() {
  /** @type {number[]} */
  const r = [];
  for (const d of crearFormas().dist) if (d !== 255) r[d] = (r[d] || 0) + 1;
  return r;
}

// ---------- lazos ----------
/** Mitades: todo lo que hay a HONDURA giros o menos del resuelto. Un lazo es una mitad y otra al revés, con la misma forma. */
const HONDURA = 4, MAX_MITADES = 100_000;
/** Lazos guardados (uno por cada 12): todos los de 7 giros o menos y, hasta MAX_LAZOS, de 8. Casillas de 3 bytes, solo con la huella. */
const MAX_LAZOS = 1_150_000, CASILLAS = 1 << 21;
const CASILLAS_MITADES = 1 << 18;
/** @typedef {{ n: number, ar: Uint8Array, inv: Uint8Array, cen: Uint8Array, forma: Uint32Array, padre: Uint32Array, giro: Uint8Array, coste: Uint8Array, clave: Int32Array, donde: Int32Array }} Mitades */
/** @type {null | { huella: Uint16Array, extra: Uint8Array, lazos: number, m: Mitades, invCen: Uint8Array, producto: Uint8Array }} */
let T = null;
export const tablasListas = () => !!(F && T);

/** Busca una mitad por su forma y su reparto (su huella en la vista 0); −1 − casilla si no está. @param {Mitades} m @param {number} x @param {number} y @param {number} forma */
function casillaMitad(m, x, y, forma) {
  const k = x ^ Math.imul(forma + 1, 0x9e3779b1);
  let i = (k ^ (k >>> 15)) & (CASILLAS_MITADES - 1);
  for (; m.donde[i]; i = (i + 1) & (CASILLAS_MITADES - 1)) if (m.clave[i] === y && m.forma[m.donde[i] - 1] === forma) return m.donde[i] - 1;
  return -1 - i;
}
/** Todo lo que está a HONDURA giros o menos, en orden. @returns {{ m: Mitades, niveles: number[] }} */
function crearMitades() {
  const N = MAX_MITADES;
  /** @type {Mitades} */
  const m = {
    n: 1, ar: new Uint8Array(N * 12), inv: new Uint8Array(N * 12), cen: new Uint8Array(N), forma: new Uint32Array(N), padre: new Uint32Array(N),
    giro: new Uint8Array(N), coste: new Uint8Array(N), clave: new Int32Array(CASILLAS_MITADES), donde: new Int32Array(CASILLAS_MITADES),
  };
  const { ar, cen, forma } = m;
  const guardar = (/** @type {number} */ i) => {
    let x = H.ca[cen[i] * VISTAS], y = H.cb[cen[i] * VISTAS];
    for (let k = 0; k < 12; k++) { const z = (k * 24 + ar[i * 12 + k]) * VISTAS; x ^= H.a[z]; y ^= H.b[z]; }
    const c = casillaMitad(m, x, y, forma[i]);
    if (c >= 0) return false;
    m.donde[-1 - c] = i + 1; m.clave[-1 - c] = y;
    return true;
  };
  for (let i = 0; i < 12; i++) ar[i] = i * 2;
  guardar(0);
  const niveles = [0, 1];
  for (let d = 1; d <= HONDURA; d++) {
    for (let i = niveles[d - 1]; i < niveles[d]; i++) for (let eje = 0; eje < 3; eje++) {
      const libres = legales(forma[i], eje);
      for (let g = eje * 9; g < eje * 9 + 9; g++) {
        const o = OPS[g], n = m.n;
        if (o.tipo < 2 && !puede(libres, o.k)) continue;
        forma[n] = o.tipo < 2 ? mover(forma[i], eje, o.k) : forma[i];
        cen[n] = o.rot[cen[i]];
        for (let k = 0; k < 12; k++) ar[n * 12 + k] = ar[i * 12 + (o.de[k] >> 1)] ^ (o.de[k] & 1);
        if (!guardar(n)) continue;
        m.padre[n] = i; m.giro[n] = g; m.coste[n] = d;
        m.n++;
      }
    }
    niveles.push(m.n);
  }
  // al revés: dónde está cada arista (sitio·2 + volteo)
  for (let i = 0; i < m.n; i++) for (let k = 0; k < 12; k++) { const x = ar[i * 12 + k]; m.inv[i * 12 + (x >> 1)] = k * 2 + (x & 1); }
  return { m, niveles };
}

export function crearTablas() {
  crearFormas();
  if (T) return;
  const { m, niveles } = crearMitades();
  const invCen = new Uint8Array(24), producto = new Uint8Array(576);
  ROT_CENTROS.forEach((x, i) => {
    invCen[i] = /** @type {number} */ (INDICE_ROT.get(x.map((_, c) => x.indexOf(c)).join()));
    ROT_CENTROS.forEach((y, j) => { producto[i * 24 + j] = /** @type {number} */ (INDICE_ROT.get(y.map((c) => x[c]).join())); });
  });
  // mitades de cada coste, por forma; de las formas que son la misma vista desde las 6 simetrías, basta una
  const porForma = niveles.slice(1).map((hasta, d) => {
    /** @type {Map<number, number[]>} */
    const l = new Map();
    for (let i = niveles[d]; i < hasta; i++) { const x = l.get(m.forma[i]); if (x) x.push(i); else l.set(m.forma[i], [i]); }
    return l;
  });
  const t = T = { huella: new Uint16Array(CASILLAS), extra: new Uint8Array(CASILLAS), lazos: 0, m, invCen, producto };
  const unaDeCada = formasSinSimetrias(porForma[HONDURA].keys());
  // lazos del más corto al más largo; con el cubo formado a la mitad, al final: son casi todos giros del medio, muy repetidos
  const eje = (/** @type {number} */ i) => (i ? OPS[m.giro[i]].eje : 3);
  for (let c = 0; c <= 2 * HONDURA && t.lazos < MAX_LAZOS; c++) {
    const A = porForma[(c + 1) >> 1], B = porForma[c >> 1];
    for (const f of [...A.keys()].sort((x, y) => Number(x === CUBO) - Number(y === CUBO))) {
      const la = /** @type {number[]} */ (A.get(f)), lb = B.get(f);
      if (!lb || !unaDeCada.has(f)) continue;
      // (con las dos mitades del mismo coste, b y a al revés es el mismo lazo al revés)
      for (let i = 0; i < la.length && t.lazos < MAX_LAZOS; i++) for (let j = A === B ? i : 0; j < lb.length; j++) {
        if (c === 0 || eje(la[i]) !== eje(lb[j])) meterLazo(la[i], lb[j]); // (acabando en el mismo eje se juntan: es uno más corto; el vacío, sí: es acabar justo al recuperar el cubo)
      }
    }
  }
}
/** Una forma de cada grupo de las que son la misma vista desde otra de las 6 simetrías. @param {Iterable<number>} formas */
function formasSinSimetrias(formas) {
  const todas = new Set(formas), r = new Set(), vistas = new Set();
  // las seis simetrías permutan los ejes; un espejo, además, cambia el sentido
  const ejes = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [0, 2, 1], [2, 1, 0]];
  /** @type {Map<number, number[]>} las seis vistas de cada forma */
  const imagen = new Map([[CUBO, ejes.map(() => CUBO)]]);
  for (const [f, im] of imagen) for (let eje = 0; eje < 3; eje++) for (let k = 1; k < 4; k++) {
    const d = /** @type {NonNullable<typeof F>} */ (F).dist, h = mover(f, eje, k);
    if (imagen.has(h) || d[h] > HONDURA || !puede(legales(f, eje), k)) continue;
    imagen.set(h, im.map((x, s) => mover(x, ejes[s][eje], s < 3 ? k : 4 - k)));
  }
  for (const f of [...todas, ...imagen.keys()]) {
    if (vistas.has(f)) continue;
    r.add(f);
    for (const x of /** @type {number[]} */ (imagen.get(f))) vistas.add(x);
  }
  return r;
}
/** Las dos mitades de la última huella calculada. */
let hx = 0, hy = 0;
const REPARTO = new Uint8Array(12);
/**
 * Huella de un reparto: la menor de las 12 vistas, en hx y hy. (Las 12 en variables sueltas, no en un array: aquí se va
 * casi todo el tiempo de las tablas y del solver.)
 * @param {Uint8Array} e aristas @param {number} desde @param {number} c centros
 */
function huellaDe(e, desde, c) {
  const HA = H.a, HB = H.b, HC = H.ca, q = c * VISTAS;
  let h0 = HC[q], h1 = HC[q + 1], h2 = HC[q + 2], h3 = HC[q + 3], h4 = HC[q + 4], h5 = HC[q + 5], h6 = HC[q + 6], h7 = HC[q + 7], h8 = HC[q + 8], h9 = HC[q + 9], h10 = HC[q + 10], h11 = HC[q + 11];
  for (let k = 0; k < 12; k++) {
    const z = (k * 24 + e[desde + k]) * VISTAS;
    h0 ^= HA[z]; h1 ^= HA[z + 1]; h2 ^= HA[z + 2]; h3 ^= HA[z + 3]; h4 ^= HA[z + 4]; h5 ^= HA[z + 5]; h6 ^= HA[z + 6]; h7 ^= HA[z + 7]; h8 ^= HA[z + 8]; h9 ^= HA[z + 9]; h10 ^= HA[z + 10]; h11 ^= HA[z + 11];
  }
  let j = 0, min = h0;
  if (h1 < min) { min = h1; j = 1; } if (h2 < min) { min = h2; j = 2; } if (h3 < min) { min = h3; j = 3; } if (h4 < min) { min = h4; j = 4; } if (h5 < min) { min = h5; j = 5; } if (h6 < min) { min = h6; j = 6; } if (h7 < min) { min = h7; j = 7; } if (h8 < min) { min = h8; j = 8; } if (h9 < min) { min = h9; j = 9; } if (h10 < min) { min = h10; j = 10; } if (h11 < min) { min = h11; j = 11; }
  let y = H.cb[q + j];
  for (let k = 0; k < 12; k++) y ^= HB[(k * 24 + e[desde + k]) * VISTAS + j];
  hx = min; hy = y;
}
/** Mete en la tabla el lazo «a y luego b al revés», si su reparto (o el mismo desde otra vista) no estaba. @param {number} a @param {number} b */
function meterLazo(a, b) {
  const t = /** @type {NonNullable<typeof T>} */ (T), { ar, inv, cen } = t.m, a12 = a * 12, b12 = b * 12;
  for (let k = 0; k < 12; k++) { const q = inv[b12 + k]; REPARTO[k] = ar[a12 + (q >> 1)] ^ (q & 1); }
  huellaDe(REPARTO, 0, t.producto[cen[a] * 24 + t.invCen[cen[b]]]);
  const r = (hy & 0xffff) || 1, s = hy >>> 24;
  let i = mezclar(hx);
  while (t.huella[i]) { if (t.huella[i] === r && t.extra[i] === s) return; i = (i + 1) & (CASILLAS - 1); }
  t.huella[i] = r; t.extra[i] = s; t.lazos++;
}
/** Casilla de una huella (la menor de 12 tiene los bits altos casi iguales: solo cuentan los bajos). @param {number} x */
const mezclar = (x) => (x ^ (x >>> 11)) & (CASILLAS - 1);
/** ¿Está ese reparto (o su huella)? @param {Uint8Array} e aristas @param {number} desde @param {number} c centros */
function enTabla(e, desde, c) {
  const { huella, extra } = /** @type {NonNullable<typeof T>} */ (T);
  huellaDe(e, desde, c);
  const r = (hy & 0xffff) || 1, s = hy >>> 24;
  for (let i = mezclar(hx); huella[i]; i = (i + 1) & (CASILLAS - 1)) if (huella[i] === r && extra[i] === s) return true;
  return false;
}
/** Mitades miradas por partirLazo desde que empezó la última búsqueda (para los tests). */
let miradas = 0;
/**
 * Las dos mitades del lazo más corto que da ese reparto (a y luego b al revés), o null si era una coincidencia de huellas:
 * para cada b, la mitad a tiene que ser el reparto con b detrás.
 * @param {ArrayLike<number>} e aristas @param {number} c centros @param {number} tope giros que puede tener (sin mirar los más largos: cerca del cubo hay miles de coincidencias) @returns {{ a: number, b: number, coste: number } | null}
 */
function partirLazo(e, c, tope) {
  const { m, producto } = /** @type {NonNullable<typeof T>} */ (T);
  /** @type {{ a: number, b: number, coste: number } | null} */
  let mejor = null;
  for (let b = 0; b < m.n; b++) {
    if (m.coste[b] * 2 > tope) break;
    miradas++;
    const cen = producto[c * 24 + m.cen[b]] * VISTAS;
    let x = H.ca[cen], y = H.cb[cen];
    for (let k = 0; k < 12; k++) { const v = m.ar[b * 12 + k], z = (k * 24 + (e[v >> 1] ^ (v & 1))) * VISTAS; x ^= H.a[z]; y ^= H.b[z]; }
    const a = casillaMitad(m, x, y, m.forma[b]);
    if (a >= 0 && m.coste[a] + m.coste[b] <= tope) { mejor = { a, b, coste: m.coste[a] + m.coste[b] }; tope = mejor.coste - 1; }
  }
  return mejor;
}
/** Giros del marco que llevan del resuelto a la mitad i. @param {number} i */
function caminoMitad(i) {
  const { m } = /** @type {NonNullable<typeof T>} */ (T), r = [];
  for (; i; i = m.padre[i]) r.push(m.giro[i]);
  return r.reverse();
}
export const medidas = () => ({
  formas: F ? F.formas : 0, maximo: F ? F.maximo : 0, lazos: T ? T.lazos : 0, mitades: T ? T.m.n : 0,
  mb: /** @type {unknown[]} */ ([...Object.values(F || {}), ...Object.values(T || {}), ...Object.values(T ? T.m : {})]).reduce((/** @type {number} */ s, x) => s + (ArrayBuffer.isView(x) ? x.byteLength : 0), 0) / 1e6,
});

// ---------- del estado al marco y al revés ----------
/** Las 24 rotaciones del cubo entero: adónde va cada eje, y cada cara. */
const ROTACIONES = (() => {
  /** @type {Vec3[][]} */
  const l = [];
  for (const x of NORMAL) for (const y of NORMAL) {
    if (x.some((v, k) => v !== 0 && y[k] !== 0)) continue;
    l.push([x, y, [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]]);
  }
  return l;
})();
const girado = (/** @type {Vec3[]} */ R, /** @type {Vec3} */ v) => [0, 1, 2].map((k) => R[0][k] * v[0] + R[1][k] * v[1] + R[2][k] * v[2]);
const igual = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.every((x, k) => x === b[k]);
/** Pegatina a la que va cada una al girar el cubo entero. */
const PEGATINAS_ROT = ROTACIONES.map((R) => {
  const cara = NORMAL.map((n) => NORMAL.findIndex((m) => igual(m, girado(R, n))));
  const r = new Array(54).fill(-1);
  const poner = (/** @type {number[][]} */ piezas, /** @type {Vec3[]} */ sitios) => piezas.forEach((f, k) => {
    const g = piezas[sitios.findIndex((s) => igual(s, girado(R, sitios[k])))];
    for (const i of f) r[i] = /** @type {number} */ (g.find((j) => caraDe(j) === cara[caraDe(i)]));
  });
  poner(ESQUINAS, SITIO_ESQUINA); poner(ARISTAS, SITIO_ARISTA); poner(CENTROS.map((i) => [i]), NORMAL);
  return r;
});
/**
 * Un estado completo (ya validado) en el marco: con el cubo entero girado para que la esquina pequeña quede en URF.
 * `marco`: la rotación que lo devuelve a como lo tiene el usuario.
 * @param {EstadoPegatinas} e
 */
export function alMarco(e) {
  const q = PEGATINAS_ROT.findIndex((P) => ESQUINAS[0].every((i) => e[P[i]] === caraDe(i)));
  if (q < 0) throw new Error('Puppet: no está la esquina pequeña.');
  const m = PEGATINAS_ROT[q].map((j) => e[j]);
  return { marco: ROTACIONES[q], forma: formaDe(m), aristas: Uint8Array.from(ARISTAS, (_, k) => leerArista(m, k)), centros: INDICE_ROT.get(CENTROS.map((i) => m[i]).join()) ?? -1 };
}
/** Forma (índice) de un estado con la esquina pequeña en URF. @param {EstadoPegatinas} m */
function formaDe(m) {
  let ori = 0;
  const perm = ESQUINAS.slice(1).map((f, k) => {
    const c = f.map((i) => m[i]), p = ESQUINAS.findIndex((g) => g.every((i) => c.includes(caraDe(i)))), o = c.indexOf(caraDe(ESQUINAS[p][0]));
    if (k < 6) ori = ori * 3 + o;
    return p - 1;
  });
  return indicePerm(perm) * N_ORI + ori;
}
/** Pegatinas de un estado del marco (sin girar). @param {number} forma @param {ArrayLike<number>} aristas @param {number} centros @returns {EstadoPegatinas} */
export function desdeMarco(forma, aristas, centros) {
  const { cp, co } = crearFormas(), e = new Array(54).fill(-1), p = Math.floor(forma / N_ORI) * 8, o = (forma % N_ORI) * 8;
  ESQUINAS.forEach((f, i) => f.forEach((_, j) => { e[f[(j + co[o + i]) % 3]] = caraDe(ESQUINAS[cp[p + i]][j]); }));
  ARISTAS.forEach((f, k) => f.forEach((i, s) => { e[i] = caraDe(ARISTAS[aristas[k] >> 1][s ^ (aristas[k] & 1)]); }));
  CENTROS.forEach((i, k) => { e[i] = ROT_CENTROS[centros][k]; });
  return e;
}

/** Un paso: en un eje, cuánto gira la capa lejana (k) y cuánto la del medio (m) respecto a la de URF. @typedef {{ eje: number, k: number, m: number }} Paso */
/** Junta los giros seguidos del mismo eje. @param {number[]} ops @returns {Paso[]} */
export function aPasos(ops) {
  /** @type {Paso[]} */
  const r = [];
  for (const g of ops) {
    const { eje, tipo, k } = OPS[g];
    let u = r[r.length - 1];
    if (!u || u.eje !== eje) { u = { eje, k: 0, m: 0 }; r.push(u); }
    if (tipo < 2) u.k = (u.k + k) % 4;
    if (tipo > 0) u.m = (u.m + k) % 4;
    if (!u.k && !u.m) r.pop();
  }
  return r;
}
/** Giros que cuesta un paso. @param {number} k @param {number} m */
const coste = (k, m) => (!k || !m || k === m ? 1 : 2);
const largo = (/** @type {Paso[]} */ l) => l.reduce((s, p) => s + coste(p.k, p.m), 0);
/**
 * Pasos del marco en giros con nombre, desde una forma y con el cubo sujeto así. Cada giro, en el sentido libre.
 * @param {number} forma @param {Paso[]} pasos @param {Vec3[]} marco @returns {Movimiento[] | null} null si alguno estuviera bloqueado
 */
export function aGiros(forma, pasos, marco) {
  /** @type {Movimiento[]} */
  const r = [];
  const nombre = (/** @type {Vec3} */ n, /** @type {number} */ q) => r.push(nombreGiro(ORDEN_CAPAS[[0, 3, 1, 4, 2, 5].indexOf(NORMAL.findIndex((x) => igual(x, girado(marco, n))))], q));
  /** @param {number} eje @param {number} m cuartos horarios vistos desde la capa lejana */
  const medio = (eje, m) => {
    const lejos = [0, 0, 0]; lejos[eje] = -1;
    const n = girado(marco, lejos), a = n.findIndex((x) => x !== 0), capa = MEDIO[a];
    const q = CAPAS[capa].lado === n[a] ? m : 4 - m;
    r.push(nombreGiro(capa, q === 3 ? -1 : q));
  };
  for (const { eje, k, m } of pasos) {
    let resto = m;
    if (k) {
      const libres = legales(forma, eje);
      if (!puede(libres, k)) return null;
      const q = k === 1 ? 1 : k === 3 ? -1 : libres & 2 ? 2 : -2, lejos = [0, 0, 0];
      lejos[eje] = -1;
      if (m === k) {
        // girar la capa de URF: en el marco es lo mismo que girar las otras dos, y el cubo entero queda girado
        nombre(lejos.map((x) => -x), q);
        const R = giroEje(eje, -k);
        marco = [0, 1, 2].map((c) => girado(marco, R[c]));
        resto = 0;
      } else nombre(lejos, q);
      forma = mover(forma, eje, k);
    }
    if (resto) medio(eje, resto);
  }
  return r;
}
/** Rotación de q cuartos (mano derecha) alrededor de un eje. @param {number} eje @param {number} q @returns {Vec3[]} */
function giroEje(eje, q) {
  const b = (eje + 1) % 3, c = (eje + 2) % 3;
  return [0, 1, 2].map((i) => {
    const v = [0, 0, 0]; v[i] = 1;
    for (let k = 0; k < (q + 8) % 4; k++) { const t = v[b]; v[b] = -v[c]; v[c] = t; }
    return v.map((x) => x || 0);
  });
}

// ---------- solver ----------
/** Nodos que se gastan en acortar la solución (y no milisegundos: igual en cualquier máquina). Sin ninguna, se sigue hasta dar con ella. */
export const PRESUPUESTO = { nodos: 2_000_000 };
/**
 * Cerca del cubo, los caminos se parecen mucho entre ellos y aciertan bastante menos (hasta 100 millones de nodos). Si con la forma a
 * menos de LEJOS giros no sale nada en esos nodos, se aleja ALEJAR giros y sigue desde ahí: algo más larga, pero mucho antes.
 */
const CERCA = { LEJOS: 12, ALEJAR: 4, NODOS: 4_000_000 };
/**
 * Pasos del marco que resuelven ese estado, los menos que encuentra con el presupuesto.
 * @param {{ forma: number, aristas: Uint8Array, centros: number }} s
 * @param {{ nodos?: number, alProgreso?: (f: number) => void }} [opciones]
 * @returns {{ pasos: Paso[], corte: number, nodos: number, miradas: number, giros: number }} corte: pasos hasta recuperar el cubo
 */
export function resolverMarco(s, { nodos: tope = PRESUPUESTO.nodos, alProgreso } = {}) {
  crearTablas();
  const { dist } = /** @type {NonNullable<typeof F>} */ (F);
  if (dist[s.forma] === 255) throw new Error('Puppet: forma no alcanzable.');
  const HONDO = 64, ar = new Uint8Array(HONDO * 12), cam = new Uint8Array(HONDO);
  ar.set(s.aristas, 0);
  let nodos = 0, mejor = Infinity, agotado = false, corta = Infinity;
  /** @type {number[]} giros con los que se ha alejado antes de buscar */
  const antes = [];
  miradas = 0;
  /** @type {number[]} */
  let camino = [];
  let lazo = { a: 0, b: 0, coste: 0 };
  /** Un camino que acaba en el cubo: si su reparto es de un lazo, es una solución. @param {number} n @param {number} c @param {Uint8Array} e */
  function llegar(n, c, e) {
    const l = partirLazo(e, c, Math.min(2 * HONDURA, mejor - 1 - n));
    if (l) { mejor = n + l.coste; lazo = l; camino = [...antes, ...cam.subarray(0, n)]; }
  }
  /**
   * @param {number} n profundidad (giros) @param {number} forma @param {number} c centros
   * @param {number} togo giros que quedan @param {number} ultimo giro anterior (−1: ninguno)
   */
  function bajar(n, forma, c, togo, ultimo) {
    const b = n * 12, a = b + 12;
    const ultEje = ultimo < 0 ? -1 : OPS[ultimo].eje, ultTipo = ultimo < 0 ? 0 : OPS[ultimo].tipo;
    for (let eje = 0; eje < 3; eje++) {
      // en el mismo eje solo cabe un giro del medio después de uno de fuera, y sin dejar los tres grupos en uno
      const soloMedio = eje === ultEje;
      if (soloMedio && ultTipo === 2) continue;
      const libres = soloMedio ? 0 : legales(forma, eje);
      for (let g = eje * 9 + (soloMedio ? 6 : 0); g < eje * 9 + 9; g++) {
        const o = OPS[g];
        // (la lejana y luego la del medio lo mismo es la cercana; la cercana y luego deshacer el medio, la lejana)
        if (soloMedio && (ultTipo === 1 || o.k === OPS[ultimo].k)) continue;
        if (o.tipo < 2 && !puede(libres, o.k)) continue;
        const h = o.tipo < 2 ? mover(forma, eje, o.k) : forma;
        if (dist[h] > togo - 1) continue;
        if ((++nodos & 32767) === 0) { siCancelada(); if (alProgreso) alProgreso(nodos / (nodos + tope)); }
        if (nodos >= (mejor < Infinity ? tope : corta)) { agotado = true; return; }
        const de = o.de, c2 = o.rot[c];
        for (let k = 0; k < 12; k++) { const x = de[k]; ar[a + k] = ar[b + (x >> 1)] ^ (x & 1); }
        cam[n] = g;
        if (togo === 1) {
          if (enTabla(ar, a, c2)) llegar(n + 1, c2, ar.slice(a, a + 12));
          continue;
        }
        bajar(n + 1, h, c2, togo - 1, g);
        if (agotado) return;
      }
    }
  }
  let { forma, centros } = s;
  for (;;) {
    corta = dist[forma] < CERCA.LEJOS ? nodos + CERCA.NODOS : Infinity;
    for (let giros = dist[forma]; giros < mejor && giros < HONDO - 1 && !agotado; giros++) {
      if (giros === 0) llegar(0, centros, ar.slice(0, 12)); else bajar(0, forma, centros, giros, -1);
    }
    if (mejor < Infinity) break;
    agotado = false;
    for (let k = 0; k < CERCA.ALEJAR; k++) {
      // de los giros de fuera que más alejan, uno (siempre el mismo con el mismo estado); en el eje del anterior, solo si no hay otro
      const ult = antes.length ? OPS[antes[antes.length - 1]].eje : -1, todos = OPS.flatMap((o, g) => (o.tipo < 2 && puede(legales(forma, o.eje), o.k) ? [{ g, h: mover(forma, o.eje, o.k) }] : []));
      const otros = todos.filter((x) => OPS[x.g].eje !== ult), l = otros.length ? otros : todos;
      const lejos = Math.max(...l.map((x) => dist[x.h])), mejores = l.filter((x) => dist[x.h] === lejos), { g, h } = mejores[(forma + k) % mejores.length], { de, rot } = OPS[g], era = ar.slice(0, 12);
      for (let i = 0; i < 12; i++) ar[i] = era[de[i] >> 1] ^ (de[i] & 1);
      centros = rot[centros]; forma = h;
      antes.push(g);
    }
  }
  // el lazo «a y luego b al revés» da ese reparto desde el resuelto: la vuelta es b y luego a al revés
  const { a, b } = lazo, vuelta = [...caminoMitad(b), ...caminoMitad(a).reverse().map((g) => INVERSO[g])];
  const pasos = aPasos([...camino, ...vuelta]);
  let corte = aPasos(camino).length;
  corte = Math.min(corte, pasos.length);
  return { pasos, corte, nodos, miradas, giros: largo(pasos) };
}
/** Los pasos al revés (los del scramble). @param {Paso[]} pasos @returns {Paso[]} */
export const alReves = (pasos) => pasos.slice().reverse().map(({ eje, k, m }) => ({ eje, k: (4 - k) % 4, m: (4 - m) % 4 }));
/** Sujeto como en la página: la esquina pequeña en URF. */
export const MARCO_INICIAL = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** Hace un paso sobre un estado del marco. @param {{ forma: number, aristas: Uint8Array, centros: number }} s @param {Paso} p */
export function hacerPaso(s, { eje, k, m }) {
  let { forma, aristas, centros } = s;
  for (const [tipo, q] of [[0, k], [2, m]]) {
    if (!q) continue;
    const o = OPS[op(eje, tipo, q)], antes = aristas;
    aristas = Uint8Array.from(o.de, (v) => antes[v >> 1] ^ (v & 1));
    centros = o.rot[centros];
    if (tipo === 0) forma = mover(forma, eje, q);
  }
  return { forma, aristas, centros };
}
