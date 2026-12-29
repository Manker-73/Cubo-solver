// Skewb 2x2: geometría (32 piezas, los siete planos vuelven a sí mismos), giros comparados con el 2x2 y el Skewb de la
// web, grupo con Schreier–Sims, notación, validador con estados imposibles, scrambles de estado aleatorio, solver (cada
// solución aplicada giro a giro), óptimas cerca del resuelto, «Colocar piezas» y lo que dicen los consejos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle, REGISTRO } from '../src/puzzles/index.js';
import { rngConSemilla, elegir } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { rotacion } from '../src/core/geometria.js';
import { aplicarPerm, invertir, paridad } from '../src/core/perm.js';
import { crearModeloColocar, crearSesionColocar } from '../src/core/colocar.js';
import { ALCANCE, GIROS, PRESUPUESTO, RADIO, buscarCerca } from '../src/puzzles/skewb-2x2-solver.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor, conRelojLento } from './util.mjs';

const p = await cargarPuzzle('skewb-2x2');
const dos = await cargarPuzzle('2x2'), skewb = await cargarPuzzle('skewb');
const { geo } = p;
const e0 = p.estadoResuelto(), ident = e0.map((_, i) => i);
const CARAS = ['U', 'R', 'F', 'D', 'L', 'B'], ESQUINAS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const DE_CARA = CARAS.flatMap((c) => [c, c + "'", c + '2']), DE_ESQUINA = ESQUINAS.flatMap((c) => [c, c + "'"]);
const TODOS = [...DE_CARA, ...DE_ESQUINA];
const fact = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
const ap = (texto, e = e0) => p.aplicarSecuencia(e, p.parsear(texto));
const alAzar = (rng, n, giros = TODOS) => Array.from({ length: n }, () => elegir(rng, giros));

test('Skewb 2x2: registro (Otros), nota con sus autores y 34 giros', () => {
  assert.equal(REGISTRO.find((e) => e.id === 'skewb-2x2').categoria, 'others');
  assert.match(p.nota, /Yaroslavskiy.*Grigoriev.*Adam G\. Cowan.*LimCube/);
  assert.deepEqual(Object.keys(geo.perms).sort(), TODOS.slice().sort());
  assert.deepEqual(p.girosManuales().flatMap((g) => g.giros.map((x) => x.mov)).sort(), TODOS.slice().sort());
});

test('Skewb 2x2: 8 esquinas y 24 triángulos, y todo giro lleva los siete planos sobre sí mismos (nunca hay bloqueos)', () => {
  assert.equal(e0.length, 48);
  const piezas = new Map();
  for (const q of p.vista3D(e0).geometria.pegatinas) piezas.set(q.pieza, (piezas.get(q.pieza) || 0) + 1);
  assert.deepEqual([...piezas.values()].sort().join(''), '1'.repeat(24) + '3'.repeat(8));
  assert.equal(geo.cortes.length, 7);
  for (const m of TODOS) {
    const { eje, angulo } = geo.giros3D[m], g = rotacion(eje, angulo);
    for (const { n, h } of geo.cortes) {
      assert.equal(h, 0);
      const v = g(n);
      assert.ok(geo.cortes.some((c) => Math.abs(Math.abs(c.n[0] * v[0] + c.n[1] * v[1] + c.n[2] * v[2]) - 1) < 1e-9), m);
    }
    // cada giro mueve medio puzzle: 4 esquinas y 12 triángulos
    assert.equal(geo.giros3D[m].pegatinas.length, 24);
    assert.equal(geo.giros3D[m].pegatinas.filter((i) => i >= 24).length, 12);
  }
});

test('Skewb 2x2: con giros de cara, las esquinas son las de un 2x2 y cada triángulo sigue junto a su esquina', () => {
  const rng = rngConSemilla(3);
  for (let i = 0; i < 80; i++) {
    const movs = i < DE_CARA.length ? [DE_CARA[i]] : alAzar(rng, 25, DE_CARA), e = p.aplicarSecuencia(e0, movs);
    assert.deepEqual(e.slice(0, 24), dos.aplicarSecuencia(dos.estadoResuelto(), movs), movs.join(' '));
    assert.deepEqual(e.slice(24), e.slice(0, 24));
  }
});

test('Skewb 2x2: con giros de esquina es el Skewb de la web, con los rombos enteros', () => {
  const WCA = { DRB: 'R', ULB: 'U', DLF: 'L', DBL: 'B' }, cerca = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6;
  // cada pegatina del Skewb, con las de aquí: el triángulo de esquina del mismo sitio o los cuatro del rombo de su cara
  const casa = skewb.geo.pegatinas.map((s) => {
    const una = geo.pegatinas.findIndex((q) => cerca(q.centro, s.centro));
    return una >= 0 ? [una] : ident.filter((i) => i >= 24 && geo.pegatinas[i].cara === s.cara);
  });
  assert.equal(casa.flat().length, 48);
  const rng = rngConSemilla(4), giros = Object.keys(WCA).flatMap((c) => [c, c + "'"]);
  for (let i = 0; i < 80; i++) {
    const movs = i < 8 ? [giros[i]] : alAzar(rng, 25, giros);
    const e = p.aplicarSecuencia(e0, movs), s = skewb.aplicarSecuencia(skewb.estadoResuelto(), movs.map((m) => WCA[m.slice(0, 3)] + m.slice(3)));
    casa.forEach((l, k) => l.forEach((j) => assert.equal(e[j], s[k], movs.join(' '))));
  }
  // los otros cuatro son los mismos con el cubo girado: también dejan los rombos enteros
  for (const m of DE_ESQUINA) { const e = ap(m).slice(24); e.forEach((c, q) => assert.equal(c, e[q & ~3], m)); }
});

test('Skewb 2x2: notación: horario mirando la cara o la esquina, letras en cualquier orden e inversos', () => {
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (const m of TODOS) {
    const P = p.aplicarMovimiento(ident, m), { eje } = geo.giros3D[m];
    assert.deepEqual(ap(`${m} ${p.invertirMovimiento(m)}`, ident), ident, m);
    if (m.endsWith('2')) continue;
    for (const i of geo.giros3D[m].pegatinas) {
      // la que estaba en P[i] pasa a i: visto desde fuera, horario es girar en negativo alrededor del eje
      const c = cruz(geo.pegatinas[P[i]].centro, geo.pegatinas[i].centro), s = c[0] * eje[0] + c[1] * eje[1] + c[2] * eje[2];
      assert.ok(m.endsWith("'") ? s > 0 : s < 0, m);
    }
  }
  // URF: el rombo de U pasa a R, el de R a F y el de F a U
  const e = ap('URF');
  assert.deepEqual([0, 4, 8].map((q) => e[24 + q]), [2, 0, 1]);
  assert.deepEqual(p.parsear("FRU' BLU2 U2' R’ RUF2'"), ["URF'", "ULB'", 'U2', "R'", 'URF']);
  for (const m of ['UR', 'UDF', 'x', 'Rw', 'u', 'U3', "URF''", '']) assert.throws(() => p.aplicarMovimiento(e0, m), m);
  assert.ok(p.buscarRedundancia(['URF', "URF'"]));
  assert.ok(p.buscarRedundancia(['URF', 'DBL']));
  assert.ok(p.buscarRedundancia(['U', 'D']));
  assert.equal(p.buscarRedundancia(['U', 'URF', 'U', 'UFL']), null);
});

test('Skewb 2x2: grupo = 7!·3⁷·24!/2 (Schreier–Sims, DBL fija) y 7!·3⁷·24!/(4!)⁶ posiciones', () => {
  const perm = (m) => invertir(p.aplicarMovimiento(ident, m));
  const gens = GIROS.filter((m) => /^[A-Z]+$/.test(m)).map(perm);
  assert.equal(gens.length, 7);
  const esquinas = 5040n * 3n ** 7n;
  assert.equal(ordenGrupo(gens.map((g) => g.slice(0, 24))), esquinas, 'las esquinas, de cualquier manera: también una sola girada');
  assert.equal(ordenGrupo(gens.map((g) => g.slice(24).map((x) => x - 24))), fact(24), 'y los triángulos');
  const orden = ordenGrupo(gens);
  assert.equal(orden, esquinas * fact(24) / 2n);
  // con todos los giros, lo mismo por las 24 maneras de sujetarlo
  assert.equal(ordenGrupo(TODOS.map(perm)), orden * 24n);
  // el 2 es la paridad: esquinas y triángulos cambian a la vez (cara, 4 + 4 + 4 + 4…) o ninguno
  const E = ESQUINAS.map((n) => ident.slice(0, 24).filter((i) => geo.pegatinas[i].centro.every((x, k) => x * [...n].reduce((s, c) => s + geo.pegatinas[CARAS.indexOf(c) * 4].centro[k] * (Math.abs(geo.pegatinas[CARAS.indexOf(c) * 4].centro[k]) === 1 ? 1 : 0), 0) > 0)));
  assert.ok(E.every((l) => l.length === 3));
  for (const m of TODOS) {
    const g = perm(m);
    assert.equal(paridad(E.map((l) => E.findIndex((k) => k.includes(g[l[0]])))), paridad(g.slice(24).map((x) => x - 24)), m);
  }
  // con cuatro triángulos iguales de cada color no se nota: cambiar dos iguales arregla la paridad
  const posiciones = esquinas * fact(24) / fact(4) ** 6n;
  assert.equal(posiciones, 35786361061884232800000n);
});

test('Skewb 2x2: resuelto en las 24 orientaciones, y el mismo solver desde cualquiera', () => {
  assert.equal(geo.rotaciones.length, 24);
  const e = p.estadoAleatorio(rngConSemilla(5)), sol = p.resolver(e).movimientos;
  geo.rotaciones.forEach((P, i) => {
    assert.ok(p.estaResuelto(aplicarPerm(e0, P)));
    if (i % 4 !== 1) return;
    const g = aplicarPerm(e, P);
    assert.ok(p.validar(g).valido);
    assert.ok(p.estaResuelto(p.aplicarSecuencia(g, p.resolver(g).movimientos)));
  });
  assert.ok(p.estaResuelto(p.aplicarSecuencia(e, sol)));
  // las esquinas bien y los triángulos no, y al revés
  assert.equal(p.estaResuelto([...e0.slice(0, 24), ...ap('U').slice(24)]), false);
  assert.equal(p.estaResuelto([...ap('U').slice(0, 24), ...e0.slice(24)]), false);
});

test('Skewb 2x2: validador (estados imposibles, cada uno con su mensaje) y lo que parece imposible y no lo es', () => {
  const base = p.aplicarSecuencia(e0, alAzar(rngConSemilla(6), 40));
  assert.ok(p.validar(base).valido);
  const con = (cambios, e = base) => { const r = e.slice(); for (const [i, c] of cambios) r[i] = c; return r; };
  debeRechazar(p, con([[30, -1], [31, -1]]), 'Quedan 2 triángulos de centro sin pintar');
  debeRechazar(p, con([[0, -1]]), 'Queda 1 pegatina de esquina sin pintar');
  debeRechazar(p, con([[24, (base[24] + 1) % 6]]), 'Hay 5 triángulos de centro de color');
  debeRechazar(p, con([[0, (base[0] + 1) % 6]]), 'Hay 5 pegatinas de esquina de color');
  debeRechazar(p, base.slice(1), 'no es de este puzzle');
  // un triángulo por una pegatina de esquina: el total de cada color sigue bien, pero no puede ser
  const j = ident.find((i) => i >= 24 && base[i] !== base[0]);
  debeRechazar(p, con([[0, base[j]], [j, base[0]]]), 'triángulos de centro de color');
  // esquina en espejo (dos pegatinas cambiadas) e inexistente (dos pegatinas de esquinas distintas)
  const pieza = p.vista3D(e0).geometria.pegatinas[3].pieza, l = p.vista3D(e0).geometria.pegatinas.filter((q) => q.pieza === pieza).map((q) => q.indice);
  assert.equal(l.length, 3);
  debeRechazar(p, con([[l[0], base[l[1]]], [l[1], base[l[0]]]]), 'orden imposible');
  debeRechazar(p, con([[3, 1], [7, 0]], e0), 'no existe en un cubo real (tiene un color repetido)');
  // lo que sí se puede: una esquina girada (en un 2x2, no), dos esquinas cambiadas y dos triángulos cambiados
  const girada = con(l.map((i, k) => [i, e0[l[(k + 1) % 3]]]), e0), dosTriangulos = con([[24, 1], [28, 0]], e0);
  assert.equal(dos.validar(girada.slice(0, 24)).valido, false);
  for (const e of [girada, dosTriangulos]) {
    assert.ok(p.validar(e).valido);
    assert.ok(p.estaResuelto(p.aplicarSecuencia(e, p.resolver(e).movimientos)));
  }
});

test('Skewb 2x2: scrambles de estado aleatorio (exactos, sin redundancias, con giros de los dos tipos)', { timeout: 1200000 }, () => {
  p.inicializar();
  const r = probarScrambles(p, 1, casosPor(100, 12));
  assert.ok(r.longitudMedia <= 28 && r.longitudMax <= 34, JSON.stringify(r));
  for (let i = 0; i < 8; i++) {
    const { estado, movimientos } = p.superZ.scrambleDetallado(rngConSemilla(100 + i));
    assert.deepEqual(estado, p.estadoAleatorio(rngConSemilla(100 + i)), 'el estado sorteado');
    assert.deepEqual(p.aplicarSecuencia(e0, movimientos), estado);
    assert.ok(movimientos.filter((m) => DE_CARA.includes(m)).length >= 3 && movimientos.filter((m) => DE_ESQUINA.includes(m)).length >= 3, movimientos.join(' '));
  }
  guardarResultado('skewb-2x2', { scrambles: r });
});

test('Skewb 2x2: solver, cada solución aplicada giro a giro, en cualquier orientación', { timeout: 1200000 }, () => {
  const solver = probarSolver(p, { n: casosPor(100, 8), topes: { media: 27, max: 32 }, transformar: (e, i) => aplicarPerm(e, geo.rotaciones[(i * 7) % 24]) });
  guardarResultado('skewb-2x2', { solver });
});

test('Skewb 2x2: el resultado no depende del reloj, y el progreso crece hasta el final', () => {
  const e = p.estadoAleatorio(rngConSemilla(11)), pasos = [];
  const a = p.resolver(e, { alProgreso: (f) => pasos.push(f) }), b = conRelojLento(() => p.resolver(e));
  assert.deepEqual(a.movimientos, b.movimientos);
  assert.ok(pasos.length > 10 && pasos.every((x, i) => x >= 0 && x <= 1 && (!i || x >= pasos[i - 1])));
});

test('Skewb 2x2: a 7 giros o menos, la solución más corta', () => {
  assert.equal(RADIO + ALCANCE, 7);
  assert.deepEqual(p.resolver(e0).movimientos, []);
  // distancia exacta hasta 2 giros con los 34 giros, sin contar cómo se sujeta
  const clave = (e) => geo.rotaciones.map((r) => aplicarPerm(e, r)).map((x) => { const n = new Map(); return x.map((c) => { if (!n.has(c)) n.set(c, n.size); return n.get(c); }).join(''); }).sort()[0];
  const d = new Map([[clave(e0), 0]]);
  for (const m of TODOS) { const k = clave(ap(m)); if (!d.has(k)) d.set(k, 1); }
  const rng = rngConSemilla(12), dos2 = Array.from({ length: casosPor(200, 60) }, () => alAzar(rng, 2));
  for (const movs of dos2) {
    const e = p.aplicarSecuencia(e0, movs);
    assert.equal(p.resolver(e).movimientos.length, d.get(clave(e)) ?? 2, movs.join(' '));
  }
  for (let i = 0; i < casosPor(60, 20); i++) {
    const movs = alAzar(rng, 3 + (i % 5)), n = p.superZ.normalizar(p.aplicarSecuencia(e0, movs)), s = buscarCerca(n);
    assert.ok(s && s.length <= movs.length, movs.join(' '));
    assert.ok(p.estaResuelto(p.aplicarSecuencia(n, s)));
  }
  assert.ok(PRESUPUESTO.anchoScramble < PRESUPUESTO.ancho);
});

test('Skewb 2x2: Colocar piezas: 7 esquinas y 6 grupos de 4 triángulos iguales; ida y vuelta', () => {
  const M = crearModeloColocar(p), S = crearSesionColocar(M);
  assert.equal(S.autoRellenar().length, 1, 'la esquina DBL, sola');
  assert.deepEqual(M.grupos.map((g) => g.piezas.length).sort((a, b) => a - b), [1, 1, 1, 1, 1, 1, 1, 1, 4, 4, 4, 4, 4, 4]);
  const e = p.estadoAleatorio(rngConSemilla(30));
  for (let h = 0; h < M.nHuecos; h++) {
    if (S.colocada(h)) continue;
    const peg = M.pegatinasHueco(h), quiere = peg.map((i) => e[i]);
    const g = M.grupos.find((x) => S.restantes(x.id) && x.colores.slice().sort().join() === quiere.slice().sort().join());
    assert.ok(g, `hueco ${h}`);
    S.colocar(h, g.id);
    for (let v = 0; v < 3 && peg.map((i) => S.colores()[i]).join() !== quiere.join(); v++) S.girar(h);
  }
  assert.ok(S.completo());
  assert.deepEqual(S.estado(), e);
});

test('Skewb 2x2: los ciclos de los consejos mueven los triángulos que dicen, y nada más', () => {
  const nombre = (i) => { const { cara, centro: c } = geo.pegatinas[i]; return `${CARAS[cara]}:${c[1] > 0 ? 'U' : 'D'}${c[2] > 0 ? 'F' : 'B'}${c[0] > 0 ? 'R' : 'L'}`; };
  const mueve = (alg) => ap(alg, ident).flatMap((x, i) => (x === i ? [] : [`${nombre(x)}>${nombre(i)}`])).sort();
  assert.deepEqual(mueve("U F' DFR' U UBR F' U UBR U' DFR'"), ['F:DFR>U:UFR', 'R:DFR>F:DFR', 'U:UFR>R:DFR']);
  assert.deepEqual(mueve("DFR U UBR' U' F UBR' U' DFR F U'"), ['F:DFR>R:DFR', 'R:DFR>U:UFR', 'U:UFR>F:DFR']);
  assert.deepEqual(mueve("F' U2 F DFR U R2 U' DFR'"), ['B:DBR>F:UFL', 'F:UFL>B:DBR', 'R:UBR>U:UFR', 'U:UFR>R:UBR']);
});

test('Skewb 2x2: una esquina girada se arregla con un giro alrededor de ella: queda un 2x2 normal', () => {
  const pegs = p.vista3D(e0).geometria.pegatinas;
  for (const [n, c] of [['URF', [1, 1, 1]], ['UFL', [-1, 1, 1]], ['DRB', [1, -1, -1]]]) for (const g of [n, n + "'"]) {
    const l = pegs.filter((q) => q.indice < 24 && q.centro.every((x, k) => x * c[k] > 0)).map((q) => q.indice), e = e0.slice(0, 24), t = p.aplicarMovimiento(ident, p.invertirMovimiento(g));
    for (const i of l) e[i] = e0[t[i]]; // solo esa esquina, girada al revés que g
    assert.equal(dos.validar(e).valido, false);
    const r = p.aplicarMovimiento([...e, ...e0.slice(24)], g).slice(0, 24);
    for (const i of l) assert.equal(r[i], e0[i], 'la esquina queda bien');
    assert.ok(dos.validar(r).valido, `${g}: lo demás es un 2x2`);
  }
});
