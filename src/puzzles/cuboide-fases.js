// @ts-check
// Coordenadas para los solvers por FASES de los cuboides grandes (3x3x4 y 3x3x5: demasiados estados para el óptimo de
// cuboide-solver.js). Las búsquedas y las tablas de poda, hechas para cada puzzle, están en sus ficheros.
//
// Dos fases con un subgrupo intermedio H = el que generan solo las medias vueltas (los giros de búsqueda de 180°):
//  1. con todos los giros, llevar el estado a H;
//  2. con medias vueltas, resolverlo.
// Como en el algoritmo de dos fases de Kociemba, no se para en la primera solución: se sigue con otras fases 1
// mientras la suma pueda mejorar y quede presupuesto (en nodos, nunca en tiempo). Cortas, pero no óptimas.
//
// Coordenadas (una por órbita de piezas que se mueven; estado de una órbita = en qué hueco está cada pieza, y las
// piezas iguales cuentan como la misma):
//  - fase 1: la clase por la derecha H·g de la órbita. H·g = «lo mismo, cambiando las etiquetas de las piezas con
//    un elemento de H»: el representante es la menor disposición entre todas las reetiquetadas. 0 = está en H.
//  - fase 2: la disposición exacta, enumerada con las medias vueltas desde el resuelto. 0 = resuelta.

/**
 * @typedef {{ clase: string, piezas: number[], huecos: number[], local: Map<number, number>, mov: Uint8Array[] }} OrbitaFases
 * @typedef {{ clase: string, tam: number, tabla: Int32Array, codificar: (conf: Uint8Array) => number }} Coordenada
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
