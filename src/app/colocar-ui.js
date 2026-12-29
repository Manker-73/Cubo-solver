// @ts-check
// «Colocar piezas» (noche 14): editor en pantalla completa para introducir el estado de un puzzle
// físico colocando bloques y piezas en un puzzle vacío. La lógica está en src/core/colocar.js (la
// sesión); esto solo la dibuja y traduce toques en acciones.
//
// Distribución (pensada para una mano en el móvil): arriba la cabecera (título, lo que falta,
// 2D/3D, Cancelar), en medio el puzzle, y abajo, al alcance del pulgar, lo que se puede hacer con
// lo elegido (piezas que caben en el hueco, Girar, Siguiente posición, Quitar), la bandeja y la
// barra con Deshacer y «Aplicar y salir». En escritorio (≥ 900 px), el puzzle a la izquierda y el
// panel a la derecha.

import { crearModeloColocar, crearSesionColocar } from '../core/colocar.js';
import { crearVista3D } from './vista3d.js';
import { SEPARACION, crearControlSeparar } from './separar-ui.js';
import { BOTON, BOTON_PEQUENO, BOTON_PRINCIPAL, CONMUTADOR_BOTON, MENSAJE } from './clases.js';

// Clases de Tailwind (enteras; sesión «herramientas con el estilo nuevo»): botones de la bandeja y líneas del mensaje.
const PIEZA_BASE = 'pieza-boton inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-2 rounded-xl border border-linea bg-fondo px-2.5 text-sm font-medium text-tinta hover:border-borde aria-pressed:border-acento aria-pressed:[box-shadow:0_0_0_2px_var(--color-acento)]';
const PIEZA = {
  normal: PIEZA_BASE,
  bloque: `${PIEZA_BASE} bloque`,
  bloquePuesto: `${PIEZA_BASE} bloque puesta opacity-70`,
};
const PIEZA_NOTA = 'font-mono text-xs text-tenue';
/** @type {Record<string, string>} */
const LINEA = { error: 'error m-0 font-medium text-error', ok: 'ok m-0 font-medium', aviso: 'aviso m-0', info: 'info m-0' };

/** @import { Puzzle, EstadoPegatinas, Validacion, MapaPuntos, SesionColocar, ModeloColocar, Vista3D, ColorPaleta } from '../core/tipos.js' */

/**
 * @typedef {{
 *   puzzle: Puzzle<EstadoPegatinas> & { bloqueEnPosicion?: unknown },
 *   base: Puzzle<EstadoPegatinas>,
 *   bloques?: Array<{ nombre: string, pegatinas: number[] }>,
 *   rotaciones?: MapaPuntos[],
 *   validar: (estado: EstadoPegatinas) => Promise<Validacion>,
 *   alAplicar: (estado: EstadoPegatinas, v: Validacion) => void,
 *   alCerrar?: () => void,
 *   webgl: boolean,
 *   modo?: '2d' | '3d',
 *   alCambiarModo?: (modo: '2d' | '3d') => void,
 *   paleta?: ColorPaleta[],
 *   renombrar?: (texto: string) => string,
 *   inicial?: { estado: EstadoPegatinas, corregir: boolean, mira: number[] } | null,
 * }} OpcionesColocar
 *   inicial (modo guiado): las esquinas ya puestas y, de lo demás, lo que se ve; corregir: el usuario cambia lo que no coincida.
 *   paleta y renombrar (sesión «colores personalizados»): colores con los que se dibuja y nombres de
 *   color del usuario en los textos; solo presentación.
 * @typedef {{ tipo: 'hueco', h: number } | { tipo: 'grupo', g: number } | { tipo: 'bloque', b: number } | { tipo: 'pegatina', i: number } | null} Seleccion
 */

/** ¿Se pueden colocar piezas en este puzzle? @param {Puzzle<unknown> | null | undefined} p */
export function puedeColocar(p) {
  if (p && p.colocarPiezas && p.colocarPiezas.adaptador) return puedeColocar(p.colocarPiezas.adaptador);
  return !!(p && p.colocarPiezas && p.vista3D && Array.isArray(p.estadoResuelto()));
}

/** @param {string} s */
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

/**
 * Abre el editor en pantalla completa. Devuelve un objeto para los tests y las comprobaciones en
 * Chromium (las mismas acciones que los botones).
 * @param {Document} doc
 * @param {OpcionesColocar} op
 */
export function abrirColocar(doc, op) {
  const M = crearModeloColocar(op.base, { bloques: op.bloques, rotaciones: op.rotaciones });
  // nombres de color del usuario en los nombres de las piezas (el modelo no cambia)
  const R = op.renombrar || ((/** @type {string} */ t) => t);
  for (const x of [...M.piezas, ...M.grupos, ...M.bloques]) x.nombre = R(x.nombre);
  const S = crearSesionColocar(M);
  const p = op.puzzle;
  const paleta = op.paleta || p.paleta;
  const cpz = op.base.colocarPiezas;
  const miniatura = cpz && cpz.miniatura ? cpz.miniatura.bind(cpz) : null;
  // ---------- con piezas que no se ven (Puppet Cube V2; colocarPiezas.guiado) ----------
  // Primero las esquinas, hueco a hueco; con las ocho puestas se sabe qué queda a la vista, y se pregunta por esos colores. Lo que se
  // deduce se pone solo y lo demás se queda sin saber (−1): al resolver se pregunta cuando asoma.
  const G = cpz && cpz.guiado ? cpz.guiado : null;
  /** Colores dichos de pegatinas sueltas, y las que se han dado por no vistas. @type {Map<number, number>} */
  let dichas = new Map();
  /** @type {Set<number>} */
  let sinVer = new Set();
  /** Qué deshace cada «Deshacer»: un cambio de la sesión (null) o los colores que había. @type {Array<{ dichas: Map<number, number>, sinVer: Set<number> } | null>} */
  let pasos = [];
  /** Lo colocado más los colores dichos (sin una pegatina, para volver a elegirla). @param {number} [sin] */
  const estadoG = (sin = -1) => sin < 0 && sinCambios() ? /** @type {NonNullable<typeof op.inicial>} */ (op.inicial).estado : S.estado().map((c, i) => (c >= 0 ? c : i !== sin ? dichas.get(i) ?? -1 : -1));
  /** (corrigiendo) Los colores con los que se abrió: si no se cambia ninguno, vale el estado entero, también lo que no se ve. */
  let deInicio = '';
  const huellaDichas = () => [...S.estado(), '', ...S.estado().map((_, i) => dichas.get(i) ?? -1)].join();
  const sinCambios = () => !!op.inicial && op.inicial.corregir && deInicio !== '' && huellaDichas() === deInicio;
  /** Con las esquinas ya se puede empezar; true si aun así se quiere decir lo demás. */
  let quiereMas = false;
  const basta = () => esquinasPuestas() && !quiereMas && !!analizarG().basta;
  /** @type {{ clave: string, a: import('../core/tipos.js').AnalisisGuiado } | null} */
  let analisis = null;
  function analizarG() {
    const e = estadoG(), clave = e.join();
    if (!analisis || analisis.clave !== clave) analisis = { clave, a: /** @type {NonNullable<typeof G>} */ (G).analizar(e) };
    return analisis.a;
  }
  /** Pegatinas a la vista por las que falta preguntar. */
  const porPreguntar = () => analizarG().porDecir.filter((i) => !sinVer.has(i));
  const esquinasPuestas = () => { const f = M.piezas.filter((x) => x.pegatinas.length === 3 && !S.colocada(x.id)); return !f.length; };
  /** ¿Se puede aplicar? Todo colocado o, con el modo guiado, las esquinas y nada imposible. */
  const listo = () => (G ? esquinasPuestas() && analizarG().posibles > 0 : S.completo());
  const estadoFinal = () => (G ? analizarG().estado : S.estado());
  /** El hueco de esquina siguiente sin poner, o la pegatina siguiente por la que preguntar. */
  function siguienteG() {
    const h = M.piezas.find((x) => x.pegatinas.length === 3 && !S.colocada(x.id));
    if (h) { sel = { tipo: 'hueco', h: h.id }; verHueco(h.id); return; }
    const l = basta() ? [] : porPreguntar();
    sel = l.length ? { tipo: 'pegatina', i: l[0] } : null;
    if (l.length) verPegatina(l[0]);
  }
  /** @param {number} i @param {number | null} c null: no la veo */
  function decir(i, c) {
    pasos.push({ dichas: new Map(dichas), sinVer: new Set(sinVer) });
    quiereMas = true;
    if (c === null) { sinVer.add(i); dichas.delete(i); } else { dichas.set(i, c); sinVer.delete(i); }
    aviso = null;
    siguienteG();
    pintar();
    comprobar();
  }
  /** Gira la vista 3D hacia un hueco o una pegatina que quede detrás. @param {number[]} v */
  function mirarHacia(v) { if (v3d && modo === '3d') v3d.mirar(v, { ms: 350 }); }
  /** @param {number} h */
  function verHueco(h) { const q = ultimaVista && ultimaVista.geometria.pegatinas.find((x) => x.indice === M.pegatinasHueco(h)[0]); if (q && q.desplazar) mirarHacia(q.desplazar); }
  /** @param {number} i */
  function verPegatina(i) { const q = ultimaVista && ultimaVista.geometria.pegatinas.find((x) => x.indice === i); if (q) mirarHacia(q.normal.map((x) => x || 1)); }
  /** @type {'2d' | '3d'} */
  let modo = (op.modo === '3d' || (op.base.colocarPiezas && op.base.colocarPiezas.guiado)) && op.webgl ? '3d' : '2d';
  /** @type {Seleccion} */
  let sel = null;
  /** @type {{ estado: string, v: Validacion | null, pendiente: boolean }} */
  let validacion = { estado: '', v: null, pendiente: false };
  let versionValidacion = 0;
  /** @type {string | null} */
  let aviso = null;
  /** @type {'info' | 'error' | 'ok' | 'aviso'} */
  let tipoAviso = 'info';
  /** Última pieza suelta colocada o girada (hueco): la sospechosa si sobra un giro o un volteo. */
  let ultimaPieza = -1;
  const anterior = /** @type {HTMLElement | null} */ (doc.activeElement);

  const raiz = doc.createElement('div');
  raiz.className = 'colocar fixed inset-0 z-100 grid grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-fondo text-tinta';
  raiz.id = 'colocar';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-labelledby', 'colocar-titulo');
  raiz.innerHTML = `
    <header class="colocar-cab flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-linea bg-superficie px-4 py-2 max-[420px]:px-3 max-[420px]:py-1.5">
      <h2 class="m-0 min-w-0 flex-auto font-display text-lg font-bold tracking-tight focus:not-focus-visible:outline-none" id="colocar-titulo" tabindex="-1">Colocar piezas · ${esc(p.nombre)}</h2>
      <span class="colocar-faltan font-mono text-sm font-medium text-tenue" id="colocar-faltan" aria-live="polite"></span>
      <div class="conmutador inline-flex gap-1 rounded-xl border border-borde p-1" id="colocar-modo" role="group" aria-label="Puzzle en 2D o 3D">
        <button type="button" class="${CONMUTADOR_BOTON}" data-modo="2d" aria-pressed="false">2D</button><button type="button" class="${CONMUTADOR_BOTON}" data-modo="3d" aria-pressed="false">3D</button>
      </div>
      <button type="button" class="${BOTON}" id="colocar-cancelar">Cancelar</button>
    </header>
    <div class="colocar-cuerpo grid min-h-0 grid-rows-[minmax(160px,1fr)_minmax(0,46dvh)] overflow-hidden min-[900px]:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] min-[900px]:grid-rows-none [@media(min-width:600px)_and_(max-width:899px)_and_(orientation:landscape)]:grid-cols-[minmax(0,1fr)_minmax(320px,45%)] [@media(min-width:600px)_and_(max-width:899px)_and_(orientation:landscape)]:grid-rows-none">
      <div class="colocar-vistas flex min-h-0 flex-col px-4 pt-2 max-[420px]:px-3 max-[420px]:pt-1.5 min-[900px]:p-4">
        <div class="vista editable colocar-2d flex size-full min-h-0 flex-auto items-center justify-center rounded-2xl bg-lienzo p-1.5" id="colocar-2d"></div>
        <div class="vista vista-3d editable colocar-3d relative size-full min-h-0 flex-auto overflow-hidden rounded-2xl bg-lienzo" id="colocar-3d" hidden><span class="pista-3d pointer-events-none absolute bottom-2 left-2.5 text-xs text-tenue">Arrastra para girarlo · toca un hueco</span></div>
      </div>
      <div class="colocar-panel flex min-h-0 flex-col gap-2 overflow-hidden border-t border-linea bg-superficie px-4 py-2 max-[420px]:px-3 min-[900px]:border-t-0 min-[900px]:border-l min-[900px]:p-4 [@media(min-width:600px)_and_(max-width:899px)_and_(orientation:landscape)]:border-t-0 [@media(min-width:600px)_and_(max-width:899px)_and_(orientation:landscape)]:border-l">
        <p class="colocar-ayuda m-0 text-sm text-tinta" id="colocar-ayuda"></p>
        <div class="colocar-contexto" id="colocar-contexto"></div>
        <div class="mensaje" id="colocar-mensaje" role="status" hidden></div>
        <div class="colocar-bandeja min-h-0 flex-auto overflow-y-auto overscroll-contain" id="colocar-bandeja" aria-label="Bandeja: lo que queda por colocar"></div>
      </div>
    </div>
    <footer class="colocar-pie flex gap-2 border-t border-linea bg-superficie px-4 pt-2 pb-[calc(8px+env(safe-area-inset-bottom,0px))] max-[420px]:px-3">
      <button type="button" class="${BOTON_PEQUENO}" id="colocar-deshacer">Deshacer</button>
      <button type="button" class="${BOTON_PEQUENO}" id="colocar-vaciar">Vaciar</button>
      <button type="button" class="${BOTON_PRINCIPAL} ml-auto" id="colocar-aplicar" disabled>Aplicar y salir</button>
    </footer>`;
  doc.body.appendChild(raiz);
  doc.documentElement.classList.add('colocando');
  /** @param {string} id */
  const $ = (id) => /** @type {HTMLElement} */ (raiz.querySelector('#' + id));
  // pantalla completa de verdad si el navegador la da (si no, la capa fija ya ocupa la ventana)
  try {
    const r = /** @type {{ requestFullscreen?: () => Promise<void> }} */ (/** @type {unknown} */ (raiz)).requestFullscreen;
    if (r) r.call(raiz).catch(() => { /* sin permiso: se queda la capa fija */ });
  } catch { /* */ }

  // (en 2D no se ve la forma: con el modo guiado, solo 3D si la hay)
  if (G && op.webgl) $('colocar-modo').style.display = 'none';
  // (con el puzzle separado se ven y se tocan las piezas de dentro; con el cubo ya formado, junto, para compararlo con el de la mano)
  const cajaSeparar = doc.createElement('div');
  cajaSeparar.hidden = true;
  $('colocar-3d').after(cajaSeparar);
  const separar = G ? crearControlSeparar(doc, cajaSeparar, { valor: op.inicial ? 0 : SEPARACION, alCambiar: (valor, ms) => { if (v3d) v3d.separar(valor, { ms }); } }) : null;
  if (separar) cajaSeparar.classList.add('shrink-0');
  if (G) { const x = $('colocar-3d').querySelector('.pista-3d'); if (x) x.classList.add('max-[420px]:hidden'); }

  /** @type {ReturnType<typeof crearVista3D> | null} */
  let v3d = null;
  /** @type {Vista3D | null} */
  let ultimaVista = null;

  // ---------- acciones (las mismas desde la interfaz y desde los tests) ----------
  /** @param {() => unknown} f */
  function accion(f) {
    aviso = null;
    const antes = G ? S.estado().join() : '';
    try {
      f();
      if (sel && sel.tipo === 'hueco') { const c = S.colocada(sel.h); if (c && c.bloque < 0) ultimaPieza = sel.h; }
    } catch (err) {
      aviso = /** @type {Error} */ (err).message;
      tipoAviso = 'error';
    }
    if (G && S.estado().join() !== antes) {
      pasos.push(null);
      // lo colocado manda sobre los colores dichos
      S.estado().forEach((c, i) => { if (c >= 0) dichas.delete(i); });
      if (!sel || (sel.tipo === 'hueco' && !S.colocada(sel.h))) siguienteG();
    }
    const puestas = S.autoRellenar();
    if (puestas.length && !aviso) { aviso = puestas.length === 1 ? 'Se ha colocado sola una pieza que no tenía alternativa.' : `Se han colocado solas ${puestas.length} piezas que no tenían alternativa.`; tipoAviso = 'info'; }
    pintar();
    comprobar();
  }
  /** Toque en una pegatina (índice del estado). @param {number} i */
  function tocar(i) {
    const h = M.huecoDePegatina[i];
    if (h < 0) return;
    // (modo guiado) con las esquinas puestas, de lo que se ve se dice el color; lo demás se coloca como siempre
    if (G && esquinasPuestas() && !(sel && sel.tipo === 'grupo') && !S.colocada(h) && (analizarG().porDecir.includes(i) || dichas.has(i))) {
      sel = sel && sel.tipo === 'pegatina' && sel.i === i ? null : { tipo: 'pegatina', i };
      aviso = null;
      pintar();
      return;
    }
    if (sel && sel.tipo === 'bloque') {
      const b = sel.b;
      accion(() => { S.colocarBloque(b, h); sel = { tipo: 'hueco', h }; });
      return;
    }
    if (sel && sel.tipo === 'grupo' && !S.colocada(h)) {
      const g = sel.g;
      // (Time Machine, 12 sectores iguales de cada color: el grupo sigue elegido para tocar el hueco siguiente)
      const sigue = !!op.puzzle.colocarPiezas?.repetir && S.restantes(g) > 1;
      accion(() => { S.colocar(h, g); if (!sigue) sel = { tipo: 'hueco', h }; });
      return;
    }
    // volver a tocar el hueco elegido lo deja de elegir
    if (sel && sel.tipo === 'hueco' && sel.h === h) { sel = null; aviso = null; pintar(); return; }
    sel = { tipo: 'hueco', h };
    if (!S.colocada(h)) {
      const c = S.candidatos(h);
      // solo una pieza posible: se coloca sola
      if (c.length === 1) { const g = c[0].grupo; accion(() => S.colocar(h, g)); return; }
      if (!c.length) { aviso = huecoSinCandidatos(h); tipoAviso = 'info'; }
      else aviso = null;
    } else aviso = null;
    pintar();
  }
  /** @param {number} h */
  function huecoSinCandidatos(h) {
    const quedanBloques = M.bloques.some((b) => S.colocacionBloque(b.id) < 0 && b.colocaciones.some((c) => c.huecos.includes(h)));
    return quedanBloques ? 'En este hueco no cabe ninguna pieza suelta de las que quedan: es para un bloque. Elige el bloque en la bandeja y vuelve a tocar.' : 'No queda ninguna pieza que quepa en este hueco.';
  }
  /** Elegir un grupo de la bandeja (o, con un hueco vacío elegido, colocarlo ahí). @param {number} g */
  function elegirGrupo(g) {
    if (sel && sel.tipo === 'hueco' && !S.colocada(sel.h)) {
      const h = sel.h;
      accion(() => S.colocar(h, g));
      return;
    }
    sel = sel && sel.tipo === 'grupo' && sel.g === g ? null : { tipo: 'grupo', g };
    aviso = sel ? `Toca un hueco para colocar la ${M.grupos[g].nombre}.` : null;
    tipoAviso = 'info';
    pintar();
  }
  /** @param {number} b */
  function elegirBloque(b) {
    if (S.colocacionBloque(b) >= 0) {
      const h = M.bloques[b].colocaciones[S.colocacionBloque(b)].huecos[0];
      sel = { tipo: 'hueco', h };
      aviso = null;
    } else if (sel && sel.tipo === 'hueco' && !S.colocada(sel.h) && M.bloques[b].colocaciones.some((c, ci) => c.huecos.includes(/** @type {{ h: number }} */ (sel).h) && S.posicionesBloque(b) > 0 && ci >= 0)) {
      // hay un hueco vacío elegido: el bloque va ahí si cabe; si no, queda elegido para tocar otro
      const h = sel.h;
      try { accion(() => { S.colocarBloque(b, h); sel = { tipo: 'hueco', h }; }); } catch { /* accion ya lo dice */ }
      if (S.colocacionBloque(b) < 0) { sel = { tipo: 'bloque', b }; tipoAviso = 'error'; pintar(); }
      return;
    } else {
      sel = sel && sel.tipo === 'bloque' && sel.b === b ? null : { tipo: 'bloque', b };
      aviso = sel ? `Toca uno de los huecos que ocupará el bloque ${M.bloques[b].nombre}.` : null;
      tipoAviso = 'info';
    }
    pintar();
  }
  function girar() { if (sel && sel.tipo === 'hueco') { const h = sel.h; accion(() => { if (!S.girar(h)) throw new Error('No hay otra orientación posible aquí.'); }); } }
  function siguiente() {
    if (!sel || sel.tipo !== 'hueco') return;
    const c = S.colocada(sel.h);
    if (!c || c.bloque < 0) return;
    const b = c.bloque;
    accion(() => {
      if (!S.siguientePosicion(b)) throw new Error('El bloque no cabe en ninguna otra posición libre.');
      sel = { tipo: 'hueco', h: M.bloques[b].colocaciones[S.colocacionBloque(b)].huecos[0] };
    });
  }
  function quitar() { if (sel && sel.tipo === 'hueco') { const h = sel.h; accion(() => S.quitar(h)); } }
  function deshacer() {
    if (!G) { deshacerSesion(); return; }
    const x = pasos.pop();
    if (x === undefined) return;
    if (x) { ({ dichas, sinVer } = x); aviso = null; siguienteG(); pintar(); comprobar(); return; }
    const n = pasos.length;
    sel = null;
    deshacerSesion();
    pasos.length = n;
    pintar();
  }
  function deshacerSesion() { accion(() => { if (!S.deshacer()) throw new Error('No hay nada que deshacer.'); }); }
  function vaciar() {
    // (con las esquinas ya puestas desde la solución, solo los colores)
    if (G && op.inicial) { pasos.push({ dichas: new Map(dichas), sinVer: new Set(sinVer) }); dichas = new Map(); sinVer = new Set(); aviso = null; siguienteG(); pintar(); comprobar(); return; }
    quiereMas = false;
    sel = null; dichas = new Map(); sinVer = new Set(); accion(() => S.vaciar());
    if (G) { pasos = []; empezarG(); }
  }
  /** Pone la pieza de referencia (o todas las esquinas y lo que se ve de `inicial`) y elige el primer hueco. */
  function empezarG() {
    if (op.inicial) {
      const e = op.inicial.estado, solo = e.map(() => -1);
      for (const x of M.piezas) {
        if (x.pegatinas.length !== 3) continue;
        const suyos = x.pegatinas.map((i) => e[i]), clave = suyos.slice().sort().join();
        S.colocar(x.id, M.grupos.findIndex((g) => g.colores.slice().sort().join() === clave));
        for (let v = 0; v < 3 && x.pegatinas.some((i) => S.estado()[i] !== e[i]); v++) S.girar(x.id);
        x.pegatinas.forEach((i) => { solo[i] = e[i]; });
      }
      for (const i of /** @type {NonNullable<typeof G>} */ (G).analizar(solo).porDecir) if (e[i] >= 0) dichas.set(i, e[i]);
      deInicio = huellaDichas();
      pasos = [];
      siguienteG();
      pintar();
      if (!sel) mirarHacia(op.inicial.mira);
      comprobar();
      return;
    }
    const h = M.huecoDePegatina[/** @type {NonNullable<typeof G>} */ (G).primera[0]];
    S.colocar(h, M.piezas[h].grupo);
    pasos = [];
    siguienteG();
    pintar();
  }

  // ---------- validación en vivo ----------
  function comprobar() {
    const ver = ++versionValidacion;
    if (!listo()) { validacion = { estado: '', v: null, pendiente: false }; pintarEstado(); return; }
    const e = estadoFinal();
    validacion = { estado: JSON.stringify(e), v: null, pendiente: true };
    pintarEstado();
    op.validar(e).then((v) => {
      if (ver !== versionValidacion) return;
      validacion = { estado: validacion.estado, v, pendiente: false };
      pintarEstado();
    }, (err) => {
      if (ver !== versionValidacion) return;
      validacion = { estado: validacion.estado, v: { valido: false, resultado: 'sin-comprobar', errores: [], avisos: [`No se pudo comprobar: ${err.message}`] }, pendiente: false };
      pintarEstado();
    });
  }
  /** Resultado de la validación: 'valido', 'imposible' o 'sin-comprobar' (o '' si no está todo). */
  function resultado() {
    const v = validacion.v;
    if (!v) return '';
    return v.resultado || (v.valido ? 'valido' : 'imposible');
  }

  // ---------- dibujo ----------
  function pintar() {
    pintarVista();
    pintarContexto();
    pintarBandeja();
    pintarEstado();
    $('colocar-deshacer').toggleAttribute('disabled', G ? !pasos.length : !S.puedeDeshacer());
    for (const b of raiz.querySelectorAll('#colocar-modo button')) {
      const bt = /** @type {HTMLButtonElement} */ (b);
      bt.setAttribute('aria-pressed', String(bt.dataset.modo === modo));
      if (bt.dataset.modo === '3d') bt.disabled = !op.webgl;
    }
  }
  /** Pegatinas a resaltar: las del hueco elegido (o del bloque entero). */
  function resaltadas() {
    if (sel && sel.tipo === 'pegatina') return [sel.i];
    if (!sel || sel.tipo !== 'hueco') return null;
    const c = S.colocada(sel.h);
    if (c && c.bloque >= 0) {
      const ci = S.colocacionBloque(c.bloque);
      return M.bloques[c.bloque].colocaciones[ci].huecos.flatMap((h) => M.pegatinasHueco(h));
    }
    return M.pegatinasHueco(sel.h);
  }
  function pintarVista() {
    const colores = G ? analizarG().estado : S.colores();
    const enB = S.bloqueEnPosicion();
    const res = resaltadas();
    const c2 = $('colocar-2d'), c3 = $('colocar-3d');
    if (modo === '3d' && op.webgl) {
      if (!v3d) {
        v3d = crearVista3D(c3, { paleta, alTocar: (/** @type {{ indice: number | null }} */ peg) => { if (peg.indice != null) tocar(peg.indice); } });
        if (!v3d) { modo = '2d'; op.webgl = false; }
      }
    }
    cajaSeparar.hidden = !separar || modo !== '3d' || !v3d;
    if (modo === '3d' && v3d) {
      c2.hidden = true; c3.hidden = false;
      const vista = p.bloqueEnPosicion
        ? /** @type {(e: EstadoPegatinas, o: { bloqueEnPosicion: Int16Array }) => Vista3D} */ (/** @type {unknown} */ (p.vista3D))(colores, { bloqueEnPosicion: enB })
        : /** @type {(e: EstadoPegatinas) => Vista3D} */ (p.vista3D)(colores);
      const primera = !ultimaVista;
      ultimaVista = vista;
      v3d.mostrar(vista);
      if (primera && separar) v3d.separar(separar.valor);
      if (res) {
        const set = new Set(res);
        v3d.resaltar(vista.geometria.pegatinas.map((q, k) => (q.indice != null && set.has(q.indice) ? k : -1)).filter((k) => k >= 0), G && res.every((i) => colores[i] < 0) ? 'marca' : 'brillo');
      } else v3d.resaltar(null);
      return;
    }
    c3.hidden = true; c2.hidden = false;
    c2.innerHTML = p.renderizar(colores, { editable: true, colores, bloqueEnPosicion: enB, paleta });
    const svg = c2.querySelector('svg');
    if (svg) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'Puzzle: toca un hueco (gris) para colocar una pieza');
      // cada pegatina se puede tocar (huecos y piezas colocadas)
      for (const el of svg.querySelectorAll('[data-i]')) el.classList.add('pegatina');
      if (res) {
        svg.classList.add('con-resalte');
        for (const i of res) { const el = svg.querySelector(`[data-i="${i}"]`); if (el) el.classList.add('resaltada'); }
      }
    }
  }
  /** Muestra de colores de una pieza o grupo. @param {number[]} colores */
  const muestra = (colores) => (miniatura
    // shape mods (noche 16): la forma de la pieza en lugar de sus colores
    ? `<span class="muestra-pieza forma inline-flex [&_svg]:block [&_svg]:size-10" aria-hidden="true">${miniatura(colores, { paleta })}</span>`
    : `<span class="muestra-pieza inline-flex gap-0.5" aria-hidden="true">${colores.map((c) => `<i class="inline-block size-4 rounded-[3px] border border-black/45" style="background:${paleta[c] ? paleta[c].hex : '#888'}"></i>`).join('')}</span>`);

  /**
   * Con la lista de piezas de un hueco vacío (12 aristas, 30 en el Megaminx), lo que se desplaza es la lista; en pantallas
   * pequeñas la bandeja, que enseña esas mismas piezas, le deja su sitio.
   * @param {boolean} si
   */
  function contextoConLista(si) {
    $('colocar-contexto').className = si ? 'colocar-contexto min-h-0 flex-auto overflow-y-auto overscroll-contain min-[900px]:flex-initial' : 'colocar-contexto shrink-0';
    $('colocar-bandeja').classList.toggle('max-[899px]:hidden', si);
  }

  /** Modo guiado: lo que hay que decir de una pegatina que se ve, o qué falta. Devuelve si ya lo ha dicho todo. @param {HTMLElement} cont @param {HTMLElement} ayuda */
  function pintarGuia(cont, ayuda) {
    const g = /** @type {NonNullable<typeof G>} */ (G);
    if (sel && sel.tipo === 'pegatina') {
      // (corrigiendo, lo demás puede estar aún mal: se ofrecen todos)
      const i = sel.i, colores = op.inicial && op.inicial.corregir ? paleta.map((_, c) => c) : (g.analizar(estadoG(i)).colores || [])[i] || [];
      ayuda.textContent = R(`¿De qué color es ${g.lugar(i)}? Es la marcada.`);
      const fila = doc.createElement('div');
      fila.className = 'colocar-colores flex flex-wrap gap-2';
      fila.setAttribute('role', 'group');
      fila.setAttribute('aria-label', 'Color de la pegatina marcada');
      for (const c of colores) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = PIEZA.normal;
        b.dataset.color = String(c);
        b.setAttribute('aria-pressed', String(dichas.get(i) === c));
        b.innerHTML = `<i class="inline-block size-5 rounded-[3px] border border-black/45" style="background:${paleta[c].hex}" aria-hidden="true"></i><span>${esc(R(paleta[c].nombre))}</span>`;
        b.addEventListener('click', () => decir(i, c));
        fila.appendChild(b);
      }
      const nada = doc.createElement('button');
      nada.type = 'button';
      nada.className = BOTON;
      nada.id = 'colocar-no-veo';
      nada.textContent = 'No lo veo';
      nada.addEventListener('click', () => decir(i, null));
      fila.appendChild(nada);
      cont.appendChild(fila);
      return true;
    }
    if (sel) return false;
    const a = esquinasPuestas() ? analizarG() : null;
    if (!a || a.errores.length) return false;
    if (basta()) {
      ayuda.textContent = 'Con las esquinas basta para la primera fase. Las aristas y los centros se piden después, con el cubo ya formado, que es cuando mejor se ven.';
      const b = doc.createElement('button');
      b.type = 'button'; b.className = BOTON; b.id = 'colocar-mas'; b.textContent = 'Ponerlos ya';
      b.addEventListener('click', () => { quiereMas = true; siguienteG(); pintar(); });
      cont.appendChild(b);
      return true;
    }
    if (op.inicial && op.inicial.corregir) { ayuda.textContent = 'Toca cada pegatina que no sea como en tu cubo y di su color. Las esquinas ya están.'; return true; }
    ayuda.textContent = a.posibles === 1 ? 'Ya se sabe dónde está cada pieza.' : porPreguntar().length ? 'Toca una pegatina gris que se vea en tu cubo y di su color.' : 'Lo que queda en gris no se ve en tu cubo. Si sabes alguna, tócala; si no, déjala así.';
    return true;
  }

  function pintarContexto() {
    const cont = $('colocar-contexto');
    const ayuda = $('colocar-ayuda');
    cont.innerHTML = '';
    contextoConLista(false);
    if (G && pintarGuia(cont, ayuda)) return;
    if (!sel) {
      ayuda.textContent = M.bloques.some((b) => S.colocacionBloque(b.id) < 0)
        ? 'Empieza por los bloques: elige uno en la bandeja y toca un hueco que vaya a ocupar. Luego, las piezas sueltas: toca un hueco gris y elige la pieza.'
        : 'Toca un hueco gris del puzzle y elige qué pieza va ahí (o elige primero la pieza en la bandeja).';
      return;
    }
    if (sel.tipo === 'pegatina') return;
    if (sel.tipo === 'grupo' || sel.tipo === 'bloque') {
      ayuda.textContent = sel.tipo === 'grupo' ? `Toca un hueco para la ${M.grupos[sel.g].nombre}.` : `Toca un hueco para el bloque ${M.bloques[sel.b].nombre}.`;
      return;
    }
    const h = sel.h;
    const c = S.colocada(h);
    if (!c) {
      const cand = S.candidatos(h);
      ayuda.textContent = cand.length ? `Hueco de ${M.tipos[M.tipoHueco(h)].singular}: ¿qué pieza va aquí?` : huecoSinCandidatos(h);
      const lista = doc.createElement('div');
      lista.className = 'colocar-candidatos flex flex-wrap gap-2';
      lista.setAttribute('role', 'group');
      lista.setAttribute('aria-label', 'Piezas que caben en este hueco');
      for (const k of cand) {
        const g = M.grupos[k.grupo];
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = PIEZA.normal;
        b.dataset.grupo = String(g.id);
        b.innerHTML = `${muestra(g.colores)}<span>${esc(g.nombre)}</span>${k.restantes > 1 ? `<small class="${PIEZA_NOTA}">×${k.restantes}</small>` : ''}`;
        b.addEventListener('click', () => { const hh = h; accion(() => S.colocar(hh, g.id)); });
        lista.appendChild(b);
      }
      cont.appendChild(lista);
      contextoConLista(cand.length > 0);
      return;
    }
    const pz = M.piezas[c.pieza];
    const enBloque = c.bloque >= 0;
    ayuda.textContent = enBloque ? `Bloque ${M.bloques[c.bloque].nombre}` : `${pz.nombre[0].toUpperCase()}${pz.nombre.slice(1)}`;
    const fila = doc.createElement('div');
    fila.className = 'colocar-botones flex flex-wrap gap-2';
    /** @param {string} id @param {string} texto @param {boolean} activo @param {() => void} f @param {string} [titulo] */
    const boton = (id, texto, activo, f, titulo) => {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = BOTON;
      b.id = id;
      b.textContent = texto;
      if (titulo) b.title = titulo;
      b.disabled = !activo;
      b.addEventListener('click', f);
      fila.appendChild(b);
    };
    const n = S.disposiciones(h);
    if (G) boton('colocar-otra', 'Siguiente →', !esquinasPuestas() || basta() || porPreguntar().length > 0, () => { aviso = null; siguienteG(); pintar(); }, 'Pasar a lo siguiente que falta');
    boton('colocar-girar', 'Girar', n > 1, girar, enBloque ? 'Otra orientación del bloque que pasa por este hueco' : 'Otra orientación de la pieza');
    if (enBloque) boton('colocar-siguiente', 'Siguiente posición', S.posicionesBloque(c.bloque) > 1, siguiente, 'Otra posición en la que cabe el bloque entero');
    // una pieza fija sin alternativa (centro del 3x3) volvería sola a su sitio: no se quita
    const fijaSola = !enBloque && M.tipos[pz.tipo].fija && n <= 1;
    boton('colocar-quitar', enBloque ? 'Quitar bloque' : 'Quitar', !fijaSola, quitar, fijaSola ? 'Esta pieza solo puede ir aquí' : 'Devolverlo a la bandeja');
    cont.appendChild(fila);
  }

  function pintarBandeja() {
    const cont = $('colocar-bandeja');
    cont.innerHTML = '';
    /** @param {string} titulo */
    const seccion = (titulo) => {
      const s = doc.createElement('section');
      s.className = 'bandeja-seccion';
      const h = doc.createElement('h3');
      h.className = 'my-1.5 text-xs font-semibold tracking-wide text-tenue uppercase';
      h.textContent = titulo;
      s.appendChild(h);
      const l = doc.createElement('div');
      l.className = 'bandeja-lista flex flex-wrap gap-2';
      s.appendChild(l);
      cont.appendChild(s);
      return l;
    };
    // (con todos los bloques colocados la sección se oculta: se eligen tocándolos en el puzzle)
    if (M.bloques.some((b) => S.colocacionBloque(b.id) < 0)) {
      const l = seccion(`Bloques (${M.bloques.filter((b) => S.colocacionBloque(b.id) < 0).length} por colocar)`);
      for (const bq of M.bloques) {
        const puesto = S.colocacionBloque(bq.id) >= 0;
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = puesto ? PIEZA.bloquePuesto : PIEZA.bloque;
        b.dataset.bloque = String(bq.id);
        b.setAttribute('aria-pressed', String(!!sel && sel.tipo === 'bloque' && sel.b === bq.id));
        b.innerHTML = `${muestra(bq.piezas.flatMap((k) => M.piezas[k].colores).filter((x, i, a) => a.indexOf(x) === i))}<span>${esc(bq.nombre)}</span><small class="${PIEZA_NOTA}">${puesto ? '✓ colocado' : `${bq.piezas.length} piezas`}</small>`;
        b.addEventListener('click', () => elegirBloque(bq.id));
        l.appendChild(b);
      }
    }
    // (modo guiado) las que ya se sabe dónde están por los colores dichos no hay que colocarlas
    const sabidas = new Set();
    if (G) { const e = analizarG().estado; for (const x of M.piezas) { const c = x.pegatinas.map((i) => e[i]); if (c.every((y) => y >= 0)) sabidas.add(c.slice().sort().join()); } }
    for (const t of M.tipos) {
      const gs = M.grupos.filter((g) => g.tipo === t.id && !sabidas.has(g.colores.slice().sort().join()));
      if (!gs.length) continue;
      const quedan = gs.reduce((a, g) => a + S.restantes(g.id), 0);
      if (!quedan) continue;
      const l = seccion(`${t.nombre} (${quedan} por colocar)`);
      for (const g of gs) {
        const r = S.restantes(g.id);
        if (!r) continue;
        const b = doc.createElement('button');
        b.type = 'button';
        b.className = PIEZA.normal;
        b.dataset.grupo = String(g.id);
        b.setAttribute('aria-pressed', String(!!sel && sel.tipo === 'grupo' && sel.g === g.id));
        b.setAttribute('aria-label', `${g.nombre}${r > 1 ? `, quedan ${r}` : ''}`);
        b.innerHTML = `${muestra(g.colores)}${r > 1 ? `<small class="${PIEZA_NOTA}">×${r}</small>` : ''}`;
        b.title = g.nombre;
        b.addEventListener('click', () => elegirGrupo(g.id));
        l.appendChild(b);
      }
    }
    if (!cont.children.length) {
      const pTodo = doc.createElement('p');
      pTodo.className = 'colocar-ayuda m-0 text-sm text-tinta';
      pTodo.textContent = 'La bandeja está vacía: todo está colocado.';
      cont.appendChild(pTodo);
    }
  }

  function faltanG() {
    const n = M.piezas.filter((x) => x.pegatinas.length === 3 && !S.colocada(x.id)).length;
    if (n) return `${n === 1 ? 'Falta 1 esquina' : `Faltan ${n} esquinas`}`;
    if (basta()) return 'Listo';
    const c = porPreguntar().length;
    return c ? `${c === 1 ? 'Falta 1 color' : `Faltan ${c} colores`} a la vista` : 'Listo';
  }
  function pintarEstado() {
    const f = S.faltan();
    const partes = [];
    if (f.bloques) partes.push(`${f.bloques} bloque${f.bloques === 1 ? '' : 's'}`);
    if (f.piezas) partes.push(`${f.piezas} pieza${f.piezas === 1 ? '' : 's'}`);
    if (G) $('colocar-faltan').textContent = faltanG();
    else $('colocar-faltan').textContent = partes.length ? `Faltan ${partes.join(' y ')}` : 'Todo colocado';
    const m = $('colocar-mensaje');
    /** @type {Array<{ tipo: string, texto: string }>} */
    const lineas = [];
    if (aviso) lineas.push({ tipo: tipoAviso, texto: aviso });
    const r = resultado();
    if (G) {
      const a = analizarG();
      for (const e of a.errores) lineas.push({ tipo: 'error', texto: e });
      if (listo() && r === 'valido' && basta()) lineas.push({ tipo: 'ok', texto: 'Las esquinas están bien. Pulsa «Aplicar y salir» y luego «Resolver».' });
      else if (listo() && r === 'valido' && a.posibles > 1) {
        const n = porPreguntar().length;
        lineas.push({ tipo: n ? 'info' : 'ok', texto: `Con lo que has puesto, tu cubo puede estar de ${a.posibles.toLocaleString('es-ES')} maneras. ${n ? 'Di también los colores que se ven y quedarán menos.' : 'Pulsa «Aplicar y salir» y sigue la solución: donde asome lo que falta, te preguntará.'}` });
      }
    }
    if (listo() && !(G && r === 'valido' && analizarG().posibles > 1)) {
      if (validacion.pendiente) lineas.push({ tipo: 'info', texto: 'Comprobando si este estado es posible…' });
      else if (r === 'valido') lineas.push({ tipo: 'ok', texto: op.inicial ? 'Encaja. Pulsa «Aplicar y salir» y la solución seguirá desde aquí.' : 'Estado válido: se puede llegar a él desde el puzzle resuelto. Pulsa «Aplicar y salir» y luego «Resolver».' });
      else if (r === 'imposible') {
        lineas.push({ tipo: 'error', texto: 'Este estado no es posible:' });
        const errores = (validacion.v && validacion.v.errores) || [];
        for (const e of errores) lineas.push({ tipo: 'error', texto: e });
        // un giro o un volteo de más no tiene una única pieza culpable: se señala la última tocada
        const c = ultimaPieza >= 0 ? S.colocada(ultimaPieza) : null;
        if (c && c.bloque < 0 && errores.some((e) => /girad|voltead|orientaci/i.test(e))) lineas.push({ tipo: 'error', texto: `Revisa la orientación de la última pieza que has colocado o girado (la ${M.piezas[c.pieza].nombre}), o la de cualquier otra del mismo tipo: con Girar se arregla.` });
      } else if (r === 'sin-comprobar') {
        lineas.push({ tipo: 'aviso', texto: 'Sin comprobar:' });
        for (const e of (validacion.v && validacion.v.avisos) || []) lineas.push({ tipo: 'aviso', texto: e });
      }
    }
    m.hidden = !lineas.length;
    m.className = MENSAJE[lineas.some((l) => l.tipo === 'error') ? 'error' : lineas.some((l) => l.tipo === 'aviso') ? 'aviso' : lineas.some((l) => l.tipo === 'ok') ? 'ok' : 'info'] + ' colocar-mensaje flex flex-col gap-0.5';
    m.dataset.resultado = listo() && !validacion.pendiente ? r : '';
    m.innerHTML = lineas.map((l) => `<p class="${LINEA[l.tipo] || LINEA.info}">${esc(R(l.texto))}</p>`).join('');
    const aplicar = /** @type {HTMLButtonElement} */ ($('colocar-aplicar'));
    aplicar.disabled = !listo() || validacion.pendiente || !r || r === 'imposible';
  }

  // ---------- eventos ----------
  $('colocar-2d').addEventListener('click', (ev) => {
    const t = /** @type {Element} */ (ev.target).closest('[data-i]');
    if (t) tocar(parseInt(/** @type {string} */ (t.getAttribute('data-i')), 10));
  });
  $('colocar-cancelar').addEventListener('click', () => cerrar());
  $('colocar-deshacer').addEventListener('click', deshacer);
  $('colocar-vaciar').addEventListener('click', vaciar);
  $('colocar-aplicar').addEventListener('click', aplicar);
  $('colocar-modo').addEventListener('click', (ev) => {
    const b = /** @type {Element} */ (ev.target).closest('button[data-modo]');
    if (!b) return;
    const m = /** @type {HTMLButtonElement} */ (b).dataset.modo === '3d' ? '3d' : '2d';
    if (m === modo) return;
    modo = m;
    if (op.alCambiarModo) op.alCambiarModo(modo);
    pintar();
  });
  /** @param {KeyboardEvent} ev */
  const teclas = (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); cerrar(); }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); ev.stopPropagation(); deshacer(); }
    if (ev.key === 'Tab') {
      // el foco no sale del editor
      const focos = /** @type {HTMLElement[]} */ ([...raiz.querySelectorAll('button:not([disabled]), [tabindex="0"]')]).filter((e) => !e.closest('[hidden]'));
      if (!focos.length) return;
      const i = focos.indexOf(/** @type {HTMLElement} */ (doc.activeElement));
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); focos[focos.length - 1].focus(); } else if (!ev.shiftKey && i === focos.length - 1) { ev.preventDefault(); focos[0].focus(); }
    }
  };
  doc.addEventListener('keydown', teclas, true);

  let abierto = true;
  function aplicar() {
    const r = resultado();
    if (!listo() || !validacion.v || r === 'imposible' || !r) return;
    const v = validacion.v;
    const estado = v.estado || estadoFinal();
    cerrar(true);
    op.alAplicar(estado, v);
  }
  /** @param {boolean} [aplicado] */
  function cerrar(aplicado = false) {
    if (!abierto) return;
    abierto = false;
    versionValidacion++;
    doc.removeEventListener('keydown', teclas, true);
    if (v3d) v3d.destruir();
    raiz.remove();
    doc.documentElement.classList.remove('colocando');
    try { if (doc.fullscreenElement && doc.exitFullscreen) doc.exitFullscreen().catch(() => { /* */ }); } catch { /* */ }
    if (!aplicado && op.alCerrar) op.alCerrar();
    if (anterior && anterior.isConnected) anterior.focus({ preventScroll: true });
  }

  pintar();
  accion(() => { /* colocar solas las piezas fijas (centros del 3x3…) */ });
  if (G) { empezarG(); if (!op.inicial) { aviso = G.instrucciones; tipoAviso = 'info'; } pintarEstado(); }
  /** @type {HTMLElement} */ ($('colocar-titulo')).focus({ preventScroll: true });

  return {
    sesion: S,
    modelo: /** @type {ModeloColocar} */ (M),
    raiz,
    tocar,
    elegirGrupo,
    elegirBloque,
    girar,
    siguiente,
    quitar,
    deshacer,
    aplicar,
    cerrar: () => cerrar(),
    abierto: () => abierto,
    /** Resultado de la validación ('' mientras falte algo o se esté comprobando). */
    resultado: () => (validacion.pendiente ? '' : resultado()),
    seleccion: () => sel,
    ultimaVista: () => ultimaVista,
    /** Modo guiado (null si el puzzle no lo tiene). */
    guiado: G && { decir, porPreguntar, siguiente: () => { siguienteG(); pintar(); }, analisis: analizarG, estado: estadoFinal, separar },
    /** @param {number} h */
    elegirHueco: (h) => tocar(M.pegatinasHueco(h)[0]),
  };
}

/** @typedef {ReturnType<typeof abrirColocar>} EditorColocar */
/** @typedef {SesionColocar} _Sesion */
