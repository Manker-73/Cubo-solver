// @ts-check
// Skewb 2x2 (SuperZ) (#/otros/skewb-2x2; docs/decisiones/otros.md): un cubo que gira a la vez como un 2x2 (caras, 90°) y como un
// Skewb (alrededor de las esquinas, 120°). Geometría y notación: skewb-2x2-geo.js; solver: skewb-2x2-solver.js.
//
// Es un grupo (ningún giro se bloquea) de orden 7!·3⁷·24!/2 con la esquina DBL fija: las esquinas en cualquier colocación y con
// cualquier giro (también una sola girada, imposible en un 2x2) y los 24 triángulos con la misma paridad que las esquinas
// (Schreier–Sims, tests/skewb-2x2.test.mjs). Con cuatro triángulos iguales de cada color esa paridad no se ve: quedan
// 7!·3⁷·24!/(4!)⁶ ≈ 3,58·10²² posiciones, y todo reparto de los triángulos es posible.

import { definirPuzzle } from '../core/puzzle.js';
import { modelo3DGeo } from '../core/geopuzzle.js';
import { CAMARA_CUBO } from '../core/modelo3d.js';
import { crearModeloPiezas } from '../core/piezas.js';
import { barajar, entero, rngSeguro } from '../core/rng.js';
import { permutacionesDeColor, reetiquetar } from '../core/simetria.js';
import { svgDePegatinas } from '../core/render.js';
import { PALETA_CUBO, CARAS } from './nxn.js';
import { NOMBRES_ESQUINAS, erroresDePiezas, nombreColor, piezasCubo } from './cubo-comun.js';
import { PERMS, ejeDe, geo, invertirMovimiento, parsear, permDe } from './skewb-2x2-geo.js';
import { PRESUPUESTO, crearTablas, resolverEstado, tablasListas } from './skewb-2x2-solver.js';

/** @import { EstadoPegatinas, GiroManual, Movimiento, OpcionesRender, OpcionesResolver, Rng, Validacion } from '../core/tipos.js' */

const RESUELTO = /** @type {EstadoPegatinas} */ (geo.resuelto);
const ESQUINAS = /** @type {number[][]} */ (piezasCubo(2).esquinas), DBL = NOMBRES_ESQUINAS.indexOf('DBL');
const SIGMAS = /** @type {number[][]} */ (permutacionesDeColor(geo.rotaciones, geo.resuelto, CARAS.map((/** @type {string} */ _, /** @type {number} */ f) => f * 4)));
const modelo = crearModeloPiezas({ orbitas: [{ nombre: 'esquinas', piezas: ESQUINAS }], movimientos: PERMS, coloresResuelto: RESUELTO });
const COLORES_ESQUINA = [ESQUINAS.map((e) => e.map((i) => RESUELTO[i]))];

/** Renombra los colores para que la esquina DBL quede en su sitio. @param {EstadoPegatinas} e @returns {EstadoPegatinas} */
function normalizar(e) {
  const s = SIGMAS.find((x) => ESQUINAS[DBL].every((i) => x[e[i]] === RESUELTO[i]));
  if (!s) throw new Error('Skewb 2x2: la esquina DBL no existe.');
  return /** @type {EstadoPegatinas} */ (reetiquetar(e, s));
}

// ---------- validador ----------
/** @param {EstadoPegatinas} e @returns {Validacion} */
function validar(e) {
  /** @param {string[]} errores @returns {Validacion} */
  const no = (errores) => ({ valido: false, errores, resultado: 'imposible' });
  if (!Array.isArray(e) || e.length !== 48) return no(['El estado no es de este puzzle.']);
  /** @type {string[]} */
  const errores = [];
  // los triángulos de centro y las pegatinas de esquina se cuentan aparte: ningún giro cambia unos por otros
  for (const [desde, uno, varios] of /** @type {Array<[number, string, string]>} */ ([[0, 'pegatina de esquina', 'pegatinas de esquina'], [24, 'triángulo de centro', 'triángulos de centro']])) {
    const cuenta = [0, 0, 0, 0, 0, 0];
    let vacias = 0;
    for (const c of e.slice(desde, desde + 24)) { if (Number.isInteger(c) && c >= 0 && c < 6) cuenta[c]++; else vacias++; }
    if (vacias) errores.push(vacias === 1 ? `Queda 1 ${uno} sin pintar.` : `Quedan ${vacias} ${varios} sin pintar.`);
    else cuenta.forEach((n, c) => { if (n !== 4) errores.push(`Hay ${n} ${n === 1 ? uno : varios} de color ${nombreColor(c)} y debería haber 4.`); });
  }
  if (errores.length) return no(errores);
  errores.push(...erroresDePiezas(modelo.identificar(e), [NOMBRES_ESQUINAS], ['esquina'], COLORES_ESQUINA));
  // nada más: con las ocho esquinas bien, toda colocación, todo giro y todo reparto de los triángulos se alcanza (tests: orden del grupo)
  return errores.length ? no(errores) : { valido: true, errores: [], resultado: 'valido' };
}

// ---------- solver y scramble ----------
/** @param {EstadoPegatinas} e @param {OpcionesResolver} [op] */
function resolver(e, op = {}) {
  const t0 = performance.now(), v = validar(e);
  if (!v.valido) return { ok: /** @type {const} */ (false), errores: v.errores };
  const movimientos = resolverEstado(normalizar(e), { alProgreso: op.alProgreso });
  return { ok: /** @type {const} */ (true), movimientos, ms: performance.now() - t0 };
}
/** Un estado cualquiera de los posibles (con la DBL fija), todos con la misma probabilidad. @param {Rng} rng @returns {EstadoPegatinas} */
function estadoAleatorio(rng) {
  const otras = NOMBRES_ESQUINAS.map((_, i) => i).filter((i) => i !== DBL), piezas = barajar(rng, otras);
  const perm = NOMBRES_ESQUINAS.map((_, i) => i), ori = perm.map(() => 0);
  otras.forEach((h, k) => { perm[h] = piezas[k]; ori[h] = entero(rng, 3); });
  return modelo.aColores([{ perm, ori }], [...RESUELTO.slice(0, 24), .../** @type {number[]} */ (barajar(rng, RESUELTO.slice(24)))]);
}
/** Estado al azar y los giros que llevan a él. @param {Rng} [rng] */
function scrambleDetallado(rng = rngSeguro()) {
  const estado = estadoAleatorio(rng);
  const movs = resolverEstado(estado, { ancho: PRESUPUESTO.anchoScramble });
  return { estado, movimientos: movs.slice().reverse().map(invertirMovimiento) };
}

// ---------- dibujo y giros a mano ----------
/** @param {EstadoPegatinas} e @param {OpcionesRender} [op] */
function renderizar(e, op = {}) {
  const f = op.vista ? CARAS.indexOf(op.vista) : -1;
  return svgDePegatinas(geo.pegatinas2D, e, op.paleta || PALETA_CUBO, f < 0 ? op : { ...op, solo: RESUELTO.flatMap((c, i) => (c === f ? [i] : [])) });
}
/** La red con el nombre de cada esquina. @param {{ paleta?: any }} [op] */
function leyendaNotacion({ paleta } = {}) {
  const nombres = ESQUINAS.flatMap((l, k) => l.map((i) => {
    const p = /** @type {number[][]} */ (geo.pegatinas2D[i].poligono), [x, y] = [0, 1].map((j) => p.reduce((a, v) => a + v[j], 0) / p.length);
    return `<text x="${x.toFixed(2)}" y="${(y + 0.09).toFixed(2)}">${NOMBRES_ESQUINAS[k]}</text>`;
  }));
  return {
    svg: renderizar(RESUELTO, { paleta }).replace('</svg>', `<g font-size="0.26" font-weight="700" text-anchor="middle" fill="#111" stroke="#fff" stroke-width="0.07" paint-order="stroke" stroke-linejoin="round" aria-hidden="true">${nombres.join('')}</g></svg>`),
    texto: 'Con una letra, las caras, como en un 2x2: U (arriba), R (derecha), F (delante), D (abajo), L (izquierda) y B (detrás), un cuarto de vuelta; U2 es media vuelta y U\', al revés. Con tres letras, los giros de Skewb: el nombre de una esquina son sus tres caras, y URF gira medio cubo un tercio de vuelta en sentido horario mirando esa esquina de frente; URF\', al revés. No es la notación del Skewb de la WCA, donde R, U, L y B son esquinas.',
  };
}
/** @returns {GiroManual[]} */
const girosManuales = () => CARAS.map((/** @type {string} */ c) => ({
  nombre: `Cara ${c}`,
  giros: [[c, '↻ 90°'], [c + '2', '180°'], [c + "'", '↺ 90°']].map(([mov, t]) => ({ mov, etiqueta: `${mov} · ${t}` })),
})).concat(NOMBRES_ESQUINAS.map((c) => ({
  nombre: `Esquina ${c}`,
  giros: [[c, '↻ 120°'], [c + "'", '↺ 120°']].map(([mov, t]) => ({ mov, etiqueta: `${mov} · ${t}` })),
})));

export default definirPuzzle({
  id: 'skewb-2x2',
  nombre: 'Skewb 2x2 (SuperZ)',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  nota: 'Un cubo que gira a la vez como un 2x2 (las caras, 90°) y como un Skewb (alrededor de las esquinas, 120°). Ningún giro se bloquea ni cambia su forma. El nombre SuperZ es de la versión de Vladimir Yaroslavskiy (2012), con modelo 3D de Evgeniy Grigoriev; la primera idea que llegó a funcionar es de Adam G. Cowan (2009). En serie lo fabrica LimCube. No es la WonderZ, que solo deja hacer giros de Skewb con ciertas esquinas juntas.',
  descripcion: 'Junta cada triángulo de centro con una esquina de su color mezclando los dos tipos de giro, y acaba como un 2x2. No es óptima, salvo a 7 giros o menos del resuelto.',
  tipoScramble: 'estado aleatorio',
  costeScramble: 1500,
  avisoInicializacion: 'Preparando las tablas del Skewb 2x2…',
  progresoResolver: true,
  paleta: PALETA_CUBO,
  estadoResuelto: () => RESUELTO.slice(),
  /** @param {EstadoPegatinas} e @param {Movimiento} m */
  aplicarMovimiento(e, m) { permDe(m); return geo.aplicar(e, m); },
  /** @param {EstadoPegatinas} e */
  estaResuelto: (e) => e.every((c, i) => c >= 0 && c === e[RESUELTO[i] * 4]),
  invertirMovimiento,
  infoMovimiento(m) { const eje = ejeDe(m); return { eje, clave: eje }; },
  parsear,
  renderizar,
  ...modelo3DGeo(geo, CAMARA_CUBO),
  girosManuales,
  textoGirosManuales: 'Elige una cara (90° o 180°, como en un 2x2) o una esquina (120°, como en un Skewb). Ningún giro se bloquea.',
  leyendaNotacion,
  pegatinasEditables: () => RESUELTO.map((_, i) => i),
  vistasEditor: [{ id: 'red', nombre: 'Red' }].concat(CARAS.map((/** @type {string} */ c) => ({ id: c, nombre: c }))),
  // DBL fija, como en el 2x2; los cuatro triángulos de cada color son iguales
  colocarPiezas: {
    generadores: ['U', 'R', 'F', 'URF', 'UFL', 'UBR', 'DFR'],
    repetir: true,
    nombreTipo: (t) => (t.length === 3 ? ['Esquinas', 'esquina'] : ['Triángulos de centro', 'triángulo']),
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
  geo,
  superZ: { scrambleDetallado, normalizar },
});
