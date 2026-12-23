// Reparto de los tests entre varias máquinas (Action «Tests (rápido)»; ver docs/decisiones/tests-y-mantenimiento.md).
//
// Unidad = un fichero entero, o un trozo de un fichero que se deja partir por tests (los que importan `test` de
// tests/trozos.mjs). El reparto sale solo de la lista de ficheros de tests/, de los tiempos guardados
// (tests/tiempos.json) y del número de partes: todas las máquinas calculan el mismo y cada una ejecuta su parte.
// Los tiempos solo sirven para equilibrar: un fichero o un test sin tiempo guardado se asigna igualmente.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FICHERO_TIEMPOS = path.join(raiz, 'tests/tiempos.json');

/** Todos los ficheros de tests (los mismos que ejecuta `npm test`). */
export const ficherosDeTests = (dir = path.join(raiz, 'tests')) => fs.readdirSync(dir).filter((f) => f.endsWith('.test.mjs')).sort();

/** ¿El fichero se puede partir por tests? (importa `test` de ./trozos.mjs) */
export const sePuedePartir = (fichero, dir = path.join(raiz, 'tests')) => /^import .*from '\.\/trozos\.mjs'/m.test(fs.readFileSync(path.join(dir, fichero), 'utf8'));

export function leerTiempos(nivel) {
  try { return JSON.parse(fs.readFileSync(FICHERO_TIEMPOS, 'utf8'))[nivel] || { ficheros: {}, tests: {} }; } catch { return { ficheros: {}, tests: {} }; }
}

/** Reparte elementos { id, s } en k montones: del más largo al más corto, cada uno al montón menos cargado. */
export function repartirPorPeso(elementos, k) {
  const montones = Array.from({ length: k }, () => ({ s: 0, ids: [] }));
  const orden = [...elementos].sort((a, b) => b.s - a.s || (a.id < b.id ? -1 : 1));
  for (const { id, s } of orden) {
    const m = montones.reduce((min, x) => (x.s < min.s ? x : min));
    m.ids.push(id);
    m.s += s;
  }
  return montones;
}

/**
 * Función (nombre, índice) → trozo (1..k) de cada test de un fichero. Los tests con tiempo guardado, equilibrados;
 * los demás, por su orden en el fichero. Siempre devuelve exactamente un trozo.
 */
export function crearTrozos(tiemposDeTests = {}, k = 1) {
  const de = new Map();
  repartirPorPeso(Object.entries(tiemposDeTests).map(([id, s]) => ({ id, s })), k).forEach((m, i) => m.ids.forEach((id) => de.set(id, i + 1)));
  return (nombre, indice) => de.get(nombre) ?? (indice % k) + 1;
}

/** Unidades del reparto: { fichero, trozo, de, s }. Un fichero que se deja partir se parte solo si pesa demasiado. */
export function unidades(ficheros, partibles, tiempos, partes) {
  const conocidos = ficheros.map((f) => tiempos.ficheros[f]).filter((s) => s > 0);
  const medio = conocidos.length ? conocidos.reduce((a, b) => a + b, 0) / conocidos.length : 1;
  const segundos = (f) => tiempos.ficheros[f] ?? medio;
  const porParte = ficheros.reduce((a, f) => a + segundos(f), 0) / partes;
  return ficheros.flatMap((fichero) => {
    const s = segundos(fichero);
    // trozos de hasta 0,6 veces lo que toca a cada máquina: caben sin descuadrar el reparto
    const de = partibles.includes(fichero) ? Math.min(partes, Math.max(1, Math.ceil(s / (0.6 * porParte)))) : 1;
    return Array.from({ length: de }, (_, i) => ({ fichero, trozo: i + 1, de, s: s / de }));
  });
}

/** Las `partes` listas de unidades. */
export function repartir(ficheros, partibles, tiempos, partes) {
  const us = unidades(ficheros, partibles, tiempos, partes);
  return repartirPorPeso(us.map((u, i) => ({ id: i, s: u.s })), partes).map((m) => m.ids.map((i) => us[i]));
}

export const nombreUnidad = (u) => (u.de > 1 ? `${u.fichero} (trozo ${u.trozo}/${u.de})` : u.fichero);

/**
 * Comprueba los informes de todas las partes: que entre todas hayan ejecutado cada fichero exactamente una vez (los
 * partidos, todos sus trozos y todos sus tests) y que todo pase, sin tests omitidos (Node los cuenta como buenos). Devuelve la lista de problemas (vacía si todo bien).
 */
export function comprobarInformes(informes, ficheros) {
  const errores = [];
  const partes = informes[0]?.partes ?? 0;
  if (!informes.length) errores.push('no hay ningún informe');
  for (let p = 1; p <= partes; p++) {
    const n = informes.filter((i) => i.parte === p).length;
    if (n !== 1) errores.push(`parte ${p}/${partes}: ${n} informes (debería haber 1)`);
  }
  if (informes.some((i) => i.partes !== partes || i.nivel !== informes[0].nivel)) errores.push('informes de repartos o niveles distintos');
  const us = informes.flatMap((i) => i.unidades);
  for (const f of new Set([...ficheros, ...us.map((u) => u.fichero)])) {
    const suyas = us.filter((u) => u.fichero === f);
    if (!ficheros.includes(f)) { errores.push(`${f}: ejecutado, pero no está en tests/`); continue; }
    if (!suyas.length) { errores.push(`${f}: no lo ha ejecutado ninguna parte`); continue; }
    const de = suyas[0].de;
    const trozos = suyas.map((u) => u.trozo).sort((a, b) => a - b);
    if (suyas.some((u) => u.de !== de) || trozos.join() !== Array.from({ length: de }, (_, i) => i + 1).join()) errores.push(`${f}: trozos ejecutados ${trozos.join(', ')} de ${de}`);
    if (de > 1) {
      const total = suyas[0].enFichero;
      const propios = suyas.reduce((a, u) => a + (u.propios ?? 0), 0);
      if (!total || suyas.some((u) => u.enFichero !== total) || propios !== total) errores.push(`${f}: entre los trozos se han lanzado ${propios} tests de ${total}`);
    }
    for (const u of suyas) if (u.estado !== 0) errores.push(`${nombreUnidad(u)}: HAY FALLOS`);
    for (const t of suyas.flatMap((u) => u.tests ?? [])) if (t.omitido) errores.push(`${f}: test omitido, «${t.nombre}»`);
  }
  return errores;
}
