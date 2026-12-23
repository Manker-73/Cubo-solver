// Cubos grandes (4x4..7x7): validador y solver por reducción.
// Casos: 500 en 4x4/5x5 y 100 en 6x6/7x7 con `npm test`; 20 por tamaño con `npm run test:rapido`.
import { test } from './trozos.mjs';
import assert from 'node:assert/strict';
import { crearCuboGrande } from '../src/puzzles/cubo-grande.js';
import { geometriaNxN } from '../src/puzzles/nxn.js';
import { modeloPiezasNxN } from '../src/puzzles/nxn-piezas.js';
import { aplicarPerm } from '../src/core/perm.js';
import { rngConSemilla, entero } from '../src/core/rng.js';
import { CASOS, casosPor, probarScrambles, debeRechazar, guardarResultado, comprobarLongitudes, conRelojLento } from './util.mjs';
import { resolverEnParalelo } from './paralelo.mjs';

const MODULO = new URL('../src/puzzles/cubo-grande.js', import.meta.url).href;

const completo = CASOS >= 1000;
// rápido: cada caso del 6x6/7x7 son ~3–5 s de solver (con límite de tiempo), uno por hilo;
// el 4x4 y el 5x5 con unos pocos más (las fases de paridad salen en ~la mitad de los casos)
const casosDe = (N) => casosPor(N <= 5 ? 500 : 100, { 4: 6, 5: 4, 6: 2, 7: 2 }[N], 'CASOS_NXN');
// Cotas inferiores del número de Dios en OBTM (argumento de conteo; se recalculan en
// el test de abajo) y cotas superiores / estimaciones de la tabla de ESTADO.md.
export const COTA_INFERIOR = { 4: 35, 5: 52, 6: 75, 7: 99 };
const COTA_SUPERIOR = { 4: '55 (demostrada; 54 propuesta en 2026)', 5: '130 (demostrada)', 6: '~90–120 (sin confirmar)', 7: '~120–160 (sin confirmar)' };
// topes de longitud de las soluciones (media y máxima), con margen: valen también sin tiempo para los pasos opcionales
const TOPES = { 4: { media: 62, max: 75 }, 5: { media: 125, max: 160 }, 6: { media: 265, max: 310 }, 7: { media: 375, max: 430 } };
const TAMANOS = process.env.TAMANOS ? process.env.TAMANOS.split(',').map(Number) : [4, 5, 6, 7];
const puzzles = Object.fromEntries(TAMANOS.map((N) => [N, crearCuboGrande(N)]));

const rotarAzar = (N) => (e, rng) => {
  const g = geometriaNxN(N);
  let r = e;
  for (let k = entero(rng, 4); k > 0; k--) r = aplicarPerm(r, g.rot.x);
  for (let k = entero(rng, 4); k > 0; k--) r = aplicarPerm(r, g.rot.y);
  for (let k = entero(rng, 4); k > 0; k--) r = aplicarPerm(r, g.rot.z);
  return r;
};

const est = (xs) => ({ media: +(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2), max: +Math.max(...xs).toFixed(1) });

for (const N of TAMANOS) {
  const p = puzzles[N];
  const casos = casosDe(N);

  test(`${N}x${N}: tablas (conmutadores puros y setups)`, () => {
    const r = p.inicializar();
    const { tablas, orbitas } = p._interno();
    tablas.porOrbita.forEach((t, oi) => {
      if (!t) return;
      assert.ok(t.nBases > 0, `${orbitas[oi].nombre}: hay 3-ciclos puros`);
      // todos los tríos ordenados de posiciones distintas se pueden ciclar
      let alcanzables = 0;
      for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) for (let c = 0; c < 24; c++) {
        if (a !== b && b !== c && a !== c && t.coste[t.idx(a, b, c)] >= 0) alcanzables++;
      }
      assert.equal(alcanzables, 24 * 23 * 22, `${orbitas[oi].nombre}: todos los 3-ciclos`);
    });
    if (N % 2 === 0) assert.ok(tablas.pll, 'el algoritmo de paridad PLL se ha verificado');
    guardarResultado(`${N}x${N}`, { msTablas: r.ms, longitudConmutador: Math.min(...tablas.porOrbita.filter(Boolean).map((t) => t.longitudBase)) });
  });

  test(`${N}x${N}: los scrambles producen estados válidos`, () => {
    const r = probarScrambles(p, 10 + N); // usa el validador en cada scramble
    assert.equal(r.longitudMin, r.longitudMax);
  });

  test(`${N}x${N}: el solver resuelve el 100 % (${casos} casos, cubo reorientado al azar)`, async () => {
    const rng = rngConSemilla(100 + N);
    const rotar = rotarAzar(N);
    const L = [], T = [], fasesL = {}, fasesT = {};
    const scr = [], estados = [];
    for (let i = 0; i < casos; i++) {
      const s = p.generarScramble(rng);
      scr.push(s);
      estados.push(rotar(p.aplicarSecuencia(p.estadoResuelto(), s), rng));
    }
    // en paralelo (worker_threads): cada hilo genera sus tablas y resuelve los casos que le tocan
    const par = await resolverEnParalelo({ modulo: MODULO, exportar: 'crearCuboGrande', args: [N], estados });
    for (let i = 0; i < casos; i++) {
      const s = scr[i], e = estados[i];
      const { r, ms: dt } = par.resultados[i];
      assert.ok(r.ok, `caso ${i}: ${(r.errores || []).join(' | ')}`);
      // aplicar movimiento a movimiento con el modelo de pegatinas
      let x = e;
      for (const m of r.movimientos) x = p.aplicarMovimiento(x, m);
      assert.ok(p.estaResuelto(x), `caso ${i}: no queda resuelto\n${p.formatear(s)}`);
      const red = p.buscarRedundanciaSolucion(r.movimientos);
      assert.equal(red, null, `caso ${i}: ${red}`);
      // las fases cubren la solución entera, en orden y sin huecos
      let k = 0;
      for (const f of r.fases) { assert.equal(f.inicio, k); assert.ok(f.fin > f.inicio); k = f.fin; }
      assert.equal(k, r.movimientos.length);
      L.push(r.movimientos.length); T.push(dt);
      const porFase = {};
      for (const f of r.fases) porFase[f.nombre] = (porFase[f.nombre] || 0) + f.fin - f.inicio;
      for (const f of ['paridad', 'centros', 'aristas', '3x3']) {
        (fasesL[f] = fasesL[f] || []).push(porFase[f] || 0);
        (fasesT[f] = fasesT[f] || []).push((r.msFases && r.msFases[f]) || 0);
      }
    }
    const media = L.reduce((a, b) => a + b, 0) / L.length;
    const res = {
      cotaInferior: COTA_INFERIOR[N],
      cociente: +(media / COTA_INFERIOR[N]).toFixed(2),
      cotaSuperior: COTA_SUPERIOR[N],
      resueltos: `${casos}/${casos} (100.0%)`,
      casosSolver: casos,
      hilos: par.hilos,
      longitudMediaSolucion: est(L).media,
      longitudMaxSolucion: Math.max(...L),
      msMedioSolucion: est(T).media,
      msMaxSolucion: est(T).max,
      fases: Object.fromEntries(Object.keys(fasesL).map((f) => [f, {
        longitudMedia: est(fasesL[f]).media, longitudMax: Math.max(...fasesL[f]),
        msMedio: est(fasesT[f]).media, msMax: est(fasesT[f]).max,
        casosConFase: fasesL[f].filter((x) => x > 0).length,
      }])),
    };
    guardarResultado(`${N}x${N}`, res);
    comprobarLongitudes(`${N}x${N}`, media, Math.max(...L), TOPES[N]);
  });

  test(`${N}x${N}: estados imposibles (según las restricciones demostradas) y posibles`, () => {
    const { orbitas, fijos } = modeloPiezasNxN(N);
    const orb = (tipo, k = 0) => orbitas.filter((o) => o.tipo === tipo)[k];
    const base = p.aplicarSecuencia(p.estadoResuelto(), p.parsear('R U2 F\' L D B2 R\' U Rw Uw\' Fw2'));
    const inter = (e, pares) => { const r = e.slice(); for (const [a, b] of pares) [r[a], r[b]] = [e[b], e[a]]; return r; };
    const piezaInter = (e, A, B) => inter(e, A.map((f, j) => [f, B[j]]));
    const aceptaYResuelve = (e, que) => {
      const v = p.validar(e);
      assert.ok(v.valido, `${que} debería ser posible: ${v.errores.join(' | ')}`);
      const r = p.resolver(e);
      assert.ok(r.ok && p.estaResuelto(p.aplicarSecuencia(e, r.movimientos)), `${que}: se resuelve`);
    };
    const E = orb('esquinas'), W = orb('wings');
    const msgs = [];
    // esquina girada
    const g = base.slice(); const c0 = E.piezas[0]; [g[c0[0]], g[c0[1]], g[c0[2]]] = [base[c0[2]], base[c0[0]], base[c0[1]]];
    msgs.push(debeRechazar(p, g, 'girada'));
    // wing volteada en su sitio
    msgs.push(debeRechazar(p, inter(base, [W.piezas[3]]), 'posición imposible'));
    // wing inexistente (dos colores de caras opuestas): cambiar pegatinas entre la wing UF y la DF
    {
      const r0 = p.estadoResuelto();
      const uf = W.piezas.find((_, j) => W.nombresPos[j].startsWith('UF '));
      const df = W.piezas.find((pz, j) => W.nombresPos[j].startsWith('DF ') && pz.some((f) => r0[f] === 2));
      const fU = uf.find((f) => r0[f] === 2), fD = df.find((f) => r0[f] === 3);
      msgs.push(debeRechazar(p, inter(r0, [[fU, fD]]), 'no existe'));
    }
    // conteo de colores
    const cc = base.slice(); cc[0] = (cc[0] + 1) % 6;
    msgs.push(debeRechazar(p, cc, `debería haber ${N * N}`));
    // dos wings intercambiadas: POSIBLE (no hay restricción de paridad de wings)
    aceptaYResuelve(piezaInter(base, W.piezas[0], W.piezas[5]), 'dos wings intercambiadas');
    // dos centros de colores distintos intercambiados en una órbita: POSIBLE
    const C = orb('centros');
    const ci = C.piezas.findIndex((pz) => base[pz[0]] !== base[C.piezas[0][0]]);
    aceptaYResuelve(piezaInter(base, C.piezas[0], C.piezas[ci]), 'dos centros intercambiados');
    // centros de dos órbitas distintas mezclados: faltan/sobran
    const C2 = orbitas.filter((o) => o.tipo === 'centros')[1];
    if (C2) {
      const r0 = p.estadoResuelto();
      const j2 = C2.piezas.findIndex((pz) => r0[pz[0]] === 1);
      msgs.push(debeRechazar(p, inter(r0, [[C.piezas[0][0], C2.piezas[j2][0]]]), 'Faltan centros'));
    }
    if (N % 2) {
      const A = orb('aristas');
      // arista central volteada; dos aristas centrales intercambiadas; dos esquinas intercambiadas
      msgs.push(debeRechazar(p, inter(base, [A.piezas[1]]), 'volteada'));
      msgs.push(debeRechazar(p, piezaInter(base, A.piezas[0], A.piezas[1]), 'intercambiadas'));
      msgs.push(debeRechazar(p, piezaInter(base, E.piezas[0], E.piezas[1]), 'intercambiadas'));
      // centros fijos en disposición especular y no opuestos
      msgs.push(debeRechazar(p, inter(p.estadoResuelto(), [[fijos[1], fijos[4]]]), 'especular'));
      msgs.push(debeRechazar(p, inter(p.estadoResuelto(), [[fijos[0], fijos[1]]]), 'opuestos'));
    } else {
      // N par: dos esquinas intercambiadas es POSIBLE (paridad PLL) y una arista entera volteada también (paridad OLL)
      aceptaYResuelve(piezaInter(base, E.piezas[0], E.piezas[1]), 'dos esquinas intercambiadas');
      // arista UF entera volteada (todas sus wings)
      const r0 = p.estadoResuelto();
      const vol = r0.slice();
      for (const o of orbitas.filter((x) => x.tipo === 'wings')) {
        o.piezas.forEach((pz, j) => { if (o.nombresPos[j].startsWith('UF ')) { vol[pz[0]] = r0[pz[1]]; vol[pz[1]] = r0[pz[0]]; } });
      }
      aceptaYResuelve(vol, 'arista UF entera volteada');
    }
    console.log('  ' + msgs.join('\n  '));
  });
}

test('NxN: "aristas libres": las macros no mueven ningún centro ni cambian la paridad de las wings', () => {
  for (const N of [5, 6, 7].filter((n) => TAMANOS.includes(n))) {
    const p = puzzles[N];
    p.inicializar();
    const { tablas, orbitas } = p._interno();
    const { macros } = tablas.libresAristas;
    assert.ok(macros.length > 1000, `${N}x${N}: ${macros.length} macros`);
    const res = p.estadoResuelto();
    const centros = orbitas.filter((o) => o.tipo === 'centros').flatMap((o) => o.piezas.map((pz) => pz[0]));
    const wings = orbitas.filter((o) => o.tipo === 'wings');
    for (const m of macros) {
      const e = p.aplicarSecuencia(res, m.movs);
      assert.ok(centros.every((f) => e[f] === res[f]), `${N}x${N}: ${m.movs.join(' ')} mueve centros`);
      // paridad de cada órbita de wings (permutación de piezas) par
      for (const o of wings) {
        const pieza = new Map(o.piezas.map((pz, j) => [res[pz[0]] + ',' + res[pz[1]], j]));
        const perm = o.piezas.map((pz) => pieza.get(e[pz[0]] + ',' + e[pz[1]]));
        let par = 0; for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) if (perm[j] < perm[i]) par ^= 1;
        if (N % 2 === 0) assert.equal(par, 0, `${N}x${N}: ${m.movs.join(' ')} cambia la paridad de ${o.nombre}`);
      }
    }
    guardarResultado(`${N}x${N}`, { macrosAristas: macros.length });
  }
});

test('NxN: sin "aristas libres" (solo 3-ciclos) y con los conmutadores de la noche 3 sigue resolviendo', () => {
  const rng = rngConSemilla(77);
  for (const N of [5, 6, 7].filter((n) => TAMANOS.includes(n))) {
    const p = puzzles[N];
    for (const opciones of [{ aristasLibres: false }, { metodo: 'conmutadores' }]) {
      const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
      const r = p.resolver(e, opciones);
      assert.ok(r.ok && p.estaResuelto(p.aplicarSecuencia(e, r.movimientos)), `${N}x${N} ${JSON.stringify(opciones)}`);
    }
  }
});

test('NxN: estado resuelto, resuelto reorientado y validador en la orientación pintada', () => {
  for (const N of TAMANOS) {
    const p = puzzles[N];
    const r = p.resolver(p.estadoResuelto());
    assert.ok(r.ok && r.movimientos.length === 0, `${N}x${N}: resuelto -> 0 movimientos`);
    const rot = aplicarPerm(p.estadoResuelto(), geometriaNxN(N).rot.x);
    const r2 = p.resolver(rot);
    assert.ok(r2.ok && r2.movimientos.length === 0, `${N}x${N}: girado -> 0 movimientos`);
  }
});

test('NxN: cota inferior del número de Dios (OBTM) por conteo de secuencias canónicas', () => {
  // Posiciones (centros de un color indistinguibles; orientación fijada) y secuencias de
  // n movimientos: por eje, un grupo de movimientos que conmutan con j "fronteras"
  // distintas da C(N-1, j)·3^j elementos; grupos consecutivos de ejes distintos.
  const fact = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
  const binom = (n, k) => fact(n) / (fact(k) * fact(n - k));
  const posiciones = (N) => {
    const c24 = fact(24) / (fact(4) ** 6n);
    if (N % 2 === 0) return fact(7) * 3n ** 6n * fact(24) ** BigInt((N - 2) / 2) * c24 ** BigInt((N - 2) ** 2 / 4);
    return fact(8) * 3n ** 7n * fact(12) * 2n ** 10n * fact(24) ** BigInt((N - 3) / 2) * c24 ** BigInt(((N - 2) ** 2 - 1) / 4);
  };
  for (const N of TAMANOS) {
    const M = 120;
    const g = Array.from({ length: N }, (_, j) => (j === 0 ? 0n : binom(N - 1, j) * 3n ** BigInt(j)));
    const tot = new Array(M + 1).fill(0n); tot[0] = 1n;
    let gk = [1n, ...new Array(M).fill(0n)];
    for (let k = 1; ; k++) {
      const nuevo = new Array(M + 1).fill(0n);
      let alguno = false;
      gk.forEach((a, i) => { if (a) g.forEach((b, j) => { if (b && i + j <= M) { nuevo[i + j] += a * b; alguno = true; } }); });
      if (!alguno) break;
      gk = nuevo;
      for (let n = 0; n <= M; n++) tot[n] += 3n * 2n ** BigInt(k - 1) * gk[n];
    }
    const P = posiciones(N);
    let acc = 0n, cota = -1;
    for (let n = 0; n <= M; n++) { acc += tot[n]; if (acc >= P) { cota = n; break; } }
    assert.equal(cota, COTA_INFERIOR[N], `${N}x${N}: cota inferior`);
  }
});

// Repaso general (WCA-3): el segundo intento de la reducción repetía la misma búsqueda, y ~2-4 % de los scrambles acababan
// en el método de conmutadores (170-220 giros tras 9-12 s; más con una máquina lenta, porque los límites eran de reloj)
if (TAMANOS.includes(4)) test('4x4: scrambles en los que la primera búsqueda de la reducción no llega: solución corta, también con una máquina lenta', () => {
  const p = puzzles[4];
  for (const s of [
    "U F D2 B' U Dw2 F2 L2 Fw2 U2 D2 L2 Uw2 L' Rw2 Dw L B2 U Dw2 L2 Fw' L' F' L2 Rw2 Fw2 U2 B2 D B' Rw' B R D2 Rw U L2 Dw' F",
    "Uw B' D' Uw2 B' Dw' U2 B Fw Dw' Fw D F2 Lw Fw' Lw D2 Fw' L F2 U D L Fw' U2 Bw2 L' Fw' U2 Fw' U' Fw R' Lw2 Uw2 B R' D' Fw U",
    "F2 Uw Rw2 Uw B Fw2 Uw Bw2 Dw' Bw Dw' Rw2 D' Fw' Dw Rw2 Dw' Rw U F' L Dw' L2 D' F2 Bw2 Uw2 L2 Bw F2 D2 F2 Rw D L' U Dw Rw' B D'",
  ]) {
    const e = p.aplicarSecuencia(p.estadoResuelto(), p.parsear(s));
    for (const r of [p.resolver(e), conRelojLento(() => p.resolver(e))]) {
      assert.ok(r.ok);
      let x = e;
      for (const m of r.movimientos) x = p.aplicarMovimiento(x, m);
      assert.ok(p.estaResuelto(x));
      assert.equal(p.buscarRedundanciaSolucion(r.movimientos), null);
      assert.ok(r.movimientos.length <= 70, `${r.movimientos.length} giros: ${s}`);
    }
  }
});

test('NxN: a uno, dos y tres giros del resuelto (también anchos), esos mismos giros', () => {
  for (const [N, ...casos] of [[4, "L'", 'L', "Rw' Uw2 B"], [5, "Lw' Bw", 'Dw Bw Uw2'], [6, "D'", 'Lw', 'Rw2 3Uw', "Bw' 3Rw L2"], [7, '3Bw 3Rw', 'Fw 3Rw 3Fw2']]) {
    const p = puzzles[N];
    if (!p) continue; // (TAMANOS)
    for (const s of casos) {
      const e = p.aplicarSecuencia(p.estadoResuelto(), s.split(' '));
      for (const x of [e, aplicarPerm(e, geometriaNxN(N).rot.x)]) { // también sujetado de otra forma
        const r = p.resolver(x);
        assert.equal(r.movimientos.length, s.split(' ').length, `${N}x${N} ${s}: ${r.movimientos.join(' ')}`);
        assert.ok(p.estaResuelto(p.aplicarSecuencia(x, r.movimientos)));
      }
    }
  }
});

// Topes de los giros de los centros (antes del haz: 43,7 / 151,5 / 209,5 de media en 24 casos; ahora, 34 / 115 / 190)
const TOPES_CENTROS = { 5: 41, 6: 140, 7: 208 };
test('NxN: los centros por haz salen siempre, son cortos y no dependen del reloj', () => {
  for (const N of TAMANOS.filter((n) => n >= 5)) {
    const p = puzzles[N], rng = rngConSemilla(900 + N), n = casosPor(6, 2);
    let suma = 0;
    for (let i = 0; i < n; i++) {
      const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
      const traza = {}, lento = {};
      const r = p.resolver(e, { traza });
      assert.ok(r.ok, (r.errores || []).join(' | '));
      let x = e;
      for (const m of r.movimientos) x = p.aplicarMovimiento(x, m);
      assert.ok(p.estaResuelto(x), `${N}x${N}, caso ${i}: no queda resuelto`);
      assert.ok(traza.busquedaCentros > 0, `${N}x${N}, caso ${i}: el haz no llegó`);
      if (i === 0) {
        assert.ok(conRelojLento(() => p.resolver(e, { traza: lento })).ok);
        assert.equal(lento.busquedaCentros, traza.busquedaCentros, `${N}x${N}: mismos centros con el reloj lento`);
      }
      suma += traza.busquedaCentros;
    }
    assert.ok(suma / n <= TOPES_CENTROS[N], `${N}x${N}: ${(suma / n).toFixed(1)} giros de media en los centros (tope ${TOPES_CENTROS[N]})`);
  }
});

test('NxN: método de respaldo (3-ciclos) cuando la búsqueda no llega', () => {
  // sin niveles ni remate: la búsqueda de los centros falla y se resuelve con 3-ciclos
  const rng = rngConSemilla(77);
  for (const N of TAMANOS) {
    const p = puzzles[N];
    for (let i = 0; i < casosPor(3, 1); i++) {
      const e = p.aplicarSecuencia(p.estadoResuelto(), p.generarScramble(rng));
      const op = N === 4 ? { metodo: 'conmutadores' } : { centros: { niveles: 0, anchoRemate: 0 } };
      const r = p.resolver(e, op);
      assert.ok(r.ok, (r.errores || []).join(' | '));
      assert.ok(p.estaResuelto(p.aplicarSecuencia(e, r.movimientos)), `${N}x${N}: respaldo resuelve`);
    }
  }
});
