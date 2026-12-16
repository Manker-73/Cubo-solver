// Clover Cube sin jumbling (noche 19): geometría (s = √2, r = 1; piezas y áreas), giros, grupo (6!⁴·2⁸ con
// Schreier–Sims, el de la investigación), validador con un rechazo por restricción, scrambles de estado aleatorio,
// solver en dos fases (cada solución aplicada giro a giro, también con estados al azar que no salen de un scramble),
// respaldo garantizado, «Colocar piezas» (ida y vuelta) y vista 3D (regla de giro3D) y 2D.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { rngConSemilla } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { comprobarGiro3D } from '../src/core/modelo3d.js';
import { crearModeloColocar, crearSesionColocar } from '../src/core/colocar.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, CASOS, casosPor } from './util.mjs';
import { PALABRAS_ARISTAS } from '../src/puzzles/clover-datos.js';

const p = await cargarPuzzle('clover');
const C = p.clover;
const ARISTAS = ['UF', 'UR', 'UB', 'UL', 'FR', 'BR', 'BL', 'FL', 'DF', 'DR', 'DB', 'DL'];
const bits = (m) => m.toString(2).split('1').length - 1;

test('Clover: registro (Others), giros de 180° y notación de la comunidad', async () => {
  const { REGISTRO } = await import('../src/puzzles/index.js');
  assert.equal(REGISTRO.find((e) => e.id === 'clover').categoria, 'others');
  const r = p.estadoResuelto();
  assert.equal(r.length, 48);
  for (const m of ARISTAS) {
    const e = p.aplicarMovimiento(r, m);
    assert.notDeepEqual(e, r, m);
    assert.deepEqual(p.aplicarMovimiento(e, m), r, `${m} dos veces es la identidad`);
    assert.equal(p.invertirMovimiento(m), m);
    // un giro: su hoja volteada y cuatro pétalos (dos cambios en dos órbitas)
    const cambian = e.map((c, i) => (c !== r[i] ? i : -1)).filter((i) => i >= 0);
    assert.equal(cambian.length, 2 + 4, m);
  }
  for (const m of ['U', "UF'", 'UF2', 'FU+']) assert.throws(() => p.aplicarMovimiento(r, m), m);
  // aristas opuestas conmutan (y la detección de redundancias lo sabe); vecinas no
  const a = p.aplicarSecuencia(r, ['UF', 'DB']), b = p.aplicarSecuencia(r, ['DB', 'UF']);
  assert.deepEqual(a, b);
  assert.notDeepEqual(p.aplicarSecuencia(r, ['UF', 'UR']), p.aplicarSecuencia(r, ['UR', 'UF']));
  assert.ok(p.buscarRedundancia(['UF', 'DB', 'UF']));
});

test('Clover: geometría (24 pétalos y 12 hojas; arcos por el centro de la cara y las esquinas)', () => {
  const reg = C.regiones;
  assert.equal(reg.length, 48);
  const petalos = reg.filter((x) => bits(x.firma) === 2), hojas = reg.filter((x) => bits(x.firma) === 1);
  assert.equal(petalos.length, 24);
  assert.equal(hojas.length, 24); // dos pegatinas por hoja
  // áreas exactas (cara de lado 2): pétalo = lente de dos círculos de radio 1 que se cortan a 90° = π/2 − 1;
  // hoja = (4 − 4·(π/2 − 1)) / 4 por cara
  const lente = Math.PI / 2 - 1;
  for (const x of petalos) assert.ok(Math.abs(x.area - lente) < 0.01, `pétalo ${x.area}`);
  for (const x of hojas) assert.ok(Math.abs(x.area - (1 - lente)) < 0.01, `hoja ${x.area}`);
  // las 6 caras completas: cada una suma 4
  for (let c = 0; c < 6; c++) assert.ok(Math.abs(reg.filter((x) => x.cara === c).reduce((s, x) => s + x.area, 0) - 4) < 1e-9);
  // ninguna región sin esfera (las esquinas son solo puntos) ni dentro de tres
  assert.ok(reg.every((x) => bits(x.firma) >= 1 && bits(x.firma) <= 2));
  // la malla cubre la región: suma de áreas de sus triángulos ≈ el área muestreada
  for (const x of reg) {
    const P = x.malla.posiciones; let A = 0;
    for (let v = 0; v < P.length; v += 9) {
      const e1 = [P[v + 3] - P[v], P[v + 4] - P[v + 1], P[v + 5] - P[v + 2]], e2 = [P[v + 6] - P[v], P[v + 7] - P[v + 1], P[v + 8] - P[v + 2]];
      A += Math.hypot(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]) / 2;
    }
    assert.ok(Math.abs(A - x.area) < 0.01, `malla ${A} frente a ${x.area}`);
  }
});

test('Clover: grupo sin jumbling = 6!⁴·2⁸ (Schreier–Sims), 4 órbitas de 6 pétalos', () => {
  const orden = ordenGrupo(C.destino.map((d) => Array.from(d)));
  assert.equal(orden, 720n ** 4n * 256n);
  assert.equal(String(orden), '68797071360000');
  assert.deepEqual(C.orbitas.map((o) => o.length), [6, 6, 6, 6]);
  // cada giro: una transposición en dos órbitas
  assert.ok(C.movs.every((m) => m.length === 2));
});

test('Clover: validador (un rechazo por restricción, con mensaje)', () => {
  const base = p.aplicarSecuencia(p.estadoResuelto(), ['UF', 'UR', 'FR', 'DL', 'BL']);
  assert.ok(p.validar(base).valido);
  // hoja volteada sola (dos pegatinas de la hoja cambiadas): paridad de dos órbitas
  const [a, b] = C.hojas[0];
  const v = base.slice(); [v[a], v[b]] = [v[b], v[a]];
  const r = p.validar(v);
  assert.equal(r.valido, false);
  assert.equal(r.errores.length, 2, r.errores.join(' | '));
  assert.ok(r.errores.every((x) => /paridad/.test(x)));
  // dos pétalos de una órbita cambiados: paridad de esa órbita (un mensaje)
  const o = C.orbitas[1];
  const w = base.slice(); [w[o[0]], w[o[1]]] = [w[o[1]], w[o[0]]];
  const rw = p.validar(w);
  assert.equal(rw.errores.length, 1);
  debeRechazar(p, w, 'órbita 2');
  // un pétalo cambiado con uno de otra órbita del mismo color no cambia nada a la vista... con otro color: dos
  // órbitas con un color repetido y otro que falta
  const o0 = C.orbitas[0], o2 = C.orbitas[2];
  const j = o2.findIndex((i) => base[i] !== base[o0[0]]);
  const x = base.slice(); [x[o0[0]], x[o2[j]]] = [x[o2[j]], x[o0[0]]];
  const rx = p.validar(x);
  assert.equal(rx.errores.length, 2, rx.errores.join(' | '));
  assert.ok(rx.errores.every((t) => /un pétalo de cada color/.test(t)));
  // hoja con un color que no es suyo (y entonces sobra un color y falta otro)
  const y = base.slice(); y[C.hojas[3][0]] = (y[C.hojas[3][0]] + 1) % 6;
  debeRechazar(p, y, 'La hoja UL');
  debeRechazar(p, y, 'pegatinas de color');
  debeRechazar(p, base.slice(1), '48 pegatinas');
  debeRechazar(p, base.map((c, i) => (i === 5 ? -1 : c)), 'sin pintar');
});

test('Clover: scrambles de estado aleatorio (exactos, sin redundancias)', { timeout: 1200000 }, () => {
  const r = probarScrambles(p, 1, casosPor(1000, 100));
  guardarResultado('clover', { scrambles: r });
  // el scramble lleva exactamente al estado elegido
  const rng = rngConSemilla(9);
  for (let i = 0; i < 20; i++) {
    const s = C.scrambleDetallado(rng);
    assert.deepEqual(p.aplicarSecuencia(p.estadoResuelto(), s.movimientos), s.estado);
  }
});

test('Clover: solver (scrambles y estados al azar), cada solución aplicada giro a giro', { timeout: 1800000 }, () => {
  const n = casosPor(1000, 100);
  const r = probarSolver(p, { n });
  // estados al azar del grupo que no salen de un scramble (estado reducido uniforme)
  const rng = rngConSemilla(4);
  let suma = 0, max = 0;
  /** @type {Record<string, number>} */
  const metodos = {};
  for (let i = 0; i < n; i++) {
    const { c, f } = C.reducidoAleatorio(rng);
    const e = C.expandir(c, f);
    assert.ok(p.validar(e).valido);
    // (el solver de la interfaz, en una parte de los casos; en todos, el mismo cálculo con el método que usó)
    const r2 = C.resolverReducido(c, f);
    const s = i % 10 === 0 ? p.resolver(e) : { ok: true, movimientos: r2.movs.map((m) => ARISTAS[m]) };
    assert.ok(s.ok);
    assert.deepEqual(s.movimientos, r2.movs.map((m) => ARISTAS[m]));
    assert.equal(p.buscarRedundanciaSolucion(s.movimientos), null);
    let x = e;
    for (const m of s.movimientos) x = p.aplicarMovimiento(x, m);
    assert.ok(p.estaResuelto(x), `caso ${i}`);
    suma += s.movimientos.length; max = Math.max(max, s.movimientos.length);
    const m = r2.metodo;
    metodos[m] = (metodos[m] || 0) + 1;
  }
  guardarResultado('clover', { solver: r, alAzar: { casos: n, longitudMedia: +(suma / n).toFixed(2), longitudMax: max, metodos } });
  assert.ok(suma / n < 45, `longitud media ${suma / n}`);
});

test('Clover: respaldo garantizado y fase 2 (los 512 patrones de hojas)', () => {
  C.inicializar();
  // las palabras de clover-datos.js no mueven pétalos
  for (const w of PALABRAS_ARISTAS) {
    const e = p.aplicarSecuencia(p.estadoResuelto(), w.map((m) => ARISTAS[m]));
    const red = C.reducir(e);
    assert.deepEqual(red.c, [0, 0, 0, 0]);
  }
  assert.equal(C.fase2().size, 512);
  // las tablas del respaldo llegan a todas las posiciones (la órbita 3, a las pares: la paridad total de los pétalos es par)
  const [t2, t3] = C.tablaRespaldo();
  assert.equal([...t2.macro].filter((x, i) => i && x < 0).length, 0);
  assert.equal([...t3.macro].filter((x, i) => i && x < 0).length, 360);
  const rng = rngConSemilla(6);
  for (let i = 0; i < 50; i++) {
    const { c, f } = C.reducidoAleatorio(rng);
    const movs = C.respaldo(c, f);
    const fin = p.aplicarSecuencia(C.expandir(c, f), movs.map((m) => ARISTAS[m]));
    assert.ok(p.estaResuelto(fin), `respaldo, caso ${i}`);
  }
});

test('Clover: «Colocar piezas» (ida y vuelta, 200 estados)', () => {
  const M = crearModeloColocar(p);
  assert.equal(M.piezas.length, 36);
  assert.deepEqual(M.tipos.map((t) => t.nombre).sort(), ['Hojas (giran en su sitio)', 'Pétalos (órbita 1)', 'Pétalos (órbita 2)', 'Pétalos (órbita 3)', 'Pétalos (órbita 4)']);
  const rng = rngConSemilla(3);
  for (let k = 0; k < casosPor(200, 30); k++) {
    const { c, f } = C.reducidoAleatorio(rng);
    const e = C.expandir(c, f);
    const S = crearSesionColocar(M);
    S.autoRellenar();
    for (let h = 0; h < M.nHuecos; h++) {
      const peg = M.pegatinasHueco(h), quiero = peg.map((i) => e[i]).join(',');
      if (!S.colocada(h)) {
        const clave = peg.map((i) => e[i]).sort((x, y) => x - y).join(',');
        const cand = S.candidatos(h).find((x) => M.grupos[x.grupo].colores.slice().sort((x2, y2) => x2 - y2).join(',') === clave);
        assert.ok(cand, `hueco ${h}`);
        S.colocar(h, cand.grupo);
      }
      let v = 0;
      while (peg.map((i) => S.colores()[i]).join(',') !== quiero && v++ < 4) S.girar(h);
      assert.equal(peg.map((i) => S.colores()[i]).join(','), quiero);
    }
    assert.ok(S.completo());
    assert.deepEqual(S.estado(), e);
    assert.ok(p.validar(S.estado()).valido);
  }
});

test('Clover: vista 3D (regla de giro3D; mallas, plástico de los cortes) y 2D con arcos', () => {
  const rng = rngConSemilla(8);
  let e = p.estadoResuelto();
  for (let i = 0; i < 40; i++) {
    const m = ARISTAS[Math.floor(rng() * 12)];
    assert.equal(comprobarGiro3D(p, e, m), null, `giro ${m}`);
    e = p.aplicarMovimiento(e, m);
  }
  const v = p.vista3D(e);
  const peg = v.geometria.pegatinas;
  assert.equal(peg.filter((q) => q.indice != null).length, 48);
  assert.ok(peg.every((q) => q.malla && q.malla.posiciones.length % 9 === 0 && q.malla.borde.length * 3 === q.malla.posiciones.length));
  const tri = peg.reduce((s, q) => s + q.malla.posiciones.length / 9, 0);
  guardarResultado('clover', { triangulos3D: tri, triangulosPegatinas: peg.filter((q) => q.indice != null).reduce((s, q) => s + q.malla.posiciones.length / 9, 0) });
  assert.ok(tri < 25000, `${tri} triángulos`);
  // giro3D: la hoja, sus 4 pétalos y el plástico de dentro de la esfera giran 180°
  const partes = p.giro3D(e, 'UF');
  assert.equal(partes.length, 1);
  assert.ok(Math.abs(partes[0].angulo - Math.PI) < 1e-12);
  assert.equal(partes[0].pegatinas.filter((k) => peg[k].indice != null).length, 6);
  const svg = p.renderizar(e, { editable: true });
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  assert.equal((svg.match(/class="pegatina"/g) || []).length, 48);
  assert.match(svg, / A 36\.00 36\.00 0 0 [01] /);
});

void CASOS;
