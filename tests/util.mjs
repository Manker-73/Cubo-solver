// Utilidades comunes a los tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { rngConSemilla } from '../src/core/rng.js';
import { aplicarPerm } from '../src/core/perm.js';
import { OCULTOS, cargarPuzzle, todosLosPuzzles } from '../src/puzzles/index.js';

export const CASOS = parseInt(process.env.CASOS || '1000', 10);

/**
 * Nivel de la suite (ver README.md, "Tests"):
 *  - 'completo' (npm test, CASOS=1000): los casos de siempre;
 *  - 'rapido' (npm run test:rapido y test:solo, CASOS=100): las mismas comprobaciones con
 *    menos casos en los tests caros;
 *  - 'humo' (npm run test:humo): tests/humo.test.mjs y la prueba de humo de la app.
 */
export const NIVEL = process.env.NIVEL || (CASOS >= 1000 ? 'completo' : 'rapido');
export const COMPLETO = NIVEL === 'completo';

/**
 * Número de casos de un test caro: `completo` en la suite completa y `rapido` en las
 * demás. `variable` (opcional): variable de entorno que lo fija a mano (p. ej. CASOS_NXN).
 */
export function casosPor(completo, rapido, variable = null) {
  if (variable && process.env[variable]) return parseInt(process.env[variable], 10);
  return COMPLETO ? completo : rapido;
}

const DIR_COMPLETO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'resultados');
// Las ejecuciones con menos casos no pisan los resultados de la suite completa (que se
// citan en ESTADO.md): van a un directorio ignorado por git. GUARDAR=1 fuerza lo contrario.
const DIR = COMPLETO || process.env.GUARDAR === '1' ? DIR_COMPLETO : path.join(DIR_COMPLETO, '..', '.resultados-parciales');

/** Todos los puzzles, también los que están ocultos (en pruebas): se prueban como los demás. */
export const todosConOcultos = async () => [...await todosLosPuzzles(), ...await Promise.all(OCULTOS.map((e) => cargarPuzzle(e.id)))];

/** Guarda métricas de un test en tests/resultados/<nombre>.json (para ESTADO.md). */
export function guardarResultado(nombre, datos) {
  fs.mkdirSync(DIR, { recursive: true });
  const f = path.join(DIR, nombre + '.json');
  let previo = {};
  try { previo = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* nuevo */ }
  const todo = { ...previo, ...datos, casos: CASOS, fecha: new Date().toISOString() };
  fs.writeFileSync(f, JSON.stringify(todo, null, 2));
  console.log(`  [${nombre}]`, JSON.stringify(datos));
}

/**
 * Test estándar de scrambles: CASOS scrambles aplicados al puzzle resuelto deben
 * dar estados válidos (si hay validador), sin movimientos redundantes y que se
 * puedan volver a leer desde su texto.
 */
export function probarScrambles(puzzle, semilla = 1, n = CASOS) {
  const rng = rngConSemilla(semilla);
  let suma = 0, min = Infinity, max = 0, resueltos = 0;
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    const s = puzzle.generarScramble(rng);
    const red = puzzle.buscarRedundancia(s);
    assert.equal(red, null, `scramble ${i}: ${red}\n${puzzle.formatear(s)}`);
    const texto = puzzle.formatear(s);
    assert.deepEqual(puzzle.parsear(texto), s, 'el scramble debe poder releerse desde su texto');
    const e = puzzle.aplicarSecuencia(puzzle.estadoResuelto(), s);
    if (puzzle.capacidades.validar) {
      const v = puzzle.validar(e);
      assert.ok(v.valido, `scramble ${i} produce un estado no válido: ${v.errores.join(' | ')}\n${texto}`);
    }
    if (puzzle.estaResuelto(e)) resueltos++;
    suma += s.length; min = Math.min(min, s.length); max = Math.max(max, s.length);
  }
  const ms = (performance.now() - t0) / n;
  assert.ok(resueltos <= n * 0.001 + 1, `demasiados scrambles dejan el puzzle resuelto (${resueltos})`);
  return { scrambles: n, longitudMedia: +(suma / n).toFixed(2), longitudMin: min, longitudMax: max, msPorScramble: +ms.toFixed(2) };
}

/**
 * Test estándar de solver: CASOS estados mezclados (por scramble) deben quedar
 * resueltos al aplicar la solución. `transformar` permite, por ejemplo,
 * reorientar el puzzle entero antes de resolver.
 */
export function probarSolver(puzzle, { semilla = 2, transformar = null, opciones = {}, n = CASOS, topes = null } = {}) {
  const rng = rngConSemilla(semilla);
  const msIni = puzzle.inicializar().ms;
  let suma = 0, max = 0, ok = 0, tiempo = 0, tmax = 0;
  for (let i = 0; i < n; i++) {
    const s = puzzle.generarScramble(rng);
    let e = puzzle.aplicarSecuencia(puzzle.estadoResuelto(), s);
    if (transformar) e = transformar(e, i, rng);
    const t = performance.now();
    const r = puzzle.resolver(e, opciones);
    const dt = performance.now() - t;
    assert.ok(r.ok, `caso ${i}: el solver rechazó un estado válido: ${(r.errores || []).join(' | ')}`);
    const red = puzzle.buscarRedundanciaSolucion(r.movimientos);
    assert.equal(red, null, `caso ${i}: solución con movimientos redundantes: ${red}`);
    const fin = puzzle.aplicarSecuencia(e, r.movimientos);
    assert.ok(puzzle.estaResuelto(fin), `caso ${i}: la solución no resuelve el puzzle\nscramble: ${puzzle.formatear(s)}\nsolución: ${puzzle.formatear(r.movimientos)}`);
    ok++;
    suma += r.movimientos.length; max = Math.max(max, r.movimientos.length);
    tiempo += dt; tmax = Math.max(tmax, dt);
  }
  if (topes) comprobarLongitudes(puzzle.id, suma / n, max, topes);
  return {
    resueltos: `${ok}/${n} (${((100 * ok) / n).toFixed(1)}%)`,
    longitudMediaSolucion: +(suma / n).toFixed(2),
    longitudMaxSolucion: max,
    msMedioSolucion: +(tiempo / n).toFixed(2),
    msMaxSolucion: +tmax.toFixed(1),
    msInicializacion: msIni,
  };
}

/**
 * Las soluciones no se alargan: media y máximo, con margen sobre lo medido. Los topes tienen que valer también con
 * `conRelojLento` (muchos solvers mejoran la solución mientras les queda tiempo); los ficheros de tests/resultados/
 * solo guardan medidas, no los compara nadie.
 * @param {string} que @param {number} media @param {number} max @param {{ media: number, max: number }} topes
 */
export function comprobarLongitudes(que, media, max, topes) {
  assert.ok(media <= topes.media && max <= topes.max, `${que}: soluciones demasiado largas, media ${media.toFixed(2)} (tope ${topes.media}) y máxima ${max} (tope ${topes.max})`);
}

/**
 * Solver óptimo: en todos los estados a `prof` giros o menos del resuelto (BFS sobre las pegatinas, sin contar la
 * orientación), la solución tiene tantos giros como su distancia. Devuelve cuántos estados hay a cada distancia.
 * @param {{ id: string, estadoResuelto(): any, aplicarMovimiento(e: any, m: string): any, resolver(e: any): any }} puzzle
 * @param {string[]} giros @param {ArrayLike<number>[]} rotaciones @param {number} prof
 */
export function probarOptimas(puzzle, giros, rotaciones, prof) {
  const clave = (e) => rotaciones.map((r) => aplicarPerm(e, r).join('')).sort()[0];
  const vistos = new Set([clave(puzzle.estadoResuelto())]);
  const cuentas = [1];
  let capa = [puzzle.estadoResuelto()];
  for (let d = 1; d <= prof; d++) {
    const sig = [];
    for (const e of capa) for (const g of giros) {
      const f = puzzle.aplicarMovimiento(e, g), k = clave(f);
      if (vistos.has(k)) continue;
      vistos.add(k); sig.push(f);
      const r = puzzle.resolver(f);
      assert.ok(r.ok);
      assert.equal(r.movimientos.length, d, `${puzzle.id}: un estado a ${d} giros se resuelve en ${r.movimientos.length}`);
    }
    cuentas.push(sig.length);
    capa = sig;
  }
  return cuentas;
}

/**
 * Estados casi resueltos (los que salen girando el puzzle a mano, pintando o colocando piezas, y que un scramble nunca
 * da): todos los que están a 1 giro del resuelto y `casos` a 2 y a 3 giros al azar (semilla fija). Cada uno se
 * resuelve, la solución se aplica giro a giro y no pasa del máximo para su distancia.
 * @param {any} puzzle
 * @param {{ giros: string[], maximos?: number[], casos?: number, semilla?: number, opciones?: any }} op
 *   maximos: [a 1 giro, a 2, a 3]; por defecto, los mismos giros de la mezcla
 * @returns {number[]} la solución más larga a cada distancia
 */
export function probarCercanos(puzzle, { giros, maximos = [1, 2, 3], casos = 12, semilla = 1, opciones = {} }) {
  const rng = rngConSemilla(semilla);
  const inicio = puzzle.estadoResuelto();
  /** estado tras una secuencia, o null si algún giro está bloqueado en su sitio */
  const tras = (sec) => { try { return puzzle.aplicarSecuencia(inicio, sec); } catch { return null; } };
  const mezclas = [giros.map((g) => [g]).filter(tras), [], []];
  for (const largo of [2, 3]) {
    for (let intento = 0; mezclas[largo - 1].length < casos; intento++) {
      assert.ok(intento < 10000, `${puzzle.id}: no hay mezclas legales de ${largo} giros`);
      const sec = Array.from({ length: largo }, () => giros[Math.floor(rng() * giros.length)]);
      if (tras(sec) && !puzzle.buscarRedundancia(sec)) mezclas[largo - 1].push(sec);
    }
  }
  const largas = [];
  const max = mezclas.map((lista, i) => Math.max(...lista.map((sec) => {
    const e = tras(sec);
    const r = puzzle.resolver(e, opciones);
    const que = `${puzzle.id}: tras ${puzzle.formatear(sec)}`;
    assert.ok(r.ok, `${que}, el solver no lo resuelve: ${(r.errores || []).join(' | ')}`);
    assert.ok(puzzle.estaResuelto(puzzle.aplicarSecuencia(e, r.movimientos)), `${que}, la solución no lo resuelve: ${puzzle.formatear(r.movimientos)}`);
    if (r.movimientos.length > maximos[i]) largas.push(`${que}, ${r.movimientos.length} giros (máximo ${maximos[i]}): ${puzzle.formatear(r.movimientos)}`);
    return r.movimientos.length;
  })));
  assert.equal(largas.length, 0, `${largas.length} soluciones demasiado largas cerca del resuelto (máximos ${max.join(', ')}):\n${largas.slice(0, 12).join('\n')}`);
  return max;
}

/**
 * Ejecuta `fn` (síncrona) con un reloj que avanza 1 ms en cada lectura: los límites en milisegundos pasan a ser
 * presupuestos de trabajo, iguales en cualquier máquina.
 */
export function conRelojDeTrabajo(fn) {
  const pn = performance.now, dn = Date.now;
  let t = 0;
  performance.now = Date.now = () => (t += 1);
  try { return fn(); } finally { performance.now = pn; Date.now = dn; }
}

/** Comprueba que el validador rechaza el estado y que el mensaje contiene `texto`. */
export function debeRechazar(puzzle, estado, texto) {
  const v = puzzle.validar(estado);
  assert.equal(v.valido, false, `debería rechazarse (${texto})`);
  const todo = v.errores.join(' | ');
  assert.ok(todo.toLowerCase().includes(texto.toLowerCase()), `mensaje esperado "${texto}", obtenido: ${todo}`);
  const r = puzzle.resolver(estado);
  assert.equal(r.ok, false, 'el solver también debe rechazarlo');
  return todo;
}

/**
 * Ejecuta `fn` (síncrona) como en una máquina muchísimo más lenta: cada lectura del reloj
 * (performance.now y Date.now) avanza además `saltoMs` ms. Todo presupuesto en milisegundos se
 * agota en cuanto se mira. Sirve para comprobar que el resultado de un test no depende de lo
 * rápida que sea la máquina (sesión de mantenimiento, 27/11/2026; ver DECISIONES.md).
 */
export function conRelojLento(fn, saltoMs = 1000) {
  const pn = performance.now, dn = Date.now;
  let k = 0;
  performance.now = () => pn.call(performance) + saltoMs * ++k;
  Date.now = () => dn() + saltoMs * ++k;
  try { return fn(); } finally { performance.now = pn; Date.now = dn; }
}
