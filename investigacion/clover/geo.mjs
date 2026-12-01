// Prototipo de investigación (noche 18): geometría de un cubo que gira por las
// aristas con cortes esféricos (Helicopter / Curvy Copter / Clover Cube).
//
// Modelo: cubo [-1, 1]³. Para cada una de las 12 aristas, eje a = unit(punto medio
// de la arista). El corte de esa arista es la esfera de centro s·a y radio r; la
// parte que gira (el «casquete») es lo que queda DENTRO de la esfera. Con s → ∞ y
// r = s − 1/√2 el corte es el plano x·a = 1/√2 (Helicopter Cube).
//
// Por defecto la esfera pasa por los centros de las dos caras vecinas de la arista
// (r² = 1 + s² − √2·s); `r` se puede dar aparte.
//
// Las piezas salen de muestrear el cubo en una rejilla de vóxeles: cada vóxel tiene
// una firma (máscara de 12 bits: en qué casquetes está). Una pieza = componente
// conexa de vóxeles con la misma firma. Las pegatinas, igual sobre las caras.

export const S2 = Math.SQRT2;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const norm = (a) => Math.sqrt(dot(a, a));
export const unit = (a) => { const n = norm(a); return [a[0] / n, a[1] / n, a[2] / n]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Matriz de rotación (Rodrigues) de ángulo `ang` alrededor del eje unitario `e`. */
export function rot(e, ang) {
  const [x, y, z] = e; const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}
export const mv = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
export const mm = (A, B) => A.map((f) => [0, 1, 2].map((j) => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
export const ID3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

// Aristas con la notación de la comunidad (Jaap / csTimer): dos letras de caras.
// Ejes: R = +x, U = +y, F = +z.
const DIR = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
export const NOMBRES_ARISTAS = ['UF', 'UR', 'UB', 'UL', 'FR', 'BR', 'BL', 'FL', 'DF', 'DR', 'DB', 'DL'];
export const EJES = NOMBRES_ARISTAS.map((n) => unit([0, 1, 2].map((k) => DIR[n[0]][k] + DIR[n[1]][k])));
export const CARAS = ['R', 'L', 'U', 'D', 'F', 'B'].map((n) => ({ nombre: n, normal: DIR[n] }));

/** Parámetros del corte: { s, r } (r por defecto: la esfera pasa por los centros de cara vecinos). */
export function parametros(s, r) {
  if (r === undefined) r = Math.sqrt(1 + s * s - S2 * s);
  return { s, r, r2: r * r, centros: EJES.map((a) => [a[0] * s, a[1] * s, a[2] * s]) };
}

/** Máscara de casquetes que contienen el punto x. */
export function firma(P, x) {
  let m = 0;
  for (let e = 0; e < 12; e++) {
    const c = P.centros[e]; const dx = x[0] - c[0], dy = x[1] - c[1], dz = x[2] - c[2];
    if (dx * dx + dy * dy + dz * dz < P.r2) m |= 1 << e;
  }
  return m;
}
export const nombresMascara = (m) => NOMBRES_ARISTAS.filter((_, e) => m & (1 << e)).join('+') || '∅';

/**
 * Piezas por vóxeles. `nucleo`: radio de la esfera interior que se quita (las piezas
 * de verdad son cáscaras, no sólidos hasta el centro). Devuelve
 * { piezas: [{ id, mascara, vox: [[x,y,z]...], visible }], h }.
 */
export function piezasVoxel(P, { N = 40, nucleo = 0 } = {}) {
  const h = 2 / N; const idx = (i, j, k) => (i * N + j) * N + k;
  const masc = new Int32Array(N * N * N).fill(-1);
  const pos = (i) => -1 + (i + 0.5) * h;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
    const x = [pos(i), pos(j), pos(k)];
    if (norm(x) < nucleo) continue;
    masc[idx(i, j, k)] = firma(P, x);
  }
  const comp = new Int32Array(N * N * N).fill(-1);
  const piezas = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
    const q = idx(i, j, k); if (masc[q] < 0 || comp[q] >= 0) continue;
    const m = masc[q]; const id = piezas.length; const vox = []; let visible = false;
    const pila = [[i, j, k]]; comp[q] = id;
    while (pila.length) {
      const [a, b, c] = pila.pop();
      vox.push([pos(a), pos(b), pos(c)]);
      if (a === 0 || b === 0 || c === 0 || a === N - 1 || b === N - 1 || c === N - 1) visible = true;
      for (const [da, db, dc] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const A = a + da, B = b + db, C = c + dc;
        if (A < 0 || B < 0 || C < 0 || A >= N || B >= N || C >= N) continue;
        const qq = idx(A, B, C); if (comp[qq] >= 0 || masc[qq] !== m) continue;
        comp[qq] = id; pila.push([A, B, C]);
      }
    }
    piezas.push({ id, mascara: m, vox, visible });
  }
  return { piezas, h };
}

/**
 * Pegatinas: muestreo fino de cada cara (M×M), agrupado por (cara, firma, componente
 * conexa). Devuelve [{ cara, mascara, centroide, area, puntos }].
 */
export function pegatinas(P, M = 240) {
  const res = [];
  for (const { nombre, normal } of CARAS) {
    // base de la cara
    const k = normal.findIndex((v) => v !== 0);
    const [u, v] = [0, 1, 2].filter((q) => q !== k);
    const grid = new Int32Array(M * M); const comp = new Int32Array(M * M).fill(-1);
    const punto = (i, j) => { const x = [0, 0, 0]; x[k] = normal[k]; x[u] = -1 + (i + 0.5) * 2 / M; x[v] = -1 + (j + 0.5) * 2 / M; return x; };
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) grid[i * M + j] = firma(P, punto(i, j));
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
      if (comp[i * M + j] >= 0) continue;
      const m = grid[i * M + j]; const pila = [[i, j]]; comp[i * M + j] = res.length;
      let sx = 0, sy = 0, sz = 0, n = 0; const puntos = [];
      while (pila.length) {
        const [a, b] = pila.pop(); const x = punto(a, b); sx += x[0]; sy += x[1]; sz += x[2]; n++;
        if ((a + b) % 7 === 0) puntos.push(x);
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const A = a + da, B = b + db; if (A < 0 || B < 0 || A >= M || B >= M) continue;
          const q = A * M + B; if (comp[q] >= 0 || grid[q] !== m) continue; comp[q] = res.length; pila.push([A, B]);
        }
      }
      res.push({ cara: nombre, mascara: m, centroide: [sx / n, sy / n, sz / n], area: n * 4 / (M * M), puntos });
    }
  }
  return res;
}

/** Permutación de pegatinas del giro de 180° de la arista e (p[i] = adónde va i). */
export function permGiro180(peg, e, tolArea = 0.25) {
  const R = rot(EJES[e], Math.PI); const n = peg.length; const p = new Array(n);
  for (let i = 0; i < n; i++) {
    if (!(peg[i].mascara & (1 << e))) { p[i] = i; continue; }
    const y = mv(R, peg[i].centroide);
    let mejor = -1, d = Infinity;
    for (let j = 0; j < n; j++) { const dd = norm(sub(peg[j].centroide, y)); if (dd < d) { d = dd; mejor = j; } }
    if (d > 0.02 || Math.abs(peg[mejor].area - peg[i].area) > tolArea * peg[i].area) throw new Error(`giro ${NOMBRES_ARISTAS[e]}: pegatina ${i} sin imagen (d=${d})`);
    p[i] = mejor;
  }
  if (new Set(p).size !== n) throw new Error('no es permutación');
  return p;
}

/** Ángulos (en (0, 2π)) de giro alrededor de la arista e que llevan otra dirección de arista a otra. */
export function angulosAlineados(e) {
  const a = EJES[e]; const angs = new Set();
  for (let f = 0; f < 12; f++) for (let g = 0; g < 12; g++) {
    for (const sf of [1, -1]) for (const sg of [1, -1]) {
      const d1 = EJES[f].map((x) => x * sf), d2 = EJES[g].map((x) => x * sg);
      if (Math.abs(dot(d1, a) - dot(d2, a)) > 1e-9) continue;
      const p1 = sub(d1, a.map((x) => x * dot(d1, a))), p2 = sub(d2, a.map((x) => x * dot(d2, a)));
      if (norm(p1) < 1e-9) continue;
      let ang = Math.atan2(dot(cross(p1, p2), a), dot(p1, p2));
      if (ang < 0) ang += 2 * Math.PI;
      if (ang > 1e-9 && ang < 2 * Math.PI - 1e-9) angs.add(Math.round(ang * 1e9) / 1e9);
    }
  }
  return [...angs].sort((x, y) => x - y);
}
