// @ts-check
// Time Machine: solver (docs/decisiones/otros.md).
//
// Una sola búsqueda en haz para todo, esquinas y diales a la vez. Un nodo es un estado con las esquinas en su sitio respecto a
// la DBL (que no se mueve: solo se giran U, R y F; D, L y B son lo mismo con el puzzle entero girado) y se guarda en el cubo
// de su número de giros. De cada nodo salen, en un solo paso:
//   - los giros de capa con cualquier recolocación previa de los cuatro diales de alrededor (12⁴ por giro). Lo que vale el
//     resultado es una suma de lo que aporta cada dial, que solo depende de dos recolocaciones, y así se recorren con poda;
//   - las parejas «X d X'»: recolocar dos diales, girar la capa, mover un dial y deshacer la capa. Cambia solo esos dos
//     diales y deja las esquinas: son las que acaban los diales (el conmutador de los consejos es una de ellas).
// El valor de un estado (lo que falta, en giros) se estima con los «cambios de color» de cada dial, los sectores que no están en su
// cara y la distancia exacta de las esquinas. Todo el trabajo está limitado en nodos: el resultado no depende de la máquina.

import { siCancelada } from '../core/cancelacion.js';
import { aplicar, invertirMovimiento, permDe, nombreCapa, nombreDial, RESUELTO } from './time-machine-geo.js';
import { piezasCubo } from './cubo-comun.js';

/** @import { EstadoPegatinas, Movimiento } from '../core/tipos.js' */

// ---------- giros de capa vistos desde los diales ----------
/**
 * Por capa (U, R, F): las cuatro caras de alrededor en el orden en que un cuarto horario lleva el arco de una a la siguiente, y
 * el primer sector del arco de 6 que se mueve en cada una.
 */
const CAPAS = [0, 1, 2].map((c) => {
  const P = permDe('URF'[c]);
  /** @type {number[]} */
  const inicio = [];
  for (let f = 0; f < 6; f++) {
    if (f % 3 === c) continue;
    const mueve = Array.from({ length: 12 }, (_, k) => P[24 + f * 12 + k] !== 24 + f * 12 + k);
    inicio[f] = mueve.findIndex((x, k) => x && !mueve[(k + 11) % 12]);
  }
  const caras = [inicio.findIndex((x) => x !== undefined)];
  while (caras.length < 4) { const f = caras[caras.length - 1]; caras.push(Math.floor((P.indexOf(24 + f * 12 + inicio[f]) - 24) / 12)); }
  return { caras, inicio: caras.map((f) => inicio[f]) };
});

// ---------- esquinas ----------
const ESQUINAS = /** @type {number[][]} */ (piezasCubo(2).esquinas);
const DBL = 6, OTRAS = [0, 1, 2, 3, 4, 5, 7];
const FACT = [1, 1, 2, 6, 24, 120, 720, 5040];
const NPERM = 5040, NORI = 729;
/** @param {number[]} p permutación de 0..6 */
const indice = (p) => { let r = 0; for (let i = 0; i < 7; i++) { let c = 0; for (let j = i + 1; j < 7; j++) if (p[j] < p[i]) c++; r += c * FACT[6 - i]; } return r; };
/** @type {{ perm: Int16Array, ori: Int16Array, dist: Int8Array } | null} */
let tablas = null;
export const tablasListas = () => tablas !== null;
/** Movimientos (9: U U2 U' R …) de las coordenadas de las esquinas y su distancia exacta al resuelto (3.674.160 estados). */
export function crearTablas() {
  if (tablas) return tablas;
  const perm = new Int16Array(NPERM * 9), ori = new Int16Array(NORI * 9);
  // de cada cuarto: de qué hueco viene la pieza de cada hueco y cuánto se gira
  const cuartos = [0, 1, 2].map((c) => {
    const P = permDe('URF'[c]);
    return OTRAS.map((h) => { const o = P[ESQUINAS[h][0]], g = OTRAS.findIndex((x) => ESQUINAS[x].includes(o)); return { de: g, giro: ESQUINAS[OTRAS[g]].indexOf(o) }; });
  });
  for (let x = 0; x < NPERM; x++) {
    const d = [0, 1, 2, 3, 4, 5, 6], p = [];
    let r = x;
    for (let i = 0; i < 7; i++) { p.push(d.splice(Math.floor(r / FACT[6 - i]), 1)[0]); r %= FACT[6 - i]; }
    for (let c = 0; c < 3; c++) { let q = p; for (let k = 0; k < 3; k++) { const v = q; q = cuartos[c].map(({ de }) => v[de]); perm[x * 9 + c * 3 + k] = indice(q); } }
  }
  for (let x = 0; x < NORI; x++) {
    const o = [];
    let r = x, s = 0;
    for (let i = 0; i < 6; i++) { o.push(r % 3); s += r % 3; r = Math.floor(r / 3); }
    o.push((18 - s) % 3);
    for (let c = 0; c < 3; c++) {
      let q = o;
      for (let k = 0; k < 3; k++) { const v = q; q = cuartos[c].map(({ de, giro }) => (v[de] + 3 - giro) % 3); let y = 0; for (let i = 5; i >= 0; i--) y = y * 3 + q[i]; ori[x * 9 + c * 3 + k] = y; }
    }
  }
  const dist = new Int8Array(NPERM * NORI).fill(-1);
  dist[0] = 0;
  let capa = Int32Array.of(0);
  for (let d = 1; capa.length; d++) {
    const sig = [];
    for (const e of capa) {
      const p = Math.floor(e / NORI), o = e % NORI;
      for (let m = 0; m < 9; m++) { const y = perm[p * 9 + m] * NORI + ori[o * 9 + m]; if (dist[y] < 0) { dist[y] = d; sig.push(y); } }
    }
    capa = Int32Array.from(sig);
  }
  return (tablas = { perm, ori, dist });
}
/** Coordenadas de las esquinas de un estado con la DBL en su sitio (también las usa el Skewb 2x2). @param {EstadoPegatinas} e */
export function codificarEsquinas(e) {
  const p = [], o = [];
  for (const h of OTRAS) {
    const c = ESQUINAS[h].map((i) => e[i]);
    // la primera pegatina de cada pieza es la de U o D (colores 0 y 3)
    const giro = c.findIndex((x) => x === 0 || x === 3);
    const casa = OTRAS.findIndex((x) => [0, 1, 2].every((k) => RESUELTO[ESQUINAS[x][k]] === c[(k + giro) % 3]));
    p.push(casa); o.push(giro);
  }
  let y = 0;
  for (let i = 5; i >= 0; i--) y = y * 3 + o[i];
  return { p: indice(p), o: y, giroTotal: o.reduce((a, x) => a + x, 0) % 3 };
}

// ---------- valor de un estado ----------
// En 1/16 de giro. CAMBIOS[n]: un dial con n cambios de color entre sectores vecinos; FUERA[n]: con n sectores que no son de su
// cara; ESQUINAS[d]: las esquinas a d giros del resuelto.
/** Clases de los estados por la distancia de sus esquinas: el haz se reparte entre ellas. */
const CLASE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8], NCLASES = 9, PARTES = [3, 1, 1, 1, 1, 1, 1, 1, 1];
const TOTAL_PARTES = PARTES.reduce((a, b) => a + b, 0);
/** Marca de los giros compuestos «X d X'». */
const PAREJA = 1 << 20;
const lineal = (/** @type {number} */ n, /** @type {number} */ k) => Array.from({ length: n }, (_, i) => i * k);
export const PESOS = { CAMBIOS: lineal(13, 14), FUERA: lineal(13, 3), ESQUINAS: lineal(12, 20) };
/** @param {typeof PESOS} p */
function crearValores(p) {
  const DIALV = new Int32Array(169), MINC = Math.min(...p.CAMBIOS.slice(1).map((x, i) => x / (i + 1)));
  for (let c = 0; c < 13; c++) for (let f = 0; f < 13; f++) DIALV[c * 13 + f] = Math.round(p.CAMBIOS[c] + p.FUERA[f]);
  return { DIALV, MINC, ESQV: Int32Array.from(p.ESQUINAS, Math.round) };
}
/** @type {ReturnType<typeof crearValores> | null} */
let VALORES = null;
/**
 * Trabajo: anchura del haz (estados que se abren por cada número de giros) al resolver y al mezclar, y giros como mucho.
 * Cada vez que se dobla la anchura, la solución baja unos dos giros y tarda el doble.
 */
export const PRESUPUESTO = { ancho: 36, anchoScramble: 12, maxGiros: 84 };

/** Huella (53 bits) de los sectores y las esquinas. @param {Uint8Array} c @param {number} esq */
function huella(c, esq) {
  let x = esq, y = 7;
  for (let k = 0; k < 72; k += 9) {
    let z = 0;
    for (let j = 0; j < 9; j++) z = z * 6 + c[k + j];
    x = Math.imul(x ^ z, 0x9e3779b1); x ^= x >>> 15;
    y = Math.imul(y + z, 0x85ebca6b); y ^= y >>> 13;
  }
  return (x >>> 0) * 2097152 + ((y >>> 0) >>> 11);
}

// ---------- cerca del resuelto: la solución más corta, por encuentro a mitad de camino ----------
/** Los 75 giros: 9 de capa (U U2 U' R …) y 66 de dial; nuevo[i] = viejo[P[i]] en los 72 sectores. */
const GIROS = [0, 1, 2].flatMap((X) => [1, 2, 3].map((n) => ({ X, n, dial: -1, nombre: nombreCapa(X, n) })))
  .concat([0, 1, 2, 3, 4, 5].flatMap((f) => Array.from({ length: 11 }, (_, k) => ({ X: -1, n: k + 1, dial: f, nombre: nombreDial(f, k + 1) }))))
  .map((g) => ({ ...g, P: Uint8Array.from(permDe(g.nombre).slice(24), (i) => i - 24) }));
/** Giros que tiene sentido hacer tras otro: tras un dial, solo los siguientes diales (conmutan) o una capa; tras una capa, otra. */
const SIGUEN = GIROS.map((g) => GIROS.flatMap((h, j) => ((g.dial >= 0 ? h.dial < 0 || h.dial > g.dial : h.X !== g.X) ? [j] : [])));
export const RADIO = 2, ALCANCE = 3;
/** @typedef {{ c: Uint8Array, p: number, o: number, movs: number[] }} NodoCerca */
/** @type {Map<number, number[]> | null} huella -> giros que llevan del resuelto a ese estado */
let CERCA = null;
/** @param {NodoCerca} x @param {number} j @returns {NodoCerca} */
function girar(x, j) {
  const { perm, ori } = crearTablas(), g = GIROS[j], c = new Uint8Array(72);
  for (let i = 0; i < 72; i++) c[i] = x.c[g.P[i]];
  return g.X < 0 ? { c, p: x.p, o: x.o, movs: [...x.movs, j] } : { c, p: perm[x.p * 9 + g.X * 3 + g.n - 1], o: ori[x.o * 9 + g.X * 3 + g.n - 1], movs: [...x.movs, j] };
}
const TODOS = GIROS.map((_, i) => i);
/** Capas que hacen falta como poco: cada una quita hasta 8 cambios de color, y acerca las esquinas en uno. @param {NodoCerca} x */
function capasMinimas(x) {
  let n = 0;
  for (let f = 0; f < 72; f += 12) for (let k = 0; k < 12; k++) if (x.c[f + k] !== x.c[f + (k === 11 ? 0 : k + 1)]) n++;
  return Math.max(Math.ceil(n / 8), crearTablas().dist[x.p * NORI + x.o]);
}
/**
 * La solución más corta si es de RADIO + ALCANCE giros o menos; si no, null (demostrado: no la hay).
 * @param {EstadoPegatinas} e0 con la DBL en su sitio @returns {Movimiento[] | null}
 */
export function buscarCerca(e0) {
  const total = RADIO + ALCANCE, ini = codificarEsquinas(e0);
  /** @type {NodoCerca} */
  const raiz = { c: Uint8Array.from(e0.slice(24)), ...ini, movs: [] };
  if (capasMinimas(raiz) > total) return null;
  if (!CERCA) {
    CERCA = new Map([[huella(Uint8Array.from(RESUELTO.slice(24)), 0), []]]);
    /** @type {NodoCerca[]} */
    let capa = [{ c: Uint8Array.from(RESUELTO.slice(24)), p: 0, o: 0, movs: [] }];
    for (let d = 0; d < RADIO; d++) {
      const sig = [];
      for (const x of capa) for (const j of x.movs.length ? SIGUEN[x.movs[x.movs.length - 1]] : TODOS) {
        const y = girar(x, j), k = huella(y.c, y.p * NORI + y.o);
        if (!CERCA.has(k)) { CERCA.set(k, y.movs); sig.push(y); }
      }
      capa = sig;
    }
  }
  const resuelto = huella(Uint8Array.from(RESUELTO.slice(24)), 0);
  let capa = [raiz];
  /** @type {Movimiento[] | null} */
  let mejor = null;
  for (let d = 0; d <= ALCANCE; d++) {
    if (mejor && d >= mejor.length) break;
    const sig = [];
    for (const x of capa) {
      const vuelta = CERCA.get(huella(x.c, x.p * NORI + x.o));
      if (vuelta && (!mejor || d + vuelta.length < mejor.length)) {
        const sol = [...x.movs.map((j) => GIROS[j].nombre), ...vuelta.slice().reverse().map((j) => invertirMovimiento(GIROS[j].nombre))];
        // (dos estados con la misma huella: casi imposible, pero se comprueba)
        const fin = sol.reduce((e, m) => aplicar(e, m), e0);
        if (huella(Uint8Array.from(fin.slice(24)), 0) === resuelto && fin.every((c, i) => c === RESUELTO[i])) mejor = sol;
      }
      if (d === ALCANCE) continue;
      siCancelada();
      for (const j of x.movs.length ? SIGUEN[x.movs[x.movs.length - 1]] : TODOS) { const y = girar(x, j); if (capasMinimas(y) <= total - d - 1) sig.push(y); }
    }
    capa = sig;
  }
  return mejor;
}

// ---------- el haz ----------
/**
 * @param {EstadoPegatinas} e0 estado con la DBL en su sitio (colores = caras de destino)
 * @param {{ ancho?: number, alProgreso?: (f: number) => void, pesos?: typeof PESOS }} [op]
 * @returns {{ movs: Movimiento[], nodos: number } | null}
 */
export function buscarHaz(e0, op = {}) {
  const { perm, ori, dist } = crearTablas(), ancho = op.ancho ?? PRESUPUESTO.ancho, { DIALV, MINC, ESQV } = op.pesos ? crearValores(op.pesos) : (VALORES ??= crearValores(PESOS)), MARGEN = 64;
  const MAXH = 2048;
  const inicio = codificarEsquinas(e0);
  const raiz = { c: Uint8Array.from(e0.slice(24)), p: inicio.p, o: inicio.o, padre: /** @type {any} */ (null), mov: -1 };
  // cubos por número de giros: candidatos (padre, giro, valor), cuántos hay de cada valor y el valor desde el que ya sobran
  // (uno por número de giros y clase de esquinas: los estados con las esquinas ya puestas no compiten con los demás)
  const cubos = Array.from({ length: (PRESUPUESTO.maxGiros + 8) * NCLASES }, () => ({ cand: /** @type {any[][]} */ ([]), n: 0, cuenta: new Int32Array(MAXH + 1), tope: MAXH }));
  const cupos = PARTES.map((x) => Math.ceil((ancho * x) / TOTAL_PARTES));
  /** @param {number} b cubo @param {number} h @param {any} padre @param {number} mov */
  const meter = (b, h, padre, mov) => {
    const B = cubos[b], cupo = 1.5 * cupos[b % NCLASES];
    if (h >= B.tope) return;
    (B.cand[h] ??= []).push(padre, mov);
    B.cuenta[h]++; B.n++;
    while (B.n - B.cuenta[B.tope - 1 < 0 ? 0 : B.tope - 1] >= cupo) { B.tope--; B.n -= B.cuenta[B.tope]; B.cand[B.tope] = /** @type {any} */ (undefined); }
  };
  let nodos = 0;
  // tablas del nodo que se abre: por cara f y arco que empieza en a (6 sectores)
  const IB = new Uint8Array(72), CASA = new Uint8Array(72 * 6), FI = new Uint8Array(72), FA = new Uint8Array(72), V = new Int32Array(6);
  const T = Array.from({ length: 4 }, () => new Int32Array(144)), minFila = Array.from({ length: 4 }, () => new Int32Array(12));
  const abrir = (/** @type {typeof raiz} */ nodo, /** @type {number} */ g) => {
    if ((++nodos & 15) === 0) siCancelada();
    const c = nodo.c;
    let hDiales = 0;
    for (let f = 0; f < 6; f++) {
      const b = f * 12;
      for (let a = 0; a < 12; a++) {
        let ib = 0;
        const i = b + a;
        for (let q = 0; q < 6; q++) CASA[i * 6 + q] = 0;
        let ant = -1;
        for (let k = 0; k < 6; k++) { const x = c[b + ((a + k) % 12)]; CASA[i * 6 + x]++; if (k && x !== ant) ib++; ant = x; }
        IB[i] = ib; FI[i] = c[i]; FA[i] = ant;
      }
      V[f] = DIALV[(IB[b] + IB[b + 6] + (FA[b] !== FI[b + 6] ? 1 : 0) + (FA[b + 6] !== FI[b] ? 1 : 0)) * 13 + 12 - CASA[b * 6 + f] - CASA[(b + 6) * 6 + f]];
      hDiales += V[f];
    }
    /** Valor del dial g con el arco a de la cara f y el resto del arco b suyo. @type {(f: number, a: number, d: number, b: number) => number} */
    const valor = (f, a, d, b) => {
      const x = f * 12 + a, y = d * 12 + ((b + 6) % 12);
      return DIALV[(IB[x] + IB[y] + (FA[x] !== FI[y] ? 1 : 0) + (FA[y] !== FI[x] ? 1 : 0)) * 13 + 12 - CASA[x * 6 + d] - CASA[y * 6 + d]];
    };
    const anterior = nodo.mov < 0 ? -1 : nodo.mov & 3;
    // lo peor que puede valer un hijo a k giros: no más que el padre sin esos giros, con un margen
    const limites = (/** @type {number} */ clase, /** @type {number} */ hE) => { cl = clase; for (let k = 1; k <= 5; k++) lim[k] = Math.min(cubos[(g + k) * NCLASES + clase].tope, hDiales + hE - 16 * k + MARGEN); };
    let cl = 0;
    for (let X = 0; X < 3; X++) {
      const { caras, inicio: ini } = CAPAS[X];
      const fijo = hDiales - V[caras[0]] - V[caras[1]] - V[caras[2]] - V[caras[3]];
      for (let n = 1; n <= 3; n++) {
        const dE = dist[perm[nodo.p * 9 + X * 3 + n - 1] * NORI + ori[nodo.o * 9 + X * 3 + n - 1]], hE = ESQV[dE];
        limites(CLASE[dE], hE);
        const base = fijo + hE;
        // T[i][a·12 + b]: el dial i-ésimo recibe el arco a del (i − n) y conserva el resto del suyo, b
        for (let i = 0; i < 4; i++) {
          const f = caras[(i - n + 4) % 4], d = caras[i], t = T[i], m = minFila[i];
          for (let a = 0; a < 12; a++) { let mm = 1e9; for (let b = 0; b < 12; b++) { const v = valor(f, a, d, b); t[a * 12 + b] = v; if (v < mm) mm = v; } m[a] = mm; }
        }
        const min = T.map((_, i) => Math.min(...minFila[i]));
        if (n === 2) {
          // dos parejas independientes: (0, 2) y (1, 3)
          const min13 = min[1] + min[3];
          for (let a0 = 0; a0 < 12; a0++) for (let a2 = 0; a2 < 12; a2++) {
            const k02 = +(a0 !== ini[0]) + +(a2 !== ini[2]), v02 = base + T[2][a0 * 12 + a2] + T[0][a2 * 12 + a0];
            if (v02 + min13 >= lim[1 + k02]) continue;
            for (let a1 = 0; a1 < 12; a1++) for (let a3 = 0; a3 < 12; a3++) {
              const v = v02 + T[3][a1 * 12 + a3] + T[1][a3 * 12 + a1], k = k02 + +(a1 !== ini[1]) + +(a3 !== ini[3]);
              if (v < lim[1 + k] && (k || anterior !== X)) meter((g + 1 + k) * NCLASES + cl, v, nodo, X | (n << 2) | (a0 << 4) | (a1 << 8) | (a2 << 12) | (a3 << 16));
            }
          }
          continue;
        }
        // cadena cerrada: en el orden de la capa, cada dial da su arco al siguiente (n = 1) o al anterior (n = 3)
        const s = [0, n, (2 * n) % 4, (3 * n) % 4];
        const T1 = T[s[1]], T2 = T[s[2]], T3 = T[s[3]], T0 = T[0], m2 = minFila[s[2]], m3 = minFila[s[3]], min30 = min[s[3]] + min[0];
        for (let a0 = 0; a0 < 12; a0++) {
          const k0 = +(a0 !== ini[0]);
          for (let a1 = 0; a1 < 12; a1++) {
            const k1 = k0 + +(a1 !== ini[s[1]]), v1 = base + T1[a0 * 12 + a1];
            if (v1 + m2[a1] + min30 >= lim[1 + k1]) continue;
            for (let a2 = 0; a2 < 12; a2++) {
              const k2 = k1 + +(a2 !== ini[s[2]]), v2 = v1 + T2[a1 * 12 + a2];
              if (v2 + m3[a2] + min[0] >= lim[1 + k2]) continue;
              for (let a3 = 0; a3 < 12; a3++) {
                const k = k2 + +(a3 !== ini[s[3]]), v = v2 + T3[a2 * 12 + a3] + T0[a3 * 12 + a0];
                if (v >= lim[1 + k] || (!k && anterior === X)) continue;
                meter((g + 1 + k) * NCLASES + cl, v, nodo, X | (n << 2) | (a0 << 4) | (a1 << (4 + 4 * s[1])) | (a2 << (4 + 4 * s[2])) | (a3 << (4 + 4 * s[3])));
              }
            }
          }
        }
      }
      // parejas X d X': f da su arco a d, d se mueve r sectores y se deshace la capa
      const hE = ESQV[dist[nodo.p * NORI + nodo.o]];
      limites(CLASE[dist[nodo.p * NORI + nodo.o]], hE);
      for (let i = 0; i < 4; i++) for (let n = 1; n <= 3; n++) {
        const j = (i + n) % 4, f = caras[i], d = caras[j], resto = hDiales - V[f] - V[d] + hE;
        if (resto >= lim[3]) continue;
        for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
          const k = 3 + +(a !== ini[i]) + +(b !== ini[j]), tope = lim[k];
          if (k === 3 && anterior === X) continue; // (dos giros seguidos de la misma capa)
          const x6 = f * 12 + ((a + 6) % 12), y0 = d * 12 + b;
          const camF = IB[x6], camD = IB[y0];
          // (cota: los cambios que quedarán, como poco dos menos que ahora)
          const x0 = f * 12 + a, y6 = d * 12 + ((b + 6) % 12), anillo = IB[x0] + IB[y6] + +(FA[x0] !== FI[y6]) + +(FA[y6] !== FI[x0]);
          if (resto + MINC * (camF + camD + anillo - 2) >= tope) continue;
          const fuF = 12 - CASA[x6 * 6 + f], fuD = 12 - CASA[y0 * 6 + d];
          // d tras la capa es un anillo Z: el arco de f (0–5) y el resto de d (6–11). Al moverlo r, a f vuelve el trozo de 6 que
          // empieza en 12 − r y en d queda el otro: K lleva la cuenta de los cambios de color.
          let enF = 0, enD = 0;
          for (let q = 0; q < 6; q++) { Z[q] = Z[q + 12] = c[f * 12 + ((a + q) % 12)]; Z[q + 6] = Z[q + 18] = c[d * 12 + ((b + 6 + q) % 12)]; }
          for (let q = 0; q < 23; q++) K[q + 1] = K[q] + +(Z[q] !== Z[q + 1]);
          for (let q = 0; q < 6; q++) { if (Z[q] === f) enF++; if (Z[q + 6] === d) enD++; }
          const fA = c[x6], fB = FA[x6], dA = c[y0], dB = FA[y0];
          for (let r = 1; r < 12; r++) {
            const u = 12 - r, w = u + 6 > 12 ? u - 6 : u + 6; // principio de cada trozo
            const finU = Z[u + 5], finW = Z[w + 5];
            enF += +(Z[u] === f) - +(Z[u + 6] === f);
            enD += +(Z[w] === d) - +(Z[w + 6] === d);
            const cF = camF + K[u + 5] - K[u] + +(fB !== Z[u]) + +(finU !== fA), cD = camD + K[w + 5] - K[w] + +(dB !== Z[w]) + +(finW !== dA);
            const v = resto + DIALV[cF * 13 + fuF - enF] + DIALV[cD * 13 + fuD - enD];
            if (v < tope) meter((g + k) * NCLASES + cl, v, nodo, X | (n << 2) | (a << 4) | (b << 8) | (r << 12) | (i << 16) | PAREJA);
          }
        }
      }
    }
  };
  const Z = new Uint8Array(24), K = new Uint8Array(24), lim = new Int32Array(6);
  const leer = (/** @type {number} */ m) => ({ X: m & 3, n: (m >> 2) & 3, a: [(m >> 4) & 15, (m >> 8) & 15, (m >> 12) & 15, (m >> 16) & 15] });
  /** Colores tras un giro compuesto. @param {typeof raiz} nodo @param {number} m */
  const aplicarMov = (nodo, m) => {
    const c = nodo.c.slice(), v = nodo.c, { X, n, a: arcos } = leer(m), { caras, inicio: ini } = CAPAS[X];
    if (m & PAREJA) {
      const [a, b, r, i] = arcos, f = caras[i], j = (i + n) % 4, d = caras[j];
      const z = new Uint8Array(12);
      for (let q = 0; q < 6; q++) { z[q] = v[f * 12 + ((a + q) % 12)]; z[q + 6] = v[d * 12 + ((b + 6 + q) % 12)]; }
      for (let q = 0; q < 6; q++) {
        c[f * 12 + ((ini[i] + q) % 12)] = z[(q - r + 12) % 12];
        c[f * 12 + ((ini[i] + 6 + q) % 12)] = v[f * 12 + ((a + 6 + q) % 12)];
        c[d * 12 + ((ini[j] + q) % 12)] = v[d * 12 + ((b + q) % 12)];
        c[d * 12 + ((ini[j] + 6 + q) % 12)] = z[(q + 6 - r + 12) % 12];
      }
      return { c, p: nodo.p, o: nodo.o, padre: nodo, mov: m };
    }
    for (let i = 0; i < 4; i++) {
      const f = caras[i], a = arcos[i], j = (i + n) % 4, d = caras[j];
      for (let q = 0; q < 6; q++) {
        c[d * 12 + ((ini[j] + q) % 12)] = v[f * 12 + ((a + q) % 12)];
        c[f * 12 + ((ini[i] + 6 + q) % 12)] = v[f * 12 + ((a + 6 + q) % 12)];
      }
    }
    // el dial de la capa gira con ella
    for (let k = 0; k < 12; k++) c[X * 12 + ((k + 3 * n) % 12)] = v[X * 12 + k];
    const x = X * 3 + n - 1;
    return { c, p: perm[nodo.p * 9 + x], o: ori[nodo.o * 9 + x], padre: nodo, mov: m };
  };
  /** Los giros de un giro compuesto. @param {number} m */
  const nombres = (m) => {
    const { X, n, a } = leer(m), { caras, inicio: ini } = CAPAS[X], r = [];
    const recolocar = (/** @type {number} */ i, /** @type {number} */ x) => { if (x !== ini[i]) r.push(nombreDial(caras[i], ini[i] - x)); };
    if (m & PAREJA) {
      const j = (a[3] + n) % 4;
      recolocar(a[3], a[0]); recolocar(j, a[1]);
      r.push(nombreCapa(X, n), nombreDial(caras[j], a[2]), nombreCapa(X, 4 - n));
    } else { for (let i = 0; i < 4; i++) recolocar(i, a[i]); r.push(nombreCapa(X, n)); }
    return r;
  };

  /** @type {typeof raiz[]} */
  let capa = [raiz];
  for (let g = 0; g < PRESUPUESTO.maxGiros; g++) {
    if (g) {
      // los mejores candidatos de este cubo, sin repetir estado
      capa = [];
      const vistos = new Set();
      for (let q = 0; q < NCLASES; q++) {
        const B = cubos[g * NCLASES + q], hasta = capa.length + cupos[q];
        for (let h = 0; h < B.tope && capa.length < hasta; h++) {
          const l = B.cand[h];
          if (!l) continue;
          for (let i = 0; i < l.length && capa.length < hasta; i += 2) {
            const nodo = aplicarMov(l[i], l[i + 1]);
            const clave = huella(nodo.c, nodo.p * NORI + nodo.o);
            if (vistos.has(clave)) continue;
            vistos.add(clave);
            capa.push(nodo);
          }
        }
        cubos[g * NCLASES + q] = /** @type {any} */ (null);
      }
    }
    for (const nodo of capa) {
      if (dist[nodo.p * NORI + nodo.o] === 0 && nodo.c.every((x, i) => x === Math.floor(i / 12))) {
        const movs = [];
        for (let x = nodo; x; x = x.padre) if (x.mov >= 0) movs.unshift(...nombres(x.mov));
        return { movs, nodos };
      }
    }
    for (const nodo of capa) abrir(nodo, g);
    if (op.alProgreso) op.alProgreso(Math.min(0.97, g / 72));
  }
  return null;
}

/**
 * Resuelve un estado con la esquina DBL en su sitio.
 * @param {EstadoPegatinas} e @param {{ ancho?: number, alProgreso?: (f: number) => void }} [op]
 * @returns {{ movs: Movimiento[], optima: boolean, nodos: number, intentos: number }}
 */
export function resolverEstado(e, op = {}) {
  const cerca = buscarCerca(e);
  if (cerca) return { movs: cerca, optima: true, nodos: 0, intentos: 0 };
  const ancho = op.ancho ?? PRESUPUESTO.ancho;
  // (si el haz se quedara sin salida, más ancho y dando más peso a las esquinas; en las pruebas basta el primero)
  const planes = [{ ancho, pesos: undefined }, { ancho: ancho * 2, pesos: undefined }, { ancho: ancho * 3, pesos: { ...PESOS, ESQUINAS: lineal(12, 40) } }, { ancho: ancho * 6, pesos: { ...PESOS, CAMBIOS: lineal(13, 16), FUERA: lineal(13, 2) } }];
  for (let i = 0; i < planes.length; i++) {
    const r = buscarHaz(e, { ...planes[i], alProgreso: op.alProgreso });
    if (r) return { ...r, optima: false, intentos: i + 1 };
  }
  throw new Error('Time Machine: el haz no encontró solución (esto no debería pasar).');
}
