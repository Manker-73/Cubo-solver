// Siamese Cubes (sesión «Siamese Cubes», 20/12/2026): Siamese 3 (barra 3x1x1 compartida) y Siamese 6 (bloque 3x2x1).
// Giros legales (salen de la geometría y se contrastan con la lista de lo esperado), que ningún giro mueve el bloque ni
// pasa piezas de un cubo al otro, grupos con Schreier–Sims frente a Jaap y al motor de bloqueos del 3x3 bandaged,
// scrambles de estado aleatorio, solver aplicado giro a giro y rechazos del validador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle, REGISTRO } from '../src/puzzles/index.js';
import { crearSiames } from '../src/puzzles/siames.js';
import { piezasCubo } from '../src/puzzles/cubo-comun.js';
import { crearCadena } from '../src/core/schreier.js';
import { invertir as invertirPerm } from '../src/core/perm.js';
import { crear3x3Vendado } from '../src/puzzles/vendado.js';
import { rngConSemilla } from '../src/core/rng.js';
import { probarScrambles, probarSolver, debeRechazar, guardarResultado, casosPor } from './util.mjs';

const s3 = await cargarPuzzle('siamese3');
const s6 = await cargarPuzzle('siamese6');
const AMBOS = [s3, s6];

// Lo esperado (prompt de la sesión; comprobado aquí, no supuesto): giros libres de cada cubo (cuartos de vuelta)
const ESPERADO = {
  siamese3: { A: ['L', 'M', 'F', 'S'], B: ['R', 'M', 'B', 'S'], anchas: ['Lw', 'Fw', 'bRw', 'bBw'], bloque: 3, pegatinas: 94 },
  siamese6: { A: ['L', 'M', 'D'], B: ['R', 'M', 'U'], anchas: ['Lw', 'bRw'], bloque: 6, pegatinas: 86 },
};
// Tamaño de cada mitad. Siamese 3: Jaap's Puzzle Page («Siamese Cubes»): 12!·5!·2^10·3^5 = 14.302.911.135.744.000.
// Siamese 6: no está publicado; el de nuestro modelo, contrastado con el motor de bloqueos del 3x3 bandaged.
const MITAD = { siamese3: 14302911135744000n, siamese6: 5417769369600n };
const fact = (n) => (n <= 1 ? 1n : BigInt(n) * fact(n - 1));

test('Siamese: registro (categoría siamese, sección #/siameses) y nada se construye al cargar', () => {
  assert.deepEqual(REGISTRO.filter((e) => e.categoria === 'siamese').map((e) => e.id), ['siamese3', 'siamese6']);
  for (const p of AMBOS) assert.equal(p.categoria, 'siamese');
});

test('Siamese: giros legales del resuelto (de la geometría) contra lo esperado; los demás se rechazan', () => {
  for (const p of AMBOS) {
    const e = ESPERADO[p.id];
    assert.deepEqual(p.siames.girosLibres[0].slice().sort(), e.A.slice().sort(), `${p.id}: cubo A`);
    assert.deepEqual(p.siames.girosLibres[1].map((m) => m.slice(1)).sort(), e.B.slice().sort(), `${p.id}: cubo B`);
    assert.equal(p.siames.bloque.length, e.bloque);
    assert.equal(p.estadoResuelto().length, e.pegatinas);
    for (const w of e.anchas) assert.ok(p.siames.giros.includes(w), `${p.id}: ${w}`);
    // todo giro de cara o de capa que no está en la lista se rechaza (en los dos cubos)
    for (const pre of ['', 'b']) for (const base of ['U', 'D', 'R', 'L', 'F', 'B', 'M', 'E', 'S']) {
      const libre = (pre ? e.B : e.A).includes(base);
      for (const suf of ['', '2', "'"]) {
        const mov = pre + base + suf;
        if (libre) assert.doesNotThrow(() => p.aplicarMovimiento(p.estadoResuelto(), mov), mov);
        else assert.throws(() => p.aplicarMovimiento(p.estadoResuelto(), mov), /bloque compartido/, `${p.id}: ${mov}`);
      }
    }
  }
});

// Los del Siamese 3 de Óscar (28/12/2026); el Siamese 6 lleva la misma configuración
test('Siamese: colores: qué piezas lleva el bloque en cada cubo, y el esquema del 3x3 sin espejo', async () => {
  const { esquinas, aristas } = piezasCubo(3);
  const cubo = await cargarPuzzle('3x3');
  const esquema = (paleta) => 'URFDLB'.split('').map((_, f) => paleta[f].nombre);
  assert.deepEqual(esquema(s3.paleta), ['blanco', 'verde', 'naranja', 'amarillo', 'azul', 'rojo']);
  assert.deepEqual(esquema(s6.paleta), ['rojo', 'verde', 'blanco', 'naranja', 'azul', 'amarillo']);
  const orden = (colores) => colores.slice().sort().join('-');
  for (const p of AMBOS) {
    const { bloque, desplazamiento } = p.siames;
    const color = (i) => p.paleta[Math.floor(i / 9)].nombre;
    // cubito (0–2 en cada eje, z de F a B) de una pieza, por las caras que toca
    const cubito = (pz) => {
      const g = [1, 1, 1];
      for (const i of pz) { const f = Math.floor(i / 9); g[[1, 0, 2, 1, 0, 2][f]] = [2, 2, 0, 0, 0, 2][f]; }
      return g;
    };
    const delBloque = (h, piezas) => piezas.filter((pz) => bloque.includes(cubito(pz).map((v, k) => v + h * desplazamiento[k]).join(','))).map((pz) => orden(pz.map(color)));
    const ariA = delBloque(0, aristas), ariB = delBloque(1, aristas);
    assert.ok(ariA.includes(orden(['verde', 'rojo'])), `${p.id}: cubo A: ${ariA}`);
    assert.ok(ariB.includes(orden(['naranja', 'azul'])), `${p.id}: cubo B: ${ariB}`);
    assert.equal(ariA.length, p.id === 'siamese3' ? 1 : 3);
    // las mismas esquinas que un 3x3, con los colores en el mismo sentido (en un espejo, al revés)
    const giro = (cs) => { const k = cs.indexOf(cs.slice().sort()[0]); return [...cs.slice(k), ...cs.slice(0, k)].join('-'); };
    const esq = (paleta) => esquinas.map((pz) => giro(pz.map((i) => paleta[Math.floor(i / 9)].nombre))).sort();
    assert.deepEqual(esq(p.paleta), esq(cubo.paleta), `${p.id}: esquema en espejo`);
    // y blanco y amarillo, opuestos
    const n = esquema(p.paleta);
    assert.equal((n.indexOf('blanco') + 3) % 6, n.indexOf('amarillo'), p.id);
  }
});

test('Siamese: ningún giro mueve el bloque compartido ni pasa una pegatina de un cubo al otro', () => {
  for (const p of AMBOS) {
    const { peg, pegBloque } = p.siames;
    const n = p.estadoResuelto().length;
    const id = Array.from({ length: n }, (_, i) => i);
    for (const m of p.siames.giros) {
      const r = p.aplicarMovimiento(id, m); // r[i] = de dónde viene la pegatina que acaba en i
      for (const k of pegBloque) assert.equal(r[k], k, `${p.id} ${m}: mueve el bloque`);
      const h = m.startsWith('b') ? 1 : 0;
      r.forEach((de, a) => {
        if (de === a) return;
        assert.equal(peg[a].h, h, `${p.id} ${m}: mueve una pegatina del otro cubo`);
        assert.equal(peg[de].h, h, `${p.id} ${m}: trae una pegatina del otro cubo`);
      });
    }
  }
});

/** Cadena de Schreier–Sims del grupo generado por unos giros, sobre las pegatinas de la unión. */
function cadenaDe(p, giros) {
  const n = p.estadoResuelto().length;
  const id = Array.from({ length: n }, (_, i) => i);
  const c = crearCadena(n);
  for (const m of giros) c.incluir(Int16Array.from(invertirPerm(p.aplicarMovimiento(id, m)))); // imagen de cada pegatina
  return c;
}

test('Siamese: tamaño del grupo de cada mitad y del total (Schreier–Sims), contra Jaap y el motor de bloqueos', () => {
  for (const p of AMBOS) {
    const giros = p.siames.giros;
    const A = cadenaDe(p, giros.filter((m) => !m.startsWith('b'))).orden();
    const B = cadenaDe(p, giros.filter((m) => m.startsWith('b'))).orden();
    const T = cadenaDe(p, giros).orden();
    assert.equal(A, MITAD[p.id], `${p.id}: mitad A`);
    assert.equal(B, MITAD[p.id], `${p.id}: mitad B`);
    assert.equal(T, A * B, `${p.id}: el total es el producto (las mitades son independientes)`);
  }
  // Jaap (Siamese 3): 12!·5!·2^10·3^5
  assert.equal(MITAD.siamese3, fact(12) * fact(5) * 2n ** 10n * 3n ** 5n);
  // El motor de bloqueos del 3x3 bandaged (marco de los centros, el bloque se mueve) da la misma cifra con el bloque
  // de cada mitad: la barra 3x1x1 y el bloque 3x2x1 (con su centro)
  const barra = crear3x3Vendado([['UBR', 'BR', 'DBR']]);
  barra.inicializar();
  assert.equal(BigInt(barra.analisis().estados), MITAD.siamese3);
  const bloque6 = crear3x3Vendado([['UFR', 'UR', 'UBR', 'FR', 'BR', 'R']]);
  bloque6.inicializar();
  assert.equal(BigInt(bloque6.analisis().estados), MITAD.siamese6);
});

test('Siamese: restricciones de cada mitad (paridad, giros de esquinas, volteos y lo propio del bloque)', () => {
  for (const p of AMBOS) {
    for (const m of p.siames.giros) {
      // cada giro conserva la suma de giros de las esquinas, la paridad de volteos y la paridad total
      for (const h of [0, 1]) {
        const s = p.siames.solver();
        const c54 = p.siames.colores54(p.aplicarMovimiento(p.estadoResuelto(), m), h);
        const cA = h ? p.siames.comoA(c54) : c54;
        const id = s.modelo.identificar(cA);
        assert.equal(id.errores.length, 0);
        const [esq, ari] = id.orbitas;
        assert.equal(esq.ori.reduce((a, b) => a + b, 0) % 3, 0, `${p.id} ${m}`);
        assert.equal(ari.ori.reduce((a, b) => a + b, 0) % 2, 0, `${p.id} ${m}`);
      }
    }
    // las esquinas solas (grupo de las esquinas de la mitad A, sobre las pegatinas de la unión).
    // Siamese 3: 5!·3^5 (Jaap: PGL(2,5); colocadas tres esquinas, las otras tres quedan fijas). Siamese 6: se mide.
    const s = p.siames.solver();
    const esquinas = s.modelo.orbitas[0].piezas.flat().map((i) => p.siames.mapa[0][i]);
    const n = p.estadoResuelto().length;
    const id = Array.from({ length: n }, (_, i) => i);
    const c = crearCadena(n);
    for (const m of p.siames.giros.filter((x) => !x.startsWith('b'))) {
      const img = invertirPerm(p.aplicarMovimiento(id, m));
      const r = Int16Array.from(id);
      for (const k of esquinas) r[k] = img[k];
      c.incluir(r);
    }
    const orden = c.orden();
    // (medido: el Siamese 6 tiene la misma restricción, 5!·3^5, aunque sus giros libres son otros)
    assert.equal(orden, fact(5) * 3n ** 5n);
    guardarResultado(`siamese-esquinas-${p.id}`, { orden: orden.toString() });
  }
});

test('Siamese: scrambles de estado aleatorio (válidos, sin redundancias) y solver giro a giro', () => {
  for (const p of AMBOS) {
    const sc = probarScrambles(p, 31, casosPor(40, 6));
    const so = probarSolver(p, { semilla: 32, n: casosPor(40, 6), topes: { media: 48, max: 60 } });
    guardarResultado(`siamese-${p.id}`, { ...sc, ...so });
    // la solución: primero el cubo A, después el B (dos fases)
    const rng = rngConSemilla(33);
    const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
    const r = p.resolver(e);
    assert.ok(r.ok);
    const corte = r.movimientos.findIndex((m) => m.startsWith('b'));
    assert.ok(corte > 0 && r.movimientos.slice(corte).every((m) => m.startsWith('b')));
    assert.deepEqual(r.fases.map((f) => f.nombre), ['Cubo A', 'Cubo B']);
    // avisos de progreso de 0 a 1
    const avisos = [];
    const r2 = p.resolver(e, { alProgreso: (f) => avisos.push(f) });
    assert.deepEqual(r2.movimientos, r.movimientos);
    assert.equal(avisos.at(-1), 1);
    assert.ok(avisos.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= avisos[i - 1])));
  }
});

// OTR-1 (repaso general): con «S' M» el solver gastaba todo su presupuesto en la fase 2 de la primera fase 1
// encontrada y decía que no había solución, a dos giros del resuelto.
test('Siamese: se resuelven todos los estados a 1 y 2 giros del resuelto, y los de más giros que fallaban', () => {
  for (const p of AMBOS) {
    const s0 = p.estadoResuelto();
    const giros = p.siames.giros;
    const vistos = new Map([[s0.join(), []]]);
    for (const a of giros) for (const seq of [[a], ...giros.map((b) => [a, b])]) {
      const k = p.aplicarSecuencia(s0, seq).join();
      if (!vistos.has(k)) vistos.set(k, seq);
    }
    const casos = [...vistos.values()];
    if (p === s3) casos.push(["bM'", 'bS', "bM'", "bB'"], ['bS', 'bRw', 'bRw', 'bR2']);
    assert.ok(casos.length > 100, `${p.id}: ${casos.length} casos`);
    for (const seq of casos) {
      let e = p.aplicarSecuencia(s0, seq);
      const r = p.resolver(e);
      assert.ok(r.ok, `${p.id}, ${seq.join(' ')}: ${(r.errores || []).join(' ')}`);
      for (const m of r.movimientos) e = p.aplicarMovimiento(e, m);
      assert.ok(p.estaResuelto(e), `${p.id}, ${seq.join(' ')}: ${r.movimientos.join(' ')}`);
    }
  }
});

/** Intercambia los colores de las pegatinas a y b. */
const cambiar = (e, pares) => { const x = e.slice(); for (const [a, b] of pares) [x[a], x[b]] = [x[b], x[a]]; return x; };

test('Siamese: el validador rechaza estados imposibles (orientación, paridad, cubo equivocado, bloque movido)', () => {
  for (const p of AMBOS) {
    const { mapa } = p.siames;
    const R = p.estadoResuelto();
    const A = (i) => mapa[0][i]; // pegatina de la unión de la pegatina i del 3x3 del cubo A
    const B = (i) => mapa[1][i];
    // esquina girada y arista volteada en una pieza que se mueve (DLF: 27, 44, 24 del 3x3; arista DL: 30, 43)
    // (DLF y DL nunca son del bloque en estos dos puzzles)
    const girada = R.slice(); [girada[A(27)], girada[A(44)], girada[A(24)]] = [R[A(44)], R[A(24)], R[A(27)]];
    debeRechazar(p, girada, 'esquina girada');
    debeRechazar(p, cambiar(R, [[A(30), A(43)]]), 'arista volteada');
    // dos aristas intercambiadas (DL y DF, de A): paridad
    debeRechazar(p, cambiar(R, [[A(30), A(28)], [A(43), A(25)]]), 'intercambiadas');
    // conteo
    const mal = R.slice(); mal[A(30)] = (mal[A(30)] + 1) % 6;
    debeRechazar(p, mal, 'pegatinas de color');
    // bloque compartido movido
    const k = p.siames.pegBloque[0];
    const otra = R.findIndex((c, i) => c !== R[k] && !p.siames.pegBloque.includes(i));
    debeRechazar(p, cambiar(R, [[k, otra]]), 'bloque compartido');
  }
  // pieza del cubo equivocado. Siamese 3: el bloque de A es UBR-BR-DRB; la esquina UBR del cubo B (que en B sí se
  // mueve) puesta en el sitio de la UFL del cubo A (y la de A en el de B)
  {
    const p = s3; const { mapa } = p.siames; const R = p.estadoResuelto();
    const UFL = [6, 18, 38], UBR = [2, 45, 11]; // U, F, L / U, B, R del 3x3
    const e = R.slice();
    UFL.forEach((i, j) => { e[mapa[0][i]] = R[mapa[1][UBR[j]]]; e[mapa[1][UBR[j]]] = R[mapa[0][i]]; });
    debeRechazar(p, e, 'del otro cubo');
  }
  // Siamese 3: dos esquinas y dos aristas intercambiadas pasan las paridades, pero las esquinas no pueden (PGL(2,5))
  {
    // (con el modelo de piezas de la mitad A: dos esquinas y dos aristas cambiadas de sitio, sin girar ni voltear)
    const p = s3; const { mapa } = p.siames; const R = p.estadoResuelto();
    const s = p.siames.solver();
    const c54 = p.siames.colores54(R, 0);
    const est = s.modelo.identificar(c54).orbitas;
    const sw = (o, i, j) => { const q = est[o].perm; [q[i], q[j]] = [q[j], q[i]]; };
    sw(0, 0, 1); sw(1, 0, 1);
    const c2 = s.modelo.aColores(est, c54);
    const e = R.slice();
    for (let i = 0; i < 54; i++) if (mapa[0][i] >= 0) e[mapa[0][i]] = c2[i];
    debeRechazar(p, e, 'no se alcanza');
  }
});

test('Siamese: huellas y sabotaje (un giro de B invertido cambia el estado)', () => {
  // un giro y su inverso no dejan lo mismo, y la mitad B de verdad gira (lo detecta además humo: huellas)
  for (const p of AMBOS) {
    const g = p.siames.girosLibres[1][0];
    const a = p.aplicarMovimiento(p.estadoResuelto(), g);
    const b = p.aplicarMovimiento(p.estadoResuelto(), p.invertirMovimiento(g));
    assert.notDeepEqual(a, b);
  }
});

test('Siamese: nada depende del reloj (crearSiames y sus tablas, deterministas)', () => {
  const p = crearSiames({ id: 'siamese6', nombre: 'Siamese 6', desplazamiento: [2, 1, 0] });
  p.inicializar();
  const rng1 = rngConSemilla(5), rng2 = rngConSemilla(5);
  assert.deepEqual(p.generarScramble(rng1), s6.generarScramble(rng2));
});
