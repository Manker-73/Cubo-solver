// Comprueba que las escenas del prototipo de dibujo solo usan giros permitidos (jumbling.mjs).
// Uso: node investigacion/clover/comprobar-escenas.mjs
process.argv[3] = '0';
const { piezas, girar, libres } = await import('./jumbling.mjs');
import { NOMBRES_ARISTAS, ID3 } from './geo.mjs';
const { ESCENAS: escenas } = await import('./escenas-def.mjs');
for (const [nom, seq] of Object.entries(escenas)) {
  let p = piezas.map(() => ID3); const txt = [];
  for (const [ax, ang] of seq) { const ok = libres(p).includes(ax); txt.push(`${NOMBRES_ARISTAS[ax]}(${(ang * 180 / Math.PI).toFixed(1)}°)${ok ? '' : ' BLOQUEADO'}`); p = girar(p, ax, ang); }
  console.log(nom + ':', txt.join(' '));
}
// Mezcla legal al azar (semilla fija) con giros jumbling, para la escena «mezcla-jumbling».
const { angulos } = await import('./jumbling.mjs');
let sem = 11; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
let p = piezas.map(() => ID3); const seq = [];
for (let k = 0; k < 8; k++) {
  const L = libres(p).filter((x) => !seq.length || x !== seq[seq.length - 1][0]); const ax = L[Math.floor(rnd() * L.length)];
  const angs = angulos(p, ax).filter((a) => Math.abs(a - Math.PI) > 1e-6); // preferir jumbling
  const ang = angs.length && rnd() < 0.7 ? angs[Math.floor(rnd() * angs.length)] : Math.PI;
  seq.push([ax, ang]); p = girar(p, ax, ang);
}
console.log('mezcla legal:', JSON.stringify(seq.map(([a, g]) => [NOMBRES_ARISTAS[a], +(g * 180 / Math.PI).toFixed(4)])));
