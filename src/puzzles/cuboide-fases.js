// @ts-check
// Solver por FASES de los cuboides grandes (demasiados estados para el óptimo de cuboide-solver.js). Genérico:
// vale para cualquier cuboide a×a×c en el que cada pieza cabe de una sola forma en cada hueco.
//
// Dos fases con un subgrupo intermedio H = el que generan solo las medias vueltas (los giros de búsqueda de 180°):
//  1. con todos los giros, llevar el estado a H;
//  2. con medias vueltas, resolverlo.
// Como en el algoritmo de dos fases de Kociemba, no se para en la primera solución: sigue con otras fases 1 (de la
// misma longitud y más largas) mientras la suma pueda mejorar y quede presupuesto. Todo el presupuesto va en NODOS,
// nunca en tiempo. Las soluciones son cortas pero NO óptimas.
//
// Coordenadas (una por órbita de piezas que se mueven; estado de una órbita = en qué hueco está cada pieza, y las
// piezas iguales cuentan como la misma):
//  - fase 1: la clase por la derecha H·g de la órbita. H·g = «lo mismo, cambiando las etiquetas de las piezas con
//    un elemento de H»: el representante es la menor disposición entre todas las reetiquetadas. 0 = está en H.
//  - fase 2: la disposición exacta, enumerada con las medias vueltas desde el resuelto. 0 = resuelta.
// Una clase por órbita no lo dice todo (puede haber vínculos entre órbitas, como las paridades): un estado con
// todas las clases a 0 puede no estar en H. Lo detectan las tablas de la fase 2 (distancia -1) o `enH` (la cadena de
// Schreier–Sims de H), y esa fase 1 se descarta.
//
// Tablas de poda: distancia exacta en el producto de unas coordenadas (`patrones1`, `patrones2`: listas de clases de
// piezas, G.piezas[].clase). Heurística = el máximo.
//
// Objetivos: el resuelto y sus rotaciones que se alcanzan con giros (Gr.rotVisibles). En vez de poner varios
// objetivos, se busca a la vez desde r⁻¹·g para cada rotación r (la misma palabra lleva g a r y r⁻¹·g al resuelto).

import { crearCadena, permInversa } from '../core/schreier.js';

/**
 * @typedef {{ clase: string, piezas: number[], huecos: number[], local: Map<number, number>, mov: Uint8Array[] }} OrbitaFases
 * @typedef {{ clase: string, tam: number, tabla: Int32Array, codificar: (conf: Uint8Array) => number }} Coordenada
 * @typedef {{ coords: number[], tams: number[], prof: Int8Array, alcanzables: number, profMax: number }} TablaPoda
 */

/** Clave de una disposición de hasta 8 piezas (3 bits por pieza). @param {ArrayLike<number>} c */
const claveDe = (c) => { let k = 0; for (let i = 0; i < c.length; i++) k = k * 8 + c[i]; return k; };

/**
 * Órbitas de piezas que se mueven, con los huecos numerados 0..k-1 y a qué hueco lleva cada giro.
 * @param {any} G geometría @param {any} Gr grupo @param {string[]} movs @returns {OrbitaFases[]}
 */
export function orbitasFases(G, Gr, movs) {
  return Gr.orbitas.filter((/** @type {any} */ o) => o.movil).map((/** @type {any} */ o) => {
    if (o.formas !== 1 || o.huecos.length > 8 || o.piezas.length !== o.huecos.length) throw new Error('Cuboide por fases: órbita no admitida');
    const local = new Map(o.huecos.map((/** @type {number} */ h, /** @type {number} */ k) => [h, k]));
    const mov = movs.map((m) => Uint8Array.from(o.huecos, (h) => local.get(G.piezaDePegatina[Gr.imgs[m][G.piezas[h].pegatinas[0]]])));
    // las piezas, en el orden de sus huecos de casa (pieza j = hueco j): en el resuelto, conf = 0, 1, 2…
    return { clase: G.piezas[o.piezas[0]].clase, piezas: o.huecos.slice(), huecos: o.huecos, local, mov };
  });
}

/** Disposición de una órbita (hueco de cada pieza) a partir de la imagen de las pegatinas. @param {any} G @param {OrbitaFases} o @param {ArrayLike<number>} img */
export const disposicionDe = (G, o, img) => Uint8Array.from(o.piezas, (j) => /** @type {number} */ (o.local.get(G.piezaDePegatina[img[G.piezas[j].pegatinas[0]]])));

/** Cierre (todos los elementos) del grupo de reetiquetados generado por `gens` (de k piezas). @param {Uint8Array[]} gens @param {number} k */
function cierre(gens, k) {
  const id = Uint8Array.from({ length: k }, (_, i) => i);
  const vistos = new Set([claveDe(id)]);
  const lista = [id];
  for (let q = 0; q < lista.length; q++) for (const g of gens) {
    const x = Uint8Array.from(lista[q], (v) => g[v]);
    const c = claveDe(x);
    if (!vistos.has(c)) { vistos.add(c); lista.push(x); }
  }
  return lista;
}

/**
 * Coordenada de una órbita: disposiciones módulo un grupo de reetiquetados de las piezas, enumeradas desde el
 * resuelto (índice 0) con los giros `movs` (índices en o.mov); codificar devuelve -1 si no se alcanza con ellos.
 * @param {OrbitaFases} o @param {number[]} movs @param {Uint8Array[]} reetiquetados @returns {Coordenada}
 */
export function crearCoordenada(o, movs, reetiquetados) {
  const k = o.piezas.length;
  const E = cierre(reetiquetados, k);
  /** menor clave de la disposición con las piezas reetiquetadas @param {ArrayLike<number>} c */
  const canonica = (c) => {
    let m = Infinity;
    for (const e of E) { let x = 0; for (let i = 0; i < k; i++) x = x * 8 + c[e[i]]; if (x < m) m = x; }
    return m;
  };
  const id = Uint8Array.from({ length: k }, (_, i) => i);
  const indice = new Map([[canonica(id), 0]]);
  const lista = [id];
  const filas = [];
  for (let q = 0; q < lista.length; q++) for (const m of movs) {
    const c = Uint8Array.from(lista[q], (h) => o.mov[m][h]);
    const x = canonica(c);
    let i = indice.get(x);
    if (i === undefined) { i = lista.length; indice.set(x, i); lista.push(c); }
    filas.push(i);
  }
  return { clase: o.clase, tam: lista.length, tabla: Int32Array.from(filas), codificar: (c) => indice.get(canonica(c)) ?? -1 };
}

/**
 * Tabla de distancias exactas al 0 en el producto de unas coordenadas (-1 = no se alcanza).
 * @param {Coordenada[]} todas @param {number[]} cuales @param {number} nM número de giros de las tablas @returns {TablaPoda}
 */
export function crearTablaPoda(todas, cuales, nM) {
  const L = cuales.length;
  const tams = cuales.map((i) => todas[i].tam);
  const tabs = cuales.map((i) => todas[i].tabla);
  const total = tams.reduce((a, b) => a * b, 1);
  const prof = new Int8Array(total).fill(-1);
  const cola = new Int32Array(total);
  let fin = 1;
  prof[0] = 0;
  const v = new Int32Array(L);
  for (let q = 0; q < fin; q++) {
    let r = cola[q];
    const d = prof[r] + 1;
    for (let k = L - 1; k >= 0; k--) { const x = r % tams[k]; v[k] = x * nM; r = (r - x) / tams[k]; }
    for (let m = 0; m < nM; m++) {
      let j = 0;
      for (let k = 0; k < L; k++) j = j * tams[k] + tabs[k][v[k] + m];
      if (prof[j] < 0) { prof[j] = d; cola[fin++] = j; }
    }
  }
  return { coords: cuales, tams, prof, alcanzables: fin, profMax: prof[cola[fin - 1]] };
}

/**
 * Solver de dos fases (interfaz SolverCuboide de cuboide.js).
 * @param {any} G geometría (crearGeoCuboide) @param {any} Gr grupo (crearGrupoCuboide)
 * @param {{ patrones1: string[][], patrones2: string[][], nodosMax?: number, nodosDuro?: number }} conf
 *   patrones1, patrones2: tablas de poda de cada fase (clases de piezas de cada una);
 *   nodosMax: presupuesto para mejorar la solución; nodosDuro: tope si aún no hay ninguna (después, null).
 */
export function crearSolverFases(G, Gr, conf) {
  const { patrones1, patrones2, nodosMax = 1_000_000, nodosDuro = 100_000_000 } = conf;
  /** @type {string[]} */
  const movs = G.busqueda;
  const nM = movs.length;
  const ejeM = movs.map((m) => G.movimientos[m].eje);
  const capaM = movs.map((m) => G.movimientos[m].j);
  /** giros de la fase 2 (medias vueltas), como índices en movs */
  const medias = movs.map((_, i) => i).filter((i) => G.movimientos[movs[i]].vueltas === 2);
  const nB = medias.length;
  const esMedia = Uint8Array.from(movs, (_, i) => (medias.includes(i) ? 1 : 0));
  /** sig[u * nM + m]: ¿se puede hacer m después de u? (mismo eje: solo en orden creciente de capa) */
  const permitido = (/** @type {number} */ u, /** @type {number} */ m) => ejeM[u] !== ejeM[m] || capaM[u] < capaM[m];
  const orden1 = Array.from({ length: nM + 1 }, (_, u) => Int32Array.from(movs.map((_x, m) => m).filter((m) => u === nM || permitido(u, m))));
  const orden2 = Array.from({ length: nM + 1 }, (_, u) => Int32Array.from(medias.map((_x, b) => b).filter((b) => u === nM || permitido(u, medias[b]))));

  /** @type {null | { orbitas: OrbitaFases[], c1: Coordenada[], c2: Coordenada[], t1: TablaPoda[], t2: TablaPoda[], enH: (img: Int16Array) => boolean, ordenH: bigint }} */
  let D = null;
  let msInit = 0;
  function inicializar() {
    if (D) return { ms: msInit, yaEstaba: true };
    const t0 = Date.now();
    const orbitas = orbitasFases(G, Gr, movs);
    // intercambios de piezas iguales de cada órbita, como reetiquetados
    const cambiosIguales = orbitas.map((o) => Gr.iguales.filter((/** @type {number[]} */ l) => o.local.has(l[0])).flatMap((/** @type {number[]} */ l) => l.slice(1).map((x) => {
      const g = Uint8Array.from(o.piezas, (_, i) => i);
      const a = /** @type {number} */ (o.local.get(l[0])), b = /** @type {number} */ (o.local.get(x));
      g[a] = b; g[b] = a;
      return g;
    })));
    const c1 = orbitas.map((o, i) => crearCoordenada(o, movs.map((_, m) => m), [...medias.map((m) => o.mov[m]), ...cambiosIguales[i]]));
    const c2 = orbitas.map((o, i) => crearCoordenada(o, medias, cambiosIguales[i]));
    const cual = (/** @type {string} */ clase) => { const i = orbitas.findIndex((o) => o.clase === clase); if (i < 0) throw new Error(`Cuboide por fases: no hay piezas «${clase}»`); return i; };
    const cadenaH = crearCadena(G.n);
    for (const m of medias) cadenaH.incluir(Gr.imgs[movs[m]]);
    D = {
      orbitas, c1, c2,
      t1: patrones1.map((l) => crearTablaPoda(c1, l.map(cual), nM)),
      t2: patrones2.map((l) => crearTablaPoda(c2, l.map(cual), nB)),
      enH: (img) => Gr.permsIguales.some((/** @type {Int16Array} */ q) => cadenaH.contiene(Gr.producto(q, img))),
      ordenH: cadenaH.orden(),
    };
    msInit = Date.now() - t0;
    return { ms: msInit };
  }

  /**
   * Solución de un estado del grupo dado por su imagen de pegatinas, o null si no aparece ninguna en nodosDuro.
   * @param {Int16Array} img
   * @param {{ nodosMax?: number, nodosDuro?: number, alProgreso?: (fraccion: number) => void }} [op]
   * @returns {{ movimientos: string[], nodos: number, completo: boolean, fase1: number } | null}
   *   completo: no se agotó el presupuesto; fase1: cuántos giros son de la fase 1
   */
  function resolverImg(img, op = {}) {
    inicializar();
    const { orbitas, c1, c2, t1, t2 } = /** @type {NonNullable<typeof D>} */ (D);
    const tope = op.nodosMax ?? nodosMax, duro = Math.max(tope, op.nodosDuro ?? nodosDuro);
    const nO = orbitas.length;
    const MAX = 64;
    const v1 = Array.from({ length: MAX }, () => new Int32Array(nO));
    const v2 = Array.from({ length: MAX }, () => new Int32Array(nO));
    const camino = new Int32Array(MAX), camino2 = new Int32Array(MAX);
    let nodos = 0, parar = false;
    /** @type {number[] | null} */
    let mejor = null;
    let mejorFase1 = 0;
    let aviso = tope / 50;
    const contar = () => {
      if (++nodos >= aviso) {
        aviso = nodos + tope / 50;
        if (op.alProgreso) op.alProgreso(Math.min(1, nodos / tope));
        if (nodos >= (mejor ? tope : duro)) parar = true;
      }
    };
    const h = (/** @type {TablaPoda[]} */ tablas, /** @type {Int32Array} */ v) => {
      let r = 0;
      for (let t = 0; t < tablas.length; t++) {
        const { coords, tams, prof } = tablas[t];
        let i = 0;
        for (let k = 0; k < coords.length; k++) i = i * tams[k] + v[coords[k]];
        const d = prof[i];
        if (d < 0) return -1;
        if (d > r) r = d;
      }
      return r;
    };
    const esCero = (/** @type {Int32Array} */ v) => { for (let k = 0; k < nO; k++) if (v[k] !== 0) return false; return true; };
    /** @type {Uint8Array[]} */
    let inicio = [];

    /** Fase 2 (g giros hechos de `limite`, u = último giro en movs). @returns {boolean} */
    function fase2(/** @type {number} */ g, /** @type {number} */ limite, /** @type {number} */ u) {
      const v = v2[g];
      if (g === limite) return esCero(v);
      const lista = orden2[u], w = v2[g + 1];
      for (let x = 0; x < lista.length; x++) {
        const b = lista[x];
        for (let k = 0; k < nO; k++) w[k] = c2[k].tabla[v[k] * nB + b];
        contar();
        if (parar) return false;
        const d = h(t2, w);
        if (d < 0 || g + 1 + d > limite) continue;
        camino2[g] = medias[b];
        if (fase2(g + 1, limite, medias[b])) return true;
      }
      return false;
    }
    /** Fase 1 completa (n1 giros en `camino`): la mejor fase 2 que mejore lo que hay. */
    function probarFase2(/** @type {number} */ n1) {
      for (let k = 0; k < nO; k++) {
        const o = orbitas[k];
        const c = Uint8Array.from(inicio[k]);
        for (let i = 0; i < n1; i++) { const mv = o.mov[camino[i]]; for (let j = 0; j < c.length; j++) c[j] = mv[c[j]]; }
        const x = c2[k].codificar(c);
        if (x < 0) return; // (no está en H)
        v2[0][k] = x;
      }
      const h0 = h(t2, v2[0]);
      if (h0 < 0) return;
      const max = mejor ? mejor.length - 1 - n1 : MAX - 2 - n1;
      if (h0 > max) return;
      // en H de verdad (los vínculos entre órbitas que no ven las tablas)
      let g = imgInicio;
      for (let i = 0; i < n1; i++) g = Gr.producto(g, Gr.imgs[movs[camino[i]]]);
      if (!(/** @type {NonNullable<typeof D>} */ (D)).enH(g)) return;
      const u = n1 ? camino[n1 - 1] : nM;
      for (let lim = h0; lim <= max && !parar; lim++) {
        if (fase2(0, lim, u)) {
          mejor = [...camino.subarray(0, n1), ...camino2.subarray(0, lim)];
          mejorFase1 = n1;
          return;
        }
      }
    }
    /** Fase 1 con exactamente `limite` giros. */
    function fase1(/** @type {number} */ g, /** @type {number} */ limite, /** @type {number} */ u) {
      const v = v1[g];
      if (g === limite) { if (esCero(v)) probarFase2(g); return; }
      const lista = orden1[u], w = v1[g + 1];
      for (let x = 0; x < lista.length; x++) {
        const m = lista[x];
        // (una fase 1 que acaba en media vuelta es otra más corta seguida de la fase 2)
        if (g + 1 === limite && esMedia[m]) continue;
        for (let k = 0; k < nO; k++) w[k] = c1[k].tabla[v[k] * nM + m];
        contar();
        if (parar) return;
        const d = h(t1, w);
        if (g + 1 + d > limite) continue;
        camino[g] = m;
        fase1(g + 1, limite, m);
        if (parar) return;
      }
    }

    let imgInicio = img;
    const inicios = Gr.rotVisibles.map((/** @type {Int16Array} */ r) => {
      const g = Gr.producto(permInversa(r), img);
      const confs = orbitas.map((o) => disposicionDe(G, o, g));
      const v = Int32Array.from(confs, (c, k) => c1[k].codificar(c));
      return { g, confs, v, h: h(t1, v) };
    });
    const minimo = Math.min(...inicios.map((/** @type {any} */ x) => x.h));
    for (let lim = minimo; !parar && lim < MAX / 2 && (!mejor || lim < /** @type {number[]} */ (mejor).length); lim++) {
      for (const s of inicios) {
        if (s.h > lim || parar) continue;
        imgInicio = s.g;
        inicio = s.confs;
        v1[0].set(s.v);
        fase1(0, lim, nM);
      }
    }
    if (!mejor) return null;
    return { movimientos: /** @type {number[]} */ (mejor).map((m) => movs[m]), nodos, completo: !parar, fase1: mejorFase1 };
  }

  return {
    movs, inicializar, estaInicializado: () => !!D, resolverImg,
    /** Estado uniforme del grupo (imagen de pegatinas), con la cadena de Schreier–Sims. @param {() => number} rng */
    imgAleatoria: (rng) => Gr.cadena.aleatorio(rng),
    datos: () => { inicializar(); return /** @type {NonNullable<typeof D>} */ (D); },
  };
}
