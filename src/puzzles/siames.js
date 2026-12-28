// @ts-check
// Siamese Cubes (sesión «Siamese Cubes», 20/12/2026): dos 3x3 que comparten un bloque de piezas.
//
// crearSiames({ id, nombre, desplazamiento }): el cubo A ocupa la rejilla 3x3x3 (x de izquierda a derecha,
// y de abajo arriba, z de delante a atrás, de 0 a 2) y el B, la misma rejilla desplazada. Todo sale de la
// geometría:
//  - el bloque compartido = los cubitos de los dos cubos; no se mueve nunca;
//  - una capa (de cualquiera de los dos cubos) gira si no contiene ningún cubito del bloque; las capas
//    anchas (L + M = Lw…) también, si sus dos capas giran;
//  - pegatinas = las caras de los cubitos que no tocan otro cubito de la unión (las del bloque, una vez).
// Estado = colores de esas pegatinas. Cada mitad, con sus 54 pegatinas de un 3x3 (las tapadas son del
// bloque y no cambian), es un grupo de permutaciones fijo: se valida con Schreier–Sims y se resuelve con
// siames-solver.js (dos fases). La mitad B es la A girada (y2 en el Siamese 3, z2 en el Siamese 6): se
// resuelve con las mismas tablas, conjugando el estado por esa rotación.
//
// Colores: los del 3x3, con los dos cubos sujetos igual; `colores` dice cuál lleva cada cara (U R F D L B).
//
// Notación: los giros del cubo A, como en el 3x3 (L, M, Lw, F2…); los del cubo B, con una «b» delante
// (bR = R del cubo B, bM' = M' del cubo B). M sigue a L, E a D y S a F, como siempre.

import { definirPuzzle } from '../core/puzzle.js';
import { geometriaNxN, PALETA_CUBO, pegatinasRedNxN, CARAS } from './nxn.js';
import { componer, invertir as invertirPerm, aplicarPerm } from '../core/perm.js';
import { piezasCubo, NOMBRES_ESQUINAS, NOMBRES_ARISTAS } from './cubo-comun.js';
import { crearModeloPiezas } from '../core/piezas.js';
import { svgDePegatinas } from '../core/render.js';
import { crearSolverMitad } from './siames-solver.js';

/**
 * @import { EstadoPegatinas, ResultadoResolver, Rng, Movimiento, Pegatina3D, Geometria3D, ParteGiro3D, Vec3, Validacion } from '../core/tipos.js'
 */

// Ejes de la rejilla: 0 = x (L→R), 1 = y (D→U), 2 = z (F→B). Nombre de cada capa (0, 1, 2) de cada eje.
const CAPAS = [['L', 'M', 'R'], ['D', 'E', 'U'], ['F', 'S', 'B']];
// Normal (en la rejilla) de cada cara del 3x3 (orden U R F D L B de nxn.js)
const NORMAL_REJILLA = [[0, 1, 0], [1, 0, 0], [0, 0, -1], [0, -1, 0], [-1, 0, 0], [0, 0, 1]];

const geo = geometriaNxN(3);
const RESUELTO54 = /** @type {number[]} */ ([]);
for (let f = 0; f < 6; f++) for (let i = 0; i < 9; i++) RESUELTO54.push(f);

/** Cubito (rejilla 0..2) y cara de una pegatina del 3x3. @param {number} i */
function rejillaDe(i) {
  const [X, Y, Z] = geo.pos[i].map((/** @type {number} */ v) => Math.sign(v) * Math.min(Math.abs(v), 2));
  return { g: [X / 2 + 1, Y / 2 + 1, 1 - Z / 2], cara: Math.floor(i / 9) };
}
const REJ = Array.from({ length: 54 }, (_, i) => rejillaDe(i));
const clave = (/** @type {number[]} */ v) => v.join(',');

/**
 * Permutación (54) de un cuarto de vuelta de una capa suelta o ancha, en el sentido de su cara.
 * @param {number} eje @param {number | 'ancha-neg' | 'ancha-pos'} capa @returns {number[]}
 */
function permCapa(eje, capa) {
  const q = (/** @type {string} */ c, /** @type {number} */ p) => geo.cuarto(c, p);
  const caraNeg = ['L', 'D', 'F'][eje], caraPos = ['R', 'U', 'B'][eje];
  if (capa === 0) return q(caraNeg, 1);
  if (capa === 2) return q(caraPos, 1);
  if (capa === 1) return componer(q(caraNeg, 2), invertirPerm(q(caraNeg, 1))); // M, E, S siguen a L, D, F
  if (capa === 'ancha-neg') return q(caraNeg, 2);
  return q(caraPos, 2);
}

/** Nombre del cubito de la rejilla (UFR, UR, U…), para las piezas. @param {number[]} g */
function nombreCubito(g) {
  const y = ['D', '', 'U'][g[1]], z = ['F', '', 'B'][g[2]], x = ['L', '', 'R'][g[0]];
  return (y + z + x) || 'núcleo';
}

/** Rotaciones del cubo entero (24 permutaciones de las 54 pegatinas). */
function rotacionesCubo() {
  const gen = [geo.rot.x, geo.rot.y, geo.rot.z];
  const id54 = Array.from({ length: 54 }, (_, i) => i);
  /** @type {Map<string, number[]>} */
  const vistas = new Map([[id54.join(), id54]]);
  const cola = [...vistas.values()];
  for (let k = 0; k < cola.length; k++) for (const g of gen) {
    const r = componer(cola[k], g);
    const c = r.join();
    if (!vistas.has(c)) { vistas.set(c, r); cola.push(r); }
  }
  return cola;
}

/**
 * @param {{ id: string, nombre: string, desplazamiento: number[], colores?: string[], costeScramble?: number, descripcion?: string }} def
 *   colores: color (nombre en PALETA_CUBO) de las caras U R F D L B, iguales en los dos cubos; por defecto, los del 3x3
 */
export function crearSiames({ id, nombre, desplazamiento, colores = PALETA_CUBO.map((c) => c.nombre), costeScramble = 2500, descripcion = '' }) {
  const PALETA = colores.map((n) => {
    const c = PALETA_CUBO.find((x) => x.nombre === n);
    if (!c) throw new Error(`${nombre}: color desconocido: ${n}`);
    return { ...c };
  });
  if (new Set(colores).size !== 6) throw new Error(`${nombre}: hacen falta seis colores distintos`);
  const d = desplazamiento;
  const desp = [[0, 0, 0], d];
  // ---------- Cubitos y bloque compartido ----------
  /** @type {Set<string>} */
  const union = new Set();
  /** @type {Set<string>} */
  const bloque = new Set();
  for (let h = 0; h < 2; h++) for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) {
    const k = clave([x + desp[h][0], y + desp[h][1], z + desp[h][2]]);
    if (union.has(k)) bloque.add(k); else union.add(k);
  }
  if (!bloque.size) throw new Error(`${nombre}: los dos cubos no comparten ningún cubito`);
  const mundo = (/** @type {number} */ h, /** @type {number[]} */ g) => [g[0] + desp[h][0], g[1] + desp[h][1], g[2] + desp[h][2]];
  const enBloque = (/** @type {number} */ h, /** @type {number[]} */ g) => bloque.has(clave(mundo(h, g)));

  // ---------- Pegatinas visibles de la unión ----------
  /** @type {number[][]} */
  const mapa = [new Array(54).fill(-1), new Array(54).fill(-1)];
  /** @type {{ h: number, i: number, g: number[], cara: number, bloque: boolean }[]} */
  const peg = [];
  /** @type {Map<string, number>} */
  const porSitio = new Map(); // cubito del mundo + cara -> pegatina (las del bloque se ven desde los dos cubos)
  for (let h = 0; h < 2; h++) for (let i = 0; i < 54; i++) {
    const { g, cara } = REJ[i];
    const w = mundo(h, g), n = NORMAL_REJILLA[cara];
    if (union.has(clave([w[0] + n[0], w[1] + n[1], w[2] + n[2]]))) {
      if (!enBloque(h, g)) throw new Error(`${nombre}: una pegatina que no es del bloque queda tapada`);
      continue; // tapada (del bloque, que no se mueve)
    }
    const k = clave(w) + '|' + cara;
    const ya = porSitio.get(k);
    if (ya !== undefined) { mapa[h][i] = ya; continue; }
    porSitio.set(k, peg.length);
    mapa[h][i] = peg.length;
    peg.push({ h, i, g, cara, bloque: enBloque(h, g) });
  }
  const nP = peg.length;
  const resuelto = peg.map((p) => p.cara);
  const pegBloque = peg.map((p, k) => (p.bloque ? k : -1)).filter((k) => k >= 0);
  // las dos mitades ven las pegatinas del bloque con el mismo color (comprobado, no supuesto)
  for (let h = 0; h < 2; h++) for (let i = 0; i < 54; i++) if (mapa[h][i] >= 0 && resuelto[mapa[h][i]] !== RESUELTO54[i]) throw new Error(`${nombre}: colores del bloque distintos en los dos cubos`);

  // ---------- Giros legales (de la geometría) ----------
  /** @type {{ nombre: string, h: number, eje: number, capas: number[], perm54: number[], perm: number[], cuarto: boolean, capa: number }[]} */
  const giros = [];
  /** @type {Map<string, number>} */
  const giroDe = new Map();
  /** @type {Record<number, Record<number, number[]>>} */
  const libres = { 0: {}, 1: {} };
  for (let h = 0; h < 2; h++) for (let eje = 0; eje < 3; eje++) {
    const capasLibres = [0, 1, 2].filter((c) => {
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const g = [0, 0, 0]; g[eje] = c; g[(eje + 1) % 3] = a; g[(eje + 2) % 3] = b;
        if (enBloque(h, g)) return false;
      }
      return true;
    });
    libres[h][eje] = capasLibres;
    /** @type {{ base: string, capas: number[], P: number[] }[]} */
    const bases = capasLibres.map((c) => ({ base: CAPAS[eje][c], capas: [c], P: permCapa(eje, c) }));
    if (capasLibres.includes(0) && capasLibres.includes(1)) bases.push({ base: CAPAS[eje][0] + 'w', capas: [0, 1], P: permCapa(eje, 'ancha-neg') });
    if (capasLibres.includes(1) && capasLibres.includes(2)) bases.push({ base: CAPAS[eje][2] + 'w', capas: [1, 2], P: permCapa(eje, 'ancha-pos') });
    // capa del solver: las dos capas sueltas son 0 y 1 (en su orden), la ancha 2
    const sueltas = capasLibres;
    for (const { base, capas, P } of bases) {
      const P2 = componer(P, P), P3 = componer(P2, P);
      const capa = capas.length === 2 ? 2 : sueltas.indexOf(capas[0]);
      for (const [suf, Q, cuarto] of /** @type {[string, number[], boolean][]} */ ([['', P, true], ['2', P2, false], ["'", P3, true]])) {
        const nombreGiro = (h ? 'b' : '') + base + suf;
        // en la unión: las pegatinas de esta mitad se mueven; ninguna del bloque puede moverse
        const perm = Array.from({ length: nP }, (_, k) => k);
        for (let i = 0; i < 54; i++) {
          const u = mapa[h][i];
          if (u < 0) { if (Q[i] !== i) throw new Error(`${nombre}: el giro ${nombreGiro} mueve una pegatina tapada`); continue; }
          const v = mapa[h][Q[i]];
          if (v < 0) throw new Error(`${nombre}: el giro ${nombreGiro} saca una pegatina de la vista`);
          perm[u] = v;
        }
        for (const k of pegBloque) if (perm[k] !== k) throw new Error(`${nombre}: el giro ${nombreGiro} mueve el bloque compartido`);
        giroDe.set(nombreGiro, giros.length);
        giros.push({ nombre: nombreGiro, h, eje, capas, perm54: Q, perm, cuarto, capa });
      }
    }
  }
  const nombresGiros = giros.map((g) => g.nombre);
  /** Giros libres de cada cubo (cuartos de vuelta, sin las anchas), para los textos. */
  const girosLibres = [0, 1].map((h) => giros.filter((g) => g.h === h && g.capas.length === 1 && g.cuarto && !g.nombre.endsWith("'")).map((g) => g.nombre));

  // ---------- Solver: tablas de la mitad A; la B, conjugada por una rotación ----------
  const { esquinas, aristas } = piezasCubo(3);
  const centros = [4, 13, 22, 31, 40, 49].map((i) => [i]);
  /** Órbitas de piezas que se mueven en la mitad h (las del bloque, fuera). @param {number} h */
  const orbitasDe = (h) => [
    { nombre: 'esquinas', piezas: esquinas.filter((pz) => !enBloque(h, REJ[pz[0]].g)) },
    { nombre: 'aristas', piezas: aristas.filter((pz) => !enBloque(h, REJ[pz[0]].g)) },
    { nombre: 'centros', piezas: centros.filter((pz) => !enBloque(h, REJ[pz[0]].g)) },
  ];
  const girosMitad = (/** @type {number} */ h) => giros.filter((g) => g.h === h);
  // Rotación ρ (54) que lleva la mitad B a la A: para cada giro a de A, ρ·a·ρ⁻¹ es un giro de B
  const firma = (/** @type {number[]} */ P) => P.join();
  const permsB = new Map(girosMitad(1).map((g) => [firma(g.perm54), g.nombre]));
  let rho = /** @type {number[] | null} */ (null);
  /** @type {Map<string, string>} */
  const deAaB = new Map();
  for (const R of rotacionesCubo()) {
    const Ri = invertirPerm(R);
    const m = new Map();
    let ok = girosMitad(0).length === girosMitad(1).length;
    for (const g of girosMitad(0)) {
      if (!ok) break;
      const Pb = new Array(54);
      for (let j = 0; j < 54; j++) Pb[j] = R[g.perm54[Ri[j]]];
      const nb = permsB.get(firma(Pb));
      if (!nb) ok = false; else m.set(g.nombre, nb);
    }
    if (ok) { rho = R; for (const [a, b] of m) deAaB.set(a, b); break; }
  }
  if (!rho) throw new Error(`${nombre}: las dos mitades no son iguales (no hay una rotación que lleve una a la otra)`);
  const RHO = rho;
  // colores: σ(color de B en ρ(i)) = color de A en i
  const sigma = new Array(6);
  for (let i = 0; i < 54; i++) sigma[RESUELTO54[RHO[i]]] = RESUELTO54[i];
  /** Colores (54) de la mitad B vistos como una mitad A. @param {number[]} c54 */
  const comoA = (c54) => Array.from({ length: 54 }, (_, i) => (c54[RHO[i]] < 0 ? -1 : sigma[c54[RHO[i]]]));

  const libresA = libres[0];
  const ejeCuartos = [0, 1, 2].reduce((m, e) => (libresA[e].length > libresA[m].length ? e : m), 0);
  /** @type {ReturnType<typeof crearSolverMitad> | null} */
  let solver = null;
  function inicializarSolver() {
    if (solver) return solver;
    const carasCuarto = new Set();
    for (let i = 0; i < 54; i++) if (NORMAL_REJILLA[REJ[i].cara][ejeCuartos] !== 0) carasCuarto.add(i);
    solver = crearSolverMitad({
      giros: girosMitad(0).map((g) => ({ nombre: g.nombre, perm: g.perm54, eje: g.eje, capa: g.capa, cuarto: g.cuarto })),
      orbitas: orbitasDe(0), coloresResuelto: RESUELTO54, ejeCuartos, carasCuarto,
    });
    return solver;
  }

  // ---------- Estados de cada mitad ----------
  /** Colores (54) de la mitad h: las pegatinas tapadas son del bloque (su color de siempre). @param {ArrayLike<number>} estado @param {number} h */
  function colores54(estado, h) {
    return Array.from({ length: 54 }, (_, i) => (mapa[h][i] >= 0 ? estado[mapa[h][i]] : RESUELTO54[i]));
  }
  /** @param {number[]} e @param {string} mov */
  function aplicar(e, mov) {
    const k = giroDe.get(mov);
    if (k === undefined) {
      if (/^b?(Lw?|Rw?|Uw?|Dw?|Fw?|Bw?|M|E|S)(2|')?$/.test(mov)) throw new Error(`El giro ${mov} no se puede hacer en el ${nombre}: su capa toca el bloque compartido.`);
      throw new Error(`Movimiento no válido: "${mov}"`);
    }
    return aplicarPerm(e, giros[k].perm);
  }

  // ---------- Validación ----------
  const modeloValidar = [0, 1].map((h) => crearModeloPiezas({ orbitas: orbitasDe(h), movimientos: {}, coloresResuelto: RESUELTO54 }));
  const nombresEsquinas = new Map(esquinas.map((pz, k) => [pz.join(), NOMBRES_ESQUINAS[k]]));
  const nombresAristas = new Map(aristas.map((pz, k) => [pz.join(), NOMBRES_ARISTAS[k]]));
  const piezasBloque = [0, 1].map((h) => [...esquinas, ...aristas].filter((pz) => enBloque(h, REJ[pz[0]].g)));
  const NOMBRE_CUBO = ['cubo A', 'cubo B'];
  const textoColores = (/** @type {number[]} */ cs) => cs.map((c) => (c >= 0 ? PALETA[c].nombre : 'sin pintar')).join('-');
  const nombrePosicion = (/** @type {number[]} */ pz) => nombresEsquinas.get(pz.join()) || nombresAristas.get(pz.join()) || CARAS[Math.floor(pz[0] / 9)];
  const paridad = (/** @type {number[]} */ p) => { let s = 0; const v = new Array(p.length).fill(false); for (let i = 0; i < p.length; i++) { if (v[i]) continue; let j = i, l = 0; while (!v[j]) { v[j] = true; j = p[j]; l++; } s += l - 1; } return s % 2; };

  /**
   * @param {EstadoPegatinas} estado
   * @returns {Validacion}
   */
  function validar(estado) {
    /** @type {string[]} */
    const errores = [];
    if (!Array.isArray(estado) || estado.length !== nP) return { valido: false, errores: ['El estado no tiene el número de pegatinas del puzzle.'] };
    const sinPintar = estado.filter((c) => c < 0 || c > 5).length;
    if (sinPintar) return { valido: false, errores: [`Faltan ${sinPintar} pegatinas por pintar.`] };
    // conteo de colores
    const cuenta = new Array(6).fill(0), debe = new Array(6).fill(0);
    estado.forEach((c) => { cuenta[c]++; });
    resuelto.forEach((c) => { debe[c]++; });
    for (let c = 0; c < 6; c++) if (cuenta[c] !== debe[c]) errores.push(`Hay ${cuenta[c]} pegatinas de color ${PALETA[c].nombre} y tiene que haber ${debe[c]}.`);
    if (errores.length) return { valido: false, errores };
    // el bloque compartido no se mueve nunca
    const malBloque = pegBloque.filter((k) => estado[k] !== resuelto[k]);
    if (malBloque.length) {
      return { valido: false, errores: [`El bloque compartido no se mueve nunca: sus ${pegBloque.length} pegatinas visibles tienen que tener los colores del puzzle resuelto (hay ${malBloque.length} distintas).`] };
    }
    for (let h = 0; h < 2; h++) {
      const c54 = colores54(estado, h);
      const id = modeloValidar[h].identificar(c54);
      const orbs = modeloValidar[h].orbitas;
      for (const e of id.errores) {
        const pz = orbs[e.oi].piezas[e.pos];
        const del = piezasBloque[h].find((b) => b.map((s) => RESUELTO54[s]).slice().sort().join() === e.colores.slice().sort().join());
        if (del) errores.push(`En el ${NOMBRE_CUBO[h]}, la pieza de ${nombrePosicion(pz)} (${textoColores(e.colores)}) es del otro cubo: en el ${NOMBRE_CUBO[h]} esos colores son del bloque compartido, que no se mueve.`);
        else if (e.tipo === 'espejo') errores.push(`En el ${NOMBRE_CUBO[h]}, la pieza de ${nombrePosicion(pz)} (${textoColores(e.colores)}) tiene los colores en un orden imposible (como en un espejo).`);
        else errores.push(`En el ${NOMBRE_CUBO[h]}, la pieza de ${nombrePosicion(pz)} tiene unos colores (${textoColores(e.colores)}) que no son de ninguna pieza.`);
      }
      id.orbitas.forEach((o, oi) => {
        const vistas = new Map();
        o.perm.forEach((k, p) => { if (k >= 0) { if (vistas.has(k)) errores.push(`En el ${NOMBRE_CUBO[h]}, la pieza ${nombrePosicion(orbs[oi].piezas[k])} aparece dos veces (en ${nombrePosicion(orbs[oi].piezas[vistas.get(k)])} y en ${nombrePosicion(orbs[oi].piezas[p])}).`); else vistas.set(k, p); } });
      });
      if (errores.length) continue;
      const [esq, ari, cen] = id.orbitas;
      if (esq.ori.reduce((a, b) => a + b, 0) % 3) { errores.push(`En el ${NOMBRE_CUBO[h]} hay una esquina girada: la suma de los giros de las esquinas tiene que ser múltiplo de tres.`); continue; }
      if (ari.ori.reduce((a, b) => a + b, 0) % 2) { errores.push(`En el ${NOMBRE_CUBO[h]} hay una arista volteada: el número de aristas volteadas tiene que ser par.`); continue; }
      if ((paridad(esq.perm) + paridad(ari.perm) + paridad(cen.perm)) % 2) { errores.push(`En el ${NOMBRE_CUBO[h]} hay dos piezas intercambiadas: la paridad de las esquinas, aristas y centros juntas tiene que ser par.`); continue; }
      const s = inicializarSolverRapido();
      const c = h ? comoA(c54) : c54;
      const idA = s.modelo.identificar(c);
      if (idA.errores.length || !s.cadenaG.contiene(s.permDeEstado(idA.orbitas))) {
        errores.push(`En el ${NOMBRE_CUBO[h]} las piezas no pueden quedar así con los giros que permite el bloque compartido (${girosLibres[h].join(', ')}): ${h ? 'este' : 'este'} estado no se alcanza desde el resuelto.`);
      }
    }
    return errores.length ? { valido: false, errores } : { valido: true, errores: [] };
  }
  // la pertenencia al grupo no necesita las tablas de poda, solo las cadenas de Schreier–Sims; pero
  // se construyen a la vez en crearSolverMitad, así que validar inicializa el solver (en el Worker)
  const inicializarSolverRapido = () => inicializarSolver();

  // ---------- Resolver y mezclar ----------
  const NODOS = 3e6;
  /**
   * Resuelve una mitad (colores de la mitad vistos como A). Devuelve los giros con nombres de A.
   * @param {number[]} cA @param {((f: number) => void) | undefined} alProgreso
   */
  function resolverMitadA(cA, alProgreso) {
    const s = inicializarSolver();
    for (let intento = 0; intento < 3; intento++) {
      const r = s.resolver(cA, { nodosMax: NODOS * (intento + 1), maxFase2: intento < 2 ? 14 : 60, alProgreso });
      if ('movimientos' in r) return r;
      if (r.error !== 'presupuesto') return r;
    }
    return /** @type {{ error: 'presupuesto', nodos: number }} */ ({ error: 'presupuesto', nodos: 0 });
  }
  /** @param {string[]} movsA @param {number} h */
  const traducir = (movsA, h) => (h ? movsA.map((m) => /** @type {string} */ (deAaB.get(m))) : movsA);

  /**
   * @param {EstadoPegatinas} estado
   * @param {{ alProgreso?: (fraccion: number) => void }} [opciones]
   * @returns {ResultadoResolver}
   */
  function resolver(estado, opciones = {}) {
    const t0 = Date.now();
    const v = validar(estado);
    if (!v.valido) return { ok: false, errores: v.errores };
    /** @type {string[][]} */
    const sol = [];
    for (let h = 0; h < 2; h++) {
      const c54 = colores54(estado, h);
      const cA = h ? comoA(c54) : c54;
      const avisar = opciones.alProgreso;
      const r = resolverMitadA(cA, avisar ? (f) => avisar((h + f) / 2) : undefined);
      if (!('movimientos' in r)) return { ok: false, errores: [`No se encontró una solución para el ${NOMBRE_CUBO[h]} dentro del presupuesto de búsqueda.`] };
      sol.push(traducir(r.movimientos, h));
    }
    const movimientos = sol[0].concat(sol[1]);
    // comprobación giro a giro
    let e = estado.slice();
    for (const m of movimientos) e = aplicar(e, m);
    if (!e.every((c, i) => c === resuelto[i])) return { ok: false, errores: ['Error interno: la solución encontrada no resuelve el puzzle.'] };
    /** @type {{ nombre: string, inicio: number, fin: number, grupo: string }[]} */
    const fases = [];
    if (sol[0].length) fases.push({ nombre: 'Cubo A', inicio: 0, fin: sol[0].length, grupo: 'cuboa' });
    if (sol[1].length) fases.push({ nombre: 'Cubo B', inicio: sol[0].length, fin: movimientos.length, grupo: 'cubob' });
    return { ok: true, movimientos, ms: Date.now() - t0, fases };
  }

  /**
   * Scramble: un estado al azar de cada mitad (uniforme en su grupo) y su solución, al revés.
   * @param {Rng} rng
   */
  function generarScramble(rng) {
    const s = inicializarSolver();
    /** @type {string[]} */
    const movs = [];
    for (let h = 0; h < 2; h++) {
      const g = s.cadenaG.aleatorio(rng); // g[p] = a dónde va la pegatina p
      const cA = new Array(54);
      for (let p = 0; p < 54; p++) cA[g[p]] = RESUELTO54[p];
      const r = resolverMitadA(cA, undefined);
      if (!('movimientos' in r)) throw new Error('No se pudo generar el scramble.');
      movs.push(...traducir(r.movimientos, h).slice().reverse().map(invertirMovimiento));
    }
    return movs;
  }

  /** @param {string} m */
  function invertirMovimiento(m) {
    if (m.endsWith('2')) return m;
    if (m.endsWith("'")) return m.slice(0, -1);
    return m + "'";
  }

  // ---------- Vista 3D ----------
  // Coordenadas: las del 3x3 de nxn.js (x = R, y = U, z = F, cubitos de lado 2) con cada mitad desplazada;
  // después, centradas y a escala.
  const aMundo = (/** @type {number} */ h, /** @type {number[]} */ v) => [v[0] + 2 * desp[h][0], v[1] + 2 * desp[h][1], v[2] - 2 * desp[h][2]];
  const todos = peg.map((p) => aMundo(p.h, geo.pos[p.i]));
  const min = [0, 1, 2].map((k) => Math.min(...todos.map((q) => q[k]))), max = [0, 1, 2].map((k) => Math.max(...todos.map((q) => q[k])));
  const centro = [0, 1, 2].map((k) => (min[k] + max[k]) / 2);
  const escala = 1 / Math.max(...[0, 1, 2].map((k) => (max[k] - min[k]) / 2));
  const a3D = (/** @type {number[]} */ v) => /** @type {Vec3} */ ([0, 1, 2].map((k) => (v[k] - centro[k]) * escala));
  const NORMAL_3D = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  /** @type {Pegatina3D[]} */
  const pegatinas3D = peg.map((p, k) => {
    const c = aMundo(p.h, geo.pos[p.i]);
    const n = NORMAL_3D[p.cara];
    const ejes = [0, 1, 2].filter((a) => n[a] === 0);
    const u = [0, 0, 0], w = [0, 0, 0]; u[ejes[0]] = 1; w[ejes[1]] = 1;
    const esquina = (/** @type {number} */ a, /** @type {number} */ b) => a3D([c[0] + a * u[0] + b * w[0], c[1] + a * u[1] + b * w[1], c[2] + a * u[2] + b * w[2]]);
    const pieza = p.bloque ? 'bloque·' + nombreCubito(p.g) : ['A', 'B'][p.h] + '·' + nombreCubito(p.g);
    return { puntos: [esquina(-1, -1), esquina(1, -1), esquina(1, 1), esquina(-1, 1)], normal: /** @type {Vec3} */ (n.slice()), centro: a3D(c), indice: k, pieza };
  });
  const radio = Math.max(...pegatinas3D.flatMap((q) => q.puntos.map((v) => Math.hypot(...v))));
  /** @type {Geometria3D} */
  const geometria = { pegatinas: pegatinas3D, radio, camara: { desde: [0.55, 0.62, 1], arriba: [0, 1, 0] } };
  /** @type {Map<string, ParteGiro3D[]>} */
  const cacheGiro = new Map();
  /** @param {string} mov @returns {ParteGiro3D[]} */
  /** @param {EstadoPegatinas} _estado @param {Movimiento} mov */
  function giro3D(_estado, mov) {
    const k = giroDe.get(mov);
    if (k === undefined) { aplicar([], mov); throw new Error(`Movimiento no válido: "${mov}"`); }
    const hit = cacheGiro.get(mov);
    if (hit) return hit;
    const g = giros[k];
    const pegs = peg.map((p, j) => (p.h === g.h || (p.bloque && false)) && g.capas.includes(p.g[g.eje]) && !p.bloque ? j : -1).filter((j) => j >= 0);
    // pegatinas del bloque vistas desde la otra mitad: nunca giran (el bloque no está en ninguna capa libre)
    const eje = /** @type {Vec3} */ ([0, 0, 0]);
    eje[g.eje] = 1;
    // centro del cubo de esa mitad (en 3D)
    const c = a3D(aMundo(g.h, [0, 0, 0]));
    // sentido: el que lleva cada pegatina a donde dice la permutación
    const veces = g.nombre.endsWith('2') ? 2 : g.nombre.endsWith("'") ? 3 : 1;
    let angulo = 0;
    for (const s of [1, -1]) {
      const a = s * (Math.PI / 2) * (veces === 3 ? -1 : veces);
      if (pegs.every((j) => {
        const destino = g.perm.indexOf(j); // pegatina j va a `destino` (nuevo[destino] = viejo[j])
        const p0 = pegatinas3D[j].centro || [0, 0, 0], q = pegatinas3D[destino].centro || [0, 0, 0];
        const r = rotar(/** @type {Vec3} */ ([p0[0] - c[0], p0[1] - c[1], p0[2] - c[2]]), eje, a);
        return Math.hypot(r[0] + c[0] - q[0], r[1] + c[1] - q[1], r[2] + c[2] - q[2]) < 1e-6;
      })) { angulo = a; break; }
    }
    if (!angulo) throw new Error(`${nombre}: no se encontró el sentido del giro ${mov}`);
    const partes = [{ eje, angulo, pegatinas: pegs, centro: c }];
    cacheGiro.set(mov, partes);
    return partes;
  }

  // ---------- Dibujo 2D: el desarrollo de cada cubo, uno al lado del otro ----------
  const red = pegatinasRedNxN(3);
  const anchoRed = Math.max(...red.flatMap((/** @type {{ poligono: number[][] }} */ q) => q.poligono.map((v) => v[0]))) + 1.6;
  const desplazarRed = (/** @type {number} */ h) => (/** @type {number[][]} */ pol) => pol.map(([x, y]) => [x + h * anchoRed, y]);
  const pegatinas2D = peg.map((p) => ({ poligono: desplazarRed(p.h)(red[p.i].poligono) }));
  // copias: las pegatinas del bloque en la red del cubo B (si son de A) y las tapadas (fondo)
  /** @type {{ poligono: number[][], k: number }[]} */
  const copias = [];
  /** @type {number[][][]} */
  const tapadas = [];
  for (let h = 0; h < 2; h++) for (let i = 0; i < 54; i++) {
    const u = mapa[h][i];
    const pol = desplazarRed(h)(red[i].poligono);
    if (u < 0) tapadas.push(pol);
    else if (peg[u].h !== h) copias.push({ poligono: pol, k: u });
  }
  const editables = new Set(peg.map((p, k) => (p.bloque ? -1 : k)).filter((k) => k >= 0));
  /** Pegatina que ningún giro mueve. @param {number} k */
  const quieta = (k) => !giros.some((g) => g.perm[k] !== k);
  const centrosQuietos = peg.some((p, k) => !p.bloque && quieta(k));
  const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  /** @param {EstadoPegatinas} estado @param {any} [opciones] */
  function renderizar(estado, opciones = {}) {
    const paleta = opciones.paleta || PALETA;
    let svg = svgDePegatinas(pegatinas2D, estado, paleta, { ...opciones, editables: opciones.editables || editables, fondos: tapadas.concat(copias.map((c) => c.poligono)) });
    // el bloque compartido: contorno discontinuo fino encima (sin tapar el color) en las dos redes; en la del cubo B,
    // copias de las pegatinas de A (no se pintan: se editan en la red de A)
    const punteado = (/** @type {number[][]} */ pol, /** @type {string} */ relleno) => `<polygon points="${pol.map(([x, y]) => r2(x) + ',' + r2(y)).join(' ')}" fill="${relleno}" stroke="currentColor" stroke-width="0.09" stroke-dasharray="0.22 0.14" pointer-events="none"/>`;
    // marca del bloque dentro de la pegatina (se ve sobre cualquier color y en los dos temas): cuadro reducido con
    // trazo blanco debajo y discontinuo negro encima
    const marca = (/** @type {number[][]} */ pol) => {
      const cx = pol.reduce((s, v) => s + v[0], 0) / pol.length, cy = pol.reduce((s, v) => s + v[1], 0) / pol.length;
      const pts = pol.map(([x, y]) => r2(cx + (x - cx) * 0.55) + ',' + r2(cy + (y - cy) * 0.55)).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="#fff" stroke-width="0.12" pointer-events="none"/><polygon points="${pts}" fill="none" stroke="#111" stroke-width="0.07" stroke-dasharray="0.12 0.08" pointer-events="none"/>`;
    };
    let extra = '';
    for (const k of pegBloque) extra += marca(pegatinas2D[k].poligono);
    for (const c of copias) {
      const col = estado[c.k] >= 0 && paleta[estado[c.k]] ? paleta[estado[c.k]].hex : '#3a3a40';
      extra += punteado(c.poligono, col) + marca(c.poligono);
    }
    for (let h = 0; h < 2; h++) extra += `<text x="${r2(h * anchoRed + 0.1)}" y="0.9" font-size="0.75" font-weight="600" fill="currentColor">Cubo ${'AB'[h]}</text>`;
    svg = svg.replace('</svg>', extra + '</svg>');
    return svg;
  }

  // ---------- Notación y textos ----------
  const ayuda = `Giros del cubo A como en el 3x3; los del cubo B llevan una b delante (bR = R del cubo B, bM' = M' del cubo B). Giran: cubo A ${girosLibres[0].join(', ')}; cubo B ${girosLibres[1].map((m) => m.slice(1)).join(', ')} (y sus capas anchas).`;

  return definirPuzzle({
    id, nombre,
    descripcion: descripcion || `Dos 3x3 que comparten un bloque de ${bloque.size} piezas que no se mueve nunca. ${ayuda}`,
    capacidades: { scramble: true, validar: true, resolver: true, editar: true },
    paleta: PALETA,
    costeScramble,
    estadoResuelto: () => /** @type {EstadoPegatinas} */ (resuelto.slice()),
    aplicarMovimiento: (e, mov) => /** @type {EstadoPegatinas} */ (aplicar(/** @type {number[]} */ (e), mov)),
    estaResuelto: (e) => e.every((/** @type {number} */ c, /** @type {number} */ i) => c === resuelto[i]),
    invertirMovimiento,
    infoMovimiento(mov) {
      const k = giroDe.get(mov);
      if (k === undefined) { aplicar([], mov); throw new Error(`Movimiento no válido: "${mov}"`); }
      const g = giros[k];
      return { eje: g.h * 3 + g.eje, clave: g.capas.join('') };
    },
    buscarRedundancia(movs) {
      // en un tramo de un mismo eje de un mismo cubo: cada capa como mucho una vez (capas sueltas o la ancha)
      let eje = -1;
      /** @type {Set<number>} */
      let usadas = new Set();
      for (let i = 0; i < movs.length; i++) {
        const k = giroDe.get(movs[i]);
        if (k === undefined) return `movimiento no válido en la posición ${i + 1} (${movs[i]})`;
        const g = giros[k];
        const e = g.h * 3 + g.eje;
        if (e !== eje) { eje = e; usadas = new Set(); }
        if (g.capas.some((c) => usadas.has(c))) return `movimiento redundante en la posición ${i + 1} (${movs[i]})`;
        g.capas.forEach((c) => usadas.add(c));
      }
      return null;
    },
    generarScramble,
    tipoScramble: 'estado aleatorio',
    notaScramble: () => ayuda,
    inicializar() { const t0 = Date.now(); inicializarSolver(); return { ms: Date.now() - t0 }; },
    estaInicializado: () => !!solver,
    avisoInicializacion: 'Generando las tablas del solver (unos segundos la primera vez)…',
    progresoResolver: true,
    validar,
    resolver,
    renderizar,
    pegatinasEditables: () => [...editables],
    vista3D: (estado) => ({ geometria, colores: Array.from(estado, (c) => (c == null ? -1 : c)) }),
    giro3D,
    colocarPiezas: {
      // (centrosQuietos: centros que ningún giro mueve, aparte del bloque; el Siamese 6 tiene dos)
      generadores: giros.filter((g) => g.cuarto && !g.nombre.endsWith("'")).map((g) => g.nombre),
      // una sección de la bandeja por cubo y tipo (las piezas no pasan de un cubo al otro: sus órbitas ya lo separan);
      // las que no se mueven (las pegatinas que se ven del bloque y, en el Siamese 6, los centros L de A y R de B), juntas
      nombreTipo: (/** @type {number[]} */ t) => {
        const tipo = /** @type {[string, string][]} */ ([['Centros', 'centro'], ['Aristas', 'arista'], ['Esquinas', 'esquina']])[t.length - 1];
        if (!tipo) return null;
        if (peg[t[0]].bloque || quieta(t[0])) return [centrosQuietos ? 'Piezas fijas (bloque compartido y centros que no giran)' : 'Piezas fijas (bloque compartido)', 'pieza fija'];
        return [`${tipo[0]} del cubo ${'AB'[peg[t[0]].h]}`, `${tipo[1]} del cubo ${'AB'[peg[t[0]].h]}`];
      },
    },
    // propios
    siames: { desplazamiento: d, bloque: [...bloque], giros: nombresGiros, girosLibres, mapa, peg, pegBloque, comoA, colores54, deAaB, rho: RHO, solver: () => inicializarSolver(), ayuda },
  });
}

/** Giro de v alrededor del eje unitario `e` (regla de la mano derecha). @param {Vec3} v @param {Vec3} e @param {number} a @returns {Vec3} */
function rotar(v, e, a) {
  const c = Math.cos(a), s = Math.sin(a);
  const d = v[0] * e[0] + v[1] * e[1] + v[2] * e[2];
  const x = [e[1] * v[2] - e[2] * v[1], e[2] * v[0] - e[0] * v[2], e[0] * v[1] - e[1] * v[0]];
  return [0, 1, 2].map((k) => v[k] * c + x[k] * s + e[k] * d * (1 - c));
}
