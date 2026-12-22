// @ts-check
// Cuboide 2x2x4 (versión que no cambia de forma: las capas horizontales U, 2U, 2D y D giran 90°; los lados, solo 180°).
// 8!·8! estados del grupo, que contiene las 8 rotaciones del puzzle entero: 7!·8! = 203.212.800 posiciones.
//
// Solver ÓPTIMO (cada giro de una capa cuenta 1): distancia exacta de las posiciones cercanas (~13 MB) y búsqueda.
//
//  - Marco fijo. Tras cada giro se sujeta el puzzle con la rotación que devuelve una esquina (la fija) a su sitio: las
//    8 rotaciones llevan esa esquina a los 8 huecos, así que siempre hay exactamente una. Quedan 7 esquinas y 8 aristas
//    laterales (todas distintas y sin orientación propia: la decide el hueco), y «resuelto» es un solo estado.
//    En ese marco los giros son 14 «efectos»: U, 2U, 2D, D (×3; el de la capa de la esquina fija gira a la vista las
//    otras tres), y los dos laterales (R2 y L2 hacen lo mismo salvo una rotación, y F2 y B2).
//  - Simetrías. Cambiar los colores según una rotación, o mirar el puzzle en un espejo, no cambia la distancia: de las
//    5040 disposiciones de las esquinas basta una de cada clase (446), con las 8! de las aristas: 18 millones de
//    posiciones en lugar de 203. El BFS va fila a fila (clase de las esquinas), que cabe en la memoria caché.
//  - El BFS se para a LEJOS − 1 giros: seguir hasta el final (20, el número de Dios) tarda más del doble. Desde
//    una posición más lejana se busca la forma más corta de llegar a una de la tabla (profundidad iterativa; la tabla dice
//    también de las demás que están a LEJOS o más), y desde ahí se baja: siempre hay un giro que deja uno menos.
//    (Con tablas de esquinas y 3 o 4 aristas e IDA*, las posiciones a 18 giros o más, un 2 %, tardaban muchos segundos.)
//  - Al escribir la solución se sigue la rotación acumulada: solo salen R2, F2, U, 2U, 2D y D (G.busqueda), aplicables tal
//    cual al puzzle del usuario, sin rotaciones.

import { crearCuboide } from './cuboide.js';

/**
 * @import { Rng } from '../core/tipos.js'
 * @typedef {{ movimientos: string[], nodos: number }} SolucionCuboide
 */

const ESQUINAS = 7, ARISTAS = 8;
/** 7! disposiciones de las esquinas (la fija no cuenta) y 8! de las aristas */
const NE = 5040, NA = 40320;
/** la tabla tiene las distancias menores que LEJOS; las demás posiciones se guardan como SIN_VER (4 bits por posición) */
const LEJOS = 14, SIN_VER = 15;

/** UNOS[x] = bits a 1 de x (0..255) */
const UNOS = Uint8Array.from({ length: 256 }, (_, x) => x.toString(2).replace(/0/g, '').length);

/** Índice (orden lexicográfico) de una permutación de hasta 8 valores. @param {ArrayLike<number>} vals */
function rango(vals) {
  const r = vals.length;
  let idx = 0, usados = 0;
  for (let i = 0; i < r; i++) {
    const v = vals[i];
    idx = idx * (r - i) + v - UNOS[usados & ((1 << v) - 1)];
    usados |= 1 << v;
  }
  return idx;
}

/** Todas las permutaciones de 0..r-1, seguidas, en el orden de su índice. @param {number} r */
function permutaciones(r) {
  /** @type {number[]} */
  const l = [], v = new Array(r).fill(0);
  /** @param {number} i @param {number} usados */
  const poner = (i, usados) => {
    if (i === r) { for (let k = 0; k < r; k++) l.push(v[k]); return; }
    for (let x = 0; x < r; x++) if (!((usados >> x) & 1)) { v[i] = x; poner(i + 1, usados | (1 << x)); }
  };
  poner(0, 0);
  return Uint8Array.from(l);
}

/**
 * (Las tablas de datos de cuboide-geo.js y cuboide-grupo.js no están tipadas: por eso G y Gr son `any`.)
 * @param {any} G geometría @param {any} Gr grupo
 */
export function crearSolver2x2x4(G, Gr) {
  /** @type {string[]} */
  const movs = G.busqueda;
  const nM = movs.length;
  /** @type {(x: Int16Array, y: Int16Array) => Int16Array} */
  const producto = Gr.producto;
  /** @type {Int16Array[]} */
  const rot = Gr.rotImgs;
  /** @type {Int16Array} */
  const huecoDe = G.piezaDePegatina;
  /** pegatina de referencia de cada pieza (= de cada hueco) */
  const ref = /** @type {number[]} */ (G.piezas.map((/** @type {{ pegatinas: number[] }} */ p) => p.pegatinas[0]));
  const indices = /** @type {number[]} */ (G.piezas.map((/** @type {unknown} */ _, /** @type {number} */ j) => j));
  const fija = G.piezas.findIndex((/** @type {{ nombre: string }} */ p) => p.nombre === 'DBL');
  const esquinas = indices.filter((j) => G.piezas[j].tipo === 'esquina' && j !== fija);
  const aristas = indices.filter((j) => G.piezas[j].tipo === 'arista');
  const localE = new Map(esquinas.map((j, k) => [j, k]));
  const localA = new Map(aristas.map((j, k) => [j, k]));

  /** Rotación (índice) que devuelve la esquina fija a su sitio en el estado img. @param {Int16Array} img */
  const vuelta = (img) => rot.findIndex((r) => r[img[ref[fija]]] === ref[fija]);
  /** Efecto de un giro en el marco: adónde va cada pegatina, con el puzzle vuelto a sujetar. @param {Int16Array} img */
  const enMarco = (img) => producto(img, rot[vuelta(img)]);
  /** @param {Int16Array} img */
  const clave = (img) => ref.map((p) => huecoDe[img[p]]).join(',');

  const efectos = movs.map((m) => enMarco(Gr.imgs[m]));
  const claves = efectos.map(clave);
  // Con el puzzle sujetado con la rotación r (estado del marco = estado del usuario seguido de r), cada giro m del
  // usuario es el efecto r⁻¹·m·r. escribir[r][efecto] = giro del usuario y rotación siguiente.
  const escribir = rot.map((r) => {
    const inv = new Int16Array(r.length);
    r.forEach((x, i) => { inv[x] = i; });
    /** @type {Array<{ m: string, r: number }>} */
    const fila = new Array(nM);
    for (const m of movs) {
      const h = producto(producto(inv, Gr.imgs[m]), r);
      const v = vuelta(h);
      const k = claves.indexOf(clave(producto(h, rot[v])));
      const r2 = producto(r, rot[v]);
      fila[k] = { m, r: rot.findIndex((x) => x.every((y, i) => y === r2[i])) };
    }
    return fila;
  });

  // ---------- Los mismos giros, en huecos (basta: el hueco decide la orientación) ----------
  /** adónde va cada hueco con una permutación de pegatinas @param {Int16Array} img @returns {number[]} */
  const enHuecos = (img) => ref.map((p) => huecoDe[img[p]]);
  const giros = efectos.map(enHuecos);
  /** las 8 rotaciones y, detrás, las mismas seguidas del espejo que cambia R por L */
  const simetrias = (() => {
    const rs = rot.map(enHuecos);
    const espejo = indices.map((h) => {
      const [i, j, k] = /** @type {number[]} */ (G.piezas[h].ijk);
      return indices.find((q) => G.piezas[q].ijk[0] === 1 - i && G.piezas[q].ijk[1] === j && G.piezas[q].ijk[2] === k);
    });
    return [...rs, ...rs.map((r) => r.map((h) => /** @type {number} */ (espejo[h])))];
  })();
  /** @param {ArrayLike<number>} huecos dónde está cada pieza */
  const indiceE = (huecos) => rango(esquinas.map((j) => /** @type {number} */ (localE.get(huecos[j]))));
  /** @param {ArrayLike<number>} huecos */
  const indiceA = (huecos) => rango(aristas.map((j) => /** @type {number} */ (localA.get(huecos[j]))));

  // ---------- Tabla (en inicializar) ----------
  /**
   * giroE[e * nM + m], giroA[m][a]: coordenadas tras un giro. Disposición e de las esquinas = fila[e] de la tabla con las
   * aristas izq[lado[e]][der[mano[e]][a]] (simetría aplicada a las piezas y a los huecos).
   * @type {{ giroE: Uint16Array, giroA: Uint16Array[], izq: Uint16Array[], der: Uint16Array[], fila: Int16Array, lado: Uint8Array, mano: Uint8Array, prof: Uint8Array } | null}
   */
  let tablas = null;
  let ms = 0;

  function inicializar() {
    if (tablas) return { ms, yaEstaba: true };
    const t0 = performance.now();
    const permsA = permutaciones(ARISTAS), w = new Uint8Array(ARISTAS);
    /** @param {number[]} g @returns {number[]} en índices de arista */
    const deAristas = (g) => aristas.map((h) => /** @type {number} */ (localA.get(g[h])));
    /**
     * Tabla de una permutación aplicada a los huecos (de cada arista k, su hueco v[k] pasa a q[v[k]]) o a las piezas (v[q[k]]).
     * @param {number[]} q @param {boolean} piezas
     */
    const tablaA = (q, piezas) => {
      const t = new Uint16Array(NA);
      for (let i = 0, b = 0; i < NA; i++, b += ARISTAS) {
        for (let k = 0; k < ARISTAS; k++) w[k] = piezas ? permsA[b + q[k]] : q[permsA[b + k]];
        t[i] = rango(w);
      }
      return t;
    };
    const porDerecha = (/** @type {number[]} */ g) => tablaA(deAristas(g), false);
    const porIzquierda = (/** @type {number[]} */ g) => tablaA(deAristas(g), true);
    const giroA = giros.map(porDerecha), der = simetrias.map(porDerecha), izq = simetrias.map(porIzquierda);

    // esquinas: giros y clases por simetría
    const giroE = new Uint16Array(NE * nM);
    const fila = new Int16Array(NE).fill(-1), lado = new Uint8Array(NE), mano = new Uint8Array(NE);
    /** @type {number[]} */
    const filas = [];
    /** simetrías que dejan igual las esquinas de cada fila (sin la identidad): la misma posición con otras aristas @type {Array<Array<[Uint16Array, Uint16Array]>>} */
    const mismas = [];
    const permsE = permutaciones(ESQUINAS);
    for (let e = 0; e < NE; e++) {
      const p = new Array(indices.length).fill(fija);
      esquinas.forEach((j, k) => { p[j] = esquinas[permsE[e * ESQUINAS + k]]; });
      giros.forEach((g, m) => { giroE[e * nM + m] = indiceE(p.map((h) => g[h])); });
      if (fila[e] >= 0) continue;
      const f = filas.push(e) - 1;
      /** @type {Array<[Uint16Array, Uint16Array]>} */
      const l = [];
      // σ·e·τ, con τ = la simetría de la misma clase (rotación o espejo) que devuelve la esquina fija a su sitio;
      // en la tabla se guarda la inversa: de σ·e·τ a e
      simetrias.forEach((s, i) => {
        const t = simetrias.findIndex((x, k) => k >> 3 === i >> 3 && x[p[s[fija]]] === fija);
        const e2 = indiceE(indices.map((j) => simetrias[t][p[s[j]]]));
        const inversa = (/** @type {number} */ k) => simetrias.findIndex((x) => simetrias[k].every((h, q) => x[h] === q));
        if (fila[e2] < 0) { fila[e2] = f; lado[e2] = inversa(i); mano[e2] = inversa(t); }
        else if (e2 === e) l.push([izq[inversa(i)], der[inversa(t)]]);
      });
      mismas.push(l);
    }

    // BFS desde el resuelto
    const nF = filas.length;
    const prof = new Uint8Array((nF * NA) / 2).fill(SIN_VER * 17);
    /** apunta la distancia d si la posición i no se había visto @param {number} i @param {number} d */
    const ver = (i, d) => {
      const s = (i & 1) << 2;
      if (((prof[i >> 1] >> s) & 15) !== SIN_VER) return false;
      prof[i >> 1] ^= (SIN_VER ^ d) << s;
      return true;
    };
    ver(fila[indiceE(indices)] * NA + indiceA(indices), 0);
    const lista = new Uint16Array(NA);
    for (let d = 0; d < LEJOS - 1; d++) for (let f = 0; f < nF; f++) {
      const base = f * NA;
      let k = 0;
      for (let a = 0; a < NA; a += 2) {
        const x = prof[(base + a) >> 1];
        if ((x & 15) === d) lista[k++] = a;
        if (x >> 4 === d) lista[k++] = a + 1;
      }
      for (let m = 0; m < nM && k > 0; m++) {
        const e2 = giroE[filas[f] * nM + m], f2 = fila[e2], base2 = f2 * NA;
        const g = giroA[m], D = der[mano[e2]], I = izq[lado[e2]], ig = mismas[f2];
        for (let i = 0; i < k; i++) {
          const b = I[D[g[lista[i]]]];
          if (ver(base2 + b, d + 1)) for (const [i2, d2] of ig) ver(base2 + i2[d2[b]], d + 1);
        }
      }
    }
    tablas = { giroE, giroA, izq, der, fila, lado, mano, prof };
    ms = Math.round(performance.now() - t0);
    return { ms };
  }

  /** Giros que faltan, como mínimo, desde las esquinas e y las aristas a (SIN_VER si son LEJOS o más). @param {number} e @param {number} a */
  function distancia(e, a) {
    const { izq, der, fila, lado, mano, prof } = /** @type {NonNullable<typeof tablas>} */ (tablas);
    const i = fila[e] * NA + izq[lado[e]][der[mano[e]][a]];
    return (prof[i >> 1] >> ((i & 1) << 2)) & 15;
  }

  const ejeM = movs.map((m) => G.movimientos[m].eje), capaM = movs.map((m) => G.movimientos[m].j);

  /**
   * Solución más corta de un estado del grupo (imagen de pegatinas). `nodosMax`: tope de posiciones miradas (sin tope por
   * defecto: la búsqueda siempre acaba, a 20 giros como mucho); si se agota, null.
   * @param {Int16Array} img @param {{ nodosMax?: number }} [op] @returns {SolucionCuboide | null}
   */
  function resolverImg(img, { nodosMax = Infinity } = {}) {
    inicializar();
    const { giroE, giroA } = /** @type {NonNullable<typeof tablas>} */ (tablas);
    const r0 = vuelta(img);
    const huecos = enHuecos(producto(img, rot[r0]));
    const e0 = indiceE(huecos), a0 = indiceA(huecos), d0 = distancia(e0, a0);
    let nodos = 1;
    /** @type {number[]} */
    const camino = [];
    /**
     * Sigue hasta el resuelto en `quedan` giros exactos (no hay solución más corta). Tras un giro horizontal, solo otro de
     * una capa más baja (conmutan: el orden da igual); tras uno lateral, nunca el mismo.
     * @param {number} e @param {number} a @param {number} quedan @param {number} u último giro (−1: ninguno) @returns {boolean}
     */
    function buscar(e, a, quedan, u) {
      if (quedan === 0) return true;
      for (let m = 0; m < nM; m++) {
        if (u >= 0 && ejeM[u] === ejeM[m] && capaM[m] <= capaM[u]) continue;
        if (nodos >= nodosMax) return false;
        nodos++;
        const e2 = giroE[e * nM + m], a2 = giroA[m][a], d = distancia(e2, a2);
        if (d === SIN_VER ? quedan <= LEJOS : d >= quedan) continue;
        camino.push(m);
        if (buscar(e2, a2, quedan - 1, m)) return true;
        camino.pop();
      }
      return false;
    }
    for (let largo = d0 === SIN_VER ? LEJOS : d0; !buscar(e0, a0, largo, -1); largo++) if (nodos >= nodosMax) return null;
    let r = r0;
    const movimientos = camino.map((k) => { const x = escribir[r][k]; r = x.r; return x.m; });
    return { movimientos, nodos };
  }

  /** Posiciones a cada distancia menor que LEJOS (de las 7!·8!, sin contar las rotaciones del puzzle). @returns {number[]} */
  function distribucion() {
    inicializar();
    const { fila, prof } = /** @type {NonNullable<typeof tablas>} */ (tablas);
    const porFila = new Array((prof.length * 2) / NA).fill(0);
    fila.forEach((f) => { porFila[f]++; }); // disposiciones de las esquinas de cada clase
    const cuenta = new Array(LEJOS).fill(0);
    prof.forEach((x, i) => { for (const d of [x & 15, x >> 4]) if (d < LEJOS) cuenta[d] += porFila[Math.floor((2 * i) / NA)]; });
    return cuenta;
  }

  return {
    inicializar,
    estaInicializado: () => !!tablas,
    /** Estado uniforme del grupo. @param {Rng} rng @returns {Int16Array} */
    imgAleatoria: (rng) => Gr.cadena.aleatorio(rng),
    resolverImg,
    // para los tests y las medidas
    distribucion,
    marco: { efectos, escribir, esquinas, aristas, fija },
    tablas: () => tablas,
  };
}

export default crearCuboide(2, 2, 4, {
  descripcion: 'Solución óptima con R2, F2, U, 2U, 2D, D (cada giro cuenta 1). Las capas horizontales giran 90°; los lados, solo 180°: esta versión no cambia de forma.',
  costeScramble: 50,
  crearSolver: crearSolver2x2x4,
});
