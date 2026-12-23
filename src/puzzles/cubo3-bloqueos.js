// 3x3 vendado: soporte de bloqueos del 3x3 (el genérico del NxN más una búsqueda
// directa propia: Kociemba con los giros filtrados por la legalidad), ejemplos de
// configuraciones y comparación con el mismo estado sin bloqueos.

import { soporteBloqueosNxN } from './nxn-bloqueos.js';
import { piezasCubo } from './cubo-comun.js';
import { crearModeloPiezas } from '../core/piezas.js';
import { baseNxN } from './nxn.js';
import { resolverKociemba, resolverOptimoKociemba, cuboDesdeIdentificacion, NOMBRES_MOV } from './kociemba.js';

const b = baseNxN(3);
const RESUELTO = b.estadoResuelto();
const { esquinas, aristas } = piezasCubo(3);
const modeloPiezas = crearModeloPiezas({
  orbitas: [{ nombre: 'esquinas', piezas: esquinas }, { nombre: 'aristas', piezas: aristas }],
  movimientos: {},
  coloresResuelto: RESUELTO,
});

/** Cubies (Kociemba) de un estado de colores con los centros en su sitio. */
export function cuboDeColores(estado) {
  return cuboDesdeIdentificacion(modeloPiezas.identificar(estado).orbitas);
}

const base = soporteBloqueosNxN(3);
// Los giros de búsqueda del soporte (U U2 U' R ...) tienen el mismo orden que los de Kociemba
if (base.busqueda.join() !== NOMBRES_MOV.join()) throw new Error('orden de giros distinto del de Kociemba');

// El cubo visto desde sus tres ejes (girado 0, 120 y 240° alrededor de la diagonal URF–DBL: U→R→F→U).
// Kociemba acaba siempre con cuartos de vuelta de U y D y medias vueltas de lo demás: desde otra
// orientación, ese eje es el R-L o el F-B. gira[i] = posición a la que va la pegatina i;
// aGirada[c] = cara de la variante que ocupa la cara c, y giros[m] = giro original del giro m de la variante.
const EJES = (() => {
  const cara = (i) => Math.floor(i / 9);
  const r120 = base.rotaciones.find((m) => cara(m[4]) === 1 && cara(m[13]) === 2 && cara(m[22]) === 0);
  const ejes = [];
  let gira = RESUELTO.map((_, i) => i);
  for (let k = 0; k < 3; k++) {
    const aGirada = [0, 1, 2, 3, 4, 5].map((c) => cara(gira[9 * c + 4]));
    ejes.push({ gira, aGirada, giros: NOMBRES_MOV.map((_, m) => 3 * aGirada.indexOf(Math.floor(m / 3)) + (m % 3)) });
    gira = gira.map((i) => r120[i]);
  }
  return ejes;
})();

/** Orden en que se prueban los ejes: antes los que tienen más caras con el cuarto de vuelta libre (cubo resuelto). */
const ordenEjes = new WeakMap();
function ejesDe(mod) {
  let r = ordenEjes.get(mod);
  if (!r) {
    const libres = (e) => [0, 9].filter((m) => mod.legal(mod.resuelto, e.giros[m])).length;
    // (la ordenación es estable: a igualdad, el U-D de siempre)
    r = EJES.map((e) => ({ e, n: libres(e) })).sort((x, y) => y.n - x.n).map((x) => x.e);
    ordenEjes.set(mod, r);
  }
  return r;
}

/** Kociemba con legalidad desde uno de los tres ejes. */
function kociembaPorEje(mod, S, eje, { msMax, maxLong, objetivo, ultima }) {
  const colores = base.estadoDesde(mod.dondeDesdeS(S));
  const girado = new Array(54);
  colores.forEach((c, i) => { girado[eje.gira[i]] = eje.aGirada[c]; });
  const pila = [S];
  for (let i = 1; i < 64; i++) pila.push(new Int16Array(mod.nS));
  const r = resolverKociemba(cuboDeColores(girado), {
    msMax, maxLong, objetivo,
    ultimaInicial: ultima >= 0 ? eje.aGirada[Math.floor(ultima / 3)] : -1, // giros: 3 por cara, en el orden de Kociemba
    esLegal: (m, k) => mod.legal(pila[k], eje.giros[m]),
    alAvanzar: (m, k) => { mod.aplicarEn(pila[k], eje.giros[m], pila[k + 1]); },
  });
  return r ? r.movimientos.map((n) => eje.giros[NOMBRES_MOV.indexOf(n)]) : null;
}

/**
 * Búsqueda directa del 3x3: Kociemba con cada giro filtrado por la legalidad del
 * estado de su profundidad (las tablas de poda son las del 3x3 normal: siguen
 * siendo cotas inferiores, porque con menos giros nunca se llega antes).
 * Su fase 2 necesita cuartos de vuelta de las dos caras del eje: si los bloques los
 * impiden (UF+F+DF con U y D) casi nunca acaba, así que se empieza por el eje que los
 * tiene libres y, si con ese no sale en msMax, se prueban los otros (con la cuarta parte cada uno).
 * Devuelve la lista de índices de giro o null.
 */
function busquedaRapida(mod, S, { msMax = 500, maxLong = 30, objetivo = 0, ultima = -1 } = {}) {
  for (const [i, eje] of ejesDe(mod).entries()) {
    const r = kociembaPorEje(mod, S, eje, { msMax: i ? msMax / 4 : msMax, maxLong, objetivo, ultima });
    if (r) return r;
  }
  return null;
}

export const soporteBloqueos3x3 = { ...base, busquedaRapida };

const CENTROS = [4, 13, 22, 31, 40, 49];

/**
 * Mejor solución del mismo estado SIN bloqueos: óptima si da tiempo, si no
 * Kociemba. El estado puede estar girado (capas centrales): se cambian los
 * colores para que los centros queden en su sitio, que es el mismo estado visto
 * desde otra orientación.
 */
export function solucionSinBloqueos(estado, { msMax = 400 } = {}) {
  const sigma = new Array(6);
  CENTROS.forEach((c, f) => { sigma[estado[c]] = f; });
  if (sigma.some((x) => x === undefined)) return null;
  const norm = estado.map((c) => sigma[c]);
  const ident = modeloPiezas.identificar(norm);
  if (ident.errores && ident.errores.length) return null;
  const cubo = cuboDesdeIdentificacion(ident.orbitas);
  const opt = resolverOptimoKociemba(cubo, { msMax: msMax * 0.6 });
  if (opt) return { movimientos: opt, optima: true };
  const k = resolverKociemba(cubo, { msMax: msMax * 0.4, objetivo: 0 });
  return k ? { movimientos: k.movimientos, optima: false } : null;
}

/**
 * Configuraciones de ejemplo (claves de las piezas; ver nxn-bloqueos.js) y cubos
 * clásicos por su firma (Bandaged Cube Explorer; las cifras están comprobadas en
 * tests/bloqueos.test.mjs).
 */
export const EJEMPLOS_BLOQUEOS = [
  { id: 'pareja', nombre: 'Una pareja 1x1x2 (esquina + arista)', bloques: [['UFR', 'UF']] },
  { id: 'centro-arista', nombre: 'Centro + arista (1x1x2)', bloques: [['U', 'UF']] },
  { id: '1x2x2', nombre: 'Un bloque 1x2x2', bloques: [['UFR', 'UF', 'UR', 'U']] },
  { id: 'barras', nombre: 'Dos barras 1x1x3', bloques: [['UFL', 'UF', 'UFR'], ['DBL', 'DB', 'DBR']] },
  { id: 'varios', nombre: 'Varios bloques (pareja, barra y centro + arista)', bloques: [['UFR', 'UF'], ['DBL', 'DB', 'DBR'], ['L', 'FL']] },
  { id: '1x2x3', nombre: 'Un bloque 1x2x3', bloques: [['UFL', 'UF', 'UFR', 'UL', 'U', 'UR']] },
  { id: '2x2x2', nombre: 'Un bloque 2x2x2 (solo giran D, L y B)', bloques: [['UFR', 'UF', 'UR', 'FR', 'U', 'F', 'R']] },
  { id: 'casi', nombre: 'Casi bloqueado (solo gira B)', bloques: [['UFR', 'UF', 'UR', 'FR', 'U', 'F', 'R'], ['D', 'DL', 'L']] },
  { id: 'quintamese', nombre: 'Quintamese / Equator Cube (300C0000000C03)', firma: '300C0000000C03' },
  { id: 'bicube', nombre: 'Bicube (E0400B43FC5A1)', firma: 'E0400B43FC5A1' },
  { id: 'meffert', nombre: 'Bandaged Cube de Meffert (1680008C2FB461)', firma: '1680008C2FB461' },
  { id: 'bandaged-cube', nombre: 'Bandaged Cube de twistypuzzles (33EC01800846)', firma: '33EC01800846' },
  { id: 'cab', nombre: 'CAB Cube 5-5 (22006F100000C6)', firma: '22006F100000C6' },
  { id: 'most-signatures', nombre: 'Most signatures Bandaged Cube (10840080200C21)', firma: '10840080200C21' },
];
