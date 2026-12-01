// Solver por tablas de Minkwitz (src/core/minkwitz.js) del Clover sin jumbling: soluciones
// siempre correctas, más largas que las óptimas. Mide longitud y tiempo.
// Uso: node investigacion/clover/minkwitz.mjs [casos] [ms de tablas]
import { parametros, pegatinas, permGiro180, NOMBRES_ARISTAS } from './geo.mjs';
import { crearTablasMinkwitz } from '../../src/core/minkwitz.js';
import { rngConSemilla } from '../../src/core/rng.js';
const CASOS = Number(process.argv[2] || 200); const MS = Number(process.argv[3] || 3000);
const peg = pegatinas(parametros(1.0), 240).filter((p) => p.area > 1e-3);
const n = peg.length;
const gens = NOMBRES_ARISTAS.map((_, e) => Int16Array.from(permGiro180(peg, e)));
const bits = (m) => m.toString(2).split('1').length - 1;
// base: un punto de cada pieza que se mueve (una pegatina por pieza): centros y luego aristas
const vistos = new Set(); const base = [];
for (const k of [2, 1]) for (let i = 0; i < n; i++) if (bits(peg[i].mascara) === k && !vistos.has(peg[i].mascara)) { vistos.add(peg[i].mascara); base.push(i); }
const reducir = (w) => { const r = []; for (const m of w) { if (r.length && r[r.length - 1] === m) r.pop(); else r.push(m); } return r; };
const rng = rngConSemilla(7);
const t0 = Date.now();
const T = crearTablasMinkwitz({ puntos: n, base, generadores: gens.map((perm, i) => ({ perm, palabra: [i] })), inverso: (m) => m, reducir, rng, msMax: MS });
console.log(`tablas: ${Date.now() - t0} ms (base de ${base.length} puntos)`);
const prod = (a, b) => { const r = new Int16Array(a.length); for (let i = 0; i < a.length; i++) r[i] = b[a[i]]; return r; };
const lon = []; let tt = 0;
for (let c = 0; c < CASOS; c++) {
  let g = Int16Array.from({ length: n }, (_, i) => i);
  for (let q = 0; q < 300; q++) g = prod(g, gens[Math.floor(rng() * 12)]);
  const t = Date.now();
  const sol = T.resolver(base.map((b) => g[b]));
  tt += Date.now() - t;
  let h = g; for (const m of sol) h = prod(h, gens[m]);
  if (!h.every((x, i) => x === i)) throw new Error('solución incorrecta');
  lon.push(sol.length);
}
lon.sort((a, b) => a - b);
console.log(`${CASOS} estados al azar: longitud media ${(lon.reduce((a, b) => a + b, 0) / CASOS).toFixed(1)}, mediana ${lon[CASOS >> 1]}, máx. ${lon[CASOS - 1]}; ${(tt / CASOS).toFixed(2)} ms por solución`);
