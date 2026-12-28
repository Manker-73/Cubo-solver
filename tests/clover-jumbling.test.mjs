// Clover Cube con jumbling (#/otros/clover-jumbling): geometría exacta (distancias contrastadas con puntos al azar), giros permitidos en
// los estados conocidos de la investigación (docs/investigacion-clover.md), conservación de piezas, grupo en forma de cubo
// (24!·2¹¹ con Schreier–Sims), solver desde cualquier forma (cada solución, giro a giro), «Colocar piezas» y registro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { cargarPuzzle, entradaDe, OCULTOS, REGISTRO, PUZZLES_PRONTO } from '../src/puzzles/index.js';
import { rngConSemilla } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { comprobarGiro3D } from '../src/core/modelo3d.js';
import { crearModeloColocar } from '../src/core/colocar.js';
import * as G from '../src/puzzles/clover-jumbling-geo.js';
import { efecto, moverNombre, simplificar } from '../src/puzzles/clover-jumbling-solver.js';
import { probarScrambles, probarSolver, guardarResultado, casosPor } from './util.mjs';

const p = await cargarPuzzle('clover-jumbling');
const J = p.jumbling;
const R = p.estadoResuelto();
const tras = (texto, e = R) => p.aplicarSecuencia(e, p.parsear(texto));
const bloqueadas = (e) => p.girosManuales(e).filter((c) => c.motivo).map((c) => c.nombre).sort();
const lista = (t) => t.split(' ').sort();

test('Clover con jumbling: publicado en el registro, justo después del Clover Cube, con su nota y sin beta', () => {
  const e = REGISTRO.find((x) => x.id === 'clover-jumbling');
  assert.equal(entradaDe('clover-jumbling'), e);
  assert.equal(REGISTRO[REGISTRO.indexOf(e) - 1].id, 'clover');
  assert.ok(![...OCULTOS, ...PUZZLES_PRONTO].some((x) => /jumbling/.test(x.id + x.nombre)));
  assert.deepEqual([p.nombre, p.categoria, p.costeScramble, p.capacidades], [e.nombre, e.categoria, e.costeScramble, e.capacidades]);
  // lo que hay que saber: qué es el jumbling, que no se pinta y cómo se introduce un cubo deformado
  assert.match(p.nota, /^Jumbling: .*no se puede pintar.*Colocar piezas.*deformado.*Girar a mano/);
  assert.doesNotMatch(JSON.stringify([p.nota, p.descripcion, p.avisoPintar, p.leyendaNotacion().texto]), /\bbeta\b/i);
});

test('Clover con jumbling: 12 hojas, 24 pétalos y 8 esquinas; distancias exactas frente a puntos al azar de cada pieza', () => {
  assert.equal(G.PIEZAS.length, 44);
  const rng = rngConSemilla(1);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // puntos al azar de cada pieza; la distancia exacta acota a todos, y se acercan a ella (búsqueda local dentro de la pieza)
  const dentro = (f, x) => x.every((v) => Math.abs(v) <= 1) && G.CENTROS.every((c, e) => (dist(x, c) < 1) === !!((f >> e) & 1));
  for (const k of [0, 5, 12, 20, 33, 36, 43]) {
    const f = G.PIEZAS[k].firma, puntos = [];
    while (puntos.length < 150) { const x = [0, 1, 2].map(() => 2 * rng() - 1); if (dentro(f, x)) puntos.push(x); }
    for (let c = 0; c < 6; c++) {
      let v = [0, 1, 2].map(() => rng() - 0.5); const l = Math.hypot(...v); v = v.map((x) => (x * Math.SQRT2) / l);
      const [min, max] = G.distancias(k, v);
      for (const s of [1, -1]) {
        let mejores = puntos.slice().sort((a, b) => s * (dist(a, v) - dist(b, v))).slice(0, 5);
        mejores = mejores.map((x0) => { let x = x0; for (let i = 0, paso = 0.1; i < 1500; i++) { if (i % 100 === 99) paso *= 0.7; const y = x.map((t) => t + paso * (2 * rng() - 1)); if (dentro(f, y) && s * (dist(y, v) - dist(x, v)) < 0) x = y; } return x; });
        for (const x of mejores) assert.ok(dist(x, v) >= min - 1e-9 && dist(x, v) <= max + 1e-9, `pieza ${k}`);
        const m = s > 0 ? Math.min(...mejores.map((x) => dist(x, v))) - min : max - Math.max(...mejores.map((x) => dist(x, v)));
        assert.ok(m < 0.06, `pieza ${k}: la distancia exacta queda a ${m} de lo encontrado`);
      }
    }
  }
});

test('Clover con jumbling: giros permitidos en estados conocidos', () => {
  assert.deepEqual(bloqueadas(R), []);
  // media vuelta: sigue siendo un cubo. 70,53° y 109,47° (investigación, 2.2): se liberan dos vecinas y las otras dos no
  assert.deepEqual(bloqueadas(tras('UF')), []);
  assert.deepEqual(bloqueadas(tras('UF-')), lista('UL FR'), '70,53° antihorario: libres UR y FL');
  assert.deepEqual(bloqueadas(tras('UF+')), lista('UR FL'), '70,53° horario: su imagen en el espejo');
  assert.deepEqual(bloqueadas(tras('UF-109.47')), lista('UR FL'));
  assert.deepEqual(bloqueadas(tras('UF+109.47')), lista('UL FR'));
  // a medio camino, las cuatro vecinas
  assert.deepEqual(bloqueadas(tras('UF+38.94')), lista('UR UL FR FL'));
  // los dos algoritmos de Jaap: legales y de vuelta al cubo con «+» = 70,53° horario; con el otro sentido se bloquean
  for (const [s, mal] of [['UF+ DR+ FR DR- UF-', 'UF- DR- FR'], ['FR- UL- UF FR+ UL+ UF', 'FR+ UL+ UF']]) {
    const e = tras(s);
    assert.ok(J.tieneFormaDeCubo(e), s);
    assert.ok(!p.estaResuelto(e), s);
    assert.throws(() => tras(mal), /está bloqueada: su corte atraviesa/, mal);
  }
  assert.throws(() => tras('UF+ UR'), /^Error: UR está bloqueada: su corte atraviesa (la hoja|el pétalo|la esquina)/);
  for (const m of ['U', 'UF2', "UF'", 'FU', 'UF+10', 'UF+70.53']) assert.throws(() => p.aplicarMovimiento(R, m), /no válido/, m);
  // en el resuelto se ofrecen los seis ángulos de la investigación menos los que no liberan nada: 70,53°, 109,47° y 180°
  assert.deepEqual(p.girosManuales(R)[0].giros.map((g) => g.mov), ['UF+', 'UF+109.47', 'UF', 'UF-109.47', 'UF-']);
});

test('Clover con jumbling: formas por profundidad (las de jumbling.mjs con s = √2)', () => {
  const clave = (P) => P.map((x, k) => G.sitio(k, x)).sort((a, b) => a - b).join();
  let frontera = [R];
  const vistas = new Set([clave(R)]), nuevas = [];
  for (let d = 0; d < 3; d++) {
    const sig = [];
    for (const P of frontera) for (const c of p.girosManuales(P)) for (const g of c.giros) {
      const Q = p.aplicarMovimiento(P, g.mov), k = clave(Q);
      if (!vistas.has(k)) { vistas.add(k); sig.push(Q); }
    }
    nuevas.push(sig.length); frontera = sig;
  }
  assert.deepEqual(nuevas, [24, 408, 4432]);
});

test('Clover con jumbling: un paseo al azar conserva las piezas, cada giro se deshace y la vista 3D gira bien', () => {
  const rng = rngConSemilla(3);
  const posturas = new Set();
  let e = R;
  for (let i = 0; i < 400; i++) {
    const giros = p.girosManuales(e).flatMap((c) => c.giros);
    const { mov } = giros[Math.floor(rng() * giros.length)];
    const s = p.aplicarMovimiento(e, mov);
    assert.deepEqual(p.aplicarMovimiento(s, p.invertirMovimiento(mov)), e, `${mov} y su inverso`);
    assert.equal(new Set(s.map((x, k) => G.sitio(k, x))).size, 44, 'dos piezas en el mismo sitio');
    // en cada esfera libre, siempre las siete piezas de un casquete: una hoja, cuatro pétalos y dos esquinas
    const b = G.bloqueadas(s);
    for (let a = 0; a < 12; a++) if (!((b >> a) & 1)) assert.deepEqual(G.piezasDentro(s, a).map((k) => (k < 12 ? 'h' : k < 36 ? 'p' : 'e')).join(''), 'hppppee');
    if (i < 40) { const r = comprobarGiro3D(p, e, mov); assert.ok(r === null || r === undefined || r === true || r.ok, `${mov}: ${JSON.stringify(r)}`); }
    for (const x of s) posturas.add(x);
    e = s;
  }
  assert.ok(posturas.size <= 696);
  assert.ok([...posturas].every(G.esPostura) && !G.esPostura(0) && !G.esPostura(1.5) && !G.esPostura('x'));
});

test('Clover con jumbling: el grupo en forma de cubo es 24!·2¹¹ (Schreier–Sims) y sin jumbling, 6!⁴·2⁸', () => {
  const perm = (f) => {
    const s = new Array(48);
    f.de.forEach((j, i) => { s[j] = i; });
    for (let h = 0; h < 12; h++) { const v = (f.hojas >> h) & 1; s[24 + 2 * h] = 24 + 2 * h + v; s[25 + 2 * h] = 25 + 2 * h - v; }
    return s;
  };
  const medias = G.ARISTAS.map((a) => perm(efecto([a])));
  assert.equal(ordenGrupo(medias), 720n ** 4n * 256n);
  const { lista: b, porPar } = J.bucles();
  assert.equal(b.length, 720);
  assert.equal(porPar.length, 216, 'cada pareja de posiciones de órbitas distintas tiene su bucle');
  const f24 = Array.from({ length: 24 }, (_, i) => BigInt(i + 1)).reduce((x, y) => x * y);
  assert.equal(ordenGrupo([...medias, ...b.filter((_, i) => i % 9 === 0).map(perm)]), f24 * 2048n);
  // siempre una permutación par de los pétalos
  for (const x of b) { let n = 0; for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) if (x.de[j] < x.de[i]) n++; assert.equal(n % 2, 0); }
});

test('Clover con jumbling: simplificar y simetrías', () => {
  const s = (t) => simplificar(p.parsear(t).map(G.leerGiro)).map(G.nombreGiro).join(' ');
  assert.equal(s('UF+ UF-'), '');
  assert.equal(s('UF+ UF'), 'UF-109.47');
  assert.equal(s('UF+ DB UF+109.47 UR'), 'UF DB UR', 'la arista opuesta no estorba');
  assert.equal(s('UF UR UF'), 'UF UR UF');
  const espejo = { cara: { U: 'U', D: 'D', F: 'F', B: 'B', R: 'L', L: 'R' }, espejo: true };
  assert.equal(moverNombre('UR+109.47', espejo), 'UL-109.47');
  assert.equal(p.buscarRedundancia(['UF+', 'DB', 'UF-']) !== null, true);
});

const claveForma = (P) => P.map((x, k) => G.sitio(k, x)).sort((a, b) => a - b).join();
/** Lo que tiene que cumplir el final de un scramble: una forma que no es un cubo y que se nota (12 piezas o más fuera de sitio). */
const deformado = (e) => !J.tieneFormaDeCubo(e) && G.fueraDeForma(e) >= 12;
/** Aplica los giros uno a uno (uno bloqueado lanza un error). */
const unoAUno = (e, movs) => movs.reduce((x, m) => p.aplicarMovimiento(x, m), e);

test('Clover con jumbling: el tramo que deforma acaba siempre sin forma de cubo, legal, sin giros que se junten y con formas variadas', () => {
  const rng = rngConSemilla(21), n = 3000, formas = new Set();
  for (let i = 0; i < n; i++) {
    // un estado con forma de cubo cualquiera y un final cualquiera de lo anterior (dos aristas opuestas incluidas)
    const e = p.colocarPiezas.desdeColocar(J.coloresAlAzar(rng));
    const previos = [0, 1].map(() => ({ e: Math.floor(rng() * 12), g: Math.floor(rng() * 3) - 1 }));
    const tramo = J.tramoDeformado(e, previos, rng);
    const nombres = tramo.map(G.nombreGiro);
    assert.equal(tramo.length, 5);
    assert.ok(tramo[0].g !== 0, 'el primero, a medias');
    assert.equal(simplificar([...previos, ...tramo]).length, simplificar(previos).length + 5, `se juntan: ${previos.map(G.nombreGiro)} | ${nombres}`);
    const f = unoAUno(e, nombres);
    assert.ok(deformado(f), `caso ${i}: ${nombres}`);
    formas.add(claveForma(f));
  }
  assert.ok(formas.size > 0.8 * n, `${formas.size} formas distintas de ${n}`);
  guardarResultado('clover-jumbling', { tramo: { casos: n, formasDistintas: formas.size } });
  // con el tope de intentos agotado (0) o un azar que siempre da lo mismo, acaba igual y tampoco es un cubo
  for (const [intentos, azar] of [[0, rng], [60, () => 0], [60, () => 0.999999]]) {
    const t = J.tramoDeformado(R, [{ e: 0, g: 0 }], azar, intentos);
    assert.ok(t.length >= 1 && t[0].e !== 0 && !J.tieneFormaDeCubo(unoAUno(R, t.map(G.nombreGiro))));
  }
});

test('Clover con jumbling: el scramble mezcla los colores con forma de cubo y acaba SIEMPRE deformado', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(5);
  for (let i = 0; i < casosPor(200, 12); i++) {
    const s = J.scrambleDetallado(rng);
    assert.deepEqual(s.movimientos, [...s.base, ...s.tramo]);
    assert.equal(p.buscarRedundancia(s.movimientos), null);
    const cubo = unoAUno(R, s.base);
    assert.ok(J.tieneFormaDeCubo(cubo));
    assert.deepEqual(J.aColores(cubo), s.colores);
    assert.ok(deformado(unoAUno(cubo, s.tramo)), p.formatear(s.movimientos));
    assert.equal(deformado(cubo), false, 'sabotaje: sin el tramo, la comprobación falla');
  }
  // lo que sale por la interfaz común es ese scramble, y el texto dice lo que es
  assert.deepEqual(p.generarScramble(rngConSemilla(9)), J.scrambleDetallado(rngConSemilla(9)).movimientos);
  assert.match(p.tipoScramble, /estado aleatorio.*jumbling.*deformado/);
  guardarResultado('clover-jumbling', { scrambles: probarScrambles(p, 1, casosPor(200, 12)) });
});

test('Clover con jumbling: solver desde los scrambles (deformados)', { timeout: 1200000 }, () => {
  const r = probarSolver(p, { n: casosPor(200, 10), topes: { media: 70, max: 90 } });
  guardarResultado('clover-jumbling', { solver: r });
});

test('Clover con jumbling: solver desde la forma de cubo', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(6);
  for (let i = 0; i < casosPor(50, 4); i++) {
    const e = p.colocarPiezas.desdeColocar(J.coloresAlAzar(rng)), r = p.resolver(e);
    assert.ok(r.ok && r.movimientos.length <= 85, `caso ${i}: ${r.movimientos?.length}`);
    assert.ok(p.estaResuelto(unoAUno(e, r.movimientos)), `caso ${i}`);
  }
});

test('Clover con jumbling: solver desde cualquier forma (paseos al azar), giro a giro y sin pasar por giros bloqueados', { timeout: 1800000 }, () => {
  const rng = rngConSemilla(8), n = casosPor(200, 10);
  const largos = [], formas = [], progreso = [];
  for (let i = 0; i < n; i++) {
    const e = J.paseo(R, 10 + (i % 5) * 40, rng).P;
    assert.equal(p.validar(e).resultado, 'valido', `caso ${i}`);
    const s = p.resolver(e, { alProgreso: (f) => progreso.push(f) });
    assert.ok(s.ok, `caso ${i}: ${s.errores}`);
    assert.equal(p.buscarRedundanciaSolucion(s.movimientos), null);
    let x = e;
    for (const m of s.movimientos) x = p.aplicarMovimiento(x, m); // (lanza un error si está bloqueado)
    assert.ok(p.estaResuelto(x), `caso ${i}`);
    largos.push(s.movimientos.length);
    const f = s.fases.find((q) => q.grupo === 'geometria');
    formas.push(f ? f.fin - f.inicio : 0);
    assert.equal(s.fases.at(-1)?.fin ?? 0, s.movimientos.length);
  }
  assert.ok(progreso.length > 0 && progreso.every((f) => f >= 0 && f <= 1));
  const media = (a) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  guardarResultado('clover-jumbling', { solverFormas: { casos: n, longitudMedia: media(largos), longitudMax: Math.max(...largos), volverAlCuboMedia: media(formas), volverAlCuboMax: Math.max(...formas) } });
  // el presupuesto se respeta: con un haz de una forma y sin más intentos, o llega o lo dice (null)
  const r = J.volverAlCubo(J.paseo(R, 60, rng).P, { anchos: [1] });
  assert.ok(r === null || r.movs.length > 0);
});

test('Clover con jumbling: un ángulo que desde esa posición no lleva a ninguna parada se rechaza diciéndolo, sin errores internos', () => {
  for (const c of ['UF+102.12', 'UF+77.88', 'UF+31.59 UF-109.47', 'UR-31.59 UR-31.59']) {
    assert.throws(() => p.aplicarSecuencia(p.estadoResuelto(), p.parsear(c)), /no se puede girar .* desde esta posición/, c);
  }
  // cualquier giro de la notación, desde cualquier forma: o se rechaza con su motivo o deja un estado con el que la app puede seguir
  const rng = rngConSemilla(41);
  const giros = p.girosManuales(p.estadoResuelto()).flatMap(({ nombre }) => ['', '+', '-', ...['109.47', '38.94', '102.12', '31.59', '148.41', '77.88', '141.06'].flatMap((g) => [`+${g}`, `-${g}`])].map((g) => nombre + g))
    .filter((m) => { try { p.infoMovimiento(m); return true; } catch { return false; } });
  assert.ok(giros.length > 100);
  let hechos = 0;
  for (let i = 0; i < 60; i++) {
    let e = p.estadoResuelto();
    for (let k = 0; k < 25; k++) {
      const m = giros[Math.floor(rng() * giros.length)];
      let e2;
      try { e2 = p.aplicarMovimiento(e, m); } catch (x) { assert.match(x.message, /está bloqueada|no se puede girar/); continue; }
      e = e2; hechos++;
      assert.equal(p.girosManuales(e).length, 12);
    }
    if (i % 6 === 0) { const s = p.resolver(e); assert.ok(!s.ok || p.estaResuelto(p.aplicarSecuencia(e, s.movimientos))); }
  }
  assert.ok(hechos > 200, String(hechos));
});

test('Clover con jumbling: validador', () => {
  const no = (e, re) => { const v = p.validar(e); assert.equal(v.resultado, 'imposible'); assert.match(v.errores.join(' '), re); };
  no(R.slice(1), /44 piezas/);
  no(R.map((x, i) => (i === 3 ? 0 : x)), /postura que no existe/);
  // un pétalo puesto encima de otro
  const e = R.slice(); e[12] = tras('UF')[12] === R[12] ? tras('UR')[12] : tras('UF')[12];
  no(e, /mismo sitio/);
  // dos hojas cambiadas de sitio, cada una bien puesta en el de la otra: ningún giro lo hace
  const h = R.slice(); [h[0], h[1]] = [6007, 6264];
  no(h, /sitio de otra/);
  assert.deepEqual(p.validar(tras('UF+ BL+ UL')).valido, true);
});

test('Clover con jumbling: «Colocar piezas» (24 pétalos en una sola órbita) y vista 2D', () => {
  const m = crearModeloColocar(p.colocarPiezas.adaptador);
  assert.deepEqual(m.tipos.map((t) => t.piezas.length).sort((a, b) => a - b), [12, 24]);
  const rng = rngConSemilla(2);
  for (let i = 0; i < 50; i++) {
    const c = J.coloresAlAzar(rng);
    assert.ok(p.validar(c).valido);
    const e = p.colocarPiezas.desdeColocar(c);
    assert.deepEqual(J.aColores(e), c);
    if (i < 3) { assert.ok(p.validar(e).valido); assert.ok(p.estaResuelto(p.aplicarSecuencia(e, p.resolver(e).movimientos))); }
  }
  const malo = J.coloresAlAzar(rng), i = malo.findIndex((_, k) => /pétalo/.test('pétalo') && malo[k] !== malo[0]);
  malo[0] = malo[i];
  assert.equal(p.validar(malo).valido, false);
  assert.match(p.renderizar(R, {}), /data-i|<path/);
  assert.match(p.renderizar(tras('UF+'), {}), /no tiene forma de cubo/);
  // con el cubo deformado, «Colocar piezas» dice por qué no y qué hacer
  assert.equal(p.colocarPiezas.noDisponible(tras('UF UR')), '');
  assert.match(p.colocarPiezas.noDisponible(tras('UF+')), /solo vale con forma de cubo.*Girar a mano.*Resetear/);
});

test('Clover con jumbling: huellas de los giros (uno invertido o cambiado las cambia)', () => {
  const h = crypto.createHash('sha256');
  for (const c of p.girosManuales(R)) for (const g of c.giros) h.update(`${g.mov}:${JSON.stringify(p.aplicarMovimiento(R, g.mov))};`);
  h.update(JSON.stringify(tras('UF+ BL+ UL BL- DR UF+38.94')));
  assert.equal(h.digest('hex').slice(0, 16), 'e8a3e632a5fda813');
});
