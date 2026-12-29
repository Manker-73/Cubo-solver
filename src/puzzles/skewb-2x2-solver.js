// @ts-check
// Skewb 2x2 (SuperZ): solver (docs/decisiones/otros.md).
//
// Cada cara tiene cuatro cuartos y en cada cuarto hay una pegatina de esquina y un triángulo de centro. Un giro de cara lleva los
// cuartos enteros; un giro de esquina solo separa seis triángulos de su pegatina (dos ciclos de tres). Así que resolver es
// juntar cada triángulo con una pegatina de su color y, con los 24 juntos, queda un 2x2, que tiene su tabla exacta.
//
// Las dos cosas se hacen a la vez con una búsqueda en haz por número de giros: un paso son de cero a tres giros de cara y uno de
// esquina (3.080 maneras) y se guardan los estados con más cuartos juntos. Cada vez que se juntan los 24 se suma lo que falta
// del 2x2, y gana la suma más corta, no el primero que llega. La DBL no se mueve: solo se giran U, R, F, URF, UFL, UBR y DFR (los
// demás son estos con el puzzle entero girado). Todo el trabajo está limitado en nodos: no depende de la máquina.

import { siCancelada } from '../core/cancelacion.js';
import { crearBusquedaCorta } from '../core/busqueda-corta.js';
import { componer, identidad } from '../core/perm.js';
import { ejeDe, geo, invertirMovimiento, permDe } from './skewb-2x2-geo.js';
import { codificarEsquinas, crearTablas as crearTablas2x2 } from './time-machine-solver.js';

/** @import { EstadoPegatinas, Movimiento } from '../core/tipos.js' */

const GIROS_CARA = ['U', 'U2', "U'", 'R', 'R2', "R'", 'F', 'F2', "F'"]; // (el orden de la tabla del 2x2)
const GIROS_ESQUINA = ['URF', 'UFL', 'UBR', 'DFR'].flatMap((e) => [e, e + "'"]);
/** Los giros que dejan quieta la DBL. */
export const GIROS = [...GIROS_CARA, ...GIROS_ESQUINA];

/**
 * Trabajo: anchura del haz (estados que se abren por cada número de giros) al resolver y al mezclar, giros de cara por paso
 * y giros como mucho. A RADIO + ALCANCE giros o menos del resuelto, la solución es la más corta.
 */
export const PRESUPUESTO = { ancho: 400, anchoScramble: 120, caras: 3, maxGiros: 40 };
export const RADIO = 4, ALCANCE = 3;

/**
 * Los pasos: hasta tres giros de cara y uno de esquina. perm: la del paso entero; de/a: los seis triángulos que se separan
 * (el que acaba junto a la pegatina de[k] es el que estaba en a[k]).
 * @typedef {{ n: number, movs: Movimiento[][], largo: Uint8Array, perm: Uint8Array, de: Uint8Array, a: Uint8Array, eje: string[], cortos: number }} Pasos
 */
/** @returns {Pasos} */
function crearPasos() {
  /** @type {Array<{ movs: Movimiento[], P: number[] }>} */
  const previos = [{ movs: [], P: identidad(48) }];
  const vistos = new Set([previos[0].P.join()]);
  for (let i = 0; i < previos.length; i++) {
    const { movs, P } = previos[i];
    if (movs.length === PRESUPUESTO.caras) continue;
    for (const m of GIROS_CARA) {
      const Q = componer(P, permDe(m)), k = Q.join();
      if (!vistos.has(k)) { vistos.add(k); previos.push({ movs: [...movs, m], P: Q }); }
    }
  }
  const lista = previos.flatMap(({ movs, P }) => GIROS_ESQUINA.map((m) => ({ movs: [...movs, m], P: componer(P, permDe(m)) }))); // (de menos a más giros)
  const n = lista.length, perm = new Uint8Array(n * 48), de = new Uint8Array(n * 6), a = new Uint8Array(n * 6);
  lista.forEach(({ P }, x) => {
    perm.set(P, x * 48);
    let k = x * 6;
    for (let q = 0; q < 24; q++) if (P[q + 24] !== P[q] + 24) { de[k] = P[q]; a[k++] = P[q + 24] - 24; }
    if (k !== x * 6 + 6) throw new Error('Skewb 2x2: un giro de esquina separa seis triángulos');
  });
  return { n, movs: lista.map((x) => x.movs), largo: Uint8Array.from(lista, (x) => x.movs.length), perm, de, a, eje: lista.map((x) => (x.movs.length === 1 ? ejeDe(x.movs[0]) : '')), cortos: lista.filter((x) => x.movs.length <= 2).length };
}

/** @type {{ pasos: Pasos, dos: ReturnType<typeof crearTablas2x2>, corta: ReturnType<typeof crearBusquedaCorta> } | null} */
let tablas = null;
export const tablasListas = () => tablas !== null;
export function crearTablas() {
  if (tablas) return tablas;
  const corta = crearBusquedaCorta({ resuelto: geo.resuelto, giros: GIROS.map((m) => ({ nombre: m, perm: permDe(m), eje: ejeDe(m), inverso: invertirMovimiento(m) })), radio: RADIO, alcance: ALCANCE });
  corta.tam(); // (construye su tabla)
  return (tablas = { pasos: crearPasos(), dos: crearTablas2x2(), corta });
}

/** Un nivel del haz: los estados a g giros, con de dónde vienen. @param {number} ancho */
const crearNivel = (ancho) => ({ n: 0, est: new Uint8Array(ancho * 48), juntos: new Uint8Array(ancho), nivel: new Uint8Array(ancho), padre: new Int32Array(ancho), paso: new Int16Array(ancho) });
/** @typedef {ReturnType<typeof crearNivel>} Nivel */

/**
 * @param {EstadoPegatinas} e con la DBL en su sitio @param {number} ancho @param {(f: number) => void} [alProgreso]
 * @returns {Movimiento[] | null} null si no llega en maxGiros
 */
function buscarHaz(e, ancho, alProgreso) {
  const { pasos, dos } = crearTablas(), { n: nPasos, perm, de, a, largo } = pasos;
  const { maxGiros, caras } = PRESUPUESTO, tope = ancho * 8;
  /** @type {Array<Nivel | null>} */
  const niveles = [];
  /** Candidatos de cada nivel por cuartos juntos: parejas (nivel del padre, padre·pasos + paso). @type {Array<number[][] | null>} */
  const candidatos = Array.from({ length: maxGiros + caras + 2 }, () => Array.from({ length: 25 }, () => []));
  /** Con menos cuartos juntos que esto, un candidato ya no entra. */
  const minimo = new Uint8Array(candidatos.length), cuantos = new Int32Array(candidatos.length);
  // dónde hay un triángulo del color de cada pegatina de esquina (un bit por cuarto)
  const iguales = new Int32Array(24), porColor = new Int32Array(6);
  const mirar = (/** @type {Uint8Array} */ s, /** @type {number} */ b) => {
    porColor.fill(0);
    for (let q = 0; q < 24; q++) porColor[s[b + 24 + q]] |= 1 << q;
    for (let q = 0; q < 24; q++) iguales[q] = porColor[s[b + q]];
  };
  /** Cuántos cuartos más junta el paso x. @param {number} x */
  const gana = (x) => {
    let v = 0;
    for (let k = x * 6, f = k + 6; k < f; k++) { const g = iguales[de[k]]; v += ((g >> a[k]) & 1) - ((g >> de[k]) & 1); }
    return v;
  };
  const tmp = new Uint8Array(48);
  const aplicarPaso = (/** @type {Nivel} */ N, /** @type {number} */ i, /** @type {number} */ x, /** @type {Uint8Array} */ destino, /** @type {number} */ z) => {
    const b = i * 48, c = x * 48;
    for (let q = 0; q < 48; q++) destino[z + q] = N.est[b + perm[c + q]];
  };
  /** Desempate: lo que junta el mejor paso corto que sale de ahí, y cuántos hay así. */
  const promesa = (/** @type {Nivel} */ N, /** @type {number} */ i, /** @type {number} */ x) => {
    aplicarPaso(N, i, x, tmp, 0);
    mirar(tmp, 0);
    let mejor = 0, veces = 0;
    for (let y = 0; y < pasos.cortos; y++) { const v = gana(y); if (v > mejor) { mejor = v; veces = 1; } else if (v === mejor) veces++; }
    return mejor * 4 + Math.min(3, veces >> 1);
  };

  let mejor = maxGiros + 1;
  /** @type {{ g: number, i: number, p: number, o: number } | null} */
  let final = null;
  /** Con los 24 cuartos juntos: lo que falta es un 2x2 (si el giro total de las esquinas es cero). */
  const mirarFinal = (/** @type {Nivel} */ N, /** @type {number} */ i, /** @type {number} */ g) => {
    const c = codificarEsquinas(/** @type {EstadoPegatinas} */ (Array.from(N.est.subarray(i * 48, i * 48 + 24))));
    if (c.giroTotal !== 0) return;
    const d = dos.dist[c.p * 729 + c.o];
    if (g + d < mejor) { mejor = g + d; final = { g, i, p: c.p, o: c.o }; }
  };

  const inicial = crearNivel(1);
  inicial.est.set(e);
  inicial.n = 1;
  inicial.paso[0] = -1;
  for (let q = 0; q < 24; q++) if (e[q] === e[q + 24]) inicial.juntos[0]++;
  niveles[0] = inicial;
  if (inicial.juntos[0] === 24) mirarFinal(inicial, 0, 0);

  for (let g = 0; g < mejor && g <= maxGiros; g++) {
    if (g > 0) {
      const N = crearNivel(ancho), cajas = /** @type {number[][]} */ (candidatos[g]), vistos = new Set();
      for (let j = 24; j >= 0 && N.n < ancho; j--) {
        let l = cajas[j];
        if (j < 24 && l.length / 2 > ancho - N.n) {
          // no caben todos: primero los que más prometen
          /** @type {number[][]} */
          const orden = Array.from({ length: 28 }, () => []);
          for (let y = 0; y < l.length; y += 2) {
            const i = Math.floor(l[y + 1] / nPasos);
            orden[promesa(/** @type {Nivel} */ (niveles[l[y]]), i, l[y + 1] - i * nPasos)].push(l[y], l[y + 1]);
          }
          l = orden.reverse().flat();
          siCancelada();
        }
        for (let y = 0; y < l.length && N.n < ancho; y += 2) {
          const i = Math.floor(l[y + 1] / nPasos), x = l[y + 1] - i * nPasos, z = N.n * 48;
          aplicarPaso(/** @type {Nivel} */ (niveles[l[y]]), i, x, N.est, z);
          let h1 = 17, h2 = 99;
          for (let q = 0; q < 24; q++) { const c = N.est[z + q] * 6 + N.est[z + 24 + q]; h1 = Math.imul(h1 ^ c, 0x9e3779b1); h1 ^= h1 >>> 15; h2 = Math.imul(h2 + c, 0x85ebca6b); h2 ^= h2 >>> 13; }
          const huella = (h1 >>> 0) * 2097152 + (h2 >>> 11);
          if (vistos.has(huella)) continue;
          vistos.add(huella);
          N.juntos[N.n] = j; N.nivel[N.n] = l[y]; N.padre[N.n] = i; N.paso[N.n] = x;
          if (j === 24) mirarFinal(N, N.n, g);
          N.n++;
        }
      }
      niveles[g] = N;
      candidatos[g] = null;
    }
    const N = /** @type {Nivel} */ (niveles[g]);
    for (let i = 0; i < N.n; i++) {
      if (!(i & 15)) siCancelada();
      mirar(N.est, i * 48);
      const base = N.juntos[i], ejeAnterior = N.paso[i] >= 0 ? ejeDe(/** @type {Movimiento} */ (pasos.movs[N.paso[i]].at(-1))) : ' ';
      for (let x = 0; x < nPasos; x++) {
        const v = base + gana(x), h = g + largo[x];
        if (v < minimo[h] || h >= mejor || (largo[x] === 1 && pasos.eje[x] === ejeAnterior)) continue;
        const cajas = /** @type {number[][]} */ (candidatos[h]);
        if (cajas[v].length >= tope) continue;
        cajas[v].push(g, i * nPasos + x);
        // al pasar de tres veces lo que cabe (hay repetidos), los que menos juntan dejan de entrar
        if (++cuantos[h] > ancho * 3) while (cuantos[h] - cajas[minimo[h]].length / 2 > ancho * 3) { cuantos[h] -= cajas[minimo[h]].length / 2; cajas[minimo[h]++] = []; }
      }
    }
    if (alProgreso) alProgreso(Math.min(0.97, (g + 1) / 24));
  }
  if (!final) return null;

  /** @type {Movimiento[][]} */
  const partes = [];
  let { g, i, p, o } = /** @type {{ g: number, i: number, p: number, o: number }} */ (final);
  while (g > 0) { const N = /** @type {Nivel} */ (niveles[g]); partes.unshift(pasos.movs[N.paso[i]]); [g, i] = [N.nivel[i], N.padre[i]]; }
  const movs = partes.flat();
  for (let d = dos.dist[p * 729 + o]; d > 0; d--) {
    const m = GIROS_CARA.findIndex((_, k) => dos.dist[dos.perm[p * 9 + k] * 729 + dos.ori[o * 9 + k]] === d - 1);
    movs.push(GIROS_CARA[m]);
    [p, o] = [dos.perm[p * 9 + m], dos.ori[o * 9 + m]];
  }
  return movs;
}

/** La solución más corta si está a RADIO + ALCANCE giros o menos; si no, null. @param {EstadoPegatinas} e */
export const buscarCerca = (e) => crearTablas().corta.resolver(e);

/**
 * @param {EstadoPegatinas} e válido y con la DBL en su sitio @param {{ ancho?: number, alProgreso?: (f: number) => void }} [op]
 * @returns {Movimiento[]}
 */
export function resolverEstado(e, op = {}) {
  const cerca = buscarCerca(e);
  if (cerca) return cerca;
  // (con la anchura normal llega siempre en los tests; si no, más ancho)
  for (let ancho = op.ancho ?? PRESUPUESTO.ancho, k = 0; k < 4; k++, ancho *= 3) {
    const movs = buscarHaz(e, ancho, op.alProgreso);
    if (movs) return movs;
  }
  throw new Error('Skewb 2x2: no se encontró solución (esto no debería pasar).');
}
