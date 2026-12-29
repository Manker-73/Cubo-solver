// @ts-check
// Time Machine (#/otros/time-machine; docs/decisiones/otros.md): un 2x2 con un dial de 12 sectores en cada cara, diseñado por
// Li Chung Man (SmaZ). Versión sin números: los 12 sectores de un dial son iguales entre sí. Geometría, estado, notación y
// dibujos: time-machine-geo.js; solver: time-machine-solver.js.
//
// Es un grupo (ningún giro se bloquea) de orden 7!·3⁶·72! con la esquina DBL fija: las esquinas, como en un 2x2, y los 72
// sectores en cualquier orden, sin ninguna paridad que los una (Schreier–Sims, tests/time-machine.test.mjs). Con los sectores
// iguales quedan 3.674.160 · 72!/(12!)⁶ ≈ 1,86·10⁵⁸ posiciones, y todo reparto de 12 sectores de cada color es posible.

import { definirPuzzle } from '../core/puzzle.js';
import { rngSeguro, barajar } from '../core/rng.js';
import { reetiquetar } from '../core/simetria.js';
import cubo2 from './cubo2.js';
import { PALETA_CUBO, CARAS } from './nxn.js';
import { NOMBRES_ESQUINAS, nombreColor, piezasCubo, rotacionesColorCubo } from './cubo-comun.js';
import {
  DIAL, N, RESUELTO, ROTACIONES, aplicar, buscarRedundancia, caraDe, giro3D, invertirMovimiento, leerGiro, nombreCapa, nombreDial, permDe,
  renderizar, vista3D,
} from './time-machine-geo.js';
import { PRESUPUESTO, crearTablas, resolverEstado, tablasListas } from './time-machine-solver.js';

/** @import { EstadoPegatinas, GiroManual, Movimiento, OpcionesResolver, Rng, Validacion } from '../core/tipos.js' */

const ESQUINAS = /** @type {number[][]} */ (piezasCubo(2).esquinas), DBL = NOMBRES_ESQUINAS.indexOf('DBL');
const SIGMAS = /** @type {number[][]} */ (rotacionesColorCubo(2));

/** Resuelto: cada cara de un solo color (esquinas y dial), en cualquier orientación. @param {EstadoPegatinas} e */
const estaResuelto = (e) => e.every((c, i) => c >= 0 && c === e[caraDe(i) * 4]);

/** Renombra los colores para que la esquina DBL quede en su sitio. @param {EstadoPegatinas} e @returns {EstadoPegatinas} */
function normalizar(e) {
  const s = SIGMAS.find((x) => ESQUINAS[DBL].every((i) => x[e[i]] === RESUELTO[i]));
  if (!s) throw new Error('Time Machine: la esquina DBL no existe.');
  return /** @type {EstadoPegatinas} */ (reetiquetar(e, s));
}

// ---------- validador ----------
/** @param {EstadoPegatinas} e @returns {Validacion} */
function validar(e) {
  /** @param {string[]} errores @returns {Validacion} */
  const no = (errores) => ({ valido: false, errores, resultado: 'imposible' });
  if (!Array.isArray(e) || e.length !== N) return no(['El estado no es de este puzzle.']);
  /** @type {string[]} */
  const errores = [];
  const diales = e.slice(24), cuenta = [0, 0, 0, 0, 0, 0], vacios = [0, 0, 0, 0, 0, 0];
  diales.forEach((c, i) => { if (Number.isInteger(c) && c >= 0 && c < 6) cuenta[c]++; else vacios[Math.floor(i / 12)]++; });
  const sin = vacios.reduce((a, x) => a + x, 0);
  if (sin) errores.push(`En los diales ${sin === 1 ? 'queda 1 sector' : `quedan ${sin} sectores`} sin pintar (${CARAS.flatMap((c, f) => (vacios[f] ? [`${c}: ${vacios[f]}`] : [])).join(', ')}).`);
  else {
    const sobran = cuenta.flatMap((n, c) => (n > 12 ? [`${n} de color ${nombreColor(c)}`] : [])), faltan = cuenta.flatMap((n, c) => (n < 12 ? [`${n} de color ${nombreColor(c)}`] : []));
    if (sobran.length) errores.push(`Entre los seis diales tiene que haber 12 sectores de cada color: sobran (hay ${sobran.join(', ')}) y faltan (hay ${faltan.join(', ')}).`);
  }
  // las esquinas, las de un 2x2 (conteo, piezas que existen y suma de giros)
  const v = /** @type {{ valido: boolean, errores: string[] }} */ (/** @type {any} */ (cubo2).validar(e.slice(0, 24)));
  if (!v.valido) errores.push(...v.errores.map((x) => `Esquinas (sin contar el dial): ${x[0].toLowerCase()}${x.slice(1)}`));
  // nada más: con las esquinas bien, todo reparto de los sectores se alcanza (tests: orden del grupo)
  return errores.length ? no(errores) : { valido: true, errores: [], resultado: 'valido' };
}

// ---------- solver y scramble ----------
/** @param {EstadoPegatinas} e @param {OpcionesResolver} [op] */
function resolver(e, op = {}) {
  const t0 = performance.now(), v = validar(e);
  if (!v.valido) return { ok: /** @type {const} */ (false), errores: v.errores };
  const ancho = typeof op.ancho === 'number' ? op.ancho : undefined;
  const r = resolverEstado(normalizar(e), { alProgreso: op.alProgreso, ancho });
  return { ok: /** @type {const} */ (true), movimientos: r.movs, ms: performance.now() - t0 };
}
/** Un estado cualquiera de los posibles, todos con la misma probabilidad. @param {Rng} rng @returns {EstadoPegatinas} */
const estadoAleatorio = (rng) => [.../** @type {any} */ (cubo2).estadoAleatorio(rng), .../** @type {number[]} */ (barajar(rng, RESUELTO.slice(24)))];
/** Estado al azar y los giros que llevan a él. @param {Rng} [rng] */
function scrambleDetallado(rng = rngSeguro()) {
  const estado = estadoAleatorio(rng);
  const { movs } = resolverEstado(estado, { ancho: PRESUPUESTO.anchoScramble });
  return { estado, movimientos: movs.slice().reverse().map(invertirMovimiento) };
}

// ---------- giros a mano ----------
/** @returns {GiroManual[]} */
const girosManuales = () => [0, 1, 2, 3, 4, 5].map((f) => ({
  nombre: `Capa ${CARAS[f]}`,
  giros: [1, 2, 3].map((n) => { const mov = nombreCapa(f, n); return { mov, etiqueta: `${mov} · ${n === 2 ? '180°' : n === 1 ? '↻ 90°' : '↺ 90°'}` }; }),
})).concat([0, 1, 2, 3, 4, 5].map((f) => ({
  nombre: `Dial ${CARAS[f].toLowerCase()}`,
  giros: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => { const mov = nombreDial(f, n), k = Math.min(n, 12 - n); return { mov, etiqueta: `${mov} · ${n === 6 ? '' : n < 6 ? '↻ ' : '↺ '}${k * 30}°` }; }),
})));
/** u1 es u, y u6' es u6. @param {string} texto */
const parsear = (texto) => texto.trim().split(/\s+/).filter(Boolean).map((m) => m.replace(/[’′]/g, "'").replace(/^([urfdlb])1('?)$/, '$1$2').replace(/^([urfdlb]6)'$/, '$1').replace(/^([URFDLBxyz]2)'$/, '$1'));

export default definirPuzzle({
  id: 'time-machine',
  nombre: 'Time Machine',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  nota: 'Un 2x2 con un dial de 12 sectores en cada cara. Gira como un 2x2 y, además, cada dial gira por su cuenta de 30° en 30°; al girar una capa, cada dial de las cuatro caras de alrededor le pasa medio dial al siguiente. Lo diseñó Li Chung Man (SmaZ) y lo fabrica en serie LeFun. Esta es la versión sin números: los 12 sectores de un color son iguales. Para pintarla deprisa, «Rellenar dial» pinta los 12 de una cara de un toque; después, corrige sueltos los que no lo sean.',
  descripcion: 'Resuelve las esquinas y los diales a la vez: junta colores de varios diales en cada giro de capa. No es óptima, salvo a 5 giros o menos del resuelto.',
  tipoScramble: 'estado aleatorio',
  costeScramble: 2500,
  avisoInicializacion: 'Preparando las tablas de la Time Machine…',
  progresoResolver: true,
  paleta: PALETA_CUBO,
  estadoResuelto: () => RESUELTO.slice(),
  aplicarMovimiento: aplicar,
  estaResuelto,
  invertirMovimiento,
  /** @param {Movimiento} m */
  infoMovimiento(m) { const { tipo, cara } = leerGiro(m); return { eje: tipo === 'dial' ? 'diales' : cara % 3, clave: `${tipo}${cara}` }; },
  buscarRedundancia,
  parsear,
  renderizar,
  vista3D,
  giro3D,
  girosManuales,
  textoGirosManuales: 'Elige una capa (90° o 180°, con su dial) o un dial (solo él, de 30° en 30°). Ningún giro se bloquea.',
  leyendaNotacion: ({ paleta } = {}) => ({
    svg: renderizar(RESUELTO, { paleta }),
    texto: 'En mayúscula, las capas, como en un 2x2: U (arriba), R (derecha), F (delante), D (abajo), L (izquierda), B (detrás); U2 es media vuelta y U\', al revés. En minúscula, solo el dial de esa cara: el número dice cuántos sectores de 30° y el apóstrofo, en sentido antihorario mirando esa cara. Así, u es el dial de arriba 30°, u3 son 90°, u3\' son 90° al revés y u6, media vuelta.',
  }),
  pegatinasEditables: () => RESUELTO.map((_, i) => i),
  vistasEditor: [{ id: 'red', nombre: 'Red' }].concat(CARAS.map((/** @type {string} */ c) => ({ id: c, nombre: c }))),
  herramientas: [
    { id: 'dial', nombre: 'Rellenar dial', icono: '◎', toques: 1, usaColor: true, mantener: true, titulo: 'Elige color y toca una cara: pinta los 12 sectores de su dial. Tócala otra vez para volver a pintar de uno en uno' },
  ],
  /** @param {EstadoPegatinas} e @param {string} id @param {number[]} indices @param {{ color?: number }} [contexto] */
  usarHerramienta(e, id, indices, contexto = {}) {
    if (id !== 'dial') throw new Error(`Herramienta desconocida: ${id}`);
    const f = caraDe(indices[0]), r = e.slice();
    r.fill(contexto.color ?? 0, DIAL(f), DIAL(f) + 12);
    return r;
  },
  // DBL fija, como en el 2x2; los 12 sectores de cada color son iguales: un solo grupo de la bandeja, con su contador
  colocarPiezas: {
    generadores: ['U', 'R', 'F', 'u', 'r', 'f', 'd', 'l', 'b'],
    repetir: true, // (al colocar un sector, su color sigue elegido para el siguiente)
    nombreTipo: (t) => (t.length === 3 ? ['Esquinas', 'esquina'] : ['Sectores de los diales', 'sector']),
  },
  inicializar() {
    const t0 = performance.now(), yaEstaba = tablasListas();
    crearTablas();
    return { ms: performance.now() - t0, yaEstaba };
  },
  estaInicializado: tablasListas,
  validar,
  resolver,
  estadoAleatorio,
  generarScramble: (/** @type {Rng} */ rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
  // propio: para los tests y las mediciones
  timeMachine: { scrambleDetallado, normalizar, rotaciones: ROTACIONES, permDe },
});
