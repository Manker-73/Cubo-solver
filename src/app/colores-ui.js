// @ts-check
// Panel «Colores» de un puzzle (sesión «colores personalizados»): cambiar el color y el nombre de
// cada cara, solo para verlo y nombrarlo como el puzzle físico. Se abre como una hoja desde abajo
// (en el móvil, en la zona del pulgar), con objetivos de 44 px. Cada cambio se guarda al momento
// (colores.js) y se aplica (alCambiar); el aviso de colores iguales o casi iguales sale al elegir.

import { leerAjustes, guardarAjustes, borrarAjustes, paletaEfectiva, parecidosA, SUGERIDOS, NOMBRE_VALIDO } from './colores.js';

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
  fondo.className = 'hoja-fondo';
  const raiz = doc.createElement('div');
  raiz.className = 'hoja-colores';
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

  function pintar() {
    const pal = efectiva();
    const filas = base.map((b, i) => {
      const c = pal[i];
      const cambiado = !!ajustes[i];
      const aviso = avisos.get(i);
      const etiqueta = unColor ? 'Material' : mayus(b.nombre);
      return `<li class="color-fila${abierto === i ? ' abierta' : ''}" data-i="${i}">
        <div class="color-linea">
          <button type="button" class="color-muestra" data-accion="abrir" aria-expanded="${abierto === i}" aria-controls="colores-opciones-${i}"
            style="background:${c.hex}" aria-label="${esc(`${etiqueta}: ${c.nombre}. Cambiar el color`)}"></button>
          <div class="color-textos">
            <span class="color-estandar">${esc(etiqueta)}${cambiado ? ` <span class="tenue">(estándar: ${esc(b.nombre)})</span>` : ''}</span>
            <input type="text" class="color-nombre" data-accion="nombre" value="${esc(c.nombre)}" maxlength="24" autocomplete="off" spellcheck="false"
              aria-label="${esc(`Nombre del color ${b.nombre} en los textos`)}">
          </div>
        </div>
        ${aviso ? `<p class="color-aviso" role="alert">${esc(aviso)}</p>` : ''}
        <div class="color-opciones" id="colores-opciones-${i}" ${abierto === i ? '' : 'hidden'}>
          ${SUGERIDOS.map((s) => `<button type="button" class="color-sugerido" data-accion="sugerido" data-hex="${s.hex}" data-nombre="${esc(s.nombre)}"
            style="background:${s.hex}" aria-label="${esc(s.nombre)}" title="${esc(s.nombre)}" aria-pressed="${c.hex.toLowerCase() === s.hex}"></button>`).join('')}
          <label class="color-otro">Otro<input type="color" data-accion="otro" value="${c.hex}" aria-label="${esc(`Otro color para ${b.nombre}`)}"></label>
        </div>
      </li>`;
    }).join('');
    raiz.innerHTML = `
      <div class="hoja-cab">
        <h2 id="colores-titulo" tabindex="-1">Colores · ${esc(op.nombre)}</h2>
        <button type="button" class="boton icono" data-accion="cerrar" aria-label="Cerrar">✕</button>
      </div>
      <p class="hoja-nota">${unColor
        ? 'Elige el color del material de tu puzzle.'
        : 'Pon los colores de tu puzzle (por ejemplo, negro en lugar de blanco) y cómo quieres que se llamen en los textos.'}
        Solo cambia cómo se ve y cómo se nombra: los scrambles, las soluciones y la comprobación del estado son los mismos.</p>
      ${sinGuardar ? '<p class="color-aviso" role="status">Este navegador no deja guardar los colores: se usarán hasta que recargues la página.</p>' : ''}
      <ul class="colores-lista">${filas}</ul>
      <div class="hoja-pie">
        <button type="button" class="boton" data-accion="restablecer" ${ajustes.some(Boolean) ? '' : 'disabled'}>Restablecer colores estándar</button>
        <button type="button" class="boton principal" data-accion="cerrar">Listo</button>
      </div>`;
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
    guardar();
    pintar();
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
  function teclas(e) { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } }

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
