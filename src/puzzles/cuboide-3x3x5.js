// @ts-check
// Cuboide 3x3x5: 5 capas horizontales a 90° y laterales solo de media vuelta (la versión que NO cambia de forma).
//
// Solver de dos fases como el de cuboide-fases.js (1: llegar al subgrupo H de las medias vueltas; 2: resolver con
// medias vueltas), con sus coordenadas pero con las tablas y la búsqueda hechas para este puzzle:
//  - Fase 1: una sola tabla de distancias, la de (esquinas, aristas laterales, aristas de las tapas): 420 · 420 · 70
//    clases. Cabe en 1,9 MB porque se guarda una clase de esquinas por familia de las 16 simetrías del prisma (8
//    rotaciones y sus espejos). Y sirve dos veces, por la simetría entre capas: girar U y D mueve las esquinas y las
//    aristas de las tapas como girar 2U y 2D mueve las aristas laterales y los centros laterales (y los giros
//    laterales mueven igual a unas y a otras), así que también da la distancia de (aristas laterales, esquinas,
//    centros laterales).
//  - Fase 2: (aristas laterales, centros laterales, aristas de las tapas) y (esquinas, aristas de las tapas, aristas
//    del medio).
//  - Mientras no hay solución, solo se prueban fases 2 cortas (MAX_FASE2): una fase 2 larga gasta más nodos que
//    encontrar otra fase 1 con mejor final.
// Paridades: las que ligan unas órbitas con otras dentro de H se cumplen solas en cuanto cada órbita está en H (con
// la elección de centros iguales que toque): una fase 1 acabada siempre está en H (tests/cuboide-3x3x5.test.mjs).
//
// Presupuesto en NODOS (giros probados). Las soluciones son cortas pero no óptimas.

import { crearCuboide } from './cuboide.js';
import { crearCoordenada } from './cuboide-fases.js';
import { siCancelada } from '../core/cancelacion.js';

/**
 * @typedef {{ clase: string, piezas: number[], huecos: number[], local: Map<number, number>, mov: Uint8Array[], donde: number[][] }} Orbita
 *   donde: lugar de cada hueco, (x, y, z) con -1, 0 o 1 en cada eje (y = -1 abajo, 1 arriba)
 */

/** Presupuesto normal: con él la solución mide 22,4 giros de media (1.200 estados); con la mitad o el doble, unos 0,2 más o menos. */
const NODOS = 2_000_000;
/** Giros de la fase 2 que se prueban mientras no hay ninguna solución. */
const MAX_FASE2 = 10;
/** Tope de giros de una fase (muy por encima de lo que hace falta). */
const MAX = 40;

/**
 * Tabla de distancias al 0 en el producto de dos coordenadas dadas por sus tablas de giros (-1 = no se alcanza).
 * @param {Int32Array} ta @param {Int32Array} tb @param {number} nM
 */
function tablaDistancias(ta, tb, nM) {
  const nb = tb.length / nM, total = (ta.length / nM) * nb;
  const prof = new Int8Array(total).fill(-1), cola = new Int32Array(total);
  prof[0] = 0;
  let fin = 1;
  for (let q = 0; q < fin; q++) {
    const x = cola[q], b = x % nb, a = ((x - b) / nb) * nM, bb = b * nM, d = prof[x] + 1;
    for (let m = 0; m < nM; m++) {
      const y = ta[a + m] * nb + tb[bb + m];
      if (prof[y] < 0) { prof[y] = d; cola[fin++] = y; }
    }
  }
  return prof;
}

/** Tabla de giros de la pareja de coordenadas (a, b). @param {Int32Array} ta @param {Int32Array} tb @param {number} nM */
function pareja(ta, tb, nM) {
  const na = ta.length / nM, nb = tb.length / nM;
  const r = new Int32Array(na * nb * nM);
  let w = 0;
  for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) for (let m = 0; m < nM; m++) r[w++] = ta[a * nM + m] * nb + tb[b * nM + m];
  return r;
}

/**
 * @param {any} G geometría (crearGeoCuboide) @param {any} Gr grupo (crearGrupoCuboide)
 * @param {{ nodosMax?: number }} [conf]
 */
export function crearSolver335(G, Gr, conf = {}) {
  const { nodosMax = NODOS } = conf;
  /** @type {string[]} */
  const movs = G.busqueda;
  const giros = movs.map((m) => G.movimientos[m]);
  const nM = movs.length;
  const todos = movs.map((_, i) => i);
  const medias = todos.filter((i) => giros[i].vueltas === 2);
  const nB = medias.length;
  const esMedia = Uint8Array.from(giros, (g) => (g.vueltas === 2 ? 1 : 0));
  // giros que pueden seguir a cada uno (los del mismo eje conmutan: solo en orden de capa); el último, sin giro anterior
  const permitido = (/** @type {number} */ u, /** @type {number} */ m) => giros[u].eje !== giros[m].eje || giros[u].j < giros[m].j;
  const orden1 = Array.from({ length: nM + 1 }, (_, u) => Int32Array.from(todos.filter((m) => u === nM || permitido(u, m))));
  const orden2 = Array.from({ length: nM + 1 }, (_, u) => Int32Array.from(medias.map((_x, b) => b).filter((b) => u === nM || permitido(u, medias[b]))));

  /** Huecos de una órbita en un orden común: el de sus parejas de la simetría entre capas (tapas <-> capas 2 y 4). @param {string} clase @returns {Orbita} */
  function orbita(clase) {
    const donde = (/** @type {number} */ h) => { const [i, j, k] = G.piezas[h].ijk; return [i - 1, Math.sign(j - 2), k - 1]; };
    const huecos = /** @type {number[]} */ ([]);
    G.piezas.forEach((/** @type {any} */ p, /** @type {number} */ h) => { if (p.clase === clase) huecos.push(h); });
    const clave = (/** @type {number} */ h) => donde(h).reduce((s, x) => s * 3 + x + 1, 0);
    huecos.sort((x, y) => clave(x) - clave(y));
    const local = new Map(huecos.map((h, k) => [h, k]));
    const mov = movs.map((m) => Uint8Array.from(huecos, (h) => /** @type {number} */ (local.get(G.piezaDePegatina[Gr.imgs[m][G.piezas[h].pegatinas[0]]]))));
    return { clase, piezas: huecos, huecos, local, mov, donde: huecos.map(donde) };
  }
  const disposicion = (/** @type {Orbita} */ o, /** @type {Int16Array} */ img) => Uint8Array.from(o.piezas, (j) => /** @type {number} */ (o.local.get(G.piezaDePegatina[img[G.piezas[j].pegatinas[0]]])));

  function construir() {
    const O = ['esquina', 'arista de las tapas', 'arista lateral', 'centro lateral', 'arista del medio'].map(orbita);
    const [E, T, L, C] = O;
    // intercambios de los centros iguales, como reetiquetados
    const cambios = O.map((o) => Gr.iguales.filter((/** @type {number[]} */ l) => o.local.has(l[0])).map((/** @type {number[]} */ l) => {
      const g = Uint8Array.from(o.piezas, (_, i) => i);
      const a = /** @type {number} */ (o.local.get(l[0])), b = /** @type {number} */ (o.local.get(l[1]));
      g[a] = b; g[b] = a;
      return g;
    }));
    // fase 1: esquinas y aristas laterales comparten coordenada; aristas de las tapas y centros laterales, también
    const cE = crearCoordenada(E, todos, medias.map((m) => E.mov[m]));
    const cT = crearCoordenada(T, todos, medias.map((m) => T.mov[m]));
    /** giro que hace con las capas 2 y 4 lo que m hace con las tapas (y al revés) */
    const espejoCapas = todos.map((m) => todos.find((x) => L.mov[x].every((v, i) => v === E.mov[m][i]) && C.mov[x].every((v, i) => v === T.mov[m][i]) && E.mov[x].every((v, i) => v === L.mov[m][i]) && T.mov[x].every((v, i) => v === C.mov[m][i])) ?? -1);
    if (espejoCapas.includes(-1)) throw new Error('Cuboide 3x3x5: sin simetría entre capas');
    const conEspejo = (/** @type {Int32Array} */ t) => t.map((_, i) => t[i - (i % nM) + espejoCapas[i % nM]]);
    const aE = cE.tabla, aT = cT.tabla, aL = conEspejo(aE), aC = conEspejo(aT);
    const nE = cE.tam, nT = cT.tam;

    // simetrías del prisma: (x, y, z) -> (±x, ±y, ±z) o (±z, ±y, ±x), sobre los huecos de una órbita
    /** @param {Orbita} o @param {import('./cuboide-fases.js').Coordenada} c */
    const conjugadas = (o, c) => {
      const sims = Array.from({ length: 16 }, (_, s) => o.donde.map(([x, y, z]) => {
        const [a, b] = s & 8 ? [z, x] : [x, z];
        const d = [s & 1 ? -a : a, s & 2 ? -y : y, s & 4 ? -b : b];
        return o.donde.findIndex((e) => e.every((v, i) => v === d[i]));
      }));
      /** @type {Uint8Array[]} */
      const rep = [];
      rep[0] = Uint8Array.from(o.piezas, (_, i) => i);
      const cola = [0];
      for (const x of cola) for (const m of todos) {
        const y = c.tabla[x * nM + m];
        if (!rep[y]) { rep[y] = Uint8Array.from(rep[x], (h) => o.mov[m][h]); cola.push(y); }
      }
      const r = new Int32Array(c.tam * 16);
      rep.forEach((conf, x) => sims.forEach((sg, s) => {
        const d = new Uint8Array(conf.length);
        conf.forEach((h, j) => { d[sg[j]] = sg[h]; });
        r[x * 16 + s] = c.codificar(d);
      }));
      return r;
    };
    const sE = conjugadas(E, cE), sT = conjugadas(T, cT);
    // familias de clases de esquinas: representante (el menor), simetría que lleva a él y las que lo dejan igual
    const familia = new Int32Array(nE), aRep = new Int32Array(nE);
    /** @type {number[]} */
    const reps = [];
    /** @type {number[][]} */
    const fijas = [];
    for (let e = 0; e < nE; e++) {
      let min = e, cual = 0;
      for (let s = 0; s < 16; s++) if (sE[e * 16 + s] < min) { min = sE[e * 16 + s]; cual = s; }
      if (min === e) { reps.push(e); fijas.push([...Array(16).keys()].filter((s) => s && sE[e * 16 + s] === e)); }
      familia[e] = min === e ? reps.length - 1 : familia[min];
      aRep[e] = cual;
    }
    // [familia de esquinas][aristas laterales][aristas de las tapas], desde el objetivo
    const p1 = new Int8Array(reps.length * nE * nT).fill(-1);
    const cola = new Int32Array(p1.length);
    let fin = 1;
    p1[0] = 0;
    for (let q = 0; q < fin; q++) {
      const x = cola[q], t = x % nT, r = (x - t) / nT, l = r % nE, e = reps[(r - l) / nE], d = p1[x] + 1;
      for (let m = 0; m < nM; m++) {
        const e1 = aE[e * nM + m], s = aRep[e1], f = familia[e1];
        const l1 = sE[aL[l * nM + m] * 16 + s], t1 = sT[aT[t * nM + m] * 16 + s];
        const y = (f * nE + l1) * nT + t1;
        if (p1[y] >= 0) continue;
        p1[y] = d; cola[fin++] = y;
        // (la misma posición vista con las simetrías que dejan igual a las esquinas)
        for (const z of fijas[f]) {
          const w = (f * nE + sE[l1 * 16 + z]) * nT + sT[t1 * 16 + z];
          if (p1[w] < 0) { p1[w] = d; cola[fin++] = w; }
        }
      }
    }

    // fase 2: disposiciones exactas (los centros iguales cuentan como el mismo)
    const c2 = O.map((o, i) => crearCoordenada(o, medias, cambios[i]));
    const [bE, bT, bL, bC, bM] = c2.map((c) => c.tabla);
    const p2a = tablaDistancias(pareja(bL, bC, nB), bT, nB); // [aristas laterales][centros][aristas de las tapas]
    const p2b = tablaDistancias(pareja(bE, bT, nB), bM, nB); // [esquinas][aristas de las tapas][aristas del medio]
    return { O, cE, cT, c2, aE, aT, aL, aC, nE, nT, p1, sE, sT, familia, aRep, bE, bT, bL, bC, bM, p2a, p2b, bytes: p1.length + p2a.length + p2b.length };
  }

  /** @type {ReturnType<typeof construir> | null} */
  let D = null;
  let msInit = 0;
  const datos = () => { inicializar(); return /** @type {ReturnType<typeof construir>} */ (D); };
  function inicializar() {
    if (D) return { ms: msInit, yaEstaba: true };
    const t0 = Date.now();
    D = construir();
    msInit = Date.now() - t0;
    return { ms: msInit };
  }

  /**
   * Solución de un estado del grupo dado por su imagen de pegatinas. El presupuesto solo limita
   * las mejoras: si se agota sin ninguna solución, sigue hasta la primera (null no debería darse nunca).
   * @param {Int16Array} img
   * @param {{ nodosMax?: number, alProgreso?: (fraccion: number) => void }} [op]
   * @returns {{ movimientos: string[], nodos: number, fase1: number } | null} fase1: cuántos giros son de la fase 1
   */
  function resolverImg(img, op = {}) {
    const { O, cE, cT, c2, aE, aT, aL, aC, nE, nT, p1, sE, sT, familia, aRep, bE, bT, bL, bC, bM, p2a, p2b } = datos();
    const n2T = c2[1].tam, n2C = c2[3].tam, n2M = c2[4].tam;
    const tope = op.nodosMax ?? nodosMax;
    const camino = new Int32Array(MAX), camino2 = new Int32Array(MAX);
    const inicio = O.map((o) => disposicion(o, img));
    const conf = O.map((o) => new Uint8Array(o.piezas.length));
    let nodos = 0, parar = false;
    /** @type {number[] | null} */
    let mejor = null;
    let mejorFase1 = 0;
    let aviso = tope / 50;
    /** Avisa del progreso y, si ya hay solución, para al agotar el presupuesto. */
    const vigilar = () => {
      if (nodos < aviso) return;
      aviso = nodos + tope / 50;
      siCancelada();
      if (op.alProgreso) op.alProgreso(Math.min(1, nodos / tope));
      if (nodos >= tope && mejor) parar = true;
    };

    /** ¿Faltan como mucho `r` giros, según las tablas de la fase 1? (e, t, l, c = clases de cada órbita) */
    const cabe1 = (/** @type {number} */ r, /** @type {number} */ e, /** @type {number} */ t, /** @type {number} */ l, /** @type {number} */ c) => {
      let s = aRep[e];
      if (p1[(familia[e] * nE + sE[l * 16 + s]) * nT + sT[t * 16 + s]] > r) return false;
      s = aRep[l];
      return p1[(familia[l] * nE + sE[e * 16 + s]) * nT + sT[c * 16 + s]] <= r;
    };
    const cabe2 = (/** @type {number} */ r, /** @type {number} */ e, /** @type {number} */ t, /** @type {number} */ l, /** @type {number} */ c, /** @type {number} */ m) =>
      p2a[(l * n2C + c) * n2T + t] <= r && p2b[(e * n2T + t) * n2M + m] <= r;

    /** Fase 2 con exactamente r giros más. @returns {boolean} */
    function fase2(/** @type {number} */ g, /** @type {number} */ r, /** @type {number} */ u, /** @type {number} */ e, /** @type {number} */ t, /** @type {number} */ l, /** @type {number} */ c, /** @type {number} */ m) {
      if (r === 0) return e === 0 && t === 0 && l === 0 && c === 0 && m === 0;
      const lista = orden2[u];
      nodos += lista.length;
      vigilar();
      if (parar) return false;
      for (let i = 0; i < lista.length; i++) {
        const b = lista[i];
        const e1 = bE[e * nB + b], t1 = bT[t * nB + b], l1 = bL[l * nB + b], c1 = bC[c * nB + b], m1 = bM[m * nB + b];
        if (!cabe2(r - 1, e1, t1, l1, c1, m1)) continue;
        camino2[g] = medias[b];
        if (fase2(g + 1, r - 1, medias[b], e1, t1, l1, c1, m1)) return true;
        if (parar) return false;
      }
      return false;
    }
    /** Fase 1 completa (los n1 giros de `camino`): la fase 2 más corta que mejore lo que hay. */
    function probarFase2(/** @type {number} */ n1) {
      const tope2 = mejor ? mejor.length - 1 - n1 : MAX_FASE2;
      if (tope2 < 0) return;
      const x = [0, 0, 0, 0, 0];
      for (let k = 0; k < 5; k++) {
        const o = O[k], d = conf[k];
        d.set(inicio[k]);
        for (let i = 0; i < n1; i++) { const mv = o.mov[camino[i]]; for (let j = 0; j < d.length; j++) d[j] = mv[d[j]]; }
        x[k] = c2[k].codificar(d);
      }
      const [e, t, l, c, m] = x;
      const u = n1 ? camino[n1 - 1] : nM;
      for (let r = 0; r <= tope2 && !parar; r++) {
        if (!cabe2(r, e, t, l, c, m)) continue;
        if (fase2(0, r, u, e, t, l, c, m)) {
          mejor = [...camino.subarray(0, n1), ...camino2.subarray(0, r)];
          mejorFase1 = n1;
          return;
        }
      }
    }
    /** Fase 1 con exactamente r giros más. */
    function fase1(/** @type {number} */ g, /** @type {number} */ r, /** @type {number} */ u, /** @type {number} */ e, /** @type {number} */ t, /** @type {number} */ l, /** @type {number} */ c) {
      if (r === 0) { if (e === 0 && t === 0 && l === 0 && c === 0) probarFase2(g); return; }
      const lista = orden1[u];
      nodos += lista.length;
      vigilar();
      for (let i = 0; i < lista.length && !parar; i++) {
        const m = lista[i];
        // (una fase 1 que acaba en media vuelta es otra más corta seguida de la fase 2)
        if (r === 1 && esMedia[m]) continue;
        const e1 = aE[e * nM + m], t1 = aT[t * nM + m], l1 = aL[l * nM + m], c1 = aC[c * nM + m];
        if (!cabe1(r - 1, e1, t1, l1, c1)) continue;
        camino[g] = m;
        fase1(g + 1, r - 1, m, e1, t1, l1, c1);
      }
    }

    const e = cE.codificar(inicio[0]), t = cT.codificar(inicio[1]), l = cE.codificar(inicio[2]), c = cT.codificar(inicio[3]);
    for (let r = 0; !parar && r < MAX && (!mejor || r < /** @type {number[]} */ (mejor).length); r++) if (cabe1(r, e, t, l, c)) fase1(0, r, nM, e, t, l, c);
    if (!mejor) return null;
    return { movimientos: /** @type {number[]} */ (mejor).map((m) => movs[m]), nodos, fase1: mejorFase1 };
  }

  return {
    inicializar, estaInicializado: () => !!D, resolverImg, datos,
    /** Estado uniforme del grupo (imagen de pegatinas), con la cadena de Schreier–Sims. @param {() => number} rng @returns {Int16Array} */
    imgAleatoria: (rng) => Gr.cadena.aleatorio(rng),
  };
}

export default crearCuboide(3, 3, 5, {
  id: '3x3x5',
  nombre: '3x3x5',
  descripcion: 'Solución corta (no la óptima) en dos fases, con giros de las cuatro capas horizontales U, 2U, 2D y D y laterales de media vuelta (cada giro cuenta 1).',
  costeScramble: 1500,
  crearSolver: crearSolver335,
  progresoResolver: true,
});
