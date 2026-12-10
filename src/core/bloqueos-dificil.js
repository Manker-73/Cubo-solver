// @ts-check
// Configuraciones vendadas «difíciles de deshacer» (sesión «análisis que no acaba», 10/12/2026).
//
// El caso: un 5x5 diseñado para que cueste mezclarlo (TheMaoiSha, «Bandaged 555 RUF 2»). Su tabla de
// geometrías no cabe (más de 60 millones hasta distancia 18) y además:
//   - los 300 lazos más cortos de la bola son todos la identidad (giros que conmutan), así que el grupo
//     de la fase 2 solo crecía con lazos al azar, largos;
//   - la cota superior del grupo no se puede alcanzar (ver refinarCota), y sin alcanzarla el bucle de
//     los lazos al azar no tenía otro final que sus 40 vueltas;
//   - el buscador de geometría de siempre no encuentra la vuelta desde una geometría bien mezclada.
// Aquí está lo que se usa en esos casos. Todo es determinista (sin tiempos). DECISIONES.md lo explica.

import { crearCadena, completarAleatorio } from './schreier.js';
import { rngConSemilla } from './rng.js';
import { bfsColocaciones, buscarCaminoABola, paseoGeometria } from './bloqueos-geo.js';

/**
 * @import { ModeloBloqueos, Geometrias } from './bloqueos.js'
 * @import { CodigoGeometria } from './bloqueos-geo.js'
 * @typedef {{ perm: Int16Array, palabra: number[] }} Lazo
 */

/** Geometrías que puede ver el buscador de siempre en cada prueba de la sonda. */
const NODOS_SONDA = 100000;
const PRUEBAS_SONDA = 4;

/**
 * ¿Es difícil volver a la bola desde una geometría mezclada? Se prueba con unos paseos largos (semilla
 * propia: no gasta números del análisis) y el buscador de siempre con pocos nodos.
 * @param {CodigoGeometria} cod @param {Geometrias} geo @param {number} pasos
 */
export function esGeometriaDificil(cod, geo, pasos) {
  const rng = rngConSemilla(20261210);
  for (let i = 0; i < PRUEBAS_SONDA; i++) {
    const x = paseoGeometria(cod, cod.x0, rng, pasos);
    if (!buscarCaminoABola(cod, geo, x, cod.sumaBloques, { peso: 2, maxNodos: NODOS_SONDA })) return true;
  }
  return false;
}

/**
 * Los lazos más cortos de la bola que hacen algo, sin repetir: camino(u) · m · camino(v)⁻¹ para las
 * aristas (u, m, v) que no son del árbol, de menor a mayor longitud, quitando los que son la identidad
 * y los que hacen lo mismo que otro anterior. Que un lazo sea la identidad se ve sin multiplicar
 * permutaciones: camino(u) · m = camino(v), pieza a pieza.
 * @param {ModeloBloqueos} mod @param {Geometrias} geo
 * @param {number[]} orden aristas de menor a mayor longitud @param {number} cuantos
 * @returns {Lazo[]}
 */
export function lazosCortos(mod, geo, orden, cuantos) {
  const { nS, MAPA, resuelto } = mod;
  const P = mod.soporte.puntos;
  // dónde deja cada pieza el camino del árbol hasta cada geometría (se rellena en orden: el padre, antes)
  const D = new Int16Array(geo.n * nS);
  D.set(resuelto);
  let hechos = 1;
  const hasta = (/** @type {number} */ n) => {
    for (; hechos <= n; hechos++) {
      const a = geo.padre[hechos] * nS, b = hechos * nS, M = MAPA[geo.mov[hechos]];
      for (let i = 0; i < nS; i++) D[b + i] = M[D[a + i]];
    }
  };
  const inversa = (/** @type {number[]} */ w) => w.slice().reverse().map((m) => mod.inversoMov[m]);
  const vistos = new Set();
  /** @type {Lazo[]} */
  const lazos = [];
  const vuelta = new Int16Array(P), S = new Int16Array(nS);
  for (const a of orden) {
    const u = geo.aristas[3 * a], m = geo.aristas[3 * a + 1], v = geo.aristas[3 * a + 2];
    hasta(Math.max(u, v));
    const M = MAPA[m], bu = u * nS, bv = v * nS;
    let i = 0;
    while (i < nS && M[D[bu + i]] === D[bv + i]) i++;
    if (i === nS) continue;
    for (i = 0; i < nS; i++) vuelta[D[bv + i]] = resuelto[i];
    for (i = 0; i < nS; i++) S[i] = vuelta[M[D[bu + i]]];
    const k = String.fromCharCode.apply(null, /** @type {number[]} */ (/** @type {unknown} */ (S)));
    if (vistos.has(k)) continue;
    vistos.add(k);
    const palabra = mod.reducirPalabra(geo.palabra(u).concat([m], inversa(geo.palabra(v))));
    const perm = new Int16Array(P);
    for (let p = 0; p < P; p++) { let q = p; for (const g of palabra) q = MAPA[g][q]; perm[p] = q; }
    lazos.push({ perm, palabra });
    if (lazos.length >= cuantos) break;
  }
  return lazos.sort((a, b) => a.palabra.length - b.palabra.length);
}

/**
 * Cota superior más fina del grupo de la fase 2. La de cotaGrupoFase2 (U: los elementos del cubo SIN
 * bloques que dejan los bloques en su sitio) no mira si se puede llegar a ellos con giros legales. En
 * el 5x5 de TheMaoiSha, por ejemplo, las cinco esquinas sueltas solo se mueven con un grupo de orden
 * 20 (no 120), como las esquinas de un 3x3 en el que solo giran R y U: la cota quedaba 6 veces alta.
 *
 * Para cada tipo de pieza O: si se quitan los bloques que no tienen piezas de ese tipo, quedan menos
 * restricciones, así que todo lazo del vendado es un lazo de ese problema relajado, que tiene pocas
 * geometrías y se enumera entero. Su grupo V se calcula exactamente sobre las piezas O, y entonces
 * |G| = |G sobre O| · |núcleo| ≤ |V sobre O| · (|U| / |U sobre O|).
 * @param {ModeloBloqueos} mod @param {CodigoGeometria} cod
 * @param {{ cota: bigint, gens: Int16Array[] }} U cota de siempre y generadores del estabilizador de los bloques
 * @param {Int16Array[]} gensG elementos del grupo de la fase 2 ya encontrados (entre ellos y U.gens tienen que generar U)
 * @param {bigint} ordenG su orden (si la cota llega a él, no se sigue)
 * @param {() => number} rng
 * @returns {{ cota: bigint, tipo: string } | null} null si no mejora la de siempre
 */
export function refinarCota(mod, cod, U, gensG, ordenG, rng) {
  const { piezas } = mod;
  const P = mod.soporte.puntos;
  const gensU = U.gens.concat(gensG);
  /** @type {{ cota: bigint, tipo: string } | null} */
  let mejor = null;
  for (const tipo of new Set(mod.moviles.map((k) => piezas[k].tipo))) {
    const puntos = mod.moviles.filter((k) => piezas[k].tipo === tipo).flatMap((k) => piezas[k].puntos);
    const indice = new Int16Array(P).fill(-1);
    puntos.forEach((p, i) => { indice[p] = i; });
    // bloques con piezas de ese tipo (clases enteras, para que un lazo siga siendo un lazo)
    const bloques = mod.clases.filter((c) => c.bloques.some((b) => mod.bloques[b].piezas.some((k) => piezas[k].tipo === tipo)))
      .flatMap((c) => c.bloques).sort((a, b) => a - b);
    if (!bloques.length) continue;
    const t = bfsColocaciones(cod, 20000, { bloques, aristas: true });
    if (!t.completo) continue;
    // V sobre O: todos los lazos del problema relajado (Schreier–Sims determinista)
    const n = puntos.length;
    const caminos = new Int16Array(t.n * n);
    for (let j = 0; j < n; j++) caminos[j] = puntos[j];
    for (let i = 1; i < t.n; i++) { const M = mod.MAPA[t.mov[i]]; for (let j = 0; j < n; j++) caminos[i * n + j] = M[caminos[t.padre[i] * n + j]]; }
    const V = crearCadena(n);
    const vuelta = new Int16Array(P);
    const vistos = new Set();
    for (let a = 0; a < t.aristas.length; a += 3) {
      const u = t.aristas[a] * n, M = mod.MAPA[t.aristas[a + 1]], v = t.aristas[a + 2] * n;
      for (let j = 0; j < n; j++) vuelta[caminos[v + j]] = j;
      const g = new Int16Array(n);
      for (let j = 0; j < n; j++) g[j] = vuelta[M[caminos[u + j]]];
      const k = g.join(',');
      if (!vistos.has(k)) { vistos.add(k); V.incluir(g); }
    }
    // U sobre O: |U| / |los de U que no mueven ninguna pieza de O|
    const cad = crearCadena(P, { prefijo: puntos, sinSchreier: true });
    completarAleatorio(cad, gensU, rng, { seguidas: 50, todos: true });
    if (cad.orden() !== U.cota) return null; // (los elementos encontrados no bastan para generar U)
    let UO = 1n;
    for (let k = 0; k < n; k++) UO *= BigInt(cad.niveles[k].rep.size);
    const cota = (U.cota / UO) * V.orden();
    if (cota < (mejor ? mejor.cota : U.cota)) mejor = { cota, tipo };
    if (mejor && mejor.cota === ordenG) break;
  }
  return mejor;
}
