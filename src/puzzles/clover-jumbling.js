// @ts-check
// Clover Cube con jumbling (#/otros/clover-jumbling; docs/decisiones/clover.md). La misma geometría que
// clover.js, con giros parciales: al girar una arista 70,53° (o 109,47°) las esferas de dos vecinas vuelven a coincidir con
// un corte y quedan libres, y el puzzle cambia de forma.
//
// Estado: la postura (rotación acumulada, exacta) de cada una de las 44 piezas: clover-jumbling-geo.js. Los colores no
// cambian de pieza: lo que se ve sale de dónde está cada una. Un giro bloqueado lanza un error que dice qué pieza lo impide.
// Notación: UF = 180°; UF+ / UF- = 70,53° en sentido horario / antihorario mirando la arista desde fuera; los demás ángulos,
// con sus grados (UF+109.47). El sentido de «+» es el que hace legales los algoritmos de Jaap (investigación, 2.3).

import { definirPuzzle } from '../core/puzzle.js';
import { rngSeguro } from '../core/rng.js';
import clover from './clover.js';
import {
  ANGULOS, ARISTAS, CENTROS, IDENTIDAD, PIEZAS, PosturaDesconocida, anguloGiro, bloqueadas, componer, cuaternionDe, esPostura, girar, leerGiro,
  fueraDeForma, matriz, nombreGiro, paradas, piezasDentro, piezasPartidas, porMatriz, posturasResueltas, sitio, tieneFormaDeCubo,
} from './clover-jumbling-geo.js';
import { aColores, bucles, hojasEnCasa, orbitaDePetalo, resolverCubo, resolverPosturas, simplificar, volverAlCubo } from './clover-jumbling-solver.js';

/** @import { EstadoPegatinas, Movimiento, OpcionesRender, Pegatina3D, Puzzle, Rng, Validacion, GiroManual } from '../core/tipos.js' */
/** @import { Giro, Posturas } from './clover-jumbling-geo.js' */

const C = clover.clover;
const COLORES_RESUELTO = clover.estadoResuelto();
const NOMBRE_CARA = ['U', 'R', 'F', 'D', 'L', 'B'];
const esquinaDe = (/** @type {number[]} */ c) => (c[1] > 0 ? 'U' : 'D') + (c[2] > 0 ? 'F' : 'B') + (c[0] > 0 ? 'R' : 'L');
/** Nombre de cada pieza por su casa. */
const NOMBRE_PIEZA = PIEZAS.map((p, k) => {
  if (k < 12) return `la hoja ${ARISTAS[k]}`;
  if (k < 36) { const r = /** @type {{ cara: number, centro: number[] }} */ (C.regiones.find((x) => x.firma === p.firma)); return `el pétalo de ${NOMBRE_CARA[r.cara]} junto a ${esquinaDe(r.centro)}`; }
  const c = [0, 1, 2].map((i) => CENTROS.reduce((s, d, e) => s + ((p.firma >> e) & 1 ? d[i] : 0), 0));
  return `la esquina escondida ${esquinaDe(c)}`;
});
const NOMBRE_ANGULO = ANGULOS.map((a) => `${a.grados.toFixed(a.w ? 2 : 0).replace('.', ',')}°`);

// ---------- giros ----------
/** Por qué está bloqueada una arista. @param {Posturas} P @param {number} e */
function motivoBloqueo(P, e) {
  const l = piezasPartidas(P, e).map((k) => NOMBRE_PIEZA[k]);
  return `${ARISTAS[e]} está bloqueada: su corte atraviesa ${l.slice(0, 2).join(' y ')}${l.length > 2 ? ` y ${l.length - 2} pieza${l.length > 3 ? 's' : ''} más` : ''}.`;
}
/** @param {Posturas} P @param {Movimiento} mov */
function aplicar(P, mov) {
  const m = leerGiro(mov);
  if ((bloqueadas(P) >> m.e) & 1) throw new Error(motivoBloqueo(P, m.e));
  const Q = girarSiSePuede(P, m);
  if (!Q) throw new Error(`no se puede girar ${nombreGiro(m)} desde esta posición: a ese ángulo no se alinea nada.`);
  return Q;
}
/**
 * El giro, o null si deja alguna pieza en una postura fuera de las conocidas. Los ángulos raros (31,59°, 77,88°…) solo valen desde
 * donde los ofrece «Girar a mano»; escritos en un enlace desde otra forma, dejaban el editor con errores internos.
 * @param {Posturas} P @param {Giro} m
 */
function girarSiSePuede(P, m) {
  try {
    const Q = girar(P, m), b = bloqueadas(Q);
    ARISTAS.forEach((_, e) => { if (!((b >> e) & 1)) paradas(Q, e); });
    return Q;
  } catch (err) {
    if (err instanceof PosturaDesconocida) return null;
    throw err;
  }
}
/** @param {Posturas} P */
const estaResuelto = (P) => tieneFormaDeCubo(P) && hojasEnCasa(P) && aColores(P).every((c, i) => c === COLORES_RESUELTO[i]);
/** Grados en sentido horario (0–360), para ordenar. @param {Giro} m */
const vuelta = ({ g }) => (g < 0 ? 360 - ANGULOS[-g].grados : ANGULOS[g].grados);
/** Giros que se ofrecen a mano: los de cada arista libre, y por qué no gira la que no. @param {Posturas} P @returns {GiroManual[]} */
function girosManuales(P) {
  const b = bloqueadas(P);
  return ARISTAS.map((nombre, e) => ((b >> e) & 1
    ? { nombre, motivo: motivoBloqueo(P, e), giros: [] }
    : { nombre, giros: paradas(P, e).sort((x, y) => vuelta(x) - vuelta(y)).map((m) => ({ mov: nombreGiro(m), etiqueta: m.g ? `${m.g > 0 ? '↻' : '↺'} ${NOMBRE_ANGULO[Math.abs(m.g)]}` : '180°' })) }));
}
/** n giros al azar (con jumbling), sin repetir arista. @param {Posturas} P @param {number} n @param {Rng} rng */
function paseo(P, n, rng) {
  /** @type {Giro[]} */
  const movs = [];
  for (let i = 0; i < n; i++) {
    const b = bloqueadas(P), previo = movs.length ? movs[movs.length - 1].e : -1;
    const op = ARISTAS.flatMap((_, e) => (e === previo || (b >> e) & 1 ? [] : paradas(P, e)));
    if (!op.length) break; // (solo queda la última: no se ha visto nunca)
    const m = op[Math.floor(rng() * op.length)];
    P = girar(P, m); movs.push(m);
  }
  return { P, movs };
}

// ---------- validador ----------
/** Último camino al cubo encontrado: «Resolver» valida y luego resuelve el mismo estado. @type {{ clave: string, r: ReturnType<typeof volverAlCubo> } | null} */
let ultimo = null;
/** @param {Posturas} P */
function caminoAlCubo(P) {
  const clave = P.join();
  if (!ultimo || ultimo.clave !== clave) ultimo = { clave, r: volverAlCubo(P) };
  return ultimo.r;
}
/** Estado con forma de cubo dado por sus 48 colores (de «Colocar piezas»). @param {number[]} e @returns {string[]} errores */
function erroresColores(e) {
  const color = (/** @type {number} */ c) => clover.paleta[c].nombre.toLowerCase();
  if (e.some((c) => !Number.isInteger(c) || c < 0 || c > 5)) return ['Hay pegatinas sin pintar o con un color que no existe.'];
  /** @type {string[]} */
  const errores = [];
  C.hojas.forEach(([a, b], h) => {
    const x = COLORES_RESUELTO[a], y = COLORES_RESUELTO[b];
    if (!((e[a] === x && e[b] === y) || (e[a] === y && e[b] === x))) errores.push(`La hoja ${ARISTAS[h]} tiene que tener los colores ${color(x)} y ${color(y)}.`);
  });
  const enHojas = new Set(C.hojas.flat()), cuenta = [0, 0, 0, 0, 0, 0];
  e.forEach((c, i) => { if (!enHojas.has(i)) cuenta[c]++; });
  cuenta.forEach((n, c) => { if (n !== 4) errores.push(`Hay ${n} pétalos de color ${color(c)} y tiene que haber 4.`); });
  return errores;
}
/** @param {number[]} P @returns {Validacion} */
function validar(P) {
  /** @param {string[]} errores @returns {Validacion} */
  const no = (errores) => ({ valido: false, errores, resultado: 'imposible' });
  if (Array.isArray(P) && P.length === 48) { const err = erroresColores(P); return err.length ? no(err) : { valido: true, errores: [], resultado: 'valido' }; }
  if (!Array.isArray(P) || P.length !== 44) return no(['El estado debe tener la postura de las 44 piezas.']);
  if (!P.every(esPostura)) return no(['Hay piezas con una postura que no existe.']);
  if (new Set(P.map((p, k) => sitio(k, p))).size !== 44) return no(['Hay dos piezas en el mismo sitio.']);
  const r = caminoAlCubo(P);
  if (!r) return { valido: false, errores: [], resultado: 'sin-comprobar', avisos: ['No se ha encontrado cómo volver a la forma de cubo desde aquí: no se puede asegurar que el estado sea posible.'] };
  // de vuelta en el cubo, cualquier reparto de los pétalos vale (el grupo tiene todas las permutaciones pares, y hay pétalos iguales)
  if (!hojasEnCasa(r.movs.reduce(girar, P))) return no(['Una hoja está en el sitio de otra: ningún giro cambia las hojas de sitio.']);
  return { valido: true, errores: [], resultado: 'valido' };
}

// ---------- solver y scramble ----------
/** @param {Posturas} P @param {{ alProgreso?: (f: number) => void }} [op] */
function resolver(P, op = {}) {
  const t0 = performance.now();
  if (!Array.isArray(P) || P.length !== 44 || !P.every(esPostura)) return { ok: /** @type {const} */ (false), errores: ['El estado no es de este puzzle.'] };
  if (ultimo && !ultimo.r) ultimo = null; // (un «sin comprobar»: se vuelve a intentar, con su progreso)
  const r = resolverPosturas(P, { alProgreso: op.alProgreso });
  if (!r) return { ok: /** @type {const} */ (false), errores: ['No se ha encontrado cómo volver a la forma de cubo con el presupuesto de búsqueda. Deshaz algún giro con jumbling y vuelve a intentarlo.'] };
  // las fases se simplifican por separado (sus límites quedan claros) y luego en las uniones
  const partes = [['Volver al cubo', 'geometria', r.forma], ['Pétalos a su órbita', 'centros', r.orbitas], ['Sin jumbling', 'aristas', r.final]];
  const movs = simplificar([...r.forma, ...r.orbitas, ...r.final]);
  let fin = 0;
  /** @type {Array<{ nombre: string, inicio: number, fin: number, grupo: string }>} */
  const fases = [];
  /** @type {Giro[]} */
  let hasta = [];
  partes.forEach(([nombre, grupo, m], i) => {
    hasta = [...hasta, .../** @type {Giro[]} */ (m)];
    const inicio = fin;
    fin = i === partes.length - 1 ? movs.length : Math.max(inicio, Math.min(movs.length, simplificar(hasta).length));
    if (fin > inicio) fases.push({ nombre: /** @type {string} */ (nombre), grupo: /** @type {string} */ (grupo), inicio, fin });
  });
  return { ok: /** @type {const} */ (true), movimientos: movs.map(nombreGiro), fases, ms: performance.now() - t0 };
}
/** Colores (48) al azar entre todos los alcanzables con forma de cubo: pétalos en cualquier orden, hojas volteadas o no. @param {Rng} rng */
function coloresAlAzar(rng) {
  const e = COLORES_RESUELTO.slice(), enHojas = new Set(C.hojas.flat());
  const sitios = e.map((_, i) => i).filter((i) => !enHojas.has(i)), col = sitios.map((i) => e[i]);
  for (let i = 23; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [col[i], col[j]] = [col[j], col[i]]; }
  sitios.forEach((i, j) => { e[i] = col[j]; });
  for (const [a, b] of C.hojas) if (rng() < 0.5) [e[a], e[b]] = [e[b], e[a]];
  return e;
}
/**
 * Tramo que deforma: giros, piezas que como poco quedan fuera de los sitios del cubo (de 44) e intentos. Con 5 giros salen
 * ~1800 formas distintas en 2000 scrambles y a la primera más del 90 % de las veces; más giros casi no varían más (docs/decisiones/clover.md).
 */
const TRAMO = { giros: 5, minFuera: 12, intentos: 60 };
/**
 * Giros al azar, todos legales, que dejan sin forma de cubo un estado que la tiene. El primero es siempre a medias (con
 * jumbling) y de una arista que no se puede juntar con el último giro de lo anterior; ninguno se junta con otro.
 * @param {Posturas} P con forma de cubo @param {Giro[]} previos giros que han llevado a P @param {Rng} rng @param {number} [intentos]
 * @returns {Giro[]}
 */
function tramoDeformado(P, previos, rng, intentos = TRAMO.intentos) {
  const largo = simplificar(previos).length;
  const seJunta = (/** @type {Giro[]} */ movs) => simplificar([...previos, ...movs]).length !== largo + movs.length;
  // un solo giro a medias ya no deja un cubo: es lo que queda si ningún intento llega (no se ha visto nunca)
  let mejor = ARISTAS.map((_, e) => [paradas(P, e).filter((m) => m.g)[0]]).filter((movs) => !seJunta(movs))[0];
  let fuera = fueraDeForma(girar(P, mejor[0]));
  for (let i = 0; i < intentos && fuera < TRAMO.minFuera; i++) {
    const { P: Q, movs } = paseo(P, TRAMO.giros, rng), n = fueraDeForma(Q);
    if (n > fuera && movs[0].g && !seJunta(movs)) { mejor = movs; fuera = n; }
  }
  return mejor;
}
/** Estado al azar con forma de cubo (los colores, bien mezclados) y un tramo corto que lo deforma. @param {Rng} [rng] */
function scrambleDetallado(rng = rngSeguro()) {
  const colores = coloresAlAzar(rng);
  const { orbitas, final } = resolverCubo(colores);
  const base = simplificar([...orbitas, ...final]).reverse().map((m) => ({ e: m.e, g: m.g ? -m.g : 0 }));
  const tramo = tramoDeformado(base.reduce(girar, posturasResueltas()), base, rng);
  return { colores, base: base.map(nombreGiro), tramo: tramo.map(nombreGiro), movimientos: [...base, ...tramo].map(nombreGiro) };
}

// ---------- «Colocar piezas»: sobre los 48 colores (solo con forma de cubo) ----------
/** Las 24 rotaciones del cubo como posturas (las medias vueltas de las aristas las generan). */
const ROTACIONES = (() => {
  const medias = ARISTAS.map((_, e) => girar(posturasResueltas(), { e, g: 0 })[e]);
  const r = [IDENTIDAD];
  for (const p of r) for (const m of medias) { const q = componer(m, p); if (!r.includes(q)) r.push(q); }
  return r;
})();
/** Posturas con esos colores: elige qué pétalo de cada color va en cada sitio, con una permutación par. @param {number[]} e @returns {Posturas} */
function desdeColores(e) {
  const P = posturasResueltas();
  C.hojas.forEach(([a], h) => { if (e[a] !== COLORES_RESUELTO[a]) P[h] = girar(P, { e: h, g: 0 })[h]; });
  const casa = PIEZAS.slice(12, 36).map((p) => C.regiones.findIndex((r) => r.firma === p.firma));
  /** pétalo de cada posición @type {number[]} */
  const quien = [];
  casa.forEach((i) => { quien.push(casa.findIndex((h, j) => COLORES_RESUELTO[h] === e[i] && !quien.includes(j))); });
  let impar = false;
  for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) if (quien[j] < quien[i]) impar = !impar;
  if (impar) { const j = quien.findIndex((q, i) => i > 0 && e[casa[i]] === e[casa[0]]); [quien[0], quien[j]] = [quien[j], quien[0]]; }
  quien.forEach((j, i) => { P[12 + j] = /** @type {number} */ (ROTACIONES.find((r) => sitio(12 + j, r) === 12 + i)); });
  return P;
}
/** @type {Puzzle<EstadoPegatinas> | null} */
let adaptador = null;
/** El Clover sin jumbling más seis bucles, que juntan las cuatro órbitas de pétalos en una. */
function crearAdaptador() {
  if (adaptador) return adaptador;
  const extra = bucles().lista.filter((_, i) => i % 60 === 0);
  const pegatina = PIEZAS.slice(12, 36).map((p) => C.regiones.findIndex((r) => r.firma === p.firma));
  const generadores = [...ARISTAS, ...extra.map((_, i) => `bucle${i}`)];
  const { clover: _propio, categoria: _cat, ...base } = /** @type {Puzzle<EstadoPegatinas> & { clover: unknown, categoria?: string }} */ (clover);
  adaptador = definirPuzzle({
    ...base,
    id: 'clover-jumbling-colocar',
    aplicarMovimiento(e, m) {
      const b = extra[generadores.indexOf(m) - 12];
      if (!b) return clover.aplicarMovimiento(e, m);
      const r = e.slice();
      b.de.forEach((j, i) => { r[pegatina[i]] = e[pegatina[j]]; });
      C.hojas.forEach(([x, y], h) => { if ((b.hojas >> h) & 1) { r[x] = e[y]; r[y] = e[x]; } });
      return r;
    },
    colocarPiezas: { generadores, nombreTipo: (t) => (t.length === 2 ? ['Hojas (giran en su sitio)', 'hoja'] : ['Pétalos', 'pétalo']) },
  });
  return adaptador;
}

// ---------- vista 3D: cada pieza, con las mallas de clover.js giradas por su postura ----------
const PIEZA_DE_FIRMA = new Map(PIEZAS.map((p, k) => [p.firma, k]));
/** @typedef {{ pegatinas: Pegatina3D[], radio: number, camara: { desde: number[], arriba: number[] } }} GeometriaForma */
/** @type {{ elementos: Pegatina3D[], pieza: number[], colores: number[], radio: number, camara: GeometriaForma['camara'] } | null} */
let BASE3D = null;
function base3D() {
  if (BASE3D) return BASE3D;
  const g = clover.vista3D ? clover.vista3D(COLORES_RESUELTO).geometria : null;
  if (!g) throw new Error('Clover sin vista 3D');
  const lista = /** @type {Array<Pegatina3D & { firma: number }>} */ (g.pegatinas);
  const pieza = lista.map((p) => PIEZA_DE_FIRMA.get(p.firma) ?? -1); // −1: el núcleo
  BASE3D = {
    // (con su `indice`: al tocar una pegatina, la app dice por qué no se pinta: avisoPintar)
    elementos: lista.map((p, i) => ({ ...p, pieza: pieza[i] < 0 ? 'nucleo' : `p${pieza[i]}` })),
    pieza,
    colores: lista.map((p) => (p.indice == null ? -1 : COLORES_RESUELTO[p.indice])),
    radio: g.radio,
    camara: g.camara,
  };
  return BASE3D;
}
/** Elementos ya girados: índice del elemento y postura. @type {Map<number, Pegatina3D>} */
const GIRADOS = new Map();
/** @param {number} i @param {number} p @returns {Pegatina3D} */
function elementoGirado(i, p) {
  const b = base3D().elementos[i];
  if (p === IDENTIDAD) return b;
  const clave = i * 65536 + p;
  let r = GIRADOS.get(clave);
  if (r) return r;
  const M = matriz(cuaternionDe(p)), v = (/** @type {number[]} */ x) => porMatriz(M, x);
  const malla = /** @type {NonNullable<Pegatina3D['malla']>} */ (b.malla);
  const mover = (/** @type {Float32Array} */ a) => {
    const s = new Float32Array(a.length);
    for (let j = 0; j < a.length; j += 3) for (let k = 0; k < 3; k++) s[j + k] = M[k][0] * a[j] + M[k][1] * a[j + 1] + M[k][2] * a[j + 2];
    return s;
  };
  r = { ...b, puntos: b.puntos.map(v), normal: v(b.normal), centro: v(/** @type {number[]} */ (b.centro)), malla: { posiciones: mover(malla.posiciones), normales: mover(malla.normales), borde: malla.borde } };
  if (GIRADOS.size > 1500) GIRADOS.clear();
  GIRADOS.set(clave, r);
  return r;
}
/** Las últimas geometrías (el mismo objeto mientras no cambie la forma: la vista no rehace sus triángulos). @type {Map<string, GeometriaForma>} */
const FORMAS = new Map();
/** @param {Posturas} P */
function vista3D(P) {
  const b = base3D(), clave = P.join();
  let g = FORMAS.get(clave);
  if (!g) {
    g = { pegatinas: b.elementos.map((e, i) => (b.pieza[i] < 0 ? e : elementoGirado(i, P[b.pieza[i]]))), radio: b.radio, camara: b.camara };
    if (FORMAS.size >= 6) FORMAS.delete(/** @type {string} */ (FORMAS.keys().next().value));
    FORMAS.set(clave, g);
  }
  return { geometria: g, colores: b.colores };
}
/** @param {Posturas} P @param {Movimiento} mov */
function giro3D(P, mov) {
  const m = leerGiro(mov), dentro = new Set(piezasDentro(P, m.e));
  const c = CENTROS[m.e];
  return [{ eje: c.map((x) => x / Math.SQRT2), angulo: anguloGiro(m.g), pegatinas: base3D().pieza.flatMap((k, i) => (dentro.has(k) ? [i] : [])) }];
}

// ---------- vista 2D: la red, solo con forma de cubo ----------
/** @param {Posturas} P @param {OpcionesRender} [opciones] */
function renderizar(P, opciones = {}) {
  if (tieneFormaDeCubo(P) && hojasEnCasa(P)) return clover.renderizar(aColores(P), opciones);
  const n = ARISTAS.filter((_, e) => !((bloqueadas(P) >> e) & 1)).length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110" class="puzzle-svg" role="img" aria-label="Sin vista 2D: el puzzle no tiene forma de cubo"><g fill="currentColor" font-size="13" text-anchor="middle"><text x="150" y="40">Ahora no tiene forma de cubo:</text><text x="150" y="60">la vista 2D solo existe con esa forma.</text><text x="150" y="86">Usa la vista 3D · aristas libres: ${n} de 12</text></g></svg>`;
}

const MOVIMIENTO_AZAR = 20;
export default definirPuzzle({
  id: 'clover-jumbling',
  nombre: 'Clover Cube con jumbling',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  nota: 'Jumbling: girar una arista solo en parte, hasta que otras quedan libres, y así el cubo cambia de forma. Este puzzle no se puede pintar: con forma de cubo, usa «Colocar piezas»; con el cubo deformado, introduce el estado repitiendo sus giros con «Girar a mano».',
  descripcion: 'Clover Cube con giros parciales por las aristas. Primero vuelve a la forma de cubo (con una búsqueda, sin saber qué giros se hicieron), luego lleva cada pétalo a su órbita con secuencias de jumbling y acaba como el Clover sin jumbling. La solución no es óptima.',
  tipoScramble: 'estado aleatorio y giros con jumbling: acaba deformado',
  scrambleSolo3D: true,
  costeScramble: 2500,
  avisoInicializacion: 'Preparando las tablas del Clover Cube…',
  avisoPintar: 'Aquí no se pinta: gira las aristas con los botones de «Girar a mano» o, si tu puzzle tiene forma de cubo, usa «Colocar piezas».',
  progresoResolver: true,
  paleta: clover.paleta,
  estadoResuelto: posturasResueltas,
  aplicarMovimiento: aplicar,
  estaResuelto,
  /** @param {Movimiento} mov */
  invertirMovimiento(mov) { const m = leerGiro(mov); return nombreGiro({ e: m.e, g: m.g ? -m.g : 0 }); },
  /** @param {Movimiento} mov */
  infoMovimiento(mov) {
    const { e } = leerGiro(mov), o = CENTROS.findIndex((c) => c.every((x, k) => x === -CENTROS[e][k]));
    return { eje: ARISTAS[Math.min(e, o)], clave: ARISTAS[e] }; // las opuestas conmutan
  },
  renderizar,
  vista3D,
  giro3D,
  girosManuales,
  accionesEditor: [{ id: 'azar', etiqueta: `${MOVIMIENTO_AZAR} giros al azar`, titulo: 'Con jumbling: casi siempre deja el puzzle sin forma de cubo' }],
  /** @param {Posturas} P */
  aplicarAccion: (P) => paseo(P, MOVIMIENTO_AZAR, rngSeguro()).P,
  leyendaNotacion: () => ({
    svg: clover.renderizar(COLORES_RESUELTO),
    texto: 'Cada letra es una cara (U arriba, D abajo, F delante, B detrás, R derecha, L izquierda) y cada giro, la arista entre dos: UF, media vuelta; UF+ y UF-, 70,53° en sentido horario y antihorario, mirando la arista desde fuera. Los demás ángulos llevan sus grados (UF+109.47).',
  }),
  pegatinasEditables: () => [],
  colocarPiezas: {
    generadores: ARISTAS.slice(),
    get adaptador() { return crearAdaptador(); },
    desdeColocar: desdeColores,
    /** @param {Posturas} P */
    noDisponible: (P) => (tieneFormaDeCubo(P) ? '' : '«Colocar piezas» solo vale con forma de cubo, y el del editor está deformado. Si el tuyo está deformado, repite sus giros con «Girar a mano»; si tiene forma de cubo, pulsa antes «Resetear».'),
  },
  inicializar() { const t0 = performance.now(); const ya = clover.estaInicializado(); clover.inicializar(); bucles(); return { ms: performance.now() - t0, yaEstaba: ya }; },
  estaInicializado: () => clover.estaInicializado(),
  validar,
  resolver,
  generarScramble: (/** @type {Rng} */ rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
  // propio: para los tests y las mediciones
  jumbling: { aColores, desdeColores, coloresAlAzar, scrambleDetallado, tramoDeformado, paseo, volverAlCubo, bucles, orbitaDePetalo, tieneFormaDeCubo, nombrePieza: NOMBRE_PIEZA },
});
