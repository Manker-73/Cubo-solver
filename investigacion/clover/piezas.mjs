// Piezas, pegatinas y grupo sin jumbling (solo giros de 180°) para varios cortes.
// Uso: node investigacion/clover/piezas.mjs [s ...]
//   s = distancia del centro de la esfera al centro del cubo (lado 2), sobre el eje de la arista.
//   Sin argumentos: Curvy Copter (s = 2,5) y Clover (s = 1,0 y 0,5) y el límite plano (Helicopter, s = 1000).
import { parametros, pegatinas, permGiro180, nombresMascara, NOMBRES_ARISTAS, angulosAlineados, S2 } from './geo.mjs';
import { ordenGrupo } from '../../src/core/grupo.js';

const lista = process.argv.slice(2).map(Number);
const valores = lista.length ? lista : [1000, 2.5, 1.0, 0.5];

function tipo(peg) {
  // tipo de pieza por el número de casquetes y de pegatinas
  return peg.mascara === 0 ? 'fija' : `${peg.mascara.toString(2).split('1').length - 1} casquetes`;
}

function factorizar(n) {
  const f = []; for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n]) { let k = 0; while (n % p === 0n) { n /= p; k++; } if (k) f.push(`${p}^${k}`); }
  if (n !== 1n) f.push(String(n)); return f.join('·');
}

for (const s of valores) {
  const P = parametros(s);
  const peg = pegatinas(P, 240).filter((p) => p.area > 1e-3); // descarta restos de muestreo
  console.log(`\n=== s = ${s}, r = ${P.r.toFixed(4)} (esquina dentro de sus casquetes: ${s > S2 ? 'sí' : 'no'}) ===`);
  // piezas = firmas distintas (cada firma es una pieza: lo comprueba la conexión de las pegatinas)
  const porMascara = new Map();
  for (const p of peg) { if (!porMascara.has(p.mascara)) porMascara.set(p.mascara, []); porMascara.get(p.mascara).push(p); }
  const tipos = new Map();
  for (const [m, ps] of porMascara) {
    const k = `${tipo(ps[0])}, ${ps.length} pegatina(s) de área ${ps.map((p) => p.area.toFixed(3)).join('/')}`;
    tipos.set(k, (tipos.get(k) || 0) + 1);
  }
  for (const [k, n] of tipos) console.log(`  ${n} × ${k}`);
  console.log(`  pegatinas: ${peg.length}; piezas visibles: ${porMascara.size}`);
  // ejemplo de nombres de las piezas de la cara U
  console.log('  cara U:', peg.filter((p) => p.cara === 'U').map((p) => nombresMascara(p.mascara)).join(' | '));
  const gens = NOMBRES_ARISTAS.map((_, e) => permGiro180(peg, e));
  const orden = ordenGrupo(gens);
  console.log(`  orden del grupo (giros de 180°, pegatinas distintas): ${orden} = ${factorizar(orden)}`);
  // órbitas de pegatinas
  const n = peg.length; const vis = new Array(n).fill(false); const orbitas = [];
  for (let i = 0; i < n; i++) if (!vis[i]) { const o = [i]; vis[i] = true; for (let q = 0; q < o.length; q++) for (const g of gens) if (!vis[g[o[q]]]) { vis[g[o[q]]] = true; o.push(g[o[q]]); } orbitas.push(o); }
  console.log(`  órbitas de pegatinas: ${orbitas.map((o) => o.length).sort((a, b) => b - a).join(', ')}`);
}

console.log('\nÁngulos de giro (grados) alrededor de UF que alinean las direcciones de las aristas:');
console.log(' ', angulosAlineados(0).map((a) => (a * 180 / Math.PI).toFixed(4)).join(', '));
console.log('  arccos(1/3) =', (Math.acos(1 / 3) * 180 / Math.PI).toFixed(4));
