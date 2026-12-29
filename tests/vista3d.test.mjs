// Vista 3D sin navegador: el estado que se ve en 3D tras cada movimiento coincide
// con el modelo. Se comparan colores de pegatinas por posición (centros 3D), sin
// depender de WebGL: la escena (src/app/escena3d.js) es la misma que dibuja la app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { todosConOcultos } from './util.mjs';
// (registro perezoso, sesión «carga más rápida»: los puzzles se construyen al pedirlos; aquí, todos)
const PUZZLES = await todosConOcultos();
const obtenerPuzzle = (id) => PUZZLES.find((p) => p.id === id);
import { comprobarGiro3D, compararFotos, pegatinasDePiezas } from '../src/core/modelo3d.js';
import { crearEscena3D } from '../src/app/escena3d.js';
import { crearReproductor } from '../src/app/reproductor.js';
import { nombreMovimiento, CARAS as CARAS_CUBO } from '../src/puzzles/nxn.js';
import { normales as NORMALES_MEGA, IDX as IDX_MEGA } from '../src/puzzles/megaminx-geo.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { CASOS } from './util.mjs';

const completo = CASOS >= 1000;
const ESTADOS = completo ? 40 : 8; // estados de partida al azar por puzzle

/** Todos los movimientos que puede animar un puzzle (los de scramble y los de las soluciones). */
const GIROS_SHAPEMOD = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((c) => [c, c + '2', c + "'"]);
function movimientosDe(p) {
  const N = { '2x2': 2, '3x3': 3, '4x4': 4, '5x5': 5, '6x6': 6, '7x7': 7 }[p.id];
  if (N) {
    const r = [];
    for (const c of CARAS_CUBO) for (let prof = 1; prof < N; prof++) for (const v of [1, 2, 3]) r.push(nombreMovimiento(c, prof, v));
    return r;
  }
  if (p.geo) return Object.keys(p.geo.giros3D);
  if (p.cuboide) return Object.keys(p.cuboide.G.movimientos); // cuboides (noche 15): capas y rotaciones
  if (p.clover) return p.colocarPiezas.generadores; // Clover (noche 19): los 12 giros de 180°
  if (p.mixup) return p.girosManuales().flatMap((c) => c.giros.map((g) => g.mov)); // Mixup: los 39, en cualquier forma
  if (p.timeMachine) return p.girosManuales().flatMap((c) => c.giros.map((g) => g.mov)); // Time Machine: 18 de capa y 66 de dial
  if (p.siames) return p.siames.giros; // Siamese Cubes: todos los giros legales de los dos cubos (cuartos, medias e inversos)
  if (p.jumbling) return null; // Clover con jumbling: dependen de la forma
  if (p.shapeMod) return null; // shape mods (noche 16): dependen del estado
  return null; // Square-1: dependen del estado
}

/** Un movimiento legal al azar del Square-1 en el estado e (giros (x,y) o "/" si se puede). */
function movSquare1(p, e, rng) {
  if (p.sePuedeCortar(e) && rng() < 0.4) return '/';
  for (;;) {
    const x = entero(rng, 12) - 5, y = entero(rng, 12) - 5;
    if (x || y) return `(${x},${y})`;
  }
}

function estadoAlAzar(p, rng) {
  return p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
}

for (const p of PUZZLES) {
  test(`3D ${p.nombre}: cada giro animado acaba exactamente en el estado del modelo`, () => {
    assert.equal(typeof p.vista3D, 'function');
    assert.equal(typeof p.giro3D, 'function');
    const rng = rngConSemilla(71);
    const movs = movimientosDe(p);
    let comprobados = 0;
    for (let k = 0; k < ESTADOS; k++) {
      let e = k === 0 ? p.estadoResuelto() : estadoAlAzar(p, rng);
      if (movs) {
        for (const m of movs) {
          const r = comprobarGiro3D(p, e, m);
          assert.equal(r, null, `${p.id}: ${m}: ${r}`);
          comprobados++;
        }
      } else {
        for (let i = 0; i < 60; i++) {
          // (Super Floppy: los giros que deja la forma)
          const legales = p.shapeMod ? GIROS_SHAPEMOD : p.superFloppy ? p.superFloppy.movimientos.filter((x) => p.sePuedeGirar(e, x))
            // (Clover con jumbling: los de las aristas que no están bloqueadas, con todos sus ángulos)
            : p.jumbling ? p.girosManuales(e).flatMap((c) => c.giros.map((g) => g.mov))
            // (Puppet: los sentidos que no chocan)
            : p.puppet ? p.girosManuales(e).flatMap((c) => c.giros.filter((g) => !g.motivo).map((g) => g.mov)) : null;
          const m = legales ? legales[entero(rng, legales.length)] : movSquare1(p, e, rng);
          const r = comprobarGiro3D(p, e, m);
          assert.equal(r, null, `${p.id}: ${m}: ${r}`);
          e = p.aplicarMovimiento(e, m);
          comprobados++;
        }
      }
    }
    assert.ok(comprobados > 0);
  });
}

/** Giros que cada puzzle entiende además de los de movimientosDe: los de las huellas y las rotaciones del puzzle entero. */
const HUELLAS = JSON.parse(readFileSync(new URL('./huellas.json', import.meta.url), 'utf8'));

for (const p of PUZZLES) {
  test(`3D ${p.nombre}: ningún giro anima más de media vuelta, y acaba en el estado del modelo`, () => {
    const largos = new Set(), vistos = new Set();
    const larga = (partes) => partes.some((x) => Math.abs(x.angulo) > Math.PI + 1e-9);
    const probar = (e, m) => {
      const r = comprobarGiro3D(p, e, m);
      assert.equal(r, null, `${p.id}: ${m}: ${r}`);
      if (larga(p.giro3D(e, m))) largos.add(m);
      vistos.add(m);
    };
    const e0 = p.estadoResuelto();
    for (const m of new Set([...(movimientosDe(p) || []), ...Object.keys(HUELLAS[p.id]?.giros || {})])) probar(e0, m);
    // y por el camino de un scramble: los giros que dependen de la forma (Square-1, Super Floppy, Clover con jumbling)
    let e = e0;
    for (const m of p.generarScramble(rngConSemilla(23))) { probar(e, m); e = p.aplicarMovimiento(e, m); }
    const r = p.reorientar3D && p.reorientar3D(e);
    if (r && larga(r.partes)) largos.add('(reorientar)');
    assert.ok(vistos.size >= 3, p.id);
    assert.deepEqual([...largos], []);
  });
}

test('3D: el "/" del Square-1 desde formas en las que antes había que girar (giro + "/")', () => {
  const p = obtenerPuzzle('square1');
  const rng = rngConSemilla(5);
  let e = p.estadoResuelto();
  let cortes = 0;
  for (let i = 0; i < 400; i++) {
    const m = movSquare1(p, e, rng);
    assert.equal(comprobarGiro3D(p, e, m), null, m);
    if (m === '/') cortes++;
    e = p.aplicarMovimiento(e, m);
  }
  assert.ok(cortes > 50);
  assert.throws(() => p.giro3D(p.aplicarMovimiento(p.estadoResuelto(), '(-1,0)'), '/'), /ilegal/);
});

/**
 * Reproduce una secuencia con el reproductor real de la app y una vista falsa que
 * usa la escena real: al empezar y al acabar cada animación, lo que se ve (centros
 * y colores de las pegatinas) debe ser el estado del modelo en ese momento.
 */
async function reproducirYComprobar(p, inicial, movs, { reorientar = false } = {}) {
  const estados = [inicial];
  for (const m of movs) estados.push(p.aplicarMovimiento(estados[estados.length - 1], m));
  const final = reorientar && p.estadoVistaScramble ? p.estadoVistaScramble(estados[movs.length]) : estados[movs.length];
  const estadoEn = (k) => (k === movs.length ? final : estados[k]);
  const escena = crearEscena3D(p.paleta);
  const fallos = [];
  let paso = 0;
  let enCurso = null; // { desde, hasta } del giro animado
  const vista = {
    mostrar: (v) => escena.mostrar(v),
    animar(partes, { desde = 0, hasta = 1 } = {}) {
      escena.giro(partes, desde);
      if (!enCurso) enCurso = { foto0: escena.foto() }; // la primera animación del paso
      escena.giro(partes, hasta);
      enCurso.foto1 = escena.foto();
      return Promise.resolve();
    },
    terminar() {},
  };
  let haciaAtras = false;
  const comprobar = (foto, k, cuando) => {
    const r = compararFotos(foto.centros, foto.colores, p.vista3D(estadoEn(k)));
    if (r && fallos.length < 3) fallos.push(`paso ${k} (${cuando}): ${r}`);
  };
  const rep = crearReproductor({
    total: () => movs.length,
    leer: () => paso,
    fijar: (k) => {
      // la última animación del paso debe acabar donde dice el modelo
      if (enCurso) comprobar(enCurso.foto1, k, 'fin de la animación');
      enCurso = null;
      paso = k;
    },
    estadoEn,
    transicion(k) {
      const antes = estados[k];
      const pasos = [{ antes, partes: p.giro3D(antes, movs[k]) }];
      if (reorientar && k + 1 === movs.length && p.reorientar3D) {
        const r = p.reorientar3D(estados[k + 1]);
        if (r) pasos.push({ antes: estados[k + 1], partes: r.partes });
      }
      return pasos;
    },
    vista: () => vista,
    puzzle: () => p,
    alCambiar: () => escena.mostrar(p.vista3D(estadoEn(paso))),
    ms: () => 1, pausa: () => 0, pausa3D: () => 0,
  });
  escena.mostrar(p.vista3D(estadoEn(0)));
  for (let i = 0; i < movs.length; i++) {
    // al empezar el paso, lo que se ve es el estado del paso actual
    comprobar(escena.foto(), paso, 'antes del paso');
    await rep.adelante();
  }
  comprobar(escena.foto(), paso, 'al final');
  assert.equal(paso, movs.length);
  // y hacia atrás hasta el principio (cada animación empieza donde estaba el paso)
  haciaAtras = true;
  for (let i = 0; i < Math.min(movs.length, 12); i++) {
    const antes = escena.foto();
    let inicio = null;
    const fijar0 = vista.animar;
    vista.animar = (partes, o) => { const r = fijar0(partes, o); if (!inicio) inicio = enCurso.foto0; return r; };
    await rep.atras();
    vista.animar = fijar0;
    if (inicio) comprobar(inicio, paso + 1, 'inicio del paso atrás');
    comprobar(antes, paso + 1, 'antes del paso atrás');
    comprobar(escena.foto(), paso, 'después del paso atrás');
  }
  return fallos;
}

test('3D: saltar al final (⇥) mientras se anima un giro deja el último paso (no lo pisa el giro en curso)', async () => {
  let paso = 0, soltar = null;
  const vista = {
    mostrar() {},
    // la animación no acaba hasta que el test la suelta (como un giro de 3D a medias)
    animar: () => new Promise((r) => { soltar = r; }),
    terminar() { if (soltar) soltar(); },
  };
  const rep = crearReproductor({
    total: () => 10, leer: () => paso, fijar: (k) => { paso = k; }, estadoEn: () => null,
    transicion: () => [{ antes: null, partes: [] }], vista: () => vista, puzzle: () => ({ vista3D: () => null }),
    alCambiar() {}, ms: () => 300, pausa: () => 0, pausa3D: () => 0,
  });
  rep.alternar(); // play: empieza el giro del paso 0 al 1
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(soltar, 'el giro está en curso');
  rep.irA(Infinity); // ⇥ (termina la animación en curso)
  await rep.esperar();
  assert.equal(paso, 10, 'el salto al final no lo deshace el giro que se estaba animando');
  assert.equal(rep.reproduciendo, false);
});

for (const p of PUZZLES) {
  test(`3D ${p.nombre}: reproducción de un scramble y de su solución (adelante y atrás)`, async () => {
    const rng = rngConSemilla(17);
    const scramble = p.generarScramble(rng);
    let f = await reproducirYComprobar(p, p.estadoResuelto(), scramble, { reorientar: true });
    assert.deepEqual(f, [], `${p.id} scramble: ${f.join('; ')}`);
    // solución (los solvers lentos solo con la suite completa)
    const lento = ['5x5', '6x6', '7x7', 'megaminx', '4x4'].includes(p.id);
    if (!p.capacidades.resolver || (lento && !completo)) return;
    p.inicializar();
    const inicial = p.estadoVistaScramble ? p.estadoVistaScramble(p.aplicarSecuencia(p.estadoResuelto(), scramble)) : p.aplicarSecuencia(p.estadoResuelto(), scramble);
    const r = p.resolver(inicial, {});
    assert.ok(r.ok);
    f = await reproducirYComprobar(p, inicial, r.movimientos);
    assert.deepEqual(f, [], `${p.id} solución: ${f.join('; ')}`);
  });
}

test('3D Megaminx: la reorientación final del scramble lleva a la vista previa (orientación de referencia)', () => {
  const p = obtenerPuzzle('megaminx');
  const rng = rngConSemilla(3);
  for (let i = 0; i < (completo ? 200 : 30); i++) {
    const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
    const r = p.reorientar3D(e);
    const ref = p.estadoVistaScramble(e);
    if (!r) { assert.deepEqual(ref, e); continue; }
    assert.deepEqual(r.estado, ref);
    const v = p.vista3D(e);
    const escena = crearEscena3D(p.paleta);
    escena.mostrar(v);
    escena.giro(r.partes, 1);
    const foto = escena.foto();
    assert.equal(compararFotos(foto.centros, foto.colores, p.vista3D(ref)), null);
  }
});

test('3D: orientación de referencia del estado resuelto (colores por dirección de la cara)', () => {
  // color de las pegatinas cuya normal apunta en la dirección d
  const colorHacia = (p, d) => {
    const v = p.vista3D(p.estadoResuelto());
    const cols = new Set();
    v.geometria.pegatinas.forEach((q, k) => { if (q.normal[0] * d[0] + q.normal[1] * d[1] + q.normal[2] * d[2] > 0.999) cols.add(v.colores[k]); });
    return [...cols];
  };
  const nombre = (p, c) => c.map((i) => p.paleta[i].nombre).join('/');
  for (const id of ['2x2', '3x3', '4x4', '5x5', '6x6', '7x7', 'skewb']) {
    const p = obtenerPuzzle(id);
    assert.equal(nombre(p, colorHacia(p, [0, 1, 0])), 'blanco', id + ' arriba');
    assert.equal(nombre(p, colorHacia(p, [0, 0, 1])), 'verde', id + ' delante');
    assert.equal(nombre(p, colorHacia(p, [1, 0, 0])), 'rojo', id + ' derecha');
  }
  const sq = obtenerPuzzle('square1');
  assert.equal(nombre(sq, colorHacia(sq, [0, 1, 0])), 'blanco');
  assert.equal(nombre(sq, colorHacia(sq, [0, -1, 0])), 'amarillo');
  assert.equal(nombre(sq, colorHacia(sq, [0, 0, 1])), 'azul', 'Square-1: azul delante (4d3)');
  // 12c1: la superficie pequeña de la capa del medio, a la izquierda del frente
  const v = sq.vista3D(sq.estadoResuelto());
  const medioFrente = v.geometria.pegatinas.filter((q) => q.capa === 2 && q.normal[2] > 0.99);
  const ancho = (q) => Math.max(...q.puntos.map((x) => x[0])) - Math.min(...q.puntos.map((x) => x[0]));
  const izq = medioFrente.find((q) => q.mitad === 0), der = medioFrente.find((q) => q.mitad === 1);
  assert.ok(ancho(izq) < ancho(der) && Math.max(...izq.puntos.map((x) => x[0])) <= Math.min(...der.puntos.map((x) => x[0])) + 1e-9);
  const pyra = obtenerPuzzle('pyraminx');
  const vp = pyra.vista3D(pyra.estadoResuelto());
  const frente = vp.geometria.pegatinas.map((q, k) => [q, k]).filter(([q]) => q.normal[2] > 0.9);
  assert.equal(nombre(pyra, [...new Set(frente.map(([, k]) => vp.colores[k]))]), 'verde', 'Pyraminx: verde delante');
  const abajo = vp.geometria.pegatinas.map((q, k) => [q, k]).filter(([q]) => q.normal[1] < -0.99);
  assert.equal(nombre(pyra, [...new Set(abajo.map(([, k]) => vp.colores[k]))]), 'amarillo', 'Pyraminx: amarillo abajo');
  // Megaminx: colores verificados; cada cara en su normal (U arriba, F delante)
  const mg = obtenerPuzzle('megaminx');
  const ref = ['blanco', 'verde oscuro', 'rojo', 'azul', 'amarillo', 'morado', 'gris', 'crema', 'rosa', 'verde claro', 'naranja', 'celeste']; // (corregidos el 28/12/2026: wca-otros.md)
  ref.forEach((col, f) => assert.equal(nombre(mg, colorHacia(mg, NORMALES_MEGA[f])), col, `Megaminx cara ${f}`));
  assert.ok(NORMALES_MEGA[IDX_MEGA.U][1] > 0.999 && NORMALES_MEGA[IDX_MEGA.F][2] > 0.8);
});

test('3D: piezas para resaltar (número de piezas y pegatinas de una pieza)', () => {
  const esperado = { '2x2': 8, '3x3': 26, '4x4': 56, '5x5': 98, '6x6': 152, '7x7': 218, pyraminx: 14, skewb: 14, megaminx: 62, square1: 18, fto: 42, '3x3x1': 9, '3x3x2': 18, '2x2x3': 12, '2x2x4': 16, '3x3x4': 34, '3x3x5': 42, superfloppy: 9, 'superfloppy-imitacion': 9, mirror: 26, ghost: 26, fisher: 26, windmill: 26, axis: 26, mastermorphix: 26, pyramorphix: 8,
    // (noche 19) Clover: 24 pétalos + 12 hojas + el plástico de los cortes entre piezas de dentro sin pegatinas
    clover: 37,
    'clover-jumbling': 45, // con las 8 esquinas escondidas
    kilominx: 20, mixup: 26, 'time-machine': 80, 'skewb-2x2': 32, 'puppet-v2': 26,
    // (sesión «Siamese Cubes») 26 + 26 cubitos menos los compartidos, contados una vez, y menos los del bloque que no se
    // ven (el del medio de la barra del Siamese 3; los dos del medio del bloque de 3x2 del Siamese 6)
    siamese3: 48, siamese6: 44 };
  for (const p of PUZZLES) {
    const v = p.vista3D(p.estadoResuelto());
    const piezas = new Set(v.geometria.pegatinas.map((q) => q.pieza));
    assert.equal(piezas.size, esperado[p.id], p.id);
  }
  // FTO: 6 esquinas de 4 pegatinas, 12 aristas de 2 y 24 triángulos de 1
  const fto = obtenerPuzzle('fto').vista3D(obtenerPuzzle('fto').estadoResuelto()).geometria;
  const tamanos = {};
  for (const k of new Set(fto.pegatinas.map((q) => q.pieza))) {
    const n = pegatinasDePiezas(fto, [k]).length;
    tamanos[n] = (tamanos[n] || 0) + 1;
  }
  assert.deepEqual(tamanos, { 1: 24, 2: 12, 4: 6 });
  const p = obtenerPuzzle('3x3');
  const v = p.vista3D(p.estadoResuelto());
  const esquina = v.geometria.pegatinas.find((q) => q.centro.every((x) => x > 0.5)).pieza; // UFR
  const peg = pegatinasDePiezas(v.geometria, [esquina]);
  assert.equal(peg.length, 3);
  const escena = crearEscena3D(p.paleta);
  escena.mostrar(v);
  escena.resaltar(peg, 'transparencia');
  assert.deepEqual(escena.resaltado, { indices: peg, modo: 'transparencia' });
  const b = escena.buffers();
  // los vértices resaltados son los de esas 3 pegatinas (cuerpo + pegatina, 2 triángulos cada uno)
  assert.equal(b.res.reduce((s, x) => s + x, 0), 3 * 2 * 2 * 3);
});

test('3D: tocar una pegatina (rayo) elige la que se ve', () => {
  const p = obtenerPuzzle('3x3');
  const escena = crearEscena3D(p.paleta);
  escena.mostrar(p.vista3D(p.estadoResuelto()));
  const k = escena.elegir([0.1, 0.05, 10], [0, 0, -1]);
  const q = escena.geometria.pegatinas[k];
  assert.deepEqual(q.centro.map((x) => Math.round(x * 3)), [0, 0, 3], 'centro de F');
  assert.equal(escena.elegir([5, 5, 10], [0, 0, -1]), -1, 'fuera del cubo');
  // desde atrás se elige B, no F
  const kb = escena.elegir([0, 0, -10], [0, 0, 1]);
  assert.ok(escena.geometria.pegatinas[kb].normal[2] < -0.99);
  // con una capa a medio girar, el rayo sigue a la pegatina girada
  escena.giro(p.giro3D(p.estadoResuelto(), 'F'), 0.5);
  assert.ok(escena.elegir([0.1, 0.05, 10], [0, 0, -1]) >= 0);
  // Square-1: las pegatinas tienen el índice que entiende el editor
  const sq = obtenerPuzzle('square1');
  const es = crearEscena3D(sq.paleta);
  es.mostrar(sq.vista3D(sq.estadoResuelto()));
  const ks = es.elegir([0.3, 10, 0.3], [0, -1, 0]);
  const editables = new Set(sq.pegatinasEditables());
  assert.ok(editables.has(es.geometria.pegatinas[ks].indice));
});

test('reproductor: pausar y reproducir enseguida no deja dos bucles (un paso por pausa)', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const micro = async () => { for (let i = 0; i < 20; i++) await null; };
  let paso = 0;
  const rep = crearReproductor({ total: () => 50, leer: () => paso, fijar: (k) => { paso = k; }, transicion: () => [], estadoEn: () => null, vista: () => null, puzzle: () => null, alCambiar() {}, ms: () => 420, pausa: () => 550, pausa3D: () => 100 });
  rep.alternar();
  await micro();
  assert.equal(paso, 1);
  for (let i = 0; i < 3; i++) { t.mock.timers.tick(100); rep.alternar(); rep.alternar(); await micro(); }
  assert.ok(rep.reproduciendo);
  const antes = paso;
  for (let i = 0; i < 5; i++) { t.mock.timers.tick(550); await micro(); }
  assert.equal(paso - antes, 5, 'un paso por cada pausa de 550 ms');
  rep.parar();
  t.mock.timers.tick(5000);
  await micro();
  assert.equal(paso - antes, 5, 'en pausa no avanza');
});

test('reproductor: al cambiar la velocidad, la pausa y el giro en marcha siguen desde donde están', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let ahora = 0, velocidad = 0.25, paso = 0;
  t.mock.method(performance, 'now', () => ahora);
  const pasar = async (ms) => { ahora += ms; t.mock.timers.tick(ms); for (let i = 0; i < 20; i++) await null; };
  const opciones = { total: () => 50, leer: () => paso, fijar: (k) => { paso = k; }, transicion: () => [], estadoEn: () => null, vista: () => null, puzzle: () => null, alCambiar() {}, ms: () => 420 / velocidad, pausa: () => 550 / velocidad, pausa3D: () => 100 / velocidad };
  const rep = crearReproductor(opciones);
  rep.alternar();
  await pasar(0);
  assert.equal(paso, 1);
  await pasar(1100); // la mitad de los 2200 ms de ×0,25
  velocidad = 1;
  rep.reajustar();
  await pasar(274);
  assert.equal(paso, 1, 'falta la mitad de la pausa, ahora de 550 ms');
  await pasar(1);
  assert.equal(paso, 2);
  await pasar(549);
  assert.equal(paso, 2);
  await pasar(1);
  assert.equal(paso, 3, 'la siguiente, entera a la nueva velocidad');
  rep.parar();
  // en 3D, el giro en marcha: se avisa a la vista de lo que dura ahora (con nada en marcha, no)
  const duraciones = [];
  let acabar = () => {};
  const vista = { mostrar() {}, terminar() {}, cambiarDuracion: (ms) => duraciones.push(ms), animar: () => new Promise((r) => { acabar = r; }) };
  const rep3D = crearReproductor({ ...opciones, vista: () => vista, puzzle: () => ({ vista3D: () => null }), transicion: () => [{ antes: null, partes: [{}] }] });
  rep3D.reajustar();
  assert.deepEqual(duraciones, []);
  rep3D.adelante();
  await pasar(0);
  velocidad = 0.5;
  rep3D.reajustar();
  assert.deepEqual(duraciones, [840]);
  acabar();
  await pasar(0);
  assert.equal(paso, 4);
});
