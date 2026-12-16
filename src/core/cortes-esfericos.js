// @ts-check
// Cortes esféricos (noche 19, Clover Cube): un cubo cortado por esferas. Genérico: no sabe de ningún puzzle.
// Viene de los prototipos de la investigación (rama `investigacion/clover`, `geo.mjs` y `malla.mjs`;
// docs/investigacion-clover.md, secciones 1.2 y 4).
//
// Modelo: cubo [−m, m]³ y una lista de esferas (centro, radio). Lo que gira con el corte e es lo que queda DENTRO
// de su esfera. La FIRMA de un punto es la máscara de las esferas que lo contienen: dos puntos de la misma pieza
// tienen la misma firma (en el modelo ideal, cada firma es una pieza: lo comprueba el puzzle).
//
// Da:
//  - pegatinas: las regiones de cada cara del cubo con la misma firma, con una MALLA ya teselada (rejilla
//    adaptativa: celdas finas solo donde pasa un arco; cada triángulo que cruza un arco se recorta por la
//    superficie implícita, con el punto de corte exacto sobre la cuerda), la normal de la cara y, por vértice, la
//    distancia al borde de la pegatina (para dibujar el borde negro en el sombreador);
//  - caras de corte: los trozos de cada esfera dentro del cubo, por firma del lado de fuera, con normales de la
//    esfera. Cada trozo separa la pieza de dentro (firma m + e) de la de fuera (firma m): el dibujo lo pone dos
//    veces, una con cada pieza, y se ve cuando un giro deja hueco.
//  - el CENTRO de cada región sale de muestrear una rejilla simétrica (centros de celda en la cara; θ, φ con un
//    número par de pasos en φ en la esfera), no de la malla: así un giro que es simetría del cubo lleva el centro
//    de una región exactamente al de otra (la regla de giro3D de los tests compara centros).
//
// Pensado para el jumbling (noche B): las regiones se describen por firma y las mallas se pueden girar con la
// postura de cada pieza; los planos (Helicopter) serían el caso límite de una esfera muy grande.

/** @typedef {[number, number, number]} V3 */
/** @typedef {{ nombre: string, centro: V3, radio: number, referencia?: V3 }} CorteEsferico */
/** @typedef {{ posiciones: Float32Array, normales: Float32Array, borde: Float32Array }} MallaTeselada */
/**
 * @typedef {{ cara: number, normal: V3, firma: number, centro: V3, area: number, malla: MallaTeselada, puntos: V3[] }} RegionCara
 * @typedef {{ corte: number, firmaFuera: number, centro: V3, area: number, malla: MallaTeselada }} TrozoCorte
 */

const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @returns {V3} */
const sub = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** @returns {V3} */
const cross = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (/** @type {number[]} */ a) => Math.sqrt(dot(a, a));
/** @returns {V3} */
const unit = (/** @type {number[]} */ a) => { const n = norma(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };

/** Caras del cubo en el orden de los puzzles de pegatinas (U R F D L B) con dos ejes del plano (u × v = normal). */
export const CARAS_CUBO = /** @type {Array<{ nombre: string, normal: V3, u: V3, v: V3 }>} */ ([
  { nombre: 'U', normal: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { nombre: 'R', normal: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { nombre: 'F', normal: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { nombre: 'D', normal: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { nombre: 'L', normal: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { nombre: 'B', normal: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
]);

/**
 * Corta un polígono convexo por g = 0 (g < 0 = dentro). `cortar(a, b, ga, gb)` da el punto del borde.
 * @template P
 * @param {P[]} pol @param {number[]} g @param {(a: P, b: P, ga: number, gb: number) => P} cortar
 * @returns {[P[], P[]]} [dentro, fuera]
 */
function partir(pol, g, cortar) {
  /** @type {P[]} */
  const dentro = [];
  /** @type {P[]} */
  const fuera = [];
  const n = pol.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = pol[i], ga = g[i], gb = g[j];
    (ga < 0 ? dentro : fuera).push(a);
    if ((ga < 0) !== (gb < 0)) { const x = cortar(a, pol[j], ga, gb); dentro.push(x); fuera.push(x); }
  }
  return [dentro, fuera];
}

/** Raíz en [0, 1] de |p + t·d − c|² = r² (cuerda que cruza la esfera) o, si no hay, interpolación lineal. */
function raizCuerda(/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ c, /** @type {number} */ r2, /** @type {number} */ ga, /** @type {number} */ gb) {
  const d = sub(q, p), w = sub(p, c);
  const A = dot(d, d), B = 2 * dot(w, d), C = dot(w, w) - r2;
  const disc = B * B - 4 * A * C;
  if (A > 0 && disc >= 0) {
    const s = Math.sqrt(disc);
    for (const t of [(-B - s) / (2 * A), (-B + s) / (2 * A)]) if (t >= -1e-9 && t <= 1 + 1e-9) return Math.min(1, Math.max(0, t));
  }
  return ga / (ga - gb);
}

/**
 * @param {{ cortes: CorteEsferico[], mitad?: number }} def
 */
export function crearCortesEsfericos({ cortes, mitad = 1 }) {
  const n = cortes.length;
  if (n > 30) throw new Error('Cortes esféricos: como mucho 30 esferas (firma de 30 bits).');
  const R2 = cortes.map((c) => c.radio * c.radio);
  /** Máscara de las esferas que contienen el punto x. @param {number[]} x */
  function firma(x) {
    let m = 0;
    for (let e = 0; e < n; e++) {
      const c = cortes[e].centro, dx = x[0] - c[0], dy = x[1] - c[1], dz = x[2] - c[2];
      if (dx * dx + dy * dy + dz * dz < R2[e]) m |= 1 << e;
    }
    return m;
  }

  /**
   * (Borde de la pegatina) La distancia al borde se interpola en cada triángulo: una arista entre dos vértices del borde
   * que cruza por dentro (p. ej. de un arco al lado de la cara) saldría oscura entera. Se parte cada arista cuyo punto
   * medio esté lejos de lo interpolado (hasta 4 veces); la decisión depende solo de la arista, así que los dos
   * triángulos que la comparten la parten igual y no se abren grietas.
   * @param {number[]} tri  (u, v) de cada vértice, 6 números por triángulo
   * @param {(a: number, b: number) => number} borde
   */
  function partirAristas(tri, borde) {
    /** @param {number[]} p @param {number[]} q */
    const mal = (p, q) => {
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      return Math.abs(borde(m[0], m[1]) - (borde(p[0], p[1]) + borde(q[0], q[1])) / 2) > 0.008 && Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.004;
    };
    /** @type {number[]} */
    const res = [];
    /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number} d */
    const tri3 = (a, b, c, d) => {
      const m = [[a, b], [b, c], [c, a]].map(([p, q]) => (d < 4 && mal(p, q) ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : null));
      const k = m.filter(Boolean).length;
      if (!k) { res.push(a[0], a[1], b[0], b[1], c[0], c[1]); return; }
      // girar para que la primera arista partida sea a-b
      if (!m[0]) { if (m[1]) { tri3(b, c, a, d); return; } tri3(c, a, b, d); return; }
      const [mab, mbc, mca] = /** @type {(number[] | null)[]} */ (m);
      const ab = /** @type {number[]} */ (mab);
      if (mbc && mca) { tri3(a, ab, mca, d + 1); tri3(ab, b, mbc, d + 1); tri3(mca, mbc, c, d + 1); tri3(ab, mbc, mca, d + 1); return; }
      if (mbc) { tri3(a, ab, c, d + 1); tri3(ab, b, mbc, d + 1); tri3(ab, mbc, c, d + 1); return; }
      if (mca) { tri3(a, ab, mca, d + 1); tri3(ab, b, c, d + 1); tri3(ab, c, mca, d + 1); return; }
      tri3(a, ab, c, d + 1); tri3(ab, b, c, d + 1);
    };
    for (let i = 0; i < tri.length; i += 6) tri3([tri[i], tri[i + 1]], [tri[i + 2], tri[i + 3]], [tri[i + 4], tri[i + 5]], 0);
    return res;
  }

  /**
   * Regiones de las caras del cubo (pegatinas). `base` celdas por lado y `profundidad` subdivisiones de las
   * celdas que cruza un arco (con profundidad 0, rejilla uniforme: sin uniones en T, que dejan grietas en el dibujo);
   * `muestras` por lado para el centro y el área.
   * @param {{ base?: number, profundidad?: number, muestras?: number }} [op]
   * @returns {RegionCara[]}
   */
  function regionesCaras({ base = 8, profundidad = 3, muestras = 160 } = {}) {
    /** @type {RegionCara[]} */
    const res = [];
    CARAS_CUBO.forEach((cara, ic) => {
      const N = cara.normal, U = cara.u, V = cara.v;
      const P3 = (/** @type {number} */ a, /** @type {number} */ b) => /** @type {V3} */ ([0, 1, 2].map((k) => N[k] * mitad + U[k] * a + V[k] * b));
      // círculos de las esferas sobre el plano de la cara
      /** @type {Array<{ e: number, cu: number, cv: number, rho: number, rho2: number }>} */
      const circ = [];
      for (let e = 0; e < n; e++) {
        const c = cortes[e].centro, t = dot(c, N) - mitad, rho2 = R2[e] - t * t;
        if (rho2 > 1e-9) circ.push({ e, cu: dot(c, U), cv: dot(c, V), rho: Math.sqrt(rho2), rho2 });
      }
      const cruza = (/** @type {number} */ u0, /** @type {number} */ v0, /** @type {number} */ u1, /** @type {number} */ v1) => circ.filter((c) => {
        const du = Math.max(u0 - c.cu, 0, c.cu - u1), dv = Math.max(v0 - c.cv, 0, c.cv - v1);
        const dmin = Math.hypot(du, dv), dmax = Math.hypot(Math.max(Math.abs(u0 - c.cu), Math.abs(u1 - c.cu)), Math.max(Math.abs(v0 - c.cv), Math.abs(v1 - c.cv)));
        return dmin <= c.rho && c.rho <= dmax;
      });
      /** @type {Map<number, number[]>} firma -> triángulos (u, v por vértice, 6 números por triángulo) */
      const porFirma = new Map();
      /** @param {number[][]} pol @param {typeof circ} cs */
      const emitir = (pol, cs) => {
        // recortar por cada círculo que cruza la celda
        /** @type {number[][][]} */
        let trozos = [pol];
        for (const c of cs) {
          /** @type {number[][][]} */
          const sig = [];
          for (const t of trozos) {
            const g = t.map((p) => (p[0] - c.cu) ** 2 + (p[1] - c.cv) ** 2 - c.rho2);
            if (g.every((x) => x < 0) || g.every((x) => x >= 0)) { sig.push(t); continue; }
            const cc = [c.cu, c.cv, 0];
            const [a, b] = partir(t, g, (p, q, ga, gb) => {
              const s = raizCuerda([p[0], p[1], 0], [q[0], q[1], 0], cc, c.rho2, ga, gb);
              return [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
            });
            if (a.length >= 3) sig.push(a);
            if (b.length >= 3) sig.push(b);
          }
          trozos = sig;
        }
        for (const t of trozos) {
          const cu = t.reduce((s, p) => s + p[0], 0) / t.length, cv = t.reduce((s, p) => s + p[1], 0) / t.length;
          const f = firma(P3(cu, cv));
          let l = porFirma.get(f);
          if (!l) { l = []; porFirma.set(f, l); }
          for (let i = 1; i + 1 < t.length; i++) l.push(t[0][0], t[0][1], t[i][0], t[i][1], t[i + 1][0], t[i + 1][1]);
        }
      };
      /** @param {number} u0 @param {number} v0 @param {number} u1 @param {number} v1 @param {number} d */
      const celda = (u0, v0, u1, v1, d) => {
        const cs = cruza(u0, v0, u1, v1);
        if (cs.length && d < profundidad) {
          const um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
          celda(u0, v0, um, vm, d + 1); celda(um, v0, u1, vm, d + 1); celda(u0, vm, um, v1, d + 1); celda(um, vm, u1, v1, d + 1);
          return;
        }
        emitir([[u0, v0], [u1, v0], [u1, v1]], cs);
        emitir([[u0, v0], [u1, v1], [u0, v1]], cs);
      };
      const h = 2 * mitad / base;
      for (let i = 0; i < base; i++) for (let j = 0; j < base; j++) celda(-mitad + i * h, -mitad + j * h, -mitad + (i + 1) * h, -mitad + (j + 1) * h, 0);
      // centro y área por muestreo (rejilla de centros de celda: simétrica)
      /** @type {Map<number, { s: number[], k: number }>} */
      const acum = new Map();
      const hm = 2 * mitad / muestras;
      for (let i = 0; i < muestras; i++) for (let j = 0; j < muestras; j++) {
        const x = P3(-mitad + (i + 0.5) * hm, -mitad + (j + 0.5) * hm);
        const f = firma(x);
        let a = acum.get(f);
        if (!a) { a = { s: [0, 0, 0], k: 0 }; acum.set(f, a); }
        a.s[0] += x[0]; a.s[1] += x[1]; a.s[2] += x[2]; a.k++;
      }
      const borde = (/** @type {number} */ a, /** @type {number} */ b) => {
        let d = Math.min(mitad - Math.abs(a), mitad - Math.abs(b));
        for (const c of circ) d = Math.min(d, Math.abs(Math.hypot(a - c.cu, b - c.cv) - c.rho));
        return Math.max(0, d);
      };
      for (const f of [...porFirma.keys()].sort((x, y) => x - y)) {
        const a = acum.get(f);
        if (!a) continue; // resto numérico sin área
        const tri = partirAristas(/** @type {number[]} */ (porFirma.get(f)), borde);
        const nv = tri.length / 2;
        const posiciones = new Float32Array(nv * 3), normales = new Float32Array(nv * 3), bordes = new Float32Array(nv);
        for (let v = 0; v < nv; v++) {
          posiciones.set(P3(tri[2 * v], tri[2 * v + 1]), v * 3);
          normales.set(N, v * 3);
          bordes[v] = borde(tri[2 * v], tri[2 * v + 1]);
        }
        const centro = /** @type {V3} */ (a.s.map((x) => x / /** @type {{ k: number }} */ (a).k));
        // contorno aproximado (para elegir sin malla y para el centro de respaldo): vértices del borde por ángulo
        const cu = dot(centro, U), cv = dot(centro, V);
        /** @type {Map<string, number[]>} */
        const enBorde = new Map();
        for (let v = 0; v < nv; v++) if (bordes[v] < 1e-6) enBorde.set(tri[2 * v].toFixed(4) + ',' + tri[2 * v + 1].toFixed(4), [tri[2 * v], tri[2 * v + 1]]);
        const puntos = [...enBorde.values()].sort((p, q) => Math.atan2(p[1] - cv, p[0] - cu) - Math.atan2(q[1] - cv, q[0] - cu)).map((p) => P3(p[0], p[1]));
        res.push({ cara: ic, normal: N, firma: f, centro, area: a.k * hm * hm, malla: { posiciones, normales, borde: bordes }, puntos });
      }
    });
    return res;
  }

  /**
   * Trozos de cada esfera dentro del cubo, agrupados por la firma del lado de fuera (sin el bit de la esfera).
   * Rejilla (θ, φ) alrededor del eje que va del centro de la esfera al del cubo, con `base`×2·`base` celdas y
   * `profundidad` subdivisiones donde la cruza un borde (otra esfera o una cara del cubo).
   * @param {{ base?: number, profundidad?: number, muestras?: number, areaMinima?: number }} [op]
   * @returns {TrozoCorte[]}
   */
  function trozosCortes({ base = 8, profundidad = 2, muestras = 64, areaMinima = 1e-4 } = {}) {
    /** @type {TrozoCorte[]} */
    const res = [];
    const planos = CARAS_CUBO.map((c) => c.normal);
    for (let e = 0; e < n; e++) {
      const C = cortes[e].centro, r = cortes[e].radio;
      const w = norma(C) > 1e-9 ? unit(sub([0, 0, 0], C)) : /** @type {V3} */ ([0, 0, 1]);
      let ref = cortes[e].referencia || /** @type {V3} */ (Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]);
      ref = unit(sub(ref, w.map((x) => x * dot(ref, w))));
      const t3 = cross(w, ref);
      const S = (/** @type {number} */ th, /** @type {number} */ ph) => /** @type {V3} */ ([0, 1, 2].map((k) => C[k] + r * (Math.cos(th) * w[k] + Math.sin(th) * (Math.cos(ph) * ref[k] + Math.sin(ph) * t3[k]))));
      const proyectar = (/** @type {number[]} */ x) => { const d = unit(sub(x, C)); return /** @type {V3} */ ([C[0] + r * d[0], C[1] + r * d[1], C[2] + r * d[2]]); };
      // funciones de borde: caras del cubo (g = x·n − m) y las otras esferas
      /** @type {Array<(x: number[]) => number>} */
      const fun = [];
      /** @type {Array<(p: number[], q: number[], ga: number, gb: number) => number>} */
      const raiz = [];
      for (const pn of planos) { fun.push((x) => dot(x, pn) - mitad); raiz.push((p, q, ga, gb) => ga / (ga - gb)); }
      for (let f = 0; f < n; f++) {
        if (f === e) continue;
        const Cf = cortes[f].centro, r2 = R2[f];
        fun.push((x) => (x[0] - Cf[0]) ** 2 + (x[1] - Cf[1]) ** 2 + (x[2] - Cf[2]) ** 2 - r2);
        raiz.push((p, q, ga, gb) => raizCuerda(p, q, Cf, r2, ga, gb));
      }
      const dentroCubo = (/** @type {number[]} */ x, tol = 0) => Math.abs(x[0]) <= mitad + tol && Math.abs(x[1]) <= mitad + tol && Math.abs(x[2]) <= mitad + tol;
      /** @type {Map<number, number[]>} firma de fuera -> posiciones (9 números por triángulo) */
      const porFirma = new Map();
      /** @param {V3[]} pol */
      const emitir = (pol) => {
        /** @type {V3[][]} */
        let trozos = [pol];
        fun.forEach((g, k) => {
          /** @type {V3[][]} */
          const sig = [];
          for (const t of trozos) {
            const gv = t.map(g);
            if (gv.every((x) => x < 0) || gv.every((x) => x >= 0)) {
              // fuera del cubo entero: se tira
              if (k < 6 && gv.every((x) => x >= 0)) continue;
              sig.push(t); continue;
            }
            const [a, b] = partir(t, gv, (p, q, ga, gb) => { const s = raiz[k](p, q, ga, gb); return proyectar([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s]); });
            if (a.length >= 3) sig.push(a);
            if (b.length >= 3 && k >= 6) sig.push(b); // lo que queda fuera de una cara del cubo, fuera
          }
          trozos = sig;
        });
        for (const t of trozos) {
          const c = proyectar([0, 1, 2].map((k) => t.reduce((s, p) => s + p[k], 0) / t.length));
          if (!dentroCubo(c, 1e-9)) continue;
          const f = firma(c) & ~(1 << e);
          let l = porFirma.get(f);
          if (!l) { l = []; porFirma.set(f, l); }
          for (let i = 1; i + 1 < t.length; i++) l.push(...t[0], ...t[i], ...t[i + 1]);
        }
      };
      const cruzaBorde = (/** @type {V3[]} */ pts) => fun.some((g) => { const s = pts.map((p) => g(p) < 0); return s.some((x) => x !== s[0]); });
      /** @param {number} t0 @param {number} p0 @param {number} t1 @param {number} p1 @param {number} d */
      const celda = (t0, p0, t1, p1, d) => {
        const tm = (t0 + t1) / 2, pm = (p0 + p1) / 2;
        const pts = [S(t0, p0), S(t1, p0), S(t1, p1), S(t0, p1), S(tm, pm), S(t0, pm), S(t1, pm), S(tm, p0), S(tm, p1)];
        if (!pts.some((x) => dentroCubo(x, 0.05))) return;
        if (d < profundidad && cruzaBorde(pts)) {
          celda(t0, p0, tm, pm, d + 1); celda(tm, p0, t1, pm, d + 1); celda(t0, pm, tm, p1, d + 1); celda(tm, pm, t1, p1, d + 1);
          return;
        }
        emitir([pts[0], pts[1], pts[2]]);
        emitir([pts[0], pts[2], pts[3]]);
      };
      const nt = base, np = 2 * base;
      for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) celda(i * Math.PI / nt, j * 2 * Math.PI / np, (i + 1) * Math.PI / nt, (j + 1) * 2 * Math.PI / np, 0);
      // centro y área por muestreo (φ con un número par de pasos: simétrico al girar 180° alrededor del eje)
      /** @type {Map<number, { s: number[], a: number }>} */
      const acum = new Map();
      const mt = muestras, mp = 2 * muestras;
      for (let i = 0; i < mt; i++) {
        const th = (i + 0.5) * Math.PI / mt, da = r * r * Math.sin(th) * (Math.PI / mt) * (2 * Math.PI / mp);
        for (let j = 0; j < mp; j++) {
          const x = S(th, (j + 0.5) * 2 * Math.PI / mp);
          if (!dentroCubo(x)) continue;
          const f = firma(x) & ~(1 << e);
          let a = acum.get(f);
          if (!a) { a = { s: [0, 0, 0], a: 0 }; acum.set(f, a); }
          a.s[0] += x[0] * da; a.s[1] += x[1] * da; a.s[2] += x[2] * da; a.a += da;
        }
      }
      for (const f of [...porFirma.keys()].sort((x, y) => x - y)) {
        const a = acum.get(f);
        if (!a || a.a < areaMinima) continue;
        const pos = /** @type {number[]} */ (porFirma.get(f));
        const nv = pos.length / 3;
        const posiciones = Float32Array.from(pos), normales = new Float32Array(nv * 3), borde = new Float32Array(nv).fill(1);
        for (let v = 0; v < nv; v++) normales.set(unit(sub([pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]], C)), v * 3);
        const A = /** @type {{ a: number }} */ (a).a;
        res.push({ corte: e, firmaFuera: f, centro: /** @type {V3} */ (a.s.map((x) => x / A)), area: A, malla: { posiciones, normales, borde } });
      }
    }
    return res;
  }

  return { cortes, mitad, firma, regionesCaras, trozosCortes };
}

/** Número de triángulos de una malla. @param {MallaTeselada} m */
export const triangulosMalla = (m) => m.posiciones.length / 9;
