// estaResuelto, el juez de todos los tests de solver (y el que dice «Resuelto» en la app), comparado con otro que no
// comparte nada con él: mira el puzzle dibujado en 3D. Está resuelto si por fuera tiene la forma del resuelto (los
// mismos planos exteriores, cubiertos con la misma superficie) y cada cara de fuera es de un solo color.
// Un puzzle nuevo se prueba solo; si no admite estar girado entero, se apunta en ROTACIONES.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { test } from './trozos.mjs';
import { rngConSemilla, entero, elegir } from '../src/core/rng.js';
import { REGISTRO, OCULTOS, BANDAGED, cargarPuzzle } from '../src/puzzles/index.js';
import { puzzleConBloqueos } from '../src/core/bloqueos.js';

const HUELLAS = JSON.parse(fs.readFileSync(new URL('./huellas.json', import.meta.url), 'utf8'));
const EPS = 1e-4;
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Normal de un polígono, de sus vértices (la que lleva la pegatina es para la luz: en las esquinas del Square-1 es aproximada). */
const normalDe = (q) => {
  const v = q.puntos.reduce((s, p, i) => { const c = cruz(p, q.puntos[(i + 1) % q.puntos.length]); return s.map((x, k) => x + c[k]); }, [0, 0, 0]);
  const l = Math.hypot(...v) * Math.sign(punto(v, q.normal));
  return v.map((x) => x / l);
};
const area = (pts, n) => Math.abs(pts.reduce((s, p, i) => s + punto(n, cruz(p, pts[(i + 1) % pts.length])), 0)) / 2;

/** Planos exteriores de una geometría: [{ area, pegatinas: [índices] }]. todos: también los que no envuelven el cuerpo (siameses, que no son convexos). */
function carasDeFuera(geometria, todos) {
  const planos = [];
  geometria.pegatinas.forEach((q, k) => {
    const n = normalDe(q), d = punto(n, q.puntos[0]);
    let pl = planos.find((x) => Math.abs(x.d - d) < EPS && punto(x.n, n) > 1 - EPS);
    if (!pl) planos.push(pl = { n, d, area: 0, pegatinas: [] });
    pl.area += area(q.puntos, n);
    pl.pegatinas.push(k);
  });
  if (todos) return planos;
  const puntos = geometria.pegatinas.flatMap((q) => q.puntos);
  return planos.filter((x) => puntos.every((p) => punto(x.n, p) < x.d + EPS));
}

/** El juez independiente de un puzzle: (estado) => ¿se ve resuelto? */
function crearJuez(p) {
  const porGeometria = new WeakMap(); // la geometría es el mismo objeto mientras no cambia la forma
  const mirar = (estado) => {
    const { geometria, colores } = p.vista3D(estado);
    if (!porGeometria.has(geometria)) porGeometria.set(geometria, carasDeFuera(geometria, !!p.siames));
    const caras = porGeometria.get(geometria);
    return { caras, colores: caras.map((c) => new Set(c.pegatinas.map((k) => colores[k]))) };
  };
  const areas = (caras) => caras.map((c) => c.area).sort((a, b) => a - b);
  const ref = mirar(p.estadoResuelto());
  const areasRef = areas(ref.caras), nColores = new Set(ref.colores.flatMap((c) => [...c])).size;
  assert.ok(ref.colores.every((c) => c.size === 1), `${p.id}: el resuelto tiene cada cara de un color`);
  return (estado) => {
    const v = mirar(estado);
    if (v.caras.length !== areasRef.length || areas(v.caras).some((a, i) => Math.abs(a - areasRef[i]) > 1e-3)) return false;
    return v.colores.every((c) => c.size === 1) && new Set(v.colores.flatMap((c) => [...c])).size === nColores;
  };
}

/** Giros del puzzle entero (como permutaciones de pegatinas: la i pasa a P[i]), sacados del dibujo. */
function rotacionesDe(p) {
  const peg = p.vista3D(p.estadoResuelto()).geometria.pegatinas;
  const centro = (q) => [0, 1, 2].map((i) => q.puntos.reduce((s, x) => s + x[i], 0) / q.puntos.length);
  const C = peg.map(centro);
  // sistema de referencia de una pegatina: su normal y hacia dónde está su centro dentro de la cara
  const marco = (k) => {
    const n = peg[k].normal, h = punto(C[k], n), u = C[k].map((x, i) => x - h * n[i]), l = Math.hypot(...u);
    return l < EPS ? null : [n, u.map((x) => x / l), cruz(n, u.map((x) => x / l))];
  };
  const k0 = peg.findIndex((_, k) => marco(k)), M0 = marco(k0);
  const salida = [];
  for (let k = 0; k < peg.length; k++) {
    const M = marco(k);
    if (!M) continue;
    const girar = (x) => { const c = M0.map((v) => punto(v, x)); return [0, 1, 2].map((i) => M[0][i] * c[0] + M[1][i] * c[1] + M[2][i] * c[2]); };
    const P = C.map((c, i) => { const g = girar(c), n = girar(peg[i].normal); return C.findIndex((x, j) => Math.hypot(x[0] - g[0], x[1] - g[1], x[2] - g[2]) < EPS && punto(n, peg[j].normal) > 1 - EPS); });
    // (varias pegatinas pueden dar el mismo giro)
    if (P.every((j) => j >= 0) && !salida.some((Q) => Q.every((j, i) => j === P[i]))) salida.push(P);
  }
  return salida;
}

// Cuántas orientaciones del puzzle entero cuentan como resuelto. Los demás no se pueden dar girados enteros: hay algo fijo
// (la mitad común de los siameses, las esquinas escondidas del Clover) o su estado va respecto a una sujeción.
const ROTACIONES = {
  '2x2': 24, '3x3': 24, '4x4': 24, '5x5': 24, '6x6': 24, '7x7': 24, skewb: 24, fto: 24, pyraminx: 12, megaminx: 60, kilominx: 60, mixup: 24, 'time-machine': 24, 'skewb-2x2': 24,
  '3x3x1': 8, '3x3x2': 8, '2x2x3': 8, '2x2x4': 8, '3x3x4': 8, '3x3x5': 8,
};
const SIN_ROTACIONES = ['square1', 'superfloppy', 'superfloppy-imitacion', 'mirror', 'fisher', 'windmill', 'axis', 'mastermorphix', 'pyramorphix', 'siamese3', 'siamese6', 'clover', 'clover-jumbling', 'puppet-v2'];

const esRotacion = (g) => /^[xyz]['2]*$/.test(g);
/** Aplica un giro, o null si está bloqueado. */
const girar = (p, e, g) => { try { return p.aplicarMovimiento(e, g); } catch { return null; } };

/** Compara los dos jueces a lo largo de giros: cada uno solo, parejas al azar y secuencias repetidas hasta volver al resuelto. */
function compararGirando(p, juez, giros) {
  const inicio = p.estadoResuelto(), rng = rngConSemilla(20261223);
  const comparar = (e, que) => { const v = juez(e); assert.equal(p.estaResuelto(e), v, `${p.id}, tras ${que}: ${v ? 'se ve resuelto' : 'no se ve resuelto'}`); return v; };
  let si = 0, no = 0;
  assert.equal(comparar(inicio, 'nada'), true);
  for (const g of giros) {
    const e = girar(p, inicio, g);
    if (!e) continue;
    // (Time Machine: girar un dial en el resuelto no cambia nada, sus 12 sectores son iguales)
    if (p.id === 'time-machine' && /^[a-z]/.test(g)) { assert.equal(comparar(e, g), true, `${p.id}: ${g} solo mueve sectores iguales`); continue; }
    assert.equal(comparar(e, g), false, `${p.id}: a un giro (${g}) no está resuelto`);
    no++;
    assert.equal(comparar(p.aplicarMovimiento(e, p.invertirMovimiento(g)), `${g} y su inverso`), true);
  }
  assert.ok(no >= 4, `${p.id}: giros probados`);
  // repetir una secuencia corta pasa por estados con pocas piezas fuera de su sitio y acaba en el resuelto
  for (let vez = 0; vez < 12; vez++) {
    const sec = Array.from({ length: 2 + entero(rng, 3) }, () => elegir(rng, giros));
    let e = inicio;
    for (let k = 0; k < 150; k++) {
      for (const g of sec) e = girar(p, e, g) || e;
      if (comparar(e, `(${sec.join(' ')}) × ${k + 1}`)) { si++; break; }
      no++;
    }
  }
  return { si, no };
}

/** Los estados de cambiar una sola cosa en el estado por piezas de un shape mod. */
function* tocarPiezas(e) {
  for (const campo of ['cp', 'co', 'ep', 'eo', 'ct']) {
    for (let i = 0; i < (e[campo] || []).length; i++) {
      const x = structuredClone(e);
      if (campo === 'cp' || campo === 'ep') { const j = (i + 1) % x[campo].length; [x[campo][i], x[campo][j]] = [x[campo][j], x[campo][i]]; } else x[campo][i] = 1;
      yield [`${campo}[${i}]`, x];
      // y lo mínimo que un shape mod puede tener de verdad: tres piezas en ciclo o dos orientaciones a la vez
      const y = structuredClone(e), n = y[campo].length, a = (i + 1) % n, b = (i + 2) % n;
      if (campo === 'cp' || campo === 'ep') [y[campo][i], y[campo][a], y[campo][b]] = [y[campo][a], y[campo][b], y[campo][i]];
      else { y[campo][i] = 1; y[campo][a] = campo === 'co' ? 2 : 1; }
      yield [`${campo}[${i}] y siguientes`, y];
    }
  }
}

for (const { id, nombre } of [...REGISTRO, ...OCULTOS]) {
  test(`estaResuelto: ${nombre}, igual que mirando el puzzle`, { timeout: 3600000 }, async () => {
    const p = await cargarPuzzle(id);
    const juez = crearJuez(p), resuelto = p.estadoResuelto();
    const todos = Object.keys(HUELLAS[id].giros);
    const giros = [...todos.filter((g) => !esRotacion(g)), ...(id === 'square1' ? ['(3,-3)', '(6,6)'] : [])];
    const { si, no } = compararGirando(p, juez, giros);
    for (const g of todos.filter(esRotacion)) assert.equal(p.estaResuelto(p.aplicarMovimiento(resuelto, g)), true, `${id}: ${g} gira el puzzle entero`);

    // girado entero
    assert.ok((id in ROTACIONES) !== SIN_ROTACIONES.includes(id), `${id}: falta decir si admite estar girado entero`);
    if (id in ROTACIONES) {
      const rotaciones = rotacionesDe(p);
      assert.equal(rotaciones.length, ROTACIONES[id], `${id}: orientaciones del puzzle entero`);
      for (const P of rotaciones) {
        // (el índice de cada pegatina, por si el dibujo tiene también caras de plástico: Mixup)
        const peg = p.vista3D(resuelto).geometria.pegatinas;
        let e = resuelto.slice();
        P.forEach((j, i) => { if (peg[i].indice != null) e = p.pintar(e, peg[j].indice, resuelto[peg[i].indice]); });
        assert.equal(juez(e), true);
        assert.equal(p.estaResuelto(e), true, `${id}: resuelto y girado entero`);
      }
    }

    // una sola pegatina de otro color (o una pieza cambiada) ya no está resuelto: se miran todas
    let tocados = 0;
    if (p.shapeMod) {
      for (const [que, e] of tocarPiezas(resuelto)) { assert.equal(p.estaResuelto(e), juez(e), `${id}: ${que}`); tocados++; }
    } else if (!p.avisoPintar && !p.jumbling) {
      const color = Array.isArray(resuelto) ? (i) => resuelto[i] : () => null;
      for (const i of p.pegatinasEditables(resuelto)) for (let c = 0; c < p.paleta.length; c++) {
        if (c === color(i)) continue;
        const e = p.pintar(resuelto, i, c);
        const v = juez(e);
        assert.equal(p.estaResuelto(e), v, `${id}: la pegatina ${i} de color ${c}`);
        if (Array.isArray(resuelto)) assert.equal(v, false, `${id}: la pegatina ${i} de color ${c} se ve`);
        tocados++;
      }
      assert.ok(tocados >= 24, `${id}: pegatinas probadas`);
    }
    console.log(`  [estaResuelto] ${id}: ${si} vueltas al resuelto, ${no} estados sin resolver, ${tocados} con algo cambiado`);
  });
}

test('estaResuelto: Bandaged Cubes (3x3, 4x4 y 5x5 con bloques), igual que mirando el puzzle', async () => {
  for (const b of BANDAGED) {
    const base = await cargarPuzzle(b.id);
    const p = puzzleConBloqueos(base, [['UFR', 'UF']]);
    const { no } = compararGirando(p, crearJuez(p), Object.keys(HUELLAS[b.url].giros));
    assert.ok(no > 100, b.url);
  }
});

test('estaResuelto: el juez independiente distingue lo que tiene que distinguir', async () => {
  const p = await cargarPuzzle('3x3'), juez = crearJuez(p), e = p.estadoResuelto();
  [e[0], e[53]] = [e[53], e[0]];
  assert.equal(juez(e), false);
  const m = await cargarPuzzle('mirror');
  assert.equal(crearJuez(m)(m.aplicarMovimiento(m.estadoResuelto(), 'R2')), false, 'en el Mirror manda la forma');
});
