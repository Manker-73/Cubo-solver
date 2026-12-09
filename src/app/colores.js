// @ts-check
// Colores personalizados por puzzle (sesión «colores personalizados»): SOLO presentación.
//
// Los estados guardan índices de la paleta de cada puzzle; aquí no se toca ni el estado, ni la
// orientación WCA del scramble, ni las soluciones, ni la validación. Lo que cambia es la paleta con
// la que se dibuja (hex) y cómo se llama cada color en los textos (nombre):
//   - paletaEfectiva(base, ajustes): la paleta del puzzle con los cambios del usuario;
//   - crearRenombrador(base, efectiva): cambia en un texto los nombres de color estándar por los
//     del usuario, con su género y número («las esquinas blancas» → «las esquinas negras»);
//   - parecidos(paleta): pares de colores iguales o casi iguales (distancia CIE76 en Lab);
//   - leer/guardar/borrar los ajustes en localStorage, siempre dentro de try/catch: si el
//     navegador lo bloquea, todo sigue con el esquema estándar.
//
// Ajustes guardados (por puzzle): { v: 1, colores: [{ hex?, nombre? } | null, ...] } con el mismo
// orden que la paleta del puzzle.

/**
 * @import { ColorPaleta } from '../core/tipos.js'
 * @typedef {{ hex?: string, nombre?: string } | null} AjusteColor
 * @typedef {{ v: 1, colores: AjusteColor[] }} AjustesColores
 * @typedef {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void }} Almacen
 */

const PREFIJO = 'cubo-solver:colores:';
/** @param {string} id */
export const claveColores = (id) => PREFIJO + id;

/** @returns {Almacen | null} */
function almacenPorDefecto() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

// Si localStorage no se puede usar (bloqueado, lleno), los cambios valen hasta recargar la página:
// se guardan aquí. Al cargar, sin nada guardado, el esquema estándar.
/** @type {Map<string, AjustesColores | null>} */
const memoria = new Map();

const HEX = /^#[0-9a-f]{6}$/i;
/** Nombre válido: letras (con tildes), espacios y guiones; 1–24 caracteres. */
export const NOMBRE_VALIDO = /^[\p{L}][\p{L} -]{0,23}$/u;

/**
 * Lee los ajustes de un puzzle (o null). Ignora lo que no tenga el formato esperado.
 * @param {string} id @param {Almacen | null} [almacen]
 * @returns {AjustesColores | null}
 */
export function leerAjustes(id, almacen = almacenPorDefecto()) {
  if (memoria.has(id)) return memoria.get(id) || null;
  try {
    if (!almacen) return null;
    const txt = almacen.getItem(claveColores(id));
    if (!txt) return null;
    const a = JSON.parse(txt);
    if (!a || a.v !== 1 || !Array.isArray(a.colores)) return null;
    return { v: 1, colores: a.colores.map(limpiarAjuste) };
  } catch { return null; }
}

/** @param {unknown} c @returns {AjusteColor} */
function limpiarAjuste(c) {
  if (!c || typeof c !== 'object') return null;
  const o = /** @type {{ hex?: unknown, nombre?: unknown }} */ (c);
  /** @type {{ hex?: string, nombre?: string }} */
  const r = {};
  if (typeof o.hex === 'string' && HEX.test(o.hex)) r.hex = o.hex.toLowerCase();
  if (typeof o.nombre === 'string' && NOMBRE_VALIDO.test(o.nombre.trim())) r.nombre = o.nombre.trim().toLowerCase();
  return r.hex || r.nombre ? r : null;
}

/**
 * Guarda los ajustes (sin los que coinciden con el estándar). Si no queda nada, borra la clave.
 * Devuelve false si no se pudo guardar (localStorage bloqueado o lleno).
 * @param {string} id @param {ColorPaleta[]} base @param {AjusteColor[]} colores @param {Almacen | null} [almacen]
 */
export function guardarAjustes(id, base, colores, almacen = almacenPorDefecto()) {
  const limpios = base.map((b, i) => {
    const c = limpiarAjuste(colores[i]);
    if (!c) return null;
    if (c.hex === b.hex.toLowerCase()) delete c.hex;
    if (c.nombre === b.nombre.toLowerCase()) delete c.nombre;
    return c.hex || c.nombre ? c : null;
  });
  const vacio = limpios.every((c) => !c);
  try {
    if (!almacen) throw new Error('sin almacenamiento');
    if (vacio) almacen.removeItem(claveColores(id));
    else almacen.setItem(claveColores(id), JSON.stringify({ v: 1, colores: limpios }));
    memoria.delete(id);
    return true;
  } catch {
    memoria.set(id, vacio ? null : { v: 1, colores: limpios });
    return false;
  }
}

/** @param {string} id @param {Almacen | null} [almacen] */
export function borrarAjustes(id, almacen = almacenPorDefecto()) {
  memoria.delete(id);
  try { if (!almacen) throw new Error('sin almacenamiento'); almacen.removeItem(claveColores(id)); return true; } catch { memoria.set(id, null); return false; }
}
/** Solo para los tests: olvida lo guardado en memoria. */
export function olvidarMemoria() { memoria.clear(); }

/**
 * Paleta con los cambios del usuario. Sin cambios devuelve la base (el mismo objeto).
 * @param {ColorPaleta[]} base @param {AjustesColores | null} ajustes
 * @returns {ColorPaleta[]}
 */
export function paletaEfectiva(base, ajustes) {
  if (!ajustes || !ajustes.colores.some(Boolean)) return base;
  return base.map((b, i) => {
    const a = ajustes.colores[i];
    return a ? { nombre: a.nombre || b.nombre, hex: a.hex || b.hex } : b;
  });
}

/**
 * Otra paleta del mismo puzzle (marcas de «Colocar piezas» de los shape mods, colores apagados de
 * los vendados…): cada entrada con el hex de un color estándar toma el del usuario.
 * @param {ColorPaleta[]} otra @param {ColorPaleta[]} base @param {ColorPaleta[]} efectiva
 */
export function trasladarPaleta(otra, base, efectiva) {
  if (efectiva === base) return otra;
  const mapa = new Map(base.map((b, i) => [b.hex.toLowerCase(), efectiva[i].hex]));
  return otra.map((c) => (mapa.has(c.hex.toLowerCase()) ? { ...c, hex: /** @type {string} */ (mapa.get(c.hex.toLowerCase())) } : c));
}

// ---------------------------------------------------------------------------
// Nombres: género y número
// ---------------------------------------------------------------------------

/** @param {string} p */
const femenino = (p) => (/o$/.test(p) ? p.slice(0, -1) + 'a' : p);
/** @param {string} p */
function plural(p) {
  if (/[aeiouáéíóú]$/.test(p)) return p + 's';
  if (/z$/.test(p)) return p.slice(0, -1) + 'ces';
  const sinTilde = p.replace(/á([^aeiou]*)$/, 'a$1').replace(/é([^aeiou]*)$/, 'e$1').replace(/í([^aeiou]*)$/, 'i$1').replace(/ó([^aeiou]*)$/, 'o$1').replace(/ú([^aeiou]*)$/, 'u$1');
  return sinTilde + 'es';
}
/**
 * Las cuatro formas de un nombre de color: ms (blanco), fs (blanca), mp (blancos), fp (blancas).
 * Los de dos palabras («verde claro») cambian las dos.
 * @param {string} nombre
 */
export function formasNombre(nombre) {
  const w = nombre.trim().toLowerCase().split(/\s+/);
  return {
    ms: w.join(' '),
    fs: w.map(femenino).join(' '),
    mp: w.map(plural).join(' '),
    fp: w.map((x) => plural(femenino(x))).join(' '),
  };
}

// palabras (anteriores al color) que dicen el género cuando la forma no lo dice («la cara verde»)
const FEMENINAS = new Set(['la', 'las', 'una', 'unas', 'cara', 'caras', 'pieza', 'piezas', 'esquina', 'esquinas', 'arista', 'aristas',
  'pegatina', 'pegatinas', 'capa', 'capas', 'cruz', 'cruces', 'fila', 'filas', 'franja', 'franjas', 'línea', 'líneas', 'pareja', 'parejas',
  'barra', 'barras', 'mitad', 'mitades', 'posición', 'posiciones', 'zona', 'zonas', 'parte', 'partes', 'punta', 'puntas', 'cuña', 'cuñas']);
const LETRA = /\p{L}/u;

/**
 * Renombrador de textos: cambia los nombres estándar de la paleta por los del usuario, con el
 * mismo género y número (y la mayúscula inicial). Sin cambios de nombre devuelve el texto igual.
 * @param {ColorPaleta[]} base @param {ColorPaleta[]} efectiva
 * @returns {(texto: string) => string}
 */
export function crearRenombrador(base, efectiva) {
  /** @type {Map<string, { i: number, forma: 'ms' | 'fs' | 'mp' | 'fp', ambigua: boolean }>} */
  const formas = new Map();
  base.forEach((b, i) => {
    if (!efectiva[i] || efectiva[i].nombre.toLowerCase() === b.nombre.toLowerCase()) return;
    const f = formasNombre(b.nombre);
    for (const k of /** @type {const} */ (['ms', 'fs', 'mp', 'fp'])) {
      const actual = formas.get(f[k]);
      // «verde» es ms y fs a la vez: ambigua (el género sale de la palabra anterior)
      if (actual && actual.i === i) { actual.ambigua = true; continue; }
      if (!actual) formas.set(f[k], { i, forma: k, ambigua: false });
    }
  });
  if (!formas.size) return (t) => t;
  const alternativas = [...formas.keys()].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(?<![\\p{L}])(${alternativas.join('|')})(?![\\p{L}])`, 'giu');
  const destino = efectiva.map((c) => formasNombre(c.nombre));
  return (texto) => texto.replace(re, (encontrado, _g, pos) => {
    const info = /** @type {{ i: number, forma: 'ms' | 'fs' | 'mp' | 'fp', ambigua: boolean }} */ (formas.get(encontrado.toLowerCase()));
    let forma = info.forma;
    if (info.ambigua) {
      // género por la palabra anterior; número por la forma encontrada
      const antes = texto.slice(0, pos).match(/(\p{L}+)[^\p{L}]*$/u);
      const fem = !!antes && FEMENINAS.has(antes[1].toLowerCase());
      const pl = forma === 'mp' || forma === 'fp';
      forma = pl ? (fem ? 'fp' : 'mp') : (fem ? 'fs' : 'ms');
    }
    const nuevo = destino[info.i][forma];
    // mayúscula inicial como el original
    return LETRA.test(encontrado[0]) && encontrado[0] === encontrado[0].toUpperCase() && encontrado[0] !== encontrado[0].toLowerCase()
      ? nuevo[0].toUpperCase() + nuevo.slice(1) : nuevo;
  });
}

// ---------------------------------------------------------------------------
// Colores parecidos
// ---------------------------------------------------------------------------

/** @param {string} hex @returns {[number, number, number]} Lab (D65) */
export function lab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (/** @type {number} */ c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const r = lin((n >> 16) & 255), g = lin((n >> 8) & 255), b = lin(n & 255);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (/** @type {number} */ t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
/** Distancia CIE76 entre dos colores (0 = iguales; < ~10 se confunden con la luz de la vista). @param {string} a @param {string} b */
export function distancia(a, b) {
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
/** Umbral de «casi iguales». Los estándar más cercanos (rojo y naranja) están a ~38. */
export const UMBRAL_PARECIDOS = 12;

/**
 * Colores de la paleta iguales o casi iguales a la entrada i (para avisar al elegir).
 * @param {ColorPaleta[]} paleta @param {number} i
 * @returns {{ j: number, igual: boolean, d: number }[]}
 */
export function parecidosA(paleta, i) {
  const r = [];
  for (let j = 0; j < paleta.length; j++) {
    if (j === i) continue;
    const d = distancia(paleta[i].hex, paleta[j].hex);
    if (d < UMBRAL_PARECIDOS) r.push({ j, igual: paleta[i].hex.toLowerCase() === paleta[j].hex.toLowerCase(), d });
  }
  return r;
}

/** Colores que se ofrecen al elegir (además del selector del sistema). */
export const SUGERIDOS = [
  { nombre: 'blanco', hex: '#f4f4f4' }, { nombre: 'negro', hex: '#1c1c1e' }, { nombre: 'gris', hex: '#9aa0a6' },
  { nombre: 'amarillo', hex: '#ffd60a' }, { nombre: 'naranja', hex: '#f77f00' }, { nombre: 'rojo', hex: '#d62828' },
  { nombre: 'rosa', hex: '#f28cc0' }, { nombre: 'morado', hex: '#7b3fb5' }, { nombre: 'azul', hex: '#1d5ad8' },
  { nombre: 'celeste', hex: '#5bc0eb' }, { nombre: 'verde', hex: '#2a9d4b' }, { nombre: 'verde claro', hex: '#7dd35b' },
  { nombre: 'marrón', hex: '#8b5a2b' }, { nombre: 'crema', hex: '#f1e3b5' }, { nombre: 'plateado', hex: '#c9ced6' },
  { nombre: 'dorado', hex: '#d4af37' },
];
