// Shape mods con colores (sesión «shape mods con colores»): Fisher Cube, Windmill Cube y Axis Cube.
//  - Geometría: en el resuelto las piezas encajan sin huecos ni solapes y forman el cubo; cada cara del cubo,
//    entera y de su color; tras cualquier secuencia cada pieza conserva su forma. Piezas como las publicadas.
//  - Qué orientaciones se ven (simetría de la forma y los colores de cada pieza), restricciones y tamaño del
//    grupo de estados distinguibles: |G| (Schreier–Sims sobre las marcas) / |estabilizador del aspecto resuelto|.
//  - Validador (un rechazo por restricción demostrada, y lo que NO es restricción porque no se ve), pintar sobre
//    la forma que se ve, scramble de estado aleatorio exacto y solver con el puzzle sujetado de cualquier forma
//    que conserve su forma (cada solución se aplica giro a giro).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { crearCadena } from '../src/core/schreier.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { resolverKociemba, multiplicar, cuboResuelto, MOV_CUBO, NOMBRES_MOV } from '../src/puzzles/kociemba.js';
import { ALGORITMOS_CUARTOS, efectoSecuencia } from '../src/puzzles/shapemod-centros.js';
import { volumen, verticesDe, transformar, mismoPoliedro, NOMBRE_HUECO, TIPO_HUECO } from '../src/puzzles/shapemod-geo.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor } from './util.mjs';

const P = {};
for (const id of ['fisher', 'windmill', 'axis']) P[id] = await cargarPuzzle(id);
const TODOS = Object.values(P);
const N = casosPor(1000, 100);
const COLOR = 'URFDLB'; // paleta del 3x3: blanco, rojo, verde, amarillo, naranja, azul

const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const area = (pts) => {
  let s = [0, 0, 0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s = [s[0] + a[1] * b[2] - a[2] * b[1], s[1] + a[2] * b[0] - a[0] * b[2], s[2] + a[0] * b[1] - a[1] * b[0]];
  }
  return Math.hypot(...s) / 2;
};
/** colores (letras) de la pieza k */
const coloresDe = (G, k) => [...new Set(G.formas[k].caras.filter((f) => f.color != null).map((f) => COLOR[f.color]))].sort().join('');

/** rotaciones del puzzle entero (de las 24 del mecanismo) que dejan el cubo igual: sujetarlo de otra forma */
function rotacionesQueConservan(p) {
  const { G } = p.shapeMod;
  const planos = G.planosCuerpo(0);
  return p.shapeMod.rotaciones.map((R, q) => (planos.every((pl) => {
    const n = [punto(R[0], pl.n), punto(R[1], pl.n), punto(R[2], pl.n)];
    return planos.some((x) => Math.abs(x.d - pl.d) < 1e-9 && Math.hypot(x.n[0] - n[0], x.n[1] - n[1], x.n[2] - n[2]) < 1e-9);
  }) ? q : -1)).filter((q) => q >= 0);
}

// ---------- geometría ----------
test('shape mods con colores: en el resuelto las piezas forman el cubo y cada cara es entera y de su color', () => {
  for (const p of TODOS) {
    const { G } = p.shapeMod;
    const c = G.corte, h = G.semilado;
    const planos = G.planosCuerpo(0);
    let total = 0;
    const areaColor = [0, 0, 0, 0, 0, 0];
    G.formas.forEach((P2, s) => {
      total += volumen(P2);
      const pos = G.posHueco[s];
      for (const v of verticesDe(P2)) {
        // dentro del cubo
        for (const pl of planos) assert.ok(punto(pl.n, v) <= pl.d + 1e-7, `${p.id}: ${NOMBRE_HUECO[s]} se sale del cubo`);
        // en su celda del mecanismo (las celdas no se cortan: sin solapes)
        for (let a = 0; a < 3; a++) {
          if (pos[a] > 0) assert.ok(v[a] >= c - 1e-9); else if (pos[a] < 0) assert.ok(v[a] <= -c + 1e-9); else assert.ok(Math.abs(v[a]) <= c + 1e-9);
        }
      }
      for (const f of P2.caras) {
        if (f.color == null) continue;
        // una cara de color está en el plano de la cara del cubo de ese color
        const pl = planos.find((x) => x.color === f.color);
        assert.ok(Math.hypot(pl.n[0] - f.n[0], pl.n[1] - f.n[1], pl.n[2] - f.n[2]) < 1e-9, `${p.id}: cara de color fuera de su cara`);
        for (const q of f.pts) assert.ok(Math.abs(punto(pl.n, q) - pl.d) < 1e-9);
        areaColor[f.color] += area(f.pts);
      }
    });
    // piezas + núcleo = cubo (sin huecos)
    assert.ok(Math.abs(total + (2 * c) ** 3 - (2 * h) ** 3) < 1e-9, `${p.id}: volumen`);
    // cada cara del cubo, cubierta entera por las pegatinas de su color
    for (let k = 0; k < 6; k++) assert.ok(Math.abs(areaColor[k] - (2 * h) ** 2) < 1e-9, `${p.id}: cara ${COLOR[k]}: ${areaColor[k]}`);
  }
});

test('shape mods con colores: tras cualquier secuencia cada pieza conserva su forma y sus colores', () => {
  const rng = rngConSemilla(8);
  for (const p of TODOS) {
    const { G } = p.shapeMod;
    for (let k = 0; k < 20; k++) {
      let e = p.estadoResuelto();
      for (let i = 0; i < 25; i++) { const l = p.shapeMod.movimientosLegales(e); e = p.aplicarMovimiento(e, l[entero(rng, l.length)]); }
      const caras = p.shapeMod.carasColocadas(e);
      const col = G.colocacion(e);
      for (let s = 0; s < 26; s++) {
        const mias = caras.filter((f) => f.hueco === s);
        const k2 = col[s].pieza;
        const Q = { caras: mias.map((f) => ({ pts: f.puntos, n: f.normal })) };
        assert.ok(Math.abs(volumen(Q) - volumen(G.formas[k2])) < 1e-9, `${p.id}: volumen de ${NOMBRE_HUECO[k2]}`);
        const d = (X) => verticesDe(X).flatMap((a, i, vs) => vs.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]))).sort((x, y) => x - y);
        const a = d(Q), b = d(G.formas[k2]);
        assert.equal(a.length, b.length);
        a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-7));
        // y sus colores: las mismas caras de color (con el mismo área) que en casa
        const ac = (fs) => fs.filter((f) => f.color != null).map((f) => `${f.color}:${area(f.puntos || f.pts).toFixed(6)}`).sort().join();
        assert.equal(ac(mias), ac(G.formas[k2].caras));
      }
    }
  }
});

test('shape mods con colores: las piezas son las publicadas (Axis: jstar0; Fisher y Windmill: ruwix)', () => {
  const resumen = {};
  for (const p of TODOS) {
    const { G } = p.shapeMod;
    const tipos = {};
    for (let k = 0; k < 26; k++) {
      const clave = `${TIPO_HUECO[k]}:${coloresDe(G, k).length}`;
      tipos[clave] = (tipos[clave] || 0) + 1;
    }
    resumen[p.id] = tipos;
  }
  // Axis (jstar0/axis-cube-solver): «two three-colour pyramids on the turning diagonal, six single-colour corner
  // triangles, six single-colour and six two-colour edges, and six two-colour centres»
  assert.deepEqual(resumen.axis, { 'esquina:3': 2, 'esquina:1': 6, 'arista:1': 6, 'arista:2': 6, 'centro:2': 6 });
  const ax = P.axis.shapeMod.G;
  // las pirámides, en la diagonal del giro: blanco-verde-rojo y amarillo-azul-naranja
  assert.deepEqual([0, 6].map((k) => coloresDe(ax, k)), ['FRU', 'BDL']);
  // Fisher (ruwix): esquinas «two-coloured triangular», aristas «three-coloured» (las de arriba y abajo) y las 4 del
  // medio pasan a ser centros de un color; los 4 centros del medio, «two-coloured pieces that look like 3x3 edges»
  assert.deepEqual(resumen.fisher, { 'esquina:2': 8, 'arista:3': 8, 'arista:1': 4, 'centro:1': 2, 'centro:2': 4 });
  // Windmill (ruwix): esquinas y aristas con un color además del blanco (o el amarillo); cada lateral enseña seis
  // piezas: el centro, las aristas de encima y debajo, y una arista y dos esquinas a un lado
  assert.deepEqual(resumen.windmill, { 'esquina:2': 8, 'arista:2': 8, 'arista:1': 4, 'centro:1': 6 });
  const wm = P.windmill.shapeMod.G;
  for (let k = 0; k < 20; k++) if (coloresDe(wm, k).length === 2) assert.match(coloresDe(wm, k), /[UD]/);
  for (const c of [1, 2, 4, 5]) {
    const piezas = wm.formas.filter((F) => F.caras.some((f) => f.color === c)).length;
    assert.equal(piezas, 6, `Windmill: lateral ${COLOR[c]}`);
  }
  guardarResultado('shapemods-colores', { piezasPorTipoYColores: resumen });
});

// ---------- orientaciones que se ven, restricciones y grupo ----------
const N3 = 43252003274489856000n;
test('shape mods con colores: orientaciones que se ven, restricciones y tamaño del grupo (Schreier–Sims)', () => {
  const esperado = {
    // Fisher: U y D son cuadrados girados 45° de un color (simetría de 90°); las aristas del medio, una cara de
    // un color centrada en un lateral (simetría de 180° alrededor de su eje): esas orientaciones no se ven
    fisher: { periodos: [1, 4, 4, 1, 4, 4], invisibles: ['FR', 'FL', 'BL', 'BR', 'U', 'D'] },
    // Windmill: U y D, cuadrados girados atan(1/2) de un color (simetría de 90°); nada más
    windmill: { periodos: [1, 4, 4, 1, 4, 4], invisibles: ['U', 'D'] },
    // Axis: ninguna simetría que conserve los colores (las pirámides tienen la forma simétrica, pero tres colores)
    axis: { periodos: [4, 4, 4, 4, 4, 4], invisibles: [] },
  };
  for (const p of TODOS) {
    const sm = p.shapeMod;
    assert.deepEqual(sm.periodos, esperado[p.id].periodos, p.id);
    assert.deepEqual(NOMBRE_HUECO.filter((_, k) => sm.invisible[k]), esperado[p.id].invisibles, p.id);
    // |G|: el grupo del mecanismo sobre las marcas (pegatinas del 3x3 y 4 marcas de orientación por centro)
    const gens = ['U', 'R', 'F', 'D', 'L', 'B'].map((m) => Int16Array.from(sm.permMov(m)));
    const n = gens[0].length;
    const cadena = crearCadena(n);
    for (const g of gens) cadena.incluir(g);
    const G = cadena.orden();
    assert.equal(G, (N3 * 4096n) / 2n, `${p.id}: el mecanismo es el del supercubo`);
    // estabilizador del aspecto resuelto: lo que solo cambia orientaciones que no se ven, y está en el grupo
    const gensH = [];
    for (let s = 8; s < 20; s++) if (sm.invisible[s]) {
      const g = Int16Array.from({ length: n }, (_, i) => i);
      const a = 24 + 2 * (s - 8);
      [g[a], g[a + 1]] = [a + 1, a];
      gensH.push({ g, orden: 2 });
    }
    for (let f = 0; f < 6; f++) if (sm.periodos[f] < 4) {
      const g = Int16Array.from({ length: n }, (_, i) => i);
      const a = 54 + 4 * f; // 4 marcas por centro
      for (let k = 0; k < 4; k++) g[a + k] = a + ((k + sm.periodos[f]) % 4);
      gensH.push({ g, orden: 4 / sm.periodos[f] });
    }
    let H = [Int16Array.from({ length: n }, (_, i) => i)];
    for (const { g, orden } of gensH) {
      const r = [];
      for (const x of H) { let y = x; for (let k = 0; k < orden; k++) { r.push(y); y = Int16Array.from(y, (v) => g[v]); } }
      H = r;
    }
    const HG = BigInt(H.filter((x) => cadena.contiene(x)).length);
    const distinguibles = G / HG;
    // la fórmula: posiciones × orientaciones que se ven (si hay una pieza de orientación invisible, la suma de esas
    // orientaciones no es restricción) × centros que se ven (con su restricción de paridad solo si todos tienen
    // periodo par)
    const vis = (desde, hasta) => sm.invisible.slice(desde, hasta).filter((x) => !x).length;
    const esq = vis(0, 8) === 8 ? 3n ** 7n : 3n ** BigInt(vis(0, 8));
    const ari = vis(8, 20) === 12 ? 2n ** 11n : 2n ** BigInt(vis(8, 20));
    const cen = sm.periodos.reduce((a, x) => a * BigInt(x), 1n) / (sm.restriccionCentros ? 2n : 1n);
    const formula = 43252003274489856000n / (3n ** 7n * 2n ** 11n) * esq * ari * cen;
    assert.equal(distinguibles, formula, p.id);
    // Axis: el del supercubo (publicado: 88.580.102.706.155.225.088.000); Fisher: 3x3 × 32; Windmill: 3x3 × 256
    assert.equal(distinguibles, N3 * { axis: 2048n, fisher: 32n, windmill: 256n }[p.id], p.id);
    guardarResultado('shapemods-colores', { [p.id]: { periodosCentros: sm.periodos, orientacionInvisible: esperado[p.id].invisibles, grupoMecanismo: G.toString(), seVenResueltos: Number(HG), distinguibles: distinguibles.toString() } });
  }
});

test('shape mods con colores: estados del mecanismo que se ven resueltos', () => {
  const f = P.fisher;
  // dos aristas del medio volteadas y U, D girados: se ve resuelto
  const e = f.clonar(f.estadoResuelto());
  e.eo[8] = 1; e.eo[10] = 1; e.ct = [1, 0, 0, 3, 0, 0];
  assert.ok(f.estaResuelto(e));
  // un centro lateral girado media vuelta: se ve (sus dos colores cambian de lado)
  const e2 = f.clonar(f.estadoResuelto()); e2.ct = [0, 2, 0, 0, 0, 0];
  assert.equal(f.estaResuelto(e2), false);
  // una arista de arriba volteada: se ve
  const e3 = f.clonar(f.estadoResuelto()); e3.eo[0] = 1; e3.eo[8] = 1;
  assert.equal(f.estaResuelto(e3), false);
  const w = P.windmill;
  const e4 = w.clonar(w.estadoResuelto()); e4.ct = [2, 0, 0, 0, 0, 0];
  assert.ok(w.estaResuelto(e4));
  const a = P.axis;
  const e5 = a.clonar(a.estadoResuelto()); e5.ct = [2, 0, 0, 0, 0, 0];
  assert.equal(a.estaResuelto(e5), false);
});

// ---------- validador ----------
/** (pieza, o) que dejan en el hueco s exactamente la forma de la pieza de casa (sin mirar los colores) */
function mismaForma(G, s) {
  const tipo = TIPO_HUECO[s];
  const ks = tipo === 'esquina' ? [0, 1, 2, 3, 4, 5, 6, 7] : Array.from({ length: 12 }, (_, i) => 8 + i);
  const r = [];
  for (const k of ks) for (let o = 0; o < (tipo === 'esquina' ? 3 : 2); o++) if (mismoPoliedro(transformar(G.formas[k], G.rotacionPieza(s, k, o)), G.formas[s])) r.push({ k, o });
  return r;
}
/** intercambios de dos piezas de la misma forma (en el resuelto): [{ s1, s2, o1, o2 }] */
function intercambios(G, desde, hasta) {
  const r = [];
  for (let s1 = desde; s1 < hasta; s1++) for (let s2 = s1 + 1; s2 < hasta; s2++) {
    const a = mismaForma(G, s1).filter((x) => x.k === s2), b = mismaForma(G, s2).filter((x) => x.k === s1);
    for (const x of a) for (const y of b) r.push({ s1, s2, o1: x.o, o2: y.o });
  }
  return r;
}

test('shape mods con colores: un rechazo por restricción demostrada (y lo que no se ve no es restricción)', () => {
  for (const p of TODOS) {
    p.inicializar();
    const sm = p.shapeMod;
    const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rngConSemilla(4)));
    const mod = (f) => { const x = p.clonar(e); f(x); return x; };
    debeRechazar(p, mod((x) => { x.co[0] = (x.co[0] + 1) % 3; }), 'esquina girada');
    debeRechazar(p, mod((x) => { [x.ep[0], x.ep[1]] = [x.ep[1], x.ep[0]]; }), 'intercambiadas');
    // una arista que se ve, volteada sola
    const i = x0(e.ep.findIndex((k) => !sm.invisible[8 + k]));
    const volteada = mod((x) => { x.eo[i] ^= 1; });
    if (p.id === 'fisher') assert.ok(p.validar(volteada).valido, 'Fisher: una arista volteada se compensa con una del medio (no se ve)');
    else debeRechazar(p, volteada, 'arista volteada');
    // un centro lateral a un cuarto de vuelta
    const girado = mod((x) => { x.ct[2] = (x.ct[2] + 1) % 4; });
    if (p.id === 'axis') debeRechazar(p, girado, 'centro girado un cuarto de vuelta');
    else assert.ok(p.validar(girado).valido, `${p.id}: el giro de U o D (que no se ve) lo compensa`);
    // marcas: falta una pieza, una pieza repetida, centros en una disposición imposible
    const m = sm.aMarcas(e);
    const falta = m.slice(); falta[0] = falta[1] = falta[2] = -1;
    debeRechazar(p, falta, 'Faltan 1 pieza');
    const rep = m.slice(); for (let j = 0; j < 3; j++) rep[3 + j] = m[j];
    debeRechazar(p, rep, 'dos veces');
    const cen = m.slice(); [cen[48], cen[53]] = [cen[53], cen[48]];
    debeRechazar(p, cen, 'centros no están en una disposición posible');
    // pintar: una cara de otro color no es ninguna pieza
    const v = p.vista3D(e);
    const k = v.geometria.pegatinas.findIndex((q) => q.indice != null);
    debeRechazar(p, p.pintar(e, v.geometria.pegatinas[k].indice, (v.colores[k] + 1) % 6), 'ninguna pieza con esa forma y esos colores');
  }
});
const x0 = (i) => { assert.ok(i >= 0); return i; };

test('shape mods con colores: pintar sobre la forma que se ve (intercambios de piezas iguales de forma)', () => {
  const res = {};
  for (const p of TODOS) {
    p.inicializar();
    const sm = p.shapeMod;
    const R = p.estadoResuelto();
    // pintar los colores que ya tiene no cambia nada
    const e = p.aplicarSecuencia(R, p.generarScramble(rngConSemilla(6)));
    assert.equal(sm.pintarComo(e, e).pintura, undefined);
    // en el resuelto: dos esquinas de la misma forma intercambiadas (pintando sus colores) y dos aristas
    const esq = intercambios(sm.G, 0, 8), ari = intercambios(sm.G, 8, 20);
    res[p.id] = { intercambiosEsquinas: esq.length, intercambiosAristas: ari.length };
    assert.ok(esq.length && ari.length, p.id);
    const objetivo = (cambios) => {
      const t = p.clonar(R);
      for (const c of cambios) {
        if (c.s1 < 8) { t.cp[c.s1] = c.s2; t.co[c.s1] = c.o1; t.cp[c.s2] = c.s1; t.co[c.s2] = c.o2; } else {
          t.ep[c.s1 - 8] = c.s2 - 8; t.eo[c.s1 - 8] = c.o1; t.ep[c.s2 - 8] = c.s1 - 8; t.eo[c.s2 - 8] = c.o2;
        }
      }
      return t;
    };
    // solo dos esquinas: la paridad de las esquinas ya no es la de las aristas (o una suma de giros imposible)
    const solo = sm.pintarComo(R, objetivo([esq[0]]));
    assert.ok(solo.pintura);
    const v1 = p.validar(solo);
    assert.equal(v1.valido, false);
    assert.match(v1.errores.join(' '), /intercambiadas|girada/);
    // tres esquinas de la misma forma en ciclo (con giros que sumen bien): válido; se reconoce y se resuelve.
    // (Dos esquinas y dos aristas no valen en el Axis: con sus seis centros de periodo 4, la paridad pediría girar un
    // centro un cuarto de vuelta, y eso cambia la forma.)
    let hecho = false;
    for (let s1 = 0; s1 < 8 && !hecho; s1++) for (let s2 = 0; s2 < 8 && !hecho; s2++) for (let s3 = 0; s3 < 8 && !hecho; s3++) {
      if (new Set([s1, s2, s3]).size < 3) continue;
      const o1 = mismaForma(sm.G, s1).filter((x) => x.k === s2), o2 = mismaForma(sm.G, s2).filter((x) => x.k === s3), o3 = mismaForma(sm.G, s3).filter((x) => x.k === s1);
      for (const a of o1) for (const b of o2) for (const c of o3) {
        if (hecho || (a.o + b.o + c.o) % 3) continue;
        const t = p.clonar(R);
        t.cp[s1] = s2; t.co[s1] = a.o; t.cp[s2] = s3; t.co[s2] = b.o; t.cp[s3] = s1; t.co[s3] = c.o;
        const pintado = sm.pintarComo(R, t);
        assert.ok(p.validar(pintado).valido, `${p.id}: ${p.validar(pintado).errores}`);
        assert.deepEqual(sm.normalizar(pintado).estado, sm.normalizar(t).estado);
        assert.equal(p.estaResuelto(pintado), false);
        const r = p.resolver(pintado);
        assert.ok(r.ok);
        assert.ok(p.estaResuelto(p.aplicarSecuencia(pintado, r.movimientos)), `${p.id}: la solución del estado pintado no lo resuelve`);
        res[p.id].cicloPintado = [s1, s2, s3].map((x) => NOMBRE_HUECO[x]).join('→');
        hecho = true;
      }
    }
    assert.ok(hecho, `${p.id}: ningún ciclo de esquinas válido`);
  }
  guardarResultado('shapemods-colores', { pintar: res });
});

// ---------- vistas ----------
test('shape mods con colores: 3D y 2D con los colores de cada cara (y los colores del usuario)', () => {
  for (const p of TODOS) {
    const v = p.vista3D(p.estadoResuelto());
    const { G } = p.shapeMod;
    const planos = G.planosCuerpo(0);
    let conColor = 0;
    v.geometria.pegatinas.forEach((q, k) => {
      if (q.sinPegatina) { assert.equal(q.indice, null); return; }
      conColor++;
      // el color de cada pegatina = el de la cara del cubo hacia la que mira
      const pl = planos.find((x) => Math.hypot(x.n[0] - q.normal[0], x.n[1] - q.normal[1], x.n[2] - q.normal[2]) < 1e-9);
      assert.equal(v.colores[k], pl.color, p.id);
    });
    assert.equal(conColor, p.pegatinasEditables(p.estadoResuelto()).length);
    assert.equal(v.geometria.material, undefined);
    // 2D: una pegatina tocable por cara de color
    const svg = p.renderizar(p.estadoResuelto(), { editable: true, editables: new Set(p.pegatinasEditables(p.estadoResuelto())) });
    assert.ok((svg.match(/class="pegatina"/g) || []).length > 0);
    // colores del usuario: cambian el dibujo
    const otra = p.paleta.map((c, i) => (i === 0 ? { ...c, hex: '#102030' } : c));
    assert.notEqual(p.renderizar(p.estadoResuelto(), { paleta: otra }), p.renderizar(p.estadoResuelto()));
  }
});

// ---------- scramble y solver ----------
test('shape mods con colores: rotaciones que conservan la forma (cómo se puede sujetar)', () => {
  const n = Object.fromEntries(TODOS.map((p) => [p.id, rotacionesQueConservan(p).length]));
  // Fisher: los giros de 90° alrededor de U y las medias vueltas alrededor de los ejes horizontales del mecanismo
  // (D4); Windmill: solo los de 90° alrededor de U (el molinillo tiene sentido de giro); Axis: los de 120° alrededor
  // de la diagonal y las medias vueltas perpendiculares a ella (D3)
  assert.deepEqual(n, { fisher: 8, windmill: 4, axis: 6 });
});

for (const p of TODOS) {
  test(`${p.nombre}: scrambles de estado aleatorio (exactos) y solver con el puzzle sujetado de cualquier forma que conserve la suya`, { timeout: 3600000 }, () => {
    const t0 = performance.now();
    p.inicializar();
    const msTablas = performance.now() - t0;
    const sc = probarScrambles(p, 1, N);
    const rng = rngConSemilla(9);
    const nExactos = Math.min(N, 200);
    for (let i = 0; i < nExactos; i++) {
      const d = p.shapeMod.scrambleDetallado(rng);
      const fin = p.aplicarSecuencia(p.estadoResuelto(), d.movimientos);
      assert.deepEqual(p.shapeMod.normalizar(fin).estado, p.shapeMod.normalizar(d.estado).estado, `scramble ${i} no exacto`);
    }
    const rots = rotacionesQueConservan(p);
    const reorientar = (e, i, r) => p.shapeMod.permutar(p.shapeMod.aMarcas(e), p.shapeMod.permRotacion(rots[entero(r, rots.length)]));
    const sol = probarSolver(p, { semilla: 2, transformar: reorientar, n: N, topes: p.id === 'axis' ? { media: 46, max: 75 } : { media: 38, max: 60 } });
    assert.equal(sol.resueltos, `${N}/${N} (100.0%)`);
    guardarResultado('shapemods-colores', { [p.id + 'Solver']: { ...sc, ...sol, scramblesExactos: nExactos, msTablas: Math.round(msTablas) } });
  });
}

test('Fisher Cube: un giro de F o B se deshace con uno (volteos de las aristas del medio que no se ven)', () => {
  const p = P.fisher;
  p.inicializar();
  for (const [mezcla, solucion] of [['F', "F'"], ['B', "B'"], ["F' B'", 'F B'], ["R' F2 B", "B' F2 R"]]) {
    const e = p.aplicarSecuencia(p.estadoResuelto(), mezcla.split(' '));
    const r = p.resolver(e);
    assert.equal(r.movimientos.length, solucion.split(' ').length, `${mezcla}: ${r.movimientos.join(' ')}`);
    assert.ok(p.estaResuelto(p.aplicarSecuencia(e, r.movimientos)));
  }
});

test('shape mods con colores: casos límite del solver', () => {
  for (const p of TODOS) {
    p.inicializar();
    assert.deepEqual(p.resolver(p.estadoResuelto()).movimientos, []);
    // solo un centro lateral a media vuelta (piezas en su sitio)
    const e = p.clonar(p.estadoResuelto()); e.ct = [0, 0, 2, 0, 0, 0];
    const r = p.resolver(e);
    assert.ok(r.ok && p.estaResuelto(p.aplicarSecuencia(e, r.movimientos)), p.id);
    // un lateral a un cuarto de vuelta (con U o D compensando en Fisher y Windmill)
    const e2 = p.clonar(p.estadoResuelto()); e2.ct = p.id === 'axis' ? [1, 0, 0, 3, 0, 0] : [1, 0, 1, 0, 0, 0];
    const r2 = p.resolver(e2);
    assert.ok(r2.ok && p.estaResuelto(p.aplicarSecuencia(e2, r2.movimientos)), `${p.id}: ${p.formatear(r2.movimientos || [])}`);
  }
});

// ---------- piezas resueltas (o casi) y centros a un cuarto de vuelta ----------
test('kociemba.js: nodosSinSolucion corta la búsqueda si no hay ninguna solución aceptada', () => {
  // un filtro que lo rechaza todo desde un estado a un giro del resuelto; el contador evita que, sin el corte, no acabe
  let llamadas = 0;
  const filtroFase1 = () => { assert.ok(++llamadas < 200_000, 'la búsqueda no se corta'); return false; };
  const cubo = multiplicar(cuboResuelto(), MOV_CUBO[0]);
  assert.equal(resolverKociemba(cubo, { filtroFase1, msMax: Infinity, nodosMax: 10_000, nodosSinSolucion: 50_000 }), null);
  assert.ok(llamadas > 0);
  // con una solución antes del corte, la misma que sin él
  const c = ['R', 'U', "F'", 'L2', 'D', 'B'].reduce((x, m) => multiplicar(x, MOV_CUBO[NOMBRES_MOV.indexOf(m)]), cuboResuelto());
  const op = { objetivo: 0, msMax: Infinity, nodosMax: 100_000 };
  assert.deepEqual(resolverKociemba(c, { ...op, nodosSinSolucion: 50_000 }).movimientos, resolverKociemba(c, op).movimientos);
});

test('shape mods: tabla de centros con cuartos de vuelta (algoritmos puros y todas las combinaciones)', () => {
  for (const a of ALGORITMOS_CUARTOS) assert.deepEqual(efectoSecuencia(a.algoritmo.split(' ')), { delta: a.delta, puro: true }, a.algoritmo);
  for (const p of TODOS) {
    const per = p.shapeMod.periodos;
    const K = p.shapeMod.centros().cuartos();
    let n = 0;
    for (let i = 0; i < 4096; i++) {
      const falta = per.map((_, f) => (i >> (2 * f)) & 3);
      if (falta.some((x, f) => x >= per[f])) continue;
      // imposible solo si los seis centros se ven y la suma de los cuartos de vuelta es impar
      if (p.shapeMod.restriccionCentros && falta.reduce((a, x) => a + x, 0) % 2) { assert.equal(K.coste(falta), Infinity); continue; }
      const s = K.secuencia(falta);
      const ef = efectoSecuencia(s);
      assert.ok(ef.puro && s.length === K.coste(falta));
      assert.deepEqual(ef.delta.map((x, f) => x % per[f]), falta);
      n++;
    }
    assert.equal(n, { axis: 2048, fisher: 256, windmill: 256 }[p.id]);
  }
});

test('shape mods: piezas resueltas (o casi) y centros a un cuarto de vuelta: se resuelven sin buscar sin fin', async () => {
  const DETRAS = ['D', 'U2', 'F2', 'D U2', 'B2 F2', "L2 D'", "U' D2", "L2 U' L2 D2"];
  const res = {};
  for (const p of [...TODOS, await cargarPuzzle('ghost')]) {
    p.inicializar();
    const { periodos, centros } = p.shapeMod;
    const K = centros().cuartos();
    const probar = (e) => {
      assert.ok(p.validar(e).valido);
      const r = p.resolver(e);
      assert.ok(r.ok);
      let x = e;
      for (const m of r.movimientos) x = p.aplicarMovimiento(x, m);
      assert.ok(p.estaResuelto(x), `${p.id} ${e.ct}: ${p.formatear(r.movimientos)}`);
      return r.movimientos.length;
    };
    // sin la forma de cubo (Ghost: capas alineadas), para poder girar cualquier cara
    const con = (ct) => { const e = p.clonar(p.estadoResuelto()); e.ct = ct; if (p.id === 'ghost') e.cubo = false; return e; };
    const extra = p.id === 'ghost' ? 1 : 0; // A'
    // R y F en sentidos opuestos: basta el algoritmo de 14 giros (antes, 33 giros tras ~80 s)
    const RF = [0, 1, 3, 0, 0, 0];
    assert.equal(K.coste(RF), 14);
    assert.equal(probar(con(RF)), 14 + extra);
    // todos los repartos de cuartos de vuelta (Axis: los 31); en los demás, una muestra
    const repartos = [];
    for (let m = 1; m < 64; m++) {
      const ct = periodos.map((q, f) => ((m >> f) & 1 ? (f % 2 ? 1 : 3) : 0));
      if (ct.some((x, f) => x >= periodos[f]) || !p.validar(con(ct)).valido) continue;
      repartos.push(ct);
    }
    assert.equal(repartos.length, periodos[0] === 4 ? 31 : 15);
    const paso = p.id === 'axis' ? 1 : 4;
    const max = Math.max(...repartos.filter((_, i) => i % paso === 0).map((ct) => probar(con(ct))));
    // y con giros de la fase 2 detrás (siempre con R y F, y otro reparto distinto cada vez)
    const maxDetras = Math.max(...DETRAS.flatMap((s, i) => [RF, repartos[(7 * i + 3) % repartos.length]]
      .map((ct) => probar(p.aplicarSecuencia(con(ct), s.split(' '))))));
    res[p.id] = { repartos: Math.ceil(repartos.length / paso), maxGiros: max, maxGirosConGirosDetras: maxDetras };
  }
  guardarResultado('shapemods-colores', { centrosACuartos: res });
});
