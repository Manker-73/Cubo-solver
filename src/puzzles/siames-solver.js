// Solver de una mitad de un Siamese Cube (sesión «Siamese Cubes», 20/12/2026).
//
// Una mitad es un 3x3 en el que el bloque compartido no se mueve nunca: solo giran las capas que
// no lo tocan, siempre las mismas (no dependen del estado). Es un grupo de permutaciones fijo, G,
// generado por esos giros (con su capa ancha: L + M = Lw cuenta como un giro).
//
// Dos fases (como Kociemba, con un subgrupo que sale de los giros libres):
//   H1 = los giros de un eje con cuartos de vuelta y los de los demás ejes solo de media vuelta.
//   Fase 1: de G a H1. IDA* con tablas de poda por proyecciones con «cierre» en H1 (distancia 0 en
//           todo lo que se ve como un estado de H1). Al llegar se comprueba con Schreier–Sims que el
//           estado está de verdad en H1; si no, se sigue buscando.
//   Fase 2: de H1 al resuelto con los giros de H1 (IDA* con tablas por proyecciones).
// Se prueban varias soluciones de la fase 1 (las más cortas y algo más largas) y se queda la solución
// total más corta; todo con presupuesto en nodos (nada depende del reloj).
//
// Coordenadas genéricas: una proyección del estado de piezas de una órbita (esquinas, aristas o
// centros). En cada posición, la «etiqueta» de la pieza que hay (las piezas con la misma etiqueta no
// se distinguen) y, si su etiqueta lo pide, su orientación. Los valores alcanzables se enumeran con
// un BFS y se numeran (el resuelto es el 0); cada coordenada tiene su tabla de giros. Las tablas de
// poda son productos de coordenadas. La pegatina de referencia de cada pieza es, si la tiene, la de
// una cara del eje de los cuartos: así los giros de H1 no cambian la orientación de las esquinas
// (la fase 1 poda mucho más que con la referencia U/D de Kociemba).

import { crearModeloPiezas } from '../core/piezas.js';
import { crearCadena } from '../core/schreier.js';
import { invertir as invertirPerm } from '../core/perm.js';
import { siCancelada } from '../core/cancelacion.js';

/**
 * @typedef {{ perm: number[], ori: number[] }} EstOrbita
 * @typedef {{ tam: number, tabla: Int32Array, nM: number, indiceDe: (est: EstOrbita[]) => number }} Coordenada
 * @typedef {{ coords: Coordenada[], tams: number[], prof: Int8Array, total: number, profMax: number }} Poda
 * @typedef {{ nombre: string, perm: number[], eje: number, capa: number, cuarto: boolean }} GiroMitad
 */

/** Tope de una tabla de poda (bytes): las de la fase 1 se combinan mientras quepan. */
const TOPE_PODA = 1.2e6;
/** Tope de una tabla de poda de la fase 2 (bytes). */
const TOPE_PODA2 = 3e6;
/** Tope de valores de una coordenada de aristas de la fase 2 (tabla de giros: valores × giros de H1 × 4 bytes). */
const TOPE_ARISTAS = 7e5;

/**
 * Coordenada de proyección sobre una órbita.
 * @param {ReturnType<typeof crearModeloPiezas>} modelo
 * @param {number} oi órbita
 * @param {number[]} etiquetas etiqueta de cada pieza (0..nE-1)
 * @param {boolean[]} oriDe por etiqueta: si se mira la orientación de sus piezas
 * @param {string[]} movs giros (para la tabla; el BFS solo usa estos)
 * @param {number} [maxTam] si hay más valores alcanzables, devuelve null
 * @returns {Coordenada | null}
 */
function crearCoordenada(modelo, oi, etiquetas, oriDe, movs, maxTam = Infinity) {
  const n = modelo.orbitas[oi].piezas.length;
  const m = modelo.orbitas[oi].piezas[0].length;
  const nE = Math.max(...etiquetas) + 1;
  const base = nE * m;
  /** @param {Int8Array} v */
  const cod = (v) => { let k = 0; for (let i = n - 1; i >= 0; i--) k = k * base + v[i]; return k; };
  const mp = movs.map((mv) => modelo.movPiezas[mv][oi]);
  /** @param {Int8Array} v @param {number} j @param {Int8Array} w */
  function mover(v, j, w) {
    const { orig, delta } = mp[j];
    for (let p = 0; p < n; p++) {
      const x = v[orig[p]];
      const e = (x / m) | 0;
      w[p] = oriDe[e] ? e * m + ((x % m) + delta[p]) % m : e * m;
    }
    return w;
  }
  /** @param {EstOrbita[]} est */
  const valor = (est) => {
    const { perm, ori } = est[oi];
    const v = new Int8Array(n);
    for (let p = 0; p < n; p++) { const e = etiquetas[perm[p]]; v[p] = e * m + (oriDe[e] ? ori[p] : 0); }
    return cod(v);
  };
  const v0 = new Int8Array(n); for (let p = 0; p < n; p++) v0[p] = etiquetas[p] * m;
  const indice = crearIndice();
  // vectores de los valores ya vistos (así no hay que decodificar las claves)
  let vecs = new Int8Array(n * 4096);
  let tam = 1;
  vecs.set(v0, 0);
  indice.poner(cod(v0), 0);
  const w = new Int8Array(n);
  for (let q = 0; q < tam; q++) {
    const v = vecs.subarray(q * n, (q + 1) * n);
    for (let j = 0; j < movs.length; j++) {
      const k = cod(mover(v, j, w));
      if (indice.leer(k) < 0) {
        if ((tam + 1) * n > vecs.length) { const x = new Int8Array(vecs.length * 2); x.set(vecs); vecs = x; }
        indice.poner(k, tam); vecs.set(w, tam * n); tam++;
      }
    }
    if (tam > maxTam) return null;
  }
  const nM = movs.length;
  const tabla = new Int32Array(tam * nM);
  for (let i = 0; i < tam; i++) {
    const v = vecs.subarray(i * n, (i + 1) * n);
    for (let j = 0; j < nM; j++) tabla[i * nM + j] = indice.leer(cod(mover(v, j, w)));
  }
  return { tam, tabla, nM, indiceDe: (est) => indice.leer(valor(est)) };
}

/**
 * Índice de claves enteras (< 2^53) a números ≥ 0, con direccionamiento abierto: mucho más rápido
 * que un Map cuando las claves no caben en 31 bits.
 */
function crearIndice() {
  let cap = 1 << 12;
  let alto = new Uint32Array(cap), bajo = new Uint32Array(cap), val = new Int32Array(cap).fill(-1);
  let n = 0;
  const DOS32 = 4294967296;
  /** @param {number} h @param {number} l */
  const hueco = (h, l, a = alto, b = bajo, vv = val, c = cap) => {
    let x = l ^ Math.imul(h, 0x9e3779b1);
    x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    let i = x & (c - 1);
    while (vv[i] >= 0 && (a[i] !== h || b[i] !== l)) i = (i + 1) & (c - 1);
    return i;
  };
  return {
    /** @param {number} k */
    leer(k) { const h = Math.floor(k / DOS32), l = k >>> 0; return val[hueco(h, l)]; },
    /** @param {number} k @param {number} x */
    poner(k, x) {
      if ((n + 1) * 2 > cap) {
        const a = alto, b = bajo, vv = val, c = cap;
        cap *= 2; alto = new Uint32Array(cap); bajo = new Uint32Array(cap); val = new Int32Array(cap).fill(-1);
        for (let i = 0; i < c; i++) if (vv[i] >= 0) { const j = hueco(a[i], b[i]); alto[j] = a[i]; bajo[j] = b[i]; val[j] = vv[i]; }
      }
      const h = Math.floor(k / DOS32), l = k >>> 0;
      const i = hueco(h, l);
      if (val[i] < 0) n++;
      alto[i] = h; bajo[i] = l; val[i] = x;
    },
  };
}

/**
 * Tabla de poda sobre el producto de unas coordenadas: distancia con los giros `usar` (índices de su
 * tabla) desde el resuelto o, con `cierre`, desde todo lo que se alcanza con esos giros.
 * @param {Coordenada[]} coords @param {number[]} usar @param {number[] | null} cierre
 * @returns {Poda}
 */
function crearPoda(coords, usar, cierre) {
  const L = coords.length;
  const tams = coords.map((c) => c.tam);
  const total = tams.reduce((a, b) => a * b, 1);
  const prof = new Int8Array(total).fill(-1);
  const vals = new Int32Array(L);
  const nM = coords[0].nM;
  const tablas = coords.map((c) => c.tabla);
  /** @param {number} i */
  const decodificar = (i) => { for (let k = L - 1; k >= 0; k--) { const v = i % tams[k]; vals[k] = v; i = (i - v) / tams[k]; } };
  /** @param {number} m */
  const destino = (m) => { let j = 0; for (let k = 0; k < L; k++) j = j * tams[k] + tablas[k][vals[k] * nM + m]; return j; };
  prof[0] = 0;
  /** @type {number[]} */
  let frente = [0];
  if (cierre) {
    for (let q = 0; q < frente.length; q++) {
      decodificar(frente[q]);
      for (const m of cierre) { const j = destino(m); if (prof[j] === -1) { prof[j] = 0; frente.push(j); } }
    }
  }
  let d = 0, hechos = frente.length;
  for (;;) {
    /** @type {number[]} */
    const sig = [];
    if (hechos <= total / 2) {
      for (const i of frente) {
        decodificar(i);
        for (const m of usar) { const j = destino(m); if (prof[j] === -1) { prof[j] = d + 1; sig.push(j); } }
      }
    } else {
      // hacia atrás: los que faltan miran si algún vecino está a distancia d
      for (let i = 0; i < total; i++) {
        if (prof[i] !== -1) continue;
        decodificar(i);
        for (const m of usar) if (prof[destino(m)] === d) { sig.push(i); break; }
      }
      for (const i of sig) prof[i] = d + 1;
    }
    if (!sig.length) break;
    frente = sig; hechos += sig.length; d++;
  }
  return { coords, tams, prof, total, profMax: d };
}

/** a y después b, con la convención g[p] = imagen de p. @param {Int16Array} a @param {Int16Array} b */
function componerImagen(a, b) { const r = new Int16Array(a.length); for (let i = 0; i < a.length; i++) r[i] = b[a[i]]; return r; }

/**
 * Solver de una mitad.
 * @param {{ giros: GiroMitad[], orbitas: { nombre: string, piezas: number[][] }[], coloresResuelto: number[],
 *   ejeCuartos: number, carasCuarto: Set<number> }} datos
 *   giros: los giros libres de la mitad (cuarto, media vuelta e inverso de cada capa o capa ancha), con la
 *   permutación de las 54 pegatinas de su 3x3 (convención de perm.js); `capa` = 0 o 1 (las dos capas
 *   sueltas de su eje) o 2 (la ancha). carasCuarto: pegatinas de las caras perpendiculares al eje de los
 *   cuartos (referencia de la orientación).
 */
export function crearSolverMitad({ giros, orbitas, coloresResuelto, ejeCuartos, carasCuarto }) {
  // referencia de cada pieza: su pegatina en una cara del eje de los cuartos, si la tiene (orden cíclico intacto)
  const orbitasRef = orbitas.map((o) => ({
    nombre: o.nombre,
    piezas: o.piezas.map((pz) => { const k = pz.findIndex((s) => carasCuarto.has(s)); return k <= 0 ? pz : pz.slice(k).concat(pz.slice(0, k)); }),
  }));
  const movs = giros.map((g) => g.nombre);
  const modelo = crearModeloPiezas({
    orbitas: orbitasRef, coloresResuelto,
    movimientos: Object.fromEntries(giros.map((g) => [g.nombre, g.perm])),
  });
  const nM = movs.length;
  const enH1 = giros.map((g) => g.eje === ejeCuartos || !g.cuarto);
  const idxH1 = giros.map((_, i) => i).filter((i) => enH1[i]);
  const movsH1 = idxH1.map((i) => movs[i]);
  const todos = giros.map((_, i) => i);
  const localH1 = idxH1.map((_, k) => k);

  // Sucesores canónicos: en un mismo eje solo «capa 0 y después capa 1» (L M2 es un tramo de 2 giros);
  // L Lw, M L… nunca (se escriben con menos giros o ya están en el orden canónico).
  const permitido = giros.map((a) => giros.map((b) => a.eje !== b.eje || (a.capa === 0 && b.capa === 1)));

  /** Órbitas de las posiciones de la órbita oi bajo H1 (etiqueta de cada posición). @param {number} oi */
  function orbitasH1(oi) {
    const n = orbitasRef[oi].piezas.length;
    const et = new Array(n).fill(-1);
    let k = 0;
    for (let p = 0; p < n; p++) {
      if (et[p] >= 0) continue;
      const cola = [p]; et[p] = k;
      for (let q = 0; q < cola.length; q++) {
        for (const i of idxH1) {
          const { orig } = modelo.movPiezas[movs[i]][oi];
          for (let r = 0; r < n; r++) if (orig[r] === cola[q] && et[r] < 0) { et[r] = k; cola.push(r); }
        }
      }
      k++;
    }
    return et;
  }
  const iE = orbitasRef.findIndex((o) => o.nombre === 'esquinas');
  const iA = orbitasRef.findIndex((o) => o.nombre === 'aristas');
  const iC = orbitasRef.findIndex((o) => o.nombre === 'centros');
  /** @param {number} oi */
  const cero = (oi) => orbitasRef[oi].piezas.map(() => 0);
  /** @param {number} oi */
  const distintas = (oi) => orbitasRef[oi].piezas.map((_, i) => i);

  // ---- Fase 1: orientaciones y etiquetas por órbitas de H1 ----
  const c1 = /** @type {Coordenada[]} */ ([
    crearCoordenada(modelo, iE, cero(iE), [true], movs),       // 0 orientación de las esquinas
    crearCoordenada(modelo, iA, cero(iA), [true], movs),       // 1 orientación de las aristas
    crearCoordenada(modelo, iA, orbitasH1(iA), [false, false, false, false, false, false], movs), // 2 aristas: órbita
    crearCoordenada(modelo, iC, orbitasH1(iC), [false, false, false, false, false, false], movs), // 3 centros: órbita
    crearCoordenada(modelo, iE, orbitasH1(iE), [false, false, false, false, false, false], movs), // 4 esquinas: órbita
  ]);
  // Combinaciones por prioridad; cada tabla se queda con las coordenadas que quepan bajo el tope
  /** @param {number[]} orden */
  const combinar = (orden) => {
    /** @type {Coordenada[]} */
    const cs = [];
    let t = 1;
    for (const k of orden) if (c1[k].tam > 1 && t * c1[k].tam <= TOPE_PODA) { cs.push(c1[k]); t *= c1[k].tam; }
    return cs;
  };
  /** @type {Set<string>} */
  const vistas = new Set();
  const podas1 = [[0, 2, 3, 4, 1], [1, 2, 3, 0], [0, 1, 4, 3, 2]].map((o) => combinar(o))
    .filter((cs) => { const k = cs.map((c) => c1.indexOf(c)).sort().join(); if (!cs.length || vistas.has(k)) return false; vistas.add(k); return true; })
    .map((cs) => crearPoda(cs, todos, idxH1));

  // ---- Fase 2: esquinas enteras, centros y aristas (todas a la vez si caben; si no, en grupos), con los giros de H1 ----
  const nA = orbitasRef[iA].piezas.length;
  /** @param {number[]} grupo */
  const etGrupo = (grupo) => orbitasRef[iA].piezas.map((_, i) => { const k = grupo.indexOf(i); return k < 0 ? 0 : k + 1; });
  const oriTodas = new Array(nA + 1).fill(true);
  void nA;
  const esq2 = /** @type {Coordenada} */ (crearCoordenada(modelo, iE, distintas(iE), oriTodas, movsH1));
  const cen2 = /** @type {Coordenada} */ (crearCoordenada(modelo, iC, distintas(iC), [false, false, false, false, false, false], movsH1));
  // aristas: una coordenada por órbita de posiciones de H1 (H1 no las mezcla); una órbita demasiado grande, en grupos de 4
  const orbA = orbitasH1(iA);
  /** @type {number[][]} */
  const grupos = [];
  for (let k = 0; k <= Math.max(...orbA); k++) {
    const piezas = orbA.map((o, i) => (o === k ? i : -1)).filter((i) => i >= 0);
    grupos.push(piezas);
  }
  /** @type {Coordenada[]} */
  const ar2 = [];
  for (const g of grupos) {
    const c = crearCoordenada(modelo, iA, etGrupo(g), [false, ...g.map(() => true)], movsH1, TOPE_ARISTAS);
    if (c) { ar2.push(c); continue; }
    for (let i = 0; i < g.length; i += 4) {
      const sub = g.slice(i, i + 4);
      ar2.push(/** @type {Coordenada} */ (crearCoordenada(modelo, iA, etGrupo(sub), [false, ...sub.map(() => true)], movsH1)));
    }
  }
  const lista2 = [esq2, cen2, ...ar2];
  // Tablas de la fase 2: de la coordenada más grande a la más pequeña, cada una con todas las demás que quepan
  /** @type {Poda[]} */
  const podas2 = [];
  const porTam = lista2.slice().sort((a, b) => b.tam - a.tam);
  for (const c of porTam) {
    if (podas2.some((tp) => tp.coords.includes(c))) continue;
    /** @type {Coordenada[]} */
    const cs = [c];
    let t = c.tam;
    for (const d of porTam) if (d !== c && t * d.tam <= TOPE_PODA2) { cs.push(d); t *= d.tam; }
    podas2.push(crearPoda(cs, localH1, null));
  }
  const permitido2 = idxH1.map((a) => idxH1.map((b) => permitido[a][b]));

  // Cadenas de Schreier–Sims sobre las 54 pegatinas (g[p] = a dónde va la pegatina p)
  const n54 = giros[0].perm.length;
  /** @param {number[]} P */
  const comoImagen = (P) => Int16Array.from(invertirPerm(P));
  const imagenes = giros.map((g) => comoImagen(g.perm));
  const cadenaH1 = crearCadena(n54);
  for (const i of idxH1) cadenaH1.incluir(imagenes[i]);
  const cadenaG = crearCadena(n54);
  for (const g of imagenes) cadenaG.incluir(g);

  /** @param {Poda[]} podas @param {Coordenada[]} lista */
  const prep = (podas, lista) => podas.map((tp) => ({ prof: tp.prof, tams: tp.tams, idx: tp.coords.map((c) => lista.indexOf(c)) }));
  const P1 = prep(podas1, c1), P2 = prep(podas2, lista2);
  /** @param {{ prof: Int8Array, tams: number[], idx: number[] }[]} P @param {Int32Array} vals */
  function heur(P, vals) {
    let m = 0;
    for (const tp of P) {
      let j = 0;
      for (let k = 0; k < tp.idx.length; k++) j = j * tp.tams[k] + vals[tp.idx[k]];
      const d = tp.prof[j];
      if (d < 0) return 99;
      if (d > m) m = d;
    }
    return m;
  }
  const bytes = [...podas1, ...podas2].reduce((a, t) => a + t.total, 0) + [...c1, ...lista2].reduce((a, c) => a + c.tabla.length * 4, 0);

  /** Permutación de pegatinas (g[p] = a dónde va p) de un estado de piezas. @param {EstOrbita[]} est */
  function permDeEstado(est) {
    const g = new Int16Array(n54); for (let i = 0; i < n54; i++) g[i] = i;
    orbitasRef.forEach((orb, oi) => {
      const mm = orb.piezas[0].length;
      const { perm, ori } = est[oi];
      orb.piezas.forEach((pz, p) => {
        const src = orb.piezas[perm[p]];
        for (let j = 0; j < mm; j++) g[src[j]] = pz[(j + ori[p]) % mm];
      });
    });
    return g;
  }

  /**
   * Resuelve los colores de la mitad (las 54 pegatinas de su 3x3).
   * @param {number[]} colores
   * @param {{ nodosMax?: number, extra1?: number, maxFase2?: number, alProgreso?: (fraccion: number) => void }} [op]
   *   nodosMax: presupuesto de nodos; extra1: cuántas longitudes de la fase 1 se prueban tras la primera solución;
   *   maxFase2: tope de giros de la fase 2 mientras no hay solución (una fase 1 que deja el cubo lejos en H1 se
   *   comería todo el presupuesto: «S' M» no se resolvía)
   * @returns {{ movimientos: string[], nodos: number, completo: boolean } | { error: 'piezas' | 'inalcanzable' | 'presupuesto', nodos: number }}
   */
  function resolver(colores, { nodosMax = 3e6, extra1 = 2, maxFase2 = 14, alProgreso } = {}) {
    const id = modelo.identificar(colores);
    if (id.errores.length || id.orbitas.some((o) => o.perm.includes(-1))) return { error: 'piezas', nodos: 0 };
    const est0 = id.orbitas;
    const perm0 = permDeEstado(est0);
    if (!cadenaG.contiene(perm0)) return { error: 'inalcanzable', nodos: 0 };
    let nodos = 0, agotado = false;
    /** @type {number[] | null} */
    let mejor = null;
    /** @type {number[]} */
    const camino1 = [];
    const v1 = Int32Array.from(c1.map((c) => c.indiceDe(est0)));
    const h0 = heur(P1, v1);
    let siguienteAviso = nodosMax / 50;
    const avisar = () => { if (alProgreso && nodos >= siguienteAviso) { siguienteAviso += nodosMax / 50; alProgreso(Math.min(1, nodos / nodosMax)); } };

    /** Fase 2 (índices locales de H1), con cota. @param {EstOrbita[]} est @param {number} cota @param {number} ultimo global */
    function fase2(est, cota, ultimo) {
      const v2 = Int32Array.from(lista2.map((c) => c.indiceDe(est)));
      if (v2.some((x) => x < 0)) return null;
      /** @type {number[]} */
      const camino = [];
      const nC = lista2.length, nH = idxH1.length;
      const ult0 = ultimo >= 0 ? idxH1.indexOf(ultimo) : -1;
      /** @param {Int32Array} v @param {number} g @param {number} lim @param {number} ult @returns {boolean} */
      function dfs(v, g, lim, ult) {
        const hh = heur(P2, v);
        if (hh === 0) { let ok = true; for (let k = 0; k < nC; k++) if (v[k] !== 0) { ok = false; break; } if (ok) return true; }
        if (g + Math.max(hh, 1) > lim) return false;
        for (let m = 0; m < nH; m++) {
          if (ult >= 0 ? !permitido2[ult][m] : g === 0 && ultimo >= 0 && !permitido[ultimo][idxH1[m]]) continue;
          if (++nodos > nodosMax) { agotado = true; return false; }
          if ((nodos & 4095) === 0) siCancelada();
          const w = new Int32Array(nC);
          for (let k = 0; k < nC; k++) w[k] = lista2[k].tabla[v[k] * nH + m];
          camino.push(m);
          if (dfs(w, g + 1, lim, m)) return true;
          camino.pop();
          if (agotado) return false;
        }
        return false;
      }
      // tras la fase 1 el primer giro de la fase 2 sigue la regla de sucesores con el último de la fase 1
      // (si el último no es de H1, ult0 = -1 y la regla se mira con el índice global: «Fw S2» no vale, «F S2» sí)
      for (let lim = heur(P2, v2); lim <= cota; lim++) {
        if (dfs(v2, 0, lim, ult0)) return camino.map((m) => idxH1[m]);
        if (agotado) return null;
      }
      return null;
    }

    /** @param {Int32Array} v @param {number} g @param {number} lim @param {number} ult */
    function dfs1(v, g, lim, ult) {
      const hh = heur(P1, v);
      if (g === lim) {
        if (hh !== 0) return;
        if (g > 0 && enH1[ult]) return; // sería de la fase 2
        let P = perm0;
        for (const m of camino1) P = componerImagen(P, imagenes[m]);
        if (!cadenaH1.contiene(P)) return;
        const cota = mejor ? mejor.length - 1 - g : maxFase2;
        if (cota < 0) return;
        let est = est0;
        for (const m of camino1) est = modelo.aplicarPiezas(est, movs[m]);
        const s2 = fase2(est, cota, ult);
        if (s2 && (!mejor || g + s2.length < mejor.length)) mejor = camino1.concat(s2);
        return;
      }
      if (g + hh > lim) return;
      for (let m = 0; m < nM; m++) {
        if (ult >= 0 && !permitido[ult][m]) continue;
        if (++nodos > nodosMax) { agotado = true; return; }
        if ((nodos & 4095) === 0) siCancelada();
        avisar();
        const w = new Int32Array(v.length);
        for (let k = 0; k < v.length; k++) w[k] = c1[k].tabla[v[k] * nM + m];
        camino1.push(m);
        dfs1(w, g + 1, lim, m);
        camino1.pop();
        if (agotado) return;
        if (mejor && g + 1 >= mejor.length) return;
      }
    }
    let limiteMax = Infinity;
    for (let lim = h0; lim <= 30 && lim <= limiteMax; lim++) {
      if (mejor && lim >= mejor.length) break;
      dfs1(v1, 0, lim, -1);
      if (agotado) break;
      if (mejor && limiteMax === Infinity) limiteMax = lim + extra1;
    }
    if (alProgreso) alProgreso(1);
    if (!mejor) return { error: 'presupuesto', nodos };
    return { movimientos: mejor.map((m) => movs[m]), nodos, completo: !agotado };
  }

  return {
    resolver, modelo, movs, cadenaG, cadenaH1, bytes, permDeEstado,
    info: {
      fase1: podas1.map((t) => ({ total: t.total, profMax: t.profMax })),
      fase2: podas2.map((t) => ({ total: t.total, profMax: t.profMax })),
      coordenadas1: c1.map((c) => c.tam), coordenadas2: lista2.map((c) => c.tam),
    },
  };
}
