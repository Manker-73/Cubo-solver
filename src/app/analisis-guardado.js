// @ts-check
// Análisis de los cubos vendados guardados en el navegador (IndexedDB; sesión «análisis que no acaba»):
// al volver a abrir el mismo enlace no hay que analizar otra vez. Lo usa el servicio, en el Worker.
//
// - Clave: versión + puzzle + bloques. La versión es la huella del propio código (scripts/construir.mjs):
//   cualquier build nuevo deja de ver lo guardado por los anteriores, y lo borra. Sin build (tests, Node)
//   no hay versión y no se guarda nada.
// - Nada de esto puede fallar hacia fuera: sin IndexedDB, bloqueado, lleno o lento, se analiza y ya está.

/** @import { DatosAnalisis } from '../core/bloqueos.js' */

// (lo sustituye el build)
// @ts-ignore: __VERSION_CALCULO__ no existe fuera del build
const VERSION = typeof __VERSION_CALCULO__ === 'string' ? __VERSION_CALCULO__ : '';
const BASE = 'cubo-solver-analisis', TABLA = 'analisis';
/** Análisis que se guardan (el del 5x5 más difícil ocupa ~10 MB). */
const MAXIMO = 6;
const MAX_BYTES = 60e6;
/** Abrir la base puede quedarse esperando (otra pestaña, modo privado): pasado esto, se analiza. */
const MS_MAX = 1500;

/** @template T @param {IDBRequest<T>} r @returns {Promise<T>} */
const pedir = (r) => new Promise((si, no) => { r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
/** @returns {Promise<IDBDatabase>} */
const abrir = () => {
  const r = indexedDB.open(BASE, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(TABLA); };
  return pedir(r);
};
const disponible = () => !!VERSION && typeof indexedDB !== 'undefined';
const clave = (/** @type {string} */ k) => `${VERSION}|${k}`;

/** El análisis guardado de esa configuración, o null. @param {string} k @returns {Promise<DatosAnalisis | null>} */
export async function leerAnalisis(k) {
  if (!disponible()) return null;
  try {
    const leer = async () => {
      const db = await abrir();
      try { return (await pedir(db.transaction(TABLA).objectStore(TABLA).get(clave(k))))?.datos ?? null; } finally { db.close(); }
    };
    return await Promise.race([leer(), new Promise((si) => { setTimeout(() => si(null), MS_MAX); })]);
  } catch { return null; }
}

/** Guarda un análisis y borra los de otras versiones y los más viejos. @param {string} k @param {DatosAnalisis} datos */
export async function guardarAnalisis(k, datos) {
  if (!disponible() || datos.bytes > MAX_BYTES) return;
  try {
    const db = await abrir();
    try {
      const t = db.transaction(TABLA, 'readwrite').objectStore(TABLA);
      await pedir(t.put({ fecha: Date.now(), datos }, clave(k)));
      // (las fechas se leen con un cursor, de una en una: son objetos grandes)
      /** @type {Array<{ k: IDBValidKey, fecha: number }>} */
      const otros = [];
      await new Promise((si, no) => {
        const c = t.openCursor();
        c.onerror = () => no(c.error);
        c.onsuccess = () => {
          const x = c.result;
          if (!x) { si(null); return; }
          if (!String(x.key).startsWith(`${VERSION}|`)) x.delete();
          else otros.push({ k: x.key, fecha: x.value.fecha });
          x.continue();
        };
      });
      otros.sort((a, b) => b.fecha - a.fecha);
      for (const x of otros.slice(MAXIMO)) t.delete(x.k);
    } finally { db.close(); }
  } catch { /* sin sitio o sin permiso: se volverá a analizar */ }
}
