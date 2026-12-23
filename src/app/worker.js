// Lado del Web Worker. El Worker ejecuta el mismo script que la página (src/app/entrada.js), creado
// desde un blob con su texto, así que sigue siendo un único HTML sin servidor; entrada.js carga este
// módulo cuando no hay `document`.

import { atender } from './servicio.js';

/** ¿Existe aún esa URL de blob? (petición síncrona: es lo único que un Worker puede mirar sin dejar de calcular) */
function existe(url) {
  try {
    const x = new XMLHttpRequest();
    x.open('GET', url, false);
    x.send();
    return x.status === 200;
  } catch { return false; }
}
let sinSenal = typeof XMLHttpRequest === 'undefined';
/**
 * Consulta para conCancelacion: la página revoca `senal.viva` cuando la búsqueda ya no interesa (motor.js,
 * `abandonar`); `senal.testigo` no se revoca nunca. Si tampoco se puede leer el testigo (con file:// el navegador no
 * deja), aquí no hay señal: la búsqueda sigue hasta el final y no se vuelve a preguntar.
 */
function consultaDe(senal) {
  if (!senal || sinSenal) return undefined;
  return () => {
    if (sinSenal || existe(senal.viva)) return true;
    sinSenal = !existe(senal.testigo);
    return sinSenal;
  };
}

self.onmessage = async (ev) => {
  const { id, senal, ...msg } = ev.data || {};
  const t0 = (self.performance || Date).now();
  try {
    // avisos del análisis de un vendado: como mucho uno cada 100 ms (y siempre al cambiar de fase)
    let ultimo = 0, fase = '';
    const resultado = await atender(msg, (f, fraccion) => {
      const t = (self.performance || Date).now();
      if (f === fase && t - ultimo < 100) return;
      fase = f; ultimo = t;
      self.postMessage({ id, progreso: { fase: f, fraccion } });
    }, consultaDe(senal));
    self.postMessage({ id, ok: true, resultado, ms: (self.performance || Date).now() - t0 });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
  }
};
