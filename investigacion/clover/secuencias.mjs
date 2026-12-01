// Comprueba secuencias con giros jumbling: legalidad paso a paso, si vuelve a la forma de
// cubo y qué piezas cambian de sitio (y de órbita). Notación: UF = 180°; UF+ / UF- = ±α,
// con α = arccos(1/3) = 70,53° o α = 109,47° (se prueban las dos lecturas).
// Uso: node investigacion/clover/secuencias.mjs [s]
process.argv[3] = '0';
const J = await import('./jumbling.mjs');
const { piezas, girar, libres } = J;
import { NOMBRES_ARISTAS, ID3, mv, norm, sub, nombresMascara } from './geo.mjs';
const A1 = Math.acos(1 / 3), A2 = Math.PI - A1;
function aplicar(seq, alfa) {
  let poses = piezas.map(() => ID3);
  for (const m of seq.split(' ')) {
    const e = NOMBRES_ARISTAS.indexOf(m.replace(/[+-]/, ''));
    const ang = m.endsWith('+') ? alfa : m.endsWith('-') ? -alfa : Math.PI;
    if (!libres(poses).includes(e)) return { error: `${m} bloqueado` };
    poses = girar(poses, e, ang);
  }
  // ¿forma de cubo? cada pieza ocupa el sitio de origen de alguna pieza del mismo tipo
  const destino = poses.map((R, i) => {
    const c = mv(R, piezas[i].mu);
    const j = piezas.findIndex((q) => q.tipo === piezas[i].tipo && norm(sub(q.mu, c)) < 1e-3);
    return j;
  });
  if (destino.some((j) => j < 0)) return { forma: 'no es cubo' };
  const movidas = destino.map((j, i) => [i, j]).filter(([i, j]) => i !== j);
  return { forma: 'cubo', movidas: movidas.map(([i, j]) => `${nombresMascara(piezas[i].mascara)}→${nombresMascara(piezas[j].mascara)}`) };
}
for (const seq of ['UF+ DR+ FR DR- UF-', 'UF+ UR UF-', 'UF+ FL UF-', 'UF- UR UF+', 'UF+ UR+ UF UR- UF-', 'FR- UL- UF FR+ UL+ UF']) {
  for (const [nom, a] of [['70,53° antihorario', A1], ['109,47° antihorario', A2], ['70,53° horario', -A1], ['109,47° horario', -A2]]) console.log(`${seq}  (+ = ${nom}):`, JSON.stringify(aplicar(seq, a)));
}
