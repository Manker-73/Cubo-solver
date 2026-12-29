// Efecto de un algoritmo sobre un puzzle (sesión «Tutorials»): qué piezas cambia y cómo, sobre el modelo del puzzle.
// Lo usan tests/tutoriales.test.mjs (comprobar lo que dice cada algoritmo de los tutoriales y los consejos) y los
// scripts que buscan o revisan algoritmos. Solo para puzzles cuyo estado es una lista de pegatinas.
//
// Las piezas son las del modelo 3D (las mismas que «Colocar piezas»); su tipo, por su número de pegatinas. Se mira
// lo que ve quien lo tiene en la mano, los colores: una posición «cambia» si alguna de sus pegatinas cambia de color
// al aplicar el algoritmo al resuelto; «gira» si tiene los mismos colores (la misma pieza, en otra orientación) y
// «mueve» si no (en los cubos grandes, dos centros del mismo color que se cambian no cuentan: no se ve). Las caras de
// una posición = los colores del resuelto en sus pegatinas (la cara de cada color la da `CARAS` del puzzle): así «la
// capa de arriba» es la de las posiciones con una pegatina en la cara U, sea cual sea el color que haya en el cubo.
// Si el algoritmo gira el cubo entero (x, y, z: la V-perm acaba con una y de más), se mira con el cubo vuelto a
// sujetar como al principio (la rotación que deja menos piezas cambiadas), como hace quien lo aplica.

import { cargarPuzzle } from '../src/puzzles/index.js';

/** Letra de la cara de cada color del resuelto, por puzzle. */
export const CARAS = {
  cubo: ['U', 'R', 'F', 'D', 'L', 'B'],
  pyraminx: ['F', 'L', 'R', 'D'],
  megaminx: ['U', 'F', 'R', 'BR', 'BL', 'L', 'D', 'DR', 'DBR', 'B', 'DBL', 'DL'],
  fto: ['U', 'F', 'R', 'L', 'B', 'D', 'BR', 'BL'],
};

/** Las 24 formas de sujetar un cubo. */
const ROTACIONES = ['', 'y', 'y2', "y'", 'x', "x'", 'x2', 'z', "z'", 'z2', 'x y', 'x y2', "x y'", "x' y", "x' y2", "x' y'", 'z y', 'z y2', "z y'", "z' y", "z' y2", "z' y'", 'x2 y', "x2 y'"];

/** Nombre del tipo de una pieza por su número de pegatinas (el de los cubos; algunos puzzles tienen el suyo). */
const TIPO = { 1: 'centros', 2: 'aristas', 3: 'esquinas' };
/** @type {Record<string, Record<number, string>>} */
const TIPO_PUZZLE = {
  pyraminx: { 2: 'aristas', 3: 'puntas y centros' },
  '3x3x1': { 2: 'centros', 3: 'aristas', 4: 'esquinas' },
  superfloppy: { 2: 'centros', 3: 'aristas', 4: 'esquinas' },
  'superfloppy-imitacion': { 2: 'centros', 3: 'aristas', 4: 'esquinas' },
  fto: { 1: 'triángulos', 2: 'aristas', 4: 'esquinas' },
  clover: { 1: 'pétalos', 2: 'hojas' },
  'time-machine': { 1: 'sectores', 3: 'esquinas' },
};

/**
 * @param {string} id puzzle del registro
 * @param {{ caras?: string[] }} [opciones]
 */
export async function crearEfecto(id, opciones = {}) {
  const p = await cargarPuzzle(id);
  const s0 = /** @type {number[]} */ (p.estadoResuelto());
  const n = s0.length;
  const caras = opciones.caras || (id === 'pyraminx' ? CARAS.pyraminx : id === 'megaminx' ? CARAS.megaminx : id === 'fto' ? CARAS.fto : CARAS.cubo);
  const esCubo = /^\d+x\d+$/.test(id);
  /** @type {Map<string, number[]>} */
  const porPieza = new Map();
  p.vista3D(s0).geometria.pegatinas.forEach((q) => {
    if (q.indice == null || s0[q.indice] < 0) return;
    const k = String(q.pieza);
    if (!porPieza.has(k)) porPieza.set(k, []);
    const l = /** @type {number[]} */ (porPieza.get(k));
    if (!l.includes(q.indice)) l.push(q.indice);
  });
  const piezas = [...porPieza.values()].map((pegatinas) => ({
    pegatinas,
    tipo: (TIPO_PUZZLE[id] || TIPO)[pegatinas.length] || `piezas de ${pegatinas.length}`,
    caras: [...new Set(pegatinas.map((i) => caras[s0[i]]))],
  }));
  const ident = Array.from({ length: n }, (_, i) => i);

  /** Efecto del algoritmo aplicado al resuelto (tras `previo`). @param {string} alg @param {string} [previo] movimientos antes del algoritmo (setup) */
  function efecto(alg, previo = '') {
    const r = colores(`${previo} ${alg}`);
    const cambios = [];
    for (const pz of piezas) {
      const v = pz.pegatinas.map((i) => r[i]);
      const antes = pz.pegatinas.map((i) => s0[i]);
      if (v.every((x, k) => x === antes[k])) continue;
      const misma = [...v].sort().join() === [...antes].sort().join();
      cambios.push({ ...pz, como: misma ? 'gira' : 'mueve' });
    }
    /** @type {Record<string, number>} */
    const porTipo = {};
    for (const c of cambios) porTipo[c.tipo] = (porTipo[c.tipo] || 0) + 1;
    return { r, cambios, porTipo };
  }
  /**
   * Piezas de una capa (las que tocan la cara) de un tipo que, tras el algoritmo, no enseñan el color de esa cara en
   * ella (aristas volteadas, esquinas giradas, piezas de otra capa…). @param {string} alg @param {string} cara @param {string} tipo
   */
  function sinColorDeCara(alg, cara, tipo) {
    const r = colores(alg);
    const c = caras.indexOf(cara);
    return piezas.filter((pz) => pz.tipo === tipo && pz.caras.includes(cara))
      .filter((pz) => pz.pegatinas.some((i) => s0[i] === c && r[i] !== c)).length;
  }
  /** Colores tras el algoritmo (desde el resuelto; vuelto a sujetar si gira el cubo entero). @param {string} alg */
  function colores(alg) {
    const movs = p.parsear(alg.trim());
    const r = /** @type {number[]} */ (p.aplicarSecuencia(s0.slice(), movs));
    if (!esCubo || !movs.some((m) => /^[xyz]/.test(m))) return r;
    let mejor = r, n = Infinity;
    for (const rot of ROTACIONES) {
      const e = rot ? /** @type {number[]} */ (p.aplicarSecuencia(r.slice(), p.parsear(rot))) : r;
      const d = e.reduce((a, x, i) => a + (x !== s0[i] ? 1 : 0), 0);
      if (d < n) { n = d; mejor = e; }
    }
    return mejor;
  }
  /** Pegatinas de una cara (por su color en el resuelto). @param {string} cara */
  const pegatinasCara = (cara) => ident.filter((i) => caras[s0[i]] === cara);
  /** Orden del algoritmo (veces hasta volver al resuelto), hasta `max`. @param {string} alg */
  function orden(alg, max = 2000) {
    const movs = p.parsear(alg);
    let e = ident.slice();
    for (let k = 1; k <= max; k++) {
      e = /** @type {number[]} */ (p.aplicarSecuencia(e, movs));
      if (e.every((x, i) => x === i)) return k;
    }
    return Infinity;
  }
  /** Piezas de cada tipo que cambian de sitio o giran, también si llega otra igual (siguiendo cada pegatina por separado). @param {string} alg */
  function movidas(alg) {
    const movs = p.parsear(alg);
    /** @type {Record<string, number>} */
    const r = {};
    for (const pz of piezas) if (pz.pegatinas.some((i) => /** @type {number[]} */ (p.aplicarSecuencia(ident.map((x) => (x === i ? 1 : 0)), movs))[i] !== 1)) r[pz.tipo] = (r[pz.tipo] || 0) + 1;
    return r;
  }
  return { p, s0, movidas, piezas, caras, efecto, colores, pegatinasCara, orden, sinColorDeCara };
}
