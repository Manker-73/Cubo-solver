// Base común de los cuboides grandes (sesión «cuboides 2x2x4, 3x3x4 y 3x3x5»): piezas con los mismos colores en
// `identificar` (emparejamiento, piezas que no se distinguen nunca y su elección), restricciones que se ven y
// piezas del solver por fases (coordenadas y tablas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearCuboide } from '../src/puzzles/cuboide.js';
import { orbitasFases, crearCoordenada, crearTablaPoda, disposicionDe } from '../src/puzzles/cuboide-fases.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { debeRechazar } from './util.mjs';

const P = { '2x2x4': crearCuboide(2, 2, 4), '3x3x4': crearCuboide(3, 3, 4), '3x3x5': crearCuboide(3, 3, 5) };
const pieza = (p, nombre) => { const j = p.cuboide.G.piezas.findIndex((x) => x.nombre === nombre); assert.ok(j >= 0, nombre); return j; };
/** Estado con las piezas a y b intercambiadas, cada una con una colocación posible en el hueco de la otra. */
function intercambiar(p, e, a, b) {
  const Gr = p.cuboide.grupo();
  const ja = pieza(p, a), jb = pieza(p, b), r = e.slice();
  for (const [j, h] of [[ja, jb], [jb, ja]]) Gr.colocaciones[j].get(h)[0].forEach((pos, k) => { r[pos] = Gr.coloresPieza[j][k]; });
  return r;
}

test('cuboides grandes: orden del grupo, restricciones y posiciones a la vista', () => {
  const fac = (n) => (n < 2n ? 1n : n * fac(n - 1n));
  const f8 = fac(8n);
  const esperado = {
    '2x2x4': { orden: f8 ** 2n, posiciones: 203212800n, iguales: 0, restricciones: 0, visibles: 0 },
    '3x3x4': { orden: f8 ** 4n / 2n, posiciones: 41295442083840000n, iguales: 4, restricciones: 1, visibles: 0 }, // Jaap: cube334.htm
    '3x3x5': { orden: (f8 ** 4n * 24n) / 4n, posiciones: (f8 ** 4n * 24n) / 32n, iguales: 4, restricciones: 2, visibles: 1 },
  };
  for (const [id, x] of Object.entries(esperado)) {
    const Gr = P[id].cuboide.grupo();
    assert.equal(Gr.orden, x.orden, id);
    assert.equal(Gr.orden, Gr.previsto, id);
    assert.equal(Gr.posiciones(), x.posiciones, id);
    assert.equal(Gr.iguales.length, x.iguales, id);
    assert.equal(Gr.restricciones.length, x.restricciones, id);
    assert.equal(Gr.restriccionesVisibles.length, x.visibles, id);
  }
});

test('cuboides grandes: identificar reconstruye un estado del grupo con los mismos colores (piezas iguales incluidas)', () => {
  const rng = rngConSemilla(41);
  for (const [id, p] of Object.entries(P)) {
    const Gr = p.cuboide.grupo();
    let elegidas = 0;
    for (let i = 0; i < 60; i++) {
      const img = Gr.cadena.aleatorio(rng);
      const colores = Gr.coloresDe(img);
      const r = Gr.identificar(colores);
      assert.deepEqual(r.errores, [], id);
      assert.deepEqual(Gr.coloresDe(r.img), colores, id);
      assert.ok(Gr.cadena.contiene(r.img), `${id}: la elección de piezas iguales no está en el grupo`);
      if (r.img.some((x, k) => x !== img[k])) elegidas++;
      // sujetado de otra forma
      const R = p.cuboide.G.geo.rotaciones[entero(rng, 8)];
      assert.ok(p.validar(R.map((k) => colores[k])).valido, id);
    }
    assert.equal(elegidas > 0, Gr.iguales.length > 0, id); // (solo cambian las piezas que no se distinguen)
  }
});

test('cuboides grandes: dos centros iguales intercambiados no se ven; dos piezas distintas, según las paridades', () => {
  for (const id of ['3x3x4', '3x3x5']) {
    const p = P[id], e = p.estadoResuelto();
    const [j, k] = p.cuboide.grupo().iguales[0].map((x) => p.cuboide.G.piezas[x].nombre);
    assert.deepEqual(intercambiar(p, e, j, k), e, id);
  }
  const c4 = P['3x3x4'], c5 = P['3x3x5'], c2 = P['2x2x4'];
  // 2x2x4 y 3x3x4: cualquier intercambio de dos piezas es posible (en el 3x3x4 lo compensan dos centros iguales)
  for (const [p, a, b] of [[c2, 'UFR', 'UBR'], [c2, 'FR (capa 2)', 'BR (capa 2)'], [c2, 'FR (capa 2)', 'FR (capa 3)'], [c4, 'UFR', 'UBR'], [c4, 'UF', 'UR'], [c4, 'FR (capa 2)', 'BR (capa 2)'], [c4, 'F (capa 2)', 'R (capa 2)']]) {
    assert.ok(p.validar(intercambiar(p, p.estadoResuelto(), a, b)).valido, `${p.id}: ${a} ${b}`);
  }
  // 3x3x5: esquinas, aristas de las tapas y aristas del medio van ligadas; aristas laterales y centros, libres
  for (const [a, b] of [['UFR', 'UBR'], ['UF', 'UR'], ['FR (capa 3)', 'BR (capa 3)']]) debeRechazar(c5, intercambiar(c5, c5.estadoResuelto(), a, b), 'Paridad imposible');
  for (const [a, b] of [['FR (capa 2)', 'BR (capa 2)'], ['F (capa 2)', 'R (capa 2)']]) assert.ok(c5.validar(intercambiar(c5, c5.estadoResuelto(), a, b)).valido, a);
  assert.ok(c5.validar(intercambiar(c5, intercambiar(c5, c5.estadoResuelto(), 'UFR', 'UBR'), 'UF', 'UR')).valido);
});

test('cuboides grandes: rechazos con piezas de los mismos colores (gemela, repetida) y piezas giradas', () => {
  for (const p of Object.values(P)) {
    const G = p.cuboide.G, e = p.estadoResuelto();
    // una arista lateral con los colores al revés = la otra de los mismos colores: están las dos puestas como si fueran una
    const ar = G.piezas[pieza(p, 'FR (capa 2)')].pegatinas;
    const r = e.slice(); [r[ar[0]], r[ar[1]]] = [e[ar[1]], e[ar[0]]];
    debeRechazar(p, r, 'como si fueran la misma');
    // las dos al revés: cada una es la otra (intercambiadas)
    const ar2 = G.piezas[pieza(p, `FR (capa ${G.c - 1})`)].pegatinas;
    const r2 = r.slice(); [r2[ar2[0]], r2[ar2[1]]] = [e[ar2[1]], e[ar2[0]]];
    assert.ok(p.validar(r2).valido, p.id);
    // tres aristas de los mismos colores (el recuento de colores cuadra: la que falta le da su color a otra)
    const br = G.piezas[pieza(p, 'BR (capa 2)')].pegatinas, fl = G.piezas[pieza(p, 'FL (capa 2)')].pegatinas;
    const r3 = e.slice(); [r3[br[0]], r3[fl[0]]] = [e[fl[0]], e[br[0]]]; // BR -> verde-rojo, FL -> azul-naranja
    debeRechazar(p, r3, `y tiene que haber ${G.c === 5 ? 3 : 2}`); // (en el 3x3x5, también la del medio)
    const esq = G.piezas[pieza(p, 'UFR')].pegatinas;
    const g = e.slice(); esq.forEach((x, k) => { g[esq[(k + 1) % 3]] = e[x]; });
    debeRechazar(p, g, 'girada');
    // una arista lateral en el sitio de una esquina no existe
    assert.equal(p.validar(e.slice(1)).valido, false);
  }
});

test('cuboides por fases: coordenadas y tablas coherentes con los giros', () => {
  const p = P['3x3x4'], G = p.cuboide.G, Gr = p.cuboide.grupo();
  const movs = G.busqueda, nM = movs.length;
  const O = orbitasFases(G, Gr, movs);
  assert.deepEqual(O.map((o) => o.clase), ['esquina', 'arista de las tapas', 'arista lateral', 'centro lateral']);
  const medias = movs.map((_, i) => i).filter((i) => G.movimientos[movs[i]].vueltas === 2);
  // clases por la derecha de H: 8!/96 esquinas, C(8,4) aristas de las tapas
  const C = O.map((o) => crearCoordenada(o, movs.map((_, i) => i), medias.map((m) => o.mov[m])));
  assert.deepEqual([C[0].tam, C[1].tam, C[2].tam], [420, 70, 420]);
  const rng = rngConSemilla(43);
  for (let i = 0; i < 50; i++) {
    const g = Gr.cadena.aleatorio(rng), m = entero(rng, nM), h = Gr.producto(g, Gr.imgs[movs[m]]);
    O.forEach((o, k) => {
      const a = C[k].codificar(disposicionDe(G, o, g)), b = C[k].codificar(disposicionDe(G, o, h));
      assert.equal(C[k].tabla[a * nM + m], b);
    });
  }
  // distancia exacta: 0 solo en el objetivo y cada estado tiene un vecino una unidad más cerca
  const T = crearTablaPoda(C, [0, 1], nM);
  assert.equal(T.alcanzables, 420 * 70);
  for (let x = 0; x < T.prof.length; x++) {
    const a = Math.floor(x / 70), b = x % 70;
    let min = Infinity;
    for (let m = 0; m < nM; m++) min = Math.min(min, T.prof[C[0].tabla[a * nM + m] * 70 + C[1].tabla[b * nM + m]]);
    if (x === 0) assert.equal(T.prof[0], 0); else assert.equal(min, T.prof[x] - 1);
  }
});
