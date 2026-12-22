// Cuboide 3x3x4: grupo frente a la cifra de Jaap (cube334.htm), tablas del solver, solver de dos fases (cada solución
// aplicada giro a giro), scramble exacto y validador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import p, { crearSolver3x3x4 } from '../src/puzzles/cuboide-3x3x4.js';
import { aplicarPerm } from '../src/core/perm.js';
import { reetiquetar } from '../src/core/simetria.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor } from './util.mjs';

const G = p.cuboide.G;
const LEGALES = new Set(['U', "U'", 'U2', '2U', "2U'", '2U2', '2D', "2D'", '2D2', 'D', "D'", 'D2', 'R2', 'L2', 'F2', 'B2']);
const POCOS = 100_000; // nodos: presupuesto pequeño para los casos en los que la longitud da igual
const rotar = (e, rng) => aplicarPerm(e, G.geo.rotaciones[entero(rng, G.geo.rotaciones.length)]);
/** Aplica la solución giro a giro: cada uno legal, y al final cada cara de un color. */
function comprobar(e, movimientos, que) {
  let x = e;
  for (const m of movimientos) {
    assert.ok(LEGALES.has(m), `${que}: giro no legal ${m}`);
    x = p.aplicarMovimiento(x, m);
  }
  assert.ok(p.estaResuelto(x), `${que}: no queda resuelto con ${movimientos.join(' ')}`);
  assert.equal(p.buscarRedundanciaSolucion(movimientos), null, que);
}
const piezaDe = (nombre) => { const j = G.piezas.findIndex((x) => x.nombre === nombre); assert.ok(j >= 0, nombre); return j; };
const pegs = (nombre) => G.piezas[piezaDe(nombre)].pegatinas;
const cambiar = (e, pares) => { const r = e.slice(); for (const [a, b] of pares) [r[a], r[b]] = [e[b], e[a]]; return r; };
/** Las piezas a y b, cada una en el hueco de la otra con una colocación posible. */
function intercambiar(e, a, b) {
  const Gr = p.cuboide.grupo(), ja = piezaDe(a), jb = piezaDe(b), r = e.slice();
  for (const [j, h] of [[ja, jb], [jb, ja]]) Gr.colocaciones[j].get(h)[0].forEach((pos, k) => { r[pos] = Gr.coloresPieza[j][k]; });
  return r;
}

test('3x3x4: importar el puzzle no hace las tablas; giros legales', () => {
  assert.equal(p.estaInicializado(), false);
  assert.deepEqual(new Set(G.busqueda), LEGALES);
  assert.equal(p.progresoResolver, true);
  for (const m of ['R', "F'", '2R2', 'M']) {
    const k = G.canonico(m);
    assert.ok(k === null || G.movimientos[k].vueltas === 2, `${m} no puede girar 90°`);
  }
});

test('3x3x4: grupo (Schreier–Sims) y restricciones frente a Jaap', () => {
  const Gr = p.cuboide.grupo();
  const f8 = 40320n;
  assert.equal(Gr.orden, f8 ** 4n / 2n);
  assert.equal(Gr.orden, 1321454146682880000n);
  assert.equal(Gr.posiciones(), 41295442083840000n);
  // una sola restricción, la suma de las cuatro paridades, y con los centros iguales no se ve
  assert.equal(Gr.restricciones.length, 1);
  assert.deepEqual(Gr.restricciones[0].rasgos.map((r) => [r.tipo, G.piezas[Gr.orbitas[r.orbita].piezas[0]].clase]).sort(), [['paridad', 'arista de las tapas'], ['paridad', 'arista lateral'], ['paridad', 'centro lateral'], ['paridad', 'esquina']]);
  assert.equal(Gr.restriccionesVisibles.length, 0);
  assert.equal(Gr.iguales.length, 4);
  for (const l of Gr.iguales) assert.deepEqual(l.map((j) => G.piezas[j].clase), ['centro lateral', 'centro lateral']);
  // ninguna pieza se orienta: en cada hueco cabe de una sola forma
  for (const o of Gr.orbitas) if (o.movil) assert.equal(o.formas, 1);
  guardarResultado('cuboide-3x3x4', { grupo: String(Gr.orden), posiciones: String(Gr.posiciones()) });
});

test('3x3x4: tablas del solver (fase 2 completa; distancias coherentes con los giros)', () => {
  p.inicializar();
  assert.ok(p.estaInicializado());
  const D = p.cuboide.solver().datos();
  const bytes = [D.d2.prof, D.d1T.prof, D.d1C.prof, D.cerca.tabla, ...[D.R1, D.R2].flatMap((R) => [R.movE, R.movL, R.movR, R.simR, R.clase]), ...D.sueltas.flatMap((s) => [s.tabla, ...s.local, s.fase2])].reduce((a, x) => a + x.byteLength, 0);
  guardarResultado('cuboide-3x3x4', { mbTablas: +(bytes / 1e6).toFixed(1), msTablas: D.ms, fase2: { estados: D.d2.alcanzables, max: D.d2.profMax } });
  assert.ok(bytes < 20e6, `${bytes} bytes`);
  // H (salvo centros iguales) = todas las combinaciones de las cuatro coordenadas de la fase 2
  assert.deepEqual(D.c1.map((c) => c.tam), [420, 420, 70, 70]);
  assert.deepEqual(D.c2.map((c) => c.tam), [96, 96, 576, 36]);
  const rng = rngConSemilla(341);
  for (const [R, T, c, movs, nX] of [[D.R2, D.d2, D.c2, 8, 20736], [D.R1.conT, D.d1T, D.c1, 16, 70], [D.R1.conC, D.d1C, D.c1, 16, 70]]) {
    assert.equal(T.alcanzables, T.prof.length);
    assert.equal(T.prof.length, R.reps.length * nX);
    /** distancia leída de la tabla */
    const dist = (e, l, x) => { const y = R.clase[e * R.nL + l], s = y % R.nS; return T.prof[((y - s) / R.nS) * R.nR + R.simR[s * R.nR + x]]; };
    assert.equal(dist(0, 0, 0), 0);
    for (let i = 0; i < 5000; i++) {
      const e = entero(rng, c[0].tam), l = entero(rng, c[1].tam), x = entero(rng, nX);
      const d = dist(e, l, x);
      let min = Infinity;
      for (let m = 0; m < movs; m++) min = Math.min(min, dist(R.movE[e * movs + m], R.movL[l * movs + m], R.movR[m * nX + x]));
      if (d) assert.equal(min, d - 1); // (exacta: hay un vecino más cerca y ninguno a dos menos)
      else assert.equal(min, 1);
    }
  }
});

test('3x3x4: distancia mínima en los estados a pocos giros (BFS independiente sobre los colores)', () => {
  const perms = [...LEGALES].map((m) => G.movimientos[m].perm);
  const clave = (e) => e.join('');
  const dist = new Map();
  let capa = G.geo.rotaciones.map((R) => aplicarPerm(p.estadoResuelto(), R));
  for (const e of capa) dist.set(clave(e), 0);
  const capas = [capa];
  for (let d = 1; d <= 4; d++) {
    const sig = [];
    for (const e of capa) for (const P of perms) { const f = aplicarPerm(e, P), k = clave(f); if (!dist.has(k)) { dist.set(k, d); sig.push(f); } }
    capas.push(capa = sig);
  }
  const rng = rngConSemilla(342);
  const S = p.cuboide.solver();
  for (let d = 0; d <= 4; d++) for (let i = 0; i < 12; i++) {
    const e = capas[d][entero(rng, capas[d].length)];
    const r = S.resolverImg(p.cuboide.analizar(e).img);
    comprobar(e, r.movimientos, `a ${d}`);
    assert.equal(r.movimientos.length, d, `estado a ${d} giros: ${r.movimientos.join(' ')}`);
    assert.ok(r.completo);
  }
});

test('3x3x4: el solver resuelve estados uniformes (puzzle reorientado al azar), giro a giro', { timeout: 1200000 }, () => {
  const Gr = p.cuboide.grupo(), S = p.cuboide.solver(), rng = rngConSemilla(343);
  const N = casosPor(200, 20);
  let suma = 0, min = Infinity, max = 0, ms = 0, msMax = 0;
  for (let i = 0; i < N; i++) {
    const e = rotar(Gr.coloresDe(S.imgAleatoria(rng)), rng);
    const r = p.resolver(e);
    assert.ok(r.ok, `caso ${i}`);
    comprobar(e, r.movimientos, `caso ${i}`);
    const n = r.movimientos.length;
    suma += n; min = Math.min(min, n); max = Math.max(max, n); ms += r.ms; msMax = Math.max(msMax, r.ms);
  }
  guardarResultado('cuboide-3x3x4', { uniformes: N, longitudMedia: +(suma / N).toFixed(2), longitudMin: min, longitudMax: max, msMedio: +(ms / N).toFixed(1), msMax: +msMax.toFixed(1) });
  assert.ok(suma / N < 22 && max <= 26, `media ${suma / N}, máxima ${max}`);
});

test('3x3x4: scrambles y soluciones con las comprobaciones comunes', { timeout: 1200000 }, () => {
  const s = probarScrambles(p, 344, casosPor(100, 10));
  const r = probarSolver(p, { semilla: 345, n: casosPor(100, 8), transformar: (e, _i, rng) => rotar(e, rng) });
  guardarResultado('cuboide-3x3x4', { scramble: s, solver: r });
});

test('3x3x4: scramble exacto (deja el estado elegido)', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(346);
  for (let i = 0; i < casosPor(100, 10); i++) {
    const { movimientos, estado } = p.cuboide.scrambleDetallado(rng);
    const e = p.aplicarSecuencia(p.estadoResuelto(), movimientos);
    // (salvo cómo se sujeta: un reetiquetado de colores de una rotación)
    assert.ok(p.cuboide.sigmas.some((sg) => reetiquetar(e, sg).every((x, k) => x === estado[k])), `caso ${i}`);
  }
});

test('3x3x4: resuelto en cualquier orientación, presupuesto en nodos, determinismo y progreso', () => {
  for (const R of G.geo.rotaciones) {
    const r = p.resolver(aplicarPerm(p.estadoResuelto(), R));
    assert.ok(r.ok);
    assert.deepEqual(r.movimientos, []);
  }
  const Gr = p.cuboide.grupo(), S = p.cuboide.solver(), rng = rngConSemilla(347);
  for (let i = 0; i < 10; i++) {
    const img = S.imgAleatoria(rng), e = Gr.coloresDe(img);
    // con 1 nodo aún hay solución: el presupuesto solo corta cuando ya hay una
    const minimo = S.resolverImg(img, { nodosMax: 1 });
    comprobar(e, minimo.movimientos, `presupuesto mínimo ${i}`);
    assert.equal(minimo.completo, false);
    const avisos = [];
    const a = S.resolverImg(img, { nodosMax: POCOS, alProgreso: (x) => avisos.push(x) });
    comprobar(e, a.movimientos, `presupuesto pequeño ${i}`);
    assert.ok(a.movimientos.length <= minimo.movimientos.length);
    assert.ok(minimo.nodos < a.nodos);
    assert.ok(avisos.length >= 10 && avisos.every((x, k) => x >= 0 && x <= 1 && (!k || x >= avisos[k - 1])), `avisos: ${avisos}`);
    // determinista: otra vez, y con otro solver recién hecho (una vez: hace sus tablas)
    assert.deepEqual(S.resolverImg(img, { nodosMax: POCOS }), a);
    if (!i) assert.deepEqual(crearSolver3x3x4(G, Gr).resolverImg(img, { nodosMax: POCOS }), a);
    // la interfaz pasa las opciones al solver
    const deE = p.resolver(e, { nodosMax: POCOS });
    comprobar(e, deE.movimientos, `resolver ${i}`);
  }
});

test('3x3x4: centros iguales y cualquier intercambio de dos piezas (se acepta y se resuelve)', () => {
  const e0 = p.estadoResuelto();
  const Gr = p.cuboide.grupo();
  // dos centros iguales intercambiados: el mismo estado, también en uno mezclado
  const rng = rngConSemilla(348);
  const img = Gr.cadena.aleatorio(rng);
  for (const [j, k] of Gr.iguales) {
    assert.deepEqual(intercambiar(e0, G.piezas[j].nombre, G.piezas[k].nombre), e0);
    const otra = img.slice();
    G.piezas[j].pegatinas.forEach((a, i) => { const b = G.piezas[k].pegatinas[i]; otra[a] = img[b]; otra[b] = img[a]; });
    assert.equal(Gr.cadena.contiene(otra), false); // (con los centros marcados no se podría)
    assert.deepEqual(Gr.coloresDe(otra), Gr.coloresDe(img));
  }
  // un intercambio de cada tipo: misma capa (contiguas y opuestas) y capas distintas
  const casos = [
    ['UFR', 'UBR'], ['UFR', 'UBL'], ['UFR', 'DFR'], ['UFR', 'DBR'],
    ['UF', 'UR'], ['UF', 'UB'], ['UF', 'DF'], ['UF', 'DR'],
    ['FR (capa 2)', 'BR (capa 2)'], ['FR (capa 2)', 'BL (capa 2)'], ['FR (capa 2)', 'FR (capa 3)'], ['FR (capa 2)', 'BR (capa 3)'],
    ['F (capa 2)', 'R (capa 2)'], ['F (capa 2)', 'B (capa 2)'], ['F (capa 2)', 'R (capa 3)'],
  ];
  for (const [a, b] of casos) {
    const e = intercambiar(e0, a, b);
    assert.ok(!p.estaResuelto(e), `${a} ${b}`);
    assert.deepEqual(p.validar(e), { valido: true, errores: [] }, `${a} ${b}`);
    const r = p.resolver(e, { nodosMax: POCOS });
    assert.ok(r.ok, `${a} ${b}`);
    comprobar(e, r.movimientos, `${a} ${b}`);
  }
});

test('3x3x4: el validador rechaza los estados imposibles de cada tipo', () => {
  const e = p.estadoResuelto();
  const mezclado = p.aplicarSecuencia(e, ['U', 'R2', "2U'", 'F2', 'D', '2D']);
  const esq = pegs('UFR'), tapa = pegs('UF'), lat = pegs('FR (capa 2)');
  for (const s of [e, mezclado]) {
    const girada = s.slice(); esq.forEach((x, k) => { girada[esq[(k + 1) % 3]] = s[x]; });
    debeRechazar(p, girada, 'girada');
    debeRechazar(p, cambiar(s, [[esq[1], esq[2]]]), 'especular');
    debeRechazar(p, cambiar(s, [[tapa[0], tapa[1]]]), 'volteada');
    debeRechazar(p, cambiar(s, [[lat[0], lat[1]]]), 'como si fueran la misma');
    // un centro de una tapa por uno de un lado: el recuento de colores cuadra
    debeRechazar(p, cambiar(s, [[pegs('U')[0], pegs('F (capa 2)')[0]]]), 'no puede estar en');
    const otro = s.slice(); otro[esq[0]] = (s[esq[0]] + 1) % 6;
    debeRechazar(p, otro, 'debería haber');
    const vacia = s.slice(); vacia[0] = -1;
    debeRechazar(p, vacia, 'sin pintar');
  }
  // una pieza con dos colores de caras opuestas
  debeRechazar(p, cambiar(e, [[pegs('UF')[1], pegs('DB')[0]]]), 'no existe');
  assert.equal(p.validar(e.slice(1)).valido, false);
});
