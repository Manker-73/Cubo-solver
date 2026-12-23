// @ts-check
// Panel «Colores» de un puzzle (sesión «colores personalizados»): cambiar el color y el nombre de
// cada cara, solo para verlo y nombrarlo como el puzzle físico. Se abre como una hoja desde abajo
// (en el móvil, en la zona del pulgar), con objetivos de 44 px. Cada cambio se guarda al momento
// (colores.js) y se aplica (alCambiar); el aviso de colores iguales o casi iguales sale al elegir.

import { leerAjustes, guardarAjustes, borrarAjustes, paletaEfectiva, parecidosA, SUGERIDOS, NOMBRE_VALIDO } from './colores.js';
import { BOTON, BOTON_ICONO, BOTON_PRINCIPAL } from './clases.js';

// Clases de Tailwind (enteras; sesión «herramientas con el estilo nuevo»): la fila abierta y su muestra, resaltadas.
const FILA = {
  cerrada: 'color-fila border-b border-linea px-1 py-2 last:border-b-0',
  abierta: 'color-fila abierta border-b border-linea px-1 py-2 last:border-b-0',
};
const MUESTRA = {
  cerrada: 'color-muestra size-13 min-w-13 cursor-pointer rounded-xl border-2 border-linea [box-shadow:inset_0_0_0_1px_rgb(0_0_0/0.25)]',
  abierta: 'color-muestra size-13 min-w-13 cursor-pointer rounded-xl border-2 border-acento [box-shadow:inset_0_0_0_1px_rgb(0_0_0/0.25)]',
};
const AVISO_COLOR = 'color-aviso rounded-xl border border-error bg-error-suave px-2.5 py-2 text-sm text-tinta';

/**
 * @import { ColorPaleta } from '../core/tipos.js'
 * @import { AjusteColor } from './colores.js'
 * @typedef {{ id: string, nombre: string, paleta: ColorPaleta[], alCambiar: () => void, alCerrar?: () => void }} OpcionesPanelColores
 */

/** @param {string} s */
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));
/** @param {string} s */
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Abre el panel. Devuelve un objeto con las mismas acciones que los botones (tests y Chromium).
 * @param {Document} doc @param {OpcionesPanelColores} op
 */
export function abrirColores(doc, op) {
  const base = op.paleta;
  const unColor = base.length === 1; // shape mods: el color del material
  /** @type {AjusteColor[]} */
  let ajustes = (() => { const a = leerAjustes(op.id); return base.map((_, i) => (a && a.colores[i] ? { ...a.colores[i] } : null)); })();
  let abierto = -1; // fila con los colores a la vista
  /** @type {Map<number, string>} */
  const avisos = new Map(); // fila → aviso de colores parecidos (al elegir)
  let sinGuardar = false;
  const anterior = /** @type {HTMLElement | null} */ (doc.activeElement);

  const fondo = doc.createElement('div');
  fondo.className = 'hoja-fondo fixed inset-0 z-110 flex items-end justify-center bg-ink-950/60';
  const raiz = doc.createElement('div');
  raiz.className = 'hoja-colores flex max-h-[88dvh] w-full max-w-140 flex-col overflow-hidden rounded-t-3xl border border-b-0 border-linea bg-superficie pb-[env(safe-area-inset-bottom,0px)] text-tinta';
  raiz.id = 'hoja-colores';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-labelledby', 'colores-titulo');
  fondo.appendChild(raiz);

  const efectiva = () => paletaEfectiva(base, { v: 1, colores: ajustes });

  function guardar() {
    sinGuardar = !guardarAjustes(op.id, base, ajustes);
    op.alCambiar();
  }

  /** «Blanco» o «Blanco (estándar: blanco)», si se ha cambiado. @param {number} i */
  const textoEtiqueta = (i) => `${esc(unColor ? 'Material' : mayus(base[i].nombre))}${ajustes[i] ? ` <span class="tenue font-normal text-tenue">(estándar: ${esc(base[i].nombre)})</span>` : ''}`;

  function pintar() {
    const pal = efectiva();
    const filas = base.map((b, i) => {
      const c = pal[i];
      const aviso = avisos.get(i);
      const etiqueta = unColor ? 'Material' : mayus(b.nombre);
      return `<li class="${abierto === i ? FILA.abierta : FILA.cerrada}" data-i="${i}">
        <div class="flex items-center gap-3">
          <button type="button" class="${abierto === i ? MUESTRA.abierta : MUESTRA.cerrada}" data-accion="abrir" aria-expanded="${abierto === i}" aria-controls="colores-opciones-${i}"
            style="background:${c.hex}" aria-label="${esc(`${etiqueta}: ${c.nombre}. Cambiar el color`)}"></button>
          <div class="flex min-w-0 flex-auto flex-col gap-1">
            <span class="color-etiqueta text-sm font-semibold">${textoEtiqueta(i)}</span>
            <input type="text" class="color-nombre min-h-11 w-full min-w-0 rounded-xl border border-borde bg-fondo px-3 text-base font-medium text-tinta" data-accion="nombre" value="${esc(c.nombre)}" maxlength="24" autocomplete="off" spellcheck="false"
              aria-label="${esc(`Nombre del color ${b.nombre} en los textos`)}">
          </div>
        </div>
        ${aviso ? `<p class="${AVISO_COLOR} mt-1.5 mb-0" role="alert">${esc(aviso)}</p>` : ''}
        <div class="color-opciones flex flex-wrap gap-2 pt-2.5 pb-1 pl-16 max-[420px]:pl-0" id="colores-opciones-${i}" ${abierto === i ? '' : 'hidden'}>
          ${SUGERIDOS.map((s) => `<button type="button" class="color-sugerido size-11 cursor-pointer rounded-xl border-2 border-linea [box-shadow:inset_0_0_0_1px_rgb(0_0_0/0.25)] aria-pressed:border-acento aria-pressed:[box-shadow:0_0_0_2px_var(--color-acento)]" data-accion="sugerido" data-hex="${s.hex}" data-nombre="${esc(s.nombre)}"
            style="background:${s.hex}" aria-label="${esc(s.nombre)}" title="${esc(s.nombre)}" aria-pressed="${c.hex.toLowerCase() === s.hex}"></button>`).join('')}
          <label class="color-otro inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-borde px-2.5 text-sm">Otro<input class="size-8 cursor-pointer border-0 bg-transparent p-0" type="color" data-accion="otro" value="${c.hex}" aria-label="${esc(`Otro color para ${b.nombre}`)}"></label>
        </div>
      </li>`;
    }).join('');
    raiz.innerHTML = `
      <div class="flex items-center justify-between gap-2.5 pt-3 pr-3 pl-5">
        <h2 class="m-0 font-display text-xl font-bold tracking-tight focus:not-focus-visible:outline-none" id="colores-titulo" tabindex="-1">Colores · ${esc(op.nombre)}</h2>
        <button type="button" class="${BOTON_ICONO}" data-accion="cerrar" aria-label="Cerrar">✕</button>
      </div>
      <p class="mx-5 mt-1.5 mb-2 text-sm text-tenue">${unColor
        ? 'Elige el color del material de tu puzzle.'
        : 'Pon los colores de tu puzzle (por ejemplo, negro en lugar de blanco) y cómo quieres que se llamen en los textos.'}
        Solo cambia cómo se ve y cómo se nombra: los scrambles, las soluciones y la comprobación del estado son los mismos.</p>
      ${sinGuardar ? `<p class="${AVISO_COLOR} mx-5 mt-0 mb-2" role="status">Este navegador no deja guardar los colores: se usarán hasta que recargues la página.</p>` : ''}
      <ul class="m-0 min-h-0 flex-auto list-none overflow-y-auto overscroll-contain px-3 py-1">${filas}</ul>
      <div class="hoja-pie flex flex-wrap justify-between gap-2 border-t border-linea px-3 pt-2.5 pb-3">
        <button type="button" class="${BOTON} flex-auto" data-accion="restablecer" ${ajustes.some(Boolean) ? '' : 'disabled'}>Restablecer colores estándar</button>
        <button type="button" class="${BOTON_PRINCIPAL} flex-auto" data-accion="cerrar">Listo</button>
      </div>`;
  }

  /**
   * Tras cambiar un nombre solo se retoca su fila: rehacer el panel entero quitaba de debajo el botón o el campo que se
   * estaba pulsando (el `change` llega con el `mousedown`) y ese clic se perdía.
   * @param {number} i
   */
  function pintarNombre(i) {
    const li = raiz.querySelector(`li[data-i="${i}"]`);
    if (!li) return;
    const c = efectiva()[i], etiqueta = unColor ? 'Material' : mayus(base[i].nombre);
    /** @type {HTMLInputElement} */ (li.querySelector('.color-nombre')).value = c.nombre;
    /** @type {HTMLElement} */ (li.querySelector('.color-etiqueta')).innerHTML = textoEtiqueta(i);
    /** @type {HTMLElement} */ (li.querySelector('.color-muestra')).setAttribute('aria-label', `${etiqueta}: ${c.nombre}. Cambiar el color`);
    /** @type {HTMLButtonElement} */ (raiz.querySelector('[data-accion="restablecer"]')).disabled = !ajustes.some(Boolean);
  }

  /** Cambia el color (y, si el nombre no era propio, también el nombre). @param {number} i @param {string} hex @param {string | null} nombre */
  function elegir(i, hex, nombre) {
    const pal = efectiva();
    const a = ajustes[i] ? { ...ajustes[i] } : {};
    a.hex = hex.toLowerCase();
    // el nombre sigue al color salvo que el usuario haya escrito uno propio
    const nombreActual = pal[i].nombre;
    const eraAutomatico = nombreActual === base[i].nombre || SUGERIDOS.some((s) => s.nombre === nombreActual);
    if (nombre && eraAutomatico) a.nombre = nombre;
    if (!nombre && eraAutomatico) delete a.nombre;
    ajustes[i] = a;
    // aviso al elegir: otro color igual o casi igual
    const nueva = efectiva();
    const p = parecidosA(nueva, i);
    if (p.length && !unColor) {
      const otros = p.map((x) => `«${nueva[x.j].nombre}»`).join(' y ');
      avisos.set(i, p.some((x) => x.igual) ? `Es el mismo color que ${otros}: no se distinguirán.` : `Es casi igual que ${otros}: costará distinguirlos.`);
    } else avisos.delete(i);
    // si quitamos el parecido de otra fila, su aviso se va
    for (const [j] of avisos) if (j !== i && !parecidosA(nueva, j).length) avisos.delete(j);
    guardar();
    pintar();
    const fila = raiz.querySelector(`li[data-i="${i}"] .color-muestra`);
    if (fila instanceof HTMLElement) fila.focus();
  }
  /** @param {number} i @param {string} texto */
  function renombrar(i, texto) {
    const t = texto.trim().toLowerCase();
    const a = ajustes[i] ? { ...ajustes[i] } : {};
    if (!t || !NOMBRE_VALIDO.test(t)) delete a.nombre; else a.nombre = t;
    ajustes[i] = a.hex || a.nombre ? a : null;
    const antes = sinGuardar;
    guardar();
    if (sinGuardar !== antes) pintar(); else pintarNombre(i);
  }
  function restablecer() {
    borrarAjustes(op.id);
    ajustes = base.map(() => null);
    avisos.clear();
    sinGuardar = false;
    op.alCambiar();
    pintar();
  }
  function cerrar() {
    doc.removeEventListener('keydown', teclas);
    fondo.remove();
    doc.documentElement.classList.remove('con-hoja');
    if (op.alCerrar) op.alCerrar();
    if (anterior && anterior.isConnected) anterior.focus();
  }
  /** @param {KeyboardEvent} e */
  function teclas(e) {
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
    if (e.key !== 'Tab') return;
    // el foco no sale del panel (como en «Colocar piezas»)
    const focos = /** @type {HTMLElement[]} */ ([...raiz.querySelectorAll('button:not([disabled]), input')]).filter((x) => !x.closest('[hidden]'));
    const k = focos.indexOf(/** @type {HTMLElement} */ (doc.activeElement));
    if (e.shiftKey && k <= 0) { e.preventDefault(); focos[focos.length - 1].focus(); } else if (!e.shiftKey && k === focos.length - 1) { e.preventDefault(); focos[0].focus(); }
  }

  raiz.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target).closest('[data-accion]');
    if (!(t instanceof HTMLElement)) return;
    const li = t.closest('li');
    const i = li ? Number(li.getAttribute('data-i')) : -1;
    const acc = t.dataset.accion;
    if (acc === 'cerrar') cerrar();
    else if (acc === 'restablecer') restablecer();
    else if (acc === 'abrir') { abierto = abierto === i ? -1 : i; pintar(); const b = raiz.querySelector(`li[data-i="${i}"] .color-muestra`); if (b instanceof HTMLElement) b.focus(); }
    else if (acc === 'sugerido') elegir(i, /** @type {string} */ (t.dataset.hex), t.dataset.nombre || null);
  });
  raiz.addEventListener('change', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    const li = t.closest('li');
    if (!li) return;
    const i = Number(li.getAttribute('data-i'));
    if (t.dataset.accion === 'otro') elegir(i, t.value, null);
    else if (t.dataset.accion === 'nombre') renombrar(i, t.value);
  });
  raiz.addEventListener('keydown', (e) => {
    const t = /** @type {HTMLInputElement} */ (e.target);
    if (e.key === 'Enter' && t.dataset && t.dataset.accion === 'nombre') { e.preventDefault(); t.blur(); }
  });
  fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrar(); });

  pintar();
  doc.body.appendChild(fondo);
  doc.documentElement.classList.add('con-hoja');
  doc.addEventListener('keydown', teclas);
  const titulo = raiz.querySelector('#colores-titulo');
  if (titulo instanceof HTMLElement) titulo.focus();

  return {
    raiz,
    /** @param {number} i @param {string} hex @param {string | null} [nombre] */
    elegir: (i, hex, nombre = null) => elegir(i, hex, nombre),
    /** @param {number} i @param {string} texto */
    renombrar: (i, texto) => renombrar(i, texto),
    restablecer,
    cerrar,
    paleta: efectiva,
  };
}
