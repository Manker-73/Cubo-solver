// @ts-check
// Solver del Clover Cube con jumbling (docs/decisiones/clover.md). Tres fases:
//  1. Forma: volver a la forma de cubo. Búsqueda en haz sobre formas (cuántas piezas están fuera de los sitios del cubo
//     y cuántas aristas hay bloqueadas), con presupuesto de formas visitadas: no conoce los giros que se hicieron.
//  2. Órbitas: en forma de cubo, dejar en cada órbita de los giros de 180° un pétalo de cada color y su paridad bien,
//     con «bucles»: secuencias de 5 giros con jumbling que vuelven al cubo y cambian un pétalo entre dos órbitas.
//  3. El solver del Clover sin jumbling (clover.js), sin tocar.
// Todos los presupuestos son de trabajo (formas, nodos), nunca de tiempo.

import clover from './clover.js';
import { siCancelada } from '../core/cancelacion.js';
import {
  ARISTAS, PIEZAS, CENTROS, IDENTIDAD, bloqueadas, girar, paradas, sitio, fueraDeForma, tieneFormaDeCubo, posturasResueltas,
  posturaInversa, componer, sumarGiros, leerGiro, nombreGiro,
} from './clover-jumbling-geo.js';

/** @import { Giro, Posturas } from './clover-jumbling-geo.js' */

const C = clover.clover;
const bits = (/** @type {number} */ m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

// ---------- forma de cubo <-> 48 pegatinas del Clover sin jumbling ----------
/** Pegatina (índice de clover.js) de cada pétalo (pieza 12 + j) y las dos de cada hoja. */
const PEGATINA_PETALO = PIEZAS.slice(12, 36).map((p) => C.regiones.findIndex((r) => r.firma === p.firma));
if (PEGATINA_PETALO.includes(-1)) throw new Error('Clover con jumbling: los pétalos no son los de clover.js');
const RESUELTO = clover.estadoResuelto();
/** Colores (48) de un estado con forma de cubo. @param {Posturas} P */
export function aColores(P) {
  const e = RESUELTO.slice();
  C.hojas.forEach(([a, b], h) => { if (P[h] !== IDENTIDAD) { e[a] = RESUELTO[b]; e[b] = RESUELTO[a]; } });
  for (let j = 0; j < 24; j++) e[PEGATINA_PETALO[sitio(12 + j, P[12 + j]) - 12]] = RESUELTO[PEGATINA_PETALO[j]];
  return e;
}
/** ¿Está cada hoja en su sitio? (en forma de cubo, siempre: las hojas solo se voltean; se comprueba) @param {Posturas} P */
export const hojasEnCasa = (P) => { for (let h = 0; h < 12; h++) if (sitio(h, P[h]) !== h) return false; return true; };

// ---------- simplificar ----------
const OPUESTA = CENTROS.map((c) => CENTROS.findIndex((d) => d.every((x, k) => x === -c[k])));
/**
 * Junta los giros de la misma arista (seguidos, o con solo giros de la arista opuesta en medio: sus esferas no se tocan,
 * así que ni se bloquean ni comparten piezas).
 * @param {Giro[]} w @returns {Giro[]}
 */
export function simplificar(w) {
  const r = w.slice();
  for (let i = 0; i < r.length;) {
    let j = i + 1;
    while (j < r.length && r[j].e === OPUESTA[r[i].e]) j++;
    const s = j < r.length && r[j].e === r[i].e ? sumarGiros(r[i], r[j]) : undefined;
    if (s === undefined) { i++; continue; }
    r.splice(j, 1);
    if (s) r[i] = s; else r.splice(i, 1);
    i = Math.max(0, i - 2);
  }
  return r;
}

// ---------- fase 1: volver a la forma de cubo ----------
/** Anchos del haz, uno tras otro si el anterior no llega, y giros como mucho. */
export const HAZ = { anchos: [120, 600, 2400], maxGiros: 60 };
// una clave de forma por suma de números al azar (fijos) de cada sitio: no depende del orden de las piezas
/** @type {Array<[number, number]>} */
const NUMEROS = [];
let semilla = 20261223;
const azar = () => { semilla = (semilla * 48271) % 2147483647; return semilla; };
/** @param {Posturas} P */
function claveForma(P) {
  let a = 0, b = 0;
  for (let k = 0; k < 44; k++) {
    const s = sitio(k, P[k]);
    while (NUMEROS.length <= s) NUMEROS.push([azar(), azar()]);
    a = (a + NUMEROS[s][0]) % 67108864; b = (b + NUMEROS[s][1]) % 67108864;
  }
  return a * 67108864 + b;
}
/** @typedef {{ P: Posturas, h: number, m: Giro | null, padre: Nodo | null }} Nodo */
/** @param {Nodo | null} n @returns {Giro[]} */
const caminoDe = (n) => { const r = []; for (; n && n.m; n = n.padre) r.push(n.m); return r.reverse(); };

/**
 * Giros que devuelven la forma de cubo (o null si el presupuesto no llega).
 * @param {Posturas} P0 @param {{ alProgreso?: (f: number) => void, anchos?: number[] }} [op]
 * @returns {{ movs: Giro[], formas: number } | null}
 */
export function volverAlCubo(P0, { alProgreso, anchos = HAZ.anchos } = {}) {
  let formas = 0;
  const inicio = fueraDeForma(P0);
  if (!inicio) return { movs: [], formas };
  for (const ancho of anchos) {
    /** @type {Nodo[]} */
    let haz = [{ P: P0, h: inicio, m: null, padre: null }];
    const vistas = new Set([claveForma(P0)]);
    for (let d = 1; d <= HAZ.maxGiros && haz.length; d++) {
      /** @type {Nodo[]} */
      const sig = [];
      for (const n of haz) {
        siCancelada();
        const b = bloqueadas(n.P);
        for (let e = 0; e < 12; e++) {
          if ((b >> e) & 1) continue;
          for (const m of paradas(n.P, e)) {
            const P = girar(n.P, m), f = fueraDeForma(P);
            formas++;
            if (!f) return { movs: simplificar([...caminoDe(n), m]), formas };
            const k = claveForma(P);
            if (vistas.has(k)) continue;
            vistas.add(k);
            sig.push({ P, h: f + 0.5 * bits(bloqueadas(P)), m, padre: n });
          }
        }
      }
      sig.sort((x, y) => x.h - y.h);
      haz = sig.slice(0, ancho);
      if (alProgreso && haz.length) alProgreso(Math.max(0, 1 - fueraDeForma(haz[0].P) / 44));
    }
  }
  return null;
}

// ---------- bucles: secuencias con jumbling que vuelven al cubo ----------
/** @typedef {{ movs: Giro[], de: Int8Array, hojas: number }} Bucle de[i] = pétalo (posición) que acaba en la posición i */
/** @param {string[]} nombres @returns {Bucle | null} null si se bloquea o no vuelve al cubo */
export function efecto(nombres) {
  const movs = nombres.map(leerGiro);
  let P = posturasResueltas();
  for (const m of movs) { if ((bloqueadas(P) >> m.e) & 1) return null; P = girar(P, m); }
  if (!tieneFormaDeCubo(P) || !hojasEnCasa(P)) return null;
  const de = new Int8Array(24);
  for (let j = 0; j < 24; j++) de[sitio(12 + j, P[12 + j]) - 12] = j;
  let hojas = 0;
  for (let h = 0; h < 12; h++) if (P[h] !== IDENTIDAD) hojas |= 1 << h;
  return { movs, de, hojas };
}
// Los tres tipos (salvo simetrías) de bucles de 5 giros que cambian pétalos de órbita: X Y c Y⁻¹ X⁻¹, encontrados con un
// BFS de encuentro en el medio (docs/decisiones/clover.md); ±70,53° se puede cambiar por ∓109,47° en cualquier sitio.
const TIPOS = [['UF+', 'UL+', 'UB'], ['UF+', 'UL-', 'UF'], ['UF+', 'BL+', 'UL']];
/** Las 48 simetrías del cubo sobre las letras de las caras y si cambian el sentido de los giros (reflexiones). */
const SIMETRIAS = (() => {
  const EJE = /** @type {const} */ (['RL', 'UD', 'FB']);
  /** @type {Array<{ cara: Record<string, string>, espejo: boolean }>} */
  const r = [];
  [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]].forEach((p, i) => {
    for (let s = 0; s < 8; s++) {
      /** @type {Record<string, string>} */
      const cara = {};
      for (let k = 0; k < 3; k++) { const c = (s >> k) & 1; cara[EJE[k][0]] = EJE[p[k]][c]; cara[EJE[k][1]] = EJE[p[k]][1 - c]; }
      r.push({ cara, espejo: (i >= 3) !== (bits(s) % 2 === 1) });
    }
  });
  return r;
})();
/** @param {string} m @param {{ cara: Record<string, string>, espejo: boolean }} q */
export function moverNombre(m, { cara, espejo }) {
  const a = cara[m[0]], b = cara[m[1]], n = ARISTAS.includes(a + b) ? a + b : b + a, resto = m.slice(2);
  return n + (espejo && resto ? (resto[0] === '+' ? '-' : '+') + resto.slice(1) : resto);
}
/** El mismo giro más media vuelta (deja la misma forma). @param {string} m */
const otroLado = (m) => m.slice(0, 2) + (m[2] === '+' ? '-' : '+') + (m.length === 3 ? '109.47' : '');
const contrario = (/** @type {string} */ m) => m.slice(0, 2) + (m[2] === '+' ? '-' : '+') + m.slice(3);

const ORBITA = Int8Array.from(PEGATINA_PETALO, (i) => C.orbitas.findIndex((o) => o.includes(i)));
const CASA_COLOR = Int8Array.from(PEGATINA_PETALO, (i) => RESUELTO[i]);
/** Hojas que tocan cada órbita. */
const HOJAS_ORBITA = [0, 1, 2, 3].map((o) => C.movs.reduce((m, t, e) => (t.some((x) => x.k === o) ? m | (1 << e) : m), 0));
/** Posiciones de cada órbita, y el color de cada una en el resuelto. */
const POSICIONES = [0, 1, 2, 3].map((o) => [...ORBITA.keys()].filter((j) => ORBITA[j] === o));

/**
 * Bucles, solos o tras un giro de 180°, por el par de posiciones cuyos pétalos cambian de órbita.
 * @type {{ lista: Bucle[], porPar: Array<{ a: number, b: number, bucles: Bucle[] }> } | null}
 */
let BUCLES = null;
export const bucles = () => {
  if (BUCLES) return BUCLES;
  /** @type {Map<string, Bucle>} */
  const unicos = new Map();
  for (const [x, y, c] of TIPOS) for (const q of SIMETRIAS) {
    const X = moverNombre(x, q), Y = moverNombre(y, q), M = moverNombre(c, q);
    for (let v = 0; v < 16; v++) {
      const f = efecto([v & 1 ? otroLado(X) : X, v & 2 ? otroLado(Y) : Y, M, v & 4 ? otroLado(contrario(Y)) : contrario(Y), v & 8 ? otroLado(contrario(X)) : contrario(X)]);
      if (f && f.de.some((j, i) => ORBITA[i] !== ORBITA[j])) { const k = `${f.de.join()}|${f.hojas}`; if (!unicos.has(k)) unicos.set(k, f); }
    }
  }
  const lista = [...unicos.values()];
  const medias = ARISTAS.map((n) => /** @type {Bucle} */ (efecto([n])));
  /** @type {Map<number, Bucle[]>} */
  const pares = new Map();
  for (const previo of [null, ...medias]) for (const b of lista) {
    const t = previo ? { movs: [...previo.movs, ...b.movs], de: b.de.map((j) => previo.de[j]), hojas: previo.hojas ^ b.hojas } : b;
    if (previo && previo.movs[0].e === b.movs[0].e) continue; // (se juntaría con el primero: ya está)
    const cruzan = [...t.de].filter((j, i) => ORBITA[i] !== ORBITA[j]).sort((p, q) => p - q);
    if (cruzan.length !== 2) continue;
    const k = cruzan[0] * 24 + cruzan[1];
    const l = pares.get(k);
    if (l) l.push(t); else pares.set(k, [t]);
  }
  BUCLES = { lista, porPar: [...pares].map(([k, l]) => ({ a: Math.floor(k / 24), b: k % 24, bucles: l })) };
  return BUCLES;
};

// ---------- fase 2: un pétalo de cada color en cada órbita, y la paridad ----------
/** Colores que faltan en las órbitas (en total). @param {ArrayLike<number>} col */
function faltan(col) {
  let n = 0;
  for (const o of POSICIONES) { let m = 0; for (const j of o) m |= 1 << col[j]; n += 6 - bits(m); }
  return n;
}
/** Órbitas con la paridad mal (con un pétalo de cada color). @param {ArrayLike<number>} col @param {number} f */
function paridadesMal(col, f) {
  let n = 0;
  POSICIONES.forEach((o, k) => {
    let s = bits(f & HOJAS_ORBITA[k]);
    const p = o.map((j) => o.findIndex((i) => CASA_COLOR[i] === col[j]));
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (p[j] < p[i]) s++;
    n += s & 1;
  });
  return n;
}
/** @typedef {{ col: Int8Array, f: number, g: number, h: number, movs: Giro[] }} NodoOrbitas */
const ANCHO_ORBITAS = 24, POR_PAR = 6, CANDIDATOS = 3;
/**
 * Varias formas de llegar a un estado que se resuelve sin jumbling, de menos a más giros.
 * @param {ArrayLike<number>} col color del pétalo de cada posición @param {number} f hojas volteadas (máscara)
 * @returns {NodoOrbitas[]}
 */
export function ordenarOrbitas(col, f) {
  /** @param {Int8Array} c @param {number} h */
  const coste = (c, h) => { const m = faltan(c); return m ? 3 * m + 5 : 5 * Math.ceil(paridadesMal(c, h) / 2); };
  const c0 = Int8Array.from(col), h0 = coste(c0, f);
  /** @type {NodoOrbitas[]} */
  let haz = [{ col: c0, f, g: 0, h: h0, movs: [] }];
  if (!h0) return haz;
  const { porPar } = bucles();
  /** @type {NodoOrbitas[]} */
  const hechos = [];
  for (let d = 0; d < 30 && haz.length; d++) {
    /** @type {Map<string, NodoOrbitas>} */
    const sig = new Map();
    for (const n of haz) {
      siCancelada();
      const antes = faltan(n.col);
      for (const { a, b, bucles: l } of porPar) {
        // el cambio de órbitas de los dos pétalos no puede empeorar los colores
        const c = Int8Array.from(n.col); [c[a], c[b]] = [c[b], c[a]];
        const despues = faltan(c);
        if (despues > antes || (antes > 0 && despues === antes)) continue;
        const empezar = (d * 7 + a + b) % l.length; // (variar cuáles se prueban)
        for (let i = 0; i < Math.min(l.length, antes ? POR_PAR : l.length); i++) {
          const t = l[(empezar + i) % l.length];
          const col2 = Int8Array.from(t.de, (j) => n.col[j]), f2 = n.f ^ t.hojas, k = `${col2.join('')}${f2}`, g = n.g + t.movs.length;
          const ya = sig.get(k);
          if (ya && ya.g <= g) continue;
          sig.set(k, { col: col2, f: f2, g, h: coste(col2, f2), movs: [...n.movs, ...t.movs] });
        }
      }
    }
    const orden = [...sig.values()].sort((x, y) => x.g + x.h - y.g - y.h);
    for (const x of orden) if (!x.h) hechos.push(x);
    if (hechos.length) break;
    haz = orden.slice(0, ANCHO_ORBITAS);
  }
  return hechos.slice(0, CANDIDATOS);
}

/** Colores (48) → color de cada posición de pétalo y hojas volteadas. @param {number[]} e */
export function reducirColores(e) {
  let f = 0;
  C.hojas.forEach(([a, b], h) => { if (e[a] !== RESUELTO[a]) f |= 1 << h; void b; });
  return { col: PEGATINA_PETALO.map((i) => e[i]), f };
}

/**
 * Solución de un estado con forma de cubo (48 colores): fases 2 y 3.
 * @param {number[]} e @param {(f: number) => void} [alProgreso] @returns {{ orbitas: Giro[], final: Giro[] }}
 */
export function resolverCubo(e, alProgreso) {
  const { col, f } = reducirColores(e);
  const candidatos = ordenarOrbitas(col, f);
  if (!candidatos.length) throw new Error('no se han podido repartir los pétalos entre las órbitas');
  /** @type {{ orbitas: Giro[], final: Giro[] } | null} */
  let mejor = null;
  let mejorN = Infinity;
  candidatos.forEach((n, i) => {
    const x = RESUELTO.slice();
    C.hojas.forEach(([a, b], h) => { if ((n.f >> h) & 1) { x[a] = RESUELTO[b]; x[b] = RESUELTO[a]; } });
    PEGATINA_PETALO.forEach((p, j) => { x[p] = n.col[j]; });
    const r = C.reducir(x);
    if ('errores' in r) throw new Error(r.errores.join(' '));
    const final = C.resolverReducido(r.c, r.f).movs.map((m) => ({ e: m, g: 0 }));
    const total = simplificar([...n.movs, ...final]).length;
    if (total < mejorN) { mejorN = total; mejor = { orbitas: n.movs, final }; }
    if (alProgreso) alProgreso((i + 1) / candidatos.length);
  });
  return /** @type {{ orbitas: Giro[], final: Giro[] }} */ (/** @type {unknown} */ (mejor));
}

/**
 * Solución de cualquier estado: { fases: [forma, órbitas, final] } o null si la fase 1 no encuentra cómo volver al cubo.
 * @param {Posturas} P @param {{ alProgreso?: (f: number) => void }} [op]
 */
export function resolverPosturas(P, { alProgreso = () => {} } = {}) {
  const f1 = volverAlCubo(P, { alProgreso: (f) => alProgreso(0.6 * f) });
  if (!f1) return null;
  const Q = f1.movs.reduce(girar, P);
  if (!hojasEnCasa(Q)) throw new Error('una hoja ha vuelto al cubo en el sitio de otra');
  alProgreso(0.6);
  const { orbitas, final } = resolverCubo(aColores(Q), (f) => alProgreso(0.6 + 0.4 * f));
  return { forma: f1.movs, orbitas, final, formas: f1.formas };
}

export { posturaInversa, componer, nombreGiro, ORBITA as orbitaDePetalo };
