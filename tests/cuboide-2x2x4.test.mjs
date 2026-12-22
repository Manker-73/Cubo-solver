// Cuboide 2x2x4: grupo (Schreier–Sims), solver óptimo frente a un BFS independiente sobre los colores, distancias
// lejanas conocidas (BFS completo de las 203.212.800 posiciones, hecho fuera del repositorio), scramble exacto y rechazos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import p from '../src/puzzles/cuboide-2x2x4.js';
import { aplicarPerm } from '../src/core/perm.js';
import { reetiquetar } from '../src/core/simetria.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, CASOS, casosPor, conRelojLento } from './util.mjs';

const alImportar = p.estaInicializado();
const G = p.cuboide.G;

/** posiciones a 0, 1, 2… 20 giros del resuelto (BFS completo, un byte por posición) */
const DIST = [1, 14, 95, 571, 3900, 20553, 93134, 358850, 1109246, 2974164, 6778592, 12807920, 21350864, 30680256, 38587408, 39413408, 29902776, 14745928, 4000992, 376448, 7680];
const TOTAL = 203212800, DIOS = 20;
const MEDIA = DIST.reduce((a, x, d) => a + x * d, 0) / TOTAL; // 13,9875
/** posiciones lejanas del mismo BFS: el scramble mide lo que la distancia */
const LEJANAS = [
  '2U2 D2 F2 D\' 2D R2 2U\' F2 2U U2 F2 2U\' U\' F2 R2 2U\' U2 R2', // 18
  '2U\' F2 2U U R2 U 2D F2 D\' 2U\' R2 2U F2 2U U\' F2 2U\' U\'', // 18
  '2U F2 2U\' D R2 2U U\' F2 2U\' R2 2D D\' F2 2D U F2 2D\' D\' F2', // 19
  '2D\' U F2 2D\' D F2 2D2 U\' R2 2U U F2 2D2 D\' R2 2U\' U2 F2 2U\'', // 19
  '2U U2 F2 U\' 2D\' R2 D 2U2 F2 2U U2 R2 2D2 D\' F2 2U\' U R2 2U U\'', // 20
  '2D D\' F2 2U\' U R2 2U2 U2 F2 2D D\' R2 2U2 U2 F2 2U\' U\' R2 2D D\'', // 20
];

/** todos los giros de una capa, también los que el solver no usa (L2 y B2) */
const CAPAS = Object.keys(G.movimientos).filter((m) => G.movimientos[m].j !== null);
const rotar = (e, k) => aplicarPerm(e, G.geo.rotaciones[k]);
const rotarAzar = (e, _i, rng) => rotar(e, entero(rng, 8));
const clave = (e) => e.join('');

/** Resuelve, aplica la solución giro a giro (todos, giros de capa legales) y devuelve su longitud. */
function resolverYAplicar(e, op) {
  const r = p.resolver(e, op);
  assert.ok(r.ok, (r.errores || []).join(' | '));
  let x = e;
  for (const m of r.movimientos) { assert.ok(G.busqueda.includes(m), m); x = p.aplicarMovimiento(x, m); }
  assert.ok(p.estaResuelto(x), `no resuelve: ${r.movimientos.join(' ')}`);
  return r.movimientos.length;
}

/** BFS sobre los colores desde unos estados: clave → distancia, hasta `radio`; `parar(clave, d)` lo corta. */
function bola(inicio, radio, parar = null) {
  const perms = CAPAS.map((m) => G.movimientos[m].perm);
  const dist = new Map(inicio.map((e) => [clave(e), 0]));
  let frontera = inicio;
  if (parar && inicio.some((e) => parar(clave(e), 0))) return dist;
  for (let d = 1; d <= radio; d++) {
    const sig = [];
    for (const e of frontera) for (const P of perms) {
      const f = aplicarPerm(e, P), k = clave(f);
      if (dist.has(k)) continue;
      dist.set(k, d);
      sig.push(f);
      if (parar && parar(k, d)) return dist;
    }
    frontera = sig;
  }
  return dist;
}
const RADIO = casosPor(6, 5);
let cercanas = null;
/** distancia de los estados a RADIO giros o menos de alguna de las 8 orientaciones del resuelto */
const obtenerCercanas = () => (cercanas ||= bola(G.geo.rotaciones.map((_, k) => rotar(p.estadoResuelto(), k)), RADIO));

test('2x2x4: importar el puzzle no construye tablas; giros y rotaciones', () => {
  assert.equal(alImportar, false);
  assert.deepEqual([p.id, p.nombre, G.n, G.piezas.length], ['2x2x4', '2x2x4', 40, 16]);
  assert.deepEqual([...G.busqueda].sort(), ['R2', 'F2', ...['U', '2U', '2D', 'D'].flatMap((m) => [m, m + "'", m + '2'])].sort());
  assert.deepEqual(CAPAS.filter((m) => !G.busqueda.includes(m)).sort(), ['B2', 'L2']);
  assert.equal(G.geo.rotaciones.length, 8);
  assert.equal(G.canonico("R'"), 'R2'); // los lados, solo 180°
});

test('2x2x4: grupo 8!·8!, sin restricciones, con las 8 rotaciones dentro: 7!·8! posiciones', () => {
  const Gr = p.cuboide.grupo();
  assert.equal(Gr.orden, 40320n * 40320n);
  assert.equal(Gr.orden, Gr.previsto);
  assert.equal(Gr.restricciones.length, 0);
  assert.equal(Gr.iguales.length, 0);
  assert.equal(Gr.rotEnG.length, 8);
  assert.equal(Gr.posiciones(), 5040n * 40320n);
  assert.equal(Gr.posiciones(), BigInt(TOTAL));
  assert.equal(DIST.reduce((a, x) => a + x, 0), TOTAL);
});

test('2x2x4: la tabla reproduce las posiciones a cada distancia (BFS completo y BFS de colores)', { timeout: 1200000 }, () => {
  const d = p.cuboide.solver().distribucion();
  assert.equal(d.length, 14);
  assert.deepEqual(d, DIST.slice(0, d.length));
  // BFS independiente (colores, con L2 y B2): cada posición sale en sus 8 orientaciones
  const cuenta = new Array(RADIO + 1).fill(0);
  for (const x of obtenerCercanas().values()) cuenta[x]++;
  assert.deepEqual(cuenta, DIST.slice(0, RADIO + 1).map((x) => 8 * x));
});

test('2x2x4: solución óptima en los estados cercanos (todos hasta 3 giros y una muestra) = BFS de colores', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(221);
  const lejos = casosPor(200, 1000);
  let n = 0;
  for (const [k, d] of obtenerCercanas()) {
    if (d > 3 && entero(rng, lejos) !== 0) continue;
    assert.equal(resolverYAplicar([...k].map(Number)), d, k);
    n++;
  }
  assert.ok(n > 8 * (1 + 14 + 95 + 571));
});

test('2x2x4: solución óptima a media distancia = encuentro de dos BFS de colores', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(222);
  const cerca = obtenerCercanas();
  let lejanos = 0;
  for (let i = 0; i < casosPor(20, 8); i++) {
    let e = rotarAzar(p.estadoResuelto(), 0, rng);
    for (let k = 0; k < 7 + (i % 4); k++) e = p.aplicarMovimiento(e, CAPAS[entero(rng, CAPAS.length)]);
    // primer radio k alrededor del estado que toca la bola del resuelto: la distancia es la menor suma en ese radio
    let mejor = Infinity;
    bola([e], RADIO, (c, d) => { if (cerca.has(c)) mejor = Math.min(mejor, d + cerca.get(c)); return mejor <= d + 1; });
    assert.ok(mejor <= 2 * RADIO, `caso ${i}`);
    assert.equal(resolverYAplicar(e), mejor, `caso ${i}`);
    if (mejor > RADIO) lejanos++;
  }
  assert.ok(lejanos > 0);
});

test('2x2x4: posiciones a 18, 19 y 20 giros (el número de Dios), en cualquier orientación e invertidas', () => {
  for (const texto of LEJANAS) {
    const s = p.parsear(texto);
    assert.ok(s.length >= 18);
    const e = p.aplicarSecuencia(p.estadoResuelto(), s);
    for (let k = 0; k < 8; k++) assert.equal(resolverYAplicar(rotar(e, k)), s.length, `${texto} (${k})`);
    const inversa = p.aplicarSecuencia(p.estadoResuelto(), s.slice().reverse().map(p.invertirMovimiento));
    assert.equal(resolverYAplicar(inversa), s.length, `inversa de ${texto}`);
  }
});

test('2x2x4: la longitud no cambia al rotar el puzzle, al cambiar los colores por una rotación ni al invertir el estado', () => {
  const rng = rngConSemilla(223), Gr = p.cuboide.grupo(), S = p.cuboide.solver();
  for (let i = 0; i < casosPor(300, 60); i++) {
    const img = S.imgAleatoria(rng), e = Gr.coloresDe(img);
    const largo = resolverYAplicar(e);
    for (let k = 0; k < 8; k++) assert.equal(resolverYAplicar(rotar(e, k)), largo, `caso ${i}, rotación ${k}`);
    for (const sg of p.cuboide.sigmas) assert.equal(resolverYAplicar(reetiquetar(e, sg)), largo, `caso ${i}, colores`);
    const inv = new Int16Array(img.length);
    img.forEach((x, q) => { inv[x] = q; });
    assert.equal(resolverYAplicar(Gr.coloresDe(inv)), largo, `caso ${i}, inverso`);
    // un giro cualquiera cambia la distancia en 1 como mucho
    for (const m of CAPAS) assert.ok(Math.abs(resolverYAplicar(p.aplicarMovimiento(e, m)) - largo) <= 1, `caso ${i}, ${m}`);
  }
});

test('2x2x4: scrambles válidos y sin redundancias', { timeout: 1200000 }, () => {
  guardarResultado('cuboide-2x2x4', probarScrambles(p, 224));
});

test('2x2x4: el solver resuelve el 100 % (puzzle reorientado al azar), con la longitud del scramble óptimo', { timeout: 1200000 }, () => {
  const r = probarSolver(p, { semilla: 225, transformar: rotarAzar });
  assert.ok(r.longitudMaxSolucion <= DIOS);
  const rng = rngConSemilla(226);
  for (let i = 0; i < CASOS; i++) {
    const s = p.generarScramble(rng);
    const e = rotarAzar(p.aplicarSecuencia(p.estadoResuelto(), s), i, rng);
    assert.equal(resolverYAplicar(e), s.length, `caso ${i}`);
  }
  guardarResultado('cuboide-2x2x4', r);
});

test('2x2x4: scramble exacto (el estado elegido) y longitudes como las de la distribución exacta', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(227), N = casosPor(5000, 1000);
  const cuenta = new Array(DIOS + 1).fill(0);
  for (let i = 0; i < N; i++) {
    const { movimientos, estado } = p.cuboide.scrambleDetallado(rng);
    const e = p.aplicarSecuencia(p.estadoResuelto(), movimientos);
    // (salvo cómo se sujeta: los colores cambiados según una rotación)
    assert.ok(p.cuboide.sigmas.some((sg) => reetiquetar(e, sg).every((x, k) => x === estado[k])), `caso ${i}`);
    cuenta[movimientos.length]++;
  }
  const media = cuenta.reduce((a, x, d) => a + x * d, 0) / N;
  const tv = cuenta.reduce((a, x, d) => a + Math.abs(x / N - DIST[d] / TOTAL), 0) / 2;
  guardarResultado('cuboide-2x2x4', { scrambleExacto: `${N}/${N}`, mediaScramble: +media.toFixed(3), mediaExacta: +MEDIA.toFixed(4), distanciaTV: +tv.toFixed(4) });
  assert.ok(Math.abs(media - MEDIA) < 0.3, `media ${media} frente a ${MEDIA}`);
  assert.ok(tv < 0.08, `distancia de variación total ${tv}`);
});

test('2x2x4: ya resuelto (en las 8 orientaciones) no necesita giros', () => {
  for (let k = 0; k < 8; k++) assert.equal(resolverYAplicar(rotar(p.estadoResuelto(), k)), 0);
});

test('2x2x4: presupuesto en nodos (null si se agota), misma entrada = misma salida, sin mirar el reloj', () => {
  const S = p.cuboide.solver(), an = (t) => p.cuboide.analizar(p.aplicarSecuencia(p.estadoResuelto(), p.parsear(t)));
  const lejana = an(LEJANAS[4]).img;
  const libre = S.resolverImg(lejana);
  assert.equal(libre.movimientos.length, 20);
  assert.equal(S.resolverImg(lejana, { nodosMax: 100 }), null);
  assert.equal(S.resolverImg(lejana, { nodosMax: libre.nodos - 1 }), null);
  assert.deepEqual(S.resolverImg(lejana, { nodosMax: libre.nodos }), libre);
  assert.deepEqual(conRelojLento(() => S.resolverImg(lejana)), libre);
  // con el estado en la tabla no hay búsqueda: 14 posiciones por giro como mucho
  const cerca = S.resolverImg(an("U R2 2D F2 D'").img);
  assert.ok(cerca.movimientos.length === 5 && cerca.nodos <= 1 + 14 * 5, String(cerca.nodos));
  // por la interfaz, sin presupuesto suficiente se dice que no hay solución (no se da una a medias)
  assert.equal(p.resolver(p.aplicarSecuencia(p.estadoResuelto(), p.parsear(LEJANAS[4])), { nodosMax: 100 }).ok, false);
});

// ---------- Validador ----------
const pieza = (nombre) => { const j = G.piezas.findIndex((x) => x.nombre === nombre); assert.ok(j >= 0, nombre); return j; };
const pegs = (nombre) => G.piezas[pieza(nombre)].pegatinas;
/** pone en el sitio de cada pegatina de `a` el color de la siguiente de la lista */
const ciclo = (e, l) => { const r = e.slice(); l.forEach((x, k) => { r[l[(k + 1) % l.length]] = e[x]; }); return r; };
/** intercambia dos piezas de verdad: cada una en el hueco de la otra, como la dejan los giros */
function intercambiar(e, a, b) {
  const Gr = p.cuboide.grupo(), ja = pieza(a), jb = pieza(b), r = e.slice();
  for (const [j, h] of [[ja, jb], [jb, ja]]) Gr.colocaciones[j].get(h)[0].forEach((pos, k) => { r[pos] = Gr.coloresPieza[j][k]; });
  return r;
}

test('2x2x4: rechazos (recuento, pieza inexistente, repetida, gemela, girada, especular), también con el puzzle girado', () => {
  const res = p.estadoResuelto();
  assert.equal(p.validar(res.slice(1)).valido, false);
  const vacia = res.slice(); vacia[3] = -1;
  debeRechazar(p, vacia, 'sin pintar');
  const otro = res.slice(); otro[0] = (otro[0] + 1) % 6;
  debeRechazar(p, otro, 'debería haber');
  const esq = pegs('UFR'), fr = pegs('FR (capa 2)'), br = pegs('BR (capa 2)'), fl = pegs('FL (capa 2)');
  // girar o voltear una pieza en su sitio la sacaría de la forma: ningún giro lo hace
  debeRechazar(p, ciclo(res, esq), 'girada');
  debeRechazar(p, ciclo(ciclo(res, esq), esq), 'girada');
  debeRechazar(p, ciclo(res, [esq[1], esq[2]]), 'especular');
  debeRechazar(p, ciclo(res, fr), 'como si fueran la misma');
  debeRechazar(p, ciclo(res, [br[0], fl[0]]), 'aparece 3 veces y tiene que haber 2'); // BR → verde-rojo
  debeRechazar(p, ciclo(res, [fr[0], br[1]]), 'no existe'); // FR → rojo-rojo
  for (let k = 0; k < 8; k++) {
    debeRechazar(p, rotar(ciclo(res, esq), k), 'girada');
    debeRechazar(p, rotar(ciclo(res, fr), k), 'como si fueran la misma');
  }
});

test('2x2x4: posiciones que parecen imposibles y no lo son (dos piezas intercambiadas)', () => {
  const res = p.estadoResuelto();
  const casos = [
    intercambiar(res, 'UFR', 'UBR'), intercambiar(res, 'UFR', 'DFR'),
    intercambiar(res, 'FR (capa 2)', 'BR (capa 2)'), intercambiar(res, 'FR (capa 2)', 'FR (capa 3)'),
  ];
  // las dos aristas verde-rojo con los colores al revés: son la una en el sitio de la otra
  assert.deepEqual(casos[3], ciclo(ciclo(res, pegs('FR (capa 2)')), pegs('FR (capa 3)')));
  casos.forEach((e, i) => {
    assert.ok(p.validar(e).valido, `caso ${i}`);
    assert.ok(resolverYAplicar(e) > 0, `caso ${i}`);
  });
});
