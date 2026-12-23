// 3x3: scrambles de estado aleatorio, validador y algoritmo de dos fases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import p from '../src/puzzles/cubo3.js';
import { geometriaNxN, baseNxN } from '../src/puzzles/nxn.js';
import { piezasCubo } from '../src/puzzles/cubo-comun.js';
import * as K from '../src/puzzles/kociemba.js';
import { crearModeloPiezas } from '../src/core/piezas.js';
import { aplicarPerm } from '../src/core/perm.js';
import { entero, rngConSemilla } from '../src/core/rng.js';
import { CASOS, casosPor, probarScrambles, probarSolver, debeRechazar, guardarResultado, conRelojLento, conRelojDeTrabajo } from './util.mjs';

const geo = geometriaNxN(3);

test('3x3: las tablas de cubies de Kociemba coinciden con el modelo de pegatinas', () => {
  const b = baseNxN(3);
  const { esquinas, aristas } = piezasCubo(3);
  // pegatinas de las piezas en el orden de Kociemba (U1=0 ... B9=53)
  assert.deepEqual(esquinas, [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11], [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]]);
  assert.deepEqual(aristas[0], [5, 10]);
  const m = crearModeloPiezas({ orbitas: [{ nombre: 'e', piezas: esquinas }, { nombre: 'a', piezas: aristas }], movimientos: {}, coloresResuelto: b.estadoResuelto() });
  K.NOMBRES_MOV.forEach((nom, i) => {
    const id = m.identificar(b.aplicarMovimiento(b.estadoResuelto(), nom));
    const c = K.cuboDesdeIdentificacion(id.orbitas);
    const k = K.MOV_CUBO[i];
    assert.deepEqual(c, { cp: k.cp, co: k.co, ep: k.ep, eo: k.eo }, nom);
  });
});

test('3x3: generación de tablas en tiempo de ejecución', () => {
  const t = performance.now();
  p.inicializar();
  const ms = p.inicializar().ms || Math.round(performance.now() - t);
  console.log(`  tablas de Kociemba: ${ms} ms`);
  guardarResultado('3x3', { msTablas: ms });
});

test('3x3: scrambles de estado aleatorio válidos y sin redundancias', () => {
  const r = probarScrambles(p, 31);
  assert.ok(r.longitudMax <= 22);
  guardarResultado('3x3', r);
});

// Sesión de mantenimiento (27/11/2026): el presupuesto del scramble es en nodos, no en ms. En una
// «máquina muchísimo más lenta» (cada lectura del reloj avanza 1 s) salen exactamente los mismos
// scrambles; antes, con 1 s de límite, ahí llegaban a 24 movimientos (y la cota de arriba, ≤ 22,
// dependía de la velocidad).
test('3x3: el scramble no depende de la velocidad de la máquina (reloj de máquina lenta: los mismos)', () => {
  const n = casosPor(100, 30);
  const generar = () => { const rng = rngConSemilla(31); return Array.from({ length: n }, () => p.generarScramble(rng)); };
  const normal = generar();
  assert.deepEqual(conRelojLento(generar), normal);
});

const rotarAzar = (e, i, rng) => {
  let r = e;
  for (let k = entero(rng, 4); k > 0; k--) r = aplicarPerm(r, geo.rot.x);
  for (let k = entero(rng, 4); k > 0; k--) r = aplicarPerm(r, geo.rot.y);
  for (let k = entero(rng, 4); k > 0; k--) r = aplicarPerm(r, geo.rot.z);
  return r;
};

test('3x3: el solver de dos fases resuelve el 100% (cubo reorientado al azar)', () => {
  const r = probarSolver(p, { semilla: 32, transformar: rotarAzar, n: casosPor(CASOS, 50), topes: { media: 23, max: 28 } }); // rápido: ~70 ms por caso
  guardarResultado('3x3', r);
});

test('3x3: el solver sigue mejorando la primera solución (con el mismo trabajo en cualquier máquina)', () => {
  // medido: media 19,9 y máxima 21; quedándose con la primera solución, 21,3 y 25
  const r = conRelojDeTrabajo(() => probarSolver(p, { semilla: 33, n: 40, topes: { media: 20.5, max: 22 } }));
  assert.equal(r.resueltos, '40/40 (100.0%)');
});

test('3x3: cerca del resuelto, la solución óptima (todos los estados a 1 y 2 giros)', () => {
  const G = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((c) => [c, c + '2', c + "'"]);
  const vistos = new Set([p.estadoResuelto().join('')]);
  let capa = [p.estadoResuelto()];
  for (const [d, cuantos] of [[1, 18], [2, 243]]) {
    const sig = [];
    for (const e of capa) for (const g of G) {
      const f = p.aplicarMovimiento(e, g), k = f.join('');
      if (vistos.has(k)) continue;
      vistos.add(k); sig.push(f);
      const r = p.resolver(f);
      assert.equal(r.movimientos.length, d, `a ${d} giros: ${r.movimientos.join(' ')}`);
      assert.ok(p.estaResuelto(p.aplicarSecuencia(f, r.movimientos)));
    }
    assert.equal(sig.length, cuantos); // (cifras publicadas: 18 y 243)
    capa = sig;
  }
});

test('3x3: la búsqueda corta tiene un tope de nodos (en G1 las tablas no podan) y no toca los estados mezclados', () => {
  p.inicializar();
  const { cuboResuelto, multiplicar, MOV_CUBO, NOMBRES_MOV, resolverCortoKociemba } = K;
  const resuelto = cuboResuelto(), rng = rngConSemilla(5);
  const G1 = ['U', 'D', 'U2', 'D2', 'R2', 'L2', 'F2', 'B2'].map((m) => MOV_CUBO[NOMBRES_MOV.indexOf(m)]);
  let c = resuelto;
  for (let i = 0; i < 60; i++) c = multiplicar(c, G1[Math.floor(rng() * G1.length)]);
  assert.equal(resolverCortoKociemba([c]), null);
  assert.equal(resolverCortoKociemba([multiplicar(resuelto, MOV_CUBO[0])], { nodosMax: 0 }), null, 'sin presupuesto, nada');
  assert.deepEqual(resolverCortoKociemba([resuelto]), []);
});

test('3x3: estados imposibles', () => {
  const base = p.aplicarSecuencia(p.estadoResuelto(), p.parsear("R U2 F' L D B2 R' U"));
  const intercambiar = (e, pares) => { const r = e.slice(); for (const [a, b] of pares) [r[a], r[b]] = [e[b], e[a]]; return r; };
  // arista UF volteada
  console.log('  volteada:', debeRechazar(p, intercambiar(base, [[7, 19]]), 'volteada'));
  // aristas UF y UR intercambiadas
  console.log('  intercambio:', debeRechazar(p, intercambiar(base, [[7, 5], [19, 10]]), 'intercambiadas'));
  // esquinas URF y UFL intercambiadas
  debeRechazar(p, intercambiar(base, [[8, 6], [9, 18], [20, 38]]), 'intercambiadas');
  // esquina URF girada
  const g = base.slice(); [g[8], g[9], g[20]] = [base[20], base[8], base[9]];
  console.log('  girada:', debeRechazar(p, g, 'girada'));
  // dos esquinas giradas en el mismo sentido
  const g2 = g.slice(); [g2[6], g2[18], g2[38]] = [g[38], g[6], g[18]];
  debeRechazar(p, g2, 'girada');
  // centros en disposición especular (rojo y naranja cambiados)
  console.log('  centros:', debeRechazar(p, intercambiar(p.estadoResuelto(), [[13, 40]]), 'especular'));
  // centros opuestos mal
  debeRechazar(p, intercambiar(p.estadoResuelto(), [[4, 13]]), 'opuestos');
  // pieza inexistente: arista blanco-amarillo
  const r = p.estadoResuelto(); [r[19], r[28]] = [r[28], r[19]];
  console.log('  inexistente:', debeRechazar(p, r, 'no existe'));
  // conteo
  const c = base.slice(); c[0] = (c[0] + 1) % 6;
  debeRechazar(p, c, 'debería haber 9');
});

test('3x3: superflip (caso difícil, simétrico) y estado resuelto', () => {
  const sf = p.parsear("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2");
  const e = p.aplicarSecuencia(p.estadoResuelto(), sf);
  const r = p.resolver(e, { objetivo: 20, msMax: 3000 });
  assert.ok(r.ok);
  assert.ok(p.estaResuelto(p.aplicarSecuencia(e, r.movimientos)));
  console.log(`  superflip: ${r.movimientos.length} movimientos en ${r.ms.toFixed(0)} ms`);
  const r0 = p.resolver(p.estadoResuelto());
  assert.ok(r0.ok && r0.movimientos.length === 0);
});
