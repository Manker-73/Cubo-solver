// Última capa del 3x3: las tablas OLL y PLL de src/tutoriales/algoritmos.js respetan las dos primeras capas, cada PLL es
// de la familia que dice y, entre todas, resuelven todos los casos con un solo algoritmo (OLL: 216; PLL: 288). Se
// comprueba sobre las pegatinas, con el blanco abajo y el amarillo arriba. (Venía de los tests del modo Aprender.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rngConSemilla } from '../src/core/rng.js';
import { baseNxN } from '../src/puzzles/nxn.js';
import { OLL, PLL } from '../src/tutoriales/algoritmos.js';

const B = baseNxN(3);
const AMARILLO = 3;
const parsear = (s) => s.trim().split(/\s+/);
const aplicar = (e, movs) => movs.reduce((x, m) => B.aplicarMovimiento(x, m), e);
const invertir = (movs) => movs.slice().reverse().map((m) => B.invertirMovimiento(m));
const BASE = aplicar(B.estadoResuelto(), ['z2']);
const AJUSTES = [[], ['U'], ["U'"], ['U2']];

// caras en orden U R F D L B, nueve pegatinas cada una
const centro = (e, i) => e[Math.floor(i / 9) * 9 + 4];
const DOS_CAPAS = [...Array(9).keys()].map((k) => 27 + k).concat([9, 18, 36, 45].flatMap((c) => [3, 4, 5, 6, 7, 8].map((k) => c + k)));
/** Con la última capa en U (los algoritmos con rotaciones del cubo la dejan en U): las otras dos capas, hechas. */
const dosCapas = (e) => e[4] === AMARILLO && DOS_CAPAS.every((i) => e[i] === centro(e, i));
const caraAmarilla = (e) => dosCapas(e) && [0, 1, 2, 3, 5, 6, 7, 8].every((i) => e[i] === AMARILLO);
const resuelto = (e) => e.every((c, i) => c === centro(e, i));

const ESQ_U = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11]]; // URF UFL ULB UBR
const ARI_U = [[5, 10], [7, 19], [3, 37], [1, 46]]; // UR UF UL UB
/** Tamaños de los ciclos de una permutación de cuatro; los de dos: a (contiguas) u o (opuestas o en diagonal). */
function tipoCiclos(p) {
  const vistos = new Set(), r = [];
  for (let i = 0; i < 4; i++) {
    const c = [];
    for (let j = i; !vistos.has(j); j = p[j]) { vistos.add(j); c.push(j); }
    if (c.length === 2) r.push((c[1] - c[0]) % 4 === 2 ? 'o' : 'a');
    else if (c.length > 2) r.push(String(c.length));
  }
  return r.sort().join('');
}
const FAMILIAS = { '|3': 'U', '|oo': 'H', '|aa': 'Z', '3|': 'A', 'aa|': 'E', '3|3': 'G', 'o|a': 'VY', 'o|o': 'N', 'a|o': 'TF', 'a|a': 'JR' };
/** Familias de la PLL que lleva a `e` desde el resuelto, con cualquier ajuste de U. */
function familias(e) {
  const r = [];
  for (const a of AJUSTES) {
    const x = aplicar(e, a);
    const ari = ARI_U.map(([, s]) => ARI_U.findIndex(([, q]) => centro(x, q) === x[s]));
    const esq = ESQ_U.map(([, s, t]) => ESQ_U.findIndex(([, q, w]) => [x[s], x[t]].includes(centro(x, q)) && [x[s], x[t]].includes(centro(x, w))));
    const f = FAMILIAS[`${tipoCiclos(esq)}|${tipoCiclos(ari)}`];
    if (f) r.push(f);
  }
  return r.join('');
}

const ORIENTACION = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 36, 37, 38, 45, 46, 47];
const orientacion = (e) => ORIENTACION.map((i) => (e[i] === AMARILLO ? 1 : 0)).join('');
/** Los estados distintos (según `clave`) a los que se llega desde las dos capas hechas con esos generadores. */
function casos(generadores, clave, cuantos) {
  const gen = generadores.map(parsear), rng = rngConSemilla(3), vistos = new Map();
  let e = BASE;
  for (let i = 0; i < 100000 && vistos.size < cuantos; i++) {
    e = aplicar(e, gen[Math.floor(rng() * gen.length)]);
    if (!vistos.has(clave(e))) vistos.set(clave(e), e);
  }
  assert.equal(vistos.size, cuantos);
  return vistos;
}

test('última capa 3x3: las OLL respetan las dos capas y resuelven los 216 casos con un algoritmo', () => {
  const buenas = OLL.map((o) => parsear(o.alg)).filter((m) => dosCapas(aplicar(BASE, m)) && dosCapas(aplicar(BASE, invertir(m))));
  assert.ok(buenas.length >= OLL.length - 1, `respetan las dos capas: ${buenas.length} de ${OLL.length}`);
  const todos = casos(['U', "R U R' U R U2 R'", "F R U R' U' F'", "R' F R' B2 R F' R' B2 R2"], orientacion, 216);
  for (const [clave, e] of todos) {
    assert.ok(caraAmarilla(e) || AJUSTES.some((a) => buenas.some((m) => caraAmarilla(aplicar(aplicar(e, a), m)))), `sin OLL: ${clave}`);
  }
});

test('última capa 3x3: las 21 PLL son de su familia y resuelven los 288 casos con un algoritmo', () => {
  assert.equal(PLL.length, 21);
  for (const p of PLL) {
    const e = aplicar(BASE, parsear(p.alg));
    assert.ok(caraAmarilla(e), `${p.nombre} no respeta las dos capas o la cara amarilla`);
    assert.ok(familias(e).includes(p.familia), `${p.nombre}: familia ${familias(e)}, dice ${p.familia}`);
  }
  const todos = casos(['U', "R U' R U R U R U' R' U' R2", "R' F R' B2 R F' R' B2 R2", "R U R' U' R' F R2 U' R' U' R U R' F'"], (e) => e.join(''), 288);
  // al revés: lo que se resuelve con ajuste + PLL + ajuste (o solo ajustes), acabe el cubo girado como acabe (la V lleva
  // una y)
  const resueltos = new Set();
  for (const giro of [[], ['y'], ['y2'], ["y'"]]) for (const fin of AJUSTES) for (const m of [[], ...PLL.map((p) => parsear(p.alg))]) for (const ini of AJUSTES) {
    const movs = [...ini, ...m, ...fin];
    const e = aplicar(aplicar(BASE, giro), invertir(movs));
    assert.ok(resuelto(aplicar(e, movs)));
    resueltos.add(e.join(''));
  }
  for (const clave of todos.keys()) assert.ok(resueltos.has(clave), `sin PLL: ${clave}`);
});
