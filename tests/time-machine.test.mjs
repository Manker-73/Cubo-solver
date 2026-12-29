// Time Machine (sesión «Time Machine»): giros (las esquinas, las de un 2x2; los diales, media rueda a la cara siguiente),
// notación de los diales, grupo con Schreier–Sims (3.674.160 · 72!/(12!)⁶ posiciones, sin paridades), validador con estados
// imposibles, scrambles de estado aleatorio, solver (cada solución aplicada giro a giro), óptimas cerca del resuelto,
// «Rellenar dial», «Colocar piezas» y el conmutador de los consejos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle, REGISTRO } from '../src/puzzles/index.js';
import { rngConSemilla, elegir, entero } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { invertir, paridad, aplicarPerm } from '../src/core/perm.js';
import { crearModeloColocar, crearSesionColocar } from '../src/core/colocar.js';
import { PRESUPUESTO, RADIO, ALCANCE, buscarCerca } from '../src/puzzles/time-machine-solver.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor, conRelojLento } from './util.mjs';

const p = await cargarPuzzle('time-machine');
const dos = await cargarPuzzle('2x2');
const T = p.timeMachine;
const e0 = p.estadoResuelto();
const CARAS = 'URFDLB';
const CAPAS = [...CARAS].flatMap((c) => [c, c + "'", c + '2']);
const DIALES = [...CARAS.toLowerCase()].flatMap((c) => [c, c + "'", ...[2, 3, 4, 5].flatMap((n) => [c + n, `${c}${n}'`]), c + '6']);
const TODOS = [...CAPAS, ...DIALES];
const fact = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
const ap = (texto, e = e0) => p.aplicarSecuencia(e, p.parsear(texto));
const ident = e0.map((_, i) => i);
/** Los 12 sectores del dial de una cara. */
const dial = (e, c) => e.slice(24 + 12 * CARAS.indexOf(c), 36 + 12 * CARAS.indexOf(c));
const alAzar = (rng, n) => Array.from({ length: n }, () => elegir(rng, TODOS));

test('Time Machine: registro (Otros), nota con su diseñador y capacidades', () => {
  assert.equal(REGISTRO.find((e) => e.id === 'time-machine').categoria, 'others');
  assert.match(p.nota, /Li Chung Man \(SmaZ\)/);
  assert.match(p.nota, /sin números/);
  assert.equal(e0.length, 96);
  assert.equal(TODOS.length, 18 + 66);
});

test('Time Machine: las esquinas son las de un 2x2 y los diales no las tocan', () => {
  const rng = rngConSemilla(3);
  for (let i = 0; i < 60; i++) {
    const movs = i < TODOS.length ? [TODOS[i]] : alAzar(rng, 30);
    assert.deepEqual(p.aplicarSecuencia(e0, movs).slice(0, 24), dos.aplicarSecuencia(dos.estadoResuelto(), movs.filter((m) => /[A-Z]/.test(m))), movs.join(' '));
  }
});

test('Time Machine: una capa se lleva su dial y pasa 6 sectores de cada cara de alrededor a la siguiente', () => {
  // U en sentido horario: lo de delante pasa a la izquierda, y así (como las pegatinas del 2x2)
  const sigue = { U: 'FLBR', D: 'FRBL', R: 'UBDF', L: 'UFDB', F: 'URDL', B: 'ULDR' };
  for (const c of CARAS) {
    const e = ap(c);
    assert.ok(dial(e, c).every((x) => x === CARAS.indexOf(c)));
    assert.deepEqual(dial(e, CARAS[(CARAS.indexOf(c) + 3) % 6]), dial(e0, CARAS[(CARAS.indexOf(c) + 3) % 6]));
    [...sigue[c]].forEach((de, i) => {
      const a = sigue[c][(i + 1) % 4], d = dial(e, a);
      assert.equal(d.filter((x) => x === CARAS.indexOf(de)).length, 6, `${c}: de ${de} a ${a}`);
      assert.equal(d.filter((x) => x === CARAS.indexOf(a)).length, 6);
      assert.equal(d.filter((x, k) => x !== d[(k + 1) % 12]).length, 2, 'los 6, seguidos');
      // y es la mitad pegada a la capa: la misma en la que están las esquinas que cambian
    });
    // el propio dial gira con la capa, 3 sectores
    const P = p.aplicarMovimiento(ident, c), f = 24 + 12 * CARAS.indexOf(c);
    for (let k = 0; k < 12; k++) assert.equal(P[f + (k + 3) % 12], f + k, c);
  }
});

test('Time Machine: diales: minúscula, número de sectores de 30° y apóstrofo; solo mueven los 12 suyos', () => {
  for (const c of CARAS.toLowerCase()) {
    const f = 24 + 12 * CARAS.indexOf(c.toUpperCase());
    for (let n = 1; n <= 6; n++) {
      const P = p.aplicarMovimiento(ident, n === 1 ? c : c + n);
      // sector k (contados en sentido horario mirando la cara): va al k + n
      for (let k = 0; k < 12; k++) assert.equal(P[f + (k + n) % 12], f + k);
      assert.ok(P.every((x, i) => (i >= f && i < f + 12) || x === i));
    }
    assert.deepEqual(ap(`${c}3 ${c}3 ${c}3 ${c}3`, ident), ident);
    assert.deepEqual(ap(`${c}5'`, ident), ap(`${c}6 ${c}`, ident));
    // el dial de una cara gira con su capa en cualquier orden
    assert.deepEqual(ap(`${c} ${c.toUpperCase()}`, ident), ap(`${c.toUpperCase()} ${c}`, ident));
  }
  for (const m of TODOS) assert.deepEqual(ap(`${m} ${p.invertirMovimiento(m)}`, ident), ident, m);
  // formas de escribirlo que también valen, y las que no
  assert.deepEqual(p.parsear("u1 u6' U2' f’"), ['u', 'u6', 'U2', "f'"]);
  for (const m of ['u7', 'u0', 'U3', 'Uw', 'm', 'u66', "u''", '']) assert.throws(() => p.aplicarMovimiento(e0, m), m);
  assert.ok(p.buscarRedundancia(['u', 'u2']));
  assert.ok(p.buscarRedundancia(['u', 'r', "u'"]));
  assert.equal(p.buscarRedundancia(['U', 'f', "U'", 'f']), null);
});

test('Time Machine: girar a mano ofrece los 84 giros, una vez cada uno', () => {
  const movs = p.girosManuales(e0).flatMap((g) => g.giros.map((x) => x.mov));
  assert.deepEqual(movs.slice().sort(), TODOS.slice().sort());
});

test('Time Machine: grupo = 7!·3⁶·72! (Schreier–Sims, DBL fija): sin paridades, 3.674.160 · 72!/(12!)⁶ posiciones', { timeout: 1200000 }, () => {
  const giros = ['U', 'R', 'F', ...CARAS.toLowerCase()].map((m) => invertir(p.aplicarMovimiento(ident, m)));
  const orden = ordenGrupo(giros);
  assert.equal(orden, fact(7) * 3n ** 6n * fact(72));
  const posiciones = orden / fact(12) ** 6n;
  assert.equal(posiciones, 3674160n * fact(72) / fact(12) ** 6n);
  assert.equal(posiciones, 18626538786765444207944714576335954792135560242193561600000n);
  // por qué no hay paridad: un paso de dial es impar (ciclo de 12) y no toca las esquinas
  const u = p.aplicarMovimiento(ident, 'u').slice(24).map((x) => x - 24);
  assert.equal(paridad(u), 1);
});

test('Time Machine: resuelto en las 24 orientaciones, y el mismo solver desde cualquiera', { timeout: 1200000 }, () => {
  assert.equal(T.rotaciones.length, 24);
  const e = p.aplicarSecuencia(e0, alAzar(rngConSemilla(5), 3));
  const sol = p.resolver(e).movimientos.length;
  for (const P of T.rotaciones) {
    assert.ok(p.estaResuelto(aplicarPerm(e0, P)));
    const g = aplicarPerm(e, P);
    assert.ok(p.validar(g).valido);
    const r = p.resolver(g);
    assert.equal(r.movimientos.length, sol);
    assert.ok(p.estaResuelto(p.aplicarSecuencia(g, r.movimientos)));
  }
  // las esquinas giradas del todo y los diales no: no está resuelto
  assert.equal(p.estaResuelto([...ap("U D'").slice(0, 24), ...e0.slice(24)]), false);
  assert.equal(p.estaResuelto(ap('u')), true, 'los sectores de un color son iguales');
});

test('Time Machine: validador (estados imposibles, cada uno con su mensaje) y todo reparto de sectores vale', { timeout: 1200000 }, () => {
  const base = p.aplicarSecuencia(e0, alAzar(rngConSemilla(6), 40));
  assert.ok(p.validar(base).valido);
  const con = (cambios) => { const r = base.slice(); for (const [i, c] of cambios) r[i] = c; return r; };
  debeRechazar(p, con([[30, -1], [31, -1], [60, -1]]), 'quedan 3 sectores sin pintar (U: 2, D: 1)');
  debeRechazar(p, con([[30, -1]]), 'queda 1 sector sin pintar');
  debeRechazar(p, con([[24, (base[24] + 1) % 6]]), 'tiene que haber 12 sectores de cada color: sobran (hay 13');
  debeRechazar(p, base.slice(1), 'no es de este puzzle');
  // esquinas: girada, cambiadas de color, sin pintar
  const esq = p.vista3D(e0).geometria.pegatinas.filter((q) => q.pieza && q.pieza === p.vista3D(e0).geometria.pegatinas[3].pieza).map((q) => q.indice);
  assert.equal(esq.length, 3);
  debeRechazar(p, con(esq.map((i, k) => [i, base[esq[(k + 1) % 3]]])), 'Esquinas (sin contar el dial)');
  debeRechazar(p, con([[esq[0], base[esq[1]]], [esq[1], base[esq[0]]]]), 'Esquinas (sin contar el dial)');
  debeRechazar(p, con([[0, -1]]), 'Esquinas (sin contar el dial)');
  // dos fallos a la vez: los dos mensajes
  assert.equal(p.validar(con([[0, -1], [30, -1]])).errores.length >= 2, true);
  // lo que sí se puede: solo dos sectores cambiados (sin nada más), y se resuelve
  const dosCambiados = e0.slice();
  [dosCambiados[24], dosCambiados[60]] = [dosCambiados[60], dosCambiados[24]];
  assert.ok(p.validar(dosCambiados).valido);
  const r = p.resolver(dosCambiados);
  assert.ok(p.estaResuelto(p.aplicarSecuencia(dosCambiados, r.movimientos)));
  // y las esquinas resueltas con los diales al azar
  const soloDiales = [...e0.slice(0, 24), ...p.estadoAleatorio(rngConSemilla(8)).slice(24)];
  assert.ok(p.validar(soloDiales).valido);
});

test('Time Machine: scrambles de estado aleatorio (exactos, sin redundancias, con los diales mezclados)', { timeout: 3600000 }, () => {
  p.inicializar();
  const r = probarScrambles(p, 1, casosPor(60, 6));
  assert.ok(r.longitudMedia <= 74 && r.longitudMax <= PRESUPUESTO.maxGiros, JSON.stringify(r));
  for (let i = 0; i < 4; i++) {
    const { estado, movimientos } = T.scrambleDetallado(rngConSemilla(100 + i));
    assert.deepEqual(estado, p.estadoAleatorio(rngConSemilla(100 + i)), 'el estado sorteado');
    assert.deepEqual(p.aplicarSecuencia(e0, movimientos), estado);
    // en cada dial, varios colores
    for (const c of CARAS) assert.ok(new Set(dial(estado, c)).size >= 3);
  }
  guardarResultado('time-machine', { scrambles: r });
});

test('Time Machine: solver, cada solución aplicada giro a giro, en cualquier orientación', { timeout: 3600000 }, () => {
  const solver = probarSolver(p, {
    n: casosPor(60, 5), topes: { media: 72, max: PRESUPUESTO.maxGiros },
    transformar: (e, i) => aplicarPerm(e, T.rotaciones[(i * 7) % 24]),
  });
  guardarResultado('time-machine', { solver });
});

test('Time Machine: el resultado no depende del reloj, y el progreso crece hasta el final', { timeout: 1200000 }, () => {
  const e = p.estadoAleatorio(rngConSemilla(11));
  const pasos = [];
  const a = p.resolver(e, { alProgreso: (f) => pasos.push(f) }), b = conRelojLento(() => p.resolver(e));
  assert.deepEqual(a.movimientos, b.movimientos);
  assert.ok(pasos.length > 20 && pasos.every((x, i) => x >= 0 && x <= 1 && (!i || x >= pasos[i - 1])));
});

test('Time Machine: a 5 giros o menos, la solución más corta', { timeout: 3600000 }, () => {
  assert.equal(RADIO + ALCANCE, 5);
  assert.deepEqual(p.resolver(e0).movimientos, []);
  const rng = rngConSemilla(12);
  // clase del estado (sin contar cómo se sujeta) → distancia exacta hasta 2 giros, con todos los giros del puzzle
  const clave = (e) => T.rotaciones.map((r) => aplicarPerm(e, r).join('')).sort()[0];
  const a = new Map([[clave(e0), 0]]);
  for (const m of CAPAS) a.set(clave(ap(m)), 1);
  for (const m of CAPAS) for (const n of TODOS) { const k = clave(ap(`${m} ${n}`)); if (!a.has(k)) a.set(k, 2); }
  // (un dial suelto en el resuelto no cambia nada: los estados a 1 giro son las capas)
  for (let i = 0; i < casosPor(200, 40); i++) {
    const movs = [elegir(rng, CAPAS), elegir(rng, TODOS)], e = p.aplicarSecuencia(e0, movs);
    assert.equal(p.resolver(e).movimientos.length, a.get(clave(e)), movs.join(' '));
  }
  // a 4 y 5 giros: nunca más que la mezcla, y si no la encuentra la búsqueda corta, es que no está tan cerca
  for (let i = 0; i < casosPor(60, 12); i++) {
    const movs = alAzar(rng, 4 + (i % 2)), e = p.aplicarSecuencia(e0, movs), n = T.normalizar(e), s = buscarCerca(n);
    assert.ok(s && s.length <= movs.length, movs.join(' '));
    assert.ok(p.estaResuelto(p.aplicarSecuencia(n, s)));
  }
});

test('Time Machine: Rellenar dial pinta los 12 de la cara tocada y nada más', () => {
  for (let i = 0; i < 20; i++) {
    const rng = rngConSemilla(i), k = entero(rng, 96), color = entero(rng, 6), e = p.estadoAleatorio(rng), r = p.usarHerramienta(e, 'dial', [k], { color });
    const f = k < 24 ? Math.floor(k / 4) : Math.floor((k - 24) / 12);
    r.forEach((c, j) => assert.equal(c, j >= 24 + 12 * f && j < 36 + 12 * f ? color : e[j]));
  }
});

test('Time Machine: Colocar piezas: 7 esquinas y 6 grupos de 12 sectores iguales; ida y vuelta', () => {
  const M = crearModeloColocar(p), S = crearSesionColocar(M);
  assert.equal(M.piezas.length, 80);
  assert.equal(S.autoRellenar().length, 1, 'la esquina DBL, sola');
  assert.deepEqual(M.grupos.map((g) => g.piezas.length).sort((a, b) => a - b), [1, 1, 1, 1, 1, 1, 1, 1, 12, 12, 12, 12, 12, 12]);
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

test('Time Machine: el conmutador de los consejos cambia un sector entre dos diales y otros dos vecinos del mismo', () => {
  const P = ap("U f U' r U f' U' r'", ident);
  const cambian = P.map((x, i) => (x === i ? '' : `${CARAS[Math.floor((i - 24) / 12)]}${(i - 24) % 12}<${CARAS[Math.floor((x - 24) / 12)]}${(x - 24) % 12}`)).filter(Boolean).sort();
  assert.deepEqual(cambian, ['F8<R8', 'R1<R2', 'R2<R1', 'R8<F8']);
  // no hay ninguno que cambie menos: dos intercambios (par) es lo mínimo de un conmutador
  assert.deepEqual(ap("U f U' r U f' U' r' U f U' r U f' U' r'", ident), ident);
});
