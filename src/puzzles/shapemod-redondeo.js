// Dibujo del Mastermorphix redondeado: puntas y aristas romas y caras algo abombadas, como los comerciales. SOLO dibujo: las
// formas de shapemod-geo.js (caras planas) siguen decidiendo qué pieza es cada una, qué orientaciones se ven y cómo se valida.
//
// Cuerpo: los x con Σ max(0, nᵢ·x / d)^p ≤ 1 (nᵢ, d: las cuatro caras planas). El centro de cada cara no se mueve; una arista
// entra 2^(−1/p) y una punta 3^(−1/p). Medidas a ojo, de una foto (docs/decisiones/shapemods.md, 28/12/2026).
//
// La superficie se tesela por caras (cada punto de la cara plana, llevado al cuerpo desde el centro del puzzle: así la
// frontera entre dos colores sigue siendo la arista) y se corta por los planos del mecanismo. Cada cara de corte, plana y
// convexa, es la envolvente de los puntos que quedan en su plano.

/** @typedef {number[]} V3 */
/** @typedef {{ puntos: V3[] | null, malla: { posiciones: Float32Array, normales: Float32Array, borde: Float32Array } | null }} CaraDibujo de corte: su polígono; de color: su malla */

const DIVISIONES = 24; // trozos por lado de cada cara del tetraedro
const TOL = 1e-9;
/** @param {V3} a @param {V3} b */
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {V3} a @param {V3} b @returns {V3} */
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {V3} a @returns {V3} */
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };

/** Puntos en orden antihorario vistos desde n, alrededor de su media. @param {V3[]} pts @param {V3} n */
function enCorro(pts, n) {
  const c = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const u = unit(cruz(Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], n)), w = cruz(n, u);
  const ang = (/** @type {V3} */ p) => { const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return Math.atan2(punto(d, w), punto(d, u)); };
  return pts.map((p) => ({ p, a: ang(p) })).sort((x, y) => x.a - y.a).map((x) => x.p);
}

/** Quita puntos repetidos y los que están (casi) en línea recta con sus vecinos. @param {V3[]} pts */
function simplificar(pts) {
  const r = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-6; });
  for (let i = 0; i < r.length && r.length > 3;) {
    const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length];
    const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = cruz(ac, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (Math.hypot(x[0], x[1], x[2]) / Math.hypot(ac[0], ac[1], ac[2]) < 1e-4) r.splice(i, 1); else i++;
  }
  return r;
}

/**
 * Las caras de cada pieza tal como se dibujan, en el mismo orden que `G.formas[k].caras`.
 * @param {{ corte: number, posHueco: number[][], planosCuerpo: (ang: number) => { n: V3, d: number, color: number }[],
 *   formas: { caras: { n: V3, color?: number }[] }[] }} G geometría de crearGeoShapeMod con cuerpo tetraedro
 * @param {number} p cuanto menor, más redondo
 * @returns {{ piezas: CaraDibujo[][], radio: number }}
 */
export function redondear(G, p) {
  const c = G.corte, planos = G.planosCuerpo(0);
  /** @param {V3} x punto de la superficie en la dirección de x */
  const aSuperficie = (x) => {
    let s = 0;
    for (const { n, d } of planos) s += Math.max(0, punto(n, x) / d) ** p;
    const k = s ** (-1 / p);
    return [x[0] * k, x[1] * k, x[2] * k];
  };
  const normalEn = (/** @type {V3} */ x) => {
    const g = [0, 0, 0];
    for (const { n, d } of planos) { const w = Math.max(0, punto(n, x) / d) ** (p - 1); for (let k = 0; k < 3; k++) g[k] += w * n[k]; }
    return unit(g);
  };
  const claveCelda = (/** @type {number[]} */ q) => q.join();
  const huecoDe = new Map(G.posHueco.map((q, s) => [claveCelda(q), s]));
  /** triángulos de cada pieza y color @type {Map<string, V3[][]>} */
  const trozos = new Map();

  /** Corta un polígono por el eje a en v; devuelve la parte de abajo y la de arriba. @param {V3[]} pol @param {number} a @param {number} v */
  const partir = (pol, a, v) => {
    /** @type {V3[]} */
    const abajo = [];
    /** @type {V3[]} */
    const arriba = [];
    pol.forEach((q, i) => {
      const r = pol[(i + 1) % pol.length], dq = q[a] - v, dr = r[a] - v;
      if (dq <= TOL) abajo.push(q);
      if (dq >= -TOL) arriba.push(q);
      if ((dq < -TOL && dr > TOL) || (dq > TOL && dr < -TOL)) {
        const m = q.map((x, k) => x + ((r[k] - x) * dq) / (dq - dr));
        m[a] = v; // (exacto: así las caras de corte recogen todos sus puntos)
        abajo.push(m); arriba.push(m);
      }
    });
    return [abajo, arriba];
  };

  for (const cara of planos) {
    // vértices de la cara: −3·(las normales de las otras tres), a su distancia
    const V = planos.filter((q) => q !== cara).map((q) => q.n.map((x) => -3 * q.d * x));
    if (punto(cruz(V[1].map((x, k) => x - V[0][k]), V[2].map((x, k) => x - V[0][k])), cara.n) < 0) V.reverse();
    const nodo = (/** @type {number} */ i, /** @type {number} */ j) => aSuperficie([0, 1, 2].map((k) => (V[0][k] * (DIVISIONES - i - j) + V[1][k] * i + V[2][k] * j) / DIVISIONES));
    for (let i = 0; i < DIVISIONES; i++) for (let j = 0; i + j < DIVISIONES; j++) {
      const tris = [[nodo(i, j), nodo(i + 1, j), nodo(i, j + 1)]];
      if (i + j < DIVISIONES - 1) tris.push([nodo(i + 1, j), nodo(i + 1, j + 1), nodo(i, j + 1)]);
      for (const t of tris) {
        let pols = [t];
        for (let a = 0; a < 3; a++) for (const v of [-c, c]) pols = pols.flatMap((q) => partir(q, a, v)).filter((q) => q.length >= 3);
        for (const pol of pols) {
          const m = [0, 1, 2].map((k) => pol.reduce((s, q) => s + q[k], 0) / pol.length);
          const s = huecoDe.get(claveCelda(m.map((x) => (x > c ? 1 : x < -c ? -1 : 0))));
          if (s === undefined) throw new Error('Un trozo de la superficie no es de ninguna pieza');
          const clave = `${s}|${cara.color}`;
          let l = trozos.get(clave);
          if (!l) { l = []; trozos.set(clave, l); }
          for (let q = 1; q + 1 < pol.length; q++) {
            const x = cruz(pol[q].map((y, k) => y - pol[0][k]), pol[q + 1].map((y, k) => y - pol[0][k]));
            if (Math.hypot(x[0], x[1], x[2]) > 1e-10) l.push([pol[0], pol[q], pol[q + 1]]);
          }
        }
      }
    }
  }

  let radio = 0;
  const piezas = G.formas.map((F, s) => {
    const celda = G.posHueco[s];
    const suyos = F.caras.flatMap((f) => (f.color == null ? [] : trozos.get(`${s}|${f.color}`) || [])).flat();
    return F.caras.map((f) => {
      if (f.color == null) {
        // cara de corte: los puntos de la superficie que están en su plano y las esquinas de la celda
        const a = f.n.findIndex((x) => Math.abs(x) > 0.5), v = celda[a] ? celda[a] * c : f.n[a] * c;
        const otros = [0, 1, 2].filter((k) => k !== a);
        const lados = (/** @type {number} */ k) => (celda[k] ? [celda[k] * c] : [-c, c]);
        const esquinas = lados(otros[0]).flatMap((x) => lados(otros[1]).map((y) => { const q = [0, 0, 0]; q[a] = v; q[otros[0]] = x; q[otros[1]] = y; return q; }));
        const pts = [...suyos.filter((q) => Math.abs(q[a] - v) < 1e-9), ...esquinas];
        return { puntos: simplificar(enCorro(pts, f.n)), malla: null };
      }
      const color = f.color, tris = trozos.get(`${s}|${color}`);
      if (!tris) throw new Error(`La pieza ${s} se queda sin la cara de color ${color} al redondear`);
      const yo = /** @type {{ n: V3 }} */ (planos.find((q) => q.color === color));
      // planos que limitan la pegatina: los de corte de la pieza y los que la separan de los otros colores
      const limites = [0, 1, 2].flatMap((a) => (celda[a] ? [celda[a]] : [1, -1]).map((sg) => { const n = [0, 0, 0]; n[a] = celda[a] ? sg : -sg; return { n, d: celda[a] ? c : -c }; }))
        .concat(planos.filter((q) => q.color !== color).map((q) => ({ n: unit(yo.n.map((x, k) => x - q.n[k])), d: 0 })));
      const vs = tris.flat(), posiciones = new Float32Array(vs.length * 3), normales = new Float32Array(vs.length * 3), borde = new Float32Array(vs.length);
      vs.forEach((q, i) => {
        const n = normalEn(q);
        posiciones.set(q, 3 * i); normales.set(n, 3 * i);
        // distancia a cada límite medida sobre la superficie
        borde[i] = Math.max(0, Math.min(...limites.map((l) => (punto(l.n, q) - l.d) / Math.max(0.2, Math.sqrt(1 - Math.min(1, punto(l.n, n) ** 2))))));
        radio = Math.max(radio, Math.hypot(q[0], q[1], q[2]));
      });
      return { puntos: null, malla: { posiciones, normales, borde } };
    });
  });
  return { piezas, radio };
}
