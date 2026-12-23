// @ts-check
// QiYi Clover Cube sin jumbling (noche 19; plan en docs/investigacion-clover.md, sección 6, «Noche A»).
//
// Geometría (DECISIONES.md, «Noche 19»): cubo de lado 2 y, por cada arista, una esfera de corte con el centro en el
// punto medio de la arista y radio 1 (medio lado): s = √2, r = 1 en el modelo de la investigación. Sobre cada cara,
// los cuatro arcos son semicírculos que pasan por el centro de la cara y por las esquinas («los cortes pasan por los
// centros de las caras y por las esquinas», Ruwix); dos arcos enfrentados solo se tocan en el centro (tangentes) y
// dos vecinos se cortan en el centro y en la esquina. Piezas: 24 pétalos (dentro de dos esferas, una pegatina) y 12
// hojas (dentro de una, dos pegatinas); las esquinas son solo puntos del núcleo, que no se mueve.
//
// Giros: los 12 de 180° por las aristas, con la notación de la comunidad (Jaap's Puzzle Page, csTimer, Ruwix): el
// nombre de la arista con dos caras (UF, UR, UB, UL, FR, BR, BL, FL, DF, DR, DB, DL). Sin jumbling: un giro de 180° es
// una simetría del cubo y siempre deja la forma de cubo.
//
// Estado: colores de las 48 pegatinas (como los puzzles de geopuzzle.js). Reducido para el solver: 4 órbitas de 6
// pétalos (cada una con un pétalo de cada color) y si cada hoja está volteada. Grupo: 6!⁴·2⁸ (Schreier–Sims en los
// tests): la paridad de cada órbita = la paridad de las hojas volteadas que la tocan.
//
// Para el jumbling (noche B, DECISIONES.md): el estado pasará a ser la postura de cada pieza; la geometría ya sale
// por firmas de src/core/cortes-esfericos.js y cada pieza tiene su malla.

import { definirPuzzle } from '../core/puzzle.js';
import { rngSeguro } from '../core/rng.js';
import { crearCortesEsfericos, CARAS_CUBO } from '../core/cortes-esfericos.js';
import { PALETA_CUBO } from './nxn.js';
import { PALABRAS_ARISTAS } from './clover-datos.js';
import { siCancelada } from '../core/cancelacion.js';

/** @import { EstadoPegatinas, Movimiento, Rng, Pegatina3D, OpcionesRender } from '../core/tipos.js' */
/** @typedef {[number, number, number]} V3 */

export const ARISTAS = ['UF', 'UR', 'UB', 'UL', 'FR', 'BR', 'BL', 'FL', 'DF', 'DR', 'DB', 'DL'];
/** Parámetros de la geometría (cubo de lado 2): distancia del centro de cada esfera al del cubo y su radio. */
export const GEOMETRIA = { s: Math.SQRT2, r: 1 };
/** @type {Record<string, V3>} */
const DIR = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
const NOMBRE_CARA = CARAS_CUBO.map((c) => c.nombre);
const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const suma = (/** @type {string} */ n) => /** @type {V3} */ ([0, 1, 2].map((k) => DIR[n[0]][k] + DIR[n[1]][k]));
const EJES = ARISTAS.map((n) => { const v = suma(n), l = Math.hypot(...v); return /** @type {V3} */ (v.map((x) => x / l)); });

const CORTES = ARISTAS.map((n, e) => ({
  nombre: n,
  centro: /** @type {V3} */ (EJES[e].map((x) => x * GEOMETRIA.s)),
  radio: GEOMETRIA.r,
  // (referencia del muestreo de la esfera: diferencia de las dos caras; un giro del cubo la lleva a ± la de otra)
  referencia: /** @type {V3} */ ([0, 1, 2].map((k) => DIR[n[0]][k] - DIR[n[1]][k])),
}));
const GEO = crearCortesEsfericos({ cortes: CORTES });
const REGIONES = GEO.regionesCaras({ base: 16, profundidad: 0 });
const N = REGIONES.length; // 48
const bits = (/** @type {number} */ m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
if (N !== 48 || REGIONES.some((r) => bits(r.firma) < 1 || bits(r.firma) > 2)) throw new Error('Clover: la geometría no da 48 pegatinas de pétalos y hojas');

const RESUELTO = /** @type {EstadoPegatinas} */ (REGIONES.map((r) => r.cara));

// ---------- giros: permutación de las pegatinas de cada giro de 180° ----------
/** Giro de 180° alrededor del eje unitario a: 2(a·x)a − x. @param {V3} a @param {number[]} x @returns {V3} */
const media = (a, x) => { const d = 2 * dot(a, x); return [d * a[0] - x[0], d * a[1] - x[1], d * a[2] - x[2]]; };
/** @param {number[]} x @param {number} [excepto] */
const masCercana = (x, excepto = -1) => {
  let k = -1, md = Infinity;
  REGIONES.forEach((r, j) => { if (j === excepto) return; const d = Math.hypot(r.centro[0] - x[0], r.centro[1] - x[1], r.centro[2] - x[2]); if (d < md) { md = d; k = j; } });
  return { k, d: md };
};
/** destino[m][i] = a dónde va la pegatina i con el giro m */
const DESTINO = ARISTAS.map((_, e) => Int16Array.from(REGIONES, (r, i) => {
  if (!(r.firma & (1 << e))) return i;
  const { k, d } = masCercana(media(EJES[e], r.centro));
  if (d > 1e-9 || !(REGIONES[k].firma & (1 << e))) throw new Error(`Clover: el giro ${ARISTAS[e]} no lleva la pegatina ${i} a otra`);
  return k;
}));
const INDICE_MOV = new Map(ARISTAS.map((m, e) => [m, e]));

/** @param {EstadoPegatinas} e @param {Movimiento} m */
function aplicar(e, m) {
  const k = INDICE_MOV.get(m);
  if (k === undefined) throw new Error(`Movimiento no válido: "${m}"`);
  const d = DESTINO[k];
  const r = /** @type {EstadoPegatinas} */ (new Array(N));
  for (let i = 0; i < N; i++) r[d[i]] = e[i];
  return r;
}

// ---------- piezas, órbitas y nombres ----------
/** pegatinas de cada hoja (índices, por orden de cara) */
const HOJAS = ARISTAS.map((_, e) => REGIONES.flatMap((r, i) => (r.firma === 1 << e ? [i] : [])));
if (HOJAS.some((h) => h.length !== 2)) throw new Error('Clover: cada hoja tiene que tener dos pegatinas');
const PETALOS = REGIONES.flatMap((r, i) => (bits(r.firma) === 2 ? [i] : []));
/** órbitas de los pétalos con los 12 giros */
const ORBITAS = (() => {
  /** @type {number[][]} */
  const res = [];
  const visto = new Set();
  for (const p of PETALOS) {
    if (visto.has(p)) continue;
    const o = [p]; visto.add(p);
    for (let q = 0; q < o.length; q++) for (const d of DESTINO) if (!visto.has(d[o[q]])) { visto.add(d[o[q]]); o.push(d[o[q]]); }
    res.push(o.sort((a, b) => a - b));
  }
  return res;
})();
if (ORBITAS.length !== 4 || ORBITAS.some((o) => o.length !== 6 || new Set(o.map((i) => RESUELTO[i])).size !== 6)) throw new Error('Clover: los pétalos tienen que ir en 4 órbitas de 6, una de cada color');
const LOCAL = new Int8Array(N).fill(-1), ORBITA_DE = new Int8Array(N).fill(-1);
ORBITAS.forEach((o, k) => o.forEach((i, j) => { LOCAL[i] = j; ORBITA_DE[i] = k; }));
/** En cada giro y órbita, las dos posiciones locales que cambia (o null). */
const TRANS = DESTINO.map((d) => ORBITAS.map((o) => {
  const a = o.findIndex((i) => d[i] !== i);
  if (a < 0) return null;
  const b = LOCAL[d[o[a]]];
  if (d[o[b]] !== o[a] || o.filter((i) => d[i] !== i).length !== 2) throw new Error('Clover: un giro no es una transposición en una órbita');
  return /** @type {[number, number]} */ ([a, b]);
}));
/** máscara de las hojas que tocan cada órbita */
const HOJAS_DE_ORBITA = ORBITAS.map((_, k) => TRANS.reduce((m, t, e) => (t[k] ? m | (1 << e) : m), 0));
/** dos giros conmutan si no comparten ningún pétalo (ni, entonces, nada) */
const CONMUTAN = ARISTAS.map((_, a) => ARISTAS.map((__, b) => a !== b && !REGIONES.some((r) => (r.firma & (1 << a)) && (r.firma & (1 << b)))));

/** Esquina (letras) hacia la que apunta un pétalo y nombre de su posición. */
const esquinaDe = (/** @type {number[]} */ c) => (c[1] > 0 ? 'U' : 'D') + (c[2] > 0 ? 'F' : 'B') + (c[0] > 0 ? 'R' : 'L');
const nombrePosicion = (/** @type {number} */ i) => (bits(REGIONES[i].firma) === 2
  ? `el pétalo de ${NOMBRE_CARA[REGIONES[i].cara]} junto a la esquina ${esquinaDe(REGIONES[i].centro)}`
  : `la hoja ${ARISTAS[Math.log2(REGIONES[i].firma)]} (cara ${NOMBRE_CARA[REGIONES[i].cara]})`);
const nombreOrbita = (/** @type {number} */ k) => `la órbita ${k + 1} de pétalos (la de ${nombrePosicion(ORBITAS[k][0])})`;

// ---------- estado reducido: permutación de cada órbita (índice de Lehmer) y hojas volteadas ----------
const F = [1, 1, 2, 6, 24, 120, 720];
const idx6 = (/** @type {number[]} */ p) => { let r = 0; for (let i = 0; i < 6; i++) { let c = 0; for (let j = i + 1; j < 6; j++) if (p[j] < p[i]) c++; r += c * F[5 - i]; } return r; };
/** @type {number[][]} */
const PERMS = new Array(720);
(function gen(/** @type {number[]} */ p, /** @type {boolean[]} */ u) { if (p.length === 6) { PERMS[idx6(p)] = p.slice(); return; } for (let x = 0; x < 6; x++) if (!u[x]) { u[x] = true; p.push(x); gen(p, u); p.pop(); u[x] = false; } })([], []);
const PARIDAD = Uint8Array.from(PERMS, (p) => { let s = 0; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (p[j] < p[i]) s ^= 1; return s; });
/** SW[p·36 + a·6 + b]: índice tras cambiar las posiciones a y b */
const SW = new Int16Array(720 * 36);
for (let pi = 0; pi < 720; pi++) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const p = PERMS[pi].slice(); [p[a], p[b]] = [p[b], p[a]]; SW[pi * 36 + a * 6 + b] = idx6(p); }
/** por giro: (órbita, a·6 + b) de sus dos transposiciones */
const MOVS = TRANS.map((t) => t.flatMap((x, k) => (x ? [{ k, ab: x[0] * 6 + x[1] }] : [])));
if (MOVS.some((m) => m.length !== 2)) throw new Error('Clover: cada giro tiene que tocar dos órbitas');

/**
 * Del estado de pegatinas al reducido. Si no se puede, los errores (un mensaje por restricción).
 * @param {EstadoPegatinas} e
 * @returns {{ c: number[], f: number } | { errores: string[] }}
 */
function reducir(e) {
  if (!Array.isArray(e) || e.length !== N) return { errores: [`El estado debe tener ${N} pegatinas.`] };
  /** @type {string[]} */
  const errores = [];
  const nombreColor = (/** @type {number} */ c) => (PALETA_CUBO[c] ? PALETA_CUBO[c].nombre.toLowerCase() : `?${c}`);
  if (e.some((c) => !Number.isInteger(c) || c < 0 || c > 5)) return { errores: ['Hay pegatinas sin pintar o con un color que no existe.'] };
  const cuenta = [0, 0, 0, 0, 0, 0];
  for (const c of e) cuenta[c]++;
  cuenta.forEach((n, c) => { if (n !== 8) errores.push(`Hay ${n} pegatinas de color ${nombreColor(c)} y tiene que haber 8 (4 pétalos y 4 caras de hoja).`); });
  let f = 0;
  HOJAS.forEach(([a, b], h) => {
    const ca = RESUELTO[a], cb = RESUELTO[b];
    if (e[a] === ca && e[b] === cb) return;
    if (e[a] === cb && e[b] === ca) { f |= 1 << h; return; }
    errores.push(`La hoja ${ARISTAS[h]} tiene que tener los colores ${nombreColor(ca)} y ${nombreColor(cb)} (los de las caras ${NOMBRE_CARA[RESUELTO[a]]} y ${NOMBRE_CARA[RESUELTO[b]]}): tiene ${nombreColor(e[a])} y ${nombreColor(e[b])}.`);
  });
  const c = [0, 0, 0, 0];
  let orbitasBien = true;
  ORBITAS.forEach((o, k) => {
    const casa = new Map(o.map((i, j) => [RESUELTO[i], j]));
    const p = o.map((i) => (casa.has(e[i]) ? /** @type {number} */ (casa.get(e[i])) : -1));
    if (new Set(p).size === 6 && !p.includes(-1)) { c[k] = idx6(p); return; }
    orbitasBien = false;
    const veces = new Map();
    for (const i of o) veces.set(e[i], (veces.get(e[i]) || 0) + 1);
    const repes = [...veces].filter(([, n]) => n > 1).map(([x]) => nombreColor(x));
    const faltan = o.map((i) => RESUELTO[i]).filter((x) => !veces.has(x)).map(nombreColor);
    errores.push(`En ${nombreOrbita(k)} tiene que haber un pétalo de cada color (cada pétalo solo recorre las 6 posiciones de su órbita): ${repes.length ? `se repite el ${repes.join(' y el ')}` : ''}${repes.length && faltan.length ? ' y ' : ''}${faltan.length ? `falta el ${faltan.join(' y el ')}` : ''}.`);
  });
  if (orbitasBien && errores.length === 0) {
    ORBITAS.forEach((_, k) => {
      if (PARIDAD[c[k]] !== bits(f & HOJAS_DE_ORBITA[k]) % 2) errores.push(`En ${nombreOrbita(k)} hay dos pétalos cambiados de sitio (paridad): con giros de 180° no se puede llegar (cada giro cambia dos pétalos de la órbita y voltea una hoja que la toca).`);
    });
  }
  return errores.length ? { errores } : { c, f };
}

/** Del reducido al estado de pegatinas. @param {number[]} c @param {number} f */
function expandir(c, f) {
  const e = /** @type {EstadoPegatinas} */ (RESUELTO.slice());
  HOJAS.forEach(([a, b], h) => { if (f & (1 << h)) { e[a] = RESUELTO[b]; e[b] = RESUELTO[a]; } });
  ORBITAS.forEach((o, k) => { const p = PERMS[c[k]]; o.forEach((i, j) => { e[i] = RESUELTO[o[p[j]]]; }); });
  return e;
}

// ---------- solver: fase 1 (pétalos) con IDA* y tablas de pares de órbitas; fase 2 (hojas) por tabla ----------
// Presupuestos en nodos (no en tiempo: el resultado no depende de la máquina; CLAUDE.md).
export const PRESUPUESTO = { optimo: 1_500_000, mejora: 600_000, ponderado: 800_000 };
const PARES = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
/** @type {Int8Array[] | null} */
let TAB = null;
/** @type {Int8Array[] | null} */
let UNA = null;
/** coste y palabra de la fase 2 para cada patrón de hojas volteadas (con los pétalos resueltos) */
/** @type {Map<number, number[]> | null} */
let FASE2 = null;
/** fase de respaldo: tabla de las órbitas 2 y 3 con «macros» que dejan quietas las órbitas 0 y 1 */
/** @type {Array<{ macro: Int16Array, macros: number[][] }> | null} */
let RESPALDO = null;

function inicializar() {
  if (TAB) return { ms: 0, yaEstaba: true };
  const t0 = performance.now();
  UNA = [0, 1, 2, 3].map((k) => {
    const T = new Int8Array(720).fill(-1); T[0] = 0;
    let fr = [0], d = 0;
    while (fr.length) { d++; const nf = []; for (const x of fr) for (const m of MOVS) for (const t of m) if (t.k === k) { const y = SW[x * 36 + t.ab]; if (T[y] < 0) { T[y] = d; nf.push(y); } } fr = nf; }
    return T;
  });
  TAB = PARES.map(([i, j]) => {
    const T = new Int8Array(720 * 720).fill(-1); T[0] = 0;
    let fr = new Int32Array([0]), d = 0;
    while (fr.length) {
      d++;
      const nf = [];
      for (const x of fr) {
        const a = (x / 720) | 0, b = x % 720;
        for (const m of MOVS) {
          let na = a, nb = b, toca = false;
          for (const t of m) { if (t.k === i) { na = SW[a * 36 + t.ab]; toca = true; } else if (t.k === j) { nb = SW[b * 36 + t.ab]; toca = true; } }
          if (!toca) continue;
          const y = na * 720 + nb;
          if (T[y] < 0) { T[y] = d; nf.push(y); }
        }
      }
      fr = Int32Array.from(nf);
    }
    return T;
  });
  FASE2 = tablaFase2();
  // (el respaldo, solo si hace falta: casi nunca)
  return { ms: performance.now() - t0 };
}

/** Fase 2: Dijkstra sobre los 512 patrones de hojas con las palabras que no mueven los pétalos (clover-datos.js). */
function tablaFase2() {
  const pal = PALABRAS_ARISTAS.map((w) => ({ w, p: w.reduce((x, m) => x ^ (1 << m), 0) })).filter((x) => x.p !== 0);
  /** @type {Map<number, number[]>} */
  const mejor = new Map([[0, []]]);
  /** @type {Array<[number, number]>} */
  let cola = [[0, 0]];
  while (cola.length) {
    cola.sort((a, b) => a[0] - b[0]);
    const [d, p] = /** @type {[number, number]} */ (cola.shift());
    const wp = /** @type {number[]} */ (mejor.get(p));
    if (d > wp.length) continue;
    for (const { w, p: q } of pal) {
      const r = p ^ q, nd = d + w.length;
      const act = mejor.get(r);
      if (!act || nd < act.length) { mejor.set(r, [...wp, ...w]); cola.push([nd, r]); }
    }
  }
  return mejor;
}

/** Aplica un giro (índice) al estado reducido (en sitio). @param {number[]} c @param {number} m */
function girarC(c, m) { for (const t of MOVS[m]) c[t.k] = SW[c[t.k] * 36 + t.ab]; }

/**
 * Respaldo garantizado (si las búsquedas agotan el presupuesto), sin búsqueda: órbitas 0 y 1 con su tabla exacta
 * (bajando), luego la órbita 2 con «macros» que no mueven las 0 y 1, y la 3 con macros que no mueven las 0, 1 y 2.
 * Las macros salen de palabras de hasta 5 giros con el mismo efecto en las órbitas que no se tocan (w·w0⁻¹; los
 * giros son involuciones: w0⁻¹ es w0 al revés); cada tabla es de 720 posiciones (Dijkstra por número de giros).
 */
function tablaRespaldo() {
  /** @type {Map<number, number[]>} */
  const primera01 = new Map(), primera012 = new Map();
  /** @type {Map<number, number[]>[]} efecto en la órbita 2 (o 3) -> macro más corta */
  const macros = [new Map(), new Map()];
  /** @param {number} objetivo @param {number[]} w */
  const anotar = (objetivo, w) => {
    const ws = simplificar(w);
    if (!ws.length) return;
    const c = [0, 0, 0, 0];
    for (const m of ws) girarC(c, m);
    const k = c[objetivo + 2];
    if (!k) return;
    const act = macros[objetivo].get(k);
    if (!act || ws.length < act.length) macros[objetivo].set(k, ws);
  };
  /** @param {number[]} w @param {number[]} c */
  const visitar = (w, c) => {
    const k01 = c[0] * 720 + c[1], k012 = k01 * 720 + c[2];
    const p01 = primera01.get(k01);
    if (!p01) primera01.set(k01, w.slice()); else anotar(0, [...w, ...p01.slice().reverse()]);
    const p012 = primera012.get(k012);
    if (!p012) primera012.set(k012, w.slice()); else anotar(1, [...w, ...p012.slice().reverse()]);
    if (w.length === 5) return;
    for (let m = 0; m < 12; m++) {
      if (w.length && w[w.length - 1] === m) continue;
      const c2 = c.slice(); girarC(c2, m); w.push(m); visitar(w, c2); w.pop();
    }
  };
  visitar([], [0, 0, 0, 0]);
  // tabla de cada órbita: macro[x] = la macro que hay que hacer desde x (hacia el resuelto)
  const tablas = macros.map((mm, objetivo) => {
    const lista = [...mm.values()];
    const dist = new Uint16Array(720).fill(65535), macro = new Int16Array(720).fill(-1);
    dist[0] = 0;
    const pendientes = [0];
    while (pendientes.length) {
      pendientes.sort((x, y) => dist[y] - dist[x]);
      const x = /** @type {number} */ (pendientes.pop());
      lista.forEach((w, mi) => {
        // desde y = x tras la inversa de la macro, la macro lleva a x
        const c = [0, 0, 0, 0]; c[objetivo + 2] = x;
        for (let q = w.length - 1; q >= 0; q--) girarC(c, w[q]);
        const y = c[objetivo + 2], nd = dist[x] + w.length;
        if (nd < dist[y]) { dist[y] = nd; macro[y] = mi; pendientes.push(y); }
      });
    }
    return { macro, macros: lista };
  });
  return tablas;
}

/**
 * Quita giros que se anulan (m … m con todo lo de en medio conmutando con m: los giros son involuciones).
 * @param {number[]} w
 */
function simplificar(w) {
  const r = w.slice();
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (let i = 0; i < r.length && !cambio; i++) {
      for (let j = i + 1; j < r.length; j++) {
        if (r[j] === r[i]) { r.splice(j, 1); r.splice(i, 1); cambio = true; break; }
        if (!CONMUTAN[r[i]][r[j]]) break;
      }
    }
  }
  return r;
}

/** Cota inferior de los giros para resolver los pétalos. @param {number[]} c */
function cota(c) {
  const T = /** @type {Int8Array[]} */ (TAB), U = /** @type {Int8Array[]} */ (UNA);
  let h = Math.ceil((U[0][c[0]] + U[1][c[1]] + U[2][c[2]] + U[3][c[3]]) / 2);
  for (let q = 0; q < 6; q++) { const v = T[q][c[PARES[q][0]] * 720 + c[PARES[q][1]]]; if (v > h) h = v; }
  return h;
}

/**
 * Fase 1 con IDA* (peso 1: óptima para los pétalos) y, al llegar, el coste de la fase 2: se sigue buscando (con
 * `mejora` nodos más) otra solución de los pétalos que deje un patrón de hojas más barato (como en Kociemba).
 * @param {number[]} c0 @param {number} f0 @param {number} peso @param {number} presupuesto @param {number} mejora
 * @returns {{ movs: number[], nodos: number } | null}
 */
function buscar(c0, f0, peso, presupuesto, mejora) {
  const F2 = /** @type {Map<number, number[]>} */ (FASE2);
  let nodos = 0, limiteNodos = presupuesto;
  /** @type {number[] | null} */
  let mejor = null;
  let mejorTotal = Infinity;
  /** @type {number[]} */
  const sol = [];
  const c = c0.slice();
  /** @param {number} g @param {number} lim @param {number} f @param {number} prev */
  const dfs = (g, lim, f, prev) => {
    if (++nodos > limiteNodos) return true;
    if ((nodos & 4095) === 0) siCancelada();
    const h = cota(c);
    if (h === 0 && !c[0] && !c[1] && !c[2] && !c[3]) {
      const w2 = F2.get(f);
      if (w2 && g + w2.length < mejorTotal) {
        mejorTotal = g + w2.length;
        mejor = [...sol, ...w2];
        if (limiteNodos > nodos + mejora) limiteNodos = nodos + mejora;
      }
      return false;
    }
    if (g + peso * h > lim || g + h >= mejorTotal) return false;
    for (let m = 0; m < 12; m++) {
      if (m === prev || (prev >= 0 && CONMUTAN[prev][m] && m < prev)) continue;
      const g0 = c[MOVS[m][0].k], g1 = c[MOVS[m][1].k];
      girarC(c, m);
      sol.push(m);
      const fin = dfs(g + 1, lim, f ^ (1 << m), m);
      sol.pop();
      c[MOVS[m][0].k] = g0; c[MOVS[m][1].k] = g1;
      if (fin) return true;
    }
    return false;
  };
  for (let lim = cota(c); lim < 80; lim++) {
    if (dfs(0, lim, f0, -1)) break;
    if (mejor && lim + 1 >= mejorTotal) break;
  }
  return mejor ? { movs: mejor, nodos } : null;
}

/** Respaldo garantizado (sin búsqueda). @param {number[]} c0 @param {number} f0 */
function respaldo(c0, f0) {
  if (!RESPALDO) RESPALDO = tablaRespaldo();
  const T01 = /** @type {Int8Array[]} */ (TAB)[0], R = RESPALDO;
  const c = c0.slice();
  let f = f0;
  /** @type {number[]} */
  const movs = [];
  while (c[0] || c[1]) {
    const d = T01[c[0] * 720 + c[1]];
    let ok = false;
    for (let m = 0; m < 12 && !ok; m++) {
      const x = c.slice(); girarC(x, m);
      if (T01[x[0] * 720 + x[1]] === d - 1) { c.splice(0, 4, ...x); f ^= 1 << m; movs.push(m); ok = true; }
    }
    if (!ok) throw new Error('Clover: la tabla de las órbitas 0 y 1 no baja');
  }
  R.forEach((t, objetivo) => {
    for (let vueltas = 0; c[objetivo + 2]; vueltas++) {
      const mi = t.macro[c[objetivo + 2]];
      if (mi < 0 || vueltas > 50) throw new Error(`Clover: el respaldo no llega a resolver la órbita ${objetivo + 2}`);
      for (const m of t.macros[mi]) { girarC(c, m); f ^= 1 << m; movs.push(m); }
    }
  });
  const w2 = /** @type {Map<number, number[]>} */ (FASE2).get(f);
  if (!w2) throw new Error('Clover: patrón de hojas sin palabra en la fase 2');
  return [...movs, ...w2];
}

/**
 * Solución de un estado reducido: IDA* óptimo para los pétalos (con presupuesto) + fase 2; si se agota, IDA*
 * ponderado; si también, el respaldo. Devuelve los giros (índices) y cómo se obtuvo.
 * @param {number[]} c @param {number} f
 */
function resolverReducido(c, f) {
  inicializar();
  const P = PRESUPUESTO;
  let r = buscar(c, f, 1, P.optimo, P.mejora);
  let metodo = 'pétalos óptimos + hojas';
  if (!r) { r = buscar(c, f, 2, P.ponderado, 0); metodo = 'búsqueda ponderada + hojas'; }
  const movs = r ? r.movs : respaldo(c, f);
  if (!r) metodo = 'respaldo (órbitas de dos en dos) + hojas';
  return { movs: simplificar(movs), metodo };
}

/** Estado reducido al azar (uniforme en el grupo): hojas libres; la paridad de cada órbita la fijan sus hojas. @param {Rng} rng */
function reducidoAleatorio(rng) {
  const f = Math.floor(rng() * 4096);
  const c = ORBITAS.map((_, k) => {
    const p = [0, 1, 2, 3, 4, 5];
    for (let i = 5; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    if (PARIDAD[idx6(p)] !== bits(f & HOJAS_DE_ORBITA[k]) % 2) [p[0], p[1]] = [p[1], p[0]];
    return idx6(p);
  });
  return { c, f };
}

/** @param {Rng} rng */
function scrambleDetallado(rng) {
  for (;;) {
    const { c, f } = reducidoAleatorio(rng);
    if (!f && c.every((x) => !x)) continue;
    const { movs } = resolverReducido(c, f);
    // la solución deshecha (cada giro es su propio inverso): lleva del resuelto al estado elegido
    return { movimientos: movs.slice().reverse().map((m) => ARISTAS[m]), estado: expandir(c, f), c, f };
  }
}

// ---------- vista 3D: pegatinas con malla y trozos de las esferas (plástico) ----------
const CAMARA = { desde: [0.62, 0.72, 1], arriba: [0, 1, 0] };
/** @typedef {Pegatina3D & { firma: number }} Elemento3D */
/** @type {{ elementos: Elemento3D[], geometria: { pegatinas: Elemento3D[], radio: number, camara: typeof CAMARA }, trozos: ReturnType<typeof GEO.trozosCortes> } | null} */
let G3D = null;
/** Geometría 3D (la primera vez que se pide: el Worker no la necesita). */
function geometria3D() {
  if (G3D) return G3D;
  const TROZOS = GEO.trozosCortes({ base: 6, profundidad: 1 });
  /** @type {Elemento3D[]} */
  const ELEMENTOS = [];
  REGIONES.forEach((r, i) => ELEMENTOS.push({ puntos: r.puntos, normal: r.normal, centro: r.centro, indice: i, pieza: `f${r.firma}`, malla: r.malla, firma: r.firma }));
  for (const t of TROZOS) {
    const C = CORTES[t.corte].centro;
    const rad = [0, 1, 2].map((k) => t.centro[k] - C[k]), l = Math.hypot(...rad);
    const u = rad.map((x) => x / l);
    // dos copias: la de la pieza de dentro (normal hacia fuera de la esfera) y la de la de fuera; el centro, algo
    // separado de la esfera hacia su lado, para que las dos se distingan
    for (const dentro of [true, false]) {
      const s = dentro ? 1 : -1;
      const firma = dentro ? t.firmaFuera | (1 << t.corte) : t.firmaFuera;
      const normales = dentro ? t.malla.normales : t.malla.normales.map((x) => -x);
      const centro = /** @type {V3} */ ([0, 1, 2].map((k) => t.centro[k] + s * 0.02 * u[k]));
      // (la pieza: la de las pegatinas con esa firma; las regiones de dentro sin pegatinas, «interior»)
      const pieza = REGIONES.some((x) => x.firma === firma) ? `f${firma}` : 'interior';
      ELEMENTOS.push({ puntos: [centro], normal: /** @type {V3} */ (u.map((x) => s * x)), centro, indice: null, pieza, sinPegatina: true, malla: { ...t.malla, normales }, firma });
    }
  }
  G3D = { elementos: ELEMENTOS, geometria: { pegatinas: ELEMENTOS, radio: 2.25, camara: CAMARA }, trozos: TROZOS };
  return G3D;
}

/** @param {EstadoPegatinas} e */
function vista3D(e) {
  const g = geometria3D();
  return { geometria: g.geometria, colores: g.elementos.map((p) => (p.indice == null ? -1 : e[p.indice])) };
}
/** @param {EstadoPegatinas} e @param {Movimiento} m */
function giro3D(e, m) {
  const k = INDICE_MOV.get(m);
  if (k === undefined) throw new Error(`Movimiento no válido: "${m}"`);
  void e;
  /** @type {number[]} */
  const pegatinas = [];
  geometria3D().elementos.forEach((p, j) => { if (p.firma & (1 << k)) pegatinas.push(j); });
  return [{ eje: EJES[k], angulo: Math.PI, pegatinas }];
}

// ---------- vista 2D: red del cubo con los arcos ----------
// cara -> [columna, fila] en la red y los ejes «derecha» y «abajo» de la cara
/** @type {Record<string, { pos: [number, number], der: V3, abajo: V3 }>} */
const RED = {
  U: { pos: [1, 0], der: [1, 0, 0], abajo: [0, 0, 1] },
  L: { pos: [0, 1], der: [0, 0, 1], abajo: [0, -1, 0] },
  F: { pos: [1, 1], der: [1, 0, 0], abajo: [0, -1, 0] },
  R: { pos: [2, 1], der: [0, 0, -1], abajo: [0, -1, 0] },
  B: { pos: [3, 1], der: [-1, 0, 0], abajo: [0, -1, 0] },
  D: { pos: [1, 2], der: [1, 0, 0], abajo: [0, 0, -1] },
};
const LADO = 72, MARGEN = 6;
/** Camino SVG de cada pegatina (en la red), con arcos de radio medio lado. */
const CAMINOS = REGIONES.map((r) => {
  const red = RED[NOMBRE_CARA[r.cara]];
  const p2 = (/** @type {number[]} */ x) => [MARGEN + (red.pos[0] + (dot(x, red.der) + 1) / 2) * LADO, MARGEN + (red.pos[1] + (dot(x, red.abajo) + 1) / 2) * LADO];
  const O = r.normal;
  const fmt = (/** @type {number[]} */ q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
  const rad = (LADO / 2).toFixed(2);
  /** arco (menor) de P a Q del círculo de centro C @param {number[]} P @param {number[]} Q @param {number[]} C */
  const arco = (P, Q, C) => {
    const p = p2(P), q = p2(Q), c = p2(C);
    const giro = (p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]) > 0 ? 1 : 0;
    return `A ${rad} ${rad} 0 0 ${giro} ${fmt(q)}`;
  };
  // coordenadas en el plano de la cara del centro de la región
  const enPlano = r.centro.map((x, k) => (O[k] !== 0 ? 0 : x));
  if (bits(r.firma) === 2) {
    // pétalo: lente entre el centro de la cara y la esquina
    const K = r.centro.map((x, k) => (O[k] !== 0 ? O[k] : Math.sign(x)));
    const M1 = K.map((x, k) => (O[k] === 0 && k === enPlano.findIndex((y, kk) => O[kk] === 0 && y !== 0) ? 0 : x));
    const M2 = K.map((x, k) => (O[k] === 0 && k !== enPlano.findIndex((y, kk) => O[kk] === 0 && y !== 0) ? 0 : x));
    return `M ${fmt(p2(O))} ${arco(O, K, M1)} ${arco(K, O, M2)} Z`;
  }
  // hoja: del borde del cubo al centro de la cara, entre los arcos de las dos aristas vecinas
  const kMax = [0, 1, 2].filter((k) => O[k] === 0).sort((a, b) => Math.abs(enPlano[b]) - Math.abs(enPlano[a]))[0];
  const kOtro = [0, 1, 2].find((k) => O[k] === 0 && k !== kMax);
  const M = O.map((x, k) => (k === kMax ? Math.sign(enPlano[k]) : x));
  const K1 = M.map((x, k) => (k === kOtro ? -1 : x)), K2 = M.map((x, k) => (k === kOtro ? 1 : x));
  const D = M.map((x, k) => x - O[k]);
  const N1 = K1.map((x, k) => x - D[k]), N2 = K2.map((x, k) => x - D[k]);
  return `M ${fmt(p2(K1))} L ${fmt(p2(K2))} ${arco(K2, O, N2)} ${arco(O, K1, N1)} Z`;
});

/** @param {EstadoPegatinas} e @param {OpcionesRender} [opciones] */
function renderizar(e, opciones = {}) {
  const paleta = opciones.paleta || PALETA_CUBO;
  const editables = opciones.editables ? new Set(opciones.editables) : null;
  const ancho = 4 * LADO + 2 * MARGEN, alto = 3 * LADO + 2 * MARGEN;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" class="puzzle-svg${opciones.editable ? ' editable' : ''}">`;
  for (const nombre of Object.keys(RED)) {
    const [c, f] = RED[nombre].pos;
    s += `<rect x="${MARGEN + c * LADO}" y="${MARGEN + f * LADO}" width="${LADO}" height="${LADO}" fill="#111" rx="3"/>`;
  }
  CAMINOS.forEach((d, i) => {
    const col = e[i] >= 0 && paleta[e[i]] ? paleta[e[i]].hex : '#8a8f9c';
    const editable = opciones.editable && (!editables || editables.has(i));
    s += `<path d="${d}" fill="${col}" stroke="#111" stroke-width="2.2" stroke-linejoin="round" data-i="${i}"${editable ? ' class="pegatina"' : ''}/>`;
  });
  return s + '</svg>';
}

/** @param {EstadoPegatinas} estado */
function validar(estado) {
  const r = reducir(estado);
  return 'errores' in r ? { valido: false, errores: r.errores } : { valido: true, errores: [] };
}

export default definirPuzzle({
  id: 'clover',
  nombre: 'Clover Cube',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  descripcion: 'QiYi Clover Cube sin jumbling: 12 giros de 180° por las aristas, con la notación de la comunidad (Jaap\'s Puzzle Page, csTimer, Ruwix): UF, UR, UB, UL, FR, BR, BL, FL, DF, DR, DB, DL. 24 pétalos en 4 órbitas y 12 hojas; las esquinas no se mueven. Solución en dos fases: pétalos (búsqueda con presupuesto) y hojas.',
  tipoScramble: 'estado aleatorio',
  costeScramble: 1500,
  avisoInicializacion: 'Preparando las tablas del Clover Cube…',
  paleta: PALETA_CUBO,
  estadoResuelto: () => /** @type {EstadoPegatinas} */ (RESUELTO.slice()),
  aplicarMovimiento: aplicar,
  estaResuelto: (e) => e.every((c, i) => c === RESUELTO[i]),
  invertirMovimiento: (m) => { if (!INDICE_MOV.has(m)) throw new Error(`Movimiento no válido: "${m}"`); return m; },
  infoMovimiento(m) {
    const k = INDICE_MOV.get(m);
    if (k === undefined) throw new Error(`Movimiento no válido: "${m}"`);
    // aristas opuestas (mismo eje) conmutan
    const opuesta = ARISTAS.findIndex((_, j) => EJES[j].every((x, q) => Math.abs(x + EJES[k][q]) < 1e-9));
    return { eje: ARISTAS[Math.min(k, opuesta)], clave: m };
  },
  renderizar,
  vista3D,
  giro3D,
  pegatinasEditables: () => RESUELTO.map((_, i) => i),
  colocarPiezas: {
    generadores: ARISTAS.slice(),
    nombreTipo: (t) => (t.length === 2 ? ['Hojas (giran en su sitio)', 'hoja'] : [`Pétalos (órbita ${ORBITA_DE[t[0]] + 1})`, 'pétalo']),
  },
  inicializar,
  estaInicializado: () => !!TAB,
  validar,
  resolver(estado) {
    const t0 = performance.now();
    const r = reducir(estado);
    if ('errores' in r) return { ok: false, errores: r.errores };
    const { movs } = resolverReducido(r.c, r.f);
    return { ok: true, movimientos: movs.map((m) => ARISTAS[m]), ms: performance.now() - t0 };
  },
  generarScramble: (rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
  // propio: para los tests y las mediciones
  clover: {
    reducir, expandir, resolverReducido, scrambleDetallado, reducidoAleatorio, simplificar, inicializar,
    orbitas: ORBITAS, hojas: HOJAS, regiones: REGIONES, trozos: () => geometria3D().trozos, destino: DESTINO, conmutan: CONMUTAN,
    movs: MOVS, sw: SW, perms: PERMS, respaldo: (/** @type {number[]} */ c, /** @type {number} */ f) => { inicializar(); return respaldo(c, f); },
    fase2: () => FASE2, tablaRespaldo: () => (RESPALDO || (RESPALDO = tablaRespaldo())),
  },
});
