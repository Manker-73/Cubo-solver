// Comprueba la dependencia entre las restricciones de paridad del Curvy Copter que da Jaap:
// para cada giro de 180°, cuántas transposiciones hace en cada órbita de centros y en las esquinas.
// Uso: node investigacion/clover/paridades.mjs [s]   (por defecto s = 2,5: Curvy Copter)
import { parametros, pegatinas, permGiro180, NOMBRES_ARISTAS } from './geo.mjs';
import { ordenGrupo } from '../../src/core/grupo.js';
const s = Number(process.argv[2] || 2.5);
const peg = pegatinas(parametros(s), 240).filter((p) => p.area > 1e-3);
const gens = NOMBRES_ARISTAS.map((_, e) => permGiro180(peg, e));
const n = peg.length; const orb = new Array(n).fill(-1); let k = 0;
for (let i = 0; i < n; i++) if (orb[i] < 0) { const o = [i]; orb[i] = k; for (let q = 0; q < o.length; q++) for (const g of gens) if (orb[g[o[q]]] < 0) { orb[g[o[q]]] = k; o.push(g[o[q]]); } k++; }
const tam = Array.from({ length: k }, (_, j) => orb.filter((x) => x === j).length);
const centros = [...Array(k).keys()].filter((j) => tam[j] === 6 && peg[orb.indexOf(j)].mascara.toString(2).split('1').length - 1 === 2);
console.log('órbitas de centros (6 pegatinas, 2 casquetes):', centros.length);
for (let e = 0; e < 12; e++) {
  const g = gens[e]; const tr = new Map();
  const vis = new Set();
  for (let i = 0; i < n; i++) { if (vis.has(i) || g[i] === i) continue; let c = 0, j = i; do { vis.add(j); j = g[j]; c++; } while (j !== i); tr.set(orb[i], (tr.get(orb[i]) || 0) + (c - 1)); }
  const txt = [...tr].map(([o, t]) => `${centros.includes(o) ? 'centros' + centros.indexOf(o) : 'órbita' + o + '(' + tam[o] + ')'}:${t}`).join(' ');
  console.log(NOMBRES_ARISTAS[e], txt);
}
console.log('|G| =', ordenGrupo(gens));
