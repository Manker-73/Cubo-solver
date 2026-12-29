// @ts-check
// «Separar piezas» (Puppet Cube V2): los puzzles que lo permiten (`Geometria3D.separable`) apartan sus esquinas para ver y tocar lo
// que tapan. Un botón que separa y junta, y un deslizador para elegir cuánto. Lo usan el editor, el scramble y «Colocar piezas».

import { BOTON_PEQUENO } from './clases.js';

/** Lo que se separan al pulsar el botón (de 0 a 1). */
export const SEPARACION = 0.5;

/**
 * @param {Document} doc @param {HTMLElement} caja donde va (se vacía)
 * @param {{ valor?: number, alCambiar: (valor: number, ms: number) => void }} op ms: 0 al arrastrar el deslizador
 */
export function crearControlSeparar(doc, caja, { valor = 0, alCambiar }) {
  let ultimo = valor || SEPARACION;
  caja.className = 'separar flex items-center gap-3';
  caja.innerHTML = `<button type="button" class="${BOTON_PEQUENO} shrink-0"></button><input type="range" class="h-11 min-w-0 flex-auto accent-acento" min="0" max="100" step="1" aria-label="Cuánto se separan las esquinas">`;
  const b = /** @type {HTMLButtonElement} */ (caja.querySelector('button')), r = /** @type {HTMLInputElement} */ (caja.querySelector('input'));
  const pintar = () => { b.textContent = valor > 0 ? 'Juntar piezas' : 'Separar piezas'; b.setAttribute('aria-pressed', String(valor > 0)); r.value = String(Math.round(valor * 100)); };
  b.addEventListener('click', () => { valor = valor > 0 ? 0 : ultimo; pintar(); alCambiar(valor, 380); });
  r.addEventListener('input', () => { valor = Number(r.value) / 100; if (valor > 0) ultimo = valor; pintar(); alCambiar(valor, 0); });
  pintar();
  return {
    get valor() { return valor; },
    /** Lo pone sin avisar. @param {number} v */
    poner(v) { valor = v; pintar(); },
  };
}
