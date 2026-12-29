// @ts-check
// Puppet Cube V2: la solución en dos fases separadas (docs/decisiones/shapemods.md).
//
// Fase 1, esquinas: los caminos más cortos hasta el cubo, solo con giros de cara (tabla exacta de formas). En cada paso se puede
// girar una capa o la contraria: la forma queda igual y lo de dentro no, así que hay muchos y se elige el que mejor deja la fase 2.
//
// Fase 2, aristas y centros: del cubo al cubo con el menor número de giros de CARA (los que arrastran la capa del medio) y, a igualdad,
// los menos de M, E y S. Nunca hay más de una capa fuera de su sitio: así todos los giros están libres.
//
// Entre dos giros de cara, M, E y S solo dan la vuelta a los tres anillos de cuatro aristas (los centros van aparte y no cambian lo
// que hace una cara). Dos repartos que solo se diferencian en eso, antes o después, están a los mismos giros de cara: la tabla
// guarda uno de cada clase, hasta HONDO giros. La clase se reconoce por una huella que solo mira quién va detrás de quién en cada
// anillo, contando por sitios y contando por piezas.

import { siCancelada } from '../core/cancelacion.js';
import { rngConSemilla } from '../core/rng.js';
import { NORMAL, ARISTAS, SITIO_ARISTA } from './puppet-geo.js';
import { INVERSO, OPS, ROT_CENTROS, aPasos, crearFormas, legales, mover, op, puede } from './puppet-solver.js';

/** @import { Paso } from './puppet-solver.js' */
/** @typedef {{ forma: number, aristas: Uint8Array, centros: number }} EstadoMarco */

// ---------- los anillos ----------
// Sitio (y pieza) = anillo·4 + puesto; contenido = pieza·2 + 1 si está al revés. «Al derecho» es con el lado que mira hacia donde gira el
// anillo en el mismo sentido que en su casa: así, girar una capa del medio solo corre los cuatro puestos.
const SITIOS = [0, 1, 2].flatMap((eje) => {
  const { de } = OPS[op(eje, 2, 1)], l = [SITIO_ARISTA.findIndex((s) => s[eje] === 0)];
  while (l.length < 4) l.push(de[l[l.length - 1]] >> 1);
  return l;
});
const PUESTO = SITIOS.map((_, k) => SITIOS.indexOf(k));
/** ¿Es el primer lado de esa arista el que va detrás? @type {number[]} */
const DORSO = SITIO_ARISTA.map((s, k) => {
  const eje = s.indexOf(0), b = (eje + 1) % 3, c = (eje + 2) % 3, [n, m] = ARISTAS[k].map((i) => NORMAL[Math.floor(i / 9)]);
  return m[b] === -n[c] && m[c] === n[b] ? 0 : 1;
});
/** @param {ArrayLike<number>} aristas por sitios del cubo @returns {Uint8Array} por anillos */
const aAnillos = (aristas) => Uint8Array.from(SITIOS, (k) => { const x = aristas[k], p = x >> 1; return PUESTO[p] * 2 + ((x & 1) ^ DORSO[k] ^ DORSO[p]); });
/** Las caras (la lejana de cada eje, k cuartos) por anillos: de qué puesto viene cada una y si se vuelve. */
const CARA = Array.from({ length: 9 }, (_, g) => {
  const { de } = OPS[op((g / 3) | 0, 0, (g % 3) + 1)];
  return Uint8Array.from(SITIOS, (k) => { const v = de[k], d = v >> 1; return PUESTO[d] * 2 + ((v & 1) ^ DORSO[k] ^ DORSO[d]); });
});
/**
 * Un giro de cara con los anillos corridos antes: CORRER[(eje·3 + k − 1)·16 + c] es de dónde viene cada arista. (El anillo del mismo eje
 * no hace falta: correrlo antes o después de la cara es lo mismo.)
 */
const CORRER = CARA.flatMap((P, g) => Array.from({ length: 16 }, (_, c) => {
  const eje = (g / 3) | 0, corre = [0, 0, 0];
  corre[(eje + 1) % 3] = c >> 2; corre[(eje + 2) % 3] = c & 3;
  return Uint8Array.from(P, (v) => { const s = v >> 1, a = s >> 2; return (a * 4 + ((s + corre[a]) & 3)) * 2 + (v & 1); });
}));

// ---------- la huella de una clase ----------
const AZAR = (() => { const rng = rngConSemilla(20261230); return Int32Array.from({ length: 64 }, () => ((rng() * 4294967296) | 0) | 1); })();
let HV = new Int32Array(12), HW = new Int32Array(12);
const DONDE = new Uint8Array(12);
/** Color de cada contenido en cada sitio, y los tres que van detrás en su anillo; por eje y, en el espejo (+3), dos anillos en sentido contrario. */
const COLOR = /** @type {Int32Array[]} */ ([]), DETRAS = /** @type {Uint8Array[]} */ ([]);
for (let v = 0; v < 6; v++) {
  const espejo = v > 2, anillo = (/** @type {number} */ s) => ((s >> 2) + 6 - v) % 3;
  COLOR.push(Int32Array.from({ length: 288 }, (_, i) => {
    const a = anillo(Math.floor(i / 24)), x = i % 24, b = anillo(x >> 1);
    return AZAR[(a * 3 + b) * 2 + (espejo && (a === 1) !== (b === 1) ? (x & 1) ^ 1 : x & 1)];
  }));
  DETRAS.push(Uint8Array.from({ length: 36 }, (_, i) => { const s = Math.floor(i / 3), d = (i % 3) + 1; return (s & 12) + ((s + (espejo && anillo(s) !== 1 ? 4 - d : d)) & 3); }));
}
const revolver = (/** @type {number} */ x) => { x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d); return x ^ (x >>> 13); };
/**
 * Huella de la clase de un reparto con una capa del eje girada `k` cuartos (0: en el cubo). Los tres ejes son iguales (se cuentan desde
 * `eje`) y tres cuartos es un cuarto visto en un espejo: dos de los anillos, en sentido contrario.
 * @param {Uint8Array} e @param {number} eje @param {number} k
 */
function huella(e, eje, k) {
  const v = k === 3 ? eje + 3 : eje, col = COLOR[v], det = DETRAS[v];
  for (let s = 0; s < 12; s++) { const x = e[s]; DONDE[x >> 1] = s; HV[s] = col[s * 24 + x]; }
  for (let ronda = 0; ronda < 2; ronda++) {
    for (let s = 0; s < 12; s++) {
      const i = s * 3, j = (e[s] >> 1) * 3;
      HW[s] = revolver(HV[s] + Math.imul(HV[det[i]], 0x9e3779b1) + Math.imul(HV[det[i + 1]], 0x85ebca6b) + Math.imul(HV[det[i + 2]], 0xc2b2ae35)
        + Math.imul(HV[DONDE[det[j]]], 0x27d4eb2f) + Math.imul(HV[DONDE[det[j + 1]]], 0x165667b1) + Math.imul(HV[DONDE[det[j + 2]]], 0x5bd1e995));
    }
    const t = HV; HV = HW; HW = t;
  }
  let h = AZAR[32 + (k === 3 ? 1 : k)];
  for (let s = 0; s < 12; s++) h = (h + HV[s]) | 0;
  return revolver(h);
}

/**
 * La clase exacta (a la huella se le escapan algunas muy simétricas, que confunde): el menor de los 64 repartos que salen de correr
 * los anillos por piezas, con cada anillo de sitios empezando por su menor pieza.
 * Los tres ejes son iguales: se cuentan desde `eje`.
 * @param {Uint8Array} e @param {number} eje @returns {number}
 */
function claseExacta(e, eje) {
  const w = [0, 0, 0, 0], m = [Infinity, Infinity, Infinity];
  for (let c = 0; c < 64; c++) {
    let igual = true;
    for (let a = 0; a < 3; a++) {
      const s = ((a + eje) % 3) * 4;
      let j = 0;
      for (let i = 0; i < 4; i++) {
        const v = e[s + i], b = ((v >> 3) + 3 - eje) % 3;
        w[i] = b * 8 + ((((v >> 1) + ((c >> (2 * b)) & 3)) & 3) << 1) + (v & 1);
        if (w[i] < w[j]) j = i;
      }
      const n = ((w[j] * 24 + w[(j + 1) & 3]) * 24 + w[(j + 2) & 3]) * 24 + w[(j + 3) & 3];
      if (igual && n > m[a]) break;
      if (!igual || n < m[a]) { igual = false; m[a] = n; }
    }
  }
  // (los dos primeros anillos dejan cuatro piezas para el tercero: con su orden y sus vueltas, en 13 bits, cabe todo en 53)
  return (m[0] * 331776 + m[1]) * 8192 + (Math.imul(m[2], 0x9e3779b1) >>> 19);
}

const INICIO_S = new Uint8Array(3), INICIO_P = new Uint8Array(3);
/**
 * La clase exacta del reparto cuya huella se acaba de calcular (con ese eje). Casi siempre en cada anillo hay una arista distinta de
 * todas (la de menor número): se cuenta desde ella. Si no, claseExacta.
 * @param {Uint8Array} e @param {number} eje
 */
function claseTrasHuella(e, eje) {
  for (let a = 0; a < 3; a++) {
    const r = ((a + eje) % 3) * 4;
    let i = r, j = r;
    for (let s = r + 1; s < r + 4; s++) { if (HV[s] < HV[i]) i = s; if (HV[DONDE[s]] < HV[DONDE[j]]) j = s; }
    for (let s = r; s < r + 4; s++) if ((s !== i && HV[s] === HV[i]) || (s !== j && HV[DONDE[s]] === HV[DONDE[j]])) return -1 - claseExacta(e, eje);
    INICIO_S[a] = i; INICIO_P[a] = j;
  }
  let x = 0, y = 0;
  for (let a = 0; a < 3; a++) {
    const i = INICIO_S[a];
    let n = 0;
    for (let q = 0; q < 4; q++) { const v = e[(i & 12) + ((i + q) & 3)], b = ((v >> 3) + 3 - eje) % 3; n = n * 24 + b * 8 + ((((v >> 1) - INICIO_P[b]) & 3) << 1) + (v & 1); }
    if (a < 2) x = x * 331776 + n; else y = n;
  }
  return x * 8192 + (Math.imul(y, 0x9e3779b1) >>> 19);
}

// ---------- tabla ----------
/** Giros de cara hasta los que llega la tabla. */
export const HONDO = 5;
const CASILLAS = 1 << 20;
/** Cada casilla: 13 bits de huella y 3 de giros + 1. @type {Uint16Array | null} */
let T = null;
let clases = 0;
export const tablaDentroLista = () => T !== null;
export const medidasDentro = () => ({ clases, mb: T ? T.byteLength / 1e6 : 0 });
/** Giros de cara que faltan desde esa huella, o 9 si más de HONDO. @param {number} h */
function faltan(h) {
  const t = /** @type {Uint16Array} */ (T), r = (h >>> 19 << 3) & 0xfff8;
  for (let i = h & (CASILLAS - 1); t[i]; i = (i + 1) & (CASILLAS - 1)) if ((t[i] & 0xfff8) === r) return (t[i] & 7) - 1;
  return 9;
}
/** @param {number} h @param {number} n @returns {boolean} si no estaba */
function meter(h, n) {
  const t = /** @type {Uint16Array} */ (T), r = (h >>> 19 << 3) & 0xfff8;
  let i = h & (CASILLAS - 1);
  for (; t[i]; i = (i + 1) & (CASILLAS - 1)) if ((t[i] & 0xfff8) === r) return false;
  t[i] = r | (n + 1); clases++;
  return true;
}
/** Aplica un giro de cara (con los anillos corridos antes). @param {Uint8Array} e @param {number} g índice de CORRER @param {Uint8Array} [a] */
function girar(e, g, a = new Uint8Array(12)) {
  const P = CORRER[g];
  for (let s = 0; s < 12; s++) { const v = P[s]; a[s] = e[v >> 1] ^ (v & 1); }
  return a;
}
/** Giros de cara que faltan con el cubo formado, o 9. @param {Uint8Array} e */
const faltanCubo = (e) => Math.min(faltan(huella(e, 0, 0)), faltan(huella(e, 1, 0)), faltan(huella(e, 2, 0)));

export function crearTablaDentro() {
  if (T) return;
  T = new Uint16Array(CASILLAS);
  const resuelto = Uint8Array.from({ length: 12 }, (_, i) => i * 2), hijo = new Uint8Array(12);
  meter(huella(resuelto, 0, 0), 0);
  /** @type {Array<{ e: Uint8Array, eje: number, k: number }>} */
  let nivel = [{ e: resuelto, eje: 0, k: 0 }];
  const vistas = [0, 1, 2, 3].map(() => new Set([-1 - claseExacta(resuelto, 0)]));
  for (let n = 1; n <= HONDO; n++) {
    /** @type {typeof nivel} */
    const sig = [];
    for (const x of nivel) for (let eje = 0; eje < 3; eje++) {
      if (x.k && eje !== x.eje) continue;
      for (let k = 0; k < 4; k++) {
        if (k === x.k || (n === HONDO && !x.k && k === 3)) continue; // (tres cuartos desde el cubo: el espejo de uno)
        const g = (eje * 3 + ((k - x.k + 4) & 3) - 1) * 16;
        for (let c = 0; c < 16; c++) {
          girar(x.e, g + c, hijo);
          meter(huella(hijo, eje, k), n);
          if (n === HONDO) continue;
          const y = claseTrasHuella(hijo, eje);
          if (!vistas[k].has(y)) { vistas[k].add(y); sig.push({ e: hijo.slice(), eje, k }); }
        }
      }
    }
    nivel = sig;
  }
}

// ---------- fase 2: los giros de cara ----------
/** Lo que se gasta: nodos (y no milisegundos: igual en cualquier máquina). @typedef {{ nodos: number, alProgreso?: (f: number) => void }} Gasto */
/** Nodos de cada búsqueda. MEJORAR: buscando la de menos giros de M, E y S cuando ya hay una con los mínimos de cara. */
export const PRESUPUESTO_DENTRO = { HOJAS: 200_000, MEJORAR: 1_500_000 };
/** @param {Gasto} gasto @param {number} de cuántos, para el progreso */
function contar(gasto, de) {
  if ((++gasto.nodos & 32767) !== 0) return;
  siCancelada();
  if (gasto.alProgreso) gasto.alProgreso(gasto.nodos / (gasto.nodos + de));
}
/** ¿Está resuelto salvo cuánto se ha corrido cada anillo? @param {Uint8Array} e */
function corrido(e) {
  for (let s = 0; s < 12; s++) { const x = e[s], b = s & 12; if ((x & 1) || ((x >> 1) & 12) !== b || (((x >> 1) - s) & 3) !== (((e[b] >> 1) - b) & 3)) return false; }
  return true;
}
/**
 * Los caminos del cubo al cubo con `n` giros de cara justos que dejan ese reparto resuelto (salvo giros de M, E y S al final).
 * @param {Uint8Array} e por anillos @param {number} n @param {(camino: number[], fin: Uint8Array) => boolean} alHallar camino: índices de CORRER; true para parar
 * @param {Gasto} gasto @param {() => boolean} [basta] parar antes de acabar
 */
function buscar(e, n, alHallar, gasto, basta = () => false) {
  if (!n) { if (corrido(e)) alHallar([], e); return; }
  const pila = Array.from({ length: n + 1 }, () => new Uint8Array(12)), camino = new Array(n).fill(0);
  pila[0].set(e);
  /** @param {number} i @param {number} eje @param {number} k cuartos que lleva girada la capa de ese eje @returns {boolean} parar */
  function bajar(i, eje, k) {
    const quedan = n - i - 1, de = pila[i], a = pila[i + 1];
    for (let j = k ? eje : 0; j < (k ? eje + 1 : 3); j++) for (let q = 0; q < 4; q++) {
      if (q === k || (!quedan && q)) continue;
      const g = (j * 3 + ((q - k + 4) & 3) - 1) * 16;
      for (let c = 0; c < 16; c++) {
        contar(gasto, 3_000_000);
        girar(de, g + c, a);
        if (quedan <= HONDO && (q ? faltan(huella(a, j, q)) : faltanCubo(a)) > quedan) continue;
        camino[i] = g + c;
        if (quedan ? bajar(i + 1, j, q) : corrido(a) && alHallar(camino, a)) return true;
      }
      if (basta()) return true;
    }
    return false;
  }
  bajar(0, 0, 0);
}

// ---------- fase 2: los giros de M, E y S ----------
/**
 * Lo que hacen M, E y S: cuánto corren cada anillo (a + 4·b + 16·c) y cómo dejan los centros. MEDIOS.coste[corrido·24 + centros]: los giros
 * que hacen falta (255: no se puede), y el último de ellos.
 */
const MEDIOS = (() => {
  const coste = new Uint8Array(64 * 24).fill(255), giro = new Uint8Array(64 * 24), minimo = new Uint8Array(64).fill(255);
  coste[0] = 0;
  const cola = [0];
  for (const x of cola) for (let eje = 0; eje < 3; eje++) for (let k = 1; k < 4; k++) {
    const g = op(eje, 2, k), y = correr(Math.floor(x / 24), eje, k) * 24 + OPS[g].rot[x % 24];
    if (coste[y] === 255) { coste[y] = coste[x] + 1; giro[y] = g; cola.push(y); }
  }
  coste.forEach((c, x) => { const s = Math.floor(x / 24); minimo[s] = Math.min(minimo[s], c); });
  /** Para cada corrido, los centros a los que se puede llegar. */
  const centros = Array.from(minimo, (_, s) => ROT_CENTROS.flatMap((_x, r) => (coste[s * 24 + r] < 255 ? [r] : [])));
  return { coste, giro, minimo, centros };
})();
/** @param {number} s @param {number} eje @param {number} k */
function correr(s, eje, k) { const d = eje * 2; return (s & ~(3 << d)) | ((((s >> d) + k) & 3) << d); }
const INDICE = new Map(ROT_CENTROS.map((x, i) => [x.join(), i]));
/** Centros r después de los centros x. */
const PRODUCTO = ROT_CENTROS.map((x) => Uint8Array.from(ROT_CENTROS, (r) => /** @type {number} */ (INDICE.get(r.map((c) => x[c]).join()))));
/** Giros de M, E y S que hacen eso. @param {number} x corrido·24 + centros */
function camino2(x) {
  /** @type {number[]} */
  const r = [];
  while (x) { const g = MEDIOS.giro[x], o = OPS[g]; r.push(g); x = correr(Math.floor(x / 24), o.eje, 4 - o.k) * 24 + OPS[INVERSO[g]].rot[x % 24]; }
  return r.reverse();
}
/** Los giros de cara de un camino y los anillos que corre antes cada uno (y al final). @param {number[]} camino @param {Uint8Array} fin */
function tramos(camino, fin) {
  const l = camino.map((x) => { const g = x >> 4, eje = (g / 3) | 0; return { eje, k: (g % 3) + 1, s: correr(correr(0, (eje + 1) % 3, (x >> 2) & 3), (eje + 2) % 3, x & 3) }; });
  return { l, final: [0, 4, 8].reduce((s, b, eje) => correr(s, eje, 4 - ((fin[b] >> 1) & 3)), 0) };
}
/**
 * Los menos giros de M, E y S con los que se hacen esos giros de cara. La capa del medio paralela a una cara se puede girar antes o después,
 * y girar la capa contraria la lleva puesta: se prueban todas las maneras a la vez.
 * @param {ReturnType<typeof tramos>} t @param {number} centros @param {boolean} [conCentros] false: solo una cota, sin mirar cómo quedan los centros
 */
function colocarMedios({ l, final }, centros, conCentros = true) {
  const R = conCentros ? 24 : 1;
  /** @typedef {{ c: number, antes: Nodo | null, medio: number, cara: number }} Nodo */
  /** @type {Array<Nodo | null>} [de más que lleva corrido el anillo del último eje]·R + centros */
  let ahora = new Array(4 * R).fill(null), ejeAntes = 0;
  ahora[conCentros ? centros : 0] = { c: 0, antes: null, medio: 0, cara: -1 };
  for (const { eje, k, s } of l) {
    /** @type {typeof ahora} */
    const sig = new Array(4 * R).fill(null);
    ahora.forEach((n, i) => {
      if (!n) return;
      const demas = Math.floor(i / R), r = i % R;
      for (let v = 0; v < 4; v++) {
        const g = correr(correr(s, eje, v), ejeAntes, 4 - demas);
        for (const q of conCentros ? MEDIOS.centros[g] : [0]) {
          const c = n.c + (conCentros ? MEDIOS.coste[g * 24 + q] : MEDIOS.minimo[g]), r1 = conCentros ? PRODUCTO[r][q] : 0;
          for (const tipo of [0, 1]) {
            const cara = op(eje, tipo, k), y = ((v + tipo * k) & 3) * R + (conCentros ? OPS[cara].rot[r1] : 0), x = sig[y];
            if (!x || c < x.c) sig[y] = { c, antes: n, medio: g * 24 + q, cara };
          }
        }
      }
    });
    ahora = sig; ejeAntes = eje;
  }
  /** @type {Nodo | null} */
  let mejor = null;
  ahora.forEach((n, i) => {
    if (!n) return;
    const g = correr(final, ejeAntes, 4 - Math.floor(i / R)), q = conCentros ? PRODUCTO[i % R].indexOf(0) : 0;
    const c = n.c + (conCentros ? MEDIOS.coste[g * 24 + q] : MEDIOS.minimo[g]);
    if ((conCentros && MEDIOS.coste[g * 24 + q] === 255) || (mejor && c >= mejor.c)) return;
    mejor = { c, antes: n, medio: g * 24 + q, cara: -1 };
  });
  const m = /** @type {Nodo | null} */ (mejor);
  if (!m) return null;
  /** @type {number[]} */
  const ops = [];
  if (conCentros) for (let n = /** @type {Nodo | null} */ (m); n && n.antes; n = n.antes) ops.unshift(...camino2(n.medio), ...(n.cara >= 0 ? [n.cara] : []));
  return { medios: m.c, ops };
}
/** @typedef {{ caras: number, medios: number, ops: number[] }} Dentro giros de cara, de M/E/S y todos (del marco) */
/**
 * Fase 2 de un cubo formado: los menos giros de cara y, a igualdad, los menos de M, E y S (entre las que caben en MEJORAR).
 * @param {Uint8Array} e por anillos @param {number} centros @param {Gasto} gasto @param {{ desde?: number, mejorar?: number }} [op] desde: ya se sabe que con menos giros de cara no sale
 * @returns {Dentro}
 */
function resolverAnillos(e, centros, gasto, { desde = 0, mejorar = PRESUPUESTO_DENTRO.MEJORAR } = {}) {
  for (let n = Math.max(desde, Math.min(faltanCubo(e), HONDO + 1)); ; n++) {
    /** @type {Array<{ t: ReturnType<typeof tramos>, cota: number }>} */
    const l = [];
    let tope = Infinity;
    buscar(e, n, (camino, fin) => {
      const t = tramos(camino, fin);
      l.push({ t, cota: /** @type {{ medios: number }} */ (colocarMedios(t, 0, false)).medios });
      if (tope === Infinity) tope = gasto.nodos + mejorar;
      return gasto.nodos > tope || l.length >= 4000;
    }, gasto, () => gasto.nodos > tope);
    if (!l.length) continue;
    l.sort((a, b) => a.cota - b.cota);
    /** @type {Dentro | null} */
    let mejor = null;
    for (const { t, cota } of l) {
      if (mejor && cota >= mejor.medios) break;
      const r = colocarMedios(t, centros);
      if (r && (!mejor || r.medios < mejor.medios)) mejor = { caras: n, ...r };
    }
    if (mejor) return mejor;
  }
}

// ---------- las dos fases ----------
/**
 * Fase 2 desde un cubo formado.
 * @param {EstadoMarco} s @param {{ alProgreso?: (f: number) => void, mejorar?: number }} [opciones]
 * @returns {{ pasos: Paso[], caras: number, medios: number, nodos: number }}
 */
export function resolverDentro(s, { alProgreso, mejorar } = {}) {
  crearTablaDentro();
  const gasto = { nodos: 0, alProgreso }, r = resolverAnillos(aAnillos(s.aristas), s.centros, gasto, { mejorar });
  return { pasos: aPasos(r.ops), caras: r.caras, medios: r.medios, nodos: gasto.nodos };
}
/**
 * Fase 1: los giros de cara justos hasta el cubo, por el camino que deja la fase 2 con menos giros de cara (y, a igualdad, de M, E y S) entre
 * los que caben en HOJAS.
 * @param {EstadoMarco} s @param {{ alProgreso?: (f: number) => void, soloEsquinas?: boolean }} [opciones] soloEsquinas: no se sabe cómo está lo de dentro
 * @returns {{ pasos: Paso[], dentro: { pasos: Paso[], caras: number, medios: number } | null, nodos: number }}
 */
export function resolverEsquinas(s, { alProgreso, soloEsquinas = false } = {}) {
  const { dist } = crearFormas(), n = dist[s.forma];
  if (n === 255) throw new Error('Puppet: forma no alcanzable.');
  const gasto = { nodos: 0, alProgreso }, camino = new Array(n).fill(0), pila = Array.from({ length: n + 1 }, () => new Uint8Array(12));
  /** @type {{ camino: number[], e: Uint8Array, centros: number }[][]} caminos según los giros de cara que dejan para la fase 2 */
  const hojas = Array.from({ length: HONDO + 2 }, () => []);
  let vistas = 0, primero = false;
  if (!soloEsquinas) { crearTablaDentro(); pila[0].set(aAnillos(s.aristas)); }
  /** @param {number} i @param {number} forma @param {number} centros @returns {boolean} parar */
  function bajar(i, forma, centros) {
    if (i === n) {
      if (soloEsquinas) return (primero = true);
      const d = Math.min(HONDO + 1, faltanCubo(pila[n]));
      vistas++;
      if (hojas[d].length < (d > HONDO ? 3000 : 40)) hojas[d].push({ camino: camino.slice(), e: pila[n].slice(), centros });
      return vistas >= PRESUPUESTO_DENTRO.HOJAS || !d;
    }
    for (let eje = 0; eje < 3; eje++) {
      const libres = legales(forma, eje);
      for (let k = 1; k < 4; k++) {
        if (!puede(libres, k)) continue;
        const h = mover(forma, eje, k);
        if (dist[h] !== n - i - 1) continue;
        for (let tipo = 0; tipo < 2; tipo++) {
          contar(gasto, 400_000);
          const g = camino[i] = op(eje, tipo, k), a = pila[i + 1];
          girar(pila[i], (eje * 3 + k - 1) * 16, a);
          if (tipo) { const b = eje * 4, x = a.slice(b, b + 4); for (let j = 0; j < 4; j++) a[b + j] = x[(j + k) & 3]; }
          if (bajar(i + 1, h, OPS[g].rot[centros])) return true;
        }
      }
    }
    return false;
  }
  bajar(0, s.forma, s.centros);
  if (primero) return { pasos: aPasos(camino), dentro: null, nodos: gasto.nodos };
  // de menos a más giros de cara, los caminos con los que sale de verdad (la tabla puede confundir dos huellas). Con el cubo cerca hay
  // pocos caminos y puede que no esté ninguno: se buscan uno o dos giros más allá
  let caras = 0, l = hojas[0], buenas = /** @type {typeof l} */ ([]);
  for (const tope = gasto.nodos + 2_000_000; ; caras++) {
    if (caras && caras <= HONDO + 1) l = [...hojas[caras], ...l];
    for (const x of l) {
      if (buenas.length >= 40 || (caras > HONDO && gasto.nodos > tope)) break;
      let sale = false;
      buscar(x.e, caras, () => (sale = true), gasto);
      if (sale) buenas.push(x);
    }
    if (buenas.length) break;
    if (gasto.nodos > tope) { buenas = l.slice(0, 1); break; }
  }
  /** @type {{ camino: number[], r: Dentro } | null} */
  let mejor = null;
  const mejorar = Math.floor(PRESUPUESTO_DENTRO.MEJORAR / buenas.length);
  for (const x of buenas) {
    const r = resolverAnillos(x.e, x.centros, gasto, { desde: caras, mejorar });
    if (!mejor || r.caras < mejor.r.caras || (r.caras === mejor.r.caras && r.medios < mejor.r.medios)) mejor = { camino: x.camino, r };
  }
  const m = /** @type {{ camino: number[], r: Dentro }} */ (mejor);
  return { pasos: aPasos(m.camino), dentro: { pasos: aPasos(m.r.ops), caras: m.r.caras, medios: m.r.medios }, nodos: gasto.nodos };
}
