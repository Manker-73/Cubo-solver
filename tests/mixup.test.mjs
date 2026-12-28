// Mixup Cube 3x3x3 (#/otros/mixup): los huecos y los cortes (ningún giro se bloquea), el grupo frente a las cifras publicadas
// (Schreier–Sims), los algoritmos de wikiwiki.jp, la tabla de formas, simplificar, solver giro a giro, scramble siempre
// deformado, validador, «Colocar piezas» y huellas. Decisiones: docs/decisiones/otros.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle, REGISTRO, OCULTOS } from '../src/puzzles/index.js';
import { rngConSemilla, entero, elegir } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { dot, rotacion, sum, esc } from '../src/core/geometria.js';
import { comprobarGiro3D } from '../src/core/modelo3d.js';
import { crearModeloColocar } from '../src/core/colocar.js';
import * as G from '../src/puzzles/mixup-geo.js';
import { claseDe, crearArreglos, crearTablas, esDe3x3, formaDe, simplificar, volverAlCubo } from '../src/puzzles/mixup-solver.js';
import { probarScrambles, probarSolver, guardarResultado, casosPor, conRelojLento } from './util.mjs';

const p = await cargarPuzzle('mixup');
const X = p.mixup;
const R = p.estadoResuelto();
const tras = (texto, e = R) => p.aplicarSecuencia(e, p.parsear(texto));
/** Huecos (o «esquina») en los que dos estados no se ven igual. */
const cambian = (a, b = R) => [...new Set(a.flatMap((c, i) => (c === b[i] ? [] : [G.FACETAS[i].hueco < 0 ? 'esquina' : G.NOMBRE_HUECO[G.FACETAS[i].hueco]])))].sort();
const lista = (t) => t.split(' ').sort();
const azar = (rng, n, e = R) => { for (let i = 0; i < n; i++) e = p.aplicarMovimiento(e, elegir(rng, G.GIROS)); return e; };
const unoAUno = (e, movs) => movs.reduce((x, m) => p.aplicarMovimiento(x, m), e);
/** Los cruces de cada hueco: 0 centro, 1 arista bien puesta, 2 arista cruzada. */
const forma = (e) => G.HUECOS.map((_, h) => G.tipoEnHueco(e, h)).join('');
const elegidas = (mapa, rng, n) => Array.from(mapa).filter(() => rng() < n / mapa.size);
const mismoSalvoRotacion = (a, b) => X.rotaciones.some((P) => X.permutar(a, P).every((c, i) => c === b[i]));

test('Mixup: publicado en Otros, detrás del Kilominx, con el crédito a sus dos autores y sin beta', () => {
  const e = REGISTRO.find((x) => x.id === 'mixup');
  assert.equal(REGISTRO[REGISTRO.indexOf(e) - 1].id, 'kilominx');
  assert.equal(p.categoria, 'others');
  assert.ok(!OCULTOS.some((x) => x.id === 'mixup'));
  assert.match(p.nota, /Sergey Makarov.*1985.*Oskar van Deventer.*2009/);
  assert.doesNotMatch(JSON.stringify([p.nota, p.descripcion, p.leyendaNotacion().texto]), /\bbeta\b|sin comprobar|físico/i);
});

test('Mixup: con el corte a tan(22,5°), los 18 huecos son iguales y ningún corte atraviesa uno: no hay giros bloqueados', () => {
  assert.ok(Math.abs(G.T - Math.tan(Math.PI / 8)) < 1e-12);
  const rng = rngConSemilla(1), CORTES = [0, 1, 2].flatMap((k) => [1, -1].map((s) => [k, s]));
  /** ¿Un hueco (la envolvente convexa de estos puntos) queda a un lado de cada corte? */
  const atravesados = (h, t) => {
    const [a, b] = G.DE_HUECO[h].map((i) => G.FACETAS[i].u), d = G.HUECOS[h], r2 = Math.SQRT2;
    const q = (r, x, y) => sum(esc(d, r), sum(esc(a, x), esc(b, y)));
    // lo que se ve de un centro (un cuadrado de lado 2t a altura 1) y de una arista de un cubo cortado a t (el alero, a
    // (1 − t)/√2 del medio, y el lomo, a √2), puesta en las dos direcciones; y la punta por dentro
    const alto = (1 + t) / r2, ala = (1 - t) / r2;
    const pts = [q(r2 * t, 0, 0), ...[1, -1].flatMap((x) => [q(r2, x * t, 0), q(r2, 0, x * t), ...[1, -1].flatMap((y) => [q(1, x * t, y * t), q(alto, x * ala, y * t), q(alto, x * t, y * ala)])])];
    return CORTES.filter(([k, s]) => { const v = pts.map((x) => x[k] * s - t); return Math.max(...v) > 1e-9 && Math.min(...v) < -1e-9; }).length;
  };
  for (let h = 0; h < 18; h++) assert.equal(atravesados(h, G.T), 0, G.NOMBRE_HUECO[h]);
  assert.ok(G.HUECOS.some((_, h) => atravesados(h, 1 / 3) > 0) && G.HUECOS.some((_, h) => atravesados(h, 0.5) > 0), 'con otro corte, sí');
  // y las piezas que se dibujan (centro, arista y arista cruzada) caben en ese espacio en los 18 huecos, en cualquier forma
  for (let i = 0; i < 30; i++) {
    for (const q of p.vista3D(azar(rng, 12)).geometria.pegatinas) {
      if (q.pieza[0] === 'h') for (const x of q.puntos) assert.ok(G.dentroDeHueco(Number(q.pieza.slice(1)), x), q.pieza);
    }
  }
  // cada giro lleva huecos a huecos: los de su capa y ninguno más
  for (const m of G.GIROS) {
    const g = G.leerGiro(m), { eje, lado } = G.CAPAS[g.capa], rot = rotacion([0, 1, 2].map((k) => (k === eje ? 1 : 0)), G.anguloDe(g));
    const suyos = G.HUECOS.filter((d) => (lado ? d[eje] * lado > 0.1 : Math.abs(d[eje]) < 0.1));
    assert.equal(suyos.length, lado ? 5 : 8, m);
    for (const d of suyos) assert.ok(G.HUECOS.some((x) => dot(x, rot(d)) > 1 - 1e-9), m);
  }
});

test('Mixup: el grupo (Schreier–Sims) tiene 8!·3⁷·18!·4¹⁸/2 elementos y da las dos cifras publicadas (twistypuzzles, pkey 1507)', () => {
  const f = (n) => Array.from({ length: n }, (_, i) => BigInt(i + 1)).reduce((a, b) => a * b);
  const gen = ['U', 'R', 'F', 'D', 'L', 'B', 'M/', 'E/', 'S/'].map((m) => G.PERMS.get(m));
  const orden = ordenGrupo(gen);
  assert.equal(orden, (f(8) * 3n ** 7n * f(18) * 4n ** 18n) / 2n);
  // con todas las piezas distinguibles (también el giro de los centros), sin contar las 24 maneras de sujetarlo
  assert.equal(orden / 24n, 808255992612650482991250800640000n);
  // como se ve: los centros girados son iguales (4⁶), y entonces la restricción de paridad (÷2) ya no se nota
  assert.equal((f(8) * 3n ** 7n * f(18) * 4n ** 12n) / 24n, 394656246392895743648071680000n);
  // que la mitad que falta solo se ve en los centros: el grupo contiene el giro de 90° de UN centro con un cambio impar de
  // esquinas y aristas… es decir, el grupo que deja fijo todo lo visible tiene 4⁶/2 elementos
  const visible = f(8) * 3n ** 7n * f(18) * 4n ** 12n;
  assert.equal(orden % visible, 0n);
  assert.equal(orden / visible, 4n ** 6n / 2n);
});

test('Mixup: los algoritmos de wikiwiki.jp/rubik hacen lo que dice la página', () => {
  // «センターの2点交換», diagrama: los centros F y R. (Deja también un R2 a medias: la página lo usa antes de resolver el resto.)
  const e = tras("E/ R2 E/'");
  assert.ok(X.tieneFormaDeCubo(e));
  assert.deepEqual([e[13], e[22]], [R[22], R[13]], 'centros R y F cambiados');
  for (const i of [4, 31, 40, 49]) assert.equal(e[i], R[i]);
  assert.deepEqual(cambian(tras("E/ R2 E/' R2")), lista('F R BR FR'), 'sin el R2, solo se mueven esos centros y dos aristas');
  // «1エッジ反転», diagrama: la arista FR volteada, y nada más
  const v = tras("E'/ M' U2 M E/ M' U2 M");
  assert.deepEqual(cambian(v), ['FR']);
  assert.ok(X.tieneFormaDeCubo(v));
  // «2エッジ交換», diagrama: UF y FR cambiadas. La secuencia tal cual deja la capa E a 45°: tiene diez giros de E de −45° y
  // para cuadrarla hace falta el E/ que la página no escribe
  const dos = "R U' R' E'/ R U R' E'/ ".repeat(5);
  assert.equal(X.tieneFormaDeCubo(tras(dos)), false);
  assert.deepEqual(cambian(tras(dos + 'E/')), ['FR', 'UF']);
  assert.ok(X.tieneFormaDeCubo(tras(dos + 'E/')));
  // «90°回転しているエッジ»: aristas cruzadas en FL; en FL y BR; en las cuatro del ecuador
  const cruzadas = (t) => G.HUECOS.flatMap((_, h) => (G.tipoEnHueco(tras(t), h) === 2 ? [G.NOMBRE_HUECO[h]] : [])).sort();
  assert.deepEqual(cruzadas("E/ M' U M E'/"), ['FL']);
  assert.deepEqual(cruzadas("E/ M' U D M E'/"), ['BR', 'FL']);
  assert.deepEqual(cruzadas('E/ R E R E R E R E/'), ['BL', 'BR', 'FL', 'FR']);
  // «センターの位置を揃える»: el centro de F acaba en un hueco de arista (UR) y al revés
  const c = tras("M'/ U' R U R' M/");
  assert.deepEqual(G.HUECOS.flatMap((_, h) => (G.tipoEnHueco(c, h) !== (h < 6 ? 0 : 1) ? [G.NOMBRE_HUECO[h]] : [])), ['F', 'UR']);
});

test('Mixup: notación, giros inversos y sentidos (M como L, E como D, S como F)', () => {
  assert.equal(G.GIROS.length, 39);
  assert.deepEqual(p.parsear("M'/ E'// S/' R2' M2"), ["M/'", "E//'", "S/'", 'R2', 'M2']);
  for (const m of ['R/', "U//'", 'm', 'M///', 'M3', 'x', 'Rw']) assert.throws(() => p.aplicarMovimiento(R, m), /no válido/, m);
  for (const m of G.GIROS) assert.deepEqual(tras(`${m} ${p.invertirMovimiento(m)}`), R, m);
  for (const c of ['M', 'E', 'S']) {
    assert.deepEqual(tras(`${c}/ ${c}/`), tras(c)); assert.deepEqual(tras(`${c} ${c}/`), tras(`${c}//`));
    assert.deepEqual(tras(`${c}/ `.repeat(8)), R); assert.notDeepEqual(tras(`${c}/ `.repeat(4)), R);
  }
  // girar las tres capas a la vez es girar el cubo entero
  for (const t of ["M L R'", "E D U'", "S F B'"]) assert.ok(p.estaResuelto(tras(t)) && cambian(tras(t)).length > 6, t);
  // el centro de delante, tras M/ (como L: hacia abajo), va al hueco DF; tras E/ (como D: hacia la derecha), a FR; el de arriba, tras S/ (como F), a UR
  const donde = (t, color) => G.HUECOS.findIndex((_, h) => G.tipoEnHueco(tras(t), h) === 0 && tras(t)[G.DE_HUECO[h][0]] === color);
  assert.equal(G.NOMBRE_HUECO[donde('M/', R[22])], 'DF');
  assert.equal(G.NOMBRE_HUECO[donde('E/', R[22])], 'FR');
  assert.equal(G.NOMBRE_HUECO[donde('S/', R[4])], 'UR');
  assert.equal(p.girosManuales(R).length, 9);
  assert.deepEqual(p.girosManuales(R).flatMap((c) => c.giros.map((g) => g.mov)).sort(), G.GIROS.slice().sort());
});

test('Mixup: con forma de cubo, sus giros de cara son los del 3x3', async () => {
  const c = await cargarPuzzle('3x3'), rng = rngConSemilla(4);
  let a = R, b = c.estadoResuelto();
  for (let i = 0; i < 200; i++) {
    const m = elegir(rng, ['U', 'R', 'F', 'D', 'L', 'B']) + elegir(rng, ['', "'", '2']);
    a = p.aplicarMovimiento(a, m); b = c.aplicarMovimiento(b, m);
    assert.deepEqual(a.slice(0, 54), b, m);
  }
  assert.deepEqual(G.desde54(b), a);
});

test('Mixup: vista 3D desde cualquier forma (180 giros) y qué sobresale', () => {
  const rng = rngConSemilla(3);
  let e = R;
  for (let i = 0; i < 180; i++) { const m = elegir(rng, G.GIROS); assert.equal(comprobarGiro3D(p, e, m), null, m); e = p.aplicarMovimiento(e, m); }
  const lejos = (x) => Math.max(...p.vista3D(x).geometria.pegatinas.flatMap((q) => q.puntos.map((v) => Math.max(...v.map(Math.abs)))));
  assert.ok(Math.abs(lejos(R) - 1) < 1e-9);
  assert.ok(Math.abs(lejos(tras('M/')) - Math.SQRT2) < 1e-9, 'una arista en un hueco de centro sobresale hasta √2');
  assert.ok(p.vista3D(R).geometria === p.vista3D(tras('R')).geometria, 'la misma geometría mientras no cambia la forma');
});

const MIRAR = { candidatos: 0, nodosForma: 0, giros: 0 }; // (solo la distancia)
test('Mixup: tabla de distancias a la forma de cubo: las 76 millones de formas, y exacta', () => {
  const t = crearTablas(), cuenta = {};
  for (const v of t.tabla) cuenta[v] = (cuenta[v] || 0) + 1;
  assert.equal(cuenta[-1], undefined, 'se llega a todas');
  assert.equal(Math.max(...Object.keys(cuenta).map(Number)), 9);
  // un BFS aparte, sin simetrías ni máscaras, hasta 3 giros: las mismas distancias
  let capa = [R];
  const vistas = new Set([forma(R)]);
  for (let d = 1; d <= 3; d++) {
    const sig = [];
    for (const e of capa) for (const m of G.GIROS) {
      const f = p.aplicarMovimiento(e, m), k = forma(f);
      if (vistas.has(k)) continue;
      vistas.add(k); sig.push(f);
      assert.equal(volverAlCubo(f, MIRAR).minimo, d, k);
    }
    capa = sig;
  }
  // y es una distancia: un giro la cambia como mucho en 1
  const rng = rngConSemilla(6), h = (e) => volverAlCubo(e, MIRAR).minimo;
  for (let i = 0; i < 300; i++) { const e = azar(rng, 25), a = h(e); let menor = 99; for (const m of G.GIROS) { const b = h(p.aplicarMovimiento(e, m)); assert.ok(Math.abs(a - b) <= 1); menor = Math.min(menor, b); } if (a) assert.equal(menor, a - 1); }
  assert.deepEqual(formaDe(R), [63, 0]);
});

test('Mixup: simplificar junta los giros de una capa y quita los del cubo entero, sin cambiar el estado', () => {
  const s = (t) => simplificar(p.parsear(t)).join(' ');
  assert.equal(s("M/ M/'"), ''); assert.equal(s('M/ M'), 'M//'); assert.equal(s('R L R'), 'L R2'); assert.equal(s("M L R'"), '');
  assert.equal(s("M L"), 'R');
  const rng = rngConSemilla(8);
  for (let i = 0; i < 400; i++) {
    const movs = Array.from({ length: 1 + entero(rng, 14) }, () => elegir(rng, G.GIROS)), e = azar(rng, 10), r = simplificar(movs);
    assert.ok(r.length <= movs.length);
    assert.equal(p.buscarRedundancia(r), null);
    assert.ok(mismoSalvoRotacion(unoAUno(R, movs), unoAUno(R, r)), `${movs.join(' ')} → ${r.join(' ')}`);
    // y sirve para acabar resuelto desde cualquier estado
    const inv = p.invertir(movs);
    assert.ok(p.estaResuelto(unoAUno(unoAUno(R, movs), simplificar(inv))));
    assert.ok(e.length === 96);
  }
});

test('Mixup: solver desde los scrambles y desde estados al azar, giro a giro, con sus fases', { timeout: 1200000 }, () => {
  const r = probarSolver(p, { n: casosPor(400, 40), topes: { media: 29, max: 33 } });
  guardarResultado('mixup', { solver: r });
  const rng = rngConSemilla(12), avisos = [];
  for (let i = 0; i < casosPor(100, 15); i++) {
    const e = azar(rng, 1 + i * 3), s = p.resolver(e, { alProgreso: (f) => avisos.push(f) });
    assert.ok(s.ok && s.movimientos.length <= 34);
    assert.equal(p.buscarRedundanciaSolucion(s.movimientos), null);
    let x = e;
    s.movimientos.forEach((m, k) => {
      const f = s.fases.find((q) => q.grupo === 'geometria');
      if (s.fases.length === 2 && k === f.fin) assert.ok(X.tieneFormaDeCubo(x), 'al acabar la primera fase, un cubo');
      x = p.aplicarMovimiento(x, m);
    });
    assert.ok(p.estaResuelto(x), `caso ${i}`);
    if (s.fases.length) assert.deepEqual([s.fases[0].inicio, s.fases.at(-1).fin], [0, s.movimientos.length]);
  }
  assert.ok(avisos.length && avisos.every((f) => f >= 0 && f <= 1));
});

test('Mixup: resuelve con forma de cubo lo que en un 3x3 es imposible (paridades y centros cambiados)', async () => {
  const c = await cargarPuzzle('3x3');
  const volteo = tras("E'/ M' U2 M E/ M' U2 M"), dos = tras("R U' R' E'/ R U R' E'/ ".repeat(5) + 'E/'), centros = tras("E/ R2 E/'");
  for (const e of [volteo, dos, centros]) {
    assert.equal(c.validar(e.slice(0, 54)).valido, false, 'un 3x3 no lo permite');
    assert.equal(esDe3x3(e), false);
    for (const extra of [[], ['R', 'U', "F'"], ['L2', 'D', 'B', "R'", 'U2', 'F']]) {
      const x = unoAUno(e, extra);
      assert.equal(p.validar(x).resultado, 'valido');
      const s = p.resolver(x);
      assert.ok(s.ok && p.estaResuelto(unoAUno(x, s.movimientos)));
      assert.ok(s.movimientos.some((m) => m.includes('/')), 'usa giros de 45°');
    }
  }
});

test('Mixup: una arista volteada suelta se resuelve en 8 giros, los de wikiwiki', () => {
  const s = p.resolver(tras("E'/ M' U2 M E/ M' U2 M"));
  assert.equal(s.movimientos.length, 8);
});

test('Mixup: una arista volteada suelta, cualquiera de las 12, son 8 giros', () => {
  for (let h = 6; h < 18; h++) {
    const e = p.estadoResuelto();
    G.DE_HUECO[h].forEach((x, k) => { e[x] = R[G.DE_HUECO[h][(k + 2) % 4]]; });
    const s = p.resolver(e);
    assert.ok(s.ok && p.estaResuelto(unoAUno(e, s.movimientos)), G.NOMBRE_HUECO[h]);
    assert.equal(s.movimientos.length, 8, `${G.NOMBRE_HUECO[h]}: ${s.movimientos.join(' ')}`);
  }
});

test('Mixup: los arreglos llevan cualquier cubo «imposible» (2.880 clases: centros, volteo y paridad) a uno de 3x3', () => {
  const A = crearArreglos();
  assert.equal(A.size, 720 * 2 * 2, 'todas: con forma de cubo no hay ninguna restricción más que la de las esquinas');
  assert.equal([...A.values()].filter((a) => !a.giros).length, 24);
  assert.ok(Math.max(...[...A.values()].map((a) => a.giros)) <= 15);
  // cada paso, aplicado a un cubo de esa clase (mezclado con giros de cara, que no la cambian), deja la clase que dice
  const rng = rngConSemilla(17), caras = G.GIROS.filter((m) => /^[URFDLB]/.test(m));
  for (const [clase, a] of elegidas(A, rng, casosPor(1500, 300))) {
    let e = R;
    // un cubo de esa clase: desde el resuelto, los arreglos al revés
    const pasos = [];
    for (let k = clase, x = a; x.arreglo; k = x.sigue, x = A.get(k)) pasos.push(...x.arreglo.movs);
    const final = A.get(clase) && [...X.rotaciones].map((P) => X.permutar(R, P)).find((r) => claseDe(unoAUno(r, p.invertir(pasos))) === clase);
    assert.ok(final, clase);
    e = unoAUno(final, p.invertir(pasos));
    for (let i = 0; i < 6; i++) e = p.aplicarMovimiento(e, elegir(rng, caras));
    assert.equal(claseDe(e), clase, 'los giros de cara no cambian la clase');
    assert.equal(esDe3x3(e), a.giros === 0);
    const f = unoAUno(e, pasos);
    assert.equal(pasos.length, a.giros);
    assert.ok(X.tieneFormaDeCubo(f) && esDe3x3(f), clase);
  }
});

test('Mixup: el solver no depende del reloj', () => {
  const rng = rngConSemilla(15), e = azar(rng, 40);
  const a = p.resolver(e).movimientos;
  assert.deepEqual(conRelojLento(() => p.resolver(e).movimientos), a);
});

test('Mixup: el scramble es un estado al azar, acaba SIEMPRE deformado y usa giros de 45°', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(5), formas = new Set(), n = casosPor(300, 40);
  let diagonales = 0, fuera = 0;
  for (let i = 0; i < n; i++) {
    const s = X.scrambleDetallado(rng), e = unoAUno(R, s.movimientos);
    assert.equal(X.tieneFormaDeCubo(e), false);
    assert.ok(mismoSalvoRotacion(e, s.estado), 'deja el estado sorteado, sujeto de cualquier manera');
    const d = s.movimientos.filter((m) => m.includes('/')).length;
    assert.ok(d >= 1); diagonales += d; fuera += X.fueraDeForma(e); formas.add(forma(e));
  }
  assert.ok(formas.size > 0.95 * n);
  assert.ok(diagonales / n > 3 && fuera / n > 9, `${diagonales / n} giros de 45°, ${fuera / n} piezas fuera`);
  guardarResultado('mixup', { scrambles: probarScrambles(p, 1, casosPor(300, 30)), diagonalesMedia: +(diagonales / n).toFixed(2), fueraDeFormaMedia: +(fuera / n).toFixed(2) });
  assert.match(p.tipoScramble, /siempre deformado/);
  assert.equal(p.scrambleSolo3D, true);
  // si el sorteo da un cubo, se sortea otro: con un azar que primero deja cada pieza en su sitio
  let k = 0;
  const otro = rngConSemilla(1), casa = () => (k++ < 33 ? 0.9999999 : otro());
  assert.equal(X.tieneFormaDeCubo(unoAUno(R, X.scrambleDetallado(casa).movimientos)), false);
});

test('Mixup: validador (con forma de cubo y deformado)', () => {
  const no = (e, re) => { const v = p.validar(e); assert.equal(v.resultado, 'imposible'); assert.match(v.errores.join(' '), re); assert.equal(p.resolver(e).ok, false); };
  const rng = rngConSemilla(9);
  for (const e of [R, azar(rng, 30), azar(rng, 60)]) {
    assert.deepEqual(p.validar(e), { valido: true, errores: [], resultado: 'valido' });
    const ver = p.pegatinasEditables(e);
    assert.equal(new Set(ver).size, 54);
    // toda pegatina de otro color se nota
    for (const i of ver) assert.equal(p.validar(p.pintar(e, i, (e[i] + 1) % 6)).valido, false);
    no(p.pintar(e, ver[0], null), /sin pintar/);
    // una esquina girada en su sitio
    const q = [0, 1, 2].map((k) => ver[k]), g = e.slice(); q.forEach((i, k) => { g[i] = e[q[(k + 1) % 3]]; });
    no(g, /Una esquina está girada/);
    // dos pegatinas cambiadas en una esquina: su imagen en el espejo
    const s = e.slice(); [s[q[0]], s[q[1]]] = [e[q[1]], e[q[0]]];
    no(s, /especular/);
    // una arista con los colores de caras opuestas y otra repetida
    const ar = G.HUECOS.map((_, h) => h).filter((h) => G.tipoEnHueco(e, h)).map((h) => G.DE_HUECO[h].filter((i) => e[i] !== G.MARCA));
    const [a1, a2] = [ar[0], ar.find((x) => x.every((i) => ar[0].every((j) => e[i] !== e[j])))];
    const o = e.slice(); [o[a1[0]], o[a2[0]]] = [e[a2[0]], e[a1[0]]];
    assert.equal(p.validar(o).valido, false);
    // una arista volteada o dos cambiadas sí valen: en este puzzle son posibles
    const f = e.slice(); [f[a1[0]], f[a1[1]]] = [e[a1[1]], e[a1[0]]];
    assert.equal(p.validar(f).valido, true);
    assert.ok(p.estaResuelto(unoAUno(f, p.resolver(f).movimientos)));
  }
  // dos centros del mismo color, con el conteo cuadrado
  const c = R.slice(); for (const i of G.DE_HUECO[0]) c[i] = R[13]; c[0] = R[13]; no(c, /pegatinas|centros/);
  no(R.slice(1), /no es de este puzzle/);
  no(R.map((x, i) => (i === G.DE_HUECO[6][1] ? 0 : x)), /pieza que no existe/);
  const siete = R.slice(); G.DE_HUECO[6].forEach((i) => { siete[i] = 0; }); no(siete, /7 centros/);
  no(null, /no es de este/);
});

test('Mixup: resuelto en las 24 orientaciones, y solo así', () => {
  assert.equal(X.rotaciones.length, 24);
  assert.equal(new Set(X.rotaciones.map((P) => X.permutar(R, P).join())).size, 24);
  for (const P of X.rotaciones) assert.ok(p.estaResuelto(X.permutar(R, P)));
  for (const m of G.GIROS) assert.equal(p.estaResuelto(tras(m)), false, m);
});

test('Mixup: «Colocar piezas» (centros incluidos), vista 2D y pintar', () => {
  const a = p.colocarPiezas.adaptador, M = crearModeloColocar(a);
  assert.deepEqual(M.tipos.map((t) => t.piezas.length).sort((x, y) => x - y), [6, 8, 12]);
  assert.ok(M.tipos.every((t) => !t.fija), 'los centros se pueden colocar en cualquier cara');
  // el estado que da vale para validar y resolver, y se convierte al del puzzle
  const e = tras("E/ R2 E/' U F");
  assert.ok(p.validar(e.slice(0, 54)).valido);
  assert.deepEqual(p.colocarPiezas.desdeColocar(e.slice(0, 54)), e);
  assert.equal(p.colocarPiezas.noDisponible(e), '');
  assert.match(p.colocarPiezas.noDisponible(tras('M/')), /solo vale con forma de cubo.*Girar a mano.*Resetear/);
  assert.match(p.renderizar(e, {}), /data-i|<path|<rect/);
  assert.match(p.renderizar(tras('M/'), {}), /no tiene forma de cubo/);
  // pintar un centro pinta sus cuatro facetas, también en un hueco de arista
  const d = tras('M/'), h = G.HUECOS.findIndex((_, k) => k >= 6 && G.tipoEnHueco(d, k) === 0);
  assert.deepEqual(G.DE_HUECO[h].map((i) => p.pintar(d, G.DE_HUECO[h][0], 5)[i]), [5, 5, 5, 5]);
  // todas las pegatinas del dibujo se pueden pintar, y ninguna más
  for (const x of [R, d]) assert.deepEqual(p.vista3D(x).geometria.pegatinas.flatMap((q) => (q.indice == null ? [] : [q.indice])).sort((u, v) => u - v), p.pegatinasEditables(x).slice().sort((u, v) => u - v));
});
