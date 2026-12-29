// @ts-check
// Velocidad de los reproductores: las siete que hay, la pausa entre giros que se puede acelerar a medias y el botón que las
// enseña en una lista. Lo usan el scramble, la solución (main.js) y los algoritmos de los tutoriales (src/tutoriales/ui.js).

import { LISTA_VELOCIDAD, OPCION_VELOCIDAD } from './clases.js';

export const VELOCIDADES = [0.25, 0.5, 0.75, 1, 2, 4, 8];

/** «×0,25». @param {number} v */
export const textoVelocidad = (v) => `×${String(v).replace('.', ',')}`;

/**
 * Una pausa cuya duración puede cambiar mientras pasa: lo que falta se estira o se encoge con ella.
 * @param {() => number} ms lo que dura ahora
 */
export function crearPausa(ms) {
  /** @type {{ t0: number, ms: number, fin: () => void, reloj: ReturnType<typeof setTimeout> } | null} */
  let en = null;
  return {
    /** @returns {Promise<void>} */
    esperar: () => new Promise((resolver) => {
      const dura = ms();
      const fin = () => { if (en === esta) en = null; resolver(); };
      const esta = { t0: performance.now(), ms: dura, fin, reloj: setTimeout(fin, dura) };
      en = esta;
    }),
    /** Ha cambiado la velocidad. */
    reajustar() {
      if (!en) return;
      const ahora = performance.now(), hecho = Math.min(1, (ahora - en.t0) / en.ms), dura = ms();
      clearTimeout(en.reloj);
      en.t0 = ahora - hecho * dura;
      en.ms = dura;
      en.reloj = setTimeout(en.fin, (1 - hecho) * dura);
    },
  };
}

/**
 * Lista de velocidades de un botón: se abre al pulsarlo, justo debajo de `marco` (o encima, si debajo no cabe), sin tapar sus
 * controles. Un toque elige y cierra; Escape, tocar fuera o salir con el tabulador cierran sin cambiar nada.
 * @param {{ boton: HTMLElement, marco: HTMLElement, leer: () => number, elegir: (v: number) => void }} op
 *   marco: la barra de los controles (con position: relative)
 */
export function crearListaVelocidad({ boton, marco, leer, elegir }) {
  const doc = boton.ownerDocument;
  /** @type {HTMLElement | null} */
  let lista = null;
  boton.setAttribute('aria-haspopup', 'menu');
  boton.setAttribute('aria-expanded', 'false');

  const pintar = () => {
    boton.textContent = textoVelocidad(leer());
    boton.setAttribute('aria-label', `Velocidad de reproducción: ${textoVelocidad(leer())}`);
  };
  /** @param {Event} ev */
  const fuera = (ev) => { const n = /** @type {Node} */ (ev.target); if (lista && !lista.contains(n) && !boton.contains(n)) cerrar(); };
  function cerrar({ foco = false } = {}) {
    if (!lista) return;
    const l = lista;
    lista = null; // (quitar lo que tiene el foco dispara focusout)
    l.remove();
    doc.removeEventListener('pointerdown', fuera, true);
    boton.setAttribute('aria-expanded', 'false');
    if (foco) boton.focus({ preventScroll: true });
  }
  function abrir() {
    const l = doc.createElement('div');
    l.className = LISTA_VELOCIDAD;
    l.setAttribute('role', 'menu');
    l.setAttribute('aria-label', 'Velocidad de reproducción');
    for (const v of VELOCIDADES) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = OPCION_VELOCIDAD;
      b.dataset.velocidad = String(v);
      b.textContent = textoVelocidad(v);
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(v === leer()));
      b.tabIndex = v === leer() ? 0 : -1;
      b.addEventListener('click', () => { cerrar({ foco: true }); elegir(v); pintar(); });
      l.appendChild(b);
    }
    l.addEventListener('keydown', (ev) => {
      const op = /** @type {HTMLElement[]} */ ([...l.children]), k = op.indexOf(/** @type {HTMLElement} */ (doc.activeElement)), n = op.length;
      const a = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: n - 1 }[ev.key];
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cerrar({ foco: true }); } else if (a !== undefined) {
        ev.preventDefault();
        op.forEach((b, i) => { b.tabIndex = i === (a + n) % n ? 0 : -1; });
        op[(a + n) % n].focus({ preventScroll: true });
      }
    });
    l.addEventListener('focusout', (ev) => { const a = /** @type {Node | null} */ (ev.relatedTarget); if (a && !l.contains(a) && a !== boton) cerrar(); });
    marco.appendChild(l);
    lista = l;
    // debajo; si se sale de la ventana y encima cabe, encima
    const r = l.getBoundingClientRect();
    if (r.bottom > doc.documentElement.clientHeight && marco.getBoundingClientRect().top >= r.height + 8) l.dataset.encima = 'true';
    doc.addEventListener('pointerdown', fuera, true);
    boton.setAttribute('aria-expanded', 'true');
    const actual = /** @type {HTMLElement | null} */ (l.querySelector('[aria-checked="true"]'));
    if (actual) actual.focus({ preventScroll: true });
  }
  boton.addEventListener('click', () => { if (lista) cerrar({ foco: true }); else abrir(); });
  pintar();
  return { pintar, cerrar };
}
