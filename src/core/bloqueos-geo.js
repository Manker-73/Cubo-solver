// @ts-check
// Geometría de los bloques con números pequeños (sesión «análisis que no acaba», 10/12/2026).
//
// Un bloque es rígido, así que solo puede estar en las (como mucho) 24 colocaciones que salen de
// girar el cubo entero. La geometría (dónde está cada bloque) se guarda como un número de colocación
// por bloque y los giros son una tabla (giro, colocación) -> colocación, o -1 si el giro partiría el
// bloque. Comprobar la legalidad y girar es leer una casilla por bloque, en vez de una por pieza, y la
// tabla de geometrías va en arrays tipados en vez de objetos y textos: el BFS de 400.000 geometrías
// pasa de 4,7 s a 0,6 s y ocupa diez veces menos.
//
// El orden es el de siempre: las colocaciones se numeran en el orden de sus tuplas de posiciones, así
// que ordenar los números de los bloques de una misma clase da lo mismo que ordenar las tuplas
// (canonica, en bloqueos.js), y el BFS y el buscador recorren los nodos en el mismo orden que antes.
// De eso depende que las configuraciones de antes den los mismos scrambles con la misma semilla.

/**
 * @import { ModeloBloqueos } from './bloqueos.js'
 * @typedef {ReturnType<typeof crearCodigoGeometria>} CodigoGeometria
 * @typedef {ReturnType<typeof bfsColocaciones>} TablaColocaciones
 * @typedef {(X: Uint8Array, o: number) => number} Heuristica
 */

/** @param {ModeloBloqueos} mod */
export function crearCodigoGeometria(mod) {
  const { bloques, clases, MAPA, CAPA, nM } = mod;
  const nB = bloques.length;
  /** @type {number[]} */
  const ini = [0];
  for (const b of bloques) ini.push(ini[ini.length - 1] + b.piezas.length);
  const G0 = mod.geometriaDe(mod.resuelto);
  // Colocaciones de cada clase: las que alcanza un bloque suyo moviéndolo solo a él
  const porClase = clases.map((cl) => {
    const L = ini[cl.bloques[0] + 1] - ini[cl.bloques[0]];
    /** @type {Map<string, number>} */
    const dist = new Map(); // tupla -> distancia a la casa más cercana de un bloque de la clase
    /** @type {number[][]} */
    const lista = [];
    /** @type {number[][]} */
    let cola = [];
    for (const b of cl.bloques) {
      const t = Array.from(G0.subarray(ini[b], ini[b] + L)), k = t.join(',');
      if (!dist.has(k)) { dist.set(k, 0); cola.push(t); lista.push(t); }
    }
    for (let d = 1; cola.length; d++) {
      /** @type {number[][]} */
      const nueva = [];
      for (const t of cola) {
        for (let m = 0; m < nM; m++) {
          const C = CAPA[m], v = C[t[0]];
          if (t.some((p) => C[p] !== v)) continue;
          const u = t.map((p) => MAPA[m][p]), k = u.join(',');
          if (!dist.has(k)) { dist.set(k, d); nueva.push(u); lista.push(u); }
        }
      }
      cola = nueva;
    }
    lista.sort((a, b) => { for (let j = 0; j < L; j++) if (a[j] !== b[j]) return a[j] - b[j]; return 0; });
    const numero = new Map(lista.map((t, i) => [t.join(','), i]));
    return { L, lista, numero, dist: Int16Array.from(lista, (t) => /** @type {number} */ (dist.get(t.join(',')))) };
  });
  const nCol = Math.max(1, ...porClase.map((c) => c.lista.length));
  if (nCol > 255) throw new Error('bloques con demasiadas colocaciones');
  let ancho = 1; while (ancho < nCol) ancho *= 2;
  const giroClase = porClase.map(({ lista, numero }) => {
    const T = new Int16Array(nM * ancho).fill(-1);
    lista.forEach((t, i) => {
      for (let m = 0; m < nM; m++) {
        const C = CAPA[m], v = C[t[0]];
        if (!t.some((p) => C[p] !== v)) T[m * ancho + i] = /** @type {number} */ (numero.get(t.map((p) => MAPA[m][p]).join(',')));
      }
    });
    return T;
  });
  // giros legales de cada colocación, en bits (palabras de 32): los de una geometría son la
  // intersección de los de sus bloques, y casi siempre son pocos
  const nW = Math.ceil(nM / 32);
  const legalClase = giroClase.map((T) => {
    const L = new Int32Array(ancho * nW);
    for (let m = 0; m < nM; m++) for (let i = 0; i < ancho; i++) if (T[m * ancho + i] >= 0) L[i * nW + (m >> 5)] |= 1 << (m & 31);
    return L;
  });
  const legales = bloques.map((b) => legalClase[b.clase]);
  const giro = bloques.map((b) => giroClase[b.clase]);
  const distBloque = bloques.map((b) => porClase[b.clase].dist);
  // colocación de una tupla: candidatas por la posición de la primera ranura
  const porPrimera = porClase.map(({ lista }) => {
    /** @type {Map<number, number[]>} */
    const m = new Map();
    lista.forEach((t, i) => { const l = m.get(t[0]); if (l) l.push(i); else m.set(t[0], [i]); });
    return m;
  });
  /**
   * Geometría (posiciones de las ranuras, canónica o no) -> colocaciones, en el mismo orden. null si
   * algún bloque está donde no puede llegar ni moviéndolo solo a él.
   * @param {Int16Array} G
   */
  function codificar(G) {
    const x = new Uint8Array(nB);
    for (let b = 0; b < nB; b++) {
      const c = bloques[b].clase, { L, lista } = porClase[c], a = ini[b];
      let r = -1;
      for (const i of porPrimera[c].get(G[a]) || []) {
        const t = lista[i];
        let j = 1;
        while (j < L && t[j] === G[a + j]) j++;
        if (j === L) { r = i; break; }
      }
      if (r < 0) return null;
      x[b] = r;
    }
    return x;
  }
  /** Suma de las distancias de cada bloque a su casa más cercana (la heurística de siempre). @type {Heuristica} */
  const sumaBloques = (X, o) => { let s = 0; for (let b = 0; b < nB; b++) s += distBloque[b][X[o + b]]; return s; };
  return { nB, nM, nW, ancho, giro, legales, distBloque, codificar, sumaBloques, x0: /** @type {Uint8Array} */ (codificar(G0)), clases: clases.map((c) => c.bloques), multiples: clases.map((c) => c.bloques).filter((c) => c.length > 1) };
}

/**
 * Giro m sobre las colocaciones de unos bloques (por columnas): X[xo..] -> Y[yo..], canónico.
 * false si es ilegal (Y queda a medias). `multiples`: columnas de cada clase con más de un bloque.
 * @param {Int16Array[]} giro @param {number[][]} multiples @param {number} desde fila del giro en las tablas (m · ancho)
 * @param {Uint8Array} X @param {number} xo @param {Uint8Array} Y @param {number} yo
 */
function girar(giro, multiples, desde, X, xo, Y, yo) {
  for (let b = 0; b < giro.length; b++) {
    const v = giro[b][desde + X[xo + b]];
    if (v < 0) return false;
    Y[yo + b] = v;
  }
  for (const cs of multiples) {
    for (let i = 1; i < cs.length; i++) {
      const v = Y[yo + cs[i]];
      let j = i - 1;
      while (j >= 0 && Y[yo + cs[j]] > v) { Y[yo + cs[j + 1]] = Y[yo + cs[j]]; j--; }
      Y[yo + cs[j + 1]] = v;
    }
  }
  return true;
}

/**
 * Giros legales de la fila X[o..] en la palabra w (bits). Sin bloques, todos los que hay (nM).
 * @param {Int32Array[]} legales @param {number} nM @param {number} nW @param {number} w
 * @param {Uint8Array} X @param {number} o
 */
function bitsLegales(legales, nM, nW, w, X, o) {
  let r = w === nW - 1 && nM % 32 ? (1 << nM % 32) - 1 : -1;
  for (let b = 0; b < legales.length && r; b++) r &= legales[b][X[o + b] * nW + w];
  return r;
}

/** Giro m sobre una geometría suelta: colocaciones nuevas (canónicas) o null si es ilegal. @param {CodigoGeometria} cod @param {Uint8Array} x @param {number} m */
export function girarColocaciones(cod, x, m) {
  const y = new Uint8Array(cod.nB);
  return girar(cod.giro, cod.multiples, m * cod.ancho, x, 0, y, 0) ? y : null;
}

/** Tabla de filas de n bytes (direccionamiento abierto) que crece. @param {number} n */
function crearTablaFilas(n, inicial = 1 << 12) {
  let cap = inicial, X = new Uint8Array(cap * n), tam = 0;
  let tabla = new Int32Array(2 * cap).fill(-1), mascara = 2 * cap - 1;
  /** @param {Uint8Array} A @param {number} o */
  const huella = (A, o) => {
    let h = 2166136261;
    for (let b = 0; b < n; b++) h = Math.imul(h ^ A[o + b], 16777619);
    h ^= h >>> 15; h = Math.imul(h, 0x9E3779B1); h ^= h >>> 13;
    return h & mascara;
  };
  const T = {
    get X() { return X; },
    get tam() { return tam; },
    /** Índice de la fila A[o..o+n), o -1. @param {Uint8Array} A @param {number} o */
    buscar(A, o) {
      for (let i = huella(A, o); ; i = (i + 1) & mascara) {
        const j = tabla[i];
        if (j < 0) return -1;
        let b = 0;
        for (const q = j * n; b < n; b++) if (X[q + b] !== A[o + b]) break;
        if (b === n) return j;
      }
    },
    /** Añade una fila que no está; devuelve su índice. @param {Uint8Array} A @param {number} o */
    anadir(A, o) {
      if (tam === cap) {
        cap *= 2;
        const X2 = new Uint8Array(cap * n); X2.set(X); X = X2;
        tabla = new Int32Array(2 * cap).fill(-1); mascara = 2 * cap - 1;
        for (let j = 0; j < tam; j++) { let i = huella(X, j * n); while (tabla[i] >= 0) i = (i + 1) & mascara; tabla[i] = j; }
      }
      for (let b = 0; b < n; b++) X[tam * n + b] = A[o + b];
      let i = huella(A, o); while (tabla[i] >= 0) i = (i + 1) & mascara;
      tabla[i] = tam;
      return tam++;
    },
  };
  return T;
}

/**
 * BFS de las colocaciones de algunos bloques (todos: la tabla de geometrías; clases enteras de bloques:
 * el problema relajado sin los demás, que da cotas inferiores de la distancia). Al llegar al límite se
 * para del todo.
 * @param {CodigoGeometria} cod @param {number} limite
 * @param {{ bloques?: number[], aristas?: boolean, alProgreso?: (n: number) => void }} [opciones]
 *   bloques: índices (clases enteras; por defecto, todos); aristas: guardar las que no son del árbol
 */
export function bfsColocaciones(cod, limite, { bloques = cod.x0.reduce((a, _, i) => (a.push(i), a), /** @type {number[]} */ ([])), aristas: conAristas = false, alProgreso } = {}) {
  const n = bloques.length, { nW, ancho } = cod;
  const giro = bloques.map((b) => cod.giro[b]), legales = bloques.map((b) => cod.legales[b]);
  const multiples = cod.clases.filter((c) => c.length > 1 && bloques.includes(c[0])).map((c) => c.map((b) => bloques.indexOf(b)));
  const T = crearTablaFilas(n);
  let cap = 1 << 12;
  let dist = new Uint8Array(cap), padre = new Int32Array(cap), mov = new Int8Array(cap);
  let aristas = new Int32Array(conAristas ? 3 * 1024 : 0), nAr = 0;
  const y = new Uint8Array(n);
  bloques.forEach((b, i) => { y[i] = cod.x0[b]; });
  T.anadir(y, 0);
  padre[0] = -1; mov[0] = -1;
  let completo = true;
  expandir: for (let i = 0; i < T.tam; i++) {
    if (alProgreso && (i & 8191) === 0) alProgreso(T.tam);
    for (let w = 0; w < nW; w++) for (let bits = bitsLegales(legales, cod.nM, nW, w, T.X, i * n); bits; bits &= bits - 1) {
      const m = 32 * w + 31 - Math.clz32(bits & -bits);
      girar(giro, multiples, m * ancho, T.X, i * n, y, 0);
      const j = T.buscar(y, 0);
      if (j < 0) {
        if (T.tam >= limite) { completo = false; break expandir; }
        const k = T.anadir(y, 0);
        if (k === cap) {
          cap *= 2;
          const d2 = new Uint8Array(cap); d2.set(dist); dist = d2;
          const p2 = new Int32Array(cap); p2.set(padre); padre = p2;
          const m2 = new Int8Array(cap); m2.set(mov); mov = m2;
        }
        dist[k] = dist[i] + 1; padre[k] = i; mov[k] = m;
      } else if (conAristas && !(padre[j] === i && mov[j] === m)) {
        if (nAr + 3 > aristas.length) { const a = new Int32Array(2 * aristas.length); a.set(aristas); aristas = a; }
        aristas[nAr++] = i; aristas[nAr++] = m; aristas[nAr++] = j;
      }
    }
  }
  return envolverTabla(T, { n: T.tam, completo, bloques, dist, padre, mov, diametro: dist[T.tam - 1], aristas: aristas.subarray(0, nAr) });
}

/**
 * @param {ReturnType<typeof crearTablaFilas>} T
 * @param {{ n: number, completo: boolean, bloques: number[], dist: Uint8Array, padre: Int32Array, mov: Int8Array, diametro: number, aristas: Int32Array }} datos
 */
function envolverTabla(T, datos) {
  const n = datos.bloques.length;
  return {
    ...datos,
    /** Índice de las colocaciones A[o..] (ya reducidas a `bloques`), o -1. @param {Uint8Array} A @param {number} o */
    buscar: (A, o) => T.buscar(A, o),
    /** Las colocaciones del nodo i. @param {number} i */
    fila: (i) => T.X.subarray(i * n, i * n + n),
  };
}

/** Lo que hay que guardar de una tabla (sin las aristas, que solo hacen falta al analizar). @param {TablaColocaciones} t */
export function datosDeTabla(t) {
  const f = t.bloques.length, X = new Uint8Array(t.n * f);
  for (let i = 0; i < t.n; i++) X.set(t.fila(i), i * f);
  return { n: t.n, completo: t.completo, bloques: t.bloques, diametro: t.diametro, X, dist: t.dist.slice(0, t.n), padre: t.padre.slice(0, t.n), mov: t.mov.slice(0, t.n) };
}
/** La tabla de unos datos guardados. @param {ReturnType<typeof datosDeTabla>} d @returns {TablaColocaciones} */
export function tablaDesdeDatos({ X, ...d }) {
  let cap = 1 << 12;
  while (cap < d.n) cap *= 2;
  const f = d.bloques.length, T = crearTablaFilas(f, cap);
  for (let i = 0; i < d.n; i++) T.anadir(X, i * f);
  return envolverTabla(T, { ...d, aristas: new Int32Array(0) });
}

/**
 * Distancias exactas con solo algunos bloques («bases de patrones» de la geometría): cada una es una
 * cota inferior de la distancia de la geometría entera, y su suma, una buena guía. Cada patrón empieza
 * por la primera clase (las de bloques más grandes, antes) que aún no está en ninguno y añade clases
 * mientras la tabla completa quepa en `limite`.
 * @param {ModeloBloqueos} mod @param {CodigoGeometria} cod
 * @param {{ limite?: number, maximo?: number }} [opciones]
 */
export function crearPatrones(mod, cod, { limite = 80000, maximo = 4 } = {}) {
  const orden = mod.clases.map((c) => c.id).sort((a, b) => mod.clases[b].rep.piezas.length - mod.clases[a].rep.piezas.length || a - b);
  const cubiertas = new Set();
  /** @type {TablaColocaciones[]} */
  const tablas = [];
  const columnas = (/** @type {number[]} */ cls) => cls.flatMap((c) => mod.clases[c].bloques).sort((a, b) => a - b);
  while (tablas.length < maximo && cubiertas.size < orden.length) {
    const semilla = /** @type {number} */ (orden.find((c) => !cubiertas.has(c)));
    const resto = orden.filter((c) => c !== semilla);
    const candidatas = resto.filter((c) => !cubiertas.has(c)).concat(resto.filter((c) => cubiertas.has(c)));
    let dentro = [semilla];
    let tabla = bfsColocaciones(cod, limite, { bloques: columnas(dentro) });
    let fallos = 0;
    for (const c of candidatas) {
      if (fallos >= 1) break;
      const t = bfsColocaciones(cod, limite, { bloques: columnas(dentro.concat([c])) });
      if (!t.completo) { fallos++; continue; }
      dentro = dentro.concat([c]); tabla = t;
    }
    dentro.forEach((c) => cubiertas.add(c));
    tablas.push(tabla);
  }
  return usarTablasPatrones(cod, tablas);
}

/** Las heurísticas de unas tablas de patrones ya hechas. @param {CodigoGeometria} cod @param {TablaColocaciones[]} tablas */
export function usarTablasPatrones(cod, tablas) {
  const tmp = new Uint8Array(cod.nB);
  /** @param {TablaColocaciones} t @param {Uint8Array} X @param {number} o */
  const distancia = (t, X, o) => {
    const bs = t.bloques;
    for (let i = 0; i < bs.length; i++) tmp[i] = X[o + bs[i]];
    const j = t.buscar(tmp, 0);
    return j < 0 ? t.diametro + 1 : t.dist[j];
  };
  return {
    tablas,
    /** @type {Heuristica} */
    suma: (X, o) => { let s = 0; for (const t of tablas) s += distancia(t, X, o); return s; },
    /** Cota inferior de la distancia a la geometría resuelta. @type {Heuristica} */
    cotaInferior: (X, o) => { let s = 0; for (const t of tablas) s = Math.max(s, distancia(t, X, o)); return s; },
  };
}

/**
 * Búsqueda «best-first» con f = g + peso·h desde una geometría hasta cualquiera de la tabla (la bola).
 * No da el camino más corto, sino uno legal. null si no llega en maxNodos geometrías vistas o si
 * `cortar()` (se mira cada 256 nodos) dice que pare.
 * @param {CodigoGeometria} cod @param {TablaColocaciones} bola @param {Uint8Array} x @param {Heuristica} h
 * @param {{ peso?: number, maxNodos?: number, cortar?: () => boolean, gasto?: { nodos: number } }} [opciones]
 *   gasto: se le suman las geometrías vistas (para presupuestos en pasos)
 * @returns {{ movs: number[], nodo: number, nodos: number } | null}
 */
export function buscarCaminoABola(cod, bola, x, h, { peso = 2, maxNodos = 2000000, cortar, gasto } = {}) {
  const n = cod.nB, { nW, ancho, giro, legales } = cod;
  const enBola = bola.buscar(x, 0);
  if (enBola >= 0) return { movs: [], nodo: enBola, nodos: 0 };
  const { multiples } = cod;
  const T = crearTablaFilas(n);
  let cap = 1 << 12;
  let g = new Int32Array(cap), padre = new Int32Array(cap), mov = new Int8Array(cap);
  T.anadir(x, 0); padre[0] = -1; mov[0] = -1;
  /** @type {number[][]} */
  const cubos = [];
  /** @param {number} f @param {number} i */
  const meter = (f, i) => { (cubos[f] || (cubos[f] = [])).push(i); };
  meter(peso * h(x, 0), 0);
  const y = new Uint8Array(n);
  let f = 0, nodos = 0;
  try {
    for (;;) {
      while (f < cubos.length && !(cubos[f] && cubos[f].length)) f++;
      if (f >= cubos.length) return null; // (componente entera recorrida: no debería pasar)
      if ((++nodos & 255) === 0 && (T.tam > maxNodos || (cortar && cortar()))) return null;
      const i = /** @type {number} */ (cubos[f].pop());
      for (let w = 0; w < nW; w++) for (let bits = bitsLegales(legales, cod.nM, nW, w, T.X, i * n); bits; bits &= bits - 1) {
        const m = 32 * w + 31 - Math.clz32(bits & -bits);
        girar(giro, multiples, m * ancho, T.X, i * n, y, 0);
        if (T.buscar(y, 0) >= 0) continue;
        const k = T.anadir(y, 0);
        if (k === cap) {
          cap *= 2;
          const g2 = new Int32Array(cap); g2.set(g); g = g2;
          const p2 = new Int32Array(cap); p2.set(padre); padre = p2;
          const m2 = new Int8Array(cap); m2.set(mov); mov = m2;
        }
        g[k] = g[i] + 1; padre[k] = i; mov[k] = m;
        const b = bola.buscar(y, 0);
        if (b >= 0) {
          /** @type {number[]} */
          const movs = [];
          for (let q = k; q > 0; q = padre[q]) movs.push(mov[q]);
          return { movs: movs.reverse(), nodo: b, nodos };
        }
        const fk = g[k] + peso * h(y, 0);
        if (fk < f) f = fk;
        meter(fk, k);
      }
    }
  } finally { if (gasto) gasto.nodos += T.tam; }
}

/**
 * Búsqueda en haz: avanza giro a giro desde x quedándose en cada nivel con las `ancho` geometrías de
 * menor h, hasta tocar la bola. Con la suma de las bases de patrones llega donde el A* con peso agota
 * millones de nodos, en tiempo y memoria acotados (ancho · profundidad). Determinista.
 * @param {CodigoGeometria} cod @param {TablaColocaciones} bola @param {Uint8Array} x @param {Heuristica} h
 * @param {{ ancho: number, maxNodos?: number, profundidad?: number, cortar?: () => boolean, gasto?: { nodos: number } }} opciones
 * @returns {{ movs: number[], nodo: number, nodos: number } | null}
 */
export function buscarCaminoEnHaz(cod, bola, x, h, { ancho: W, maxNodos = 2000000, profundidad = 400, cortar, gasto }) {
  const n = cod.nB, { nW, ancho, giro, legales, multiples } = cod;
  const enBola = bola.buscar(x, 0);
  if (enBola >= 0) return { movs: [], nodo: enBola, nodos: 0 };
  const T = crearTablaFilas(n);
  /** @type {number[]} */
  const padre = [-1], mov = [-1];
  T.anadir(x, 0);
  const y = new Uint8Array(n);
  let frontera = [0], nodos = 0;
  try {
    for (let d = 1; d <= profundidad; d++) {
      /** @type {number[][]} */
      const cubos = [];
      let nuevos = 0;
      for (const i of frontera) {
        if ((++nodos & 255) === 0 && (T.tam > maxNodos || (cortar && cortar()))) return null;
        for (let w = 0; w < nW; w++) for (let bits = bitsLegales(legales, cod.nM, nW, w, T.X, i * n); bits; bits &= bits - 1) {
          const m = 32 * w + 31 - Math.clz32(bits & -bits);
          girar(giro, multiples, m * ancho, T.X, i * n, y, 0);
          if (T.buscar(y, 0) >= 0) continue;
          const k = T.anadir(y, 0);
          padre.push(i); mov.push(m);
          const b = bola.buscar(y, 0);
          if (b >= 0) {
            /** @type {number[]} */
            const movs = [];
            for (let q = k; q > 0; q = padre[q]) movs.push(mov[q]);
            return { movs: movs.reverse(), nodo: b, nodos };
          }
          const v = h(y, 0);
          (cubos[v] || (cubos[v] = [])).push(k);
          nuevos++;
        }
      }
      if (!nuevos) return null;
      frontera = [];
      for (const c of cubos) {
        if (!c) continue;
        for (const k of c) { if (frontera.length >= W) break; frontera.push(k); }
        if (frontera.length >= W) break;
      }
    }
    return null;
  } finally { if (gasto) gasto.nodos += T.tam; }
}

/**
 * Paseo al azar perezoso de la geometría sola (sin las piezas): `pasos` intentos de giro al azar desde
 * x; los ilegales no hacen nada. @param {CodigoGeometria} cod @param {Uint8Array} x @param {() => number} rng @param {number} pasos
 */
export function paseoGeometria(cod, x, rng, pasos) {
  const { nB, nM, ancho, giro } = cod;
  const r = x.slice();
  for (let i = 0; i < pasos; i++) {
    const desde = Math.floor(rng() * nM) * ancho;
    let b = 0;
    while (b < nB && giro[b][desde + r[b]] >= 0) b++;
    if (b === nB) for (b = 0; b < nB; b++) r[b] = giro[b][desde + r[b]];
  }
  for (const cs of cod.multiples) { const v = cs.map((b) => r[b]).sort((p, q) => p - q); cs.forEach((b, i) => { r[b] = v[i]; }); }
  return r;
}
