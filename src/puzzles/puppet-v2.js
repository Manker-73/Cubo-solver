// @ts-check
// Puppet Cube V2 (MoYu; #/shapemods/puppet-v2; docs/decisiones/shapemods.md): un 3x3 con siete de sus ocho esquinas agrandadas.
// Las esquinas chocan entre ellas DURANTE el giro, así que un giro puede valer en un sentido y no en el otro.
//
// Estado: las 54 pegatinas del 3x3 de dentro (el color es la cara de la que sale); −1, una que no se sabe. La forma sale de
// las esquinas. Notación: la del 3x3 con M, E y S; R2 es media vuelta horaria y R2', antihoraria (acaban igual, pero a veces solo se puede una).

import { definirPuzzle } from '../core/puzzle.js';
import { aplicarPerm } from '../core/perm.js';
import { barajar, entero, rngSeguro } from '../core/rng.js';
import { PALETA_CUBO, baseNxN } from './nxn.js';
import { ARISTAS, CAPAS, CENTROS, ESQUINAS, ORDEN_CAPAS, SITIO_ESQUINA, bloqueo, leerGiro, nombreGiro, permDe } from './puppet-geo.js';
import {
  MARCO_INICIAL, N_FORMAS, ROT_CENTROS, aGiros, alMarco, alReves, crearTablas, desdeMarco, distanciaForma, leerArista, resolverMarco, tablasListas,
} from './puppet-solver.js';
import { analizar, esquinasDe, hastaVer, impar, porDecir, quedarian } from './puppet-parcial.js';
import { crearTablaDentro, tablaDentroLista, resolverDentro, resolverEsquinas } from './puppet-dentro.js';
import { giro3D, miniatura, vista3D } from './puppet-vista.js';

/** @import { EstadoPegatinas, GiroManual, Movimiento, OpcionesRender, OpcionesResolver, ResultadoResolver, Rng, Validacion } from '../core/tipos.js' */

const base = baseNxN(3);
const PALETA = ['amarillo', 'azul', 'naranja', 'blanco', 'verde', 'rojo'].map((n) => /** @type {{ nombre: string, hex: string }} */ (PALETA_CUBO.find((c) => c.nombre === n)));
const cara = (/** @type {number} */ i) => Math.floor(i / 9);
const color = (/** @type {number} */ c) => PALETA[c].nombre;
const RESUELTO = Array.from({ length: 54 }, (_, i) => cara(i));

// ---------- piezas ----------
/** Unidades que sobresalen por cada lado: 0, la pequeña; 1, un bloque de 2x2; 2, uno en L; 3, el más grande. */
const TAMANO = SITIO_ESQUINA.map((s) => s.filter((x) => x < 0).length);
const FORMA_ESQUINA = ['la esquina pequeña', 'la esquina de 2x2', 'la esquina en L', 'la esquina más grande'];
/** @param {number} k */
const nombreEsquina = (k) => (TAMANO[k] === 0 || TAMANO[k] === 3 ? FORMA_ESQUINA[TAMANO[k]] : `${FORMA_ESQUINA[TAMANO[k]]} ${ESQUINAS[k].map((i) => color(cara(i))).join('-')}`);
const SENTIDO = (/** @type {number} */ q) => (q > 0 ? 'horario' : 'antihorario');
const NOMBRE_CARA = ['U', 'R', 'F', 'D', 'L', 'B'], DONDE = ['arriba', 'a la derecha', 'delante', 'abajo', 'a la izquierda', 'detrás'];
/** Dónde está una pegatina, para señalarla con palabras. @param {number} i */
function lugar(i) {
  const c = cara(i), a = ARISTAS.find((f) => f.includes(i));
  return a ? `la arista ${a.map((x) => NOMBRE_CARA[cara(x)]).join('')}, por la cara ${NOMBRE_CARA[c]} (${DONDE[c]})` : `el centro de la cara ${NOMBRE_CARA[c]} (${DONDE[c]})`;
}
/** Por qué no se puede ese giro, o '' si se puede. @param {EstadoPegatinas} e @param {string} capa @param {number} cuartos */
function motivo(e, capa, cuartos) {
  const b = bloqueo(e, capa, cuartos);
  return b ? `${capa} no puede dar ${Math.abs(cuartos) === 2 ? 'media vuelta' : 'un cuarto'} en sentido ${SENTIDO(cuartos)}: ${nombreEsquina(b[0])} choca con ${nombreEsquina(b[1])}.` : '';
}
/** @param {EstadoPegatinas} e @param {Movimiento} mov */
function aplicar(e, mov) {
  const { capa, cuartos } = leerGiro(mov), m = motivo(e, capa, cuartos);
  if (m) throw new Error(m);
  return aplicarPerm(e, permDe(mov));
}
/** @param {EstadoPegatinas} e @returns {GiroManual[]} */
const girosManuales = (e) => ORDEN_CAPAS.map((capa) => ({
  nombre: capa,
  giros: [1, 2, -1, -2].map((q) => {
    const mov = nombreGiro(capa, q), m = motivo(e, capa, q);
    return { mov, etiqueta: `${mov} ${q > 0 ? '↻' : '↺'} ${Math.abs(q) * 90}°`, ...(m ? { motivo: m } : {}) };
  }),
}));

// ---------- validador ----------
/** @param {string[]} errores @returns {Validacion} */
const no = (errores) => ({ valido: false, errores, resultado: 'imposible' });
const lista = (/** @type {number[]} */ l) => l.map((c) => (c >= 0 && c < 6 ? color(c) : '¿?')).join('-');
/** Errores de las esquinas (tienen que estar todas). @param {EstadoPegatinas} e @returns {string[]} */
function erroresEsquinas(e) {
  if (ESQUINAS.flat().some((i) => !(e[i] >= 0))) return ['Faltan esquinas por poner: con las ocho puestas ya se puede seguir, aunque no se vean todas las aristas y los centros.'];
  /** @type {string[]} */
  const errores = [], hay = esquinasDe(e);
  let giro = 0;
  ESQUINAS.forEach((f, pos) => {
    const c = f.map((i) => e[i]), k = hay[pos], o = k < 0 ? -1 : c.indexOf(cara(ESQUINAS[k][0]));
    if (k < 0 || ESQUINAS[k].some((i, j) => c[(o + j) % 3] !== cara(i))) errores.push(`La esquina ${lista(c)} no existe.`);
    else if (hay.indexOf(k) !== pos) errores.push(`La esquina ${lista(c)} está repetida.`);
    giro += o;
  });
  if (!errores.length && giro % 3) errores.push(`Hay una esquina girada en su sitio: sobra ${giro % 3 === 1 ? 'un giro horario' : 'un giro antihorario'} entre todas. Con giros no se llega: revisa cómo están puestas.`);
  return errores;
}
/** Errores de lo que se sabe de aristas y centros, cuando ningún reparto encaja. @param {EstadoPegatinas} e @returns {string[]} */
function erroresDentro(e) {
  /** @type {string[]} */
  const errores = [], centros = CENTROS.map((i) => e[i]), sabidos = centros.filter((c) => c >= 0);
  if (new Set(sabidos).size < sabidos.length) errores.push('Hay dos centros del mismo color.');
  else if (!ROT_CENTROS.some((r) => r.every((c, k) => !(centros[k] >= 0) || centros[k] === c))) errores.push('Los centros no pueden estar así: siempre van amarillo frente a blanco, naranja frente a rojo y azul frente a verde, y en el mismo orden.');
  const vistas = new Set();
  let volteadas = 0, completas = true;
  const orden = ARISTAS.map((f, k) => {
    const c = f.map((i) => e[i]), a = c.every((x) => x >= 0) ? leerArista(e, k) : -2;
    if (a === -2) completas = false;
    else if (a < 0) errores.push(`La arista ${lista(c)} no existe.`);
    else if (vistas.has(a >> 1)) errores.push(`La arista ${lista(c)} está repetida.`);
    vistas.add(a >> 1); volteadas += a & 1;
    return a >> 1;
  });
  if (errores.length) return errores;
  if (!completas || sabidos.length < 6) return ['Los colores que has puesto en aristas y centros no pueden darse a la vez: revísalos.'];
  if (volteadas % 2) errores.push('Hay una arista volteada en su sitio: un número impar de aristas al revés no puede darse.');
  if (impar(orden) !== (impar(esquinasDe(e)) !== impar(centros))) errores.push('Hay dos piezas cambiadas entre sí: con giros no se pueden cambiar solo dos.');
  return errores;
}
const FORZADA = 'El estado sería posible, pero no se puede llegar a él sin forzar un giro bloqueado: los bloques grandes no dejan pasar por esa forma. Revisa las esquinas; si están bien, el cubo se ha forzado o se ha montado así.';
/** @param {EstadoPegatinas} e @returns {Validacion} */
function validar(e) {
  if (!Array.isArray(e) || e.length !== 54 || e.some((c) => c !== null && !(Number.isInteger(c) && c >= -1 && c < 6))) return no(['El estado no es de este puzzle.']);
  const errores = erroresEsquinas(e);
  if (errores.length) return no(errores);
  const { posibles } = analizar(e);
  if (!posibles) return no(erroresDentro(e));
  if (distanciaForma(alMarco(e).forma) < 0) return no([FORZADA]);
  return { valido: true, errores: [], resultado: 'valido' };
}

// ---------- solver y scramble ----------
/**
 * En dos fases: las esquinas, solo con giros de cara (da igual que se arrastre una capa del medio), y, con el cubo formado, las aristas y
 * los centros con los menos giros de cara. Entre las dos se para a comprobar lo de dentro (`parada`).
 * @param {EstadoPegatinas} e @param {OpcionesResolver} [op] @returns {ResultadoResolver}
 */
function resolver(e, op = {}) {
  const t0 = performance.now(), v = validar(e), ms = () => performance.now() - t0;
  if (!v.valido) return { ok: false, errores: v.errores };
  const a = analizar(e), sabido = a.posibles === 1;
  // (de lo que no se sabe, en el marco va cualquier cosa: solo cuentan las esquinas)
  const s = sabido ? alMarco(a.estado) : { ...alMarco(e), aristas: Uint8Array.from(ARISTAS, (_, k) => k * 2), centros: 0 };
  if (s.forma !== 0) {
    const { pasos, dentro } = resolverEsquinas(s, { alProgreso: op.alProgreso, soloEsquinas: !sabido });
    const movimientos = aGiros(s.forma, [...pasos, ...(dentro ? dentro.pasos : [])], s.marco), en = pasos.length;
    if (!movimientos) throw new Error('Puppet: giro bloqueado en la solución.');
    const fases = [{ nombre: 'Esquinas', grupo: 'geometria', inicio: 0, fin: en }];
    if (movimientos.length > en) fases.push({ nombre: 'Aristas y centros', grupo: 'permutacion', inicio: en, fin: movimientos.length });
    // (con el cubo formado, lo de dentro se ve por las tres caras de la esquina pequeña)
    const cubo = movimientos.slice(0, en).reduce((x, m) => aplicarPerm(x, permDe(m)), e), mira = SITIO_ESQUINA[esquinasDe(cubo).indexOf(0)];
    return { ok: true, movimientos, fases, ms: ms(), parada: { en, faltan: !sabido, mira } };
  }
  if (!sabido) {
    // con el cubo formado, solo M, E y S; de lo que asoma, se pregunta por lo que más aclara
    const r = hastaVer(a.estado, 'MES'), { colores, cuantos } = analizar(r.estado);
    const pegatina = r.pegatinas.reduce((x, y) => (quedarian(cuantos[y]) < quedarian(cuantos[x]) ? y : x));
    return { ok: true, movimientos: r.movimientos, fases: null, ms: ms(), pregunta: { pegatina, colores: colores[pegatina], posibles: a.posibles, lugar: lugar(pegatina) } };
  }
  const { pasos } = resolverDentro(s, { alProgreso: op.alProgreso }), movimientos = aGiros(0, pasos, s.marco);
  if (!movimientos) throw new Error('Puppet: giro bloqueado en la solución.');
  return { ok: true, movimientos, fases: movimientos.length ? [{ nombre: 'Aristas y centros', grupo: 'permutacion', inicio: 0, fin: movimientos.length }] : null, ms: ms() };
}
/** Un estado de los posibles (con la esquina pequeña en URF), todos con la misma probabilidad. @param {Rng} rng @param {boolean} [deformado] */
function azarMarco(rng, deformado = false) {
  let forma = entero(rng, N_FORMAS);
  while (distanciaForma(forma) < (deformado ? 1 : 0)) forma = entero(rng, N_FORMAS);
  const centros = entero(rng, 24), orden = /** @type {number[]} */ (barajar(rng, ARISTAS.map((_, i) => i))), volteo = orden.map(() => entero(rng, 2));
  volteo[11] = volteo.slice(0, 11).reduce((s, x) => s + x, 0) % 2;
  const esquinas = esquinasDe(desdeMarco(forma, orden.map((x) => x * 2), centros));
  if (impar(orden) !== (impar(esquinas) !== impar(ROT_CENTROS[centros]))) [orden[0], orden[1]] = [orden[1], orden[0]];
  return { forma, centros, aristas: Uint8Array.from(orden, (x, i) => x * 2 + volteo[i]) };
}
/** Estado al azar, siempre deformado, y los giros que llevan a él desde el resuelto (sujeto de otra manera). @param {Rng} [rng] */
function scrambleDetallado(rng = rngSeguro()) {
  const s = azarMarco(rng, true), { pasos } = resolverMarco(s, { nodos: 600_000 });
  const movimientos = aGiros(0, alReves(pasos), MARCO_INICIAL);
  if (!movimientos) throw new Error('Puppet: giro bloqueado en el scramble.');
  return { estado: desdeMarco(s.forma, s.aristas, s.centros), movimientos };
}

const generadores = ORDEN_CAPAS.slice();
export default definirPuzzle({
  id: 'puppet-v2',
  nombre: 'Puppet Cube V2',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  nota: 'Un 3x3 con siete de sus ocho esquinas agrandadas, de MoYu (2020): resuelto parece un cubo de 4x4x4 y mezclado, casi nada. Los bloques chocan entre ellos a mitad de giro, así que muchas veces una capa solo gira hacia un lado: R2 es media vuelta en sentido horario y R2\', en sentido antihorario.',
  descripcion: 'Dos fases, unos 23 giros. Primero las esquinas, solo con giros de cara; para empezar basta con decir cómo están ellas. Con el cubo formado, comprueba lo de dentro y sigue con las aristas y los centros, casi todo con M, E y S. Al girar una cara, sujeta la capa del medio: las esquinas la arrastran.',
  tipoScramble: 'estado aleatorio: acaba siempre deformado, sin giros bloqueados',
  scrambleSolo3D: true,
  costeScramble: 3500,
  avisoInicializacion: 'Preparando las tablas del Puppet Cube V2…',
  progresoResolver: true,
  avisoPintar: 'Este puzzle no se pinta: usa «Girar a mano» o «Colocar piezas».',
  paleta: PALETA,
  estadoResuelto: () => RESUELTO.slice(),
  aplicarMovimiento: aplicar,
  estaResuelto: (/** @type {EstadoPegatinas} */ e) => e.every((c, i) => c >= 0 && c === e[cara(i) * 9]),
  /** @param {Movimiento} m */
  invertirMovimiento(m) { const { capa, cuartos } = leerGiro(m); return nombreGiro(capa, -cuartos); },
  /** @param {Movimiento} m */
  infoMovimiento(m) { const { capa } = leerGiro(m); return { eje: CAPAS[capa].eje, clave: capa }; },
  parsear: (/** @type {string} */ texto) => texto.trim().split(/\s+/).filter(Boolean).map((m) => m.replace(/[’′]/g, "'").replace(/'2$/, "2'")),
  /** @param {EstadoPegatinas} e @param {OpcionesRender} [opciones] */
  renderizar: (e, opciones = {}) => base.renderizar(e, { ...opciones, vista: null, paleta: opciones.paleta || PALETA }),
  vista3D,
  giro3D,
  girosManuales,
  textoGirosManuales: 'Elige una capa. Los sentidos en que choca salen apagados: tócalos para saber con qué.',
  leyendaNotacion: ({ paleta = PALETA } = {}) => ({
    svg: base.renderizar(RESUELTO, { paleta }),
    texto: 'Como en el 3x3 (dibujado, el de dentro), con la esquina pequeña arriba, delante y a la derecha al empezar. M gira como L, E como D y S como F: nunca se bloquean. U2 es media vuelta en sentido horario y U2\', en sentido antihorario: acaban igual, pero a veces solo se puede una.',
  }),
  pegatinasEditables: () => [],
  colocarPiezas: {
    generadores,
    nombreTipo: (/** @type {number[]} */ t) => (t.length === 3 ? ['Esquinas', 'esquina'] : t.length === 2 ? ['Aristas', 'arista'] : ['Centros', 'centro']),
    nombrePieza: (/** @type {number[]} */ t) => {
      const k = ESQUINAS.findIndex((f) => f.includes(t[0]));
      return t.length === 3 ? nombreEsquina(k).replace(/^la /, '') : `${t.length === 2 ? 'arista' : 'centro'} ${t.map((i) => color(cara(i))).join('-')}`;
    },
    miniatura: (colores, { paleta = PALETA } = {}) => miniatura(colores, paleta),
    guiado: {
      lugar,
      primera: ESQUINAS[0],
      instrucciones: 'Sujeta el cubo con la esquina pequeña arriba, delante y a la derecha, con el amarillo hacia arriba: aquí ya está puesta.',
      analizar: (/** @type {EstadoPegatinas} */ e) => {
        const errores = erroresEsquinas(e);
        if (errores.length) return { errores: ESQUINAS.flat().some((i) => !(e[i] >= 0)) ? [] : errores, posibles: 0, colores: null, estado: e, porDecir: [] };
        const a = analizar(e);
        return { errores: a.posibles ? [] : erroresDentro(e), posibles: a.posibles, colores: a.colores, estado: a.estado, porDecir: a.posibles ? porDecir(a.estado) : [], basta: a.posibles > 1 && alMarco(e).forma !== 0 };
      },
    },
  },
  inicializar() {
    const t0 = performance.now(), yaEstaba = tablasListas() && tablaDentroLista();
    crearTablas();
    crearTablaDentro();
    return { ms: performance.now() - t0, yaEstaba };
  },
  estaInicializado: () => tablasListas() && tablaDentroLista(),
  validar,
  resolver,
  estadoAleatorio: (/** @type {Rng} */ rng) => { const s = azarMarco(rng); return desdeMarco(s.forma, s.aristas, s.centros); },
  generarScramble: (/** @type {Rng} */ rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
  // propio: para los tests y las mediciones
  puppet: { scrambleDetallado, analizar, hastaVer, porDecir, distancia: (/** @type {EstadoPegatinas} */ e) => distanciaForma(alMarco(e).forma) },
});
