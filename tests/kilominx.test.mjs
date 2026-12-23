// Kilominx (sesión «Kilominx»): geometría y giros (frente a las esquinas del Megaminx), grupo con Schreier–Sims
// (20!/2·3^19, y 19!·3^18/2 posiciones respecto a una esquina, la cifra de Jaap), validador con estados imposibles,
// scrambles de estado aleatorio, solver (cada solución aplicada giro a giro), tablas y «Colocar piezas».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle, REGISTRO, PUZZLES_PRONTO } from '../src/puzzles/index.js';
import { rngConSemilla } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { invertir, paridad, aplicarPerm } from '../src/core/perm.js';
import { crearModeloColocar, crearSesionColocar } from '../src/core/colocar.js';
import { CARAS, MOVS_CARA, VECINAS } from '../src/puzzles/megaminx-geo.js';
import { ESQUINAS as ESQ_MEGA } from '../src/puzzles/megaminx-piezas.js';
import { PIEZAS1, PIEZAS2, PIEZAS3, inicializarSolver } from '../src/puzzles/kilominx-solver.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor, conRelojLento } from './util.mjs';

const p = await cargarPuzzle('kilominx');
const mega = await cargarPuzzle('megaminx');
const K = p.kilominx;
const e0 = p.estadoResuelto();
const fact = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
/** Giros al azar (sin buscar nada). */
const alAzar = (rng, n) => Array.from({ length: n }, () => MOVS_CARA[Math.floor(rng() * 48)]);

test('Kilominx: registro (Otros) y ya no se anuncia como pronto', () => {
  assert.equal(REGISTRO.find((e) => e.id === 'kilominx').categoria, 'others');
  assert.ok(!PUZZLES_PRONTO.some((e) => e.id === 'kilominx'));
});

test('Kilominx: geometría y notación (60 pegatinas, 20 esquinas, 48 giros)', () => {
  assert.equal(p.geo.n, 60);
  assert.deepEqual(p.geo.porCara, new Array(12).fill(5));
  assert.equal(K.esquinas.length, 20);
  const ap = (movs) => p.aplicarSecuencia(e0, movs);
  for (const c of CARAS) {
    // 5 pegatinas de la cara (cambian de sitio, no de color) y 10 de los lados
    assert.equal(p.geo.perms[c].filter((x, i) => x !== i).length, 15, c);
    assert.deepEqual(ap([c, c]), ap([c + '2']));
    assert.deepEqual(ap([c + "'", c + "'"]), ap([c + "2'"]));
    assert.deepEqual(ap([c, c, c, c, c]), e0);
    assert.deepEqual(ap([c, c + "'"]), e0);
    for (const s of ['', '2', "2'", "'"]) assert.deepEqual(ap([c + s, p.invertirMovimiento(c + s)]), e0);
  }
  CARAS.forEach((a, f) => CARAS.forEach((b, g) => {
    if (f !== g) assert.equal(ap([a, b]).join() === ap([b, a]).join(), !VECINAS[f].includes(g), `${a} ${b}`);
  }));
  for (const m of ['R++', 'x', 'U3', 'UF', '']) assert.throws(() => p.aplicarMovimiento(e0, m), m);
  assert.ok(p.buscarRedundancia(['U', 'D', 'U2']));
  assert.equal(p.buscarRedundancia(['U', 'F', 'U2']), null);
});

test('Kilominx: es el Megaminx sin aristas ni centros (mismas esquinas tras los mismos giros)', () => {
  // colores de cada esquina, por la cara en la que está cada pegatina
  const foto = (geo, esquinas, e) => esquinas.map((q) => q.pegatinas.map((i) => `${geo.pegatinas[i].cara}:${e[i]}`).sort().join(' ')).sort();
  const rng = rngConSemilla(21);
  for (let k = 0; k < 60; k++) {
    const movs = k < 48 ? [MOVS_CARA[k]] : alAzar(rng, 40);
    assert.deepEqual(foto(p.geo, K.esquinas, p.aplicarSecuencia(e0, movs)), foto(mega.geo, ESQ_MEGA, mega.aplicarSecuencia(mega.estadoResuelto(), movs)), movs.join(' '));
  }
});

test('Kilominx: grupo = 20!/2·3^19 (Schreier–Sims); entre las 60 orientaciones, la cifra de Jaap', () => {
  const giros = CARAS.map((c) => invertir(p.geo.perms[c]));
  const orden = ordenGrupo(giros);
  assert.equal(orden, (fact(20) / 2n) * 3n ** 19n);
  // las rotaciones del puzzle entero están en el grupo (no lo agrandan): sin centros, cada posición sale 60 veces
  assert.equal(p.geo.rotaciones.length, 60);
  assert.equal(ordenGrupo([...giros, ...p.geo.rotaciones.map(invertir)]), orden);
  // https://www.jaapsch.net/puzzles/impossi.htm (el Impossiball: «a megaminx with only corners»)
  assert.equal(orden / 60n, 23563902142421896679424000n);
  assert.equal(orden / 60n, (fact(19) * 3n ** 18n) / 2n);
  // las dos restricciones del validador, giro a giro
  for (const m of MOVS_CARA) {
    const [{ orig, delta }] = K.modelo.movPiezas[m];
    assert.equal(paridad(orig), 0, m);
    assert.equal(delta.reduce((a, b) => a + b, 0) % 3, 0, m);
  }
  // el grupo de la fase 3 (<U, F, R> sobre sus diez esquinas) también es completo: 10!/2·3^9
  const peg = PIEZAS3.flatMap((q) => K.esquinas[q].pegatinas), loc = new Map(peg.map((x, i) => [x, i]));
  assert.equal(ordenGrupo(['U', 'F', 'R'].map((c) => { const g = invertir(p.geo.perms[c]); return peg.map((x) => loc.get(g[x])); })), (fact(10) / 2n) * 3n ** 9n);
});

test('Kilominx: orientación libre (resuelto en cualquiera de las 60; el estado, respecto a una esquina)', () => {
  const rng = rngConSemilla(5);
  const e = p.aplicarSecuencia(e0, alAzar(rng, 50));
  const base = K.respectoAEsquina(e);
  const sol = p.resolver(e).movimientos.length;
  p.geo.rotaciones.forEach((P, k) => {
    assert.ok(p.estaResuelto(aplicarPerm(e0, P)));
    const g = aplicarPerm(e, P);
    assert.ok(p.validar(g).valido);
    assert.deepEqual(K.respectoAEsquina(g), base);
    if (k % 12) return;
    const r = p.resolver(g);
    assert.ok(p.estaResuelto(p.aplicarSecuencia(g, r.movimientos)));
    assert.ok(Math.abs(r.movimientos.length - sol) <= 2);
  });
  // cada cara de un color pero en otro orden (dos caras cambiadas): parece resuelto y no existe
  const falso = e0.map((c) => (c === 1 ? 2 : c === 2 ? 1 : c));
  assert.equal(p.validar(falso).valido, false);
});

test('Kilominx: validador (un rechazo por restricción, con mensaje)', () => {
  const base = p.aplicarSecuencia(e0, alAzar(rngConSemilla(6), 40));
  assert.ok(p.validar(base).valido);
  const [a, b, c] = [0, 7, 13].map((k) => K.esquinas[k].pegatinas);
  /** Copia con las pegatinas `de` puestas en `en`. */
  const con = (en, de) => { const r = base.slice(); en.forEach((i, k) => { r[i] = base[de[k]]; }); return r; };
  const giro = ([x, y, z]) => [y, z, x], alReves = ([x, y, z]) => [z, x, y];
  debeRechazar(p, con(a, giro(a)), 'esquina girada');
  debeRechazar(p, con([...a, ...b], [...giro(a), ...giro(b)]), 'esquina girada');
  debeRechazar(p, con([...a, ...b], [...b, ...a]), 'impar');
  // lo que sí se puede: dos giradas en sentidos contrarios, tres en el mismo, un ciclo de tres
  for (const bien of [con([...a, ...b], [...giro(a), ...alReves(b)]), con([...a, ...b, ...c], [...giro(a), ...giro(b), ...giro(c)]), con([...a, ...b, ...c], [...b, ...c, ...a])]) {
    assert.ok(p.validar(bien).valido);
    assert.ok(p.estaResuelto(p.aplicarSecuencia(bien, p.resolver(bien).movimientos)));
  }
  debeRechazar(p, con([a[0], a[1]], [a[1], a[0]]), 'especular');
  // una pieza repetida y otra que falta: con los colores cuadrados no puede pasar solo con dos esquinas, así que se cambian
  // pegatinas entre esquinas (piezas que no existen)
  debeRechazar(p, con([a[0], b[0]], [b[0], a[0]]), 'no forman ninguna esquina');
  debeRechazar(p, base.map((x, i) => (i === 3 ? (x + 1) % 12 : x)), 'debería haber 5');
  debeRechazar(p, base.map((x, i) => (i === 3 ? -1 : x)), 'sin pintar');
  debeRechazar(p, base.slice(1), '60 pegatinas');
  debeRechazar(p, new Array(60).fill(0), 'debería haber 5');
});

test('Kilominx: esquina repetida (dos juegos de piezas con los mismos colores)', () => {
  // esquinas repetidas con cinco pegatinas de cada color: se busca un juego de 20 piezas con repetidas y los mismos
  // colores (cambiar un subconjunto por otro con la misma suma): las 10 de una clase de un reparto en dos mitades
  const v = K.esquinas.map((q) => q.caras);
  /** @type {number[] | null} */
  let doble = null;
  // subconjunto S de 4 esquinas que cubre las 12 caras (tetraedro) y otro S' distinto: S sobra, S' falta
  const tetras = [];
  for (let a = 0; a < 20; a++) for (let b = a + 1; b < 20; b++) for (let c = b + 1; c < 20; c++) for (let d = c + 1; d < 20; d++) {
    if (new Set([...v[a], ...v[b], ...v[c], ...v[d]]).size === 12) tetras.push([a, b, c, d]);
  }
  assert.ok(tetras.length >= 2);
  const [S, S2] = [tetras[0], tetras.find((t) => t.every((x) => !tetras[0].includes(x)))];
  const perm = [...Array(20).keys()];
  S2.forEach((x, k) => { perm[x] = S[k]; });
  doble = K.expandir({ perm, ori: new Array(20).fill(0) });
  debeRechazar(p, doble, 'aparece 2 veces');
  debeRechazar(p, doble, 'faltan');
});

test('Kilominx: scrambles de estado aleatorio (exactos, sin redundancias)', { timeout: 1200000 }, () => {
  guardarResultado('kilominx', { scrambles: probarScrambles(p, 1, casosPor(400, 40)) });
  const rng = rngConSemilla(9);
  for (let i = 0; i < 20; i++) {
    const s = K.scrambleDetallado(rng);
    assert.deepEqual(K.respectoAEsquina(p.aplicarSecuencia(e0, s.movimientos)), K.respectoAEsquina(s.estado));
  }
});

test('Kilominx: solver (estados al azar), cada solución aplicada giro a giro', { timeout: 1800000 }, () => {
  const solver = probarSolver(p, { n: casosPor(400, 40), topes: { media: 21.6, max: 25 } });
  guardarResultado('kilominx', { solver });
  const rng = rngConSemilla(4);
  for (let i = 0; i < 20; i++) {
    const est = K.piezasAleatorias(rng);
    let x = K.expandir(est);
    assert.ok(p.validar(x).valido);
    const r = p.resolver(x);
    // las fases cubren la solución entera, en orden
    assert.equal(r.fases[0].inicio, 0);
    r.fases.forEach((f, k) => assert.equal(f.fin, k + 1 < r.fases.length ? r.fases[k + 1].inicio : r.movimientos.length));
    for (const m of r.movimientos) x = p.aplicarMovimiento(x, m);
    assert.ok(p.estaResuelto(x));
  }
});

test('Kilominx: a pocos giros del resuelto, la solución más corta', () => {
  assert.deepEqual(p.resolver(e0).movimientos, []);
  for (const m of MOVS_CARA) assert.deepEqual(p.resolver(p.aplicarMovimiento(e0, m)).movimientos, [p.invertirMovimiento(m)]);
  const rng = rngConSemilla(12);
  for (let k = 0; k < 60; k++) {
    const n = 2 + (k % 4);
    const movs = alAzar(rng, n);
    assert.ok(p.resolver(p.aplicarSecuencia(e0, movs)).movimientos.length <= n, movs.join(' '));
  }
});

test('Kilominx: sin presupuesto también hay solución, y no depende del reloj', () => {
  const rng = rngConSemilla(13);
  const nada = { directa: 0, primeras: 1, segundas: 1, nodos1: 0, nodos2: 0, nodos3: 0 };
  for (let i = 0; i < 25; i++) {
    const est = K.piezasAleatorias(rng);
    const r = K.resolverKilominx(est, { presupuesto: nada });
    assert.ok(p.estaResuelto(p.aplicarSecuencia(K.expandir(est), r.movs.map((m) => MOVS_CARA[m]))), `caso ${i}`);
    assert.ok(r.movs.length <= 36, `${r.movs.length} giros`);
  }
  const e = K.expandir(K.piezasAleatorias(rng));
  assert.deepEqual(conRelojLento(() => p.resolver(e).movimientos), p.resolver(e).movimientos);
  // progreso: entre 0 y 1, sin retroceder, y acaba en 1
  /** @type {number[]} */
  const avisos = [];
  p.resolver(e, { alProgreso: (f) => avisos.push(f) });
  assert.ok(avisos.length > 5 && avisos.every((f, i) => f >= 0 && f <= 1 && (!i || f >= avisos[i - 1])));
  assert.equal(avisos.at(-1), 1);
});

test('Kilominx: tablas (completas y por debajo de 20 MB) y reparto de las fases', () => {
  assert.deepEqual([PIEZAS1.length, PIEZAS2.length, PIEZAS3.length], [5, 5, 10]);
  const info = inicializarSolver();
  // todos los estados de cada patrón: 19·18·17·3³ respecto a la primera esquina; 15·14·13·12·3⁴; 10·9·8·7·6·3⁵
  assert.deepEqual(info.estados, [19 * 18 * 17 * 27, 15 * 14 * 13 * 12 * 81, 15 * 14 * 13 * 12 * 81, 30240 * 243]);
  assert.ok(info.bytes < 20e6, `${info.bytes} bytes`);
  guardarResultado('kilominx', { tablas: { bytes: info.bytes, profundidad: info.max, ms: info.ms } });
});

test('Kilominx: «Colocar piezas» (ida y vuelta, también girado entero)', () => {
  const M = crearModeloColocar(p);
  assert.equal(M.piezas.length, 20);
  assert.deepEqual(M.tipos.map((t) => t.nombre), ['Esquinas']);
  const rng = rngConSemilla(3);
  for (let k = 0; k < casosPor(100, 20); k++) {
    const e = K.expandir(K.piezasAleatorias(rng));
    const S = crearSesionColocar(M);
    for (let h = 0; h < M.nHuecos; h++) {
      const peg = M.pegatinasHueco(h), quiero = peg.map((i) => e[i]).join();
      const clave = (l) => l.slice().sort((x, y) => x - y).join();
      const cand = S.candidatos(h).find((x) => clave(M.grupos[x.grupo].colores) === clave(peg.map((i) => e[i])));
      assert.ok(cand, `hueco ${h}`);
      S.colocar(h, cand.grupo);
      for (let v = 0; v < 3 && peg.map((i) => S.colores()[i]).join() !== quiero; v++) S.girar(h);
    }
    assert.ok(S.completo());
    assert.deepEqual(S.estado(), e);
    assert.ok(p.validar(S.estado()).valido);
  }
});

test('Kilominx: red 2D (vistas, letras) y «Rellenar cara»', () => {
  const cuenta = (o) => (p.renderizar(e0, { editable: true, ...o }).match(/class="pegatina"/g) || []).length;
  assert.deepEqual([cuenta({}), cuenta({ vista: 'arriba' }), cuenta({ vista: 'abajo' })], [60, 30, 30]);
  assert.equal((p.renderizar(e0, { etiquetas: true }).match(/<text /g) || []).length, 12);
  assert.equal((p.renderizar(e0, { etiquetas: true, vista: 'abajo' }).match(/<text /g) || []).length, 6);
  assert.match(p.leyendaNotacion().svg, />DBR<\/text>/);
  const r = p.usarHerramienta(e0, 'rellenar', [0], { color: 4 });
  assert.equal(r.filter((c, i) => c !== e0[i]).length, 5);
});
