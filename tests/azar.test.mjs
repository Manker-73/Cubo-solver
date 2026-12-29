// Reparto de los scrambles de estado aleatorio: que un estado sea válido no dice que salgan todos por igual (un 2x2 con
// las esquinas siempre bien orientadas pasaba todos los tests). Aquí se cuenta qué pieza cae en cada hueco, y cómo, y se
// compara con lo que daría un elemento uniforme del grupo (χ²). Las semillas son fijas: nunca falla al azar.
//
// Lo esperado no sale del generador que se prueba: la órbita de un hueco (a qué sitios pueden ir sus pegatinas, a la
// vez) se recorre con los giros del puzzle, y en un estado uniforme todos los elementos de la órbita son igual de
// probables. Los puzzles de solver rápido se prueban con sus scrambles; en los demás, con el estado que sortea el
// scramble (miles, sin resolverlos), y aparte se comprueba que el scramble deja exactamente ese estado.
// El reparto del Square-1, del Super Floppy, del 3x3x1, del 3x3x4 y del 3x3x5, en sus ficheros (χ² sobre su espacio de estados).
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { test } from './trozos.mjs';
import { casosPor } from './util.mjs';
import { aplicarPerm } from '../src/core/perm.js';
import { rngConSemilla, barajar, entero, elegir } from '../src/core/rng.js';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { piezasAleatorias as piezasFTO } from '../src/puzzles/fto-solver.js';

const HUELLAS = JSON.parse(fs.readFileSync(new URL('./huellas.json', import.meta.url), 'utf8'));
const SEMILLA = 20261223;
const N = casosPor(12000, 4000, 'CASOS_AZAR');
/** Desviaciones típicas que se admiten (con semillas fijas solo cuenta al escribir el test: p ≈ 3·10⁻⁷). */
const Z = 5;

/**
 * χ² de unas cuentas frente a sus probabilidades, en desviaciones típicas (Wilson–Hilferty). Infinito si ha salido algo
 * que no puede salir. @param {Map<string, number>} cuentas @param {Map<string, number>} pesos (sin normalizar)
 */
function desviacion(cuentas, pesos) {
  let n = 0, total = 0, chi = 0;
  for (const x of cuentas.values()) n += x;
  for (const x of pesos.values()) total += x;
  for (const k of cuentas.keys()) if (!pesos.has(k)) return Infinity;
  for (const [k, w] of pesos) { const esp = n * w / total; chi += ((cuentas.get(k) || 0) - esp) ** 2 / esp; }
  const g = pesos.size - 1;
  return (Math.cbrt(chi / g) - (1 - 2 / (9 * g))) / Math.sqrt(2 / (9 * g));
}
const contar = (valores) => { const m = new Map(); for (const v of valores) m.set(v, (m.get(v) || 0) + 1); return m; };
const uniforme = (n) => new Map(Array.from({ length: n }, (_, i) => [String(i), 1]));

/**
 * Reparto de unos estados de pegatinas (colores). Devuelve la peor desviación y dónde.
 * @param {any} p @param {number[][]} estados
 */
function peorHueco(p, estados) {
  const resuelto = p.estadoResuelto();
  const nada = resuelto.map((_, i) => i);
  // lo que hace cada giro: de dónde viene la pegatina que queda en cada sitio
  const giros = Object.keys(HUELLAS[p.id].giros).filter((g) => !/^[xyz]['2]*$/.test(g)).map((g) => p.aplicarMovimiento(nada, g));
  /** probabilidad de cada combinación de colores en unos sitios (null si no se mueven o la órbita es demasiado grande) */
  const esperado = (sitios) => {
    const vistos = new Map([[sitios.join(), sitios]]);
    for (const t of vistos.values()) {
      if (estados.length / vistos.size < 5) return null; // (muy pocos casos por casilla para un χ²)
      for (const g of giros) { const u = t.map((i) => g[i]), k = u.join(); if (!vistos.has(k)) vistos.set(k, u); }
    }
    const pesos = contar([...vistos.values()].map((t) => t.map((i) => resuelto[i]).join()));
    return pesos.size > 1 ? pesos : null;
  };
  const huecos = new Map();
  p.vista3D(resuelto).geometria.pegatinas.forEach((q) => { if (q.indice != null) huecos.set(q.pieza, [...(huecos.get(q.pieza) || []), q.indice]); });
  const lista = [...huecos.values()].map((h) => [...new Set(h)]);
  let peor = { z: -Infinity, que: '' }, probados = 0;
  const probar = (sitios, que) => {
    const pesos = esperado(sitios);
    if (!pesos) return;
    probados++;
    const z = desviacion(contar(estados.map((e) => sitios.map((i) => e[i]).join())), pesos);
    if (z > peor.z) peor = { z, que };
  };
  lista.forEach((h, k) => {
    probar(h, `hueco ${[...huecos.keys()][k]}`);
    // y con el siguiente, a la vez: dos piezas que van siempre juntas no se ven mirando los huecos de uno en uno
    if (k + 1 < lista.length) probar([h[0], lista[k + 1][0]], `huecos ${[...huecos.keys()][k]} y ${[...huecos.keys()][k + 1]}`);
  });
  assert.ok(probados >= lista.length / 2, `${p.id}: huecos probados`);
  // un generador que repite pocos estados
  const distintos = new Set(estados.map((e) => e.join())).size;
  return { ...peor, probados, distintos };
}

/** distintos: qué parte de los estados tiene que salir una sola vez (los puzzles pequeños repiten alguno). */
function comprobarEstados(p, estados, distintos = 0.98) {
  const r = peorHueco(p, estados);
  console.log(`  [azar] ${p.id}: ${estados.length} estados, ${r.probados} repartos, el peor a ${r.z.toFixed(1)} desviaciones (${r.que}); ${r.distintos} distintos`);
  assert.ok(r.z < Z, `${p.id}: reparto sesgado en ${r.que} (${r.z.toFixed(1)} desviaciones)`);
  assert.ok(r.distintos > estados.length * distintos, `${p.id}: solo ${r.distintos} estados distintos`);
}
const generar = (n, f) => { const rng = rngConSemilla(SEMILLA); return Array.from({ length: n }, () => f(rng)); };
/** El estado que deja un scramble. */
const mezclar = (p, rng) => p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
/** Con la misma semilla, el scramble deja el estado sorteado (así vale probar solo el sorteo). */
function scrambleDejaElSorteado(p, sortear, casos) {
  for (let i = 0; i < casos; i++) assert.deepEqual(mezclar(p, rngConSemilla(SEMILLA + i)), sortear(rngConSemilla(SEMILLA + i)), `${p.id}: el scramble ${i} no deja el estado sorteado`);
}

test('azar: barajar da las 24 permutaciones de 4 cosas por igual, y entero, cada número', () => {
  const rng = rngConSemilla(SEMILLA);
  const pesos = new Map();
  for (const a of [0, 1, 2, 3]) for (const b of [0, 1, 2, 3]) for (const c of [0, 1, 2, 3]) if (a !== b && a !== c && b !== c) pesos.set([a, b, c, 6 - a - b - c].join(), 1);
  assert.equal(pesos.size, 24);
  const z = desviacion(contar(Array.from({ length: 24000 }, () => barajar(rng, [0, 1, 2, 3]).join())), pesos);
  assert.ok(z < Z, `barajar: ${z}`);
  for (const n of [2, 3, 12, 720]) {
    const y = desviacion(contar(Array.from({ length: 100 * n }, () => String(entero(rng, n)))), uniforme(n));
    assert.ok(y < Z, `entero(${n}): ${y}`);
  }
});

for (const [id, nombre] of [['2x2', '2x2'], ['pyraminx', 'Pyraminx'], ['skewb', 'Skewb'], ['3x3x2', '3x3x2'], ['2x2x3', '2x2x3'], ['2x2x4', '2x2x4']]) {
  test(`azar: ${nombre}, reparto de los scrambles`, { timeout: 3600000 }, async () => {
    const p = await cargarPuzzle(id);
    p.inicializar();
    // 3x3x2 y 2x2x4: hay rotaciones del puzzle entero que también son una secuencia de giros, y el scramble deja el estado
    // sorteado sujeto de una de esas formas, la que le viene mejor al solver. Cómo se sujeta no es parte del azar: se sortea.
    const rot = p.cuboide ? p.cuboide.grupo().rotEnG : [];
    const sujetar = rngConSemilla(SEMILLA + 1);
    comprobarEstados(p, generar(N, (rng) => { const e = mezclar(p, rng); return rot.length > 1 ? aplicarPerm(e, elegir(sujetar, rot)) : e; }), p.cuboide ? 0.95 : 0.98);
  });
}

test('azar: 3x3, reparto de los scrambles', { timeout: 3600000 }, async () => {
  const p = await cargarPuzzle('3x3');
  p.inicializar();
  comprobarEstados(p, generar(N, p.estadoAleatorio));
  scrambleDejaElSorteado(p, p.estadoAleatorio, 20);
});

test('azar: FTO, reparto de los scrambles', async () => {
  // (que el scramble deja ese estado, en fto.test.mjs)
  const p = await cargarPuzzle('fto');
  comprobarEstados(p, generar(N, (rng) => p.pegatinasDe(piezasFTO(rng))));
});

test('azar: Kilominx y Clover, reparto de los scrambles', { timeout: 3600000 }, async () => {
  const k = await cargarPuzzle('kilominx'), c = await cargarPuzzle('clover');
  const deK = (rng) => k.kilominx.expandir(k.kilominx.piezasAleatorias(rng));
  const deC = (rng) => { const x = c.clover.reducidoAleatorio(rng); return c.clover.expandir(x.c, x.f); };
  for (const [p, sortear, propio] of [[k, deK, k.kilominx], [c, deC, c.clover]]) {
    p.inicializar();
    comprobarEstados(p, generar(N, sortear));
    for (let i = 0; i < 3; i++) assert.deepEqual(propio.scrambleDetallado(rngConSemilla(i)).estado, sortear(rngConSemilla(i)), p.id);
  }
});

test('azar: Mixup Cube, reparto de los scrambles', { timeout: 3600000 }, async () => {
  // (que el scramble deja ese estado, en mixup.test.mjs)
  const p = await cargarPuzzle('mixup');
  comprobarEstados(p, generar(N, p.estadoAleatorio));
});

test('azar: Time Machine, reparto de los scrambles', { timeout: 3600000 }, async () => {
  // (que el scramble deja ese estado, en time-machine.test.mjs)
  const p = await cargarPuzzle('time-machine');
  // la DBL no se mueve en el scramble, y con D, L y B sí: cómo se sujeta no es parte del azar, y se sortea aparte
  const sujetar = rngConSemilla(SEMILLA + 1);
  comprobarEstados(p, generar(N, (rng) => aplicarPerm(p.estadoAleatorio(rng), elegir(sujetar, p.timeMachine.rotaciones))));
});

test('azar: Skewb 2x2 (SuperZ), reparto de los scrambles', { timeout: 3600000 }, async () => {
  // (que el scramble deja ese estado, en skewb-2x2.test.mjs)
  const p = await cargarPuzzle('skewb-2x2');
  // la DBL no se mueve en el scramble: cómo se sujeta no es parte del azar, y se sortea aparte
  const sujetar = rngConSemilla(SEMILLA + 1);
  comprobarEstados(p, generar(N, (rng) => aplicarPerm(p.estadoAleatorio(rng), elegir(sujetar, p.geo.rotaciones))));
});

test('azar: Puppet Cube V2, reparto de los scrambles', { timeout: 3600000 }, async () => {
  // (que el scramble deja ese estado, en puppet-v2.test.mjs) No se llega a todas las posturas de las esquinas, así que lo esperado se
  // cuenta en todas las formas a las que sí; las aristas y los centros, por igual
  const p = await cargarPuzzle('puppet-v2');
  const { N_FORMAS, desdeMarco, distanciaForma } = await import('../src/puzzles/puppet-solver.js');
  const { ARISTAS, CENTROS, ESQUINAS } = await import('../src/puzzles/puppet-geo.js');
  const nada = ARISTAS.map((_, i) => i * 2), formas = [];
  for (let f = 0; f < N_FORMAS; f++) if (distanciaForma(f) >= 0) formas.push(f);
  const en = (sitios) => (e) => sitios.map((i) => e[i]).join();
  const estados = generar(N, p.estadoAleatorio), base = formas.map((f) => desdeMarco(f, nada, 0));
  for (const h of ESQUINAS.slice(1)) assert.ok(desviacion(contar(estados.map(en(h))), contar(base.map(en(h)))) < Z, `esquina ${h}`);
  const lejos = (e) => p.puppet.distancia(e);
  assert.ok(desviacion(contar(estados.map(lejos).filter((d) => d >= 9 && d <= 18)), contar(formas.map(distanciaForma).filter((d) => d >= 9 && d <= 18))) < Z, 'distancia de la forma');
  for (const h of ARISTAS) assert.ok(desviacion(contar(estados.map(en(h))), new Map(ARISTAS.flatMap(([a, b]) => [[`${Math.floor(a / 9)},${Math.floor(b / 9)}`, 1], [`${Math.floor(b / 9)},${Math.floor(a / 9)}`, 1]]))) < Z, `arista ${h}`);
  const centros = contar(estados.map(en(CENTROS)));
  assert.equal(centros.size, 24);
  assert.ok(desviacion(centros, new Map([...centros.keys()].map((k) => [k, 1]))) < Z, 'centros');
});

for (const id of ['siamese3', 'siamese6']) {
  test(`azar: Siamese (${id}), reparto de los scrambles`, { timeout: 3600000 }, async () => {
    const p = await cargarPuzzle(id), S = p.siames, base = p.estadoResuelto();
    p.inicializar();
    const cadena = S.solver().cadenaG, solo = S.colores54(base, 0);
    /** colores de cada cubo (el B, visto como A) con un elemento al azar de su grupo */
    const sortear = (rng) => [0, 1].map(() => { const g = cadena.aleatorio(rng), c = new Array(54); solo.forEach((x, i) => { c[g[i]] = x; }); return c; });
    const cubos = (e) => [S.colores54(e, 0), S.comoA(S.colores54(e, 1))];
    for (let i = 0; i < 3; i++) assert.deepEqual(cubos(mezclar(p, rngConSemilla(SEMILLA + i))), sortear(rngConSemilla(SEMILLA + i)), `${id}: el scramble ${i} no deja el estado sorteado`);
    // los dos cubos del sorteo, en las pegatinas del puzzle (al B, sus colores: lo contrario de comoA)
    const soloB = S.colores54(base, 1), colorB = new Map(solo.map((c, k) => [c, soloB[S.rho[k]]]));
    comprobarEstados(p, generar(N, (rng) => {
      const e = base.slice(), [a, b] = sortear(rng);
      a.forEach((c, k) => { if (S.mapa[0][k] >= 0) e[S.mapa[0][k]] = c; });
      b.forEach((c, k) => { if (S.mapa[1][S.rho[k]] >= 0) e[S.mapa[1][S.rho[k]]] = colorB.get(c); });
      return e;
    }));
  });
}

for (const id of ['mirror', 'fisher', 'windmill', 'axis', 'mastermorphix', 'pyramorphix']) {
  test(`azar: ${id} (Shape Mods), reparto de los scrambles`, { timeout: 3600000 }, async () => {
    const p = await cargarPuzzle(id), S = p.shapeMod;
    p.inicializar();
    assert.deepEqual(S.scrambleDetallado(rngConSemilla(SEMILLA)).estado, S.estadoAleatorio(rngConSemilla(SEMILLA)), 'el scramble sale del estado sorteado');
    const estados = generar(N, S.estadoAleatorio);
    let peor = -Infinity, que = '', probados = 0;
    const probar = (nombre, valores, pesos) => { probados++; const z = desviacion(contar(valores), pesos); if (z > peor) { peor = z; que = nombre; } };
    const pares = (n) => { const m = new Map(); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b) m.set(`${a},${b}`, 1); return m; };
    for (const [perm, ori, n, giros] of S.dos ? [['cp', 'co', 8, 3]] : [['cp', 'co', 8, 3], ['ep', 'eo', 12, 2]]) for (let i = 0; i < n; i++) {
      probar(`${perm}[${i}]`, estados.map((e) => String(e[perm][i])), uniforme(n));
      // (los giros que no se ven no se sortean: en el tetraedro de 2x2, los de las piezas de un solo color)
      const seVe = S.dos ? estados.filter((e) => !S.invisible[e[perm][i]]) : estados;
      probar(`${ori}[${i}]`, seVe.map((e) => String(e[ori][i])), uniforme(giros));
      probar(`${perm}[${i}] y el siguiente`, estados.map((e) => `${e[perm][i]},${e[perm][(i + 1) % n]}`), pares(n));
    }
    if (!S.dos) S.periodos.forEach((k, i) => { if (k > 1) probar(`ct[${i}]`, estados.map((e) => String(e.ct[i])), uniforme(k)); });
    console.log(`  [azar] ${id}: ${probados} repartos, el peor a ${peor.toFixed(1)} desviaciones (${que})`);
    assert.ok(peor < Z, `${id}: reparto sesgado en ${que} (${peor.toFixed(1)} desviaciones)`);
  });
}

test('azar: el test detecta scrambles sesgados', async () => {
  const p = await cargarPuzzle('3x3');
  const z = (sortear) => peorHueco(p, generar(2000, sortear)).z;
  // bien: por debajo del tope
  assert.ok(z(p.estadoAleatorio) < Z);
  // sin salir de <U, R2, F2, L2, B2, D>: esquinas y aristas siempre bien orientadas
  assert.ok(z((rng) => { let e = p.estadoResuelto(); for (let i = 0; i < 60; i++) e = p.aplicarMovimiento(e, ['U', 'D', 'R2', 'L2', 'F2', 'B2'][entero(rng, 6)]); return e; }) > 20, 'orientaciones fijas');
  // pocos giros al azar
  assert.ok(z((rng) => { let e = p.estadoResuelto(); for (let i = 0; i < 8; i++) e = p.aplicarMovimiento(e, 'UDRLFB'[entero(rng, 6)]); return e; }) > 20, 'pocos giros');
});
