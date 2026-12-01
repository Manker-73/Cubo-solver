// Jumbling: qué giros se permiten según la forma y BFS de formas alcanzables.
import { createHash } from 'node:crypto';
//
// Estado de forma: la postura (matriz de rotación) de cada pieza que se mueve. Los ejes
// (las 12 esferas de corte) están fijos respecto al núcleo. Un eje C está libre si ninguna
// pieza queda partida por la esfera C: cada pieza está entera dentro o entera fuera.
//
// Prueba de «partida»: la pieza de firma m y postura R ocupa R·Región(m). Partida por la
// esfera (c, r) ⇔ Región(m) partida por la esfera (Rᵀc, r). Si Rᵀc es el centro de un
// corte f, la respuesta es exacta (bit f de m: dentro / fuera). Si no, se decide con los
// vóxeles de la pieza (con caché).
//
// Ángulos de parada al girar el casquete A: los que llevan el centro de alguna esfera
// de borde de una pieza del casquete al centro de alguna esfera de corte (alineación),
// y de ellos solo los que liberan algún eje nuevo o dejan el casquete igual que estaba
// (como 180°). Ver el informe.
//
// Uso: node investigacion/clover/jumbling.mjs [s] [profundidad] [maxFormas]
import { parametros, piezasVoxel, EJES, NOMBRES_ARISTAS, rot, mv, mm, dot, sub, norm, cross, ID3 } from './geo.mjs';

const s = Number(process.argv[2] || 1.0);
const PROF = Number(process.argv[3] || 6);
const MAX = Number(process.argv[4] || 200000);
const P = parametros(s);
export const { piezas: todas } = piezasVoxel(P, { N: 36 });
const fija = todas.filter((p) => p.mascara === 0);
export const piezas = todas.filter((p) => p.mascara !== 0 && p.visible);
const ocultas = todas.filter((p) => p.mascara !== 0 && !p.visible);
const T = (M) => [[M[0][0], M[1][0], M[2][0]], [M[0][1], M[1][1], M[2][1]], [M[0][2], M[1][2], M[2][2]]];

// momento de inercia y centroide para la clave de forma (invariantes por las simetrías de la pieza)
for (const p of piezas) {
  const n = p.vox.length; const mu = [0, 0, 0];
  for (const x of p.vox) for (let k = 0; k < 3; k++) mu[k] += x[k] / n;
  const I = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const x of p.vox) { const d = sub(x, mu); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) I[a][b] += d[a] * d[b] / n; }
  p.mu = mu; p.I = I;
  // muestra reducida para la prueba de partida
  p.muestra = p.vox.filter((_, i) => i % 3 === 0);
  // tipo (congruencia): volumen y traza
  p.tipo = `${n}:${(I[0][0] + I[1][1] + I[2][2]).toFixed(3)}`;
  // esferas que forman parte de su borde (para los ángulos de parada)
  p.bordes = [];
  for (let f = 0; f < 12; f++) {
    const c = P.centros[f]; let dentro = false, fuera = false;
    for (const x of p.vox) { const d = norm(sub(x, c)) - P.r; if (Math.abs(d) < 0.08) { if (p.mascara & (1 << f)) dentro = true; else fuera = true; } }
    if (dentro || fuera) p.bordes.push(f);
  }
}

const cache = new Map();
/** ¿La pieza i, con postura R, queda partida por la esfera de corte e? */
export function partida(i, R, e) {
  const p = piezas[i]; const c = mv(T(R), P.centros[e]);
  for (let f = 0; f < 12; f++) if (norm(sub(c, P.centros[f])) < 1e-6) return false; // alineada con un corte: entera a un lado
  const k = `${i}|${c.map((v) => v.toFixed(5)).join(',')}`;
  let v = cache.get(k);
  if (v === undefined) {
    let dentro = false, fuera = false;
    for (const x of p.muestra) { const d = (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2 + (x[2] - c[2]) ** 2 - P.r2; if (d < -1e-9) dentro = true; else if (d > 1e-9) fuera = true; if (dentro && fuera) break; }
    v = dentro && fuera; cache.set(k, v);
  }
  return v;
}
export function enCasquete(i, R, e) {
  const p = piezas[i]; const x = mv(R, p.mu); // el centroide basta si no está partida
  return norm(sub(x, P.centros[e])) < P.r;
}
export function libres(poses) {
  const res = [];
  for (let e = 0; e < 12; e++) { let ok = true; for (let i = 0; i < piezas.length && ok; i++) if (partida(i, poses[i], e)) ok = false; if (ok) res.push(e); }
  return res;
}
// Opciones (variables de entorno):
//   TODOS=1   en cada eje libre, todos los ángulos de alineación (sin exigir que liberen algo nuevo)
//   CANON=24  cuenta formas salvo rotaciones del cubo; CANON=48, también salvo reflexiones
const TODOS = process.env.TODOS === '1';
const CANON = Number(process.env.CANON || 1);
const SIMETRIAS = [];
for (const p of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) for (let sg = 0; sg < 8; sg++) {
  const Q = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (j === p[i] ? ((sg >> i) & 1 ? -1 : 1) : 0)));
  const det = Q[0][0] * (Q[1][1] * Q[2][2] - Q[1][2] * Q[2][1]) - Q[0][1] * (Q[1][0] * Q[2][2] - Q[1][2] * Q[2][0]) + Q[0][2] * (Q[1][0] * Q[2][1] - Q[1][1] * Q[2][0]);
  if (CANON === 48 || (CANON === 24 && det > 0) || (CANON === 1 && det > 0 && Q.every((f, i) => f[i] === 1))) SIMETRIAS.push(Q);
}
const red = (v) => (Math.abs(v) < 5e-5 ? 0 : v).toFixed(4);
export function clave(poses) {
  let mejor = null;
  for (const Q of SIMETRIAS) {
    const ks = piezas.map((p, i) => { const R = mm(Q, poses[i]); const m = mv(R, p.mu); const I = mm(mm(R, p.I), T(R)); return `${p.tipo}@${m.map(red).join(',')}/${[I[0][0], I[1][1], I[2][2], I[0][1], I[0][2], I[1][2]].map(red).join(',')}`; });
    const k = createHash('sha1').update(ks.sort().join(';')).digest('base64').slice(0, 16);
    if (mejor === null || k < mejor) mejor = k;
  }
  return mejor;
}
export function girar(poses, e, ang) {
  const G = rot(EJES[e], ang);
  return poses.map((R, i) => (enCasquete(i, R, e) ? mm(G, R) : R));
}
/** Ángulos de alineación del casquete e. */
export function angulos(poses, e) {
  const a = EJES[e]; const set = new Set([Math.PI]);
  for (let i = 0; i < piezas.length; i++) {
    if (!enCasquete(i, poses[i], e)) continue;
    for (const f of piezas[i].bordes) {
      const d1 = mv(poses[i], P.centros[f]);
      for (let g = 0; g < 12; g++) {
        const d2 = P.centros[g];
        if (Math.abs(dot(d1, a) - dot(d2, a)) > 1e-6) continue;
        const p1 = sub(d1, a.map((x) => x * dot(d1, a))), p2 = sub(d2, a.map((x) => x * dot(d2, a)));
        if (norm(p1) < 1e-6 || Math.abs(norm(p1) - norm(p2)) > 1e-6) continue;
        let ang = Math.atan2(dot(cross(p1, p2), a), dot(p1, p2)); if (ang < 0) ang += 2 * Math.PI;
        if (ang > 1e-6 && ang < 2 * Math.PI - 1e-6) set.add(Math.round(ang * 1e8) / 1e8);
      }
    }
  }
  return [...set];
}

export const POSTURAS = new Set();
export function bfs({ prof = PROF, max = MAX, log = true } = {}) {
  const inicio = piezas.map(() => ID3);
  const vistos = new Map([[clave(inicio), 0]]);
  let frontera = [inicio]; const porNivel = [1];
  const libresPorForma = new Map();
  for (let d = 1; d <= prof && frontera.length && vistos.size < max; d++) {
    const nueva = [];
    for (const poses of frontera) {
      const L = libres(poses);
      libresPorForma.set(L.length, (libresPorForma.get(L.length) || 0) + 1);
      for (const e of L) {
        const genericos = TODOS ? null : new Set(libres(girar(poses, e, 0.3141)));
        for (const ang of angulos(poses, e)) {
          const hijo = girar(poses, e, ang);
          const Lh = TODOS ? null : libres(hijo);
          if (!TODOS && Math.abs(ang - Math.PI) > 1e-6 && !Lh.some((f) => !genericos.has(f))) continue; // no libera nada nuevo
          const k = clave(hijo);
          if (vistos.has(k)) continue;
          vistos.set(k, d); nueva.push(hijo);
          for (const R of hijo) POSTURAS.add(R.flat().map(red).join(','));
          if (vistos.size >= max) break;
        }
      }
    }
    porNivel.push(nueva.length); frontera = nueva;
    if (log) console.log(`profundidad ${d}: ${nueva.length} formas nuevas (total ${vistos.size}); posturas distintas de piezas: ${POSTURAS.size}`);
  }
  return { porNivel, total: vistos.size, libresPorForma };
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('jumbling.mjs')) {
  console.log(`s = ${s}, r = ${P.r.toFixed(4)}; piezas que se mueven: ${piezas.length} (${[...new Set(piezas.map((p) => p.mascara.toString(2).split('1').length - 1))].map((k) => `${piezas.filter((p) => p.mascara.toString(2).split('1').length - 1 === k).length} de ${k} casquete(s)`).join(', ')}); fija: ${fija.length}; ocultas (sin pegatinas, no se cuentan): ${ocultas.length}`);
  const ini = piezas.map(() => ID3);
  console.log('libres resuelto:', libres(ini).map((e) => NOMBRES_ARISTAS[e]).join(' '));
  for (const grados of [70.5288, 109.4712, 180]) {
    const h = girar(ini, 0, grados * Math.PI / 180);
    console.log(`UF ${grados}°: libres ${libres(h).map((e) => NOMBRES_ARISTAS[e]).join(' ')}`);
  }
  console.log('ángulos de alineación de UF en el resuelto (°):', angulos(ini, 0).map((a) => (a * 180 / Math.PI).toFixed(4)).sort((x, y) => x - y).join(', '));
  for (const g of [10, 45, 70.5288, 109.4712, 135]) { const h = girar(ini, 0, g * Math.PI / 180); console.log(`  UF ${g}°: bloqueados ${[...Array(12).keys()].filter((e) => !libres(h).includes(e)).map((e) => NOMBRES_ARISTAS[e]).join(" ")}`); }
  const t = Date.now();
  const r = bfs();
  console.log(`BFS: ${r.total} formas en ${((Date.now() - t) / 1000).toFixed(1)} s; por profundidad: ${r.porNivel.join(', ')}`);
  console.log('formas expandidas por número de ejes libres:', [...r.libresPorForma].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${v}`).join(' '));
}
