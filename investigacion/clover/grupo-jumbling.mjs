// Grupo de los centros en forma de cubo CON jumbling: generado por los giros de 180° y el
// algoritmo jumbling de Jaap (UF+ DR+ FR DR- UF-, que vuelve a la forma de cubo y cambia
// centros de órbita). Las aristas: se comprueba si el algoritmo las mueve o gira.
// Uso: node investigacion/clover/grupo-jumbling.mjs [s]
process.argv[3] = '0';
const { piezas, girar, libres } = await import('./jumbling.mjs');
import { NOMBRES_ARISTAS, ID3, mv, norm, sub, EJES, rot } from './geo.mjs';
import { ordenGrupo } from '../../src/core/grupo.js';
const A = -Math.acos(1 / 3); // «+» = 70,53° en sentido horario (ver secuencias.mjs)
const bits = (m) => m.toString(2).split('1').length - 1;
const cen = piezas.map((p, i) => i).filter((i) => bits(piezas[i].mascara) === 2);
const ari = piezas.map((p, i) => i).filter((i) => bits(piezas[i].mascara) === 1);
function aplicar(seq) {
  let poses = piezas.map(() => ID3);
  for (const m of seq.split(' ')) {
    const e = NOMBRES_ARISTAS.indexOf(m.replace(/[+-]/, ''));
    if (!libres(poses).includes(e)) throw new Error(m + ' bloqueado');
    poses = girar(poses, e, m.endsWith('+') ? A : m.endsWith('-') ? -A : Math.PI);
  }
  // destino de cada pieza y, para las aristas, si quedan giradas (el eje de su arista invertido)
  const dest = poses.map((R, i) => piezas.findIndex((q) => q.tipo === piezas[i].tipo && norm(sub(q.mu, mv(R, piezas[i].mu))) < 1e-3));
  if (dest.some((j) => j < 0)) throw new Error('no vuelve a la forma de cubo');
  const giro = ari.map((i) => { const R = poses[i]; const e = Math.log2(piezas[i].mascara); const v = mv(R, sub(piezas[i].mu, EJES[e].map((x) => x * 0))); return norm(sub(v, piezas[dest[i]].mu)) < 1e-3; });
  return { dest };
}
const permCentros = (dest) => cen.map((i) => cen.indexOf(dest[i]));
const gens = NOMBRES_ARISTAS.map((n) => permCentros(aplicar(n).dest));
const J = aplicar('UF+ DR+ FR DR- UF-');
console.log('el algoritmo mueve aristas:', ari.some((i) => J.dest[i] !== i));
const G180 = ordenGrupo(gens);
const GJ = ordenGrupo([...gens, permCentros(J.dest)]);
const f = (n) => { let r = 1n; for (let k = 2n; k <= BigInt(n); k++) r *= k; return r; };
console.log(`centros, solo 180°: ${G180} (= 6!⁴/2: ${G180 === f(6) ** 4n / 2n})`);
console.log(`centros, 180° + jumbling: ${GJ} (24! = ${f(24)}; 24!/2 = ${f(24) / 2n})`);
const orbitas = (gs) => { const vis = new Array(24).fill(-1); let k = 0; for (let i = 0; i < 24; i++) if (vis[i] < 0) { const o = [i]; vis[i] = k; for (let q = 0; q < o.length; q++) for (const g of gs) if (vis[g[o[q]]] < 0) { vis[g[o[q]]] = k; o.push(g[o[q]]); } k++; } return [...Array(k).keys()].map((j) => vis.filter((x) => x === j).length); };
console.log('órbitas con J:', orbitas([...gens, permCentros(J.dest)]).join(', '));
const J2 = aplicar('FR- UL- UF FR+ UL+ UF');
const todos = [...gens, permCentros(J.dest), permCentros(J2.dest)];
console.log('con los dos algoritmos de Jaap:', ordenGrupo(todos), '; órbitas', orbitas(todos).join(', '));

// Variantes rotadas (24 rotaciones del cubo, renombrando caras) de los dos algoritmos, y grupo
// completo (centros + aristas, con su giro) de las posiciones en forma de cubo.
const ROT_Y = { U: 'U', D: 'D', F: 'R', R: 'B', B: 'L', L: 'F' };
const ROT_X = { R: 'R', L: 'L', U: 'F', F: 'D', D: 'B', B: 'U' };
const norma = (n) => NOMBRES_ARISTAS.find((x) => x === n || x === n[1] + n[0]);
const renombrar = (seq, map) => seq.split(' ').map((m) => { const s = m.replace(/[^+-]/g, ''); return norma(map[m[0]] + map[m[1]]) + s; }).join(' ');
const variantes = new Set();
for (const alg of ['UF+ DR+ FR DR- UF-', 'FR- UL- UF FR+ UL+ UF']) {
  let frontera = [alg]; variantes.add(alg);
  while (frontera.length) { const nf = []; for (const s of frontera) for (const m of [ROT_Y, ROT_X]) { const r = renombrar(s, m); if (!variantes.has(r)) { variantes.add(r); nf.push(r); } } frontera = nf; }
}
const girada = (R) => R[0][0] + R[1][1] + R[2][2] < 0; // traza −1: giro de 180°
function permCompleta(seq) {
  let poses = piezas.map(() => ID3);
  for (const m of seq.split(' ')) {
    const e = NOMBRES_ARISTAS.indexOf(m.replace(/[+-]/, ''));
    if (!libres(poses).includes(e)) return null;
    poses = girar(poses, e, m.endsWith('+') ? A : m.endsWith('-') ? -A : Math.PI);
  }
  const dest = poses.map((R, i) => piezas.findIndex((q) => q.tipo === piezas[i].tipo && norm(sub(q.mu, mv(R, piezas[i].mu))) < 1e-3));
  if (dest.some((j) => j < 0)) return null;
  // puntos: 24 centros, luego 2 por arista (las dos pegatinas)
  const p = new Array(48);
  cen.forEach((i, k) => { p[k] = cen.indexOf(dest[i]); });
  ari.forEach((i, k) => { const d = ari.indexOf(dest[i]); const g = girada(poses[i]) ? 1 : 0; p[24 + 2 * k] = 24 + 2 * d + g; p[24 + 2 * k + 1] = 24 + 2 * d + (1 - g); });
  return p;
}
const g180 = NOMBRES_ARISTAS.map((n) => permCompleta(n));
const gj = [...variantes].map(permCompleta).filter(Boolean);
console.log(`variantes rotadas: ${variantes.size}, legales y en forma de cubo: ${gj.length}`);
const o180 = ordenGrupo(g180), oJ = ordenGrupo([...g180, ...gj]);
console.log(`grupo completo (centros + aristas), solo 180°: ${o180}`);
console.log(`grupo completo con jumbling (forma de cubo): ${oJ} = 24!·2^${Math.log2(Number(oJ / f(24)))} ; órbitas de centros: ${orbitas(gj.map((g) => g.slice(0, 24)).concat(g180.map((g) => g.slice(0, 24)))).join(', ')}`);
// a la vista: el grupo solo tiene permutaciones pares de centros, pero cualquier colocación de
// colores se alcanza (si hace falta una impar, se compone con un cambio de dos centros iguales):
// estabilizador de la colocación resuelta = (S4)^6 ∩ A24, de orden 4!^6/2.
console.log(`colocaciones distintas a la vista (4 centros iguales de cada color): ${oJ / (f(4) ** 6n / 2n)}`);
