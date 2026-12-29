// @ts-check
// Portada (#/), sesión «portada nueva»: diseño de la landing de la misión 5 con los datos reales de la app.
// Las tarjetas salen de SECCIONES (secciones.js: nombre, resumen, estado) y del registro (src/puzzles/index.js:
// nombres de los puzzles de cada categoría, sin construir ninguno). Lo que cambia por sección es solo el aspecto
// (color y dibujo de su tarjeta, ESTILO_TARJETA); una sección nueva sale con el aspecto neutro y una bloqueada,
// con el candado. Las clases de Tailwind van siempre enteras (Tailwind las busca en este fichero: tailwind.css).
// Sin estado: lo llama main.js (pintarPortada) y lo prueban los tests.

import { movimientosAleatorios } from '../core/scramble.js';
import { OCULTOS } from '../puzzles/index.js';
import { TUTORIALES_BASICOS, consejosVisibles } from './secciones.js';

/** @import { Seccion } from '../core/tipos.js' */

const FLECHA = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const CANDADO = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

// Dibujos (decorativos, aria-hidden) de algunas tarjetas.
// Bandaged: una cara con piezas unidas (barras de dos pegatinas y una de dos filas), como en la landing.
const DIBUJO_VENDADO = `<div class="mt-6 grid w-32 grid-cols-3 gap-1" aria-hidden="true">
  <span class="col-span-2 aspect-bar rounded-sticker bg-ink-950/80"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="row-span-2 rounded-sticker bg-ink-950/30"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="col-span-2 aspect-bar rounded-sticker bg-ink-950/80"></span>
</div>`;
// Shape Mods: una cara del Mirror Blocks (capas de grosores distintos).
const DIBUJO_SHAPEMOD = `<svg class="mt-6 w-32 text-ink-950" viewBox="0 0 64 64" aria-hidden="true">
  <g fill="currentColor"><rect x="0" y="0" width="14" height="24" rx="3" opacity=".8"/><rect x="17" y="0" width="22" height="24" rx="3" opacity=".3"/><rect x="42" y="0" width="22" height="24" rx="3" opacity=".3"/>
  <rect x="0" y="27" width="14" height="18" rx="3" opacity=".3"/><rect x="17" y="27" width="22" height="18" rx="3" opacity=".8"/><rect x="42" y="27" width="22" height="18" rx="3" opacity=".3"/>
  <rect x="0" y="48" width="14" height="16" rx="3" opacity=".3"/><rect x="17" y="48" width="22" height="16" rx="3" opacity=".3"/><rect x="42" y="48" width="22" height="16" rx="3" opacity=".8"/></g>
</svg>`;
// Cuboids: la cara de 3x2 de un 3x3x2 Domino.
// Others (noche 19): una cara del Clover Cube (cuatro pétalos del centro a las esquinas)
const DIBUJO_CLOVER = `<svg class="mt-6 w-24" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
  <rect x="1" y="1" width="38" height="38" rx="4" fill-opacity="0.18"/>
  <path fill-opacity="0.75" d="M20 20 A19 19 0 0 0 39 1 A19 19 0 0 0 20 20 Z M20 20 A19 19 0 0 0 1 39 A19 19 0 0 0 20 20 Z"/>
  <path fill-opacity="0.4" d="M20 20 A19 19 0 0 1 39 39 A19 19 0 0 1 20 20 Z M20 20 A19 19 0 0 1 1 1 A19 19 0 0 1 20 20 Z"/>
</svg>`;
// Tutorials (sesión «Tutorials»): un algoritmo en notación, como en los tutoriales.
const DIBUJO_TUTORIALES = `<p class="mt-6 flex flex-wrap gap-1.5 font-mono text-sm" aria-hidden="true">
  <span class="rounded-md bg-ink-950/25 px-2 py-1">R</span><span class="rounded-md bg-ink-950/25 px-2 py-1">U</span><span class="rounded-md bg-ink-950/25 px-2 py-1">R'</span><span class="rounded-md bg-ink-950/25 px-2 py-1">U</span><span class="rounded-md bg-ink-950/25 px-2 py-1">R</span><span class="rounded-md bg-ink-950/25 px-2 py-1">U2</span><span class="rounded-md bg-cube-yellow px-2 py-1 text-ink-950">R'</span>
</p>`;
// Siamese Cubes (sesión «Siamese Cubes»): el Siamese 6 de frente, un escalón de 5 columnas; la columna compartida, más oscura.
const DIBUJO_SIAMES = `<svg class="mt-6 w-40 text-ink-950" viewBox="0 0 82 66" fill="currentColor" aria-hidden="true">
  <g fill-opacity=".3"><rect x="0" y="17" width="15" height="15" rx="3"/><rect x="17" y="17" width="15" height="15" rx="3"/><rect x="0" y="34" width="15" height="15" rx="3"/><rect x="17" y="34" width="15" height="15" rx="3"/><rect x="0" y="51" width="15" height="15" rx="3"/><rect x="17" y="51" width="15" height="15" rx="3"/><rect x="34" y="51" width="15" height="15" rx="3"/>
  <rect x="34" y="0" width="15" height="15" rx="3"/><rect x="51" y="0" width="15" height="15" rx="3"/><rect x="67" y="0" width="15" height="15" rx="3"/><rect x="51" y="17" width="15" height="15" rx="3"/><rect x="67" y="17" width="15" height="15" rx="3"/><rect x="51" y="34" width="15" height="15" rx="3"/><rect x="67" y="34" width="15" height="15" rx="3"/></g>
  <g fill-opacity=".8"><rect x="34" y="17" width="15" height="15" rx="3"/><rect x="34" y="34" width="15" height="15" rx="3"/></g>
</svg>`;
const DIBUJO_CUBOIDE = `<div class="mt-6 grid w-32 grid-cols-3 gap-1" aria-hidden="true">
  <span class="aspect-square rounded-sticker bg-ink-950/80"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/30"></span>
  <span class="aspect-square rounded-sticker bg-ink-950/80"></span>
</div>`;

/**
 * Botón para entrar en una sección (sesión «botones de las secciones»): el de WCA Puzzles, igual en todas las tarjetas
 * (antes, las demás tenían un enlace subrayado). Blanco con el texto casi negro: contraste ≥ 4,5:1 sobre cualquier
 * tarjeta (lo comprueba tests/diseno.test.mjs, con la transparencia). Sesión «color de Tutoriales»: blanco al 70 %
 * para que se vea la tarjeta debajo; al pasar el ratón, al 90 %; al pulsar, opaco. Foco: contorno casi negro (el del
 * resto de la app es amarillo o azul y no se vería sobre las tarjetas de esos colores). El borde fino (ring) lo separa
 * de la tarjeta amarilla.
 */
export const BOTON_SECCION = 'tarjeta-seccion inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-cube-white/70 px-5 font-medium text-ink-950 ring-1 ring-ink-950/20 transition hover:bg-cube-white/90 active:bg-cube-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-950';

/**
 * Aspecto de la tarjeta de cada sección disponible (los textos de la tarjeta, sus contrastes, los comprueba
 * tests/diseno.test.mjs con los colores de tailwind.css). `ancha`: ocupa dos columnas.
 * `enlace`: el sitio del botón en la tarjeta (su margen; el botón es BOTON_SECCION en todas).
 * @type {Record<string, { tarjeta: string, chip: string, enlace: string, dibujo?: string }>}
 */
export const ESTILO_TARJETA = {
  wca: {
    tarjeta: 'md:col-span-2 bg-cube-blue text-cube-white',
    chip: 'bg-ink-950/25',
    enlace: 'mt-8',
  },
  bandaged: {
    tarjeta: 'bg-cube-orange text-ink-950',
    chip: 'bg-cube-white/40',
    enlace: 'mt-auto pt-6',
    dibujo: DIBUJO_VENDADO,
  },
  shapemods: {
    tarjeta: 'bg-cube-green text-ink-950',
    chip: 'bg-cube-white/40',
    enlace: 'mt-auto pt-6',
    dibujo: DIBUJO_SHAPEMOD,
  },
  cuboids: {
    tarjeta: 'bg-cube-red text-ink-950',
    chip: 'bg-cube-white/40',
    enlace: 'mt-auto pt-6',
    dibujo: DIBUJO_CUBOIDE,
  },
  others: {
    tarjeta: 'bg-cube-yellow text-ink-950',
    chip: 'bg-cube-white/40',
    enlace: 'mt-auto pt-6',
    dibujo: DIBUJO_CLOVER,
  },
  siamese: {
    tarjeta: 'bg-turquesa text-ink-950',
    chip: 'bg-cube-white/40',
    enlace: 'mt-auto pt-6',
    dibujo: DIBUJO_SIAMES,
  },
  tutorials: {
    // (sesión «Siamese Cubes») dos columnas en escritorio, al lado de Siamese Cubes; una en tableta
    tarjeta: 'lg:col-span-2 bg-morado text-cube-white',
    chip: 'bg-ink-950/25',
    enlace: 'mt-auto pt-6',
    dibujo: DIBUJO_TUTORIALES,
  },
};
/** Una sección disponible sin aspecto propio (una nueva): neutra, en los colores del tema. */
const ESTILO_NEUTRO = {
  tarjeta: 'border border-paper-200 bg-paper-100 text-ink-900 dark:border-ink-800 dark:bg-ink-900 dark:text-paper-100',
  chip: 'bg-paper-200 dark:bg-ink-800',
  enlace: 'mt-auto pt-6',
};

/** @param {string} t */
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);

/**
 * Puzzles que enseña la tarjeta de una sección: los del registro de su categoría (Bandaged: 3x3, 4x4 y 5x5) y si hay
 * más anunciados (PUZZLES_PRONTO).
 * @param {string} id
 * @param {{ registro: { id: string, nombre: string, categoria?: string }[], pronto: { categoria?: string }[], bandaged: { url: string }[] }} datos
 */
export function puzzlesDeSeccion(id, { registro, pronto, bandaged }) {
  // Tutorials (sesión «Tutorials»): los puzzles con tutorial y los consejos; el contador, las guías
  if (id === 'tutorials') return { nombres: ['2x2–7x7', 'Pyraminx', 'Skewb', 'Square-1', 'Megaminx', 'Consejos'], masPronto: false, contador: `${TUTORIALES_BASICOS.length + consejosVisibles(OCULTOS).length} guías` };
  const nombres = id === 'bandaged' ? bandaged.map((b) => b.url) : registro.filter((p) => p.categoria === id).map((p) => p.nombre);
  return { nombres, masPronto: pronto.some((p) => p.categoria === id), contador: '' };
}

/**
 * HTML de las tarjetas de la portada.
 * @param {{ secciones: Seccion[], registro: { id: string, nombre: string, categoria?: string }[], pronto: { categoria?: string }[], bandaged: { url: string }[], hashDe: (r: { seccion: string }) => string }} datos
 * @returns {{ disponibles: string, bloqueadas: string }}
 */
export function htmlTarjetas(datos) {
  let disponibles = '';
  let bloqueadas = '';
  for (const s of datos.secciones) {
    if (s.estado === 'disponible') {
      const e = ESTILO_TARJETA[s.id] || ESTILO_NEUTRO;
      const { nombres, masPronto, contador } = puzzlesDeSeccion(s.id, datos);
      const chips = nombres.map((n) => `<li class="rounded-lg px-3 py-1.5 ${e.chip}">${esc(n)}</li>`).join('')
        + (masPronto ? '<li class="rounded-lg border border-dashed border-current px-3 py-1.5">más pronto</li>' : '');
      disponibles += `<article class="flex flex-col rounded-3xl p-6 sm:p-8 ${e.tarjeta}" data-seccion="${esc(s.id)}" aria-labelledby="t-tarjeta-${esc(s.id)}">
  <div class="flex items-start justify-between gap-4">
    <h3 class="nombre font-display text-2xl font-bold tracking-tight sm:text-3xl" id="t-tarjeta-${esc(s.id)}">${esc(s.nombre)}</h3>
    <span class="shrink-0 rounded-full px-3 py-1 font-mono text-xs ${e.chip}">${contador || `${nombres.length} ${nombres.length === 1 ? 'puzzle' : 'puzzles'}`}</span>
  </div>
  <p class="mt-3 max-w-md">${esc(s.resumen || s.descripcion)}</p>
  <ul class="mt-6 flex flex-wrap gap-2 font-mono text-sm" aria-label="Puzzles de ${esc(s.nombre)}">${chips}</ul>
  ${e.dibujo || ''}
  <p class="${e.enlace} flex"><a href="${esc(datos.hashDe({ seccion: s.id }))}" class="${BOTON_SECCION}" data-seccion="${esc(s.id)}">Abrir ${esc(s.nombre)}${FLECHA}</a></p>
</article>`;
    } else {
      // bloqueada: ni enlace ni botón ni enfocable (no se puede abrir)
      bloqueadas += `<li class="tarjeta-bloqueada flex flex-col rounded-3xl border-2 border-dashed border-paper-300 p-6 text-ink-700 dark:border-ink-700 dark:text-ink-400" data-seccion="${esc(s.id)}">
  <p class="candado flex items-center gap-2 font-mono text-xs tracking-widest uppercase">${CANDADO}<span>Próximamente</span></p>
  <h3 class="nombre mt-2 font-display text-xl font-bold text-ink-900 dark:text-paper-100">${esc(s.nombre)}</h3>
  <p class="ejemplos mt-2 text-sm">${esc(s.descripcion)}</p>
</li>`;
    }
  }
  return { disponibles, bloqueadas };
}

/** Etiqueta del titular: las secciones que se pueden abrir. @param {Seccion[]} secciones */
export const etiquetaHeroe = (secciones) => secciones.filter((s) => s.estado === 'disponible').map((s) => s.nombre).join(' · ');

// Giros de un 3x3 para el scramble del titular: el generador de la app (src/core/scramble.js, el de los scrambles de
// movimientos aleatorios de 4x4–7x7), sin redundancias. No construye ningún puzzle: el de verdad de la sección WCA
// es de estado aleatorio (Kociemba), que necesita construir el 3x3 y sus tablas.
const GIROS_3X3 = ['R', 'L', 'U', 'D', 'F', 'B'].map((base, i) => ({ base, eje: i >> 1, clave: base }));

/**
 * Scramble de 3x3 de movimientos aleatorios para el titular de la portada.
 * @param {() => number} rng número en [0, 1)
 * @param {number} [n]
 */
export const scrambleDeEjemplo = (rng, n = 20) => movimientosAleatorios(rng, n, GIROS_3X3, ['', "'", '2']).join(' ');
