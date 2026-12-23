// @ts-check
// «Con tu cubo» (sesión «conmutadores y conjugados para tu 3x3 bandaged»): una sección de los consejos de los bandaged
// que busca, para los bloques del 3x3 del usuario (los de Bandaged Cubes, los de un enlace ?bloqueos=… o un ejemplo),
// qué giros están libres en el resuelto y qué bloques impiden los demás, y algoritmos útiles por tipo (3-ciclos,
// giros, volteos, parejas) con su forma [A, B] o [S: X], «Ver en el puzzle» (el reproductor de los consejos, con los
// bloques dibujados) y «Probar en la herramienta». El cálculo va al Worker de los vendados (src/core/bloqueos-algoritmos.js,
// op 'algoritmos'), con progreso y «Cancelar». Clases de Tailwind siempre enteras (tailwind.css tiene este fichero en
// sus @source, como el resto de src/tutoriales/).

import { descodificar } from '../app/secciones.js';

/** @import { Puzzle } from '../core/tipos.js' */
/**
 * Lo que la app da a «Con tu cubo» (main.js, apiBandaged).
 * @typedef {{ algoritmos: (bloques: string[][], alProgreso?: (fase: string, fraccion: number) => void) => Promise<any>,
 *   conjugado: (bloques: string[][], pedido: object) => Promise<any>, cancelar: () => number,
 *   bloquesDelCubo: () => string[][], ejemplos: () => Promise<Array<{ id: string, nombre: string, bloques: string[][] }>> }} ApiBandaged
 */

const BOTON = 'boton inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-borde bg-transparent px-4 text-sm font-medium text-tinta transition-colors enabled:hover:bg-realce disabled:cursor-not-allowed disabled:text-tenue';
const BOTON_PRINCIPAL = 'boton inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-acento bg-acento px-5 text-sm font-medium text-acento-tinta transition-colors enabled:hover:border-acento-hover enabled:hover:bg-acento-hover';
const ENLACE_BOTON = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-borde px-4 text-sm font-medium text-tinta no-underline transition-colors hover:bg-realce';
const CAMPO = 'min-h-11 rounded-xl border border-borde bg-fondo px-3 text-sm text-tinta';
const CHIP = {
  encontrados: 'rounded-full bg-realce px-2.5 py-0.5 font-mono text-xs text-tinta',
  otro: 'rounded-full border border-borde px-2.5 py-0.5 font-mono text-xs text-tenue',
};

/** @param {unknown} t */
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);
/** @param {string} alg */
const htmlAlg = (alg) => alg.trim().split(/\s+/).map((m) => `<span class="whitespace-nowrap">${esc(m)}</span>`).join(' ');
/** Inversa de un algoritmo escrito (giros de cara: X, X2, X'). @param {string} alg */
export const invertirTexto = (alg) => alg.trim().split(/\s+/).filter(Boolean).reverse().map((m) => (m.endsWith("'") ? m.slice(0, -1) : m.endsWith('2') ? m : m + "'")).join(' ');
/** Clave canónica de unos bloques (la de la URL de Bandaged Cubes). @param {string[][]} bloques */
export const claveDe = (bloques) => bloques.filter((g) => g.length >= 2).map((g) => g.slice().sort().join('.')).sort().join('-');
/** Bloques de un texto de la URL (grupos con «-», piezas con «.»). @param {string} t */
export const bloquesDeTexto = (t) => (t ? descodificar(t).split('-').map((g) => g.split('.').filter(Boolean)).filter((g) => g.length >= 2) : []);

const ESTADOS = {
  'imposible': 'Imposible con estos bloques',
  'sin-cortos': 'Ninguno corto',
  'sin-comprobar': 'No encontrado',
  'sin-piezas': 'Faltan piezas sueltas',
};
const FORMAS = { conmutador: 'Conmutador', conjugado: 'Conjugado', potencia: 'Potencia', optimo: 'Sin forma de conmutador' };

/** Esqueleto de la sección (lo pinta ui.js con el resto del tutorial). */
export function htmlConTuCubo() {
  return `<section class="con-tu-cubo mt-12 max-w-200 scroll-mt-24" id="con-tu-cubo" aria-labelledby="t-con-tu-cubo">
  <h2 class="m-0 font-display text-3xl font-bold tracking-tight" id="t-con-tu-cubo">Con tu cubo</h2>
  <p class="mt-3 mb-0">Conmutadores y conjugados buscados para los bloques de tu 3x3 bandaged: cada giro se puede hacer con tus bloques, al final la forma vuelve a ser la de antes y solo cambian unas pocas piezas. Todos se comprueban giro a giro antes de mostrarlos.</p>
  <div class="mt-4 flex flex-wrap items-end gap-3">
    <label class="flex min-w-0 flex-col gap-1 text-sm font-medium" for="ctc-config">Configuración
      <select class="${CAMPO} max-w-full" id="ctc-config"><option value="">Cargando…</option></select>
    </label>
    <a class="ctc-herramienta ${ENLACE_BOTON}" id="ctc-herramienta" href="#/bandaged">Cambiar los bloques en la herramienta</a>
  </div>
  <div class="mt-4 flex flex-wrap items-start gap-4">
    <div class="ctc-dibujo vista w-40 shrink-0 rounded-2xl bg-lienzo p-2" role="img" aria-label="El cubo resuelto con los bloques"></div>
    <div class="min-w-0 flex-1">
      <p class="ctc-bloques m-0 text-sm text-tenue"></p>
      <h3 class="mt-3 mb-0 text-base font-semibold">Giros en el resuelto</h3>
      <ul class="ctc-giros mt-2 mb-0 grid list-none gap-1 p-0 text-sm sm:grid-cols-2"></ul>
    </div>
  </div>
  <div class="ctc-marcha mt-5 flex flex-wrap items-center gap-3" aria-live="polite">
    <div class="ctc-barra h-2 w-48 overflow-hidden rounded-full bg-realce" hidden><div class="ctc-relleno h-full w-0 bg-acento"></div></div>
    <p class="ctc-texto m-0 text-sm text-tenue"></p>
    <button type="button" class="ctc-cancelar ${BOTON}" hidden>Cancelar</button>
    <button type="button" class="ctc-buscar ${BOTON_PRINCIPAL}" hidden>Buscar algoritmos</button>
  </div>
  <div class="ctc-resultados"></div>
</section>`;
}

/**
 * Monta «Con tu cubo» en su sección: elige la configuración (la de la URL, la del cubo de Bandaged Cubes o el primer
 * ejemplo), la dibuja, dice qué giros están libres y busca los algoritmos.
 * @param {HTMLElement} caja la sección
 * @param {{ bandaged: ApiBandaged, consulta: string, cargarPuzzle: (id: string) => Promise<Puzzle<any>>,
 *   conBloqueos?: (p: Puzzle<any>, bloques: string[][]) => Puzzle<any>,
 *   registrar: (a: { nombre: string, alg: string, texto: string, efecto: { bloques: string[][] } }) => string,
 *   diagramas?: (raiz: ParentNode) => void, htmlDiagrama?: (clave: string, nombre: string) => string,
 *   hashVendado: (bloques: string[][], caso: string) => string }} api
 */
export function montarConTuCubo(caja, api) {
  const $ = (/** @type {string} */ s) => /** @type {HTMLElement} */ (caja.querySelector(s));
  const sel = /** @type {HTMLSelectElement} */ ($('#ctc-config'));
  const deURL = bloquesDeTexto(new URLSearchParams(api.consulta || '').get('bloqueos') || '');
  const delCubo = (api.bandaged.bloquesDelCubo() || []).filter((g) => g.length >= 2);
  /** @type {Map<string, string[][]>} */
  const opciones = new Map();
  let turno = 0;
  let buscando = false;

  async function iniciar() {
    let ejemplos = /** @type {Array<{ id: string, nombre: string, bloques: string[][] }>} */ ([]);
    try { ejemplos = await api.bandaged.ejemplos(); } catch { /* sin ejemplos */ }
    if (!caja.isConnected) return;
    /** @type {string[]} */
    const html = [];
    if (deURL.length) { opciones.set('url', deURL); html.push(`<option value="url">La del enlace (${deURL.length} ${deURL.length === 1 ? 'bloque' : 'bloques'})</option>`); }
    if (delCubo.length && claveDe(delCubo) !== claveDe(deURL)) { opciones.set('cubo', delCubo); html.push(`<option value="cubo">Tu 3x3 de Bandaged Cubes (${delCubo.length} ${delCubo.length === 1 ? 'bloque' : 'bloques'})</option>`); }
    opciones.set('barra', [['DFL', 'DL', 'DBL']]);
    html.push('<option value="barra">Una barra 3x1x1 (la de estos consejos)</option>');
    html.push('<optgroup label="Ejemplos de Bandaged Cubes">');
    for (const e of ejemplos) { opciones.set('ej:' + e.id, e.bloques); html.push(`<option value="ej:${esc(e.id)}">${esc(e.nombre)}</option>`); }
    html.push('</optgroup>');
    sel.innerHTML = html.join('');
    sel.value = deURL.length ? 'url' : delCubo.length ? 'cubo' : 'barra';
    elegir();
  }

  /** Bloques elegidos. */
  const bloques = () => opciones.get(sel.value) || [];

  async function elegir() {
    const b = bloques();
    const t = ++turno;
    $('#ctc-herramienta').setAttribute('href', api.hashVendado(b, ''));
    $('.ctc-bloques').textContent = b.length ? `Bloques: ${b.map((g) => g.join(' + ')).join(' · ')}` : 'Sin bloques.';
    $('.ctc-resultados').innerHTML = '';
    $('.ctc-giros').innerHTML = '';
    // el dibujo (el 3x3 con los bloques, resuelto)
    try {
      const p = await api.cargarPuzzle('3x3');
      if (t !== turno || !caja.isConnected) return;
      const q = api.conBloqueos ? api.conBloqueos(p, b) : p;
      $('.ctc-dibujo').innerHTML = q.renderizar(q.estadoResuelto());
      const svg = $('.ctc-dibujo').querySelector('svg');
      if (svg) svg.setAttribute('aria-hidden', 'true');
    } catch { /* sin dibujo */ }
    buscar();
  }

  function marcha({ texto = '', fraccion = -1, cancelar = false, buscar: conBuscar = false }) {
    $('.ctc-texto').textContent = texto;
    $('.ctc-barra').hidden = fraccion < 0;
    if (fraccion >= 0) /** @type {HTMLElement} */ ($('.ctc-relleno')).style.width = `${Math.round(fraccion * 100)}%`;
    $('.ctc-cancelar').hidden = !cancelar;
    $('.ctc-buscar').hidden = !conBuscar;
  }

  async function buscar() {
    const b = bloques();
    const t = ++turno;
    if (buscando) api.bandaged.cancelar();
    buscando = true;
    $('.ctc-resultados').innerHTML = '';
    marcha({ texto: 'Analizando la configuración…', fraccion: 0, cancelar: true });
    const FASES = /** @type {Record<string, string>} */ ({ geometrias: 'Analizando la configuración: formas…', grupo: 'Analizando la configuración: grupo…', tablas: 'Analizando la configuración: tablas…', permutaciones: 'Analizando la configuración…', mezcla: 'Analizando la configuración…', algoritmos: 'Buscando algoritmos…' });
    try {
      const r = await api.bandaged.algoritmos(b, (fase, fraccion) => {
        if (t !== turno) return;
        const enAlg = fase === 'algoritmos';
        marcha({ texto: FASES[fase] || 'Buscando…', fraccion: enAlg ? 0.3 + 0.7 * fraccion : 0.3 * fraccion, cancelar: true });
      });
      if (t !== turno || !caja.isConnected) return;
      buscando = false;
      pintar(b, r);
    } catch (err) {
      if (t !== turno) return;
      buscando = false;
      const e = /** @type {Error & { cancelado?: boolean }} */ (err);
      marcha({ texto: e.cancelado ? 'Búsqueda cancelada.' : `No se pudo buscar: ${e.message}`, buscar: true });
    }
  }

  /** @param {string[][]} b @param {any} r */
  function pintar(b, r) {
    const giros = $('.ctc-giros');
    giros.innerHTML = (r.giros || []).map((/** @type {any} */ g) => {
      const estado = g.libre
        ? (g.seLleva.length ? `libre, se lleva ${g.seLleva.map((/** @type {string[]} */ x) => x.join('+')).join(' y ')}` : 'libre, sin tocar ningún bloque')
        : `bloqueado por ${g.bloquean.map((/** @type {string[]} */ x) => x.join('+')).join(' y ')}`;
      return `<li class="ctc-giro flex gap-2" data-cara="${esc(g.cara)}" data-libre="${g.libre ? '1' : '0'}"><span class="w-6 shrink-0 font-mono font-medium">${esc(g.cara)}</span><span class="${g.libre ? 'text-tinta' : 'text-tenue'}">${esc(g.nombre)}: ${esc(estado)}</span></li>`;
    }).join('');
    if (!r.ok) {
      marcha({ texto: (r.errores || []).join(' '), buscar: false });
      return;
    }
    const total = r.tipos.reduce((/** @type {number} */ s, /** @type {any} */ x) => s + x.algoritmos.length, 0);
    marcha({ texto: `${total} ${total === 1 ? 'algoritmo' : 'algoritmos'} (búsqueda de ${new Intl.NumberFormat('es').format(r.trabajo.pasos)} pasos${r.trabajo.agotado ? ', hasta agotar el presupuesto' : ', completa'}).` });
    $('.ctc-resultados').innerHTML = r.tipos.map((/** @type {any} */ x) => htmlTipo(b, x)).join('');
    if (api.diagramas) api.diagramas($('.ctc-resultados'));
    // los selectores «Para una pieza»
    caja.querySelectorAll('.ctc-pieza').forEach((el) => {
      const div = /** @type {HTMLElement} */ (el);
      const tipo = r.tipos.find((/** @type {any} */ x) => x.id === div.dataset.tipo);
      const boton = /** @type {HTMLButtonElement} */ (div.querySelector('button'));
      boton.addEventListener('click', () => conjugado(b, tipo, div));
    });
  }

  /** @param {string[][]} b @param {any} a */
  function htmlTarjeta(b, a) {
    const clave = api.registrar({ nombre: a.descripcion, alg: a.alg, texto: '', efecto: { bloques: b } });
    const enlace = api.hashVendado(b, invertirTexto(a.alg));
    const forma = a.clase === 'optimo' ? 'la secuencia más corta que lo hace (búsqueda completa)' : esc(a.forma);
    return `<li class="algoritmo ctc-algoritmo flex min-w-0 flex-col gap-2 rounded-2xl border border-linea bg-fondo p-4" data-alg="${esc(clave)}" data-clase="${esc(a.clase)}">
  <div class="flex flex-wrap items-start gap-3">${api.htmlDiagrama ? api.htmlDiagrama(clave, a.descripcion) : ''}
    <div class="flex min-w-0 flex-1 basis-40 flex-col gap-2">
      <h4 class="m-0 text-base font-semibold">${esc(a.descripcion)}</h4>
      <p class="alg-texto m-0 font-mono text-base leading-relaxed wrap-break-word">${htmlAlg(a.alg)}</p>
    </div>
  </div>
  <p class="ctc-forma m-0 text-sm text-tenue"><span class="font-medium text-tinta">${esc(FORMAS[/** @type {keyof typeof FORMAS} */ (a.clase)] || '')}</span>${a.clase === 'optimo' ? ': ' : ' '}<span class="${a.clase === 'optimo' ? '' : 'font-mono'} wrap-break-word">${forma}</span> · ${a.largo} giros</p>
  <div class="flex flex-wrap gap-2">
    <button type="button" class="ver ${BOTON}" aria-expanded="false" aria-controls="rep-${esc(clave)}">Ver en el puzzle</button>
    <a class="probar ${ENLACE_BOTON}" href="${esc(enlace)}">Probar en la herramienta</a>
  </div>
  <div class="reproductor-tutorial flex flex-col gap-2" id="rep-${esc(clave)}" hidden></div>
</li>`;
  }

  /** @param {string[][]} b @param {any} x */
  function htmlTipo(b, x) {
    const encontrados = x.estado === 'encontrados';
    const chip = encontrados ? `<span class="${CHIP.encontrados}">${x.algoritmos.length}${x.total > x.algoritmos.length ? ` de ${x.total}` : ''}</span>` : `<span class="${CHIP.otro}">${esc(ESTADOS[/** @type {keyof typeof ESTADOS} */ (x.estado)] || x.estado)}</span>`;
    const minimo = Number.isInteger(x.minimo) ? `<p class="m-0 mt-1 text-sm text-tenue">El más corto posible tiene ${x.minimo} giros (búsqueda completa de esta configuración).</p>` : '';
    const piezas = encontrados ? piezasDelTipo(b, x) : [];
    const pieza = piezas.length ? `<div class="ctc-pieza mt-3 flex flex-col gap-2" data-tipo="${esc(x.id)}">
    <div class="flex flex-wrap items-end gap-2">
      <label class="flex flex-col gap-1 text-sm font-medium">Para una pieza
        <select class="${CAMPO}">${piezas.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}</select>
      </label>
      <button type="button" class="${BOTON}">Buscar un conjugado</button>
    </div>
    <ul class="ctc-conjugado m-0 grid list-none gap-3 p-0" aria-live="polite"></ul>
  </div>` : '';
    return `<section class="ctc-tipo mt-8" data-tipo="${esc(x.id)}" data-estado="${esc(x.estado)}">
  <h3 class="m-0 flex flex-wrap items-center gap-2 font-display text-xl font-bold tracking-tight">${esc(x.nombre)} ${chip}</h3>
  ${minimo}
  ${encontrados ? `<ul class="mt-3 grid list-none gap-3 p-0 lg:grid-cols-2">${x.algoritmos.map((/** @type {any} */ a) => htmlTarjeta(b, a)).join('')}</ul>` : `<p class="ctc-motivo mt-2 mb-0 text-sm">${esc(x.motivo)}</p>`}
  ${pieza}
</section>`;
  }

  /** Piezas sueltas del tipo (las de los bloques no se mueven con estos algoritmos). @param {string[][]} b @param {any} x */
  function piezasDelTipo(b, x) {
    const esquinas = ['esquinas3', 'giro2esquinas', 'parejasEsquinas'].includes(x.id);
    const todas = esquinas ? ['UFR', 'UFL', 'UBR', 'UBL', 'DFR', 'DFL', 'DBR', 'DBL'] : ['UF', 'UR', 'UB', 'UL', 'DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'];
    const enBloque = new Set(b.flat());
    return todas.filter((k) => !enBloque.has(k));
  }

  /** @param {string[][]} b @param {any} tipo @param {HTMLElement} div */
  async function conjugado(b, tipo, div) {
    const pieza = /** @type {HTMLSelectElement} */ (div.querySelector('select')).value;
    const lista = /** @type {HTMLElement} */ (div.querySelector('.ctc-conjugado'));
    const boton = /** @type {HTMLButtonElement} */ (div.querySelector('button'));
    boton.disabled = true;
    lista.innerHTML = '<li class="text-sm text-tenue">Buscando…</li>';
    try {
      const algoritmos = [...tipo.algoritmos, ...(tipo.mas || [])].map((/** @type {any} */ a) => ({ alg: a.alg, forma: a.forma, clase: a.clase }));
      const r = await api.bandaged.conjugado(b, { tipo: tipo.id, pieza, algoritmos });
      if (!caja.isConnected) return;
      if (!r.ok) lista.innerHTML = `<li class="text-sm">${esc(r.errores.join(' '))}</li>`;
      else if (!r.algoritmo) lista.innerHTML = `<li class="text-sm">No hay ningún conjugado con una preparación de hasta ${r.maxS} giros que lleve la pieza ${esc(pieza)} a donde actúan estos algoritmos sin romper los bloques.</li>`;
      else lista.innerHTML = `<li class="text-sm text-tenue">${r.yaLaMueve ? `Uno de los de arriba ya mueve ${esc(pieza)}:` : `Con una preparación de ${r.algoritmo.forma.split(':')[0].slice(1).trim().split(/\s+/).length} giros, respetando los bloques:`}</li>${htmlTarjeta(b, r.algoritmo)}`;
      if (api.diagramas) api.diagramas(lista);
    } catch (err) {
      const e = /** @type {Error & { cancelado?: boolean }} */ (err);
      lista.innerHTML = `<li class="text-sm">${e.cancelado ? 'Cancelado.' : `No se pudo buscar: ${esc(e.message)}`}</li>`;
    } finally { boton.disabled = false; }
  }

  sel.addEventListener('change', elegir);
  $('.ctc-cancelar').addEventListener('click', () => { turno++; buscando = false; api.bandaged.cancelar(); marcha({ texto: 'Búsqueda cancelada.', buscar: true }); });
  $('.ctc-buscar').addEventListener('click', buscar);
  iniciar();
}
