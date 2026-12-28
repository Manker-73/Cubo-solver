// @ts-check
// Un dibujo de la notación, ampliado (sesión «remates del repaso»): en una hoja encima de la página, que no se mueve ni
// cambia de tamaño. Al cerrarla (✕, Escape, tocar fuera o el propio dibujo), el foco vuelve al dibujo pequeño, donde estaba.
// Clases de Tailwind siempre enteras (tailwind.css tiene este fichero en sus @source).

import { BOTON_ICONO } from '../app/clases.js';

/**
 * @param {HTMLElement} boton el dibujo pequeño, ya pintado @param {string} giro @param {string} explicacion con palabras
 * @returns {{ cerrar: () => void }}
 */
export function ampliarGiro(boton, giro, explicacion) {
  const doc = boton.ownerDocument, w = /** @type {Window} */ (doc.defaultView);
  const fondo = doc.createElement('div');
  fondo.className = 'giro-ampliado fixed inset-0 z-110 flex items-center justify-center overscroll-contain bg-ink-950/60 p-4';
  // en apaisado (poco alto), el dibujo al lado del texto
  fondo.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="giro-ampliado-titulo" aria-describedby="giro-ampliado-texto"
      class="relative flex max-h-full w-full max-w-100 flex-col items-center gap-3 overflow-y-auto overscroll-contain rounded-3xl border border-linea bg-superficie p-4 text-center text-tinta [@media(max-height:500px)]:max-w-160 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-5 [@media(max-height:500px)]:text-left">
    <button type="button" class="${BOTON_ICONO} absolute top-3 right-3" data-accion="cerrar" aria-label="Cerrar">✕</button>
    <div class="dibujo-ampliado mt-12 flex aspect-square w-[min(100%,20rem,55dvh)] shrink-0 cursor-zoom-out items-center justify-center rounded-xl border border-linea bg-lienzo p-2 *:size-full [@media(max-height:500px)]:mt-0 [@media(max-height:500px)]:w-[min(45%,75dvh)]"></div>
    <div class="min-w-0 [@media(max-height:500px)]:pr-12">
      <h2 class="m-0 font-mono text-xl font-medium" id="giro-ampliado-titulo"></h2>
      <p class="mt-1 mb-0" id="giro-ampliado-texto"></p>
    </div>
  </div>`;
  const buscar = (/** @type {string} */ q) => /** @type {HTMLElement} */ (fondo.querySelector(q));
  buscar('.dibujo-ampliado').innerHTML = boton.innerHTML;
  buscar('#giro-ampliado-titulo').textContent = giro;
  buscar('#giro-ampliado-texto').textContent = explicacion;
  const alto = boton.getBoundingClientRect().top;

  /** @param {boolean} [volver] al dibujo pequeño (si se ha cambiado de página, no) */
  function cerrar(volver = true) {
    doc.removeEventListener('keydown', teclas);
    w.removeEventListener('hashchange', irse);
    fondo.remove();
    doc.documentElement.classList.remove('con-dibujo', 'con-barra');
    if (!volver || !boton.isConnected) return;
    // el dibujo, a la altura de antes (y no la página: mientras tanto puede haber cargado algo más arriba)
    const d = boton.getBoundingClientRect().top - alto;
    if (Math.abs(d) >= 1) w.scrollBy({ top: d, behavior: 'instant' });
    boton.focus({ preventScroll: true });
  }
  const irse = () => cerrar(false);
  /** @param {KeyboardEvent} e */
  function teclas(e) {
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    // el único botón es «Cerrar»: el foco no sale de la hoja
    if (e.key === 'Tab') { e.preventDefault(); buscar('[data-accion="cerrar"]').focus(); }
  }
  fondo.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (t === fondo || t.closest('[data-accion="cerrar"], .dibujo-ampliado')) cerrar();
  });
  doc.body.appendChild(fondo);
  // (se mira antes de quitar el scroll; las barras que flotan, como las de los móviles, no ocupan)
  doc.documentElement.classList.toggle('con-barra', w.innerWidth > doc.documentElement.clientWidth);
  doc.documentElement.classList.add('con-dibujo');
  doc.addEventListener('keydown', teclas);
  w.addEventListener('hashchange', irse);
  buscar('[data-accion="cerrar"]').focus({ preventScroll: true });
  return { cerrar };
}
