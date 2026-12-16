// Genera src/puzzles/clover-datos.js (noche 19): palabras de giros del Clover Cube que dejan todos los pétalos en su
// sitio y voltean hojas (la fase 2 del solver las combina para cada uno de los 512 patrones de hojas).
//
// Encuentro a medio camino: BFS desde el resuelto hasta PROFUNDIDAD giros guardando, para cada posición de los
// pétalos, la primera palabra que llega; si otra palabra llega a la misma, w1·w2⁻¹ (los giros son involuciones:
// w2⁻¹ = w2 al revés) no mueve los pétalos y voltea las hojas de w1 y w2 que no se repiten. Luego Dijkstra sobre los
// 512 patrones combinando palabras; se guardan solo las que usan las mejores combinaciones.
//
// Uso: node scripts/clover-datos.mjs [profundidad=6]
import { writeFileSync } from 'node:fs';

const { default: p } = await import('../src/puzzles/clover.js');
const C = p.clover;
const PROF = Number(process.argv[2] || 6);
const t0 = Date.now();
const girar = (c, m) => { for (const t of C.movs[m]) c[t.k] = C.sw[c[t.k] * 36 + t.ab]; };
const clave = (c) => ((c[3] * 720 + c[2]) * 720 + c[1]) * 720 + c[0];
const flips = (w) => w.reduce((x, m) => x ^ (1 << m), 0);

/** @type {Map<number, number[]>} posición de los pétalos -> primera palabra */
const vistos = new Map([[0, []]]);
/** @type {Map<number, number[]>} patrón de hojas -> palabra más corta (que no mueve los pétalos) */
const K = new Map();
let frontera = [{ c: [0, 0, 0, 0], w: [] }];
for (let d = 1; d <= PROF; d++) {
  const nueva = [];
  for (const { c, w } of frontera) {
    for (let m = 0; m < 12; m++) {
      if (w.length && w[w.length - 1] === m) continue;
      const c2 = c.slice(); girar(c2, m);
      const w2 = [...w, m];
      const k = clave(c2);
      const otra = vistos.get(k);
      if (otra) {
        const pal = C.simplificar([...w2, ...otra.slice().reverse()]);
        const pat = flips(pal);
        if (pat && (!K.has(pat) || K.get(pat).length > pal.length)) K.set(pat, pal);
        continue;
      }
      vistos.set(k, w2);
      nueva.push({ c: c2, w: w2 });
    }
  }
  frontera = nueva;
  console.log(`profundidad ${d}: ${vistos.size} posiciones de pétalos, ${K.size} patrones con palabra (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
// comprobación: cada palabra deja los pétalos resueltos
for (const w of K.values()) { const c = [0, 0, 0, 0]; for (const m of w) girar(c, m); if (c.some((x) => x)) throw new Error('una palabra mueve pétalos'); }
// Dijkstra sobre los 512 patrones
const lista = [...K.entries()].map(([pat, w]) => ({ pat, w }));
const mejor = new Map([[0, { d: 0, usadas: [] }]]);
const cola = [[0, 0]];
while (cola.length) {
  cola.sort((a, b) => a[0] - b[0]);
  const [d, x] = cola.shift();
  if (d > mejor.get(x).d) continue;
  for (let i = 0; i < lista.length; i++) {
    const y = x ^ lista[i].pat, nd = d + lista[i].w.length;
    if (!mejor.has(y) || nd < mejor.get(y).d) { mejor.set(y, { d: nd, usadas: [...mejor.get(x).usadas, i] }); cola.push([nd, y]); }
  }
}
if (mejor.size !== 512) throw new Error(`solo se llega a ${mejor.size} patrones de 512`);
const usadas = [...new Set([...mejor.values()].flatMap((v) => v.usadas))].sort((a, b) => a - b);
const D = [...mejor.values()].map((v) => v.d);
console.log(`512 patrones: longitud media ${(D.reduce((a, b) => a + b, 0) / 512).toFixed(2)}, máx. ${Math.max(...D)} (antes de simplificar); ${usadas.length} palabras usadas`);
const palabras = usadas.map((i) => lista[i].w);
const texto = `// @ts-check
// Datos del solver del Clover Cube (noche 19), generados con \`node scripts/clover-datos.mjs ${PROF}\` (no editar a mano).
// PALABRAS_ARISTAS: secuencias de giros (índices en ARISTAS de clover.js) que dejan todos los pétalos en su sitio y
// voltean algunas hojas. Con ellas, al iniciar, se calcula la secuencia más corta (combinándolas) para cada uno de
// los 512 patrones de hojas volteadas que quedan con los pétalos resueltos (la fase 2 del solver).
// ${palabras.length} palabras; fase 2 de ${(D.reduce((a, b) => a + b, 0) / 512).toFixed(2)} giros de media y ${Math.max(...D)} como mucho (antes de simplificar).
/** @type {number[][]} */
export const PALABRAS_ARISTAS = [
${palabras.map((w) => `  [${w.join(', ')}],`).join('\n')}
];
`;
writeFileSync(new URL('../src/puzzles/clover-datos.js', import.meta.url), texto);
console.log(`escrito src/puzzles/clover-datos.js (${(Date.now() - t0) / 1000} s)`);
