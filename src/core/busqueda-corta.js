// @ts-check
// Solución óptima de los estados que están a muy pocos giros del resuelto (sesión «cubos casi resueltos»).
//
// Los solvers por fases (reducción de los NxN, FTO, cuboides grandes) dan soluciones largas también cuando faltan uno o
// dos giros: empiezan por su primera fase sin mirar si el puzzle está casi hecho. Esto lo mira antes, con un
// encuentro a mitad de camino: una tabla con lo que está a `radio` giros o menos del resuelto y, desde el estado, todas
// las secuencias de hasta `alcance` giros. Encuentra siempre la más corta si no pasa de radio + alcance giros.
// El trabajo es fijo (no hay reloj): unos milisegundos, también en un estado mezclado, que no encuentra nada.
//
// Sirve para puzzles cuyo estado son los colores de las pegatinas y en los que vale cualquier orientación del resuelto:
// los estados se comparan renombrando los colores por orden de aparición, así que girar el puzzle entero no cuenta.

/**
 * @typedef {{ nombre: string, perm: ArrayLike<number>, eje: number | string, inverso: string }} GiroCorto
 *   perm: tras el giro, en i está lo que había en perm[i]; los giros del mismo eje conmutan
 */

/**
 * @param {{ resuelto: ArrayLike<number>, giros: GiroCorto[], radio: number, alcance: number }} def
 * @returns {{ resolver: (estado: ArrayLike<number>) => string[] | null, tam: () => number }}
 *   resolver: la solución más corta ([] si ya está resuelto), o null si está más lejos
 */
export function crearBusquedaCorta({ resuelto, giros, radio, alcance }) {
  const n = resuelto.length;
  const colores = Math.max(...Array.from(resuelto)) + 1;
  const etiqueta = new Int8Array(colores);
  // tras el giro g no se repite su eje con uno anterior de la lista (conmutan: basta un orden) ni con otro de la misma
  // capa, que daría un solo giro
  const siguientes = giros.map((g, i) => giros.map((_, j) => j).filter((j) => giros[j].eje !== g.eje || j > i));
  const todos = giros.map((_, i) => i);

  /** Huella (53 bits) del estado con los colores renombrados por orden de aparición. @param {ArrayLike<number>} e */
  function huella(e) {
    etiqueta.fill(-1);
    let a = 2166136261, b = 0x9747b28c, vistos = 0;
    for (let i = 0; i < n; i++) {
      const c = e[i];
      let x = etiqueta[c];
      if (x < 0) x = etiqueta[c] = vistos++;
      a = Math.imul(a ^ x, 16777619);
      b = Math.imul(b ^ (x + 31), 0x5bd1e995); b ^= b >>> 13;
    }
    return (a >>> 0) * 2097152 + ((b >>> 0) >>> 11);
  }
  /** @param {ArrayLike<number>} e @param {ArrayLike<number>} P */
  function girar(e, P) {
    const r = new Uint8Array(n);
    for (let i = 0; i < n; i++) r[i] = e[P[i]];
    return r;
  }

  /** huella -> secuencia de giros que lleva del resuelto a ese estado @type {Map<number, number[]> | null} */
  let tabla = null;
  function obtenerTabla() {
    if (tabla) return tabla;
    const t = new Map([[huella(resuelto), /** @type {number[]} */ ([])]]);
    let capa = [{ e: /** @type {ArrayLike<number>} */ (resuelto), movs: /** @type {number[]} */ ([]) }];
    for (let d = 0; d < radio; d++) {
      const sig = [];
      for (const { e, movs } of capa) for (const g of movs.length ? siguientes[movs[movs.length - 1]] : todos) {
        const f = girar(e, giros[g].perm), h = huella(f);
        if (t.has(h)) continue;
        const m = [...movs, g];
        t.set(h, m);
        sig.push({ e: f, movs: m });
      }
      capa = sig;
    }
    return (tabla = t);
  }

  /** @param {ArrayLike<number>} estado */
  function resolver(estado) {
    const t = obtenerTabla();
    /** @type {string[] | null} */
    let mejor = null;
    let capa = [{ e: estado, movs: /** @type {number[]} */ ([]) }];
    for (let d = 0; d <= alcance; d++) {
      if (mejor && d >= mejor.length) break;
      for (const { e, movs } of capa) {
        const vuelta = t.get(huella(e));
        if (!vuelta || (mejor && d + vuelta.length >= mejor.length)) continue;
        const sol = [...movs.map((g) => giros[g].nombre), ...vuelta.slice().reverse().map((g) => giros[g].inverso)];
        if (resuelve(estado, sol)) mejor = sol; // (dos estados con la misma huella: casi imposible, pero se comprueba)
      }
      if (d === alcance) break;
      const sig = [];
      for (const { e, movs } of capa) for (const g of movs.length ? siguientes[movs[movs.length - 1]] : todos) sig.push({ e: girar(e, giros[g].perm), movs: [...movs, g] });
      capa = sig;
    }
    return mejor;
  }
  const porNombre = new Map(giros.map((g) => [g.nombre, g.perm]));
  const huellaResuelto = huella(resuelto);
  /** @param {ArrayLike<number>} estado @param {string[]} sol */
  function resuelve(estado, sol) {
    const fin = sol.reduce((e, m) => girar(e, /** @type {ArrayLike<number>} */ (porNombre.get(m))), estado);
    if (huella(fin) !== huellaResuelto) return false;
    /** @type {Map<number, number>} */
    const color = new Map();
    for (let i = 0; i < n; i++) {
      if (!color.has(resuelto[i])) color.set(resuelto[i], fin[i]);
      else if (color.get(resuelto[i]) !== fin[i]) return false;
    }
    return true;
  }

  return { resolver, tam: () => obtenerTabla().size };
}
