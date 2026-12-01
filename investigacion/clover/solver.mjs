// Solver óptimo del Clover Cube SIN jumbling (solo giros de 180°): ¿cabe en la app?
//
// Estado: 24 centros (4 órbitas de 6; los centros de una órbita son de 6 colores distintos,
// así que todos se distinguen) + 12 aristas que solo giran (orientación 0/1).
// Cada giro de 180° = una transposición en dos órbitas de centros + girar su arista.
// Heurística: máx. de (a) tablas de pares de órbitas (720² entradas, 6 tablas) y
// (b) número de aristas giradas (cada giro gira exactamente una). IDA*.
//
// Uso: node investigacion/clover/solver.mjs [casos] [semilla]
import { parametros, pegatinas, permGiro180, NOMBRES_ARISTAS } from './geo.mjs';
import { ordenGrupo } from '../../src/core/grupo.js';

const CASOS = Number(process.argv[2] || 200);
let semilla = Number(process.argv[3] || 1);
const rnd = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };

const peg = pegatinas(parametros(1.0), 240).filter((p) => p.area > 1e-3);
const bits = (m) => m.toString(2).split('1').length - 1;
const gens = NOMBRES_ARISTAS.map((_, e) => permGiro180(peg, e));
// centros = pegatinas de 2 casquetes (una por pieza); aristas = las de 1 casquete (dos por pieza)
const cent = peg.map((p, i) => i).filter((i) => bits(peg[i].mascara) === 2);
// órbitas de centros
const orb = new Map(); let k = 0;
for (const i of cent) if (!orb.has(i)) { const o = [i]; orb.set(i, k); for (let q = 0; q < o.length; q++) for (const g of gens) if (!orb.has(g[o[q]])) { orb.set(g[o[q]], k); o.push(g[o[q]]); } k++; }
const ORB = [0, 1, 2, 3].map((j) => cent.filter((i) => orb.get(i) === j));
// movimiento → por órbita, la transposición (índices locales 0..5) o null
const MOV = gens.map((g, e) => ({
  e,
  tr: ORB.map((O) => { const a = O.findIndex((i) => g[i] !== i); if (a < 0) return null; const b = O.indexOf(g[O[a]]); return [a, b]; }),
}));
console.log('transposiciones por giro (órbita: posiciones):', MOV.map((m) => `${NOMBRES_ARISTAS[m.e]} ${m.tr.map((t, j) => (t ? `${j}:${t}` : '')).filter(Boolean).join(' ')}`).join(' | '));

// codificación de una permutación de 6 (posición → pieza) con índice de Lehmer
const F = [1, 1, 2, 6, 24, 120, 720];
function idx6(p) { let r = 0; for (let i = 0; i < 6; i++) { let c = 0; for (let j = i + 1; j < 6; j++) if (p[j] < p[i]) c++; r += c * F[5 - i]; } return r; }
const PERMS = []; (function gen(p, usados) { if (p.length === 6) { PERMS[idx6(p)] = p.slice(); return; } for (let x = 0; x < 6; x++) if (!usados[x]) { usados[x] = 1; p.push(x); gen(p, usados); p.pop(); usados[x] = 0; } })([], []);
// tabla de transición: tras[perm][a*6+b] = índice tras intercambiar posiciones a y b
const SW = new Int16Array(720 * 36);
for (let pi = 0; pi < 720; pi++) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const p = PERMS[pi].slice(); [p[a], p[b]] = [p[b], p[a]]; SW[pi * 36 + a * 6 + b] = idx6(p); }
const swapIdx = (pi, a, b) => SW[pi * 36 + a * 6 + b];
const PESO = Number(process.env.PESO || 1); // >1: búsqueda ponderada (no óptima, mucho más rápida)

// tablas de pares (i, j)
const t0 = Date.now();
const PARES = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) PARES.push([i, j]);
const TAB = PARES.map(([i, j]) => {
  const T = new Int8Array(720 * 720).fill(-1); T[0] = 0; let fr = [0], d = 0;
  while (fr.length) { const nf = []; d++; for (const x of fr) { const a = Math.floor(x / 720), b = x % 720; for (const m of MOV) { const ta = m.tr[i], tb = m.tr[j]; if (!ta && !tb) continue; const na = ta ? swapIdx(a, ta[0], ta[1]) : a, nb = tb ? swapIdx(b, tb[0], tb[1]) : b; const y = na * 720 + nb; if (T[y] < 0) { T[y] = d; nf.push(y); } } } fr = nf; }
  return T;
});
console.log(`tablas: 6 × 518.400 B = ${(6 * 518400 / 1e6).toFixed(1)} MB; ${((Date.now() - t0) / 1000).toFixed(2)} s; máximos: ${TAB.map((T) => T.reduce((a, b) => Math.max(a, b), 0)).join(', ')}`);

// distancia de cada órbita sola (6! estados): cada giro toca exactamente dos órbitas, así que
// ⌈Σ dᵢ / 2⌉ también es una cota inferior.
const UNA = [0, 1, 2, 3].map((i) => { const T = new Int8Array(720).fill(-1); T[0] = 0; let fr = [0], d = 0; while (fr.length) { d++; const nf = []; for (const x of fr) for (const m of MOV) if (m.tr[i]) { const y = swapIdx(x, m.tr[i][0], m.tr[i][1]); if (T[y] < 0) { T[y] = d; nf.push(y); } } fr = nf; } return T; });
console.log('máximo de una órbita sola:', UNA.map((T) => T.reduce((a, b) => Math.max(a, b), 0)).join(', '));
const h = (st) => { let m = 0; if (!SOLO_CENTROS) for (const x of st.e) m += x; const sum = Math.ceil((UNA[0][st.c[0]] + UNA[1][st.c[1]] + UNA[2][st.c[2]] + UNA[3][st.c[3]]) / 2); if (sum > m) m = sum; for (let q = 0; q < 6; q++) { const [i, j] = PARES[q]; const v = TAB[q][st.c[i] * 720 + st.c[j]]; if (v > m) m = v; } return m; };
const aplicar = (st, m) => ({ c: st.c.map((pi, j) => (m.tr[j] ? swapIdx(pi, m.tr[j][0], m.tr[j][1]) : pi)), e: st.e.map((x, q) => (q === m.e ? x ^ 1 : x)) });
const SOLO_CENTROS = process.env.CENTROS === '1'; // fase de centros: ignora las aristas
const resuelto = (st) => st.c.every((x) => x === 0) && (SOLO_CENTROS || st.e.every((x) => x === 0));

function resolver(st) {
  let nodos = 0;
  for (let lim = h(st); lim < 60; lim++) {
    const sol = [];
    const dfs = (s, g, prev) => { nodos++; const hh = h(s); if (g + PESO * hh > lim) return false; if (hh === 0 && resuelto(s)) return true; for (const m of MOV) { if (m.e === prev) continue; sol.push(m.e); if (dfs(aplicar(s, m), g + 1, m.e)) return true; sol.pop(); } return false; };
    if (dfs(st, 0, -1)) return { sol: sol.slice(), nodos };
  }
  return null;
}
// estado aleatorio uniforme: 300 giros al azar (el grupo es pequeño: se mezcla de sobra)
const hist = new Map(); let tTot = 0, nTot = 0, maxNodos = 0;
for (let c = 0; c < CASOS; c++) {
  let st = { c: [0, 0, 0, 0], e: new Array(12).fill(0) };
  for (let q = 0; q < 300; q++) st = aplicar(st, MOV[Math.floor(rnd() * 12)]);
  const t = Date.now(); const r = resolver(st); tTot += Date.now() - t; nTot += r.nodos; maxNodos = Math.max(maxNodos, r.nodos);
  // comprobación: aplicar la solución giro a giro
  let s2 = st; for (const e of r.sol) s2 = aplicar(s2, MOV[e]); if (!resuelto(s2)) throw new Error('solución incorrecta');
  hist.set(r.sol.length, (hist.get(r.sol.length) || 0) + 1);
  if (process.env.DETALLE) console.log(`caso ${c}: ${r.sol.length} giros, ${r.nodos} nodos, ${Date.now() - t} ms`);
}
console.log(`${CASOS} estados al azar: longitudes óptimas ${[...hist].sort((a, b) => a[0] - b[0]).map(([l, n]) => `${l}:${n}`).join(' ')}; media ${([...hist].reduce((s, [l, n]) => s + l * n, 0) / CASOS).toFixed(2)}; ${(tTot / CASOS).toFixed(1)} ms y ${Math.round(nTot / CASOS)} nodos de media (máx. ${maxNodos})`);
console.log('|G| (180°) =', ordenGrupo(gens));

// Fase 2 (FASES=1): con los centros resueltos solo quedan aristas giradas (un subgrupo de 2⁹
// patrones). BFS de todos los patrones alcanzables guardando una palabra corta para cada uno:
// meet-in-the-middle sobre palabras que dejan los centros como estaban.
if (process.env.FASES === '1') {
  const t1 = Date.now();
  // BFS por el grafo completo hasta profundidad D guardando (centros → palabra); cuando dos
  // palabras llevan a los mismos centros, w1·w2⁻¹ fija los centros: su patrón de aristas es de K.
  const D = Number(process.env.D || 8);
  const porCentros = new Map(); const K = new Map(); // patrón (12 bits) → palabra más corta
  K.set(0, []);
  let fr = [{ st: { c: [0, 0, 0, 0], e: new Array(12).fill(0) }, w: [] }];
  const kc = (st) => st.c.join(',');
  const ke = (st) => st.e.reduce((a, x, i) => a | (x << i), 0);
  porCentros.set(kc(fr[0].st), [fr[0]]);
  for (let d = 1; d <= D; d++) {
    const nf = [];
    for (const { st, w } of fr) for (const m of MOV) {
      if (w.length && w[w.length - 1] === m.e) continue;
      const s2 = aplicar(st, m); const w2 = [...w, m.e]; const k = kc(s2);
      const lista = porCentros.get(k);
      if (lista) {
        for (const o of lista) { const pat = ke(s2) ^ ke(o.st); const pal = [...w2, ...[...o.w].reverse()]; if (!K.has(pat) || K.get(pat).length > pal.length) K.set(pat, pal); }
        if (lista.length < 4) lista.push({ st: s2, w: w2 });
        continue;
      }
      porCentros.set(k, [{ st: s2, w: w2 }]); nf.push({ st: s2, w: w2 });
    }
    fr = nf;
    console.log(`fase 2: profundidad ${d}, ${porCentros.size} estados de centros, ${K.size} patrones de aristas con palabra`);
    if (K.size >= 512) break;
  }
  const dist = new Map([[0, 0]]); const pq = [[0, 0]]; const pasos = [...K].filter(([p]) => p !== 0);
  while (pq.length) { pq.sort((a, b) => a[0] - b[0]); const [d, p] = pq.shift(); if (d > dist.get(p)) continue; for (const [q, w] of pasos) { const r = p ^ q, nd = d + w.length; if (!dist.has(r) || nd < dist.get(r)) { dist.set(r, nd); pq.push([nd, r]); } } }
  const DL = [...dist.values()];
  console.log(`fase 2 combinando palabras: ${dist.size} patrones alcanzados; longitud media ${(DL.reduce((a, b) => a + b, 0) / DL.length).toFixed(1)}, máx. ${Math.max(...DL)} (antes de simplificar)`);
  const L = [...K.values()].map((w) => w.length);
  console.log(`fase 2: ${K.size} patrones (de 512), longitud media ${(L.reduce((a, b) => a + b, 0) / L.length).toFixed(1)}, máx. ${Math.max(...L)}; ${((Date.now() - t1) / 1000).toFixed(1)} s`);
}
