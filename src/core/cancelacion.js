// @ts-check
// Cortar una búsqueda larga desde fuera sin matar el Worker que la hace (sesión «no perder lo pintado», INT-4).
//
// Una búsqueda es síncrona: mientras dura, el Worker no lee mensajes. Los solvers llaman a `siCancelada()` donde ya
// cuentan nodos (cada pocos miles) y, como mucho una vez cada CADA_MS, se hace la consulta que ha dejado puesta quien
// ha pedido la solución (`conCancelacion`; en la app, src/app/worker.js). Si la respuesta es que ya no interesa, se
// lanza `BusquedaCancelada`, que sale del solver dejando sus tablas como estaban. Sin consulta puesta (tests, scrambles,
// hilo principal) la llamada no hace nada.
//
// Solo se llama desde las búsquedas, nunca al generar tablas: una tabla a medias valdría para siempre.

/** Entre dos consultas, en ms: cada una cuesta ~1 ms (medido en Chrome y Edge), así que menos del 1 % del tiempo. */
export const CADA_MS = 200;

export class BusquedaCancelada extends Error {
  constructor() { super('Búsqueda cancelada.'); this.name = 'BusquedaCancelada'; }
}

/** @type {(() => boolean) | null} */
let sigueInteresando = null;
let intervalo = CADA_MS, siguiente = 0;

/** Lanza BusquedaCancelada si quien pidió la búsqueda ya no la quiere. */
export function siCancelada() {
  if (sigueInteresando === null || performance.now() < siguiente) return;
  if (!sigueInteresando()) throw new BusquedaCancelada();
  siguiente = performance.now() + intervalo;
}

/**
 * Ejecuta `buscar` (síncrona) consultando `consulta` cada `cadaMs`: si devuelve false, la búsqueda se corta.
 * @template T @param {(() => boolean) | null | undefined} consulta @param {() => T} buscar @param {number} [cadaMs] @returns {T}
 */
export function conCancelacion(consulta, buscar, cadaMs = CADA_MS) {
  if (!consulta) return buscar();
  sigueInteresando = consulta;
  intervalo = cadaMs;
  siguiente = performance.now() + cadaMs;
  try { return buscar(); } finally { sigueInteresando = null; }
}
