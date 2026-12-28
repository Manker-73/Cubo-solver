// @ts-check
// Clover Cube con jumbling: geometría exacta de las formas (docs/investigacion-clover.md, sección 2.2, y
// docs/decisiones/clover.md). La geometría es la del Clover sin jumbling (clover.js: s = √2, r = 1, cubo de lado 2).
//
// Piezas: las regiones del cubo con la misma firma (esferas que las contienen). Se mueven 44: 12 hojas (una esfera),
// 24 pétalos (dos) y 8 esquinas escondidas (tres: por fuera solo asoman como un punto). El núcleo (ninguna) está quieto.
//
// Postura de una pieza = rotación acumulada, como cuaternión ENTERO primitivo [w, x, y, z] (salvo el signo). Es exacto:
// los centros de las esferas son enteros, (0, 1, 1)…, y un giro alrededor de uno de ellos que lleva un punto racional
// a otro racional es una rotación racional. Un giro de la arista a es el cuaternión (w; s·a) con w y s enteros:
// ángulo = 2·atan2(s·√2, w). arccos(1/3) = 70,53° es (2; 1·a); 109,47°, (1; 1·a); 180°, (0; 1·a).
//
// Regla (investigación, 2.2): una arista está libre si su esfera no parte ninguna pieza. La pieza en la postura R queda
// partida por la esfera de centro c si y solo si la pieza sin girar queda partida por la de centro R⁻¹c; se decide con
// la distancia mínima y máxima de R⁻¹c a la pieza (un sólido limitado por esferas y planos: los extremos están en un
// número finito de puntos críticos), no por muestreo.

/** @typedef {[number, number, number]} V3 */
/** @typedef {[number, number, number, number]} Cuaternion */

export const ARISTAS = ['UF', 'UR', 'UB', 'UL', 'FR', 'BR', 'BL', 'FL', 'DF', 'DR', 'DB', 'DL'];
/** @type {Record<string, V3>} */
const DIR = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };
/** Centro de la esfera de cada arista (= su punto medio): entero. */
export const CENTROS = ARISTAS.map((n) => /** @type {V3} */ ([0, 1, 2].map((k) => DIR[n[0]][k] + DIR[n[1]][k])));

const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @returns {V3} */
const sub = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** a + t·b @returns {V3} */
const mas = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]];
/** @returns {V3} */
const cruz = (/** @type {number[]} */ a, /** @type {number[]} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const largo = (/** @type {number[]} */ a) => Math.sqrt(dot(a, a));

// ---------- cuaterniones enteros ----------
const mcd = (/** @type {number} */ a, /** @type {number} */ b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
/** Giro que lleva una pieza a una postura a la que no llegan los giros de ANGULOS que alinean algo. */
export class PosturaDesconocida extends Error {}
/** Mayor componente de una postura: con giros de ANGULOS solo salen 696 posturas y ninguna pasa de 7 (docs/decisiones/clover.md). */
const MAXIMO = 7;
/** Primitivo y con el primer componente no nulo positivo (q y −q son la misma rotación). @param {number[]} q @returns {Cuaternion} */
export function normalizar(q) {
  const g = mcd(mcd(q[0], q[1]), mcd(q[2], q[3]));
  const s = (q[0] || q[1] || q[2] || q[3]) < 0 ? -g : g;
  const r = /** @type {Cuaternion} */ (q.map((x) => x / s + 0));
  if (!g || r.some((x) => Math.abs(x) > MAXIMO)) throw new PosturaDesconocida('Clover con jumbling: postura fuera de rango');
  return r;
}
/** a·b (primero b y luego a). @param {number[]} a @param {number[]} b */
export const producto = (a, b) => normalizar([
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
]);
/** Matriz (filas) de la rotación de q. @param {number[]} q */
export function matriz([w, x, y, z]) {
  const n = w * w + x * x + y * y + z * z;
  return [
    [(w * w + x * x - y * y - z * z) / n, 2 * (x * y - w * z) / n, 2 * (x * z + w * y) / n],
    [2 * (x * y + w * z) / n, (w * w - x * x + y * y - z * z) / n, 2 * (y * z - w * x) / n],
    [2 * (x * z - w * y) / n, 2 * (y * z + w * x) / n, (w * w - x * x - y * y + z * z) / n],
  ];
}
/** M·v @param {number[][]} M @param {number[]} v @returns {V3} */
export const porMatriz = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
/** Mᵀ·v @param {number[][]} M @param {number[]} v @returns {V3} */
const porTraspuesta = (M, v) => [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]];

// ---------- piezas ----------
const EPS = 1e-9;
/** Esferas (radio 1) y planos del cubo que limitan las piezas. */
/** @typedef {{ esfera: true, c: V3, i: number } | { esfera: false, n: V3, i: number }} Superficie */
/** @type {Superficie[]} */
const SUPERFICIES = [
  ...CENTROS.map((c, i) => /** @type {Superficie} */ ({ esfera: true, c, i })),
  ...Object.values(DIR).map((n, i) => /** @type {Superficie} */ ({ esfera: false, n, i: 12 + i })),
];
/** ¿Está x en la pieza de esa firma (cerrada)? @param {number} firma @param {number[]} x */
function dentroDe(firma, x) {
  if (Math.abs(x[0]) > 1 + EPS || Math.abs(x[1]) > 1 + EPS || Math.abs(x[2]) > 1 + EPS) return false;
  for (let e = 0; e < 12; e++) {
    const d = sub(x, CENTROS[e]), g = dot(d, d) - 1;
    if ((firma >> e) & 1 ? g > EPS : g < -EPS) return false;
  }
  return true;
}
/** Un perpendicular unitario a n. @param {V3} n @returns {V3} */
const perpendicular = (n) => { const t = cruz(n, Math.abs(n[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0]), l = largo(t); return [t[0] / l, t[1] / l, t[2] / l]; };

/** @typedef {{ q: V3, n: V3, rho: number } | { q: V3, d: V3, rho: -1 }} Curva círculo (centro, normal, radio) o recta */
/** Curva común de dos superficies (o null). @param {Superficie} A @param {Superficie} B @returns {Curva | null} */
function curvaComun(A, B) {
  if (!A.esfera && !B.esfera) {
    const d = cruz(A.n, B.n);
    return largo(d) < 0.5 ? null : { q: mas(A.n, B.n, 1), d, rho: -1 };
  }
  if (A.esfera && B.esfera) {
    const w = sub(B.c, A.c), l = largo(w), rho2 = 1 - (l * l) / 4;
    return rho2 < -EPS ? null : { q: mas(A.c, w, 0.5), n: [w[0] / l, w[1] / l, w[2] / l], rho: Math.sqrt(Math.max(0, rho2)) };
  }
  const E = A.esfera ? A : B, P = A.esfera ? B : A;
  if (!E.esfera || P.esfera) return null;
  const t = 1 - dot(E.c, P.n), rho2 = 1 - t * t;
  return rho2 < -EPS ? null : { q: mas(E.c, P.n, t), n: P.n, rho: Math.sqrt(Math.max(0, rho2)) };
}
/** Puntos de una curva sobre una superficie. @param {Curva} k @param {Superficie} S @returns {V3[]} */
function cortesCurva(k, S) {
  if (k.rho === -1) {
    const d = /** @type {{ d: V3 }} */ (k).d;
    if (!S.esfera) { const a = dot(d, S.n); return Math.abs(a) < EPS ? [] : [mas(k.q, d, (1 - dot(k.q, S.n)) / a)]; }
    const w = sub(k.q, S.c), A = dot(d, d), B = dot(w, d), D = B * B - A * (dot(w, w) - 1);
    return D < -EPS ? [] : [1, -1].map((s) => mas(k.q, d, (-B + s * Math.sqrt(Math.max(0, D))) / A));
  }
  if (k.rho < 1e-6) return [k.q];
  // círculo q + ρ(cos·u + sin·v): ecuación lineal A·cos + B·sin = C
  const { n } = /** @type {{ n: V3 }} */ (k), u = perpendicular(n), v = cruz(n, u);
  let A, B, C;
  if (S.esfera) { const w = sub(k.q, S.c); A = 2 * k.rho * dot(w, u); B = 2 * k.rho * dot(w, v); C = 1 - dot(w, w) - k.rho * k.rho; } else { A = k.rho * dot(u, S.n); B = k.rho * dot(v, S.n); C = 1 - dot(k.q, S.n); }
  const h = Math.hypot(A, B);
  if (h < EPS || Math.abs(C) > h + EPS) return [];
  const f = Math.atan2(B, A), g = Math.acos(Math.max(-1, Math.min(1, C / h)));
  return [f + g, f - g].map((t) => mas(mas(k.q, u, k.rho * Math.cos(t)), v, k.rho * Math.sin(t)));
}

/**
 * Pieza sin girar: su firma y lo que hace falta para medir distancias: vértices, curvas y superficies de su borde.
 * @param {number} firma
 */
function crearPieza(firma) {
  /** @type {V3[]} */
  const vertices = [];
  /** @type {Curva[]} */
  const curvas = [];
  /** @param {V3} x */
  const anotar = (x) => { if (dentroDe(firma, x) && !vertices.some((v) => largo(sub(v, x)) < 1e-6)) vertices.push(x); };
  for (let i = 0; i < 18; i++) for (let j = i + 1; j < 18; j++) {
    const k = curvaComun(SUPERFICIES[i], SUPERFICIES[j]);
    if (!k) continue;
    curvas.push(k);
    for (let l = 0; l < 18; l++) if (l !== i && l !== j) cortesCurva(k, SUPERFICIES[l]).forEach(anotar);
  }
  return { firma, vertices, curvas };
}
/** Orden: 12 hojas, 24 pétalos y 8 esquinas escondidas. */
export const PIEZAS = (() => {
  /** @type {number[]} */
  const firmas = [];
  const N = 24; // rejilla de centros de celda: basta para encontrar todas las firmas (la pieza más pequeña mide ~0,4)
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
    const x = [i, j, k].map((t) => -1 + (2 * t + 1) / N);
    let m = 0;
    CENTROS.forEach((c, e) => { const d = sub(x, c); if (dot(d, d) < 1) m |= 1 << e; });
    if (m && !firmas.includes(m)) firmas.push(m);
  }
  const bits = (/** @type {number} */ m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  firmas.sort((a, b) => bits(a) - bits(b) || a - b);
  if (firmas.length !== 44 || bits(firmas[11]) !== 1 || bits(firmas[12]) !== 2 || bits(firmas[35]) !== 2 || bits(firmas[36]) !== 3) throw new Error('Clover con jumbling: la geometría no da 12 hojas, 24 pétalos y 8 esquinas');
  return firmas.map(crearPieza);
})();

/**
 * Distancia mínima y máxima del punto p a la pieza k sin girar.
 * @param {number} k @param {V3} p @returns {[number, number]}
 */
export function distancias(k, p) {
  const P = PIEZAS[k];
  let min = dentroDe(P.firma, p) ? 0 : Infinity, max = 0;
  /** @param {number[]} x */
  const ver = (x) => { const d = largo(sub(x, p)); if ((d < min || d > max) && dentroDe(P.firma, x)) { if (d < min) min = d; if (d > max) max = d; } };
  for (const v of P.vertices) { const d = largo(sub(v, p)); if (d < min) min = d; if (d > max) max = d; }
  for (const S of SUPERFICIES) {
    if (!S.esfera) { ver(mas(p, S.n, 1 - dot(p, S.n))); continue; }
    const w = sub(p, S.c), l = largo(w);
    if (l < 1e-9) continue;
    ver(mas(S.c, w, 1 / l)); ver(mas(S.c, w, -1 / l));
  }
  for (const c of P.curvas) {
    const w = sub(p, c.q);
    if (c.rho === -1) { const d = /** @type {{ d: V3 }} */ (c).d; ver(mas(c.q, d, dot(w, d) / dot(d, d))); continue; }
    const n = /** @type {{ n: V3 }} */ (c).n, t = mas(w, n, -dot(w, n)), l = largo(t);
    if (l < 1e-9) continue;
    ver(mas(c.q, t, c.rho / l)); ver(mas(c.q, t, -c.rho / l));
  }
  return [min, max];
}

// ---------- ángulos ----------
/**
 * Ángulos de los giros, [w, s] (ángulo = 2·atan2(s·√2, w)) y su nombre. Son todos los que alinean una esfera de una pieza
 * con la de una arista: los del primer giro (70,53°, 109,47° y 180°; investigación, 2.1) y los que aparecen después.
 * @type {Array<{ w: number, s: number, grados: number, nombre: string }>}
 */
export const ANGULOS = [[0, 1], [2, 1], [1, 1], [4, 1], [1, 2], [5, 1], [2, 5], [7, 4], [8, 7]].map(([w, s]) => {
  const grados = (2 * Math.atan2(s * Math.SQRT2, w) * 180) / Math.PI;
  return { w, s, grados, nombre: w === 0 ? '' : s === 1 && w === 2 ? '' : grados.toFixed(2) };
});
/** Giro del índice g = 0 (180°) o ±(1..8): + en sentido horario mirando la arista desde fuera. */
/** @typedef {{ e: number, g: number }} Giro */
/** Cuaternión (sin normalizar) de un giro: horario visto desde fuera = ángulo negativo. @param {Giro} m */
const cuaternionGiro = ({ e, g }) => { const a = ANGULOS[Math.abs(g)], c = CENTROS[e], s = g > 0 ? -a.s : a.s; return [a.w, s * c[0], s * c[1], s * c[2]]; };
/** Ángulo con signo (radianes, regla de la mano derecha alrededor del eje de la arista). @param {number} g */
export const anguloGiro = (g) => (g > 0 ? -1 : 1) * (ANGULOS[Math.abs(g)].grados * Math.PI) / 180;
/** @param {Giro} m */
export const nombreGiro = ({ e, g }) => (g === 0 ? ARISTAS[e] : `${ARISTAS[e]}${g > 0 ? '+' : '-'}${ANGULOS[Math.abs(g)].nombre}`);
/** @type {Map<string, Giro>} */
const POR_NOMBRE = new Map();
for (let e = 0; e < 12; e++) for (let g = -ANGULOS.length + 1; g < ANGULOS.length; g++) POR_NOMBRE.set(nombreGiro({ e, g }), { e, g });
/** @param {string} m @returns {Giro} */
export function leerGiro(m) {
  const r = POR_NOMBRE.get(m);
  if (!r) throw new Error(`Movimiento no válido: "${m}"`);
  return r;
}
/** Suma de dos giros de la misma arista: el giro que hace lo mismo, null si se anulan, o undefined si no es de ANGULOS. @param {Giro} a @param {Giro} b @returns {Giro | null | undefined} */
export function sumarGiros(a, b) {
  const x = ANGULOS[Math.abs(a.g)], y = ANGULOS[Math.abs(b.g)], s1 = a.g > 0 ? -x.s : x.s, s2 = b.g > 0 ? -y.s : y.s;
  // (w1; s1·a)(w2; s2·a) = (w1·w2 − 2·s1·s2; (w1·s2 + w2·s1)·a), con |a|² = 2
  let w = x.w * y.w - 2 * s1 * s2, s = x.w * s2 + y.w * s1;
  if (s === 0) return null;
  const d = mcd(w, s); w /= d; s /= d;
  if (w < 0) { w = -w; s = -s; }
  const k = ANGULOS.findIndex((q) => q.w === w && q.s === Math.abs(s));
  return k < 0 ? undefined : { e: a.e, g: w === 0 ? 0 : s > 0 ? -k : k };
}

// ---------- posturas ----------
// En el estado cada postura es un entero (16 bits: w y x + 8, y + 8, z + 8), el mismo en la página y en el Worker.
/** @param {number[]} q */
const codificar = (q) => { const [w, x, y, z] = normalizar(q); return (w << 12) | ((x + 8) << 8) | ((y + 8) << 4) | (z + 8); };
/** @param {number} p @returns {Cuaternion} */
export const cuaternionDe = (p) => [p >> 12, ((p >> 8) & 15) - 8, ((p >> 4) & 15) - 8, (p & 15) - 8];
export const IDENTIDAD = codificar([1, 0, 0, 0]);
/** ¿Es el código de una postura (cuaternión primitivo con el signo normalizado)? @param {unknown} p */
export function esPostura(p) {
  if (typeof p !== 'number' || !Number.isInteger(p) || p < 0 || p > 65535) return false;
  const q = cuaternionDe(p);
  return q.some(Boolean) && q.every((x) => Math.abs(x) <= MAXIMO) && codificar(q) === p;
}
/** @type {Map<number, number>} giro (e, g) y postura -> postura */
const GIRADAS = new Map();
/** Postura p tras el giro. @param {Giro} m @param {number} p */
function girarPostura(m, p) {
  const k = ((m.e * 32 + m.g + 16) << 16) | p;
  let r = GIRADAS.get(k);
  if (r === undefined) { r = codificar(producto(cuaternionGiro(m), cuaternionDe(p))); GIRADAS.set(k, r); }
  return r;
}
/** Postura contraria. @param {number} p */
export const posturaInversa = (p) => { const [w, x, y, z] = cuaternionDe(p); return codificar([w, -x, -y, -z]); };
/** a tras b. @param {number} a @param {number} b */
export const componer = (a, b) => codificar(producto(cuaternionDe(a), cuaternionDe(b)));

// ---------- relación de cada pieza, en cada postura, con las 12 esferas ----------
/** Lo que una esfera corta como mucho sin contar como choque: solo tangencias (con el error de redondeo). */
export const HOLGURA = 1e-6;
/**
 * Máscara de una pieza con una rotación: bits 0–11, las esferas que la parten; bits 12–23, las que la contienen.
 * @param {number} k @param {number[][]} M
 */
function mascara(k, M) {
  let m = 0;
  for (let e = 0; e < 12; e++) {
    const [min, max] = distancias(k, porTraspuesta(M, CENTROS[e]));
    const dentro = 1 - min, fuera = max - 1;
    if (dentro > HOLGURA && fuera > HOLGURA) m |= 1 << e;
    else if (dentro > fuera) m |= 1 << (12 + e);
  }
  return m;
}
/** @type {Map<number, number>} */
const RELACION = new Map();
/** Relación de la pieza k en la postura p. @param {number} k @param {number} p */
export function relacion(k, p) {
  const c = k * 65536 + p;
  let m = RELACION.get(c);
  if (m === undefined) { m = mascara(k, matriz(cuaternionDe(p))); RELACION.set(c, m); }
  return m;
}
/** @type {Map<number, number>} */
const A_MEDIAS = new Map();
/** Esferas que parten la pieza k (en la postura p, dentro de la esfera e) con la arista e girada un ángulo cualquiera (~15°). @param {number} k @param {number} p @param {number} e */
function relacionAMedias(k, p, e) {
  const c = (k * 65536 + p) * 12 + e;
  let m = A_MEDIAS.get(c);
  if (m === undefined) {
    const v = CENTROS[e], q = [97, 13 * v[0], 13 * v[1], 13 * v[2]], M = matriz(q), N = matriz(cuaternionDe(p));
    m = mascara(k, M.map((f) => [0, 1, 2].map((j) => f[0] * N[0][j] + f[1] * N[1][j] + f[2] * N[2][j]))) & 4095;
    A_MEDIAS.set(c, m);
  }
  return m;
}

/** Estado: la postura de cada una de las 44 piezas. @typedef {number[]} Posturas */
/** Máscara de las aristas BLOQUEADAS (su esfera parte alguna pieza). @param {Posturas} P */
export function bloqueadas(P) {
  let m = 0;
  for (let k = 0; k < 44; k++) m |= relacion(k, P[k]);
  return m & 4095;
}
/** Piezas que parte la esfera de la arista e. @param {Posturas} P @param {number} e */
export const piezasPartidas = (P, e) => PIEZAS.flatMap((_, k) => ((relacion(k, P[k]) >> e) & 1 ? [k] : []));
/** Piezas que mueve la arista e (con ella libre). @param {Posturas} P @param {number} e */
export const piezasDentro = (P, e) => PIEZAS.flatMap((_, k) => ((relacion(k, P[k]) >> (12 + e)) & 1 ? [k] : []));
/** Gira sin comprobar si está bloqueada. @param {Posturas} P @param {Giro} m @returns {Posturas} */
export const girar = (P, m) => P.map((p, k) => ((relacion(k, p) >> (12 + m.e)) & 1 ? girarPostura(m, p) : p));

// ---------- paradas: ángulos en los que se alinea algo ----------
/** Esferas del borde de cada pieza (las que tienen al menos dos de sus vértices). */
const BORDES = PIEZAS.map((P) => CENTROS.flatMap((c, e) => (P.vertices.filter((v) => Math.abs(largo(sub(v, c)) - 1) < 1e-6).length >= 2 ? [e] : [])));
/** @type {Map<number, number[]>} */
const ALINEACIONES = new Map();
/** Giros de la arista e que llevan una esfera del borde de la pieza k a la de otra arista. @param {number} k @param {number} p @param {number} e */
function alineaciones(k, p, e) {
  const c = (k * 65536 + p) * 12 + e;
  let r = ALINEACIONES.get(c);
  if (!r) {
    r = [];
    const M = matriz(cuaternionDe(p)), a = CENTROS[e];
    for (const f of BORDES[k]) {
      const d = porMatriz(M, CENTROS[f]), h = dot(d, a);
      for (const b of CENTROS) {
        if (Math.abs(dot(b, a) - h) > 1e-9) continue;
        const u = mas(d, a, -h / 2), v = mas(b, a, -h / 2), n = dot(u, u);
        if (n < 1e-9) continue;
        const ang = (Math.atan2(dot(cruz(u, v), a) / Math.SQRT2, dot(u, v)) * 180) / Math.PI;
        if (Math.abs(ang) < 1e-6) continue;
        const i = ANGULOS.findIndex((q) => Math.abs(q.grados - Math.abs(ang)) < 1e-6);
        if (i < 0) throw new PosturaDesconocida(`Clover con jumbling: alineación a ${ang}°, que no está en ANGULOS`);
        const g = i === 0 ? 0 : ang > 0 ? -i : i;
        if (!r.includes(g)) r.push(g);
      }
    }
    ALINEACIONES.set(c, r);
  }
  return r;
}
/**
 * Giros de la arista e en los que conviene parar (con ella libre): 180° y los que liberan alguna arista que con ella a
 * medio girar está bloqueada (el criterio de la investigación, 3.2).
 * @param {Posturas} P @param {number} e @returns {Giro[]}
 */
export function paradas(P, e) {
  /** @type {number[]} */
  const gs = [0];
  let medias = 0;
  for (let k = 0; k < 44; k++) {
    if (!((relacion(k, P[k]) >> (12 + e)) & 1)) { medias |= relacion(k, P[k]); continue; }
    medias |= relacionAMedias(k, P[k], e);
    for (const g of alineaciones(k, P[k], e)) if (!gs.includes(g)) gs.push(g);
  }
  return gs.map((g) => ({ e, g })).filter((m) => m.g === 0 || (medias & 4095 & ~bloqueadas(girar(P, m))) !== 0);
}

// ---------- sitios: el hueco que ocupa una pieza (posturas que dejan la misma forma) ----------
const TIPO = (/** @type {number} */ k) => (k < 12 ? 'h' : k < 36 ? 'p' : 'e');
/** @type {Map<string, number>} */
const SITIOS = new Map();
/** @type {Map<number, number>} */
const SITIO = new Map();
/** Número del sitio de la pieza k en la postura p; los 44 primeros son los de la forma de cubo (sitio k = casa de la pieza k). @param {number} k @param {number} p */
export function sitio(k, p) {
  const c = k * 65536 + p;
  let s = SITIO.get(c);
  if (s === undefined) {
    const M = matriz(cuaternionDe(p));
    // (los vértices determinan el sitio; en las esquinas, solo dos: bastan, su pieza tiene simetría ternaria alrededor de ellos)
    const t = TIPO(k) + PIEZAS[k].vertices.map((v) => porMatriz(M, v).map((x) => (Math.round(x * 1e4) + 0)).join()).sort().join(';');
    s = SITIOS.get(t);
    if (s === undefined) { s = SITIOS.size; SITIOS.set(t, s); }
    SITIO.set(c, s);
  }
  return s;
}
for (let k = 0; k < 44; k++) if (sitio(k, IDENTIDAD) !== k) throw new Error('Clover con jumbling: dos piezas con el mismo sitio');
/** Cuántas piezas están fuera de los sitios de la forma de cubo. @param {Posturas} P */
export function fueraDeForma(P) {
  let n = 0;
  for (let k = 0; k < 44; k++) if (sitio(k, P[k]) >= 44) n++;
  return n;
}
/** ¿Tiene forma de cubo? @param {Posturas} P */
export const tieneFormaDeCubo = (P) => P.every((p, k) => sitio(k, p) < 44);
/** @returns {Posturas} */
export const posturasResueltas = () => new Array(44).fill(IDENTIDAD);
