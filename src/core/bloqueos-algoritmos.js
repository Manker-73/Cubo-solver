// @ts-check
// Algoritmos útiles para un cubo bandaged (sesión «conmutadores y conjugados para tu 3x3 bandaged»): secuencias
// cortas, legales en cada giro desde la forma resuelta, que vuelven a dejar cada bloque en su sitio y mueven muy pocas
// piezas sueltas. Tipos: 3-ciclo de aristas, 3-ciclo de esquinas, girar dos esquinas, voltear dos aristas, dos parejas
// de esquinas y dos parejas de aristas. (Una pareja de esquinas y otra de aristas no: es impar en las esquinas y en las
// aristas, y un conmutador, sus potencias y sus conjugados son siempre pares; ver DECISIONES.md.)
//
// Cómo se buscan (todo con un presupuesto de PASOS, no de tiempo: la misma configuración da lo mismo en cualquier
// máquina):
//  1. Conmutadores [A, B] con B un giro de cara y A una secuencia legal desde el resuelto, por profundización iterativa
//     (primero las A más cortas). Filtro necesario antes de probar nada: si A mete d piezas en la capa de B que no
//     estaban en ella, el conmutador mueve al menos 2·d piezas (las d que entran y las d que salen de la capa: ver
//     DECISIONES.md); como los tipos mueven como mucho 4, solo se prueban las A con d ≤ 2 para esa cara.
//  2. Potencias de conmutadores muy cortos ((R U R' U') ×3 con una barra: dos parejas de esquinas).
//  3. Conjugados [S: X] de los mejores de cada tipo, con S corto: X tiene que seguir siendo legal después de S y
//     devolver la forma de después de S.
// Cada secuencia se aplica giro a giro con la legalidad del modelo; además, antes de devolverla, comprobarAlgoritmo la
// vuelve a aplicar con el puzzle (puzzleConBloqueos.aplicarMovimiento, que lanza un error con un giro ilegal) y
// comprueba con los colores que hace exactamente lo que dice su tipo. Si no, no se devuelve.
//
// Lo que no se encuentra se explica con el grupo de la fase 2 (las secuencias que salen de la forma resuelta y vuelven a
// ella; bloqueos.js lo construye con Schreier–Sims): para cada tipo se prueban todos sus elementos posibles (p. ej.
// todos los 3-ciclos de esquinas sueltas, con todas las orientaciones) con la cadena de estabilizadores. Si ninguno
// pertenece, el tipo es imposible con esos bloques (demostrado); si alguno pertenece, existe aunque no sea corto.
// Solo 3x3 (el modelo es genérico, pero los tipos hablan de esquinas y aristas de un 3x3).

import { crearCadena } from './schreier.js';
import { caminoOptimo, distanciaOptima } from './bloqueos.js';

/** @import { EstadoPegatinas, PuzzleVendado, FaseAnalisis } from './tipos.js' */
/** @typedef {import('./bloqueos.js').ModeloBloqueos} ModeloBloqueos */

/**
 * Tipos de algoritmo, en el orden en que se muestran.
 * @type {ReadonlyArray<{ id: TipoAlgoritmo, nombre: string, explicacion: string, pieza: 'esquina' | 'arista' }>}
 */
export const TIPOS_ALGORITMO = [
  { id: 'aristas3', nombre: '3-ciclo de aristas', explicacion: 'mueve solo tres aristas, en ciclo', pieza: 'arista' },
  { id: 'esquinas3', nombre: '3-ciclo de esquinas', explicacion: 'mueve solo tres esquinas, en ciclo', pieza: 'esquina' },
  { id: 'giro2esquinas', nombre: 'Girar dos esquinas', explicacion: 'gira dos esquinas en su sitio sin mover nada más', pieza: 'esquina' },
  { id: 'volteo2aristas', nombre: 'Voltear dos aristas', explicacion: 'voltea dos aristas en su sitio sin mover nada más', pieza: 'arista' },
  { id: 'parejasEsquinas', nombre: 'Dos parejas de esquinas', explicacion: 'cambia entre sí dos parejas de esquinas sin mover nada más', pieza: 'esquina' },
  { id: 'parejasAristas', nombre: 'Dos parejas de aristas', explicacion: 'cambia entre sí dos parejas de aristas sin mover nada más', pieza: 'arista' },
];

/** @typedef {'conmutador' | 'conjugado' | 'potencia' | 'optimo'} ClaseAlgoritmo */
/** @typedef {'aristas3' | 'esquinas3' | 'giro2esquinas' | 'volteo2aristas' | 'parejasEsquinas' | 'parejasAristas'} TipoAlgoritmo */
/**
 * Lo que hace un algoritmo: ciclos de posiciones (la pieza de la primera va a la segunda…) y piezas que giran o se
 * voltean en su sitio, con las claves de las piezas (UFR, UF…).
 * @typedef {{ tipo: TipoAlgoritmo, ciclos: string[][], giran: string[] }} EfectoBandaged
 */
/**
 * Forma de un algoritmo: conmutador [A, B], conjugado [S: X] o potencia (W) ×k. Palabras con índices de giro.
 * @typedef {{ clase: 'conmutador', A: number[], B: number[] } | { clase: 'conjugado', S: number[], X: Forma } | { clase: 'potencia', W: number[], k: number } | { clase: 'optimo' }} Forma
 */
/**
 * Un algoritmo encontrado (datos puros: pasan por postMessage).
 * @typedef {{ tipo: TipoAlgoritmo, alg: string, largo: number, forma: string, clase: ClaseAlgoritmo,
 *   efecto: EfectoBandaged, descripcion: string }} AlgoritmoBandaged
 */
/**
 * Resultado por tipo. estado: 'encontrados' | 'imposible' (demostrado con el grupo) | 'sin-cortos' (existe, demostrado,
 * pero no dentro del presupuesto) | 'sin-comprobar' (no encontrado y el grupo no es exacto) | 'sin-piezas'.
 * @typedef {{ id: TipoAlgoritmo, nombre: string, estado: 'encontrados' | 'imposible' | 'sin-cortos' | 'sin-comprobar' | 'sin-piezas',
 *   motivo: string, algoritmos: AlgoritmoBandaged[], total: number, minimo?: number, mas?: AlgoritmoBandaged[] }} ResultadoTipo
 */
/**
 * @typedef {{ cara: string, nombre: string, libre: boolean, bloquean: string[][], seLleva: string[][] }} GiroResuelto
 */
/**
 * @typedef {{ ok: true, giros: GiroResuelto[], tipos: ResultadoTipo[], grupo: InfoGrupoAlgoritmos,
 *   trabajo: { pasos: number, presupuesto: number, agotado: boolean, largoA: number, largoS: number, ms: number } } |
 *   { ok: false, errores: string[], giros?: GiroResuelto[] }} ResultadoAlgoritmos
 * @typedef {{ orden: string, exacto: boolean, esquinasSueltas: number, aristasSueltas: number,
 *   colocacionesEsquinas: string, colocacionesAristas: string, estadosEsquinas: string, estadosAristas: string }} InfoGrupoAlgoritmos
 */

/** Presupuesto por defecto (pasos: un giro aplicado a un estado). */
export const PRESUPUESTO_ALGORITMOS = 20000000;
/** Algoritmos de cada tipo que se devuelven (los mejores). */
export const ALGORITMOS_POR_TIPO = 6;
/** Largo máximo de A (conmutadores) y de S (conjugados). */
const MAX_LARGO_A = 20;
const MAX_LARGO_S = 3;
/** Mejores de cada tipo que se conjugan. */
const BASES_CONJUGADO = 4;
/** Algoritmos guardados por tipo (para los conjugados de una pieza). */
const GUARDADOS_POR_TIPO = 40;

const NOMBRES_CARA = /** @type {Record<string, string>} */ ({ U: 'arriba', D: 'abajo', R: 'derecha', L: 'izquierda', F: 'delante', B: 'detrás' });

/** n! como BigInt. @param {number} n */
const factorial = (n) => { let f = 1n; for (let i = 2; i <= n; i++) f *= BigInt(i); return f; };

/**
 * Lo que el buscador necesita del modelo (precalculado una vez por configuración).
 * @param {ModeloBloqueos} mod
 */
function prepararModelo(mod) {
  const sop = mod.soporte;
  const nS = mod.nS, nM = mod.nM, P = sop.puntos;
  const S0 = mod.resuelto;
  // tipo (0 esquina, 1 arista, 2 otro) y si está en un bloque, de cada pieza móvil
  const tipoS = new Int8Array(nS), enBloqueS = new Uint8Array(nS);
  for (let i = 0; i < nS; i++) {
    const k = mod.moviles[i];
    const t = mod.piezas[k].tipo;
    tipoS[i] = t === 'esquina' ? 0 : t === 'arista' ? 1 : 2;
    enBloqueS[i] = mod.enBloque[k] >= 0 ? 1 : 0;
  }
  // caras (familias de los giros de búsqueda), su eje y su capa
  const caras = [...new Set(mod.caraDe)];
  const caraMov = Int8Array.from(mod.caraDe.map((c) => caras.indexOf(c)));
  const ejeCara = caras.map((c) => (sop.ejeDe ? sop.ejeDe(c) : c));
  const ejeMov = Array.from(caraMov, (f) => ejeCara[f]);
  /** @type {number[][]} */
  const movsCara = caras.map(() => []);
  for (let m = 0; m < nM; m++) movsCara[caraMov[m]].push(m);
  // máscara de las caras cuya capa contiene cada punto
  const mascara = new Uint8Array(P);
  caras.forEach((_, f) => { const C = mod.CAPA[movsCara[f][0]]; for (let p = 0; p < P; p++) if (C[p]) mascara[p] |= 1 << f; });
  const mascaraCasa = new Uint8Array(nS);
  for (let i = 0; i < nS; i++) mascaraCasa[i] = mascara[S0[i]];
  // B de los conmutadores: un giro de cara, o dos caras opuestas a la vez (U D', U2 D2…: lo que mueve dos barras
  // paralelas). Los dos mueven todas las piezas de sus capas, que es lo que necesita el filtro (ver arriba).
  /** @type {Array<{ movs: number[], mascara: number, eje: unknown }>} */
  const opcionesB = [];
  caras.forEach((_, f) => { for (const m of movsCara[f]) opcionesB.push({ movs: [m], mascara: 1 << f, eje: ejeCara[f] }); });
  caras.forEach((_, f) => caras.forEach((__, g) => {
    if (g <= f || ejeCara[g] !== ejeCara[f]) return;
    for (const m of movsCara[f]) for (const n of movsCara[g]) opcionesB.push({ movs: [m, n], mascara: (1 << f) | (1 << g), eje: ejeCara[f] });
  }));
  const mascarasB = [...new Set(opcionesB.map((o) => o.mascara))];
  // entra[ahora · 64 + casa]: bits (índices de mascarasB) de las capas de B en las que está ahora una pieza y no en casa
  const entra = new Uint16Array(64 * 64);
  for (let a = 0; a < 64; a++) for (let c = 0; c < 64; c++) {
    let v = 0;
    mascarasB.forEach((mk, j) => { if ((a & mk) && !(c & mk)) v |= 1 << j; });
    entra[a * 64 + c] = v;
  }
  const indiceMascara = new Int8Array(64).fill(-1);
  mascarasB.forEach((mk, j) => { indiceMascara[mk] = j; });
  return { sop, nS, nM, P, S0, tipoS, enBloqueS, caras, caraMov, ejeCara, ejeMov, movsCara, mascara, mascaraCasa, opcionesB, mascarasB, entra, indiceMascara };
}
/** @typedef {ReturnType<typeof prepararModelo>} ModeloAlgoritmos */

/**
 * Efecto de un estado S (desde el resuelto): null si algún bloque no está exactamente en su sitio o si no es uno de los
 * tipos. Devuelve el tipo y los ciclos (índices de pieza).
 * @param {ModeloBloqueos} mod @param {ModeloAlgoritmos} M @param {Int16Array} S
 * @returns {{ tipo: TipoAlgoritmo, ciclos: number[][], giran: number[] } | null}
 */
function clasificar(mod, M, S) {
  const { nS, S0, tipoS, enBloqueS } = M;
  let n = 0;
  for (let i = 0; i < nS; i++) {
    if (S[i] === S0[i]) continue;
    if (enBloqueS[i] || tipoS[i] === 2) return null;
    if (++n > 4) return null;
  }
  if (n < 2) return null;
  // destino (pieza) de cada pieza que cambia
  /** @type {Map<number, number>} */
  const destino = new Map();
  /** @type {number[][]} */
  const giran = [[], []];
  /** @type {number[][]} */
  const mueven = [[], []];
  for (let i = 0; i < nS; i++) {
    if (S[i] === S0[i]) continue;
    const k = mod.moviles[i];
    const d = mod.puntoAPieza[S[i]];
    if (d === k) giran[tipoS[i]].push(k);
    else { destino.set(k, d); mueven[tipoS[i]].push(k); }
  }
  /** @type {number[][]} */
  const ciclos = [];
  /** @type {Set<number>} */
  const visto = new Set();
  for (const k of [...mueven[0], ...mueven[1]]) {
    if (visto.has(k)) continue;
    const c = [k];
    visto.add(k);
    let x = /** @type {number} */ (destino.get(k));
    while (x !== k) {
      if (!destino.has(x)) return null; // (no pasa: una permutación)
      c.push(x); visto.add(x);
      x = /** @type {number} */ (destino.get(x));
    }
    ciclos.push(c);
  }
  const [mE, mA] = mueven, [gE, gA] = giran;
  const lon = ciclos.map((c) => c.length).sort();
  /** @type {TipoAlgoritmo | null} */
  let tipo = null;
  if (!gE.length && !gA.length) {
    if (!mE.length && lon.join() === '3') tipo = 'aristas3';
    else if (!mA.length && lon.join() === '3') tipo = 'esquinas3';
    else if (!mA.length && lon.join() === '2,2') tipo = 'parejasEsquinas';
    else if (!mE.length && lon.join() === '2,2') tipo = 'parejasAristas';
  } else if (!mE.length && !mA.length) {
    if (gE.length === 2 && !gA.length) tipo = 'giro2esquinas';
    else if (gA.length === 2 && !gE.length) tipo = 'volteo2aristas';
  }
  if (!tipo) return null;
  return { tipo, ciclos, giran: [...gE, ...gA] };
}

/**
 * Efecto de un algoritmo a partir de las posiciones de todos los puntos (`donde`, de los colores): lo que comprueba
 * comprobarAlgoritmo, por otro camino que el buscador. null si un bloque se ha movido o no es uno de los tipos.
 * @param {PuzzleVendado<EstadoPegatinas>['soporteBloqueos'] & {}} sop
 * @param {ModeloBloqueos} mod
 * @param {ArrayLike<number>} donde
 * @returns {EfectoBandaged | null}
 */
function efectoDesdeDonde(sop, mod, donde) {
  const piezaDe = new Int16Array(sop.puntos).fill(-1);
  sop.piezas.forEach((pz, k) => pz.puntos.forEach((p) => { piezaDe[p] = k; }));
  /** @type {Map<number, number>} */
  const destino = new Map();
  /** @type {number[]} */
  const giran = [];
  for (let k = 0; k < sop.piezas.length; k++) {
    const pz = sop.piezas[k];
    const quieta = pz.puntos.every((p) => donde[p] === p);
    if (quieta) continue;
    if (mod.enBloque[k] >= 0) return null;
    const d = piezaDe[donde[pz.puntos[0]]];
    if (d === k) giran.push(k); else destino.set(k, d);
  }
  /** @type {number[][]} */
  const ciclos = [];
  /** @type {Set<number>} */
  const visto = new Set();
  for (const k of destino.keys()) {
    if (visto.has(k)) continue;
    const c = [k];
    visto.add(k);
    let x = /** @type {number} */ (destino.get(k));
    while (x !== k) { c.push(x); visto.add(x); x = /** @type {number} */ (destino.get(x)); }
    ciclos.push(c);
  }
  const tipo = (/** @type {number} */ k) => sop.piezas[k].tipo;
  const cE = ciclos.filter((c) => tipo(c[0]) === 'esquina'), cA = ciclos.filter((c) => tipo(c[0]) === 'arista');
  const gE = giran.filter((k) => tipo(k) === 'esquina'), gA = giran.filter((k) => tipo(k) === 'arista');
  if (ciclos.some((c) => tipo(c[0]) !== 'esquina' && tipo(c[0]) !== 'arista') || giran.some((k) => tipo(k) !== 'esquina' && tipo(k) !== 'arista')) return null;
  const lon = (/** @type {number[][]} */ cs) => cs.map((c) => c.length).sort().join();
  /** @type {TipoAlgoritmo | null} */
  let t = null;
  if (!giran.length) {
    if (!cE.length && lon(cA) === '3') t = 'aristas3';
    else if (!cA.length && lon(cE) === '3') t = 'esquinas3';
    else if (!cA.length && lon(cE) === '2,2') t = 'parejasEsquinas';
    else if (!cE.length && lon(cA) === '2,2') t = 'parejasAristas';
  } else if (!ciclos.length) {
    if (gE.length === 2 && !gA.length) t = 'giro2esquinas';
    else if (gA.length === 2 && !gE.length) t = 'volteo2aristas';
  }
  if (!t) return null;
  const clave = (/** @type {number} */ k) => sop.piezas[k].clave;
  return { tipo: t, ciclos: ciclos.map((c) => c.map(clave)), giran: giran.map(clave) };
}

/** Mismo efecto (los ciclos pueden empezar en otra pieza y venir en otro orden). @param {EfectoBandaged} a @param {EfectoBandaged} b */
function mismoEfecto(a, b) {
  if (a.tipo !== b.tipo) return false;
  const normal = (/** @type {string[]} */ c) => { let i = 0; for (let j = 1; j < c.length; j++) if (c[j] < c[i]) i = j; return c.slice(i).concat(c.slice(0, i)).join('>'); };
  const ca = a.ciclos.map(normal).sort().join('|'), cb = b.ciclos.map(normal).sort().join('|');
  return ca === cb && a.giran.slice().sort().join() === b.giran.slice().sort().join();
}

/**
 * Comprueba un algoritmo con el puzzle (no con el modelo del buscador): cada giro con aplicarMovimiento (lanza un error
 * si rompe un bloque), todos los bloques en su sitio al final y el efecto, sacado de los colores, igual al que dice.
 * Devuelve null si está bien, o el motivo.
 * @param {PuzzleVendado<EstadoPegatinas>} p @param {string} alg @param {EfectoBandaged} efecto
 */
export function comprobarAlgoritmo(p, alg, efecto) {
  const sop = p.soporteBloqueos;
  const mod = p.modeloBloqueos;
  if (!sop || !mod) return 'no es un puzzle con bloques';
  let e = p.estadoResuelto();
  try {
    for (const m of p.parsear(alg)) e = p.aplicarMovimiento(e, m);
  } catch (err) { return String(/** @type {Error} */ (err).message || err); }
  const id = sop.identificar(e);
  if (id.errores || !id.donde) return 'estado sin identificar';
  const ef = efectoDesdeDonde(sop, mod, id.donde);
  if (!ef) return 'no deja los bloques en su sitio o mueve más piezas de las que dice';
  if (!mismoEfecto(ef, efecto)) return `hace otra cosa (${ef.tipo}: ${ef.ciclos.map((c) => c.join('→')).join(', ')} ${ef.giran.join(', ')})`;
  return null;
}

/**
 * Giros de cara en el resuelto: si son libres y, si no, qué bloques los impiden (cruzan su capa); y qué bloques se llevan
 * consigo los libres.
 * @param {ModeloBloqueos} mod
 * @returns {GiroResuelto[]}
 */
export function girosEnResuelto(mod) {
  const sop = mod.soporte;
  const caras = [...new Set(mod.caraDe)];
  return caras.map((c) => {
    const m = mod.caraDe.indexOf(c);
    const C = mod.CAPA[m];
    /** @type {string[][]} */
    const bloquean = [];
    /** @type {string[][]} */
    const seLleva = [];
    mod.bloques.forEach((b) => {
      const dentro = b.piezas.map((k) => C[sop.piezas[k].puntos[0]]);
      const claves = b.piezas.map((k) => sop.piezas[k].clave);
      if (dentro.some((x) => x) && dentro.some((x) => !x)) bloquean.push(claves);
      else if (dentro.every((x) => x) && claves.some((k, i) => !mod.fijo[sop.piezas[b.piezas[i]].puntos[0]])) seLleva.push(claves);
    });
    return { cara: c, nombre: NOMBRES_CARA[c] || c, libre: !bloquean.length, bloquean, seLleva };
  });
}

// ---------------------------------------------------------------------------
// Grupo: qué tipos existen (demostrado)
// ---------------------------------------------------------------------------

/**
 * Biyecciones de los puntos de la pieza a en los de la pieza b que conservan la quiralidad (las de las rotaciones del
 * cubo entero que llevan a sobre b): con a = b, la identidad y los giros (volteos) en su sitio.
 * @param {ModeloBloqueos} mod @param {number} a @param {number} b
 */
function biyecciones(mod, a, b) {
  const sop = mod.soporte;
  const pa = sop.piezas[a].puntos, pb = new Set(sop.piezas[b].puntos);
  /** @type {Map<string, number[]>} */
  const vistas = new Map();
  for (const Q of sop.rotaciones) {
    if (!pa.every((p) => pb.has(Q[p]))) continue;
    const img = pa.map((p) => Q[p]);
    vistas.set(img.join(), img);
  }
  return [...vistas.values()];
}

/**
 * Elementos del grupo de la fase 2 de este tipo: prueba todos los candidatos (piezas sueltas, todas las orientaciones)
 * con la cadena de estabilizadores y da los que pertenecen (permutaciones de los puntos). Si no da ninguno y el grupo es
 * exacto, el tipo es imposible con esos bloques.
 * @param {ModeloBloqueos} mod @param {{ contiene(g: Int16Array): boolean }} cadena @param {TipoAlgoritmo} tipo
 * @param {{ pasos: number }} gasto
 * @returns {Generator<Int16Array>}
 */
function* elementosDelTipo(mod, cadena, tipo, gasto) {
  const sop = mod.soporte;
  const P = sop.puntos;
  const sueltas = (/** @type {string} */ t) => sop.piezas.map((pz, k) => ({ pz, k })).filter(({ pz, k }) => pz.tipo === t && mod.enBloque[k] < 0 && !mod.fijo[pz.puntos[0]]).map(({ k }) => k);
  const E = sueltas('esquina'), Ar = sueltas('arista');
  const id = new Int16Array(P); for (let p = 0; p < P; p++) id[p] = p;
  /** @type {Map<string, number[][]>} */
  const cacheB = new Map();
  const bij = (/** @type {number} */ a, /** @type {number} */ b) => { const k = a + ',' + b; let r = cacheB.get(k); if (!r) { r = biyecciones(mod, a, b); cacheB.set(k, r); } return r; };
  /**
   * Todas las combinaciones de biyecciones de una lista de pasos [a, b] (la pieza de a va a b) que están en el grupo;
   * con enGiro, la identidad no vale (la pieza tiene que girar).
   * @param {Array<[number, number]>} pasos @param {boolean} enGiro @returns {Generator<Int16Array>}
   */
  function* probar(pasos, enGiro) {
    const opciones = pasos.map(([a, b]) => bij(a, b).filter((img) => !enGiro || img.some((q, i) => q !== sop.piezas[a].puntos[i])));
    const idx = new Array(pasos.length).fill(0);
    if (opciones.some((o) => !o.length)) return;
    for (;;) {
      const g = id.slice();
      pasos.forEach(([a], j) => { const img = opciones[j][idx[j]]; sop.piezas[a].puntos.forEach((p, i) => { g[p] = img[i]; }); });
      gasto.pasos += 20;
      if (cadena.contiene(g)) yield g;
      let j = 0;
      while (j < pasos.length && ++idx[j] === opciones[j].length) { idx[j] = 0; j++; }
      if (j === pasos.length) return;
    }
  }
  /** @param {number[]} xs @param {number} r @returns {number[][]} */
  const combinaciones = (xs, r) => (r === 0 ? [[]] : xs.flatMap((x, i) => combinaciones(xs.slice(i + 1), r - 1).map((c) => [x, ...c])));
  /** Dos parejas disjuntas de un conjunto de 4. @param {number[]} q @returns {Array<Array<[number, number]>>} */
  const parejas = (q) => [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].map(([a, b, c, d]) => [[q[a], q[b]], [q[b], q[a]], [q[c], q[d]], [q[d], q[c]]]);
  switch (tipo) {
    case 'aristas3': case 'esquinas3': {
      const xs = tipo === 'aristas3' ? Ar : E;
      for (const [a, b, c] of combinaciones(xs, 3)) {
        yield* probar([[a, b], [b, c], [c, a]], false);
        yield* probar([[a, c], [c, b], [b, a]], false);
      }
      return;
    }
    case 'giro2esquinas': case 'volteo2aristas': {
      const xs = tipo === 'giro2esquinas' ? E : Ar;
      for (const [a, b] of combinaciones(xs, 2)) yield* probar([[a, a], [b, b]], true);
      return;
    }
    case 'parejasEsquinas': case 'parejasAristas': {
      const xs = tipo === 'parejasEsquinas' ? E : Ar;
      for (const q of combinaciones(xs, 4)) for (const pasos of parejas(q)) yield* probar(pasos, false);
    }
  }
}

/**
 * Datos del grupo para explicar lo que no se encuentra: cuántas esquinas y aristas sueltas hay y de cuántas maneras se
 * pueden colocar (y colocar y orientar) con secuencias que conservan la forma. Proyecciones de los generadores del
 * grupo de la fase 2 (Schreier–Sims sobre las posiciones de las piezas, y sobre sus pegatinas).
 * @param {ModeloBloqueos} mod @param {{ niveles: Array<{ gens: Int16Array[] }>, orden(): bigint }} cadena @param {boolean} exacto
 * @returns {InfoGrupoAlgoritmos}
 */
function infoGrupo(mod, cadena, exacto) {
  const sop = mod.soporte;
  const gens = cadena.niveles.length ? cadena.niveles[0].gens : [];
  const piezaDe = new Int16Array(sop.puntos).fill(-1);
  sop.piezas.forEach((pz, k) => pz.puntos.forEach((p) => { piezaDe[p] = k; }));
  /** @param {string} t */
  function proyeccion(t) {
    const ks = sop.piezas.map((pz, k) => ({ pz, k })).filter(({ pz, k }) => pz.tipo === t && mod.enBloque[k] < 0 && !mod.fijo[pz.puntos[0]]).map(({ k }) => k);
    const indice = new Map(ks.map((k, i) => [k, i]));
    const pts = ks.flatMap((k) => sop.piezas[k].puntos);
    const indicePt = new Map(pts.map((p, i) => [p, i]));
    const cPos = crearCadena(Math.max(1, ks.length)), cPts = crearCadena(Math.max(1, pts.length));
    for (const g of gens) {
      const gp = new Int16Array(Math.max(1, ks.length)); for (let i = 0; i < gp.length; i++) gp[i] = i;
      ks.forEach((k, i) => { const d = indice.get(piezaDe[g[sop.piezas[k].puntos[0]]]); gp[i] = d === undefined ? i : d; });
      cPos.incluir(gp);
      const gq = new Int16Array(Math.max(1, pts.length)); for (let i = 0; i < gq.length; i++) gq[i] = i;
      pts.forEach((p, i) => { const d = indicePt.get(g[p]); gq[i] = d === undefined ? i : d; });
      cPts.incluir(gq);
    }
    return { sueltas: ks.length, colocaciones: cPos.orden(), estados: cPts.orden() };
  }
  const e = proyeccion('esquina'), a = proyeccion('arista');
  return {
    orden: String(cadena.orden()), exacto,
    esquinasSueltas: e.sueltas, aristasSueltas: a.sueltas,
    colocacionesEsquinas: String(e.colocaciones), colocacionesAristas: String(a.colocaciones),
    estadosEsquinas: String(e.estados), estadosAristas: String(a.estados),
  };
}

/** Número con separador de miles (texto). @param {string} s */
const miles = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/**
 * Por qué no hay algoritmos de un tipo (con el grupo).
 * @param {TipoAlgoritmo} tipo @param {'imposible' | 'sin-cortos' | 'sin-comprobar' | 'sin-piezas'} estado
 * @param {InfoGrupoAlgoritmos} g @param {{ largoA: number, largoS: number }} t
 */
function motivo(tipo, estado, g, t, sueltas = { esquinas: 0, aristas: 0 }) {
  const esq = ['esquinas3', 'giro2esquinas', 'parejasEsquinas'].includes(tipo);
  const ari = ['aristas3', 'volteo2aristas', 'parejasAristas'].includes(tipo);
  const nombre = esq ? 'esquinas' : ari ? 'aristas' : 'piezas';
  const largos = `el buscador ha probado conmutadores [A, B] con A de hasta ${t.largoA} giros y conjugados con preparaciones de hasta ${t.largoS}`;
  if (estado === 'sin-piezas') {
    const n = esq ? sueltas.esquinas : sueltas.aristas, hacen = { esquinas3: 3, aristas3: 3, giro2esquinas: 2, volteo2aristas: 2, parejasEsquinas: 4, parejasAristas: 4 }[tipo];
    return `Hacen falta ${hacen} ${nombre} sueltas, y con estos bloques ${n === 0 ? 'no hay ninguna: todas están en bloques' : `solo hay ${n === 1 ? 'una' : n} (las demás están en bloques)`}.`;
  }
  if (estado === 'sin-cortos') return `Existe (lo demuestra el grupo de las secuencias que conservan la forma), pero no es corto: ${largos}. Prueba a construirlo con un conjugado de otro tipo, o a cambiar la forma a mitad.`;
  if (estado === 'sin-comprobar') return `No se ha encontrado ninguno corto (${largos}), y el grupo de esta configuración no se ha podido calcular entero para saber si existe.`;
  // imposible (demostrado)
  const demo = `Comprobado con el grupo de las secuencias que salen de la forma resuelta y vuelven a ella (Schreier–Sims, ${miles(g.orden)} elementos): ninguno lo hace.`;
  const quietas = (/** @type {string} */ s) => s === '1';
  if (esq && quietas(g.estadosEsquinas)) return `Con estos bloques, las esquinas solo pueden moverse cambiando la forma: toda secuencia que deja la forma igual deja las esquinas en su sitio y sin girar. ${demo}`;
  if (ari && quietas(g.estadosAristas)) return `Con estos bloques, las aristas solo pueden moverse cambiando la forma: toda secuencia que deja la forma igual deja las aristas en su sitio y sin voltear. ${demo}`;
  if (tipo === 'esquinas3') return `Con la forma resuelta, las ${g.esquinasSueltas} esquinas sueltas solo se pueden colocar de ${miles(g.colocacionesEsquinas)} maneras (de ${miles(String(factorial(g.esquinasSueltas)))}), y ningún ciclo de tres sale sin mover además otras piezas. ${demo}`;
  if (tipo === 'aristas3') return `Con la forma resuelta, las ${g.aristasSueltas} aristas sueltas solo se pueden colocar de ${miles(g.colocacionesAristas)} maneras (de ${miles(String(factorial(g.aristasSueltas)))}), y ningún ciclo de tres sale sin mover además otras piezas. ${demo}`;
  if (tipo === 'giro2esquinas') return `Ninguna secuencia que deje la forma igual gira dos esquinas sin mover nada más. ${demo}`;
  if (tipo === 'volteo2aristas') return `Ninguna secuencia que deje la forma igual voltea dos aristas sin mover nada más. ${demo}`;
  return `Ninguna secuencia que deje la forma igual lo hace sin mover nada más. ${demo}`;
}

// ---------------------------------------------------------------------------
// Búsqueda
// ---------------------------------------------------------------------------

/**
 * @typedef {{ presupuesto?: number, porTipo?: number, alProgreso?: (fase: FaseAnalisis, fraccion: number) => void }} OpcionesAlgoritmos
 * @typedef {{ tipo: TipoAlgoritmo, pieza: string, algoritmos: Array<{ alg: string, forma: string }>, maxS?: number, presupuesto?: number }} PedidoConjugado
 * @typedef {{ ok: true, algoritmo: AlgoritmoBandaged | null, yaLaMueve: boolean, pasos: number, maxS: number, agotado: boolean } | { ok: false, errores: string[] }} ResultadoConjugado
 */

/**
 * Busca algoritmos útiles para el puzzle con bloques (3x3). Hace el análisis si no estaba hecho.
 * @param {PuzzleVendado<EstadoPegatinas>} p
 * @param {OpcionesAlgoritmos} [opciones]
 * @returns {ResultadoAlgoritmos}
 */
export function buscarAlgoritmos(p, opciones = {}) {
  const t0 = (globalThis.performance || Date).now();
  const mod = p.modeloBloqueos;
  if (!mod || !p.soporteBloqueos) return { ok: false, errores: ['Este puzzle no tiene bloques.'] };
  if (mod.soporte.N !== 3) return { ok: false, errores: ['El buscador de algoritmos solo es para el 3x3 bandaged.'] };
  if (mod.errores.length) return { ok: false, errores: mod.errores.slice() };
  if (!mod.bloques.length) return { ok: false, errores: ['Sin bloques es un 3x3 normal: mira el tutorial del 3x3.'] };
  const giros = girosEnResuelto(mod);
  if (!giros.some((g) => g.libre)) return { ok: false, errores: ['Con estos bloques no se puede girar ninguna cara: el cubo está totalmente bloqueado.'], giros };
  if (!p.estaInicializado()) p.inicializar(opciones.alProgreso ? { alProgreso: opciones.alProgreso } : undefined); // (fases del análisis)
  // (el análisis interno de bloqueos.js; tras inicializar, el de una configuración válida o el de una con errores)
  const A = /** @type {import('./bloqueos.js').Analisis | { ok: false } | null} */ (p.analisisInterno());
  const presupuesto = opciones.presupuesto || PRESUPUESTO_ALGORITMOS;
  const porTipo = opciones.porTipo || ALGORITMOS_POR_TIPO;
  const avisar = opciones.alProgreso || (() => {});
  const M = prepararModelo(mod);
  const gasto = { pasos: 0 };

  // ----- qué tipos existen (grupo de la fase 2) -----
  const Aok = A && A.ok ? A : null;
  const cadena = Aok && Aok.g2 ? Aok.g2.cadena : null;
  // (la misma regla que el validador: con la tabla de geometrías entera, el grupo de los lazos; si no, la cota)
  const exacto = !!(A && A.ok && A.g2 && (A.info.geometriasExacto ? A.g2.exacto : A.info.grupoFase2Exacto));
  const grupo = cadena ? infoGrupo(mod, cadena, exacto) : { orden: '?', exacto: false, esquinasSueltas: 0, aristasSueltas: 0, colocacionesEsquinas: '?', colocacionesAristas: '?', estadosEsquinas: '?', estadosAristas: '?' };
  const sueltasE = mod.piezas.filter((pz, k) => pz.tipo === 'esquina' && mod.enBloque[k] < 0).length;
  const sueltasA = mod.piezas.filter((pz, k) => pz.tipo === 'arista' && mod.enBloque[k] < 0).length;
  /** @type {Map<TipoAlgoritmo, 'si' | 'no' | 'sin-piezas' | '?'>} */
  const existe = new Map();
  /** Mínimo de giros de cada tipo (BFS completo, espacios pequeños): el más corto posible. @type {Map<TipoAlgoritmo, number>} */
  const minimos = new Map();
  /** Elementos de cada tipo con su distancia (BFS completo), para los óptimos. @type {Map<TipoAlgoritmo, Array<{ S: Int16Array, d: number }>>} */
  const conDistancia = new Map();
  const hayBFS = !!(Aok && Aok.bfs);
  for (const t of TIPOS_ALGORITMO) {
    const hacen = { aristas3: [0, 3], esquinas3: [3, 0], giro2esquinas: [2, 0], volteo2aristas: [0, 2], parejasEsquinas: [4, 0], parejasAristas: [0, 4] }[t.id];
    if (sueltasE < hacen[0] || sueltasA < hacen[1]) { existe.set(t.id, 'sin-piezas'); continue; }
    if (!cadena) { existe.set(t.id, '?'); continue; }
    let si = false;
    /** @type {Array<{ S: Int16Array, d: number }>} */
    const lista = [];
    for (const g of elementosDelTipo(mod, cadena, t.id, gasto)) {
      si = true;
      if (!hayBFS) break;
      const S = mod.SDesdeDonde(g);
      const d = Aok ? distanciaOptima(Aok, S) : -1;
      if (d > 0) lista.push({ S, d });
    }
    existe.set(t.id, si ? 'si' : exacto ? 'no' : '?');
    if (lista.length) { lista.sort((x, y) => x.d - y.d); minimos.set(t.id, lista[0].d); conDistancia.set(t.id, lista); }
  }
  const buscados = TIPOS_ALGORITMO.filter((t) => existe.get(t.id) === 'si' || existe.get(t.id) === '?').map((t) => t.id);

  // ----- encontrados: el mejor de cada efecto -----
  /** @typedef {{ tipo: TipoAlgoritmo, palabra: number[], forma: Forma, ciclos: number[][], giran: number[], clave: string }} Hallazgo */
  /** @type {Map<string, Hallazgo>} */
  const porEfecto = new Map();
  const nombreMovs = (/** @type {number[]} */ w) => w.map((m) => mod.movs[m]).join(' ');
  /** Prioridad de la forma: conmutadores y conjugados, luego potencias, luego los óptimos sin forma. @param {Forma} f */
  const rango = (f) => (f.clase === 'potencia' ? 1 : f.clase === 'optimo' ? 2 : 0);
  /** Orden entre dos hallazgos: por la forma, luego los más cortos, y el texto. @param {Hallazgo} a @param {Hallazgo} b */
  const mejor = (a, b) => rango(a.forma) - rango(b.forma) || a.palabra.length - b.palabra.length || (nombreMovs(a.palabra) < nombreMovs(b.palabra) ? -1 : nombreMovs(a.palabra) > nombreMovs(b.palabra) ? 1 : 0);
  /** @param {Int16Array} S @param {number[]} palabra @param {Forma} forma */
  function anotar(S, palabra, forma) {
    const c = clasificar(mod, M, S);
    if (!c || !buscados.includes(c.tipo)) return;
    const clave = String.fromCharCode.apply(null, /** @type {number[]} */ (/** @type {unknown} */ (S)));
    const h = { tipo: c.tipo, palabra: mod.reducirPalabra(palabra), forma, ciclos: c.ciclos, giran: c.giran, clave };
    const previo = porEfecto.get(clave);
    if (!previo || mejor(h, previo) < 0) porEfecto.set(clave, h);
  }
  const cuantos = (/** @type {TipoAlgoritmo} */ t) => { let n = 0; for (const h of porEfecto.values()) if (h.tipo === t && rango(h.forma) === 0) n++; return n; };
  const completos = () => buscados.every((t) => cuantos(t) >= porTipo);

  // Buffers para simular sin crear arrays
  const nS = M.nS;
  const bufA = new Int16Array(nS), bufB = new Int16Array(nS);
  /**
   * Aplica una palabra a un estado con la legalidad giro a giro; devuelve el estado final (en uno de los buffers o en
   * `fuera`) o null si algún giro es ilegal.
   * @param {Int16Array} S @param {number[]} w @param {boolean} alReves (la inversa de w)
   */
  function simular(S, w, alReves) {
    // (S puede ser uno de los dos buffers: se copia en bufA, que lo admite aunque sea él mismo)
    let x = bufA, y = bufB;
    x.set(S);
    for (let j = 0; j < w.length; j++) {
      const m = alReves ? mod.inversoMov[w[w.length - 1 - j]] : w[j];
      gasto.pasos++;
      if (!mod.legal(x, m)) return null;
      mod.aplicarEn(x, m, y);
      const t = x; x = y; y = t;
    }
    return x;
  }
  /** Estado de una palabra desde el resuelto (null si ilegal); copia propia. @param {number[]} w */
  const estadoDe = (w) => { const r = simular(M.S0, w, false); return r ? r.slice() : null; };

  // ----- 1. potencias de conmutadores muy cortos -----
  avisar('algoritmos', 0);
  {
    const cortos = [];
    for (let a = 0; a < M.nM; a++) for (let a2 = -1; a2 < M.nM; a2++) {
      if (a2 >= 0 && mod.prohibido(a2, a)) continue;
      const Aw = a2 < 0 ? [a] : [a, a2];
      for (let b = 0; b < M.nM; b++) {
        if (M.ejeMov[b] === M.ejeMov[Aw[Aw.length - 1]]) continue;
        cortos.push({ A: Aw, B: [b] });
      }
    }
    for (const { A: Aw, B: Bw } of cortos) {
      const W = [...Aw, ...Bw, ...Aw.slice().reverse().map((m) => mod.inversoMov[m]), mod.inversoMov[Bw[0]]];
      const SW = estadoDe(W);
      if (!SW) continue;
      // la forma tiene que volver exactamente (bloques en su sitio) para poder repetirlo
      let bloquesBien = true;
      for (let i = 0; i < nS; i++) if (M.enBloqueS[i] && SW[i] !== M.S0[i]) { bloquesBien = false; break; }
      if (!bloquesBien) continue;
      let S = SW;
      for (let k = 2; k <= 6; k++) {
        const r = simular(S, W, false);
        if (!r) break;
        S = r.slice();
        if (mod.esResuelto(S)) break;
        anotar(S, Array.from({ length: k }, () => W).flat(), { clase: 'potencia', W, k });
      }
    }
  }

  // ----- 2. conmutadores [A, B]: B un giro, A por profundización iterativa -----
  const presupuestoConm = presupuesto * 0.7;
  let largoA = 0, agotado = false;
  const pila = Array.from({ length: MAX_LARGO_A + 1 }, () => new Int16Array(nS));
  pila[0].set(M.S0);
  // inversa de A como permutación de los puntos (inv[q] = de dónde viene lo que está en q), para la comprobación rápida
  const pilaInv = Array.from({ length: MAX_LARGO_A + 1 }, () => new Int16Array(M.P));
  for (let q = 0; q < M.P; q++) pilaInv[0][q] = q;
  const MAPA = mod.MAPA, INV = mod.inversoMov;
  const palabra = new Array(MAX_LARGO_A).fill(0);
  /** d de cada capa de B (piezas que A mete en ella y no estaban), por índice de mascarasB */
  const dMascara = new Int8Array(M.mascarasB.length);
  const todas = (1 << M.mascarasB.length) - 1;
  /** Hoja: A = palabra[0..L-1], con el estado en pila[L]. @param {number} L */
  function hoja(L) {
    const S = pila[L];
    dMascara.fill(0);
    let malas = 0; // capas con d > 2
    for (let i = 0; i < nS; i++) {
      let v = M.entra[M.mascara[S[i]] * 64 + M.mascaraCasa[i]] & ~malas;
      while (v) {
        const j = 31 - Math.clz32(v);
        v &= ~(1 << j);
        if (++dMascara[j] > 2) malas |= 1 << j;
      }
      if (malas === todas) break;
    }
    gasto.pasos++;
    if (malas === todas) return;
    const ultimaEje = M.ejeMov[palabra[L - 1]];
    /** @type {number[] | null} */
    let Aw = null, inv = null;
    const ainv = pilaInv[L];
    for (const o of M.opcionesB) {
      if ((malas >> M.indiceMascara[o.mascara]) & 1 || o.eje === ultimaEje) continue;
      gasto.pasos++;
      if (!mod.legal(S, o.movs[0])) continue;
      // comprobación rápida (sin legalidad): cuántas piezas mueve A B A' B'; solo se simula si son 2–4 sueltas
      const b1 = MAPA[o.movs[0]], b2 = o.movs.length > 1 ? MAPA[o.movs[1]] : null;
      const c1 = MAPA[INV[o.movs[0]]], c2 = o.movs.length > 1 ? MAPA[INV[o.movs[1]]] : null;
      let n = 0;
      for (let i = 0; i < nS; i++) {
        let y = b1[S[i]]; if (b2) y = b2[y];
        let w = c1[ainv[y]]; if (c2) w = c2[w];
        if (w !== M.S0[i] && (M.enBloqueS[i] || ++n > 4)) { n = 9; break; }
      }
      gasto.pasos++;
      if (n < 2 || n > 4) continue;
      if (!Aw) { Aw = palabra.slice(0, L); inv = Aw.slice().reverse().map((m) => mod.inversoMov[m]); }
      const Binv = o.movs.slice().reverse().map((m) => mod.inversoMov[m]);
      const r = simular(S, [...o.movs, .../** @type {number[]} */ (inv), ...Binv], false);
      if (!r) continue;
      anotar(r, [.../** @type {number[]} */ (Aw), ...o.movs, .../** @type {number[]} */ (inv), ...Binv], { clase: 'conmutador', A: /** @type {number[]} */ (Aw), B: o.movs });
    }
  }
  /** @param {number} k profundidad actual @param {number} L largo buscado @param {number} ultima */
  function dfs(k, L, ultima) {
    if (agotado) return;
    if (gasto.pasos > presupuestoConm) { agotado = true; return; }
    if (k === L) { hoja(L); return; }
    const S = pila[k];
    for (let m = 0; m < M.nM; m++) {
      if (mod.prohibido(m, ultima)) continue;
      gasto.pasos++;
      if (!mod.legal(S, m)) continue;
      mod.aplicarEn(S, m, pila[k + 1]);
      { const a = pilaInv[k], r = pilaInv[k + 1], Mi = MAPA[INV[m]]; for (let q = 0; q < M.P; q++) r[q] = a[Mi[q]]; }
      palabra[k] = m;
      dfs(k + 1, L, m);
      if (agotado) return;
    }
    if ((gasto.pasos & 0x3fff) === 0) avisar('algoritmos', Math.min(0.7, gasto.pasos / presupuesto));
  }
  for (let L = 1; L <= MAX_LARGO_A && buscados.length; L++) {
    dfs(0, L, -1);
    if (agotado) break;
    largoA = L;
    avisar('algoritmos', Math.min(0.7, gasto.pasos / presupuesto));
    if (completos()) break;
  }

  // ----- 3. conjugados [S: X] de los mejores de cada tipo -----
  const presupuestoTotal = presupuesto;
  let largoS = 0;
  /** @type {Hallazgo[]} */
  const bases = [];
  for (const t of buscados) {
    const hs = [...porEfecto.values()].filter((h) => h.tipo === t).sort(mejor).slice(0, BASES_CONJUGADO);
    bases.push(...hs);
  }
  if (bases.length) {
    /** @type {number[]} */
    const Sw = [];
    let parar = false;
    /** @param {number} k @param {number} L @param {number} ultima @param {Int16Array} S */
    const dfsS = (k, L, ultima, S) => {
      if (parar) return;
      if (gasto.pasos > presupuestoTotal) { parar = true; return; }
      if (k === L) {
        for (const X of bases) {
          // (sin S que se funda con el principio de X: sería otra S más corta con otra X)
          if (L && M.caraMov[Sw[L - 1]] === M.caraMov[X.palabra[0]]) continue;
          const r1 = simular(S, X.palabra, false);
          if (!r1) continue;
          const r2 = simular(r1, Sw, true);
          if (!r2) continue;
          anotar(r2, [...Sw, ...X.palabra, ...Sw.slice().reverse().map((m) => mod.inversoMov[m])], { clase: 'conjugado', S: Sw.slice(), X: X.forma });
        }
        return;
      }
      for (let m = 0; m < M.nM; m++) {
        if (mod.prohibido(m, ultima)) continue;
        gasto.pasos++;
        if (!mod.legal(S, m)) continue;
        const T = mod.aplicar(S, m);
        Sw.push(m);
        dfsS(k + 1, L, m, T);
        Sw.pop();
        if (parar) return;
      }
    };
    for (let L = 1; L <= MAX_LARGO_S; L++) {
      dfsS(0, L, -1, M.S0);
      if (parar) { agotado = true; break; }
      largoS = L;
      avisar('algoritmos', Math.min(0.99, 0.7 + 0.3 * L / MAX_LARGO_S));
    }
  }

  // ----- 4. óptimos (BFS completo) para los tipos con pocos conmutadores y conjugados -----
  for (const t of buscados) {
    const lista = conDistancia.get(t);
    if (!lista || !Aok || cuantos(t) >= porTipo) continue;
    let n = 0;
    for (const { S } of lista) {
      if (n >= porTipo || gasto.pasos > presupuesto * 1.2) break;
      const w = caminoOptimo(Aok, S);
      gasto.pasos += 50;
      if (!w) continue;
      const alg = w.slice().reverse().map((m) => mod.inversoMov[m]);
      const r = estadoDe(alg);
      if (!r) continue;
      anotar(r, alg, { clase: 'optimo' });
      n++;
    }
  }

  // ----- resultado: los mejores de cada tipo, comprobados con el puzzle -----
  const clave = (/** @type {number} */ k) => mod.piezas[k].clave;
  /** @param {Forma} f @returns {string} */
  const textoForma = (f) => (f.clase === 'conmutador' ? `[${nombreMovs(f.A)}, ${nombreMovs(f.B)}]`
    : f.clase === 'conjugado' ? `[${nombreMovs(f.S)}: ${textoForma(f.X)}]` : f.clase === 'potencia' ? `(${nombreMovs(f.W)}) ×${f.k}` : '');
  /** @type {ResultadoTipo[]} */
  const tipos = TIPOS_ALGORITMO.map((t) => {
    const todos = [...porEfecto.values()].filter((h) => h.tipo === t.id).sort(mejor);
    /** @type {AlgoritmoBandaged[]} */
    const elegidos = [];
    /** @type {Set<string>} */
    const conjuntos = new Set();
    const dePiezas = (/** @type {Hallazgo} */ h) => [...h.ciclos.flat(), ...h.giran].map(clave).sort().join();
    // raíz de la forma: [A, B] sin B (los que solo cambian B son la misma idea); [S: X] con la raíz de X
    /** @param {Forma} f @returns {string} */
    const raiz = (f) => (f.clase === 'conmutador' ? nombreMovs(f.A) : f.clase === 'conjugado' ? nombreMovs(f.S) + ':' + raiz(f.X) : f.clase === 'potencia' ? nombreMovs(f.W) : '');
    /** @type {Set<string>} */
    const raices = new Set();
    // primera pasada: piezas distintas y raíces distintas (variedad); segunda: piezas distintas; tercera: el resto
    for (const pasada of [0, 1, 2]) {
      for (const h of todos) {
        if (elegidos.length >= GUARDADOS_POR_TIPO) break;
        const cj = dePiezas(h), rz = raiz(h.forma);
        if (elegidos.some((e) => e.alg === nombreMovs(h.palabra))) continue;
        if (pasada === 0 && (conjuntos.has(cj) || (rz && raices.has(rz)))) continue;
        if (pasada === 1 && conjuntos.has(cj)) continue;
        const efecto = { tipo: h.tipo, ciclos: h.ciclos.map((c) => c.map(clave)), giran: h.giran.map(clave) };
        const alg = nombreMovs(h.palabra);
        const fallo = comprobarAlgoritmo(p, alg, efecto);
        if (fallo) continue; // (no debería pasar: si pasa, no se muestra)
        conjuntos.add(cj);
        raices.add(rz);
        elegidos.push({ tipo: h.tipo, alg, largo: h.palabra.length, forma: textoForma(h.forma), clase: h.forma.clase, efecto, descripcion: describir(efecto) });
      }
    }
    // los mejores primero (los de piezas distintas ya van delante por la primera pasada; se reordena por calidad)
    const orden = (/** @type {AlgoritmoBandaged} */ x) => (x.clase === 'potencia' ? 1000 : x.clase === 'optimo' ? 2000 : 0) + x.largo;
    elegidos.sort((x, y) => orden(x) - orden(y) || (x.alg < y.alg ? -1 : x.alg > y.alg ? 1 : 0));
    const e = existe.get(t.id);
    const estado = elegidos.length ? 'encontrados' : e === 'sin-piezas' ? 'sin-piezas' : e === 'no' ? 'imposible' : e === 'si' ? 'sin-cortos' : 'sin-comprobar';
    return {
      id: t.id, nombre: t.nombre, estado,
      motivo: estado === 'encontrados' ? '' : motivo(t.id, estado, grupo, { largoA, largoS }, { esquinas: sueltasE, aristas: sueltasA }),
      algoritmos: elegidos.slice(0, porTipo), total: todos.length,
      ...(minimos.has(t.id) ? { minimo: minimos.get(t.id) } : {}),
      ...(elegidos.length > porTipo ? { mas: elegidos.slice(porTipo) } : {}),
    };
  });
  avisar('algoritmos', 1);
  return { ok: true, giros, tipos, grupo, trabajo: { pasos: gasto.pasos, presupuesto, agotado, largoA, largoS, ms: Math.round((globalThis.performance || Date).now() - t0) } };
}

/** Texto de lo que hace un algoritmo. @param {EfectoBandaged} e */
export function describir(e) {
  const flecha = (/** @type {string[]} */ c) => c.join(' → ');
  switch (e.tipo) {
    case 'aristas3': return `Tres aristas en ciclo: ${flecha(e.ciclos[0])}.`;
    case 'esquinas3': return `Tres esquinas en ciclo: ${flecha(e.ciclos[0])}.`;
    case 'giro2esquinas': return `Gira en su sitio las esquinas ${e.giran[0]} y ${e.giran[1]}.`;
    case 'volteo2aristas': return `Voltea en su sitio las aristas ${e.giran[0]} y ${e.giran[1]}.`;
    case 'parejasEsquinas': return `Cambia las esquinas ${e.ciclos[0].join(' y ')}, y las esquinas ${e.ciclos[1].join(' y ')}.`;
    case 'parejasAristas': return `Cambia las aristas ${e.ciclos[0].join(' y ')}, y las aristas ${e.ciclos[1].join(' y ')}.`;
  }
  return '';
}

/**
 * Conjugado para una pieza (objetivo 2): la preparación S más corta (hasta `maxS` giros) con la que [S: X], para alguno
 * de los algoritmos X de ese tipo, mueve (o gira) la pieza de la posición `pieza`, respetando los bloques en cada giro.
 * @param {PuzzleVendado<EstadoPegatinas>} p
 * @param {PedidoConjugado} pedido
 * @returns {ResultadoConjugado}
 */
export function conjugadoParaPieza(p, pedido) {
  const mod = p.modeloBloqueos;
  if (!mod || mod.soporte.N !== 3) return { ok: false, errores: ['Solo para el 3x3 bandaged.'] };
  const M = prepararModelo(mod);
  const kObjetivo = mod.piezas.findIndex((pz) => pz.clave === pedido.pieza);
  if (kObjetivo < 0) return { ok: false, errores: [`No hay ninguna pieza ${pedido.pieza}.`] };
  if (mod.enBloque[kObjetivo] >= 0) return { ok: false, errores: [`La pieza ${pedido.pieza} está en un bloque: los algoritmos de este tipo no la mueven.`] };
  const maxS = Math.min(pedido.maxS || 4, 6);
  const presupuesto = pedido.presupuesto || 3000000;
  const gasto = { pasos: 0 };
  const Xs = pedido.algoritmos.map((a) => ({ ...a, w: p.parsear(a.alg).map((m) => mod.movs.indexOf(m)) })).filter((x) => x.w.every((m) => m >= 0));
  /** @param {Int16Array} S @param {number[]} w */
  const aplicarLegal = (S, w) => { let x = S; for (const m of w) { gasto.pasos++; if (!mod.legal(x, m)) return null; x = mod.aplicar(x, m); } return x; };
  const inversa = (/** @type {number[]} */ w) => w.slice().reverse().map((m) => mod.inversoMov[m]);
  /** ¿Mueve o gira la pieza objetivo? @param {Int16Array} S */
  const tocaObjetivo = (S) => { const i = mod.idxMovil[kObjetivo]; return i >= 0 && S[i] !== M.S0[i]; };
  /** @type {number[]} */
  const Sw = [];
  /** @type {{ w: number[], S: number[], X: { alg: string, forma: string } } | null} */
  let hallado = null;
  let agotado = false;
  /** @param {number} k @param {number} L @param {number} ultima @param {Int16Array} S */
  function dfs(k, L, ultima, S) {
    if (hallado || agotado) return;
    if (gasto.pasos > presupuesto) { agotado = true; return; }
    if (k === L) {
      for (const X of Xs) {
        const r1 = aplicarLegal(S, X.w);
        if (!r1) continue;
        const r2 = aplicarLegal(r1, inversa(Sw));
        if (!r2 || !tocaObjetivo(r2)) continue;
        const c = clasificar(mod, M, r2);
        if (!c || c.tipo !== pedido.tipo) continue;
        hallado = { w: [...Sw, ...X.w, ...inversa(Sw)], S: Sw.slice(), X };
        return;
      }
      return;
    }
    for (let m = 0; m < M.nM; m++) {
      if (mod.prohibido(m, ultima)) continue;
      gasto.pasos++;
      if (!mod.legal(S, m)) continue;
      Sw.push(m);
      dfs(k + 1, L, m, mod.aplicar(S, m));
      Sw.pop();
      if (hallado || agotado) return;
    }
  }
  for (let L = 0; L <= maxS && !hallado && !agotado; L++) dfs(0, L, -1, M.S0);
  if (!hallado) return { ok: true, algoritmo: null, yaLaMueve: false, pasos: gasto.pasos, maxS, agotado };
  const h = /** @type {{ w: number[], S: number[], X: { alg: string, forma: string } }} */ (hallado);
  const palabra = mod.reducirPalabra(h.w);
  const S = aplicarLegal(M.S0, palabra);
  const c = S && clasificar(mod, M, S);
  if (!c) return { ok: true, algoritmo: null, yaLaMueve: false, pasos: gasto.pasos, maxS, agotado };
  const clave = (/** @type {number} */ k) => mod.piezas[k].clave;
  const efecto = { tipo: c.tipo, ciclos: c.ciclos.map((cc) => cc.map(clave)), giran: c.giran.map(clave) };
  const alg = palabra.map((m) => mod.movs[m]).join(' ');
  if (comprobarAlgoritmo(p, alg, efecto)) return { ok: true, algoritmo: null, yaLaMueve: false, pasos: gasto.pasos, maxS, agotado };
  const nombre = (/** @type {number[]} */ w) => w.map((m) => mod.movs[m]).join(' ');
  return {
    ok: true, yaLaMueve: !h.S.length, pasos: gasto.pasos, maxS, agotado,
    algoritmo: { tipo: c.tipo, alg, largo: palabra.length, forma: h.S.length ? `[${nombre(h.S)}: ${h.X.forma}]` : h.X.forma, clase: h.S.length ? 'conjugado' : /** @type {ClaseAlgoritmo} */ (h.X.forma.startsWith('(') ? 'potencia' : h.X.forma.includes(':') ? 'conjugado' : 'conmutador'), efecto, descripcion: describir(efecto) },
  };
}
