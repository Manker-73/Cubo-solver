// @ts-check
// Cuboide 3x3x4: el de crearCuboide(3, 3, 4) con su propio solver de dos fases.
//
// Las fases son las de cuboide-fases.js (H = el subgrupo de las medias vueltas; 1: llegar a H; 2: resolver con
// medias vueltas), pero con mejores tablas, gracias a las 16 simetrías de la caja:
//  - fase 2: distancia EXACTA de todos los estados de H (12,9 millones salvo simetría). No hay que buscar la fase 2:
//    cada fase 1 encontrada se puntúa mirando una casilla, y la solución se lee bajando por la tabla;
//  - fase 1: el máximo de dos tablas de tres órbitas (E, L, T y E, L, C) y, a ≤ HONDO giros de H, la distancia
//    exacta (tabla de dispersión): en los últimos giros no se da ni un paso en falso.
// Así se puntúan ~170.000 fases 1 distintas con el presupuesto por defecto, y se queda la mejor suma.
//
// Coordenadas: E esquinas, L aristas laterales, T aristas de las tapas, C centros laterales. (E, L) se reduce a su
// clase de simetría y la simetría que la lleva a su representante se aplica también a (T, C).
//
// Todo el presupuesto va en nodos (nunca en tiempo). Las soluciones son cortas, pero no necesariamente óptimas.

import { crearCuboide } from './cuboide.js';
import { orbitasFases, disposicionDe, crearCoordenada } from './cuboide-fases.js';
import { permInversa } from '../core/schreier.js';
import { siCancelada } from '../core/cancelacion.js';

/** @import { Coordenada, OrbitaFases } from './cuboide-fases.js' */

/** Nodos de una búsqueda (giros probados en la fase 1). */
export const NODOS_MAX = 4_000_000;
/** Distancia a H hasta la que llega la tabla exacta de la fase 1. */
const HONDO = 7;
/** Tamaño (potencia de 2) de la tabla de dispersión de la fase 1. */
const BITS_CERCA = 16;
const NS = 16; // simetrías de la caja (en la fase 2, el doble: también girar el puzzle media vuelta al final)
/** Cuartos de vuelta con los que puede acabar una solución, tras la fase 2 (por grupos con la misma fase 1). */
const FINALES = [[[]], [['U'], ["U'"]], [['D'], ["D'"]]];
const CLASES = ['esquina', 'arista lateral', 'arista de las tapas', 'centro lateral']; // E, L, T, C

/**
 * Las 16 simetrías de la caja (espejos incluidos) como permutaciones de los huecos de una órbita.
 * @param {any} G @param {OrbitaFases} o @returns {Uint8Array[]}
 */
function simetriasDe(G, o) {
  const pieza = new Map(G.piezas.map((/** @type {any} */ p, /** @type {number} */ h) => [p.ijk.join(), h]));
  return Array.from({ length: NS }, (_, s) => Uint8Array.from(o.huecos, (h) => {
    let [i, j, k] = G.piezas[h].ijk;
    if (s & 1) i = 2 - i;
    if (s & 2) k = 2 - k;
    if (s & 4) j = 3 - j;
    if (s & 8) [i, k] = [k, i];
    return /** @type {number} */ (o.local.get(pieza.get([i, j, k].join())));
  }));
}

/**
 * Cómo cambia una coordenada con cada simetría: r[i * c.tam + x] = la del estado visto con sims[i % NS] (s⁻¹·g·s) y, si
 * i ≥ NS (fase 2), además con el puzzle entero girado media vuelta después.
 * @param {OrbitaFases} o @param {Coordenada} c @param {number[]} movs giros de c.tabla @param {Uint8Array[]} sims @param {number} nS
 */
function vistas(o, c, movs, sims, nS) {
  const nM = movs.length;
  /** @type {Uint8Array[]} una disposición de cada valor */
  const reps = [Uint8Array.from({ length: 8 }, (_, i) => i)];
  const cola = [0];
  for (const q of cola) for (let b = 0; b < nM; b++) {
    const t = c.tabla[q * nM + b];
    if (!reps[t]) { reps[t] = reps[q].map((h) => o.mov[movs[b]][h]); cola.push(t); }
  }
  const r = new Uint16Array(c.tam * nS), d = new Uint8Array(8), y2 = sims[3];
  reps.forEach((conf, x) => {
    for (let i = 0; i < nS; i++) {
      const s = sims[i % NS];
      for (let j = 0; j < 8; j++) d[s[j]] = i < NS ? s[conf[j]] : y2[s[conf[j]]];
      r[i * c.tam + x] = c.codificar(d);
    }
  });
  return r;
}

/** Los giros de una coordenada, r[m * c.tam + x]. @param {Coordenada} c @param {number} nM */
const porGiros = (c, nM) => Uint16Array.from({ length: c.tam * nM }, (_, i) => c.tabla[(i % c.tam) * nM + Math.floor(i / c.tam)]);

/**
 * Coordenadas de una fase reducidas por simetría: un estado es (clase de (E, L), T, C).
 * @param {OrbitaFases[]} orbitas @param {Coordenada[]} c @param {number[]} movs @param {Uint8Array[][]} sims @param {number} nS
 */
function reducir(orbitas, c, movs, sims, nS) {
  const nM = movs.length;
  const [nE, nL, nT, nC] = c.map((x) => x.tam);
  const nR = nT * nC;
  const [sE, sL, sT, sC] = orbitas.map((o, k) => vistas(o, c[k], movs, sims[k], nS));
  /** (T, C) con cada simetría */
  const simR = new Uint16Array(nR * nS);
  for (let s = 0, i = 0; s < nS; s++) for (let t = 0; t < nT; t++) for (let k = 0; k < nC; k++, i++) simR[i] = sT[s * nT + t] * nC + sC[s * nC + k];
  /** clase de (E, L) * nS + una simetría que la lleva a su representante */
  const clase = new Int32Array(nE * nL).fill(-1);
  /** @type {number[]} */
  const reps = [];
  /** @type {number[][]} simetrías que dejan igual a cada representante (sin la identidad) */
  const fijas = [];
  for (let p = 0; p < clase.length; p++) {
    if (clase[p] >= 0) continue;
    const e = Math.floor(p / nL), l = p % nL, f = [];
    for (let s = 0; s < nS; s++) {
      const q = sE[s * nE + e] * nL + sL[s * nL + l];
      if (q === p && s) f.push(s);
      if (clase[q] >= 0) continue;
      const eq = Math.floor(q / nL), lq = q % nL;
      let v = 0;
      while (sE[v * nE + eq] * nL + sL[v * nL + lq] !== p) v++; // (la inversa de s está entre ellas)
      clase[q] = reps.length * nS + v;
    }
    reps.push(p);
    fijas.push(f);
  }
  /** giros de (T, C): movR[m * nR + x] (por filas de giro: así las tablas se hacen con lecturas seguidas) */
  const movR = new Uint16Array(nR * nM);
  for (let m = 0, i = 0; m < nM; m++) for (let t = 0; t < nT; t++) for (let k = 0; k < nC; k++, i++) movR[i] = c[2].tabla[t * nM + m] * nC + c[3].tabla[k * nM + m];
  const comun = { nL, nC, nM, nS, movE: Uint16Array.from(c[0].tabla), movL: Uint16Array.from(c[1].tabla), clase, reps, fijas };
  return { ...comun, nR, movR, simR, conT: { ...comun, nR: nT, movR: porGiros(c[2], nM), simR: sT }, conC: { ...comun, nR: nC, movR: porGiros(c[3], nM), simR: sC } };
}
/** @typedef {Omit<ReturnType<typeof reducir>, 'conT' | 'conC'>} Reducida (conT, conC: lo mismo con solo una de las dos órbitas) */

/**
 * Distancia exacta al resuelto de todos los estados de una fase reducida: prof[clase * nR + (T, C)] (-1 = no se alcanza).
 * @param {Reducida} R
 */
function distancias(R) {
  const { nL, nR, nM, nS, movE, movL, movR, simR, clase, reps, fijas } = R;
  const prof = new Int8Array(reps.length * nR).fill(-1);
  /** cuántos de cada clase se han alcanzado en la última capa y en la que se está haciendo */
  let ultima = new Int32Array(reps.length), actual = new Int32Array(reps.length);
  const lista = new Uint16Array(nR);
  let total = 1, d = 0;
  prof[0] = 0;
  ultima[0] = 1;
  for (const s of fijas[0]) if (prof[simR[s * nR]] < 0) { prof[simR[s * nR]] = 0; ultima[0]++; total++; }
  for (let nuevos = 1; nuevos; d++) {
    nuevos = 0;
    if (total * 2 > prof.length) {
      // más de la mitad hechos: al revés, los que faltan buscan un vecino de la última capa (y dejan de buscar)
      for (let c = 0; c < reps.length; c++) {
        const e = Math.floor(reps[c] / nL), l = reps[c] % nL, base = c * nR;
        let n = 0;
        for (let x = 0; x < nR; x++) if (prof[base + x] < 0) lista[n++] = x;
        for (let m = 0; m < nM && n; m++) {
          const y = clase[movE[e * nM + m] * nL + movL[l * nM + m]];
          const s = y % nS, base2 = ((y - s) / nS) * nR, mR = m * nR, sR = s * nR;
          let k = 0;
          for (let q = 0; q < n; q++) {
            const x = lista[q];
            if (prof[base2 + simR[sR + movR[mR + x]]] === d) { prof[base + x] = d + 1; nuevos++; } else lista[k++] = x;
          }
          n = k;
        }
      }
      total += nuevos;
      continue;
    }
    for (let c = 0; c < reps.length; c++) {
      if (!ultima[c]) continue;
      const e = Math.floor(reps[c] / nL), l = reps[c] % nL, base = c * nR;
      let n = 0;
      for (let x = 0; n < ultima[c]; x++) if (prof[base + x] === d) lista[n++] = x;
      for (let m = 0; m < nM; m++) {
        const y = clase[movE[e * nM + m] * nL + movL[l * nM + m]];
        const s = y % nS, c2 = (y - s) / nS, base2 = c2 * nR, f = fijas[c2], mR = m * nR, sR = s * nR;
        let k = 0;
        for (let q = 0; q < n; q++) {
          const z = simR[sR + movR[mR + lista[q]]];
          if (prof[base2 + z] >= 0) continue;
          prof[base2 + z] = d + 1;
          k++;
          for (let i = 0; i < f.length; i++) {
            const w = base2 + simR[f[i] * nR + z];
            if (prof[w] < 0) { prof[w] = d + 1; k++; }
          }
        }
        actual[c2] += k;
        nuevos += k;
      }
    }
    total += nuevos;
    [ultima, actual] = [actual, ultima.fill(0)];
  }
  return { prof, alcanzables: total, profMax: d - 1 };
}

/**
 * Estados de la fase 1 a ≤ hondo giros de H: tabla de dispersión con (clave + 1) * 16 + distancia (0 = libre).
 * @param {Reducida} R @param {number} hondo @param {number} bits
 */
function cercanos(R, hondo, bits) {
  const { nL, nR, nM, nS, movE, movL, movR, simR, clase, reps, fijas } = R;
  const mascara = (1 << bits) - 1;
  const tabla = new Int32Array(1 << bits);
  let cuantos = 0;
  /** @param {number} k @param {number} d @returns {boolean} si es nueva */
  const poner = (k, d) => {
    let i = Math.imul(k, 0x9E3779B1) >>> (32 - bits);
    for (; tabla[i]; i = (i + 1) & mascara) if (tabla[i] >> 4 === k + 1) return false;
    if (++cuantos > mascara * 0.9) throw new Error('Cuboide 3x3x4: tabla de la fase 1 pequeña');
    tabla[i] = (k + 1) * 16 + d;
    return true;
  };
  poner(0, 0);
  let capa = [0];
  const porCapa = [1];
  for (let d = 1; d <= hondo; d++) {
    /** @type {number[]} */
    const sig = [];
    for (const k of capa) {
      const x = k % nR, p = reps[(k - x) / nR], e = Math.floor(p / nL), l = p % nL;
      for (let m = 0; m < nM; m++) {
        const y = clase[movE[e * nM + m] * nL + movL[l * nM + m]];
        const s = y % nS, c2 = (y - s) / nS, z = simR[s * nR + movR[m * nR + x]];
        if (!poner(c2 * nR + z, d)) continue;
        sig.push(c2 * nR + z);
        for (const f of fijas[c2]) if (poner(c2 * nR + simR[f * nR + z], d)) sig.push(c2 * nR + simR[f * nR + z]);
      }
    }
    capa = sig;
    porCapa.push(sig.length);
  }
  return { tabla, bits, porCapa };
}

/**
 * Lo justo para leer la coordenada de la fase 2 tras los giros de la fase 1. Las medias vueltas no mezclan dos
 * cuartetos de cada órbita, así que basta seguir el sitio de las 4 piezas de cada uno (8·7·6·5 = 1680 casos).
 * @param {OrbitaFases} o @param {number} nM @param {number[]} medias @param {(c: Uint8Array) => number} codigo2
 */
function cuartetos(o, nM, medias, codigo2) {
  const grupo = [0];
  for (const h of grupo) for (const m of medias) if (!grupo.includes(o.mov[m][h])) grupo.push(o.mov[m][h]);
  if (grupo.length !== 4) throw new Error('Cuboide 3x3x4: cuartetos no previstos');
  const listas = [grupo, [0, 1, 2, 3, 4, 5, 6, 7].filter((h) => !grupo.includes(h))];
  // números de los 1680 casos (los mismos para los dos cuartetos)
  const indice = new Int16Array(4096).fill(-1);
  /** @type {number[][]} */
  const casos = [];
  for (let k = 0; k < 4096; k++) {
    const c = [k >> 9, (k >> 6) & 7, (k >> 3) & 7, k & 7];
    if (new Set(c).size === 4) { indice[k] = casos.length; casos.push(c); }
  }
  /** @param {ArrayLike<number>} c */
  const numero = (c) => indice[c[0] * 512 + c[1] * 64 + c[2] * 8 + c[3]];
  const tabla = new Uint16Array(casos.length * nM);
  casos.forEach((c, x) => { for (let m = 0; m < nM; m++) tabla[x * nM + m] = numero(c.map((h) => o.mov[m][h])); });
  // en H cada cuarteto está en sus propios huecos: 24 casos de cada uno
  const propios = listas.map((l) => casos.map((_, x) => x).filter((x) => casos[x].every((h) => l.includes(h))));
  const local = listas.map((_, q) => { const r = new Int16Array(casos.length).fill(-1); propios[q].forEach((x, i) => { r[x] = i; }); return r; });
  const fase2 = new Int16Array(24 * 24), c = new Uint8Array(8);
  propios[0].forEach((x, i) => propios[1].forEach((y, j) => {
    for (let k = 0; k < 4; k++) { c[listas[0][k]] = casos[x][k]; c[listas[1][k]] = casos[y][k]; }
    fase2[i * 24 + j] = codigo2(c);
  }));
  return { tabla, local, fase2, codificar: (/** @type {Uint8Array} */ conf) => listas.map((l) => numero(l.map((j) => conf[j]))) };
}

/**
 * Solver del 3x3x4 (interfaz SolverCuboide de cuboide.js).
 * @param {any} G geometría @param {any} Gr grupo
 * @param {{ nodosMax?: number, hondo?: number, bits?: number }} [conf]
 */
export function crearSolver3x3x4(G, Gr, conf = {}) {
  const { nodosMax = NODOS_MAX, hondo = HONDO, bits = BITS_CERCA } = conf;
  /** @type {string[]} */
  const movs = G.busqueda;
  const nM = movs.length;
  const dato = movs.map((m) => G.movimientos[m]);
  const medias = movs.map((_, i) => i).filter((i) => dato[i].vueltas === 2);
  // giros permitidos tras cada uno (mismo eje: en orden creciente de capa); los que no son medias vueltas, aparte
  const tras = Array.from({ length: nM + 1 }, (_, u) => movs.map((_x, m) => m).filter((m) => u === nM || dato[u].eje !== dato[m].eje || dato[u].j < dato[m].j));
  const orden = tras.map((l) => Int32Array.from(l));
  const ordenFinal = tras.map((l) => Int32Array.from(l.filter((m) => dato[m].vueltas !== 2)));

  function construir() {
    const T = [Date.now()];
    const todas = orbitasFases(G, Gr, movs);
    const orbitas = CLASES.map((k) => /** @type {OrbitaFases} */ (todas.find((o) => o.clase === k)));
    /** intercambios de los centros iguales, como reetiquetados @type {Uint8Array[][]} */
    const iguales = orbitas.map((o) => Gr.iguales.filter((/** @type {number[]} */ l) => o.local.has(l[0])).map((/** @type {number[]} */ l) => {
      const g = Uint8Array.from({ length: 8 }, (_, i) => i), [a, b] = l.map((j) => /** @type {number} */ (o.local.get(j)));
      g[a] = b; g[b] = a;
      return g;
    }));
    const indices = movs.map((_, i) => i);
    const sims = orbitas.map((o) => simetriasDe(G, o));
    const c1 = orbitas.map((o, k) => crearCoordenada(o, indices, [...medias.map((m) => o.mov[m]), ...iguales[k]]));
    const c2 = orbitas.map((o, k) => crearCoordenada(o, medias, iguales[k]));
    T.push(Date.now());
    const R1 = reducir(orbitas, c1, indices, sims, NS), R2 = reducir(orbitas, c2, medias, sims, 2 * NS);
    T.push(Date.now());
    const d2 = distancias(R2);
    T.push(Date.now());
    const d1T = distancias(R1.conT), d1C = distancias(R1.conC);
    T.push(Date.now());
    const cerca = cercanos(R1, hondo, bits);
    T.push(Date.now());
    const sueltas = orbitas.map((o, k) => cuartetos(o, nM, medias, c2[k].codificar));
    T.push(Date.now());
    return { orbitas, c1, c2, R1, R2, d2, d1T, d1C, cerca, sueltas, ms: Date.now() - T[0], tiempos: T.slice(1).map((x, i) => x - T[i]) };
  }
  /** @type {ReturnType<typeof construir> | null} */
  let D = null;
  const datos = () => (D ||= construir());

  /** Giros seguidos del mismo eje, reunidos (los de la misma capa se suman) y en orden de capa. @param {number[]} l @returns {number[]} */
  function reunir(l) {
    /** @type {number[]} */
    const r = [];
    for (let i = 0; i < l.length;) {
      let j = i;
      /** @type {Map<number, number>} capa -> cuartos de vuelta (en el sentido de su nombre) */
      const capas = new Map();
      for (; j < l.length && dato[l[j]].eje === dato[l[i]].eje; j++) capas.set(dato[l[j]].j, ((capas.get(dato[l[j]].j) || 0) + dato[l[j]].vueltas) % 4);
      for (const [capa, v] of [...capas].sort((x, y) => x[0] - y[0])) if (v) r.push(dato.findIndex((x) => x.eje === dato[l[i]].eje && x.j === capa && x.vueltas === v));
      i = j;
    }
    return r.length < l.length ? reunir(r) : r;
  }

  /**
   * Solución de un estado del grupo dado por su imagen de pegatinas. Siempre encuentra una: el presupuesto solo
   * cuenta desde que hay una primera solución (la primera fase 1 ya da una, sin buscar la fase 2).
   * @param {Int16Array} img
   * @param {{ nodosMax?: number, alProgreso?: (fraccion: number) => void }} [op]
   * @returns {{ movimientos: string[], nodos: number, completo: boolean, fase1: number, candidatas: number } | null}
   *   completo: se agotaron todas las posibilidades (la solución es óptima); fase1: giros de la fase 1;
   *   candidatas: fases 1 distintas que se han puntuado
   */
  function resolverImg(img, op = {}) {
    const { orbitas, c1, R1, R2, d2, d1T, d1C, cerca, sueltas } = datos();
    const tope = op.nodosMax ?? nodosMax, avisar = op.alProgreso;
    const { nL, nC, nR, nS, movE, movL, movR, simR, clase } = R1;
    const nT = R1.conT.nR, profT = d1T.prof, profC = d1C.prof;
    const { tabla } = cerca, mascara = tabla.length - 1, corrida = 32 - bits;
    const MAX = 48;
    const vE = new Int32Array(MAX), vL = new Int32Array(MAX), vR = new Int32Array(MAX), camino = new Int32Array(MAX);
    /** cuartetos tras cada giro de la fase 1: 8 por nivel y final; valen los niveles ≤ hechos */
    const q = new Int32Array(MAX * 32);
    /** finales de la salida en curso @type {number[][]} */
    let finales = [];
    let hechos = 0, nodos = 0, candidatas = 0, parar = false, aviso = Math.ceil(tope / 50);
    /** @type {number[] | null} */
    let mejor = null;
    let largo = MAX, mejorFase1 = 0;

    /** ¿Se puede llegar a H en n giros? (Exacto si n ≤ hondo; si no, solo descarta.) @param {number} e @param {number} l @param {number} x @param {number} n */
    const alcanza = (e, l, x, n) => {
      const y = clase[e * nL + l], s = y % nS, c = (y - s) / nS, z = simR[s * nR + x];
      const zC = z % nC;
      if (profT[c * nT + (z - zC) / nC] > n || profC[c * nC + zC] > n) return false;
      if (n > hondo) return true;
      const k = c * nR + z + 1;
      for (let i = Math.imul(k - 1, 0x9E3779B1) >>> corrida; tabla[i]; i = (i + 1) & mascara) if (tabla[i] >> 4 === k) return (tabla[i] & 15) <= n;
      return false;
    };
    /** Fase 1 hecha (n giros en `camino`): se puntúa y, si mejora, se guarda con su fase 2. @param {number} n */
    const candidata = (n) => {
      const nQ = 8 * finales.length;
      for (; hechos < n; hechos++) {
        const m = camino[hechos], b = hechos * 32;
        for (let k = 0; k < nQ; k++) q[b + 32 + k] = sueltas[(k & 7) >> 1].tabla[q[b + k] * nM + m];
      }
      for (let f = 0; f < finales.length; f++) puntuar(n, n * 32 + 8 * f, finales[f]);
    };
    /** Coordenada de la fase 2 de la órbita k. @param {number} b @param {number} k */
    const coord2 = (b, k) => { const o = sueltas[k]; return o.fase2[o.local[0][q[b + 2 * k]] * 24 + o.local[1][q[b + 2 * k + 1]]]; };
    /** Giros que faltan con medias vueltas. @param {number} e @param {number} l @param {number} r */
    const distancia = (e, l, r) => {
      const y = R2.clase[e * R2.nL + l], s = y % R2.nS;
      return d2.prof[((y - s) / R2.nS) * R2.nR + R2.simR[s * R2.nR + r]];
    };
    /** @param {number} n @param {number} b dónde están los cuartetos en q @param {number[]} final */
    const puntuar = (n, b, final) => {
      candidatas++;
      let e = coord2(b, 0), l = coord2(b, 1), r = coord2(b, 2) * R2.nC + coord2(b, 3);
      let d = distancia(e, l, r);
      if (n + d + final.length >= largo) return;
      const sol = [...camino.subarray(0, n)];
      while (d > 0) {
        let i = 0;
        for (; i < R2.nM; i++) {
          const e2 = R2.movE[e * R2.nM + i], l2 = R2.movL[l * R2.nM + i], r2 = R2.movR[i * R2.nR + r];
          if (distancia(e2, l2, r2) !== d - 1) continue;
          e = e2; l = l2; r = r2;
          break;
        }
        if (i === R2.nM) throw new Error('Cuboide 3x3x4: tabla de la fase 2 incoherente');
        sol.push(medias[i]);
        d--;
      }
      mejor = reunir([...sol, ...final]);
      largo = mejor.length;
      mejorFase1 = n;
    };
    let coste = 0;
    /** Fases 1 de exactamente `limite` giros. @param {number} g giros hechos @param {number} limite @param {number} u el último */
    const fase1 = (g, limite, u) => {
      const quedan = limite - g - 1;
      const lista = quedan ? orden[u] : ordenFinal[u]; // (si acabara en media vuelta, sería otra más corta y su fase 2)
      const e = vE[g] * nM, l = vL[g] * nM, x = vR[g];
      for (let i = 0; i < lista.length; i++) {
        const m = lista[i];
        if (++nodos >= aviso) {
          aviso = nodos + Math.ceil(tope / 50);
          siCancelada();
          if (avisar) avisar(Math.min(1, nodos / tope));
          if (nodos >= tope && mejor) parar = true;
        }
        if (parar) return;
        const e2 = movE[e + m], l2 = movL[l + m], x2 = movR[m * nR + x];
        if (!alcanza(e2, l2, x2, quedan)) continue;
        camino[g] = m;
        if (hechos > g) hechos = g;
        if (!quedan) { candidata(limite); continue; }
        vE[g + 1] = e2; vL[g + 1] = l2; vR[g + 1] = x2;
        fase1(g + 1, limite, m);
        if (limite + coste >= largo) return;
      }
    };

    // La meta es el puzzle resuelto sujetado de cualquiera de las 4 formas (giros alrededor de U-D); la tabla de la
    // fase 2 ya cuenta con la media vuelta, así que bastan dos: tal cual y con un cuarto de vuelta (metas).
    // Además, la solución puede acabar en un cuarto de vuelta de U o de D (FINALES): son otras salidas,
    // con otra distancia a H. Si p es ese final y p·g se resuelve con w, g se resuelve con w y luego p. Solo U y D:
    // no mueven los centros laterales, así que da igual cuál de los dos iguales está en cada sitio.
    const salidas = metas().flatMap((r) => FINALES.map((grupo) => {
      const lista = grupo.map((p) => p.map((m) => movs.indexOf(m)));
      const dis = lista.map((p) => {
        const g = p.reduce((x, m) => Gr.producto(Gr.imgs[movs[m]], x), Gr.producto(permInversa(r), img));
        return orbitas.map((o) => disposicionDe(G, o, g));
      });
      // (los finales de un grupo se diferencian en medias vueltas: la misma fase 1)
      const [e, l, t, c] = dis[0].map((x, k) => c1[k].codificar(x));
      return { e, l, x: t * R1.nC + c, coste: grupo[0].length, finales: lista, cuartetos: dis.flatMap((d) => d.flatMap((x, k) => sueltas[k].codificar(x))) };
    }));
    for (let total = 0; total < largo && !parar; total++) for (const s of salidas) {
      const lim = total - s.coste;
      if (total >= largo || parar || lim < 0 || !alcanza(s.e, s.l, s.x, lim)) continue;
      vE[0] = s.e; vL[0] = s.l; vR[0] = s.x;
      q.set(s.cuartetos);
      finales = s.finales;
      coste = s.coste;
      hechos = 0;
      if (lim) fase1(0, lim, nM); else candidata(0);
    }
    if (!mejor) return null;
    return { movimientos: /** @type {number[]} */ (mejor).map((m) => movs[m]), nodos, completo: !parar, fase1: mejorFase1, candidatas };
  }

  /** Las rotaciones que hacen falta como meta: una de cada pareja que se diferencia en una media vuelta. @returns {Int16Array[]} */
  function metas() {
    const o = datos().orbitas, id = Gr.rotVisibles;
    /** a qué hueco va el primero de las esquinas y las aristas @param {Int16Array} r */
    const esquina = (r) => disposicionDe(G, o[0], r)[0];
    const y2 = simetriasDe(G, o[0])[3];
    /** @type {Int16Array[]} */
    const r = [];
    for (const x of id) if (!r.some((z) => esquina(z) === esquina(x) || y2[esquina(z)] === esquina(x))) r.push(x);
    return r;
  }

  return {
    datos, resolverImg,
    inicializar() {
      if (D) return { ms: D.ms, yaEstaba: true };
      return { ms: datos().ms };
    },
    estaInicializado: () => !!D,
    /** Estado uniforme del grupo (imagen de pegatinas), con la cadena de Schreier–Sims. @param {() => number} rng @returns {Int16Array} */
    imgAleatoria: (rng) => Gr.cadena.aleatorio(rng),
  };
}

export default crearCuboide(3, 3, 4, {
  id: '3x3x4',
  nombre: '3x3x4',
  costeScramble: 500,
  progresoResolver: true,
  descripcion: 'Solución corta (no siempre la óptima) en dos fases, con giros de las cuatro capas horizontales U, 2U, 2D y D y laterales de media vuelta (cada giro cuenta 1).',
  crearSolver: crearSolver3x3x4,
});
