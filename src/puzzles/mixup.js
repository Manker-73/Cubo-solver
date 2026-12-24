// @ts-check
// Mixup Cube 3x3x3 (#/otros/mixup; docs/decisiones/otros.md). Un 3x3 cuyas capas del medio se paran también a 45°: centros y
// aristas se intercambian y el cubo pierde la forma. Geometría y giros: mixup-geo.js; solver: mixup-solver.js.
//
// Estado: 96 facetas (4 por hueco y 3 por esquina); las 54 primeras son las pegatinas del 3x3 con forma de cubo.
// Notación: la del 3x3 (M como L, E como D, S como F) más «/» = 45° y «//» = 135° (wikiwiki.jp/rubik); con el apóstrofo al
// final (M/'), aunque también se lee M'/, que esa página usa igual.
//
// Es un grupo (ningún giro se bloquea) de orden 8!·3⁷·18!·4¹⁸/2: con las esquinas bien giradas, todo reparto de centros y
// aristas en los 18 huecos se alcanza (la mitad que falta solo se notaría en cómo están girados los centros).

import { definirPuzzle } from '../core/puzzle.js';
import { rngSeguro, barajar, entero } from '../core/rng.js';
import { crearModeloPiezas } from '../core/piezas.js';
import cubo3 from './cubo3.js';
import { piezasCubo, NOMBRES_ESQUINAS, comprobarConteo, erroresDePiezas, listaColores } from './cubo-comun.js';
import {
  CAPAS, DE_HUECO, FACETAS, HUECOS, MARCA, N, NOMBRE_HUECO, RESUELTO, ROTACIONES, aplicar, desde54, fueraDeForma, giro3D, leerGiro, nombreGiro,
  permutar, tieneFormaDeCubo, tipoEnHueco, vista3D,
} from './mixup-geo.js';
import { PRESUPUESTO, crearTablas, nombresPorSimetria, resolverEstado, simplificar, tablasListas, volverAlCubo } from './mixup-solver.js';

/** @import { EstadoPegatinas, GiroManual, Movimiento, OpcionesRender, OpcionesResolver, Puzzle, Rng, Validacion } from '../core/tipos.js' */

const ESQUINAS = piezasCubo(3).esquinas;
const COLORES_ESQUINA = ESQUINAS.map((/** @type {number[]} */ pz) => pz.map((f) => RESUELTO[f]));
const modelo = crearModeloPiezas({ orbitas: [{ nombre: 'esquinas', piezas: ESQUINAS }], movimientos: {}, coloresResuelto: RESUELTO });
/** Los dos colores de cada arista (de la pieza 6 en adelante) y el de cada centro. */
const COLORES_PIEZA = HUECOS.map((_, h) => { const [a, , b] = DE_HUECO[h]; return h < 6 ? [RESUELTO[a]] : [RESUELTO[a], RESUELTO[b]]; });
const claveArista = (/** @type {number} */ a, /** @type {number} */ b) => Math.min(a, b) * 6 + Math.max(a, b);
const ARISTAS = new Set(COLORES_PIEZA.slice(6).map(([a, b]) => claveArista(a, b)));

/** Pegatinas a la vista de un hueco: una (centro) o las dos de la arista. @param {EstadoPegatinas} e @param {number} h */
function pegatinasDe(e, h) {
  const t = tipoEnHueco(e, h), q = DE_HUECO[h];
  return t === 0 ? [q[0]] : t === 1 ? [q[0], q[2]] : [q[1], q[3]];
}
/** Las 54 pegatinas a la vista. @param {EstadoPegatinas} e */
const visibles = (e) => [...ESQUINAS.flat(), ...HUECOS.flatMap((_, h) => pegatinasDe(e, h))];

/** @param {EstadoPegatinas} e */
function estaResuelto(e) {
  if (!tieneFormaDeCubo(e)) return false;
  return /** @type {boolean} */ (cubo3.estaResuelto(e.slice(0, 54)));
}
/** El color de un centro va en sus cuatro facetas (cómo está girado no se ve). @param {EstadoPegatinas} e @param {number} i @param {number} color */
function pintar(e, i, color) {
  const r = e.slice(), h = FACETAS[i].hueco;
  if (h >= 0 && tipoEnHueco(e, h) === 0) for (const k of DE_HUECO[h]) r[k] = color; else r[i] = color;
  return r;
}

// ---------- validador ----------
/** @param {EstadoPegatinas} e0 @returns {Validacion} */
function validar(e0) {
  /** @param {string[]} errores @returns {Validacion} */
  const no = (errores) => ({ valido: false, errores, resultado: 'imposible' });
  if (!Array.isArray(e0) || (e0.length !== N && e0.length !== 54)) return no(['El estado no es de este puzzle.']);
  const e = e0.length === 54 ? desde54(e0) : e0;
  // la forma: cada hueco, con un centro o con una arista (dos marcas enfrentadas); seis centros y doce aristas
  let centros = 0;
  for (let h = 0; h < 18; h++) {
    const m = DE_HUECO[h].map((i) => (e[i] === MARCA ? 1 : 0)).join('');
    if (m === '0000') centros++; else if (m !== '0101' && m !== '1010') return no([`En el hueco ${NOMBRE_HUECO[h]} hay una pieza que no existe.`]);
  }
  if (centros !== 6) return no([`Hay ${centros} centros y ${18 - centros} aristas, y tiene que haber 6 y 12.`]);
  let errores = /** @type {string[]} */ (comprobarConteo(visibles(e).map((i) => e[i] ?? -1), 9));
  if (errores.length) return no(errores);
  const ident = modelo.identificar(e);
  errores = /** @type {string[]} */ (erroresDePiezas(ident, [NOMBRES_ESQUINAS], ['esquina'], [COLORES_ESQUINA]));
  /** @type {Set<number>} */
  const vistas = new Set();
  /** @type {Set<number>} */
  const colorCentro = new Set();
  HUECOS.forEach((_, h) => {
    const c = pegatinasDe(e, h).map((i) => e[i]);
    if (c.length === 1) {
      if (DE_HUECO[h].some((i) => e[i] !== c[0])) errores.push(`El centro del hueco ${NOMBRE_HUECO[h]} tiene más de un color.`);
      if (colorCentro.has(c[0])) errores.push(`Hay dos centros de color ${listaColores(c)}.`);
      colorCentro.add(c[0]);
      return;
    }
    const k = claveArista(c[0], c[1]);
    if (!ARISTAS.has(k)) errores.push(`La arista del hueco ${NOMBRE_HUECO[h]} (${listaColores(c)}) no existe.`);
    else if (vistas.has(k)) errores.push(`La arista ${listaColores(c)} está repetida.`);
    vistas.add(k);
  });
  if (errores.length) return no(errores);
  const giro = ident.orbitas[0].ori.reduce((a, x) => a + x, 0) % 3;
  if (giro) return no([`Una esquina está girada: la suma de las orientaciones de las esquinas no es múltiplo de 3 (sobra ${giro === 1 ? 'un giro horario' : 'un giro antihorario'}).`]);
  // nada más: una arista volteada, dos piezas cambiadas o los centros en otro orden sí son posibles (tests: orden del grupo)
  return { valido: true, errores: [], resultado: 'valido' };
}

// ---------- solver y scramble ----------
/** @param {EstadoPegatinas} e0 @param {OpcionesResolver} [op] */
function resolver(e0, op = {}) {
  const t0 = performance.now();
  const v = validar(e0);
  if (!v.valido) return { ok: /** @type {const} */ (false), errores: v.errores };
  const e = e0.length === 54 ? desde54(e0) : e0, r = resolverEstado(e, { alProgreso: op.alProgreso });
  // la primera fase acaba con el último giro tras el que ya no deja de tener forma de cubo
  let corte = 0, x = e;
  r.movs.forEach((m, k) => { x = aplicar(x, m); if (!tieneFormaDeCubo(x)) corte = k + 2; });
  const n = r.movs.length;
  const fases = [{ nombre: 'Volver al cubo', grupo: 'geometria', inicio: 0, fin: corte }, { nombre: 'Como un 3x3', grupo: 'permutacion', inicio: corte, fin: n }].filter((f) => f.fin > f.inicio);
  return { ok: /** @type {const} */ (true), movimientos: r.movs, fases, ms: performance.now() - t0 };
}
/** Un estado cualquiera de los posibles, todos con la misma probabilidad. @param {Rng} rng @returns {EstadoPegatinas} */
function estadoAleatorio(rng) {
  const perm = /** @type {number[]} */ (barajar(rng, [0, 1, 2, 3, 4, 5, 6, 7])), ori = perm.map(() => entero(rng, 3));
  ori[7] = (24 - ori.slice(0, 7).reduce((a, x) => a + x, 0)) % 3;
  const e = /** @type {number[]} */ (modelo.aColores([{ perm, ori }], RESUELTO));
  const piezas = /** @type {number[]} */ (barajar(rng, HUECOS.map((_, h) => h)));
  piezas.forEach((p, h) => {
    const g = entero(rng, 4);
    DE_HUECO[h].forEach((i, k) => { e[i] = RESUELTO[DE_HUECO[p][(k + g) % 4]]; });
  });
  return e;
}
/** Estado al azar, siempre deformado (con forma de cubo es uno de cada 76 millones: se sortea otro), y los giros que llevan a él. @param {Rng} [rng] */
function scrambleDetallado(rng = rngSeguro()) {
  let estado = estadoAleatorio(rng);
  while (tieneFormaDeCubo(estado)) estado = estadoAleatorio(rng);
  const { movs } = resolverEstado(estado, { presupuesto: { ...PRESUPUESTO, candidatos: 2 } });
  // La solución puede acabar con el cubo entero girado, y entonces al revés da el estado con los colores renombrados: se
  // renombran las capas según cómo acaba, para que deje el estado sorteado (sujeto de otra manera) y el reparto sea exacto.
  const fin = movs.reduce(aplicar, estado), giro = ROTACIONES.findIndex((P) => permutar(fin, P).every((c, i) => c === RESUELTO[i]));
  const nombre = nombresPorSimetria()[giro];
  return { estado, movimientos: movs.slice().reverse().map((m) => /** @type {string} */ (nombre.get(invertirMovimiento(m)))) };
}

// ---------- giros ----------
/** @param {Movimiento} m */
function invertirMovimiento(m) { const { capa, octavos } = leerGiro(m); return nombreGiro(capa, 8 - octavos); }
const ORDEN_CAPAS = ['U', 'D', 'R', 'L', 'F', 'B', 'M', 'E', 'S'];
/** @returns {GiroManual[]} */
const girosManuales = () => ORDEN_CAPAS.map((capa) => ({
  nombre: capa,
  giros: (CAPAS[capa].lado ? [2, 4, 6] : [1, 2, 3, 4, 5, 6, 7]).map((k) => {
    const mov = nombreGiro(capa, k);
    return { mov, etiqueta: `${mov} · ${k === 4 ? '' : k < 4 ? '↻ ' : '↺ '}${Math.min(k, 8 - k) * 45}°` };
  }),
}));
/** M'/ y M/' son el mismo giro; se guarda M/'. @param {string} texto */
const parsear = (texto) => texto.trim().split(/\s+/).filter(Boolean).map((m) => m.replace(/[’′]/g, "'").replace(/^([MES])'(\/{1,2})$/, "$1$2'").replace(/2'$/, '2'));

// ---------- «Colocar piezas»: sobre las 54 pegatinas, con forma de cubo ----------
/** @type {Puzzle<EstadoPegatinas> | null} */
let adaptador = null;
function crearAdaptador() {
  if (adaptador) return adaptador;
  // (de un 3x3 solo hacen falta el estado, los colores y las vistas)
  const c = /** @type {Puzzle<EstadoPegatinas>} */ (/** @type {unknown} */ (cubo3));
  adaptador = definirPuzzle({
    id: 'mixup-colocar',
    nombre: 'Mixup Cube',
    capacidades: { scramble: false },
    paleta: c.paleta,
    estadoResuelto: c.estadoResuelto,
    aplicarMovimiento: (e, m) => aplicar(desde54(e), m).slice(0, 54),
    estaResuelto: c.estaResuelto,
    generarScramble: () => [],
    invertirMovimiento,
    infoMovimiento: c.infoMovimiento,
    renderizar: c.renderizar,
    vista3D: c.vista3D,
    giro3D: c.giro3D,
    pegatinasEditables: c.pegatinasEditables,
    // con las capas del medio a 90° los centros van a cualquier cara: ninguno es fijo
    colocarPiezas: { generadores: ORDEN_CAPAS.slice() },
  });
  return adaptador;
}

/** @param {EstadoPegatinas} e @param {OpcionesRender} [opciones] */
function renderizar(e, opciones = {}) {
  if (tieneFormaDeCubo(e)) return cubo3.renderizar(e.slice(0, 54), opciones);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110" class="puzzle-svg" role="img" aria-label="Sin vista 2D: el puzzle no tiene forma de cubo"><g fill="currentColor" font-size="13" text-anchor="middle"><text x="150" y="40">Ahora no tiene forma de cubo:</text><text x="150" y="60">la vista 2D solo existe con esa forma.</text><text x="150" y="86">Usa la vista 3D (ahí también se pinta).</text></g></svg>';
}

export default definirPuzzle({
  id: 'mixup',
  nombre: 'Mixup Cube',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  nota: 'Un 3x3 cuyas capas del medio (M, E y S) también se paran a 45°: centros y aristas se intercambian y el cubo pierde la forma. Inventado por Sergey Makarov (patente de 1985) y rediseñado por Oskar van Deventer en 2009. Para introducir el tuyo: con forma de cubo, píntalo o usa «Colocar piezas»; deformado, repite sus giros con «Girar a mano» hasta tener la misma forma y pinta los colores en 3D.',
  descripcion: 'Primero vuelve a la forma de cubo por un camino que deja un cubo que un 3x3 sabe resolver (sin una arista volteada suelta, dos piezas cambiadas ni centros mal puestos) y luego lo resuelve como un 3x3. La solución no es óptima.',
  tipoScramble: 'estado aleatorio: acaba siempre deformado',
  scrambleSolo3D: true,
  costeScramble: 2300,
  avisoInicializacion: 'Preparando las tablas del Mixup Cube…',
  progresoResolver: true,
  paleta: cubo3.paleta,
  estadoResuelto: () => RESUELTO.slice(),
  aplicarMovimiento: aplicar,
  estaResuelto,
  invertirMovimiento,
  /** @param {Movimiento} m */
  infoMovimiento(m) { const { capa } = leerGiro(m); return { eje: CAPAS[capa].eje, clave: capa }; },
  parsear,
  renderizar,
  vista3D,
  giro3D,
  girosManuales,
  textoGirosManuales: 'Elige una capa: las caras giran 90° o 180°, y las del medio (M, E y S), también 45° y 135°.',
  leyendaNotacion: () => ({
    svg: cubo3.renderizar(cubo3.estadoResuelto()),
    texto: 'Como en el 3x3, y además las capas del medio: M (entre L y R, gira como L), E (entre U y D, gira como D) y S (entre F y B, gira como F). Con «/» giran 45° y con «//», 135°: M/ es 45°, M es 90°, M// es 135° y M2 es 180°; con apóstrofo, al revés (M/\').',
  }),
  pegatinasEditables: (e = RESUELTO) => visibles(e),
  pintar,
  colocarPiezas: {
    generadores: ORDEN_CAPAS.slice(),
    get adaptador() { return crearAdaptador(); },
    desdeColocar: desde54,
    /** @param {EstadoPegatinas} e */
    noDisponible: (e) => (tieneFormaDeCubo(e) ? '' : '«Colocar piezas» solo vale con forma de cubo, y el del editor está deformado. Si el tuyo está deformado, repite sus giros con «Girar a mano» hasta tener la misma forma y pinta los colores; si tiene forma de cubo, pulsa antes «Resetear».'),
  },
  inicializar() {
    const t0 = performance.now(), yaEstaba = tablasListas() && cubo3.estaInicializado();
    crearTablas(); cubo3.inicializar();
    return { ms: performance.now() - t0, yaEstaba };
  },
  estaInicializado: () => tablasListas() && cubo3.estaInicializado(),
  validar,
  resolver,
  estadoAleatorio,
  generarScramble: (/** @type {Rng} */ rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
  // propio: para los tests y las mediciones
  mixup: { scrambleDetallado, volverAlCubo, simplificar, tieneFormaDeCubo, fueraDeForma, rotaciones: ROTACIONES, permutar },
});
