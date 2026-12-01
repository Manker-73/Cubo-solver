// Barrido de parámetros del corte (s, r): qué tipos de pieza aparecen y el orden del grupo.
// Sirve para saber qué hay que medir en el puzzle físico: el resultado solo depende de la
// «región» de parámetros, no del valor exacto.
// Uso: node investigacion/clover/barrido.mjs
import { parametros, pegatinas, permGiro180, NOMBRES_ARISTAS } from './geo.mjs';
import { ordenGrupo } from '../../src/core/grupo.js';
const bits = (m) => m.toString(2).split('1').length - 1;
const filas = [];
for (const s of [0.6, 0.9, 1.2, 1.4, 1.6, 2.5, 6]) {
  const r0 = Math.sqrt(1 + s * s - Math.SQRT2 * s);
  for (const dr of [-0.06, 0, 0.06]) {
    const P = parametros(s, r0 + dr);
    const peg = pegatinas(P, 160).filter((p) => p.area > 2e-3);
    const tipos = new Map();
    for (const p of peg) { const k = bits(p.mascara); tipos.set(k, (tipos.get(k) || 0) + 1); }
    let orden = '—';
    try { orden = String(ordenGrupo(NOMBRES_ARISTAS.map((_, e) => permGiro180(peg, e)))); } catch (e) { orden = 'error: ' + e.message.slice(0, 40); }
    filas.push(`| ${s} | ${(r0 + dr).toFixed(3)} (${dr >= 0 ? '+' : ''}${dr}) | ${[...tipos].sort().map(([k, v]) => `${k}c:${v}`).join(' ')} | ${peg.length} | ${orden} |`);
  }
}
console.log('| s | r | pegatinas por nº de casquetes | pegatinas | |G| (180°) |\n|---|---|---|---|---|');
console.log(filas.join('\n'));
