// @ts-check
// Páginas de la sección Tutorials (sesión «Tutorials»): el índice (#/tutoriales) y cada tutorial (#/tutoriales/<id>).
// Va en el trozo de los tutoriales (src/tutoriales/entrada.js), que la página carga al entrar en la sección: la portada
// no lo descarga ni lo ejecuta. No importa ningún puzzle: los pide a la app (`api.cargarPuzzle`, el registro perezoso),
// y solo los de la página que se abre (para los dibujos de la notación y el reproductor de los algoritmos).
// Clases de Tailwind siempre enteras (tailwind.css tiene este fichero en sus @source).

import { TUTORIALES, tutorial } from './indice.js';
import { consejosVisibles, hashDe } from '../app/secciones.js';
import { htmlConTuCubo, montarConTuCubo } from './con-tu-cubo.js';
import { crearDiagramas, svgDiagrama } from './diagrama.js';
import { crearDiagramasSquare1, svgDiagramaSquare1 } from './diagrama-square1.js';
import { calcularShapeMod, svgShapeMod } from './diagrama-shapemod.js';
import { calcularGiro, svgGiro } from './diagrama-giro.js';
import { giroEnPalabras } from './giro-palabras.js';
import { ampliarGiro } from './ampliar-giro.js';
import { BOTON_VELOCIDAD } from '../app/clases.js';
import { crearListaVelocidad, crearPausa } from '../app/velocidad-ui.js';

/** @import { Tutorial, AlgoritmoTutorial, EtapaTutorial, Puzzle, Movimiento } from '../core/tipos.js' */
/** @import { ApiBandaged } from './con-tu-cubo.js' */
/**
 * Lo que la app da a los tutoriales: el registro perezoso y, para los consejos de los vendados, el puzzle con bloques
 * (puzzleConBloqueos, que ya está en el script de la app: el de los tutoriales no lo trae otra vez), el buscador de
 * algoritmos de «Con tu cubo» (en el Worker) y la consulta de la URL (?bloqueos=…).
 * Los colores de cada puzzle (`paleta`, los personalizados si los hay) para los diagramas.
 * @typedef {{ cargarPuzzle: (id: string) => Promise<Puzzle<any>>, conBloqueos?: (p: Puzzle<any>, bloques: string[][]) => Puzzle<any>,
 *   bandaged?: ApiBandaged, consulta?: string, ocultos?: { id: string }[], paleta?: (p: Puzzle<any>) => Array<{ hex: string }> }} ApiTutoriales
 */

const BOTON = 'boton inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-borde bg-transparent px-4 text-sm font-medium text-tinta transition-colors enabled:hover:bg-realce';
const BOTON_ICONO = 'boton icono inline-flex size-11 items-center justify-center rounded-xl border border-borde bg-transparent text-lg leading-none text-tinta transition-colors enabled:hover:bg-realce disabled:cursor-not-allowed disabled:text-tenue';
const ENLACE_BOTON = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-borde px-4 text-sm font-medium text-tinta no-underline transition-colors hover:bg-realce';
const ENLACE_PRINCIPAL = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-acento bg-acento px-5 text-sm font-medium text-acento-tinta no-underline transition-colors hover:border-acento-hover hover:bg-acento-hover';
const VOLVER = 'volver inline-flex min-h-11 items-center gap-1.5 self-start rounded-lg font-medium text-acento-texto no-underline hover:underline';
const FLECHA_ATRAS = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const MOV = 'rounded-md bg-fondo px-1.5 py-0.5';
const MOV_ACTUAL = 'rounded-md bg-acento px-1.5 py-0.5 text-acento-tinta';

/** @param {unknown} t */
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);

/** Texto de un algoritmo con cada movimiento junto (no se parte por dentro, sí entre movimientos). @param {string} alg */
const htmlAlg = (alg) => alg.trim().split(/\s+/).map((m) => `<span class="whitespace-nowrap">${esc(m)}</span>`).join(' ');

/**
 * Hash de Bandaged Cubes con unos bloques (el formato de la URL de la herramienta: grupos separados por «-», piezas por
 * «.», como claveBloqueos) y el caso que resuelve el algoritmo. @param {string[][]} bloques @param {string} caso
 */
export const hashVendado = (bloques, caso) => `#/bandaged?bloqueos=${encodeURIComponent(bloques.filter((g) => g.length >= 2).map((g) => g.slice().sort().join('.')).sort().join('-'))}${caso ? `&caso=${encodeURIComponent(caso)}` : ''}`;

/**
 * Hueco del diagrama de un algoritmo (sesión «diagramas de los algoritmos»): se dibuja al verse (perezoso) y se amplía
 * al tocarlo. Las dos clases, enteras (Tailwind): pequeño y ampliado.
 */
export const DIAGRAMA_PEQUENO = 'diagrama flex aspect-square w-24 shrink-0 cursor-zoom-in items-center justify-center rounded-xl border border-linea bg-lienzo p-1 sm:w-28 *:size-full';
export const DIAGRAMA_GRANDE = 'diagrama flex aspect-square w-full max-w-80 shrink-0 cursor-zoom-out items-center justify-center rounded-xl border border-linea bg-lienzo p-2 *:size-full';
/** @param {string} clave @param {string} nombre */
export const htmlDiagrama = (clave, nombre) => `<button type="button" class="${DIAGRAMA_PEQUENO}" data-diagrama="${esc(clave)}" aria-expanded="false" aria-label="${esc(`Diagrama de ${nombre}`)}: ampliar"></button>`;
/** Botón «Girar la vista» (solo en los diagramas vistos desde arriba: se enseña al dibujarlos). */
export const htmlGirar = (/** @type {string} */ clave) => `<button type="button" class="girar-diagrama ${BOTON}" data-girar="${esc(clave)}" hidden>Girar la vista</button>`;

// ---------- Notación (sesión «notación con flechas») ----------
/** El dibujo de un giro: como los diagramas, al verse. Se amplía al tocarlo, en una hoja encima (ampliar-giro.js). */
const DIBUJO_GIRO = 'dibujo-giro flex aspect-square w-full cursor-zoom-in items-center justify-center rounded-xl border border-linea bg-lienzo p-1 *:size-full';
const TARJETA_GIRO = 'tarjeta-giro flex min-w-0 flex-col items-center gap-1 rounded-2xl border border-linea bg-superficie p-2 text-center';

/** @param {string[]} giros @param {string} puzzle */
const htmlGiros = (giros, puzzle) => `<ul class="notacion mt-4 grid list-none grid-cols-3 gap-2 p-0 sm:grid-cols-4 lg:grid-cols-6">${giros.map((g) => `<li class="${TARJETA_GIRO}">
    <button type="button" class="${DIBUJO_GIRO}" data-giro="${esc(g)}" data-puzzle="${esc(puzzle)}" aria-haspopup="dialog" aria-label="${esc(`Dibujo de ${g}: ampliar`)}"></button>
    <span class="font-mono text-base font-medium">${esc(g)}</span><span class="giro-corto min-h-8 text-xs text-tenue"></span></li>`).join('')}</ul>`;

/** @param {Tutorial} t @param {NonNullable<Tutorial['notacion']>} n */
function htmlNotacion(t, n) {
  return `<section class="mt-10 max-w-200" aria-labelledby="t-notacion">
  <h2 class="m-0 font-display text-2xl font-bold tracking-tight" id="t-notacion">Notación</h2>
  ${n.texto.map((p) => `<p class="mt-3 mb-0">${esc(p)}</p>`).join('')}
  <p class="mt-3 mb-0 text-tenue">Cada dibujo es el puzzle antes del giro: a color, lo que se mueve; la flecha, hacia dónde y cuánto (con punta doble, los giros de dos: 144° o más). Si la capa casi no se vería, se dibuja desde detrás o desde abajo, y lo pone debajo. Toca uno para ampliarlo.</p>
  ${htmlGiros(n.giros, t.puzzle)}${(n.otros || []).map((o) => (o.plegado ? `<details class="mas-giros mt-4 rounded-2xl border border-linea bg-superficie px-3">
  <summary class="flex min-h-11 cursor-pointer items-center font-medium">${esc(o.titulo)} <span class="ml-2 font-mono text-sm text-tenue">(${o.giros.length})</span></summary>
  <div class="pb-3">${htmlGiros(o.giros, o.puzzle || t.puzzle)}</div>
</details>` : `<h3 class="mt-6 mb-0 font-display text-lg font-bold tracking-tight">${esc(o.titulo)}</h3>
  ${htmlGiros(o.giros, o.puzzle || t.puzzle)}`)).join('')}
</section>`;
}

// ---------- Índice ----------
/** @param {Tutorial} t */
function tarjeta(t) {
  return `<li><a href="#/tutoriales/${esc(t.id)}" class="tarjeta-tutorial flex h-full min-h-11 flex-col gap-1.5 rounded-2xl border border-linea bg-superficie p-5 text-tinta no-underline transition-colors hover:border-borde hover:bg-realce" data-tutorial="${esc(t.id)}">
  <span class="font-display text-xl font-bold tracking-tight">${esc(t.nombre)}</span>
  <span class="text-sm text-tenue">${esc(t.resumen)}</span>
</a></li>`;
}

/** @param {{ id: string }[]} ocultos puzzles sin publicar */
function htmlIndice(ocultos) {
  const basicos = TUTORIALES.filter((t) => t.tipo === 'basico');
  const visibles = consejosVisibles(ocultos); // (los de un puzzle oculto, solo por su enlace)
  const consejos = TUTORIALES.filter((t) => t.tipo === 'consejos' && visibles.includes(t.id));
  return `<div class="flex flex-col gap-2.5">
  <a class="${VOLVER}" href="#/">${FLECHA_ATRAS}Inicio</a>
  <p class="m-0 font-mono text-sm text-acento-texto">Tutoriales</p>
  <h1 class="m-0 font-display text-4xl leading-none font-bold tracking-tight focus:outline-none sm:text-5xl" id="t-tutoriales" tabindex="-1">Tutoriales</h1>
  <p class="m-0 max-w-180 text-tenue">Cómo se resuelve cada puzzle, paso a paso y con sus algoritmos (puedes verlos en el puzzle), y consejos para los que no tienen un método propio.</p>
</div>
<section class="mt-10" aria-labelledby="t-basicos">
  <h2 class="m-0 font-display text-2xl font-bold tracking-tight" id="t-basicos">Básicos</h2>
  <p class="mt-2 mb-0 max-w-180 text-tenue">La notación, la estrategia por etapas y los algoritmos de cada etapa.</p>
  <ul class="lista-tutoriales mt-5 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">${basicos.map(tarjeta).join('')}</ul>
</section>
<section class="mt-10" aria-labelledby="t-consejos">
  <h2 class="m-0 font-display text-2xl font-bold tracking-tight" id="t-consejos">Consejos de resolución</h2>
  <p class="mt-2 mb-0 max-w-180 text-tenue">Para los puzzles sin método propio: qué los hace distintos, por dónde empezar y qué herramientas usar.</p>
  <ul class="lista-tutoriales mt-5 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">${consejos.map(tarjeta).join('')}</ul>
</section>`;
}

// ---------- Un tutorial ----------
/**
 * @param {Tutorial} t
 * @param {AlgoritmoTutorial} a
 * @param {string} clave identificador del algoritmo en la página
 * @param {EtapaTutorial | null} et
 * @param {boolean} compacto fila de una tabla (sin texto)
 */
function htmlAlgoritmo(t, a, clave, et, compacto) {
  return `<li class="algoritmo flex min-w-0 flex-col gap-2 rounded-2xl border border-linea bg-fondo p-4" data-alg="${esc(clave)}">
  <div class="flex flex-wrap items-start gap-3">${htmlDiagrama(clave, a.nombre)}
    <div class="flex min-w-0 flex-1 basis-40 flex-col gap-2">
      <h4 class="m-0 text-base font-semibold">${esc(a.nombre)}</h4>
      <p class="alg-texto m-0 font-mono text-base leading-relaxed wrap-break-word">${htmlAlg(a.alg)}</p>
    </div>
  </div>
  ${a.texto ? `<p class="m-0 text-sm text-tenue">${esc(a.texto)}</p>` : ''}
  <div class="flex flex-wrap gap-2">
    <button type="button" class="ver ${BOTON}" aria-expanded="false" aria-controls="rep-${esc(clave)}">Ver en el puzzle</button>${htmlGirar(clave)}
  </div>
  <div class="reproductor-tutorial flex flex-col gap-2" id="rep-${esc(clave)}" hidden></div>
</li>`;
}

/** @param {Tutorial} t */
function htmlTutorial(t) {
  /** @type {Map<string, { a: AlgoritmoTutorial, puzzle: string }>} */
  const algs = new Map();
  let n = 0;
  /** @param {AlgoritmoTutorial} a */
  const registrar = (a) => { const k = `a${n++}`; algs.set(k, { a, puzzle: a.puzzle || t.puzzle }); return k; };
  const etiqueta = t.tipo === 'basico' ? 'Tutoriales · Básicos' : 'Tutoriales · Consejos';
  let h = `<div class="flex flex-col gap-2.5">
  <a class="${VOLVER}" href="#/tutoriales">${FLECHA_ATRAS}Tutoriales</a>
  <p class="m-0 font-mono text-sm text-acento-texto">${esc(etiqueta)}</p>
  <h1 class="m-0 font-display text-4xl leading-none font-bold tracking-tight focus:outline-none sm:text-5xl" id="t-tutoriales" tabindex="-1">${esc(t.nombre)}</h1>
  <p class="m-0 max-w-180 text-tenue">${esc(t.resumen)}</p>
  <div class="mt-1.5 flex flex-wrap gap-2"><a class="abrir-herramienta ${ENLACE_PRINCIPAL}" href="${esc(t.herramienta)}">Abrir ${esc(t.tipo === 'basico' ? `el ${t.nombre}` : 'la herramienta')}</a>${t.conTuCubo ? `<a class="ir-con-tu-cubo ${ENLACE_BOTON}" href="#con-tu-cubo">Con tu cubo</a>` : ''}</div>
</div>`;
  if (t.conTuCubo) h += htmlConTuCubo();
  if (t.notacion) h += htmlNotacion(t, t.notacion);
  for (const [ip, parte] of t.partes.entries()) {
    h += `<section class="parte mt-12 max-w-200" aria-labelledby="t-parte-${ip}">
  <h2 class="m-0 font-display text-3xl font-bold tracking-tight" id="t-parte-${ip}">${esc(parte.titulo)}</h2>
  ${(parte.texto || []).map((p) => `<p class="mt-3 mb-0">${esc(p)}</p>`).join('')}
  <ol class="mt-6 flex list-none flex-col gap-8 p-0">`;
    for (const [ie, et] of parte.etapas.entries()) {
      const algsEt = (et.algoritmos || []).map((a) => htmlAlgoritmo(t, a, registrar(a), et, false)).join('');
      const tabla = et.tabla
        ? `<details class="tabla-algoritmos mt-4 rounded-2xl border border-linea bg-superficie">
  <summary class="flex min-h-11 cursor-pointer items-center px-4 font-medium">${esc(et.tabla.titulo)} <span class="ml-2 font-mono text-sm text-tenue">(${et.tabla.algoritmos.length})</span></summary>
  <ul class="grid list-none gap-3 p-3 sm:grid-cols-2">${et.tabla.algoritmos.map((a) => htmlAlgoritmo(t, a, registrar(a), et, true)).join('')}</ul>
</details>` : '';
      h += `<li class="etapa">
    <h3 class="m-0 flex items-baseline gap-3 font-display text-xl font-bold tracking-tight"><span class="font-mono text-sm text-acento-texto">${String(ie + 1).padStart(2, '0')}</span>${esc(et.titulo)}</h3>
    ${et.texto.map((p) => `<p class="mt-2 mb-0">${esc(p)}</p>`).join('')}
    ${algsEt ? `<ul class="mt-4 grid list-none gap-3 p-0 lg:grid-cols-2">${algsEt}</ul>` : ''}${tabla}
  </li>`;
    }
    h += '</ol></section>';
  }
  if (t.fuentes.length) {
    h += `<section class="mt-12 max-w-200 border-t border-linea pt-6" aria-labelledby="t-fuentes">
  <h2 class="m-0 font-display text-lg font-bold" id="t-fuentes">Fuentes</h2>
  <ul class="mt-2 mb-0 flex flex-col gap-1 pl-5 text-sm text-tenue">${t.fuentes.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
</section>`;
  }
  return { html: h, algs };
}

// ---------- Dibujos y reproductor ----------
/**
 * Enlace «Abrir en la herramienta» de un algoritmo: el caso que resuelve (o el resuelto) en el editor.
 * @param {string} herramienta @param {Puzzle<any>} p @param {AlgoritmoTutorial} a @param {string} vista @param {Movimiento[]} movs
 */
function enlaceCaso(herramienta, p, a, vista, movs) {
  const caso = p.formatear(a.inicio === 'resuelto' ? [] : [...p.parsear(vista), ...p.invertir(movs)]) || vista;
  if (a.efecto.bloques) return hashVendado(a.efecto.bloques, caso);
  return `${herramienta}?caso=${encodeURIComponent(caso)}`;
}
/**
 * @param {Puzzle<any>} p
 * @param {string} vista giro del puzzle entero antes de dibujar
 */
const base = (p, vista) => (vista ? p.aplicarSecuencia(p.estadoResuelto(), p.parsear(vista)) : p.estadoResuelto());

/**
 * Reproductor 2D de un algoritmo dentro de su tarjeta: el caso (o el resuelto) y paso a paso hasta el final; y un
 * enlace que abre el caso en la herramienta (#/<sección>/<puzzle>?caso=…: main.js lo pone en el editor; los de los
 * vendados, #/bandaged?bloqueos=…&caso=…).
 * @param {HTMLElement} caja @param {Puzzle<any>} p @param {AlgoritmoTutorial} a @param {string} vista
 * @param {string | null} herramienta hash de la herramienta del puzzle (sin él, no hay enlace)
 * @param {Puzzle<any>} [dibujo] el que dibuja los estados (el puzzle con bloques: los bloques, unidos); por defecto, p
 */
function montarReproductor(caja, p, a, vista, herramienta, dibujo = p) {
  const movs = p.parsear(a.alg);
  const e0 = a.inicio === 'resuelto' ? base(p, vista) : p.aplicarSecuencia(base(p, vista), p.invertir(movs));
  const estados = [e0];
  for (const m of movs) estados.push(p.aplicarMovimiento(estados[estados.length - 1], m));
  let k = 0;
  let velocidad = 1;
  let turno = 0; // el de la reproducción en marcha (0: parado); el bucle de una anterior no sigue
  let ultimo = 0;
  const pausa = crearPausa(() => 700 / velocidad);
  caja.innerHTML = `<div class="vista vista-reproductor rounded-2xl bg-lienzo p-2"></div>
<p class="paso m-0 text-sm text-tenue tabular-nums" aria-live="polite"></p>
<p class="movs m-0 flex flex-wrap gap-1 font-mono text-sm">${movs.map((m, i) => `<span data-i="${i}" class="${MOV}">${esc(m)}</span>`).join('')}</p>
<div class="controles relative flex flex-wrap items-center gap-2">
  <button type="button" class="${BOTON_ICONO}" data-acc="inicio" aria-label="Al principio">⏮</button>
  <button type="button" class="${BOTON_ICONO}" data-acc="atras" aria-label="Paso anterior">◀</button>
  <button type="button" class="${BOTON}" data-acc="play">Reproducir</button>
  <button type="button" class="${BOTON_ICONO}" data-acc="adelante" aria-label="Paso siguiente">▶</button>
  <button type="button" class="${BOTON_VELOCIDAD}"></button>
  ${herramienta ? `<a class="abrir-caso ${ENLACE_BOTON}" href="${esc(enlaceCaso(herramienta, p, a, vista, movs))}">Abrir en la herramienta</a>` : ''}
</div>`;
  const vistaEl = /** @type {HTMLElement} */ (caja.querySelector('.vista-reproductor'));
  const pasoEl = /** @type {HTMLElement} */ (caja.querySelector('.paso'));
  const play = /** @type {HTMLButtonElement} */ (caja.querySelector('[data-acc="play"]'));
  const parar = () => { turno = 0; play.textContent = 'Reproducir'; };
  const boton = /** @type {HTMLElement} */ (caja.querySelector('.velocidad'));
  crearListaVelocidad({ boton, marco: /** @type {HTMLElement} */ (caja.querySelector('.controles')), leer: () => velocidad, elegir: (v) => { velocidad = v; pausa.reajustar(); } });
  async function reproducir() {
    const mio = turno = ++ultimo;
    for (;;) {
      await pausa.esperar();
      if (turno !== mio) return;
      if (k >= movs.length || !caja.isConnected) { parar(); return; }
      k++;
      pintar();
    }
  }
  function pintar() {
    vistaEl.innerHTML = dibujo.renderizar(estados[k]);
    const svg = vistaEl.querySelector('svg');
    if (svg) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', k === 0 ? (a.inicio === 'resuelto' ? 'El puzzle resuelto' : 'El caso que resuelve el algoritmo') : `Después de ${movs.slice(0, k).join(' ')}`); }
    pasoEl.textContent = k === 0 ? `${a.inicio === 'resuelto' ? 'Resuelto' : 'El caso'}: pulsa ▶ para aplicar el algoritmo (${movs.length} movimientos).`
      : `Paso ${k} de ${movs.length}: ${movs[k - 1]}${k === movs.length ? ' · hecho' : ''}`;
    caja.querySelectorAll('[data-i]').forEach((el) => {
      const i = Number(/** @type {HTMLElement} */ (el).dataset.i);
      el.className = i === k - 1 ? MOV_ACTUAL : MOV;
      if (i === k - 1) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
    });
    /** @type {HTMLButtonElement} */ (caja.querySelector('[data-acc="inicio"]')).disabled = k === 0;
    /** @type {HTMLButtonElement} */ (caja.querySelector('[data-acc="atras"]')).disabled = k === 0;
    /** @type {HTMLButtonElement} */ (caja.querySelector('[data-acc="adelante"]')).disabled = k === movs.length;
  }
  caja.addEventListener('click', (ev) => {
    const b = /** @type {HTMLElement} */ (ev.target).closest('[data-acc]');
    if (!b) return;
    const acc = /** @type {HTMLElement} */ (b).dataset.acc;
    if (acc === 'play') {
      if (turno) { parar(); return; }
      if (k === movs.length) k = 0;
      play.textContent = 'Pausa';
      reproducir();
      pintar();
      return;
    }
    parar();
    if (acc === 'inicio') k = 0;
    else if (acc === 'atras') k = Math.max(0, k - 1);
    else if (acc === 'adelante') k = Math.min(movs.length, k + 1);
    pintar();
  });
  pintar();
  return { parar };
}

/**
 * Pinta la sección en el contenedor: el índice (id null) o un tutorial. Devuelve el título de la página, o null si el
 * tutorial no existe.
 * @param {HTMLElement} contenedor
 * @param {string | null} id
 * @param {ApiTutoriales} api
 */
export function mostrarTutoriales(contenedor, id, api) {
  if (!id) {
    contenedor.innerHTML = htmlIndice(api.ocultos || []);
    return 'Tutoriales';
  }
  const tt = tutorial(id);
  if (!tt) return null;
  const t = tt;
  const { html, algs } = htmlTutorial(t);
  contenedor.innerHTML = html;
  // «Con tu cubo» (consejos de los bandaged): los algoritmos de los bloques del usuario, con el mismo «Ver en el puzzle»
  const seccionCtc = /** @type {HTMLElement | null} */ (contenedor.querySelector('#con-tu-cubo'));
  /** @type {((raiz: ParentNode) => void) | null} los diagramas de las tarjetas que «Con tu cubo» añade después */
  let diagramasCtc = null;
  if (seccionCtc && api.bandaged) {
    let nc = 0;
    montarConTuCubo(seccionCtc, {
      bandaged: api.bandaged, consulta: api.consulta || '', cargarPuzzle: api.cargarPuzzle, conBloqueos: api.conBloqueos, hashVendado,
      registrar: (a) => { const k = `c${nc++}`; algs.set(k, { a, puzzle: '3x3' }); return k; },
      diagramas: (raiz) => { if (diagramasCtc) diagramasCtc(raiz); }, htmlDiagrama,
    });
    if (/(^|&)bloqueos=/.test(api.consulta || '')) setTimeout(() => { if (seccionCtc.isConnected && seccionCtc.scrollIntoView) seccionCtc.scrollIntoView({ block: 'start' }); }, 0);
  } else if (seccionCtc) { seccionCtc.remove(); const l = contenedor.querySelector('.ir-con-tu-cubo'); if (l) l.remove(); }
  // el enlace «Con tu cubo» de la cabecera: la sección, sin cambiar el hash (que es la ruta)
  const irCtc = contenedor.querySelector('.ir-con-tu-cubo');
  if (irCtc) irCtc.addEventListener('click', (ev) => { ev.preventDefault(); const s = contenedor.querySelector('#con-tu-cubo'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); });
  /** @type {Map<string, Promise<Puzzle<any>>>} */
  const puzzles = new Map();
  /** @param {string} pid */
  const puzzle = (pid) => { if (!puzzles.has(pid)) puzzles.set(pid, api.cargarPuzzle(pid)); return /** @type {Promise<Puzzle<any>>} */ (puzzles.get(pid)); };
  /** Dibujo de un giro de la notación. @param {HTMLElement} el */
  async function pintarGiro(el) {
    if (el.dataset.pintado) return;
    el.dataset.pintado = '1';
    const g = el.dataset.giro || '', pid = el.dataset.puzzle || t.puzzle;
    const li = /** @type {HTMLElement} */ (el.closest('.tarjeta-giro'));
    try {
      const p = await puzzle(pid);
      if (!contenedor.isConnected) return;
      const datos = calcularGiro(p, g, base(p, pid === t.puzzle ? t.vista || '' : ''));
      if (!datos) { el.remove(); return; }
      const { largo, corto } = giroEnPalabras(p.id, g, datos);
      el.innerHTML = svgGiro(p, datos, { paleta: api.paleta ? api.paleta(p) : p.paleta });
      const svg = el.querySelector('svg');
      if (svg) svg.setAttribute('aria-hidden', 'true');
      el.setAttribute('aria-label', `${g}: ${largo}. Pulsa para ampliarlo.`);
      el.title = `${g}: ${largo}`;
      /** @type {HTMLElement} */ (li.querySelector('.giro-corto')).textContent = corto;
      el.dataset.explicacion = `${largo[0].toUpperCase()}${largo.slice(1)}.`;
    } catch {
      el.remove(); // sin dibujo, queda la letra del giro
    }
  }
  // Diagramas (sesión «diagramas de los algoritmos»): cada uno se calcula y se dibuja cuando se ve (los de las tablas
  // plegadas, al abrirlas); sin IntersectionObserver, todos al momento.
  /** @type {Map<string, Promise<ReturnType<typeof crearDiagramas>>>} */
  const diagramasPuzzle = new Map();
  /** @type {ReturnType<typeof crearDiagramasSquare1> | null} */
  let diagramasSq1 = null;
  /** @type {Map<string, { giro: number, dibujar: (giro: number) => void }>} */
  const diagramas = new Map();
  /** @param {HTMLElement} el */
  async function pintarDiagrama(el) {
    const clave = el.dataset.diagrama || '';
    const d = algs.get(clave);
    if (!d || el.dataset.pintado) return;
    el.dataset.pintado = '1';
    /** Sin diagrama (puzzle sin lista de pegatinas ni diagrama propio): queda el texto. */
    const quitar = () => { el.remove(); };
    try {
      const p = await puzzle(d.puzzle);
      if (p.id === 'square1') {
        // Square-1: diagrama propio (sus capas de piezas de 30° y 60°; diagrama-square1.js)
        if (!diagramasSq1) diagramasSq1 = crearDiagramasSquare1(p);
        const D1 = diagramasSq1;
        const datos = D1.calcular(d.a.alg);
        if (!datos || !datos.afectadas.length || !contenedor.isConnected) { quitar(); return; }
        const paleta = api.paleta ? api.paleta(p) : p.paleta;
        el.setAttribute('aria-label', `${datos.descripcion} Pulsa para ${el.getAttribute('aria-expanded') === 'true' ? 'reducirlo' : 'ampliarlo'}.`);
        el.title = datos.descripcion;
        el.innerHTML = svgDiagramaSquare1(D1, datos, { paleta });
        const svg = el.querySelector('svg');
        if (svg) svg.setAttribute('aria-hidden', 'true');
        return;
      }
      if (/** @type {{ shapeMod?: { conColores: boolean } }} */ (p).shapeMod?.conColores) {
        // shape mods con colores (Axis): los centros que giran sobre sí mismos (diagrama-shapemod.js)
        const datos = calcularShapeMod(p, d.a.alg, { inicio: d.a.inicio });
        if (!datos || !contenedor.isConnected) { quitar(); return; }
        el.setAttribute('aria-label', `${datos.descripcion} Pulsa para ${el.getAttribute('aria-expanded') === 'true' ? 'reducirlo' : 'ampliarlo'}.`);
        el.title = datos.descripcion;
        el.innerHTML = svgShapeMod(p, datos, { paleta: api.paleta ? api.paleta(p) : p.paleta });
        const svg = el.querySelector('svg');
        if (svg) svg.setAttribute('aria-hidden', 'true');
        return;
      }
      if (!diagramasPuzzle.has(d.puzzle)) diagramasPuzzle.set(d.puzzle, Promise.resolve().then(() => crearDiagramas(p)));
      const D = await diagramasPuzzle.get(d.puzzle);
      if (!D || !contenedor.isConnected) { quitar(); return; }
      const bloques = d.a.efecto.bloques;
      const vista = d.puzzle === t.puzzle ? t.vista || '' : '';
      const datos = D.calcular(d.a.alg, { base: base(p, vista), inicio: d.a.inicio, forzarRed: !!bloques, solo: d.a.diagrama });
      if (!datos.afectadas.length) { quitar(); return; }
      const dibujo = bloques && api.conBloqueos ? api.conBloqueos(p, bloques) : p;
      const paleta = api.paleta ? api.paleta(p) : p.paleta;
      const etiqueta = `${datos.descripcion} Pulsa para ${el.getAttribute('aria-expanded') === 'true' ? 'reducirlo' : 'ampliarlo'}.`;
      const estado = {
        giro: 0,
        /** @param {number} giro */
        dibujar(giro) { el.innerHTML = svgDiagrama(D, datos, { paleta, dibujo, giro }); const svg = el.querySelector('svg'); if (svg) svg.setAttribute('aria-hidden', 'true'); },
      };
      el.setAttribute('aria-label', etiqueta);
      el.title = datos.descripcion;
      estado.dibujar(0);
      diagramas.set(clave, estado);
      const li = el.closest('[data-alg]');
      const girar = li && /** @type {HTMLElement | null} */ (li.querySelector('.girar-diagrama'));
      if (girar && datos.vista === 'cenital') girar.hidden = false;
    } catch {
      quitar();
    }
  }
  /** @param {HTMLElement} el */
  const pintar = (el) => (el.dataset.giro ? pintarGiro(el) : pintarDiagrama(el));
  const observador = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) { observador?.unobserve(e.target); pintar(/** @type {HTMLElement} */ (e.target)); }
    }, { rootMargin: '200px 0px' })
    : null;
  /** @param {ParentNode} raiz */
  const observarDiagramas = (raiz) => raiz.querySelectorAll('.diagrama:not([data-pintado]), .dibujo-giro:not([data-pintado])').forEach((el) => {
    if (observador) observador.observe(el); else pintar(/** @type {HTMLElement} */ (el));
  });
  observarDiagramas(contenedor);
  diagramasCtc = observarDiagramas;
  contenedor.addEventListener('click', (ev) => {
    const objetivo = /** @type {HTMLElement} */ (ev.target);
    const giro = /** @type {HTMLElement | null} */ (objetivo.closest('.dibujo-giro'));
    if (giro) { if (giro.dataset.explicacion) ampliarGiro(giro, giro.dataset.giro || '', giro.dataset.explicacion); return; }
    const dg = /** @type {HTMLElement | null} */ (objetivo.closest('.diagrama'));
    if (dg) {
      const ampliar = dg.getAttribute('aria-expanded') !== 'true';
      dg.setAttribute('aria-expanded', String(ampliar));
      dg.className = ampliar ? DIAGRAMA_GRANDE : DIAGRAMA_PEQUENO;
      const l = dg.getAttribute('aria-label') || '';
      dg.setAttribute('aria-label', l.replace(/Pulsa para (ampliarlo|reducirlo)\.$/, `Pulsa para ${ampliar ? 'reducirlo' : 'ampliarlo'}.`));
      return;
    }
    const gb = /** @type {HTMLElement | null} */ (objetivo.closest('.girar-diagrama'));
    if (gb) {
      const e = diagramas.get(gb.dataset.girar || '');
      if (e) { e.giro = (e.giro + 1) % 60; e.dibujar(e.giro); }
    }
  });
  // «Ver en el puzzle»: el reproductor se monta la primera vez que se abre
  /** @type {Map<string, { parar: () => void }>} */
  const montados = new Map();
  contenedor.addEventListener('click', async (ev) => {
    const b = /** @type {HTMLElement} */ (ev.target).closest('button.ver');
    if (!b) return;
    const li = /** @type {HTMLElement} */ (b.closest('[data-alg]'));
    const clave = li.dataset.alg || '';
    const caja = /** @type {HTMLElement} */ (li.querySelector('.reproductor-tutorial'));
    const abrir = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(abrir));
    b.textContent = abrir ? 'Ocultar' : 'Ver en el puzzle';
    caja.hidden = !abrir;
    if (!abrir) { const m = montados.get(clave); if (m) m.parar(); return; }
    if (montados.has(clave)) return;
    const d = algs.get(clave);
    if (!d) return;
    caja.innerHTML = '<p class="m-0 text-sm text-tenue">Cargando el puzzle…</p>';
    try {
      const p = await puzzle(d.puzzle);
      const cat = /** @type {{ categoria?: string }} */ (p).categoria;
      const bloques = d.a.efecto.bloques;
      const herramienta = bloques ? '#/bandaged' : d.puzzle === t.puzzle && t.tipo === 'basico' ? t.herramienta : cat ? hashDe({ seccion: cat, puzzle: p.id }) : null;
      // los vendados: los estados son los del 3x3 y los dibuja el puzzle con esos bloques (las piezas unidas, como en
      // Bandaged Cubes)
      const dibujo = bloques && api.conBloqueos ? api.conBloqueos(p, bloques) : p;
      montados.set(clave, montarReproductor(caja, p, d.a, d.puzzle === t.puzzle ? t.vista || '' : '', herramienta, dibujo));
    } catch (err) {
      caja.innerHTML = `<p class="m-0 text-sm text-tenue">No se pudo cargar el puzzle: ${esc(/** @type {Error} */ (err).message)}</p>`;
    }
  });
  return `${t.nombre} · Tutoriales`;
}

export { TUTORIALES };
