// @ts-check
// Servicio de cálculo: genera tablas, scrambles, valida y resuelve.
// Lo usan el Web Worker (worker.js) y, si no hay Worker, el hilo principal
// (motor.js). Solo usa la interfaz común de los puzzles.

import { cargarPuzzle, existePuzzle, puzzlesConstruidos } from '../puzzles/index.js';
import { rngSeguro } from '../core/rng.js';
import { puzzleConBloqueos, claveBloqueos } from '../core/bloqueos.js';
import { leerAnalisis, guardarAnalisis } from './analisis-guardado.js';
import { buscarAlgoritmos, conjugadoParaPieza } from '../core/bloqueos-algoritmos.js';

/**
 * Mensajes con el Worker: Peticion, RespuestasPorOperacion, MensajeAlWorker y MensajeDelWorker
 * en src/core/tipos.d.ts.
 * @import { Peticion, Respuesta, PuzzleServicio, PuzzleVendado, Puzzle, EstadoPegatinas, FaseAnalisis } from '../core/tipos.js'
 */

const rng = rngSeguro();
const ahora = () => (globalThis.performance || Date).now();

// Puzzles con bloqueos (cubos vendados): uno por configuración, con sus tablas.
// Se guardan los últimos (las tablas de un espacio pequeño pueden ocupar decenas de MB).
const CONFIGS_GUARDADAS = 3;
/** @type {Map<string, PuzzleVendado<EstadoPegatinas>>} */
const conBloqueos = new Map();
/**
 * El puzzle de la petición: el del registro o, si trae bloqueos, su versión vendada. El del registro se
 * construye la primera vez que se pide (registro perezoso).
 * @param {Exclude<Peticion, { op: 'ping' } | { op: 'construidos' }>} msg
 * @returns {Promise<PuzzleServicio>}
 */
export async function puzzleDePeticion(msg) {
  // los del registro y las bases del modo vendado (4x4, 5x5)
  if (!existePuzzle(msg.puzzle)) throw new Error(`Puzzle desconocido: ${msg.puzzle}`);
  const p = await cargarPuzzle(msg.puzzle);
  const def = msg.bloqueos;
  if (!def || !def.length || !p.soporteBloqueos) return p;
  const k = p.id + '#' + claveBloqueos(def);
  let q = conBloqueos.get(k);
  if (q) { conBloqueos.delete(k); conBloqueos.set(k, q); return q; }
  // (los puzzles con soporteBloqueos tienen estado de pegatinas: colores en el 3x3, identidades en el 4x4 y el 5x5)
  q = puzzleConBloqueos(/** @type {Puzzle<EstadoPegatinas>} */ (p), def);
  conBloqueos.set(k, q);
  while (conBloqueos.size > CONFIGS_GUARDADAS) conBloqueos.delete(/** @type {string} */ (conBloqueos.keys().next().value));
  return q;
}

/**
 * Atiende una petición { op, puzzle, estado, opciones, bloqueos } y devuelve (con una promesa) el
 * resultado (rechaza si algo falla). Operaciones:
 *   ping                      -> 'ok'
 *   construidos               -> ids de los puzzles construidos en este hilo (registro perezoso)
 *   inicializar               -> { ms, yaEstaba, analisis } (analisis: solo con bloqueos)
 * Con `bloqueos` ([[clave de pieza, ...]], ver src/core/bloqueos.js) se usa el
 * puzzle vendado de esa configuración (sus tablas se generan una vez y se guardan).
 *   scramble                  -> { movimientos, ms }
 *   validar   (estado, opciones.secuencia) -> { valido, errores, resultado ('valido' | 'imposible' | 'sin-comprobar'), avisos }
 *   resolver  (estado)        -> { ok, movimientos, errores, ms, fases }
 *   aprender  (estado, opciones.metodo) -> guion del método humano (ver src/aprender/guion.js)
 *   algoritmos (con bloqueos, 3x3) -> conmutadores y conjugados útiles (src/core/bloqueos-algoritmos.js)
 *   conjugado  (opciones: tipo, pieza, algoritmos) -> el de la preparación más corta que mueve esa pieza
 * (Tipos de cada petición y su respuesta: Peticion y RespuestasPorOperacion en src/core/tipos.d.ts.)
 * alProgreso: avisos del análisis de un vendado (fase y fracción), sea cual sea la petición que lo provoca.
 * @param {Peticion} msg
 * @param {(fase: FaseAnalisis, fraccion: number) => void} [alProgreso]
 * @returns {Promise<Respuesta>}
 */
export async function atender(msg, alProgreso) {
  if (msg.op === 'ping') return 'ok';
  if (msg.op === 'construidos') return puzzlesConstruidos();
  const p = await puzzleDePeticion(msg);
  // El análisis de un vendado se hace aquí, con avisos (su scramble suele llegar antes que su
  // 'inicializar'), salvo que esté guardado en el navegador
  let ms = 0;
  if (p.analisis && p.cargarAnalisis && p.datosAnalisis && msg.bloqueos && !p.estaInicializado()) {
    const t0 = ahora(), k = `${msg.puzzle}#${claveBloqueos(msg.bloqueos)}`;
    const datos = await leerAnalisis(k);
    // (mientras se leía, otra petición puede haberlo analizado: sin Worker van en el mismo hilo)
    if (!p.estaInicializado()) {
      if (datos) try { p.cargarAnalisis(datos); } catch { /* guardado a medias o estropeado: se analiza */ }
      if (!p.estaInicializado()) {
        p.inicializar(alProgreso ? { alProgreso } : undefined);
        const nuevo = p.datosAnalisis();
        if (nuevo) setTimeout(() => guardarAnalisis(k, nuevo), 0); // después de responder
      }
      ms = Math.round(ahora() - t0);
    }
  }
  switch (msg.op) {
    case 'inicializar': {
      const analisis = () => (p.analisis ? p.analisis() : undefined);
      if (p.estaInicializado()) return { ms, yaEstaba: !ms, analisis: analisis() };
      const t0 = ahora();
      const r = p.inicializar();
      return { ms: Math.round(r && r.ms ? r.ms : ahora() - t0), yaEstaba: false, analisis: analisis() };
    }
    case 'scramble': {
      const t0 = ahora();
      const movimientos = msg.opciones ? p.generarScramble(rng, msg.opciones) : p.generarScramble(rng);
      return { movimientos, ms: ahora() - t0 };
    }
    case 'validar': {
      if (!p.capacidades.validar) throw new Error(`${p.nombre} no tiene validador`);
      // capacidades.validar => validar existe (lo comprueba definirPuzzle al cargar; el tipo no lo sabe)
      const v = /** @type {Required<Puzzle<unknown>>['validar']} */ (p.validar)(msg.estado, msg.opciones || {});
      return { valido: v.valido, errores: v.errores, resultado: v.resultado || (v.valido ? 'valido' : 'imposible'), ...(v.avisos ? { avisos: v.avisos } : {}), ...(v.estado ? { estado: v.estado } : {}) };
    }
    case 'resolver': {
      if (!p.capacidades.resolver) throw new Error(`${p.nombre} no tiene solucionador`);
      // capacidades.resolver => resolver existe (como arriba)
      // (sesión «Siamese Cubes») los puzzles con progresoResolver avisan de cómo va la búsqueda (fase 'resolver')
      const op = msg.opciones || {};
      const opciones = p.progresoResolver && alProgreso ? { ...op, alProgreso: (/** @type {number} */ f) => alProgreso('resolver', f) } : op;
      const r = /** @type {Required<Puzzle<unknown>>['resolver']} */ (p.resolver)(msg.estado, opciones);
      return { ...r, ok: r.ok, movimientos: r.movimientos || [], errores: r.errores || [], ms: r.ms, fases: r.fases || null };
    }
    case 'aprender': {
      if (!p.aprender) throw new Error(`${p.nombre} no tiene modo aprender`);
      const t0 = ahora();
      const r = p.aprender(msg.estado, (msg.opciones || {}).metodo);
      return { ...r, ms: ahora() - t0 };
    }
    case 'algoritmos': case 'conjugado': {
      if (!msg.bloqueos || !msg.bloqueos.length || !('modeloBloqueos' in p)) return { ok: false, errores: ['Sin bloques es un 3x3 normal: mira el tutorial del 3x3.'] };
      const pv = /** @type {PuzzleVendado<EstadoPegatinas>} */ (/** @type {unknown} */ (p));
      if (msg.op === 'conjugado') return conjugadoParaPieza(pv, msg.opciones);
      return buscarAlgoritmos(pv, { ...(msg.opciones || {}), ...(alProgreso ? { alProgreso } : {}) });
    }
    default:
      // solo con un mensaje que no cumple Peticion (para el tipo, msg aquí es `never`)
      throw new Error(`Operación desconocida: ${/** @type {{ op: string }} */ (msg).op}`);
  }
}
