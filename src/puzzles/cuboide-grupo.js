// Cuboides (noche 15): grupo de los giros, órbitas de las piezas, restricciones e identificación
// de un estado de colores. Genérico: vale para cualquier crearGeoCuboide(a, b, c).
//
// Convención de las permutaciones de este módulo (la de src/core/schreier.js): `img[p]` = adónde va
// la pegatina p. Un estado del grupo es la imagen de cada pegatina del resuelto.
//
// - G = grupo que generan los giros de búsqueda (geo.busqueda: los centros o una capa quedan fijos).
//   Cadena de Schreier–Sims (orden exacto, pertenencia, elemento uniforme).
// - Colocaciones: para cada pieza, la órbita de su tupla de pegatinas con G (dónde puede estar y
//   cómo). Si en cada hueco cabe de una sola forma, su orientación la decide la posición.
// - Restricciones: rasgos ℤ₂ de un estado (paridad de la permutación de cada órbita de huecos y,
//   en las órbitas en las que una pieza cabe de dos formas en cada hueco, la paridad de cuántas
//   están «volteadas»). Las combinaciones que ningún giro cambia son las restricciones (núcleo por
//   eliminación de Gauss). El orden del grupo calculado con Schreier–Sims coincide con el producto
//   de las disposiciones libres dividido entre 2^(restricciones): así se demuestra que no hay más.
// - Piezas iguales (a partir de 4 capas): dos piezas con los mismos colores pueden distinguirse por cómo
//   quedan los colores en cada hueco (las aristas laterales: como las «wings» del 4x4) o no distinguirse
//   nunca (los centros laterales: `iguales`). Al identificar, las elige la app: un emparejamiento de huecos y
//   piezas y, si hace falta, el intercambio de dos iguales que cumple las restricciones. Las restricciones en
//   las que interviene la paridad de unas piezas iguales no se ven (`restriccionesVisibles` = las demás).

import { crearCadena } from '../core/schreier.js';

/** Imagen (adónde va cada pegatina) a partir de la permutación de geo (nuevo[i] = viejo[P[i]]). */
export function imagenDe(P) {
  const img = new Int16Array(P.length);
  for (let i = 0; i < P.length; i++) img[P[i]] = i;
  return img;
}
const producto = (a, b) => { const r = new Int16Array(a.length); for (let i = 0; i < a.length; i++) r[i] = b[a[i]]; return r; };

/** Paridad (0/1) de una permutación dada como array (p[i] = imagen). */
function paridadDe(p) {
  const n = p.length, visto = new Uint8Array(n);
  let par = 0;
  for (let i = 0; i < n; i++) {
    if (visto[i]) continue;
    let j = i, largo = 0;
    while (!visto[j]) { visto[j] = 1; j = p[j]; largo++; }
    par ^= (largo - 1) & 1;
  }
  return par;
}

// 24 rotaciones de un cubito (matrices de signos con determinante +1) y las 24 simetrías impropias
const MATRICES = (() => {
  const r = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) for (let sg = 0; sg < 8; sg++) {
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let f = 0; f < 3; f++) M[f][p[f]] = (sg >> f) & 1 ? -1 : 1;
    const det = M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    r.push({ M, propia: det > 0 });
  }
  return r;
})();
const NORMAL_CARA = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const caraDeNormal = (v) => NORMAL_CARA.findIndex((n) => n[0] === v[0] && n[1] === v[1] && n[2] === v[2]);
const mulMV = (M, v) => [0, 1, 2].map((f) => M[f][0] * v[0] + M[f][1] * v[1] + M[f][2] * v[2]);

/**
 * @param {ReturnType<import('./cuboide-geo.js').crearGeoCuboide>} G geometría
 */
export function crearGrupoCuboide(G) {
  const n = G.n;
  const imgs = {};
  for (const [m, d] of Object.entries(G.movimientos)) imgs[m] = imagenDe(d.perm);
  const gens = G.busqueda.map((m) => imgs[m]);
  const cadena = crearCadena(n);
  for (const g of gens) cadena.incluir(g);
  const orden = cadena.orden();

  // rotaciones del puzzle entero (las 8 que conservan la forma en un cuboide no cúbico) y cuáles están en G
  const rotImgs = G.geo.rotaciones.map((P) => imagenDe(P));
  const rotEnG = rotImgs.filter((r) => cadena.contiene(r));

  // ---------- Colocaciones de cada pieza con G ----------
  const piezas = G.piezas;
  const huecoDe = G.piezaDePegatina;
  const colocaciones = piezas.map((p) => {
    const porHueco = new Map(); // hueco -> [tuplas]
    const vistos = new Set([p.pegatinas.join(',')]);
    const cola = [p.pegatinas.slice()];
    while (cola.length) {
      const t = cola.pop();
      const h = huecoDe[t[0]];
      if (!porHueco.has(h)) porHueco.set(h, []);
      porHueco.get(h).push(t);
      for (const g of gens) {
        const u = t.map((i) => g[i]);
        const k = u.join(',');
        if (!vistos.has(k)) { vistos.add(k); cola.push(u); }
      }
    }
    return porHueco;
  });
  // la posición de la pegatina de referencia (la primera) determina la colocación entera
  const tuplaDeRef = piezas.map((p, j) => {
    const m = new Map();
    for (const lista of colocaciones[j].values()) for (const t of lista) {
      if (m.has(t[0])) throw new Error(`Cuboide: la pieza ${p.nombre} tiene dos colocaciones con la misma pegatina de referencia`);
      m.set(t[0], t);
    }
    return m;
  });
  const movil = piezas.map((p, j) => colocaciones[j].size > 1 || colocaciones[j].get(j).length > 1);

  // órbitas de huecos: piezas con el mismo conjunto de huecos posibles
  const orbitas = [];
  piezas.forEach((p, j) => {
    const clave = [...colocaciones[j].keys()].sort((x, y) => x - y).join(',');
    let o = orbitas.find((x) => x.clave === clave);
    if (!o) { o = { clave, huecos: clave.split(',').map(Number), piezas: [], tipo: p.tipo }; orbitas.push(o); }
    o.piezas.push(j);
  });
  orbitas.forEach((o) => {
    // formas de colocar una pieza en cada hueco (igual para todos los huecos y piezas de la órbita)
    const formas = new Set(o.piezas.flatMap((j) => [...colocaciones[j].values()].map((l) => l.length)));
    if (formas.size !== 1) throw new Error('Cuboide: número de colocaciones distinto dentro de una órbita');
    o.formas = [...formas][0];
    o.movil = o.huecos.length > 1 || o.formas > 1;
  });

  // ---------- Rasgos ℤ₂ y restricciones ----------
  /** Rasgos de un estado del grupo dado por su imagen: [paridad por órbita de >1 hueco, volteos por órbita de 2 formas]. */
  const rasgosDef = [];
  orbitas.forEach((o, oi) => {
    if (o.huecos.length > 1) rasgosDef.push({ tipo: 'paridad', orbita: oi });
    if (o.formas === 2) rasgosDef.push({ tipo: 'volteo', orbita: oi });
  });
  /** Para un estado como imagen de pegatinas: hueco de cada pieza y si está volteada (ref fuera de la 1ª pegatina del hueco). */
  function huecosYVolteos(img) {
    const hueco = new Int16Array(piezas.length), volteo = new Uint8Array(piezas.length);
    piezas.forEach((p, j) => {
      const pos = img[p.pegatinas[0]];
      const h = huecoDe[pos];
      hueco[j] = h;
      volteo[j] = piezas[h].pegatinas[0] === pos ? 0 : 1;
    });
    return { hueco, volteo };
  }
  function rasgos(img) {
    const { hueco, volteo } = huecosYVolteos(img);
    return rasgosDef.map((r) => {
      const o = orbitas[r.orbita];
      if (r.tipo === 'volteo') return o.piezas.reduce((acc, j) => acc ^ volteo[j], 0);
      const idx = new Map(o.huecos.map((h, k) => [h, k]));
      return paridadDe(o.piezas.map((j) => idx.get(hueco[j])));
    });
  }
  // núcleo: combinaciones c (máscaras de rasgos) con c·v = 0 para el vector v de cada generador
  const R = rasgosDef.length;
  const filas = gens.map((g) => rasgos(g));
  const restricciones = nucleoZ2(filas, R).map((c) => ({ mascara: c, rasgos: c.map((b, k) => (b ? rasgosDef[k] : null)).filter(Boolean) }));
  // orden previsto si solo existen esas restricciones
  let previsto = 1n;
  for (const o of orbitas) {
    let f = 1n;
    for (let k = 2; k <= o.huecos.length; k++) f *= BigInt(k);
    previsto *= f * BigInt(o.formas) ** BigInt(o.piezas.length);
  }
  previsto /= 2n ** BigInt(restricciones.length);

  const incumple = (v) => (r) => r.mascara.reduce((acc, b, k) => acc ^ (b & v[k]), 0) === 1;

  // ---------- Identificación de un estado de colores ----------
  const resuelto = G.resuelto;
  const coloresPieza = piezas.map((p) => p.pegatinas.map((i) => resuelto[i]));
  const claveColores = (cs) => cs.slice().sort((x, y) => x - y).join(',');
  /** piezas con los mismos colores (casi siempre una) */
  const piezasPorColores = new Map();
  coloresPieza.forEach((cs, j) => {
    const k = claveColores(cs);
    if (!piezasPorColores.has(k)) piezasPorColores.set(k, []);
    piezasPorColores.get(k).push(j);
  });
  // piezas que no se distinguen nunca: mismos colores y exactamente las mismas colocaciones
  const claveColocaciones = (j) => coloresPieza[j].join(',') + '|' + [...tuplaDeRef[j].values()].map((t) => t.join(',')).sort().join(';');
  const porColocaciones = new Map();
  piezas.forEach((_, j) => {
    const k = claveColocaciones(j);
    if (!porColocaciones.has(k)) porColocaciones.set(k, []);
    porColocaciones.get(k).push(j);
  });
  const iguales = [...porColocaciones.values()].filter((l) => l.length > 1);
  /** Imagen con las piezas j y k (iguales) intercambiadas. */
  const intercambiadas = (img, j, k) => {
    const r = img.slice();
    piezas[j].pegatinas.forEach((p, i) => { const q = piezas[k].pegatinas[i]; r[p] = img[q]; r[q] = img[p]; });
    return r;
  };
  const identidad = Int16Array.from({ length: n }, (_, i) => i);
  /** Permutaciones de las piezas iguales entre sí (como imágenes; solo la identidad si no hay). */
  const permsIguales = iguales.reduce((lista, l) => {
    // todas las permutaciones de l: productos de intercambios (Fisher–Yates exhaustivo)
    let r = lista;
    for (let i = l.length - 1; i > 0; i--) r = r.flatMap((g) => l.slice(0, i + 1).map((_, q) => (q === i ? g : intercambiadas(g, l[i], l[q]))));
    return r;
  }, [identidad]);
  // un intercambio por cada órbita con piezas iguales: cambia solo la paridad de esa órbita
  const orbitaDe = (j) => orbitas.findIndex((o) => o.piezas.includes(j));
  const cambios = [...new Map(iguales.map((l) => [orbitaDe(l[0]), l.slice(0, 2)])).entries()].map(([orbita, par]) => ({ orbita, par }));
  const ocultas = new Set(cambios.map((x) => x.orbita));
  const visibles = rasgosDef.map((r, k) => (r.tipo === 'paridad' && ocultas.has(r.orbita) ? -1 : k)).filter((k) => k >= 0);
  // restricciones que se ven: el núcleo sin las paridades de las piezas iguales. (Una combinación c de los rasgos
  // visibles es una restricción si y solo si ampliada con ceros lo es: el mismo núcleo con esas columnas fuera.)
  const restriccionesVisibles = !cambios.length ? restricciones : nucleoZ2(filas.map((f) => visibles.map((k) => f[k])), visibles.length).map((c) => {
    const mascara = new Array(R).fill(0);
    c.forEach((b, i) => { mascara[visibles[i]] = b; });
    return { mascara, rasgos: mascara.map((b, k) => (b ? rasgosDef[k] : null)).filter(Boolean) };
  });
  /** Restricciones (que se ven) que no cumple un estado (imagen). */
  const incumplidas = (img) => restriccionesVisibles.filter(incumple(rasgos(img)));
  /** La misma disposición de colores con las piezas iguales elegidas para cumplir las restricciones (si se puede). */
  function elegirIguales(img) {
    for (let m = 0; m < 1 << cambios.length; m++) {
      let r = img;
      cambios.forEach(({ par }, k) => { if ((m >> k) & 1) r = intercambiadas(r, par[0], par[1]); });
      if (!restricciones.some(incumple(rasgos(r)))) return r;
    }
    return img;
  }
  /** Rotaciones del puzzle entero que dejan el puzzle resuelto a la vista con giros (con la elección de iguales que hace falta). */
  const rotVisibles = !iguales.length ? rotEnG : rotImgs.map((r) => permsIguales.map((q) => producto(q, r)).find((g) => cadena.contiene(g))).filter(Boolean);
  /** Posiciones que se distinguen a la vista, sin contar las rotaciones del puzzle entero. */
  const posiciones = () => orden / BigInt(permsIguales.filter((q) => cadena.contiene(q)).length) / BigInt(rotVisibles.length);

  /** ¿Se puede poner la pieza j en el hueco h con estos colores mediante un giro rígido (propia) o solo con un espejo? */
  function rigido(j, h, colores) {
    const pj = piezas[j], ph = piezas[h];
    if (pj.pegatinas.length !== ph.pegatinas.length) return null;
    const normJ = pj.pegatinas.map((i) => NORMAL_CARA[G.caraDe[i]]);
    const caraH = new Map(ph.pegatinas.map((i) => [G.caraDe[i], i]));
    let propia = false, impropia = false;
    for (const { M, propia: pr } of MATRICES) {
      let ok = true;
      for (let r = 0; r < normJ.length && ok; r++) {
        const f = caraDeNormal(mulMV(M, normJ[r]));
        const dest = caraH.get(f);
        if (dest === undefined || colores[dest] !== coloresPieza[j][r]) ok = false;
      }
      if (ok) { if (pr) propia = true; else impropia = true; }
    }
    return { propia, impropia };
  }

  /**
   * Identifica las piezas de un estado de colores (ya reetiquetado). Devuelve
   * { errores: [{ tipo, hueco, pieza, ... }], img (imagen de pegatinas si no hay errores) }.
   * Tipos de error: 'inexistente', 'repetida', 'falta', 'especular', 'orbita', 'orientacion', 'gemela' (dos
   * piezas de los mismos colores puestas como si fueran la misma) y 'reparto' (demasiadas piezas de los mismos colores
   * en los huecos de una órbita). En 'repetida' y 'reparto', `debe` = cuántas puede haber.
   */
  function identificar(colores) {
    const errores = [];
    const asignada = new Int16Array(piezas.length).fill(-1); // hueco -> pieza
    /** huecos que ocupa cada juego de colores (en el orden de su primera pieza) */
    const usos = new Map([...piezasPorColores.values()].map((l) => [l, []]));
    piezas.forEach((ph, h) => {
      const cs = ph.pegatinas.map((i) => colores[i]);
      const l = piezasPorColores.get(claveColores(cs));
      if (l === undefined) { errores.push({ tipo: 'inexistente', hueco: h, colores: cs }); return; }
      usos.get(l).push(h);
    });
    for (const [l, hs] of usos) {
      if (hs.length > l.length) errores.push({ tipo: 'repetida', pieza: l[0], veces: hs.length, debe: l.length });
      else if (hs.length < l.length && !errores.some((e) => e.tipo === 'inexistente')) errores.push({ tipo: 'falta', pieza: l[0] });
    }
    if (errores.length) return { errores, img: null };
    const cabe = (j, h) => (colocaciones[j].get(h) || []).some((u) => u.every((pos, r) => colores[pos] === coloresPieza[j][r]));
    for (const [l, hs] of usos) {
      if (l.length === 1) { asignada[hs[0]] = l[0]; continue; }
      // varias piezas con los mismos colores: emparejamiento de huecos y piezas (caminos de aumento)
      const huecoDeP = new Map(); // pieza -> hueco
      const aumentar = (h, vistas) => {
        for (const j of l) {
          if (vistas.has(j) || !cabe(j, h)) continue;
          vistas.add(j);
          if (!huecoDeP.has(j) || aumentar(huecoDeP.get(j), vistas)) { huecoDeP.set(j, h); return true; }
        }
        return false;
      };
      const sueltos = hs.filter((h) => !aumentar(h, new Set()));
      for (const [j, h] of huecoDeP) asignada[h] = j;
      const repartos = new Set(); // órbitas con piezas de más ya avisadas
      for (const h of sueltos) {
        const libres = l.filter((j) => !huecoDeP.has(j));
        const j = libres.find((x) => colocaciones[x].has(h));
        if (j !== undefined) {
          huecoDeP.set(j, h);
          // la que falta puede estar ahí, pero con los colores al revés; si no cabe ninguna así, su error, abajo
          if (l.some((x) => cabe(x, h))) errores.push({ tipo: 'gemela', hueco: h, pieza: j, veces: l.length });
          else asignada[h] = j;
          continue;
        }
        // las que faltan no van en esa capa (3x3x5: dos laterales y una del medio con los mismos colores)
        const o = orbitas.find((x) => x.huecos.includes(h));
        const debe = l.filter((x) => o.piezas.includes(x)).length;
        if (!debe) { huecoDeP.set(libres[0], h); asignada[h] = libres[0]; continue; } // (error de órbita, abajo)
        if (!repartos.has(o)) errores.push({ tipo: 'reparto', hueco: h, pieza: l[0], veces: hs.filter((x) => o.huecos.includes(x)).length, debe });
        repartos.add(o);
      }
    }
    const img = new Int16Array(n);
    piezas.forEach((ph, h) => {
      const j = asignada[h];
      if (j < 0) return; // (gemela o reparto: ya tiene su error)
      const lista = colocaciones[j].get(h);
      if (!lista) {
        const r = rigido(j, h, colores);
        if (r && !r.propia && r.impropia) errores.push({ tipo: 'especular', hueco: h, pieza: j });
        else errores.push({ tipo: 'orbita', hueco: h, pieza: j });
        return;
      }
      const t = lista.find((u) => u.every((pos, r) => colores[pos] === coloresPieza[j][r]));
      if (!t) {
        const r = rigido(j, h, colores);
        errores.push({ tipo: r && !r.propia && r.impropia ? 'especular' : 'orientacion', hueco: h, pieza: j, correcta: lista[0] });
        return;
      }
      piezas[j].pegatinas.forEach((home, r) => { img[home] = t[r]; });
    });
    return { errores, img: errores.length ? null : elegirIguales(img) };
  }

  /** Colores de un estado del grupo (imagen de pegatinas). */
  function coloresDe(img) {
    const c = new Array(n);
    for (let h = 0; h < n; h++) c[img[h]] = resuelto[h];
    return c;
  }

  return {
    imgs, gens, cadena, orden, rotImgs, rotEnG, colocaciones, tuplaDeRef, movil, orbitas, rasgosDef, rasgos,
    restricciones, restriccionesVisibles, previsto, incumplidas, iguales, permsIguales, rotVisibles, posiciones, identificar, coloresDe, coloresPieza, huecosYVolteos, producto,
  };
}

/** Núcleo (base) de la matriz `filas` (vectores de longitud R sobre ℤ₂): vectores c con fila·c = 0 para toda fila. */
function nucleoZ2(filas, R) {
  const M = filas.map((f) => f.slice());
  const piv = [];
  let r = 0;
  for (let col = 0; col < R && r < M.length; col++) {
    let k = r;
    while (k < M.length && !M[k][col]) k++;
    if (k === M.length) continue;
    [M[r], M[k]] = [M[k], M[r]];
    for (let i = 0; i < M.length; i++) if (i !== r && M[i][col]) for (let q = 0; q < R; q++) M[i][q] ^= M[r][q];
    piv.push(col);
    r++;
  }
  const libres = [];
  for (let col = 0; col < R; col++) if (!piv.includes(col)) libres.push(col);
  return libres.map((f) => {
    const c = new Array(R).fill(0);
    c[f] = 1;
    piv.forEach((col, i) => { if (M[i][f]) c[col] = 1; });
    return c;
  });
}
