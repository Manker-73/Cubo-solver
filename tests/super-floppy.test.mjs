// Super Floppy (sesión «carga con caché + Super Floppy», 15/12/2026): 3x3x1 con giros de 90° que lo deforman.
// Modelo (giros, bloqueo de un lado sin esquinas), BFS completo frente a la tabla publicada (Jaap's Puzzle Page,
// floppy2.htm), scramble de estado aleatorio exacto y uniforme, solver óptimo con cada giro legal en su momento,
// validador y vista 3D. El Floppy normal no cambia (mismos scrambles y soluciones: lo cubren cuboides.test.mjs y
// las huellas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { rngConSemilla } from '../src/core/rng.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, CASOS } from './util.mjs';

const p = await cargarPuzzle('superfloppy');
const SF = p.superFloppy;

// Jaap, «The Super 3x3x1» (versión oficial, giros de cara): posiciones a cada distancia; total 3.041.280; media 9,8558
const JAAP = [1, 12, 90, 536, 2341, 9616, 38855, 129156, 344505, 665560, 816480, 637848, 308120, 81568, 6016, 576];

test('Super Floppy: registro (Cuboids) y giros: R, L, F, B de 90°, 180° y −90°', async () => {
  const { REGISTRO } = await import('../src/puzzles/index.js');
  assert.equal(REGISTRO.find((e) => e.id === 'superfloppy').categoria, 'cuboids');
  assert.deepEqual(SF.movimientos, ['R', 'R2', "R'", 'F', 'F2', "F'", 'L', 'L2', "L'", 'B', 'B2', "B'"]);
  const r = p.estadoResuelto();
  for (const m of SF.movimientos) {
    // cuatro veces el giro es la identidad; el inverso lo deshace
    let x = r;
    for (let k = 0; k < 4; k++) x = p.aplicarMovimiento(x, m);
    assert.deepEqual(x, r, m);
    assert.deepEqual(p.aplicarMovimiento(p.aplicarMovimiento(r, m), p.invertirMovimiento(m)), r, m);
  }
  for (const m of ['U', 'D', 'R3', 'M']) assert.throws(() => p.aplicarMovimiento(r, m), m);
  // R lleva la esquina RF arriba (encima de la arista R): la pieza que sobresale tiene arriba su pegatina verde
  const e = p.aplicarMovimiento(r, 'R');
  const encimaR = 9 * 6; // casilla 9 = encima de R; cara 0 = U
  assert.equal(e[encimaR], 2, 'tras R, la esquina RF está encima de R con el verde arriba');
});

test('Super Floppy: un lado sin esquinas está bloqueado (versión oficial)', () => {
  // R L': las cuatro esquinas quedan encima y debajo de R y L: F y B no tienen ninguna y no giran
  const e = p.aplicarSecuencia(p.estadoResuelto(), ['R', "L'"]);
  for (const m of ['F', 'B2', "B'"]) {
    assert.equal(p.sePuedeGirar(e, m), false, m);
    assert.throws(() => p.aplicarMovimiento(e, m), /bloquea/);
    assert.throws(() => p.giro3D(e, m));
  }
  for (const m of ['R', "L'", 'L2']) assert.ok(p.sePuedeGirar(e, m), m);
  // con R sola, F aún tiene la esquina FL y gira
  assert.ok(p.sePuedeGirar(p.aplicarMovimiento(p.estadoResuelto(), 'R'), 'F'));
});

test('Super Floppy: BFS completo = la tabla publicada (3.041.280 posiciones, número de Dios 15)', () => {
  p.inicializar();
  const d = SF.distribucion();
  assert.deepEqual(d, JAAP);
  assert.equal(d.reduce((s, x) => s + x, 0), 12 * 11 * 10 * 9 * 256);
  const media = d.reduce((s, x, i) => s + x * i, 0) / SF.total;
  assert.equal(+media.toFixed(4), 9.8558);
});

// ---------- El V2, la imitación de Jaap (sesión «mantenimiento: pendientes pequeños»): sin el bloqueo ----------
const im = await cargarPuzzle('superfloppy-imitacion');
// Jaap, misma página: la imitación en giros de cara (máximo 13, media 9,0040; las mismas 3.041.280 posiciones)
const JAAP_IMITACION = [1, 12, 90, 584, 3301, 15536, 64935, 226464, 602629, 1027956, 861916, 230224, 7600, 32];

test('Super Floppy V2: su nombre, y la diferencia explicada en la descripción de los dos, sin «imitación»', () => {
  assert.equal(im.nombre, 'Super Floppy V2');
  assert.match(p.descripcion, /Un lado que se queda sin esquinas no gira; en el V2 giran siempre los cuatro\./);
  assert.match(im.descripcion, /Los cuatro lados giran siempre; en el Super Floppy, uno que se queda sin esquinas no gira\./);
  for (const x of [p, im]) assert.doesNotMatch(JSON.stringify([x.nombre, x.descripcion, x.nota, x.leyendaNotacion?.()]), /imitaci/i);
});

test('Super Floppy V2: todos los lados giran; el oficial sigue bloqueando los suyos', () => {
  const e = im.aplicarSecuencia(im.estadoResuelto(), ['R', "L'"]); // F y B, sin esquinas
  for (const m of SF.movimientos) assert.ok(im.sePuedeGirar(e, m), m);
  assert.equal(p.sePuedeGirar(e, 'F'), false);
  assert.throws(() => p.aplicarMovimiento(e, 'F'), /bloquea/);
  assert.throws(() => im.aplicarMovimiento(e, 'U'), /no válido/);
  // Jaap: con R L, la arista de delante queda suelta: se gira sola y R' L' devuelve los lados
  const sola = im.aplicarSecuencia(im.estadoResuelto(), ['R', 'L', 'F2', "R'", "L'"]);
  const r = im.estadoResuelto();
  const cambian = new Set(sola.flatMap((c, i) => (c !== r[i] ? [Math.floor(i / 6)] : [])));
  assert.deepEqual([...cambian], [2], 'solo cambia la arista F (casilla 2)');
  assert.equal(im.giro3D(e, 'F')[0].pegatinas.length, 6, 'el giro 3D mueve solo la arista');
  // los giros que el oficial permite dejan lo mismo en los dos
  for (const m of ['R', "L'", 'L2']) assert.deepEqual(im.aplicarMovimiento(e, m), p.aplicarMovimiento(e, m), m);
});

test('Super Floppy V2: BFS completo = la tabla publicada (número de Dios 13); la del oficial no cambia', () => {
  im.inicializar();
  p.inicializar();
  const d = im.superFloppy.distribucion();
  assert.deepEqual(d, JAAP_IMITACION);
  assert.equal(d.reduce((s, x) => s + x, 0), im.superFloppy.total);
  assert.equal((d.reduce((s, x, i) => s + x * i, 0) / im.superFloppy.total).toFixed(4), '9.0040');
  assert.deepEqual(SF.distribucion(), JAAP);
});

test('Super Floppy V2: scrambles exactos, solver óptimo giro a giro y rechazos', () => {
  const r = probarScrambles(im, 1, CASOS);
  const s = probarSolver(im, { semilla: 2 });
  const rng = rngConSemilla(4);
  let sueltos = 0;
  for (let i = 0; i < CASOS; i++) {
    const x = im.superFloppy.scrambleDetallado(rng);
    assert.deepEqual(im.aplicarSecuencia(im.estadoResuelto(), x.movimientos), x.estado);
    const sol = im.resolver(x.estado);
    assert.ok(sol.ok);
    assert.equal(sol.movimientos.length, im.superFloppy.dist()[x.indice], `caso ${i}: no es óptima`);
    let e = x.estado;
    for (const m of sol.movimientos) { if (!p.sePuedeGirar(e, m)) sueltos++; e = im.aplicarMovimiento(e, m); }
    assert.ok(im.estaResuelto(e), `caso ${i}`);
    // nunca más larga que la del oficial, que tiene menos giros
    assert.ok(sol.movimientos.length <= SF.dist()[x.indice]);
  }
  assert.ok(sueltos > 0, 'alguna solución gira un lado que en el oficial estaría bloqueado');
  const e = im.estadoResuelto();
  const i = e.findIndex((c, k) => k >= 5 * 6 && c >= 0);
  e[i] = (e[i] + 1) % 6;
  debeRechazar(im, e, 'no es ninguna esquina');
  guardarResultado('super-floppy', { imitacion: { scrambles: r, solver: s } });
});

test('Super Floppy: scrambles de estado aleatorio (exactos y uniformes)', () => {
  const r = probarScrambles(p, 1, CASOS);
  // exacto: el scramble lleva al estado elegido, y su longitud es la distancia
  const rng = rngConSemilla(7);
  const visitas = new Array(12).fill(0);
  const n = 1200;
  for (let i = 0; i < n; i++) {
    const s = SF.scrambleDetallado(rng);
    const e = p.aplicarSecuencia(p.estadoResuelto(), s.movimientos);
    assert.deepEqual(e, s.estado);
    assert.equal(s.movimientos.length, SF.dist()[s.indice]);
    // uniforme: la primera esquina en cualquiera de los 12 sitios
    visitas[Math.floor(s.indice / 256 / 1728)]++;
  }
  for (const v of visitas) assert.ok(v > n / 12 * 0.4 && v < n / 12 * 1.8, `sitios de la primera esquina: ${visitas}`);
  guardarResultado('super-floppy', { scrambles: r });
});

test('Super Floppy: solver óptimo, cada giro legal en su momento', () => {
  const r = probarSolver(p, { semilla: 2 });
  // óptimo: la longitud de cada solución es la distancia del BFS (que coincide con la tabla publicada), y cada
  // giro se aplica con aplicarMovimiento, que lanza si el lado está bloqueado
  const rng = rngConSemilla(3);
  let suma = 0;
  for (let i = 0; i < CASOS; i++) {
    const s = SF.scrambleDetallado(rng);
    const sol = p.resolver(s.estado);
    assert.ok(sol.ok);
    assert.equal(sol.movimientos.length, SF.dist()[s.indice], `caso ${i}: no es óptima`);
    let e = s.estado;
    for (const m of sol.movimientos) { assert.ok(p.sePuedeGirar(e, m), `caso ${i}: ${m} bloqueado`); e = p.aplicarMovimiento(e, m); }
    assert.ok(p.estaResuelto(e));
    suma += sol.movimientos.length;
  }
  assert.deepEqual(p.resolver(p.estadoResuelto()).movimientos, []);
  guardarResultado('super-floppy', { solver: { ...r, longitudMediaOptima: +(suma / CASOS).toFixed(2) } });
});

test('Super Floppy: validador (rechazos con mensaje)', () => {
  const base = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rngConSemilla(5)));
  assert.ok(p.validar(base).valido);
  // pegatina de una esquina pintada de otro color
  const idx = base.findIndex((c, i) => i >= 5 * 6 && c === 2);
  const a = base.slice(); a[idx] = 5;
  debeRechazar(p, a, 'no es ninguna esquina');
  // arista con los colores imposibles
  const b = base.slice(); b[1 * 6 + 1] = 4;
  debeRechazar(p, b, 'arista de derecha');
  // centro al revés
  const c = base.slice(); c[0] = 3; c[3] = 0;
  debeRechazar(p, c, 'centro');
  // una esquina dos veces: la RF copiada en otro sitio en el lugar de otra
  const r = p.estadoResuelto();
  const d = r.slice();
  for (let k = 0; k < 6; k++) d[6 * 6 + k] = r[5 * 6 + k];
  debeRechazar(p, d, 'no es ninguna esquina');
  debeRechazar(p, r.slice(1), 'casillas');
});

test('Super Floppy: vista 3D (la forma cambia; el giro anima su capa) y 2D', () => {
  const r = p.estadoResuelto();
  const v = p.vista3D(r);
  assert.equal(new Set(v.geometria.pegatinas.map((q) => q.pieza)).size, 9);
  const e = p.aplicarMovimiento(r, 'R');
  const w = p.vista3D(e);
  // una pieza encima de R (y = 1) que antes no estaba
  assert.ok(w.geometria.pegatinas.some((q) => q.centro[1] > 0.9 && q.centro[0] > 0.5 && Math.abs(q.centro[2]) < 0.6));
  const partes = p.giro3D(r, 'R');
  assert.equal(partes.length, 1);
  assert.equal(partes[0].pegatinas.length, 3 * 6); // las seis caras de la arista y de sus 2 esquinas
  assert.ok(Math.abs(partes[0].angulo + Math.PI / 2) < 1e-9);
  assert.match(p.renderizar(e), /<svg/);
});

test('Super Floppy: pintar y «Colocar piezas» (noche 19)', async () => {
  const { crearModeloColocar, crearSesionColocar } = await import('../src/core/colocar.js');
  const e = p.aplicarSecuencia(p.estadoResuelto(), ['R', "F'", 'L2']);
  // pintar: las pegatinas que se ven (sin aviso); pintar una mal se rechaza con un mensaje
  assert.equal(p.avisoPintar, undefined);
  const ed = p.pegatinasEditables(e);
  assert.deepEqual(ed, e.flatMap((c, i) => (c >= 0 ? [i] : [])));
  assert.match(p.renderizar(e, { editable: true, editables: ed }), /class="pegatina"/);
  const i = ed.find((k) => k >= 5 * 6);
  debeRechazar(p, p.pintar(e, i, (e[i] + 1) % 6), 'no es ninguna esquina');
  // colocar: 17 huecos (centro, 4 aristas, 12 sitios de esquina) para 9 piezas; tipos con nombre
  const ad = p.colocarPiezas.adaptador;
  const M = crearModeloColocar(ad);
  assert.equal(M.piezas.length, 9);
  assert.equal(M.nHuecos, 17);
  assert.deepEqual(M.tipos.map((t) => t.nombre).sort(), ['Aristas (giran en su sitio)', 'Centro (fija)', 'Esquinas']);
  // las esquinas caben en los 12 sitios; cada arista, en su sitio con 4 orientaciones
  const esquina = M.grupos.find((g) => M.tipos[g.tipo].singular === 'esquina');
  const sitiosEsquina = [...Array(17).keys()].filter((h) => M.tipoHueco(h) === esquina.tipo);
  assert.equal(sitiosEsquina.length, 12);
  for (const h of sitiosEsquina) assert.equal(M.opciones(esquina.piezas[0], h).length, 1, `sitio ${h}`);
  const arista = M.piezas.find((pz) => M.tipos[pz.tipo].singular === 'arista');
  assert.equal(M.opciones(arista.id, arista.id).length, 4);
  // una esquina no cabe en el hueco de una arista (mensaje claro); lo vacío no se rellena solo
  const S = crearSesionColocar(M);
  assert.throws(() => S.colocar(arista.id, esquina.id), /no cabe ahí: es un hueco de arista/);
  assert.deepEqual(S.autoRellenar().length, 1); // solo el centro (fijo)
  // con tres esquinas puestas, la cuarta no se coloca sola (podría ir en cualquiera de los 9 sitios libres)
  const gruposEsq = M.grupos.filter((g) => g.tipo === esquina.tipo);
  gruposEsq.slice(0, 3).forEach((g, k) => S.colocar(sitiosEsquina[k + 6], g.id));
  assert.deepEqual(S.autoRellenar(), []);
  assert.equal(S.completo(), false);
  // la vista de colocar dibuja los 17 sitios y los vacíos se pueden tocar
  const vc = ad.vista3D(S.colores());
  assert.equal(new Set(vc.geometria.pegatinas.map((q) => q.pieza)).size, 17);
  for (const h of sitiosEsquina) assert.ok(vc.geometria.pegatinas.some((q) => q.indice != null && M.huecoDePegatina[q.indice] === h), `sitio ${h} sin pegatina que tocar`);
  const svg = ad.renderizar(S.colores(), { editable: true });
  const tocables = [...svg.matchAll(/data-i="(\d+)"/g)].map((m) => M.huecoDePegatina[+m[1]]);
  assert.deepEqual([...new Set(tocables)].sort((a, b) => a - b), [...Array(17).keys()]);
});
