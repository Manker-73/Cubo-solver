// Cuboide 3x3x5 (la versión que no cambia de forma): grupo frente a la cifra calculada, restricción que se ve y la
// que no, solver de dos fases (cada solución se aplica giro a giro, con el puzzle sujetado de cualquier forma),
// scramble exacto, presupuesto en nodos y rechazos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import p335, { crearSolver335 } from '../src/puzzles/cuboide-3x3x5.js';
import { crearCadena } from '../src/core/schreier.js';
import { aplicarPerm } from '../src/core/perm.js';
import { reetiquetar } from '../src/core/simetria.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { probarScrambles, debeRechazar, guardarResultado, casosPor } from './util.mjs';

const { G } = p335.cuboide;
const LEGALES = new Set(['R2', 'L2', 'F2', 'B2', ...['U', '2U', '2D', 'D'].flatMap((m) => [m, m + "'", m + '2'])]);
/** presupuesto pequeño para los tests en los que da igual lo larga que sea la solución */
const CORTO = { nodosMax: 100_000 };

/** Resuelve y aplica la solución giro a giro: cada giro es legal y el final está resuelto. Devuelve la solución. */
function resolverComprobado(e, op, texto = '') {
  const r = p335.resolver(e, op);
  assert.ok(r.ok, `${texto}: rechazado: ${(r.errores || []).join(' | ')}`);
  let x = e;
  for (const m of r.movimientos) {
    assert.ok(LEGALES.has(m), `${texto}: giro no legal ${m}`);
    x = p335.aplicarMovimiento(x, m);
  }
  assert.ok(p335.estaResuelto(x), `${texto}: la solución no resuelve: ${r.movimientos.join(' ')}`);
  assert.equal(p335.buscarRedundancia(r.movimientos), null, texto);
  return r.movimientos;
}
const uniforme = (rng) => { const Gr = p335.cuboide.grupo(); return Gr.coloresDe(Gr.cadena.aleatorio(rng)); };
const rotado = (e, rng) => aplicarPerm(e, G.geo.rotaciones[entero(rng, G.geo.rotaciones.length)]);
const pieza = (nombre) => { const j = G.piezas.findIndex((x) => x.nombre === nombre); assert.ok(j >= 0, nombre); return j; };
const deClase = (clase) => G.piezas.map((x, j) => (x.clase === clase ? j : -1)).filter((j) => j >= 0);
const parejas = (l) => l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b]));
/** Colores con las piezas de los huecos a y b (en casa) intercambiadas, cada una bien orientada en su hueco nuevo. */
function intercambiar(e, a, b) {
  const Gr = p335.cuboide.grupo(), r = e.slice();
  for (const [j, h] of [[a, b], [b, a]]) Gr.colocaciones[j].get(h)[0].forEach((pos, k) => { r[pos] = Gr.coloresPieza[j][k]; });
  return r;
}
const CLASES = { E: deClase('esquina'), T: deClase('arista de las tapas'), M: deClase('arista del medio'), L: deClase('arista lateral'), C: deClase('centro lateral') };

test('3x3x5: giros y grupo (Schreier–Sims) = cifra calculada; dos restricciones y solo una se ve', () => {
  assert.equal(p335.id, '3x3x5');
  assert.deepEqual(new Set(G.busqueda), LEGALES);
  for (const m of ["R'", "F'", "M'", 'E']) if (G.canonico(m)) assert.equal(G.movimientos[G.canonico(m)].vueltas, 2, m); // laterales: nunca 90°
  assert.deepEqual(Object.values(CLASES).map((l) => l.length), [8, 8, 4, 8, 8]);
  const Gr = p335.cuboide.grupo();
  assert.equal(Gr.orden, 15857449760194560000n); // 8!⁴·4!/4
  assert.equal(Gr.orden, 40320n ** 4n * 24n / 4n);
  assert.equal(Gr.posiciones(), 1982181220024320000n); // 8!⁴·4!/(2·2⁴)
  const clases = (r) => r.rasgos.map((x) => { assert.equal(x.tipo, 'paridad'); return G.piezas[Gr.orbitas[x.orbita].piezas[0]].clase; }).sort();
  assert.equal(Gr.restricciones.length, 2);
  assert.deepEqual(Gr.restriccionesVisibles.map(clases), [['arista de las tapas', 'arista del medio', 'esquina']]);
  // la que no se ve: aristas laterales + centros laterales + aristas del medio, par en todo el grupo
  const k = (clase) => Gr.rasgosDef.findIndex((x) => G.piezas[Gr.orbitas[x.orbita].piezas[0]].clase === clase);
  const ks = ['arista lateral', 'centro lateral', 'arista del medio'].map(k);
  for (const g of Gr.gens) assert.equal(ks.reduce((s, i) => s + Gr.rasgos(g)[i], 0) % 2, 0);
  guardarResultado('cuboide-3x3x5', { grupo: String(Gr.orden), posiciones: String(Gr.posiciones()) });
});

test('3x3x5: tabla de la fase 1 = distancias exactas (reducida por simetría y usada para las dos parejas de capas)', () => {
  const D = p335.cuboide.solver().datos();
  const { aE, aT, aL, aC, nE, nT, p1, sE, sT, familia, aRep } = D;
  assert.deepEqual(D.c2.map((c) => c.tam), [96, 576, 96, 36, 24]);
  assert.deepEqual([nE, nT], [420, 70]);
  assert.ok(D.bytes < 20e6);
  assert.ok(p1.every((x) => x >= 0), 'hay clases sin alcanzar');
  const nM = G.busqueda.length;
  const h = (e, l, t) => { const s = aRep[e]; return p1[(familia[e] * nE + sE[l * 16 + s]) * nT + sT[t * 16 + s]]; };
  const rng = rngConSemilla(330);
  // 0 solo en el objetivo, y cada clase está a una unidad más que su vecina más cercana: es la distancia exacta
  // (también leída para aristas laterales, esquinas y centros laterales con los giros de las capas 2 y 4)
  assert.equal(h(0, 0, 0), 0);
  for (let i = 0; i < 20000; i++) {
    const e = entero(rng, nE), l = entero(rng, nE), t = entero(rng, nT);
    for (const [te, tl, tt] of [[aE, aL, aT], [aL, aE, aC]]) {
      let min = Infinity;
      for (let m = 0; m < nM; m++) min = Math.min(min, h(te[e * nM + m], tl[l * nM + m], tt[t * nM + m]));
      if (e || l || t) assert.equal(min, h(e, l, t) - 1);
    }
  }
});

test('3x3x5: una fase 1 acabada siempre está en el subgrupo de las medias vueltas', () => {
  const Gr = p335.cuboide.grupo(), S = p335.cuboide.solver();
  const H = crearCadena(G.n);
  for (const m of G.busqueda) if (G.movimientos[m].vueltas === 2) H.incluir(Gr.imgs[m]);
  const enG = Gr.permsIguales.filter((q) => Gr.cadena.contiene(q)).length, enH = Gr.permsIguales.filter((q) => H.contiene(q)).length;
  // recuento: los estados con todas las clases a 0 (|G| entre el número de clases: G contiene a los pares de cada
  // órbita y las alcanza todas) son exactamente H con las elecciones de centros iguales
  assert.equal(H.orden() * BigInt(enG) / BigInt(enH), Gr.orden / (420n * 70n) ** 2n);
  // y en la práctica: las soluciones son una fase 1 que acaba en H y después solo medias vueltas
  const rng = rngConSemilla(331);
  for (let i = 0; i < 15; i++) {
    const img = Gr.cadena.aleatorio(rng);
    const r = S.resolverImg(img, CORTO);
    const g = r.movimientos.slice(0, r.fase1).reduce((x, m) => Gr.producto(x, Gr.imgs[m]), img);
    assert.ok(Gr.permsIguales.some((q) => H.contiene(Gr.producto(q, g))), `caso ${i}`);
    assert.ok(r.movimientos.slice(r.fase1).every((m) => G.movimientos[m].vueltas === 2));
  }
});

test('3x3x5: resuelve estados uniformes con el puzzle sujetado de cualquier forma', { timeout: 1200000 }, () => {
  const N = casosPor(200, 25), rng = rngConSemilla(332);
  p335.inicializar();
  let suma = 0, max = 0, min = Infinity, ms = 0, msMax = 0;
  for (let i = 0; i < N; i++) {
    const e = rotado(uniforme(rng), rng);
    const t = performance.now();
    const sol = resolverComprobado(e, undefined, `caso ${i}`);
    const dt = performance.now() - t;
    suma += sol.length; max = Math.max(max, sol.length); min = Math.min(min, sol.length); ms += dt; msMax = Math.max(msMax, dt);
  }
  guardarResultado('cuboide-3x3x5', { resueltos: `${N}/${N}`, longitudMediaSolucion: +(suma / N).toFixed(2), longitudMinSolucion: min, longitudMaxSolucion: max, msMedioSolucion: +(ms / N).toFixed(1), msMaxSolucion: +msMax.toFixed(1), msTablas: p335.inicializar().ms });
  assert.ok(suma / N < 24, `media ${suma / N}`); // (medida: 22,4; el presupuesto va en nodos: no depende de la máquina)
});

test('3x3x5: scrambles válidos y sin redundancias', { timeout: 1200000 }, () => {
  const r = probarScrambles(p335, 333, casosPor(200, 15));
  guardarResultado('cuboide-3x3x5', r);
});

test('3x3x5: scramble exacto (deja el estado uniforme elegido, salvo cómo se sujeta)', { timeout: 1200000 }, () => {
  const rng = rngConSemilla(334), N = casosPor(100, 15);
  for (let i = 0; i < N; i++) {
    const { movimientos, estado } = p335.cuboide.scrambleDetallado(rng);
    const e = p335.aplicarSecuencia(p335.estadoResuelto(), movimientos);
    assert.ok(p335.cuboide.sigmas.some((sg) => reetiquetar(e, sg).every((x, k) => x === estado[k])), `caso ${i}: no deja el estado elegido`);
  }
});

test('3x3x5: puzzle resuelto, giros sueltos y giros de las capas centrales (3U, M2, S2)', () => {
  const R = p335.estadoResuelto();
  for (const rot of G.geo.rotaciones) assert.deepEqual(resolverComprobado(aplicarPerm(R, rot)), []);
  for (const m of LEGALES) assert.deepEqual(resolverComprobado(p335.aplicarMovimiento(R, m)), [p335.invertirMovimiento(m)]);
  // sin girar la capa central: 3U = las otras cuatro al revés; M2 = R2 L2
  for (const [m, n] of [['3U', 4], ["3U'", 4], ['3U2', 4], ['M2', 2], ['S2', 2]]) assert.equal(resolverComprobado(p335.aplicarMovimiento(R, m), undefined, m).length, n, m);
  // sobre estados mezclados y combinados
  const rng = rngConSemilla(335);
  for (const sec of [['3U'], ["3U'"], ['3U2'], ['M2'], ['S2'], ['3U', 'M2', 'U', '3U', 'S2', "3U'", 'F2', 'M2']]) {
    const e = p335.aplicarSecuencia(uniforme(rng), sec);
    assert.ok(p335.validar(e).valido, sec.join(' '));
    resolverComprobado(e, CORTO, sec.join(' '));
  }
});

test('3x3x5: la paridad que se ve: un intercambio de esquinas, aristas de las tapas o del medio no; dos, sí', () => {
  const R = p335.estadoResuelto();
  for (const k of ['E', 'T', 'M']) for (const [a, b] of parejas(CLASES[k])) debeRechazar(p335, intercambiar(R, a, b), 'Paridad imposible');
  const rng = rngConSemilla(336);
  const una = (k) => { const l = parejas(CLASES[k]); return l[entero(rng, l.length)]; };
  for (let i = 0; i < casosPor(10, 3); i++) for (const [k, q] of [['E', 'T'], ['E', 'M'], ['T', 'M']]) {
    const [a, b] = una(k), [c, d] = una(q);
    resolverComprobado(intercambiar(intercambiar(R, a, b), c, d), CORTO, `${k}${q}`);
  }
  // los tres a la vez: impar, imposible (también sobre un estado mezclado y sujetado de otra forma)
  const tres = [una('E'), una('T'), una('M')].reduce((e, [a, b]) => intercambiar(e, a, b), R);
  debeRechazar(p335, tres, 'Paridad imposible');
  debeRechazar(p335, rotado(p335.aplicarSecuencia(tres, ['U', 'R2', "2D'", 'F2', '3U', '2U']), rng), 'Paridad imposible');
});

test('3x3x5: la paridad que no se ve: un intercambio de aristas laterales o de centros laterales es posible y se resuelve', () => {
  const R = p335.estadoResuelto();
  const rng = rngConSemilla(337);
  for (const k of ['L', 'C']) for (const [a, b] of parejas(CLASES[k])) {
    const e = intercambiar(R, a, b);
    assert.ok(p335.validar(e).valido, `${G.piezas[a].nombre} - ${G.piezas[b].nombre}`);
    if (rng() < casosPor(0.5, 0.15)) resolverComprobado(e, CORTO, `${G.piezas[a].nombre} - ${G.piezas[b].nombre}`);
  }
  // las dos aristas FR «volteadas» en su sitio parecen imposibles: son las dos iguales, intercambiadas
  const e = R.slice();
  for (const h of ['FR (capa 2)', 'FR (capa 4)']) { const [x, y] = G.piezas[pieza(h)].pegatinas; [e[x], e[y]] = [R[y], R[x]]; }
  assert.deepEqual(e, intercambiar(R, pieza('FR (capa 2)'), pieza('FR (capa 4)')));
  resolverComprobado(e, CORTO);
});

test('3x3x5: rechazos de piezas imposibles', () => {
  const R = p335.estadoResuelto();
  const con = (nombre, orden) => { const g = G.piezas[pieza(nombre)].pegatinas, r = R.slice(); orden.forEach((x, k) => { r[g[k]] = R[g[x]]; }); return r; };
  debeRechazar(p335, con('UFR', [1, 2, 0]), 'girada');
  debeRechazar(p335, con('UFR', [2, 0, 1]), 'girada');
  debeRechazar(p335, con('UFR', [0, 2, 1]), 'especular');
  debeRechazar(p335, con('UF', [1, 0]), 'volteada');
  debeRechazar(p335, con('FR (capa 2)', [1, 0]), 'como si fueran la misma');
  const color = R.slice(); color[0] = 1;
  debeRechazar(p335, color, 'debería haber');
  const vacia = R.slice(); vacia[5] = -1;
  debeRechazar(p335, vacia, 'sin pintar');
  debeRechazar(p335, R.slice(1), 'debe tener');
  // la arista del medio volteada (con los mismos colores que las laterales, pero de una sola forma en cada hueco)
  assert.equal(p335.validar(con('FR (capa 3)', [1, 0])).valido, false);
  // dos pegatinas de piezas distintas cambiadas de sitio: piezas que no existen o que se repiten
  const cambio = (a, i, b, k) => { const r = R.slice(), x = G.piezas[pieza(a)].pegatinas[i], y = G.piezas[pieza(b)].pegatinas[k]; [r[x], r[y]] = [R[y], R[x]]; return r; };
  debeRechazar(p335, cambio('UFR', 2, 'UFL', 1), 'no existe'); // (R de una por F de la otra: UFR blanco-verde-verde)
  debeRechazar(p335, cambio('UFR', 1, 'DBL', 1), 'aparece 2 veces');
});

test('3x3x5: el presupuesto va en nodos (determinista, siempre con solución) y avisa del progreso', () => {
  const rng = rngConSemilla(338);
  for (let i = 0; i < casosPor(20, 5); i++) {
    const e = uniforme(rng);
    const largo = [1, 1000, 300_000].map((nodosMax) => {
      const a = resolverComprobado(e, { nodosMax }, `nodosMax ${nodosMax}`);
      assert.deepEqual(resolverComprobado(e, { nodosMax }), a, 'con la misma entrada, la misma salida');
      return a.length;
    });
    assert.ok(largo[2] <= largo[1] && largo[2] <= largo[0], `con más presupuesto, no peor: ${largo}`);
  }
  // un solver nuevo da lo mismo (no depende de lo resuelto antes)
  const Gr = p335.cuboide.grupo(), img = Gr.cadena.aleatorio(rng);
  assert.deepEqual(crearSolver335(G, Gr).resolverImg(img, CORTO), p335.cuboide.solver().resolverImg(img, CORTO));
  const avisos = [];
  const r = p335.resolver(uniforme(rng), { nodosMax: 300_000, alProgreso: (/** @type {number} */ f) => avisos.push(f) });
  assert.ok(r.ok && avisos.length > 5);
  assert.ok(avisos.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= avisos[i - 1])));
});
