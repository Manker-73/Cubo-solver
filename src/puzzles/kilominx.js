// @ts-check
// Kilominx: el Megaminx con solo las esquinas (20 esquinas de tres colores; sin aristas ni centros).
//
// Geometría, colores y nombres de las caras: los del Megaminx (kilominx-geo.js). Solver: kilominx-solver.js.
//
// Orientación del puzzle entero (docs/decisiones/otros.md): sin centros no hay nada que diga qué cara es cuál, así que
// un estado son en realidad 60 (uno por orientación). El estado se cuenta y se compara RESPECTO A UNA ESQUINA, la
// blanco-verde oscuro-rojo (`respectoAEsquina`): quedan 19!·3^18/2 posiciones. Se puede pintar en cualquier
// orientación, y está resuelto si cada cara es de un solo color, sea cual sea.
//
// Notación, la del Megaminx (y la de csTimer para el Kilominx): U, F, R, BR, BL, L, D, DR, DBR, B, DBL, DL, con X, X2,
// X2', X' (72° y 144° en los dos sentidos).

import { definirPuzzle } from '../core/puzzle.js';
import { modelo3DGeo } from '../core/geopuzzle.js';
import { svgDePegatinas } from '../core/render.js';
import { rngSeguro } from '../core/rng.js';
import { paridad, aplicarPerm } from '../core/perm.js';
import { PALETA_MEGA, CARAS, MOVS_CARA, VECINAS, partirGiro, SUFIJOS } from './megaminx-geo.js';
import { geo, modelo, ESQUINAS, IDX, normales, nombreEsquina } from './kilominx-geo.js';
import { inicializarSolver, solverInicializado, resolverKilominx, simplificar } from './kilominx-solver.js';

/** @import { EstadoPegatinas, Movimiento, Rng, OpcionesRender, ColorPaleta, Vec3 } from '../core/tipos.js' */

const N = 60;
/** @type {number[]} */
const caraDe = geo.pegatinas.map((/** @type {{ cara: number }} */ p) => p.cara);
const nombreColor = (/** @type {number} */ c) => (PALETA_MEGA[c] ? PALETA_MEGA[c].nombre : 'sin pintar');
const nombrePieza = (/** @type {number} */ id) => ESQUINAS[id].caras.map(nombreColor).join('-');

// ---------- Validador ----------
/**
 * Piezas de un estado pintado (en cualquier orientación) o los errores.
 * @param {EstadoPegatinas} estado
 * @returns {{ est: { perm: number[], ori: number[] } } | { errores: string[] }}
 */
function reducir(estado) {
  if (!Array.isArray(estado) || estado.length !== N) return { errores: [`El estado debe tener ${N} pegatinas.`] };
  /** @type {string[]} */
  const errores = [];
  // 1. cinco pegatinas de cada color
  const cuenta = new Array(12).fill(0);
  let sinPintar = 0;
  for (const c of estado) { if (Number.isInteger(c) && c >= 0 && c < 12) cuenta[c]++; else sinPintar++; }
  if (sinPintar) errores.push(`Hay ${sinPintar} pegatina${sinPintar === 1 ? '' : 's'} sin pintar.`);
  cuenta.forEach((n, c) => { if (n !== 5) errores.push(`Hay ${n} pegatina${n === 1 ? '' : 's'} de color ${nombreColor(c)} y debería haber 5 (una cara entera).`); });
  if (errores.length) return { errores };
  // 2. esquinas que existan (ni inventadas ni especulares) y una sola vez cada una
  const { orbitas: [est], errores: malas } = modelo.identificar(estado);
  for (const { tipo, pos } of malas) {
    const colores = ESQUINAS[pos].pegatinas.map((i) => nombreColor(estado[i])).join('-');
    errores.push(tipo === 'espejo'
      ? `La esquina de ${nombreEsquina(pos)} (${colores}) tiene los colores de una esquina real pero en orden especular: esa pieza no existe.`
      : `La esquina de ${nombreEsquina(pos)} tiene los colores ${colores}, que no forman ninguna esquina del Kilominx.`);
  }
  /** @type {number[][]} */
  const donde = ESQUINAS.map(() => []);
  est.perm.forEach((id, p) => { if (id >= 0) donde[id].push(p); });
  const faltan = donde.flatMap((d, id) => (d.length ? [] : [`la ${nombrePieza(id)}`]));
  donde.forEach((d, id) => {
    if (d.length > 1) errores.push(`La esquina ${nombrePieza(id)} aparece ${d.length} veces (en ${d.map(nombreEsquina).join(' y ')}) y falta${faltan.length > 1 ? 'n' : ''} ${faltan.join(', ')}.`);
  });
  if (errores.length) return { errores };
  // 3. restricciones demostradas (Schreier–Sims, tests/kilominx.test.mjs). Las 60 orientaciones del puzzle entero
  //    también las cumplen, así que no hace falta saber cómo está sujeto.
  if (est.ori.reduce((a, b) => a + b, 0) % 3) errores.push('Hay una esquina girada: la suma de los giros de las esquinas no es múltiplo de 3 (alguna esquina está girada 120° respecto a lo posible).');
  if (paridad(est.perm)) errores.push('La permutación de las esquinas es impar (por ejemplo, dos esquinas intercambiadas): es imposible, porque cada giro mueve las esquinas en un ciclo de 5.');
  return errores.length ? { errores } : { est };
}

/** @param {EstadoPegatinas} estado */
function validar(estado) {
  const r = reducir(estado);
  return 'errores' in r ? { valido: false, errores: r.errores } : { valido: true, errores: [] };
}

/** Resuelto: cada cara de un solo color, en cualquiera de las 60 orientaciones. @param {EstadoPegatinas} e */
function estaResuelto(e) {
  const color = new Array(12).fill(-1);
  return e.every((c, i) => { const f = caraDe[i]; if (color[f] < 0) color[f] = c; return c >= 0 && color[f] === c; });
}

// ---------- Orientación del puzzle entero ----------
const ESQ_REF = ESQUINAS.findIndex((e) => [IDX.U, IDX.F, IDX.R].every((f) => e.caras.includes(f)));
/**
 * El mismo estado, girado entero hasta que la esquina blanco-verde oscuro-rojo queda en su sitio (U-F-R): dos estados
 * que solo se distinguen en cómo se sujeta el puzzle dan lo mismo.
 * @param {EstadoPegatinas} e
 * @returns {EstadoPegatinas}
 */
function respectoAEsquina(e) {
  for (const P of geo.rotaciones) {
    if (ESQUINAS[ESQ_REF].pegatinas.every((i) => e[P[i]] === geo.resuelto[i])) return aplicarPerm(e, P);
  }
  throw new Error('Kilominx: falta la esquina blanco-verde oscuro-rojo');
}

// ---------- Scramble de estado aleatorio ----------
/** Posición y orientación al azar (uniforme en los estados alcanzables). @param {Rng} rng */
function piezasAleatorias(rng) {
  const perm = [...Array(20).keys()];
  for (let i = 19; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  if (paridad(perm)) [perm[0], perm[1]] = [perm[1], perm[0]];
  const ori = perm.map(() => Math.floor(rng() * 3));
  ori[19] = (60 - ori.slice(0, 19).reduce((a, b) => a + b, 0)) % 3;
  return { perm, ori };
}
/** @param {{ perm: number[], ori: number[] }} est @returns {EstadoPegatinas} */
const expandir = (est) => modelo.aColores([est], geo.resuelto);

/**
 * Un estado al azar y el scramble que lleva a él desde el resuelto con blanco arriba y verde oscuro delante: su solución
 * al revés. La solución puede acabar en otra orientación (con el color c en la cara f); mirado como el resuelto de
 * partida, lo que se giraba en f se gira en c. Así el scramble deja exactamente el estado elegido, girado entero (sin
 * ese cambio dejaría otro, con los colores cambiados, y el azar no sería uniforme).
 * @param {Rng} rng
 */
function scrambleDetallado(rng) {
  for (;;) {
    const est = piezasAleatorias(rng), estado = expandir(est);
    if (estaResuelto(estado)) continue;
    const { movs } = resolverKilominx(est);
    const fin = movs.reduce((e, m) => geo.aplicar(e, MOVS_CARA[m]), estado);
    const movimientos = movs.map((m) => CARAS[fin[caraDe.indexOf(m >> 2)]] + SUFIJOS[3 - (m & 3)]).reverse();
    return { movimientos, estado };
  }
}

// ---------- Notación ----------
/** @param {Movimiento} m @returns {{ cara: string, f: number, q: number }} */
function partir(m) {
  const g = partirGiro(m);
  if (!g) throw new Error(`Movimiento no válido: "${m}"`);
  return g;
}
/** @param {Movimiento} m */
function invertirMovimiento(m) { const { cara, q } = partir(m); return cara + SUFIJOS[4 - q]; }

/** Dos giros de la misma cara separados solo por caras que conmutan con ella. @param {Movimiento[]} movs */
function buscarRedundancia(movs) {
  const g = movs.map(partir);
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    if (g[j].f === g[i].f) return `${movs[i]} (posición ${i + 1}) y ${movs[j]} (posición ${j + 1}) se pueden unir`;
    if (VECINAS[g[i].f].includes(g[j].f)) break;
  }
  return null;
}

// ---------- Dibujo ----------
const arriba = new Set([IDX.U, ...VECINAS[IDX.U]]);
/** @type {Record<string, number[]>} */
const SOLO = {
  arriba: caraDe.flatMap((f, i) => (arriba.has(f) ? [i] : [])),
  abajo: caraDe.flatMap((f, i) => (arriba.has(f) ? [] : [i])),
};
/** Centro de cada cara en la red: la media de sus cinco pegatinas. */
const CENTRO_2D = CARAS.map((_, f) => {
  const pts = caraDe.flatMap((c, i) => (c === f ? /** @type {number[][]} */ (geo.pegatinas2D[i].poligono) : []));
  return [0, 1].map((k) => pts.reduce((a, q) => a + q[k], 0) / pts.length);
});
/** Letra de cada cara en su centro, donde se juntan cinco colores: blanca con borde negro. @param {string | undefined} vista */
const etiquetas = (vista) => CARAS.map((c, f) => {
  if (vista && SOLO[vista] && arriba.has(f) !== (vista === 'arriba')) return '';
  const [x, y] = CENTRO_2D[f];
  return `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="0.36" font-weight="700" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" fill="#fff" stroke="#111" stroke-width="0.09" stroke-linejoin="round" paint-order="stroke" pointer-events="none">${c}</text>`;
}).join('');

/** @param {EstadoPegatinas} estado @param {OpcionesRender & { vista?: string, etiquetas?: boolean }} [opciones] */
function renderizar(estado, opciones = {}) {
  const solo = (opciones.vista && SOLO[opciones.vista]) || null;
  const svg = svgDePegatinas(geo.pegatinas2D, estado, opciones.paleta || PALETA_MEGA, { ...opciones, solo, margen: solo ? 0.04 : 0.06, grosor: 0.5 });
  return opciones.etiquetas ? svg.replace('</svg>', etiquetas(opciones.vista) + '</svg>') : svg;
}

const vista3D = modelo3DGeo(geo, { desde: [0.35, 0.75, 1], arriba: [0, 1, 0] },
  CARAS.map((texto, f) => ({ texto, pos: /** @type {Vec3} */ (normales[f].map((x) => x * 1.01)), normal: normales[f] })));

export default definirPuzzle({
  id: 'kilominx',
  nombre: 'Kilominx',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  tipoScramble: 'estado aleatorio',
  costeScramble: 1800,
  descripcion: 'Un Megaminx con solo las esquinas. Solución en tres fases (una cara, cinco esquinas más y las diez últimas con tres caras), eligiendo la combinación más corta: ~21 giros. Notación de caras del Megaminx (ver la leyenda); cualquier giro de una cara cuenta 1. Sin centros, puede acabar resuelto en otra orientación.',
  avisoInicializacion: 'Generando las tablas del Kilominx…',
  paleta: PALETA_MEGA,
  estadoResuelto: () => /** @type {EstadoPegatinas} */ (geo.resuelto.slice()),
  aplicarMovimiento(e, m) { partir(m); return geo.aplicar(e, m); },
  estaResuelto,
  invertirMovimiento,
  infoMovimiento(m) { const { cara } = partir(m); return { eje: 'cara-' + cara, clave: cara }; },
  buscarRedundancia,
  renderizar,
  vistasEditor: [{ id: 'red', nombre: 'Red' }, { id: 'arriba', nombre: 'Arriba (U)' }, { id: 'abajo', nombre: 'Abajo (D)' }],
  pegatinasEditables: () => caraDe.map((_, i) => i),
  herramientas: [{ id: 'rellenar', nombre: 'Rellenar cara', icono: '⬟', toques: 1, usaColor: true, titulo: 'Toca una pegatina para pintar toda su cara con el último color elegido' }],
  usarHerramienta(estado, id, indices, contexto = {}) {
    if (id !== 'rellenar') throw new Error(`Herramienta desconocida: ${id}`);
    const f = caraDe[indices[0]];
    return estado.map((c, i) => (caraDe[i] === f ? contexto.color ?? 0 : c));
  },
  leyendaNotacion(/** @type {{ paleta?: ColorPaleta[] }} */ opciones = {}) {
    return {
      svg: renderizar(geo.resuelto, { etiquetas: true, paleta: opciones.paleta }),
      texto: 'Las caras se llaman como en el Megaminx, según dónde están (a la izquierda, U y las de su alrededor vistas desde arriba; a la derecha, D y las suyas vistas desde abajo). '
        + 'R = 72° en sentido horario mirando la cara R de frente; R\' = 72° antihorario; R2 = 144° horario; R2\' = 144° antihorario. Cada giro cuenta 1. '
        + 'Arriba: U; a su alrededor, en sentido horario: F (delante), R, BR, BL, L. Abajo: D; a su alrededor: DR (bajo F y R), DBR, B (detrás, opuesta a F), DBL, DL. '
        + 'El Kilominx no tiene centros: las letras son sitios, no colores, y no cambian mientras no gires el puzzle entero.',
    };
  },
  notaScramble: () => 'Empieza con la cara blanca arriba y la verde oscuro delante, y no gires el puzzle entero mientras mezclas: al terminar coincidirá con la imagen.',
  describirLongitud: (movs) => `${movs.length} giro${movs.length === 1 ? '' : 's'} de cara`,
  colocarPiezas: { generadores: CARAS.slice(), nombreTipo: () => ['Esquinas', 'esquina'] },
  validar,
  inicializar: () => inicializarSolver(),
  estaInicializado: solverInicializado,
  progresoResolver: true,
  resolver(estado, opciones = {}) {
    const t0 = Date.now();
    const r = reducir(estado);
    if ('errores' in r) return { ok: false, errores: r.errores, ms: Date.now() - t0 };
    const s = resolverKilominx(r.est, { alProgreso: opciones.alProgreso });
    const movimientos = s.movs.map((m) => MOVS_CARA[m]);
    // comprobación interna: la solución resuelve el estado del usuario
    if (!estaResuelto(movimientos.reduce((e, m) => geo.aplicar(e, m), estado))) return { ok: false, errores: ['Error interno: la solución calculada no resuelve el puzzle.'], ms: Date.now() - t0 };
    return { ok: true, movimientos, fases: s.fases, ms: Date.now() - t0 };
  },
  generarScramble: (rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
  geo,
  ...vista3D,
  // propio: para los tests y las mediciones
  kilominx: { modelo, esquinas: ESQUINAS, piezasAleatorias, expandir, reducir, respectoAEsquina, scrambleDetallado, resolverKilominx, simplificar },
});
