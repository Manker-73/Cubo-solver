// Shape mods con forma de tetraedro (sesión «más shape mods»): Mastermorphix (3x3 por dentro) y Pyramorphix (2x2).
//  - Geometría: las piezas forman el tetraedro, cada cara entera y de su color; las piezas, las publicadas.
//  - Qué se ve: centros y puntas sí, centros de las caras no, y aristas de una misma cara iguales entre sí.
//  - Tamaño del grupo (Schreier–Sims) contra Wikipedia y Jaap; en el Pyramorphix, además, todas las posiciones por
//    número de giros contra la tabla de Jaap (pyramorf.htm).
//  - Validador, pintar, scramble exacto y solver sujetado de cualquier forma, giro a giro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { crearCadena } from '../src/core/schreier.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { redondear } from '../src/puzzles/shapemod-redondeo.js';
import { crearEscena3D } from '../src/app/escena3d.js';
import { volumen, verticesDe, NOMBRE_HUECO, TIPO_HUECO } from '../src/puzzles/shapemod-geo.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor } from './util.mjs';

const M = await cargarPuzzle('mastermorphix'), P = await cargarPuzzle('pyramorphix');
const TODOS = [M, P];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const area = (pts) => {
  let s = [0, 0, 0];
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; s = [s[0] + a[1] * b[2] - a[2] * b[1], s[1] + a[2] * b[0] - a[0] * b[2], s[2] + a[0] * b[1] - a[1] * b[0]]; });
  return Math.hypot(...s) / 2;
};
const colores = (G, k) => [...new Set(G.formas[k].caras.filter((f) => f.color != null).map((f) => f.color))].sort();

test('Mastermorphix y Pyramorphix: colores (en el Pyramorphix, verde y rojo al revés: comprobado por Óscar, 28/12/2026)', () => {
  const nombres = (p) => p.paleta.map((c) => c.nombre);
  assert.deepEqual(nombres(M), ['verde', 'rojo', 'azul', 'amarillo']);
  assert.deepEqual(nombres(P), ['rojo', 'verde', 'azul', 'amarillo']);
});

test('Mastermorphix y Pyramorphix: las piezas forman el tetraedro y cada cara es entera y de su color', () => {
  for (const p of TODOS) {
    const { G } = p.shapeMod;
    const c = G.corte, h = G.semilado, planos = G.planosCuerpo();
    assert.equal(planos.length, 4);
    // regular: las cuatro caras a la misma distancia y con el mismo ángulo entre ellas
    for (const a of planos) for (const b of planos) assert.ok(Math.abs(punto(a.n, b.n) - (a === b ? 1 : -1 / 3)) < 1e-9 && Math.abs(a.d - b.d) < 1e-12);
    let total = (2 * c) ** 3; // el núcleo
    const areas = [0, 0, 0, 0];
    G.formas.forEach((F, s) => {
      if (s >= G.nHuecos) { assert.equal(F.caras.length, 0); return; }
      total += volumen(F);
      for (const v of verticesDe(F)) for (const pl of planos) assert.ok(punto(pl.n, v) <= pl.d + 1e-7, `${p.id}: ${NOMBRE_HUECO[s]} se sale`);
      for (const f of F.caras) if (f.color != null) {
        const pl = planos.find((x) => x.color === f.color);
        for (const q of f.pts) assert.ok(Math.abs(punto(pl.n, q) - pl.d) < 1e-9);
        areas[f.color] += area(f.pts);
      }
    });
    // tetraedro inscrito en el cubo de semilado h: volumen (2h)³/3 y caras equiláteras de lado 2√2·h
    assert.ok(Math.abs(total - (2 * h) ** 3 / 3) < 1e-9, `${p.id}: volumen ${total}`);
    for (const a of areas) assert.ok(Math.abs(a - 2 * Math.sqrt(3) * h * h) < 1e-9, `${p.id}: cara ${a}`);
  }
});

test('Mastermorphix: el dibujo 3D es redondeado y solo cambia el dibujo', () => {
  const { G } = M.shapeMod, planos = G.planosCuerpo(), c = G.corte;
  const { piezas, radio } = redondear(G, G.def.redondeo);
  // sin puntas: el tetraedro plano llega a √3·h
  assert.ok(radio < 0.85 * Math.sqrt(3) * G.semilado, `radio ${radio}`);
  const areaDe = (malla) => { let a = 0; const q = malla.posiciones; for (let i = 0; i < q.length; i += 9) a += area([0, 3, 6].map((o) => [q[i + o], q[i + o + 1], q[i + o + 2]])); return a; };
  G.formas.forEach((F, s) => {
    assert.equal(piezas[s].length, F.caras.length);
    F.caras.forEach((f, j) => {
      const { malla, puntos } = piezas[s][j];
      assert.equal(!!malla, f.color != null);
      if (!malla) assert.ok(puntos.length >= 3 && area(puntos) > 1e-3, `${NOMBRE_HUECO[s]}: cara vacía`);
      const pts = malla ? Array.from({ length: malla.posiciones.length / 3 }, (_, i) => [0, 1, 2].map((k) => malla.posiciones[3 * i + k])) : puntos;
      if (malla) assert.ok(areaDe(malla) > 0.03, `${NOMBRE_HUECO[s]}: pegatina demasiado pequeña`);
      else for (const q of pts) assert.ok(Math.abs(punto(f.n, q) - punto(f.n, F.caras[j].pts[0])) < 1e-9, 'la cara de corte sigue en su plano');
      for (const q of pts) {
        // dentro de su celda y del tetraedro plano: al girar no se mete en otra pieza
        G.posHueco[s].forEach((x, a) => assert.ok(x > 0 ? q[a] >= c - 1e-6 : x < 0 ? q[a] <= -c + 1e-6 : Math.abs(q[a]) <= c + 1e-6, `${NOMBRE_HUECO[s]} se sale de su celda`));
        for (const pl of planos) assert.ok(punto(pl.n, q) <= pl.d + 1e-6);
      }
    });
  });
  // solo el Mastermorphix lleva mallas (en 2D, las caras planas de siempre)
  const conMalla = (p) => p.vista3D(p.estadoResuelto()).geometria.pegatinas.filter((q) => q.malla).length;
  assert.equal(conMalla(M), 40);
  assert.equal(conMalla(P), 0);
});

test('Mastermorphix: en 3D se puede tocar y pintar cada pegatina (resuelto y deformado)', () => {
  const inicio = M.estadoResuelto();
  for (const e of [inicio, M.aplicarSecuencia(inicio, M.generarScramble(rngConSemilla(4)))]) {
    const v = M.vista3D(e), escena = crearEscena3D(M.paleta);
    escena.mostrar(v);
    const vistas = new Set();
    v.geometria.pegatinas.forEach((q, k) => {
      if (!q.malla) return;
      // desde fuera, hacia puntos de la pegatina: alguno tiene que elegirla a ella
      const { posiciones: X, normales: N } = q.malla;
      for (let i = 0; i < X.length; i += 9) {
        const x = [0, 1, 2].map((a) => (X[i + a] + X[i + 3 + a] + X[i + 6 + a]) / 3), n = [N[i], N[i + 1], N[i + 2]];
        if (escena.elegir(x.map((y, a) => y + 6 * n[a]), n.map((y) => -y)) === k) { vistas.add(q.indice); break; }
      }
    });
    assert.equal(vistas.size, 40);
    assert.deepEqual([...vistas].sort((a, b) => a - b), M.pegatinasEditables(e).slice().sort((a, b) => a - b));
    for (const i of vistas) {
      const k = v.geometria.pegatinas.findIndex((q) => q.indice === i);
      assert.equal(M.vista3D(M.pintar(e, i, (v.colores[k] + 1) % 4)).colores[k], (v.colores[k] + 1) % 4);
    }
  }
});

test('Mastermorphix y Pyramorphix: piezas publicadas y qué orientaciones y piezas se distinguen', () => {
  const tipos = (p) => { const r = {}; for (let k = 0; k < p.shapeMod.G.nHuecos; k++) { const c = `${TIPO_HUECO[k]}:${colores(p.shapeMod.G, k).length}`; r[c] = (r[c] || 0) + 1; } return r; };
  // Wikipedia: 4 puntas, 4 centros de cara, 6 piezas de arista (los centros del 3x3, de dos colores) y 12 de cara
  assert.deepEqual(tipos(M), { 'esquina:3': 4, 'esquina:1': 4, 'arista:1': 12, 'centro:2': 6 });
  // Jaap: «one tetrad are flat and have one colour, the other tetrad […] have 3 colours each»
  assert.deepEqual(tipos(P), { 'esquina:3': 4, 'esquina:1': 4 });
  for (const p of TODOS) {
    const sm = p.shapeMod;
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].filter((k) => sm.invisible[k]).map((k) => NOMBRE_HUECO[k]), ['UFL', 'UBR', 'DFR', 'DBL']);
  }
  assert.deepEqual(M.shapeMod.periodos, [4, 4, 4, 4, 4, 4], 'los seis centros enseñan su orientación (dos colores)');
  assert.ok(M.shapeMod.invisible.slice(8, 20).every((x) => !x), 'el volteo de una arista cambia la forma');
  // tres aristas iguales por color
  assert.deepEqual(M.shapeMod.clases.map((l) => [l.length, new Set(l.map((k) => colores(M.shapeMod.G, k)[0])).size]), [[3, 1], [3, 1], [3, 1], [3, 1]]);
  assert.deepEqual(P.shapeMod.clases, []);
});

test('shape mods anteriores: ninguna pieza se ve igual que otra (canonico no reparte nada)', async () => {
  for (const id of ['mirror', 'fisher', 'windmill', 'axis']) assert.deepEqual((await cargarPuzzle(id)).shapeMod.clases, [], id);
});

const cadenaDe = (sm) => {
  const gens = ['U', 'R', 'F', 'D', 'L', 'B'].map((m) => Int16Array.from(sm.permMov(m)));
  const c = crearCadena(gens[0].length);
  for (const g of gens) c.incluir(g);
  return c;
};

test('Mastermorphix: tamaño del grupo de estados distinguibles (Schreier–Sims) = el publicado', () => {
  const sm = M.shapeMod, R = M.estadoResuelto();
  const cadena = cadenaDe(sm);
  const G = cadena.orden();
  assert.equal(G, 43252003274489856000n * 2048n, 'el mecanismo es el del supercubo');
  // H: los cambios que no se ven. Generadores: girar un centro de cara; cambiar dos aristas iguales
  const comoPerm = (e) => Int16Array.from(sm.aMarcas(e));
  const giro = (...ks) => { const e = M.clonar(R); for (const [k, o] of ks) e.co[k] = o; return e; };
  const cambio = (...pares) => {
    const e = M.clonar(R), d = (k) => sm.G.representante[k].d;
    for (const [a, b] of pares) { e.ep[a - 8] = b - 8; e.eo[a - 8] = (d(b) + 2 - d(a)) % 2; e.ep[b - 8] = a - 8; e.eo[b - 8] = (d(a) + 2 - d(b)) % 2; }
    return e;
  };
  const trans = sm.clases.flatMap(([a, b, c]) => [[a, b], [b, c]]);
  // H0: dos giros que se compensan y dos cambios a la vez; todo H0 está en el grupo y se ve resuelto
  const H0 = [...[3, 4, 6].map((k) => giro([1, 1], [k, 2])), ...trans.slice(1).map((t) => t)
    .map((t) => (t[0] === trans[0][1] ? null : cambio(trans[0], t))).filter(Boolean)];
  const h0 = crearCadena(sm.N_POS);
  for (const e of H0) { assert.ok(M.estaResuelto(e)); assert.ok(cadena.contiene(comoPerm(e))); h0.incluir(comoPerm(e)); }
  // (el cambio [b, c] de la primera clase, con el de la segunda)
  const extra = cambio(trans[1], trans[2]);
  assert.ok(cadena.contiene(comoPerm(extra))); h0.incluir(comoPerm(extra));
  assert.equal(h0.orden(), (81n * 1296n) / 6n);
  // |H| = 3⁴·3!⁴ y H/H0 tiene 6 clases: ningún representante de las otras cinco está en el grupo => H ∩ G = H0
  for (const o of [0, 1, 2]) for (const c of [false, true]) {
    if (!o && !c) continue;
    const e = c ? cambio(trans[0]) : M.clonar(R);
    e.co[1] = o;
    assert.equal(cadena.contiene(comoPerm(e)), false);
    assert.ok(M.estaResuelto(e), 'no es del mecanismo, pero se ve resuelto');
  }
  const distinguibles = G / h0.orden();
  assert.equal(distinguibles, 5062877383753728000n, 'Wikipedia: 8!·3⁴·12!·2¹⁰·4⁶/6⁴');
  // Jaap (cubevari.htm) cuenta también los giros de los centros de cara, que no se ven: 3⁷ en vez de 3⁴
  assert.equal(distinguibles * 27n, 136697689361350656000n);
  guardarResultado('shapemods-tetraedro', { mastermorphix: { grupoMecanismo: G.toString(), seVenResueltos: h0.orden().toString(), distinguibles: distinguibles.toString() } });
});

test('Pyramorphix: 136.080 posiciones y su reparto por número de giros (= Jaap)', () => {
  P.inicializar();
  const G = cadenaDe(P.shapeMod).orden();
  assert.equal(G, 40320n * 2187n);
  assert.equal((40320n * 81n) / 24n, 136080n);
  // cada posición sale tres veces (las tres formas de sujetarlo con la pieza DBL en su sitio)
  const niveles = P.shapeMod.solver2().niveles.map((x) => x / 3);
  assert.deepEqual(niveles, [1, 9, 54, 321, 1835, 9716, 39536, 68424, 16120, 64]);
  assert.equal(niveles.reduce((a, x) => a + x, 0), 136080);
  guardarResultado('shapemods-tetraedro', { pyramorphix: { distinguibles: 136080, porGiros: niveles, media: +(niveles.reduce((a, x, d) => a + x * d, 0) / 136080).toFixed(4) } });
});

test('Mastermorphix y Pyramorphix: un rechazo por restricción demostrada (y lo que no lo es)', () => {
  for (const p of TODOS) {
    const sm = p.shapeMod;
    p.inicializar();
    const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rngConSemilla(4)));
    const mod = (f) => { const x = p.clonar(e); f(x); return x; };
    const vale = (x, que) => {
      const r = p.resolver(x);
      assert.ok(p.validar(x).valido && r.ok, `${p.id}: ${que}`);
      assert.ok(p.estaResuelto(p.aplicarSecuencia(x, r.movimientos)), `${p.id}: ${que}`);
    };
    // Jaap: «it is possible to seemingly twist just a single tetrahedron corner piece»
    vale(mod((x) => { const i = x.cp.indexOf(0); x.co[i] = (x.co[i] + 1) % 3; }), 'una punta girada sola');
    if (p === M) {
      vale(mod((x) => { [x.ep[0], x.ep[1]] = [x.ep[1], x.ep[0]]; }), 'dos aristas cambiadas');
      debeRechazar(p, mod((x) => { x.eo[0] ^= 1; }), 'arista volteada');
      debeRechazar(p, mod((x) => { x.ct[2] = (x.ct[2] + 1) % 4; }), 'centro girado un cuarto de vuelta');
      // cambiar dos esquinas pide que un centro gire un cuarto
      debeRechazar(p, mod((x) => { [x.cp[0], x.cp[1]] = [x.cp[1], x.cp[0]]; }), 'centro girado un cuarto de vuelta');
      vale(mod((x) => { [x.cp[0], x.cp[1]] = [x.cp[1], x.cp[0]]; x.ct[2] = (x.ct[2] + 1) % 4; }), 'dos esquinas y un centro');
    } else vale(mod((x) => { [x.cp[0], x.cp[1]] = [x.cp[1], x.cp[0]]; }), 'dos piezas cambiadas');
    // marcas: una pieza que falta, una repetida
    const m = sm.aMarcas(e);
    const falta = m.slice(); falta[0] = falta[1] = falta[2] = -1;
    debeRechazar(p, falta, 'Faltan 1 pieza');
    const rep = m.slice(); for (let j = 0; j < 3; j++) rep[3 + j] = m[j];
    debeRechazar(p, rep, 'dos veces');
    // mal formado
    const mal = p.clonar(e); mal.cp[0] = mal.cp[1];
    debeRechazar(p, mal, 'mal formado');
    // pintar: un centro de cara de otro color está repetido; una punta con un color cambiado no existe
    const pintada = (k) => { const j = sm.G.formas[k].caras.findIndex((f) => f.color != null); return p.pintar(e, sm.idCara(k, j), (sm.G.formas[k].caras[j].color + 1) % 4); };
    debeRechazar(p, pintada(1), 'dos veces');
    debeRechazar(p, pintada(0), 'ninguna pieza con esa forma y esos colores');
    if (p === M) debeRechazar(p, pintada(8), 'dos veces'); // cuatro aristas de un color y dos de otro
  }
});

test('Mastermorphix y Pyramorphix: pintar un estado sobre otro de la misma forma', () => {
  for (const p of TODOS) {
    const sm = p.shapeMod, R = p.estadoResuelto();
    p.inicializar();
    const e = p.aplicarSecuencia(R, p.generarScramble(rngConSemilla(6)));
    // pintar los colores que ya tiene no cambia nada
    assert.equal(sm.pintarComo(e, e).pintura, undefined);
    // medias vueltas: la forma sigue siendo el tetraedro (Wikipedia) y solo cambian los colores
    const t = p.aplicarSecuencia(R, ['U2', 'R2', 'F2', 'U2', 'R2']);
    const pintado = sm.pintarComo(R, t);
    assert.ok(pintado.pintura && !p.estaResuelto(pintado));
    assert.deepEqual(sm.normalizar(pintado).estado, sm.normalizar(t).estado);
    const r = p.resolver(pintado);
    assert.ok(r.ok && p.estaResuelto(p.aplicarSecuencia(pintado, r.movimientos)));
  }
});

test('Mastermorphix y Pyramorphix: a pocos giros del resuelto, soluciones igual de cortas', () => {
  for (const p of TODOS) {
    p.inicializar();
    assert.deepEqual(p.resolver(p.estadoResuelto()).movimientos, []);
    for (const s of ['U', "D'", 'L2', 'R F', 'B D2', 'U R2 F', "L' B D"]) {
      const movs = s.split(' ');
      // (con el estado en marcas: sin saber qué pieza igual es cada una)
      const m = p.shapeMod.aMarcas(p.shapeMod.canonico(p.aplicarSecuencia(p.estadoResuelto(), movs)));
      const r = p.resolver(m);
      assert.ok(r.ok && r.movimientos.length <= movs.length, `${p.id} ${s}: ${r.movimientos}`);
      assert.ok(p.estaResuelto(p.aplicarSecuencia(m, r.movimientos)));
    }
  }
  // piezas en su sitio y centros girados (media vuelta; dos cuartos)
  for (const ct of [[0, 0, 2, 0, 0, 0], [1, 0, 3, 0, 0, 0]]) {
    const e = M.clonar(M.estadoResuelto()); e.ct = ct;
    const r = M.resolver(e);
    assert.ok(r.ok && M.estaResuelto(M.aplicarSecuencia(e, r.movimientos)), ct.join());
  }
});

test('Mastermorphix: casi resuelto (muestra fija a 1, 2, 3 y 4 giros, y hasta 7), nunca más giros que la mezcla', () => {
  M.inicializar();
  const giros = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((c) => [c, c + '2', c + "'"]);
  const una = giros.map((g) => [g]), dos = una.flatMap(([a]) => giros.filter((b) => b[0] !== a[0]).map((b) => [a, b]));
  const muestra = (n, casos) => {
    const rng = rngConSemilla(100 + n);
    return Array.from({ length: casos }, () => {
      const s = [];
      while (s.length < n) { const g = giros[entero(rng, 18)]; if (!s.length || s[s.length - 1][0] !== g[0]) s.push(g); }
      return s;
    });
  };
  for (const [n, mezclas] of [[1, una], [2, dos], [3, muestra(3, 100)], [4, muestra(4, 100)], [5, muestra(5, 40)], [6, muestra(6, 40)], [7, muestra(7, 40)]]) {
    mezclas.forEach((s, i) => {
      // en marcas (sin saber qué pieza igual es cada una) y sujetado de cualquier forma
      const e = M.shapeMod.permutar(M.shapeMod.aMarcas(M.shapeMod.canonico(M.aplicarSecuencia(M.estadoResuelto(), s))), M.shapeMod.permRotacion(i % 24));
      const r = M.resolver(e);
      assert.ok(r.ok && r.movimientos.length <= n, `a ${n} giros, ${s.join(' ')}: ${r.movimientos.length}`);
      let x = e;
      for (const m of r.movimientos) x = M.aplicarMovimiento(x, m);
      assert.ok(M.estaResuelto(x), s.join(' '));
    });
  }
});

test('Pyramorphix: girar el puzzle entero no cambia nada (24 formas de sujetarlo)', () => {
  const sm = P.shapeMod;
  P.inicializar();
  const m = sm.aMarcas(P.aplicarSecuencia(P.estadoResuelto(), P.generarScramble(rngConSemilla(8))));
  const base = P.resolver(m).movimientos.length;
  for (let q = 0; q < 24; q++) {
    const g = sm.permutar(m, sm.permRotacion(q));
    assert.deepEqual(sm.normalizar(g).estado, sm.normalizar(m).estado);
    assert.equal(P.resolver(g).movimientos.length, base);
    assert.ok(P.estaResuelto(sm.permutar(sm.aMarcas(P.estadoResuelto()), sm.permRotacion(q))));
  }
});

for (const p of TODOS) {
  const N = p === M ? casosPor(1000, 100) : casosPor(3000, 500);
  test(`${p.nombre}: scrambles de estado aleatorio (exactos) y solver sujetado de cualquier forma`, { timeout: 3600000 }, () => {
    const t0 = performance.now();
    p.inicializar();
    const msTablas = Math.round(performance.now() - t0);
    const sc = probarScrambles(p, 1, N);
    const rng = rngConSemilla(9);
    const exactos = Math.min(N, 200);
    for (let i = 0; i < exactos; i++) {
      const d = p.shapeMod.scrambleDetallado(rng);
      const fin = p.aplicarSecuencia(p.estadoResuelto(), d.movimientos);
      assert.deepEqual(p.shapeMod.normalizar(fin).estado, p.shapeMod.normalizar(d.estado).estado, `scramble ${i} no exacto`);
    }
    const sujetar = (e, i, r) => p.shapeMod.permutar(p.shapeMod.aMarcas(e), p.shapeMod.permRotacion(entero(r, 24)));
    const sol = probarSolver(p, { semilla: 2, transformar: sujetar, n: N, topes: p === M ? { media: 46, max: 75 } : { media: 7, max: 9 } });
    assert.equal(sol.resueltos, `${N}/${N} (100.0%)`);
    guardarResultado('shapemods-tetraedro', { [p.id + 'Solver']: { ...sc, ...sol, scramblesExactos: exactos, msTablas } });
  });
}
