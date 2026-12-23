// Shape mods (noche 16): fase de centros del solver.
//
// Tras Kociemba (que ya deja cada centro con un número par de cuartos de vuelta de más: lo exige su
// gancho `aceptar`), lo que falta son medias vueltas de centros. Se arreglan con algoritmos PUROS: no
// mueven ninguna esquina ni arista, solo giran centros 180°. Se encontraron por búsqueda
// (meet-in-the-middle de todas las secuencias de hasta 5 + 7 giros; ver DECISIONES.md, «Noche 16»):
//   - dos centros 180° en 10 giros (vecinos y opuestos), un centro 180° en 12 y cuatro (los de un ecuador) en 12;
//   - NINGUNO de 90° en 12 giros o menos (por eso la paridad de los cuartos de vuelta la arregla Kociemba).
// Al crear la tabla se comprueba cada algoritmo (piezas intactas y giro de centros esperado) y se
// generan sus conjugados por las 24 rotaciones del cubo (cambiar el nombre de las caras). Con eso,
// Dijkstra sobre las 2⁶ combinaciones de medias vueltas da la secuencia más corta de algoritmos.
//
// Cuartos de vuelta: cerca del resuelto (p. ej. las piezas en su sitio y dos centros vecinos a 90°) Kociemba no
// encuentra soluciones con la paridad pedida, y se usa otra tabla con todos los giros de centros (hasta 4⁶),
// con algoritmos puros de 14 y 16 giros. Son de la forma X·Y·X⁻¹·Z: X son tres giros de capas del medio (dos
// caras opuestas cada uno), que llevan otra capa al sitio de la que gira Y; Z deshace en las piezas lo que
// hizo Y, y solo quedan girados los centros. Se hallaron probando todos los X de hasta cuatro.

import { MOV_CUBO, NOMBRES_MOV, multiplicar, cuboResuelto } from './kociemba.js';
import { CARAS, DIR, matRot, mv, mm, ID3 } from './shapemod-geo.js';

/** Algoritmos puros de centros (Δ = medias vueltas por cara, orden U R F D L B). */
export const ALGORITMOS_CENTROS = [
  { algoritmo: 'U R2 F2 L2 U\' D F2 R2 B2 D\'', delta: [0, 0, 0, 0, 2, 2] },        // L y B (vecinos)
  { algoritmo: 'U2 R2 F2 B2 L2 D2 L2 B2 F2 R2', delta: [2, 0, 0, 2, 0, 0] },         // U y D (opuestos)
  { algoritmo: 'U R L U2 R\' L\' U L R U2 L\' R\'', delta: [2, 0, 0, 0, 0, 0] },     // solo U
];

/** Algoritmos puros con cuartos de vuelta (Δ en cuartos de vuelta por cara, orden U R F D L B). */
export const ALGORITMOS_CUARTOS = [
  { algoritmo: 'U D\' R L\' F B\' U B F\' L R\' D U\' F\'', delta: [1, 0, 3, 0, 0, 0] },            // dos vecinos
  { algoritmo: 'U D\' R2 L2 U D\' F D U\' L2 R2 D U\' B\'', delta: [0, 0, 1, 0, 0, 3] },          // dos opuestos
  { algoritmo: 'U D\' R L\' F B\' U D B F\' L R\' D U\' F\' B\'', delta: [1, 0, 3, 1, 0, 3] },    // cuatro (un ecuador)
  { algoritmo: 'U D\' R L\' F B\' U D\' B F\' L R\' D U\' F\' B', delta: [1, 0, 3, 3, 0, 1] },
  { algoritmo: 'U D\' R L\' F B\' U D2 B F\' L R\' D U\' F\' B2', delta: [1, 0, 3, 2, 0, 2] },   // dos a 90° y dos a 180°
];

const iguales = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);

/** Δ de centros (cuartos de vuelta mod 4 por cara) de una secuencia, y si deja las piezas en su sitio. */
export function efectoSecuencia(movs) {
  let c = cuboResuelto();
  const d = [0, 0, 0, 0, 0, 0];
  for (const m of movs) {
    const i = NOMBRES_MOV.indexOf(m);
    if (i < 0) throw new Error(`Movimiento no válido: "${m}"`);
    c = multiplicar(c, MOV_CUBO[i]);
    d[(i / 3) | 0] = (d[(i / 3) | 0] + (i % 3) + 1) % 4;
  }
  const puro = c.cp.every((x, i) => x === i) && c.ep.every((x, i) => x === i) && c.co.every((x) => !x) && c.eo.every((x) => !x);
  return { delta: d, puro };
}

/** @param {number[]} periodos periodo visible de la orientación de cada centro (1, 2 o 4) */
export function crearTablaCentros(periodos) {
  // rotaciones del cubo como permutaciones de caras
  const rots = [ID3];
  const vistos = new Set([ID3.flat().join()]);
  for (let i = 0; i < rots.length; i++) for (const g of [matRot([1, 0, 0], -Math.PI / 2), matRot([0, 1, 0], -Math.PI / 2)]) {
    const M = mm(g, rots[i]);
    if (!vistos.has(M.flat().join())) { vistos.add(M.flat().join()); rots.push(M); }
  }
  const caraDe = (R, f) => CARAS.find((g) => iguales(DIR[g], mv(R, DIR[f])));
  /** macros: cada algoritmo y sus conjugados (comprobados) */
  function crearMacros(algoritmos) {
    const macros = [];
    const claves = new Set();
    for (const a of algoritmos) {
      const ef = efectoSecuencia(a.algoritmo.split(' '));
      if (!ef.puro || ef.delta.join() !== a.delta.join()) throw new Error(`Algoritmo de centros incorrecto: ${a.algoritmo}`);
      for (const R of rots) {
        const movs = a.algoritmo.split(' ').map((m) => caraDe(R, m[0]) + m.slice(1));
        const { delta, puro } = efectoSecuencia(movs);
        if (!puro) throw new Error('conjugado de centros no puro');
        const clave = delta.join();
        if (claves.has(clave + movs.length)) continue;
        claves.add(clave + movs.length);
        macros.push({ movs, delta });
      }
    }
    return macros;
  }
  const macros = crearMacros(ALGORITMOS_CENTROS);
  // Dijkstra sobre las medias vueltas de los centros con periodo 4 (los de periodo 2 o 1 no ven una media vuelta)
  const usa = periodos.map((p) => p === 4);
  const indice = (d) => d.reduce((s, x, f) => s | (usa[f] && x % 4 === 2 ? 1 << f : 0), 0);
  const N = 64;
  const dist = new Array(N).fill(Infinity), prev = new Array(N).fill(null);
  dist[0] = 0;
  const hecho = new Array(N).fill(false);
  for (;;) {
    let u = -1;
    for (let i = 0; i < N; i++) if (!hecho[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) break;
    hecho[u] = true;
    for (const m of macros) {
      const v = u ^ indice(m.delta);
      if (dist[u] + m.movs.length < dist[v]) { dist[v] = dist[u] + m.movs.length; prev[v] = { u, m }; }
    }
  }
  /** Tabla con cuartos de vuelta: todos los giros de los centros que se ven (se crea la primera vez que hace falta). */
  function crearCuartos() {
    const todas = [...macros, ...crearMacros(ALGORITMOS_CUARTOS)];
    const codigo = (d) => d.reduce((s, x, f) => s * periodos[f] + (x % periodos[f]), 0);
    const total = periodos.reduce((a, p) => a * p, 1);
    const coste = new Array(total).fill(Infinity), anterior = new Array(total).fill(null);
    coste[0] = 0;
    // Dijkstra por niveles (los costes son enteros pequeños)
    const niveles = [[[0, 0, 0, 0, 0, 0]]];
    for (let n = 0; n < niveles.length; n++) for (const d of niveles[n] || []) {
      if (coste[codigo(d)] !== n) continue;
      for (const m of todas) {
        const d2 = d.map((x, f) => (x + m.delta[f]) % periodos[f]);
        const v = codigo(d2), c = n + m.movs.length;
        if (c < coste[v]) { coste[v] = c; anterior[v] = { u: codigo(d), m }; (niveles[c] ||= []).push(d2); }
      }
    }
    return {
      /** giros de la fase de centros para `falta` (cuartos de vuelta por cara; Infinity si es imposible) */
      coste: (falta) => coste[codigo(falta)],
      secuencia(falta) {
        const r = [];
        let v = codigo(falta);
        if (coste[v] === Infinity) throw new Error('Giro de centros imposible');
        while (v) { const p = anterior[v]; r.unshift(...p.m.movs); v = p.u; }
        return r;
      },
    };
  }
  let cuartos = null;
  return {
    macros,
    cuartos: () => (cuartos ||= crearCuartos()),
    /** giros de la fase de centros para `falta` (cuartos de vuelta por cara; tienen que ser pares) */
    coste: (falta) => dist[indice(falta)],
    secuencia(falta) {
      if (falta.some((x, f) => periodos[f] > 1 && x % 2)) throw new Error('La fase de centros solo arregla medias vueltas');
      let v = indice(falta);
      const r = [];
      while (v) { const p = prev[v]; r.unshift(...p.m.movs); v = p.u; }
      return r;
    },
  };
}
