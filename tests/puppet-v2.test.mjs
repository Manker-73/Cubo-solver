// Puppet Cube V2 (oculto, en pruebas): lo que Óscar comprobó con el suyo, los giros libres contra un modelo aparte, las formas,
// el grupo de aristas y centros, scrambles y soluciones giro a giro (con los bloqueos y su sentido), validador, lo que no
// se ve, la vista separada y que no aparece en ninguna lista.
import fs from 'node:fs';
import { test } from './trozos.mjs';
import assert from 'node:assert/strict';
import { OCULTOS, REGISTRO, cargarPuzzle } from '../src/puzzles/index.js';
import { elegir, entero, rngConSemilla } from '../src/core/rng.js';
import { ordenGrupo } from '../src/core/grupo.js';
import { aplicarPerm } from '../src/core/perm.js';
import { crearEscena3D } from '../src/app/escena3d.js';
import { CONSEJOS_PUPPET_V2 } from '../src/tutoriales/consejos.js';
import { consejosVisibles, TUTORIALES_CONSEJOS } from '../src/app/secciones.js';
import { ARISTAS, CAPAS, CENTROS, ESQUINAS, UNIDADES, bloqueo, leerGiro, nombreGiro, permDe, tapadas } from '../src/puzzles/puppet-geo.js';
import { N_FORMAS, ROT_CENTROS, alMarco, MARCO_INICIAL, aGiros, desdeMarco, distanciaForma, medidas, repartoFormas, resolverMarco } from '../src/puzzles/puppet-solver.js';
import { HONDO, medidasDentro, resolverDentro } from '../src/puzzles/puppet-dentro.js';
import { probarScrambles, debeRechazar, guardarResultado, casosPor, conRelojLento } from './util.mjs';

const p = await cargarPuzzle('puppet-v2');
const tres = await cargarPuzzle('3x3');
const e0 = p.estadoResuelto();
const CUARTOS = [1, 2, -1, -2], CARAS = [...'URFDLB'], TODAS = [...'URFDLBMES'];
const ap = (texto, e = e0) => p.aplicarSecuencia(e, p.parsear(texto));
/** los giros bloqueados de un estado, según «Girar a mano» */
const bloqueados = (e) => p.girosManuales(e).flatMap((c) => c.giros.filter((g) => g.motivo).map((g) => g.mov)).sort().join(' ');
const libres = (e, capas = TODAS) => capas.flatMap((c) => CUARTOS.filter((q) => !bloqueo(e, c, q)).map((q) => nombreGiro(c, q)));

test('Puppet: oculto: con su entrada en OCULTOS (Shape Mods), y sin salir en el registro ni entre los consejos', () => {
  const e = OCULTOS.find((x) => x.id === 'puppet-v2');
  assert.equal(e.categoria, 'shapemods');
  assert.ok(!REGISTRO.some((x) => x.id === 'puppet-v2'));
  assert.ok(TUTORIALES_CONSEJOS.includes('puppet-v2'));
  assert.ok(!consejosVisibles(OCULTOS).includes('puppet-v2'));
  assert.ok(consejosVisibles([]).includes('puppet-v2'), 'publicarlo es mover su entrada');
  assert.match(p.nota, /MoYu/);
});

test('Puppet: lo comprobado con el cubo físico: qué se bloquea desde el resuelto y tras U, U\', U2 y U F', () => {
  const salvo = (l) => l.split(' ').sort().join(' ');
  assert.equal(bloqueados(e0), '');
  assert.equal(bloqueados(ap('U')), salvo("R' R2' L' L2'"));
  assert.equal(bloqueados(ap("U'")), salvo('F F2 B B2'));
  assert.equal(bloqueados(ap('U2')), salvo("R R2 R2' L L2 L2' F' F2 F2' B' B2 B2'"));
  // (D no estaba en la lista de Óscar: gira igual que U respecto a lo demás, y también lo dice el modelo aparte)
  assert.equal(bloqueados(ap('U F')), salvo("U' U2 U2' D' D2 D2' R' R2' L' L2'"));
});

test('Puppet: los giros libres son los de un modelo aparte en 3.600 estados (tests/puppet-modelo.json)', () => {
  const { paseos } = JSON.parse(fs.readFileSync(new URL('./puppet-modelo.json', import.meta.url), 'utf8'));
  let n = 0;
  for (const [texto, libresDe] of paseos) {
    let e = e0;
    p.parsear(texto).forEach((m, k) => {
      const suyos = parseInt(libresDe.slice(k * 6, k * 6 + 6), 16).toString(2).padStart(24, '0');
      const nuestros = CARAS.flatMap((c) => CUARTOS.map((q) => (bloqueo(e, c, q) ? 0 : 1))).join('');
      assert.equal(nuestros, suyos, `tras ${p.parsear(texto).slice(0, k).join(' ')}`);
      n++;
      e = p.aplicarMovimiento(e, m);
    });
  }
  assert.equal(n, 3600);
});

test('Puppet: los giros son los del 3x3, el sentido no cambia dónde acaban, y M, E y S nunca se bloquean', () => {
  const rng = rngConSemilla(1);
  // (el 3x3 de la app, con sus letras: el color de cada cara es su orden)
  for (const c of CARAS) for (const s of ['', "'", '2']) assert.deepEqual(p.aplicarMovimiento(e0, c + s), tres.aplicarMovimiento(tres.estadoResuelto(), c + s), c + s);
  for (const [c, eq] of [['M', "L' R x'"], ['E', "D' U y'"], ['S', "F' B z"]]) {
    assert.deepEqual(p.aplicarMovimiento(e0, c), tres.aplicarSecuencia(tres.estadoResuelto(), tres.parsear(eq)), c);
  }
  let e = e0;
  for (let k = 0; k < 400; k++) {
    for (const c of 'MES') for (const q of CUARTOS) assert.equal(bloqueo(e, c, q), null);
    for (const c of TODAS) assert.deepEqual(aplicarPerm(e, permDe(c + '2')), aplicarPerm(e, permDe(c + "2'")));
    for (const c of CARAS) for (const s of [1, -1]) if (!bloqueo(e, c, 2 * s)) assert.equal(bloqueo(e, c, s), null, 'media vuelta pasa por el cuarto');
    const m = elegir(rng, libres(e)), sig = p.aplicarMovimiento(e, m);
    assert.deepEqual(p.aplicarMovimiento(sig, p.invertirMovimiento(m)), e, 'se puede deshacer por donde vino');
    e = sig;
  }
  const u = ap('U');
  assert.throws(() => p.aplicarMovimiento(u, "R'"), /R no puede dar un cuarto en sentido antihorario: la esquina .* choca con la esquina/);
  assert.deepEqual(p.parsear("R2' U’ F'2"), ["R2'", "U'", "F2'"]);
});

test('Puppet: las piezas llenan el cubo de 4x4x4: siete esquinas agrandadas (tres de 2x2, tres en L y una más grande)', () => {
  // unidades que sobresalen del 3x3 de dentro, por esquina: 7 (2x2x2 − 1) la grande…
  const n = UNIDADES.map((u) => u.length).sort((a, b) => a - b);
  assert.equal(n.reduce((a, b) => a + b) + 27 - (n[0] ? 8 : 0), 64, n.join());
  // escondidas en el resuelto: tres aristas (DB, DL, BL) y tres centros (D, B, L)
  const t = tapadas(e0);
  assert.deepEqual(CENTROS.filter((i) => t.has(i)).map((i) => 'URFDLB'[Math.floor(i / 9)]).join(''), 'DLB');
  assert.deepEqual(ARISTAS.filter((a) => a.every((i) => t.has(i))).map((a) => a.map((i) => 'URFDLB'[Math.floor(i / 9)]).join('')).sort(), ['BL', 'DB', 'DL']);
});

test('Puppet: 474.264 formas de 3.674.160, todas a 21 giros o menos, y 9 a un giro', () => {
  const r = repartoFormas();
  assert.equal(N_FORMAS, 3674160);
  assert.equal(r.reduce((a, b) => a + b), 474264);
  assert.equal(r.length, 22);
  assert.equal(r[0], 1); assert.equal(r[1], 9);
});

test('Puppet: con las esquinas en su sitio, las aristas y los centros se mueven de 24·12!·2¹⁰ maneras (Schreier–Sims)', () => {
  const rng = rngConSemilla(1), lib = [...CENTROS, ...ARISTAS.flat()], lazos = [['M'], ['E'], ['S']];
  // lazos: un paseo al azar, una capa del medio y el paseo al revés
  for (let k = 0; k < 40; k++) {
    let e = e0;
    const m = [];
    for (let i = 0; i < 1 + (k % 8); i++) { m.push(elegir(rng, libres(e, CARAS))); e = p.aplicarMovimiento(e, m.at(-1)); }
    const l = [...m, elegir(rng, ['M', 'E', 'S']), ...p.invertir(m)];
    assert.deepEqual(ESQUINAS.flat().map((i) => p.aplicarSecuencia(e0, l)[i]), ESQUINAS.flat().map((i) => e0[i]), 'la forma vuelve');
    lazos.push(l);
  }
  const perms = lazos.map((l) => { const P = l.reduce((x, m) => aplicarPerm(x, permDe(m)), e0.map((_, i) => i)); return lib.map((i) => lib.indexOf(P[i])); });
  assert.ok(perms.every((x) => x.every((y) => y >= 0)));
  assert.equal(ordenGrupo(perms), 24n * 479001600n * 1024n);
});

const esMedio = (m) => 'MES'.includes(m[0]), esquinasBien = (e) => p.puppet.distancia(e) === 0;
/** Giros de cara y de M, E y S. */
const cuenta = (l) => { const medios = l.filter(esMedio).length; return { caras: l.length - medios, medios }; };
/** Lo de la fase 2: desde el cubo, nunca más de una capa fuera de su sitio. */
const unaCapa = (e, movs) => movs.reduce((x, m) => { const y = p.aplicarMovimiento(x, m); assert.ok(p.puppet.distancia(y) <= 1, 'una sola capa girada'); return y; }, e);

/** Aplica giro a giro: aplicarMovimiento lanza si alguno está bloqueado en su sentido. */
const seguir = (e, movs, que) => movs.reduce((x, m) => { const { capa, cuartos } = leerGiro(m); assert.equal(bloqueo(x, capa, cuartos), null, `${que}: ${m} bloqueado en ${movs.join(' ')}`); return p.aplicarMovimiento(x, m); }, e);

test('Puppet: scrambles y soluciones, giro a giro y sin ninguno bloqueado; el scramble deja el estado sorteado, siempre deformado', { timeout: 3600000 }, () => {
  p.inicializar();
  assert.ok(medidas().mb + medidasDentro().mb < 20, 'tablas de menos de 20 MB');
  const rng = rngConSemilla(9), n = casosPor(100, 10), s = [], r = [], r1 = [], c2 = [], m2 = [];
  for (let k = 0; k < n; k++) {
    const { estado, movimientos } = p.puppet.scrambleDetallado(rng);
    const e = seguir(e0, movimientos, 'scramble');
    // (el estado sorteado tiene la esquina pequeña en URF; el del scramble, el puzzle sujeto de otra manera)
    assert.equal(p.puppet.distancia(e), p.puppet.distancia(estado));
    assert.ok(p.puppet.distancia(e) > 0, 'deformado');
    assert.equal(p.buscarRedundancia(movimientos), null, movimientos.join(' '));
    const sol = p.resolver(e);
    assert.ok(sol.ok);
    assert.ok(p.estaResuelto(seguir(e, sol.movimientos, 'solución')));
    assert.ok(sol.fases.every((f, i) => f.inicio === (i ? sol.fases[i - 1].fin : 0)) && sol.fases.at(-1).fin === sol.movimientos.length);
    // fase 1: los giros justos, todos de cara, y acaba en cubo; fase 2: una sola capa fuera de su sitio cada vez
    const { en, faltan } = sol.parada, fase1 = sol.movimientos.slice(0, en), fase2 = sol.movimientos.slice(en), cubo = p.aplicarSecuencia(e, fase1);
    assert.equal(faltan, false);
    assert.equal(en, p.puppet.distancia(e));
    assert.ok(!fase1.some(esMedio) && esquinasBien(cubo));
    unaCapa(cubo, fase2);
    const c = cuenta(fase2);
    s.push(movimientos.length); r.push(sol.movimientos.length); r1.push(en); c2.push(c.caras); m2.push(c.medios);
  }
  const media = (l) => +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1);
  guardarResultado('puppet-v2', { n, scramble: { media: media(s), max: Math.max(...s) }, solucion: { media: media(r), max: Math.max(...r) }, fase1: { media: media(r1), max: Math.max(...r1) }, fase2: { caras: media(c2), carasMax: Math.max(...c2), medios: media(m2), mediosMax: Math.max(...m2) } });
  assert.ok(Math.max(...c2) <= 9 && media(c2) < 7, `${c2}`);
  assert.ok(Math.max(...s, ...r) <= 45);
  probarScrambles(p, 1, 2);
});

test('Puppet: cerca del cubo, el buscador de los scrambles acaba enseguida y con no más giros que la mezcla', { timeout: 3600000 }, () => {
  // (sin el lazo vacío en la tabla, L' D M E S2 M tardaba más de un minuto)
  const rng = rngConSemilla(12), probar = (movs) => {
    const e = p.aplicarSecuencia(e0, movs), s = alMarco(e), { nodos, miradas, pasos } = resolverMarco(s), l = aGiros(s.forma, pasos, s.marco);
    assert.ok(p.estaResuelto(seguir(e, l, 'cerca')));
    assert.ok(l.length <= movs.length, `${movs.join(' ')}: ${l.join(' ')}`);
    assert.ok(p.estaResuelto(seguir(e, p.resolver(e).movimientos, 'cerca, en dos fases')));
    assert.ok(nodos < 3e6 && miradas < 6e6, `${movs.join(' ')}: ${nodos} nodos y ${miradas} mitades`);
  };
  for (const s of ["L' D M E S2 M", "U M E' S M2 U'", 'M E S', 'U']) probar(p.parsear(s));
  for (let n = 2; n <= 8; n++) for (let k = 0; k < casosPor(20, 4); k++) {
    let e = e0;
    const m = [];
    while (m.length < n) { const x = elegir(rng, libres(e).filter((y) => y[0] !== m.at(-1)?.[0])); m.push(x); e = p.aplicarMovimiento(e, x); }
    probar(m);
  }
});

/** Un cubo formado con lo de dentro al azar. */
function dentroAlAzar(rng) {
  for (;;) { const a = alMarco(p.estadoAleatorio(rng)), e = desdeMarco(0, a.aristas, a.centros); if (p.puppet.analizar(e).posibles) return e; }
}
test('Puppet: con el cubo formado y lo de dentro mezclado, pocos nodos, una sola capa fuera de su sitio y pocos giros de cara', { timeout: 3600000 }, () => {
  const rng = rngConSemilla(7);
  for (let k = 0; k < casosPor(40, 6); k++) {
    const e = dentroAlAzar(rng), { nodos, caras, medios } = resolverDentro(alMarco(e)), r = p.resolver(e);
    assert.ok(nodos < 8e6, `${nodos} nodos`);
    assert.equal(r.parada, undefined, 'sin parada: ya está en la fase 2');
    assert.ok(p.estaResuelto(seguir(e, r.movimientos, 'lo de dentro')));
    unaCapa(e, r.movimientos);
    assert.deepEqual(cuenta(r.movimientos), { caras, medios });
    assert.ok(caras <= 9 && medios <= 20);
  }
});

test('Puppet: la fase 2 nunca lleva más giros de cara que un camino conocido, ni más de M, E y S con los mismos', { timeout: 3600000 }, () => {
  // idas y vueltas con una sola capa fuera de su sitio: el estado se arregla con ellas al revés
  const rng = rngConSemilla(21);
  let justos = 0;
  for (let k = 0; k < casosPor(300, 60); k++) {
    const n = 2 + (k % (HONDO + 1)), l = [];
    let capa = '', girada = 0;
    const medios = () => { for (let q = entero(rng, 3); q > 0; q--) l.push(elegir(rng, [...'MES']) + elegir(rng, ['', "'", '2'])); };
    for (let i = 0; i < n; i++) {
      medios();
      if (!girada) capa = elegir(rng, CARAS);
      // al último cuarto se vuelve al cubo; si la capa ya está en casa y solo queda uno, no hay ida y vuelta: se acaba
      if (!girada && i === n - 1) break;
      const hasta = i === n - 1 ? 0 : elegir(rng, [0, 1, 2, 3].filter((x) => x !== girada));
      l.push(capa + ['', '', '2', "'"][(hasta - girada + 4) % 4]); girada = hasta;
    }
    medios();
    const e = seguir(e0, l, 'ida y vuelta');
    assert.ok(esquinasBien(e));
    const s = alMarco(e), r = resolverDentro(s), suya = cuenta(l), giros = aGiros(0, r.pasos, s.marco);
    assert.ok(p.estaResuelto(seguir(e, giros, 'fase 2')));
    assert.ok(r.caras <= suya.caras, `${l.join(' ')}: ${giros.join(' ')}`);
    if (r.caras === suya.caras) { justos++; assert.ok(r.medios <= suya.medios, `${l.join(' ')}: ${giros.join(' ')}`); }
  }
  assert.ok(justos > 5);
});

test('Puppet: con capas del medio arrastradas en la fase 1 se acaba igual en el cubo, y corrigiendo lo de dentro se llega al resuelto', { timeout: 3600000 }, () => {
  const rng = rngConSemilla(31);
  let arrastres = 0, distintos = 0;
  for (let k = 0; k < casosPor(60, 10); k++) {
    const e = p.estadoAleatorio(rng), sol = p.resolver(e);
    if (!sol.parada) continue;
    const { en } = sol.parada;
    let real = e;
    for (const m of sol.movimientos.slice(0, en)) {
      real = seguir(real, [m], 'fase 1');
      if (entero(rng, 4) === 0) { real = p.aplicarMovimiento(real, { R: 'M', L: 'M', U: 'E', D: 'E', F: 'S', B: 'S' }[m[0]] + elegir(rng, ['', "'", '2'])); arrastres++; }
    }
    assert.ok(esquinasBien(real), 'el cubo se forma igual');
    if (real.join() !== p.aplicarSecuencia(e, sol.movimientos.slice(0, en)).join()) distintos++;
    // corrige lo que ve (lo tapado, sin saber) y sigue; lo que falta se pregunta girando solo M, E y S
    let visto2 = visto(real);
    for (let q = 0; ; q++) {
      assert.ok(q < 12);
      const r = p.resolver(visto2);
      assert.ok(r.ok && !r.parada);
      real = seguir(real, r.movimientos, 'fase 2');
      if (!r.pregunta) break;
      assert.ok(r.movimientos.every(esMedio), 'para mirar, solo M, E y S');
      visto2 = p.aplicarSecuencia(p.puppet.analizar(visto2).estado, r.movimientos);
      visto2[r.pregunta.pegatina] = real[r.pregunta.pegatina];
    }
    assert.ok(p.estaResuelto(real));
  }
  assert.ok(arrastres > 5 && distintos > 3);
});

test('Puppet: la solución no depende del reloj', { timeout: 3600000 }, () => {
  const e = ap('U F R2 M U E S');
  assert.deepEqual(conRelojLento(() => p.resolver(e)).movimientos, p.resolver(e).movimientos);
});

test('Puppet: el validador distingue lo imposible de lo que solo se alcanza forzando', () => {
  const con = (cambios, e = e0) => Object.assign(e.slice(), cambios), ciclo = (f, e = e0) => con({ [f[0]]: e[f[2]], [f[1]]: e[f[0]], [f[2]]: e[f[1]] }, e);
  const cambiar = (a, b, e = e0) => con(Object.fromEntries(a.flatMap((i, k) => [[i, e[b[k]]], [b[k], e[i]]])), e);
  assert.equal(p.validar(e0).valido, true);
  assert.equal(p.validar(ap("U F M' S2 U E")).valido, true);
  debeRechazar(p, con({ [ESQUINAS[3][0]]: -1 }), 'Faltan esquinas');
  debeRechazar(p, ciclo(ESQUINAS[2]), 'esquina girada en su sitio');
  debeRechazar(p, con({ [ESQUINAS[0][0]]: 3 }), 'no existe');
  debeRechazar(p, con(Object.fromEntries(ESQUINAS[1].map((i, k) => [i, e0[ESQUINAS[0][k]]]))), 'repetida');
  debeRechazar(p, cambiar([ARISTAS[0][0]], [ARISTAS[0][1]]), 'arista volteada');
  debeRechazar(p, cambiar(ARISTAS[0], ARISTAS[1]), 'dos piezas cambiadas');
  debeRechazar(p, con({ [ARISTAS[0][0]]: (e0[ARISTAS[0][1]] + 3) % 6 }), 'no existe');
  debeRechazar(p, con({ [CENTROS[0]]: 1 }), 'dos centros del mismo color');
  debeRechazar(p, cambiar([CENTROS[0]], [CENTROS[1]]), 'centros no pueden estar así');
  debeRechazar(p, e0.slice(1), 'no es de este puzzle');
  // posible, pero sin camino: las formas que no salen al recorrerlas todas
  const rng = rngConSemilla(4);
  for (let k = 0; k < 20;) {
    const f = entero(rng, N_FORMAS);
    if (distanciaForma(f) >= 0) continue;
    k++;
    const orden = ARISTAS.map((_, i) => i * 2), a = desdeMarco(f, orden, 0);
    // (con una paridad u otra de las aristas, el estado existe)
    const e = [a, cambiar(ARISTAS[0], ARISTAS[1], a)].find((x) => p.puppet.analizar(x).posibles);
    debeRechazar(p, e, 'sin forzar un giro bloqueado');
  }
});

/** Lo que se ve de un estado con el cubo junto. */
const visto = (e) => { const t = tapadas(e); return e.map((c, i) => (t.has(i) ? -1 : c)); };

test('Puppet: con piezas sin ver, cuenta los repartos posibles igual que probándolos todos, y completa lo que solo admite uno', () => {
  // en el resuelto se esconden tres aristas y tres centros: los repartos, uno a uno, con el validador
  const contar = (e) => {
    const huecos = ARISTAS.filter((a) => a.some((i) => !(e[i] >= 0)));
    const puestas = ARISTAS.filter((a) => a.every((i) => e[i] >= 0)).map((a) => a.map((i) => e[i]).sort().join());
    const faltan = ARISTAS.map((a) => a.map((i) => e0[i])).filter((c) => !puestas.includes(c.slice().sort().join()));
    const impar = (l) => l.reduce((s, a, i) => s + l.slice(i + 1).filter((b) => b < a).length, 0) % 2;
    const nombres = ARISTAS.map((a) => a.map((i) => e0[i]).join()), esquinas = impar(ESQUINAS.map((h) => ESQUINAS.findIndex((g) => g.map((i) => e0[i]).sort().join() === h.map((i) => e[i]).sort().join())));
    const centros = ROT_CENTROS.filter((r) => CENTROS.every((i, j) => !(e[i] >= 0) || e[i] === r[j]));
    let n = 0;
    const poner = (x, k, resto) => {
      if (k === huecos.length) {
        // un número par de aristas al revés, y el orden de todo junto, par
        const l = ARISTAS.map((a) => { const c = a.map((i) => x[i]), d = nombres.indexOf(c.join()); return d >= 0 ? [d, 0] : [nombres.indexOf(c.reverse().join()), 1]; });
        if (l.reduce((s, a) => s + a[1], 0) % 2 === 0) n += centros.filter((r) => (impar(l.map((a) => a[0])) + impar(r) + esquinas) % 2 === 0).length;
        return;
      }
      resto.forEach((c, j) => { for (const [a, b] of [c, [c[1], c[0]]]) {
        const [i, h] = huecos[k];
        if ((e[i] >= 0 && e[i] !== a) || (e[h] >= 0 && e[h] !== b)) continue;
        poner(Object.assign(x.slice(), { [i]: a, [h]: b }), k + 1, resto.filter((_, m) => m !== j));
      } });
    };
    poner(e, 0, faltan);
    return n;
  };
  for (const e of [visto(e0), visto(ap('M')), visto(ap('E S')), Object.assign(e0.slice(), { [ARISTAS[0][0]]: -1, [CENTROS[2]]: -1 })]) {
    assert.equal(p.puppet.analizar(e).posibles, contar(e));
  }
  const falta = Object.assign(e0.slice(), { [ARISTAS[0][0]]: -1, [CENTROS[2]]: -1 });
  assert.deepEqual(p.puppet.analizar(falta), { ...p.puppet.analizar(falta), posibles: 1, estado: e0 });
});

test('Puppet: con lo que se ve por fuera, o solo con las esquinas, primero la fase 1; en la parada se dice lo que se ve, y lo demás se pregunta', { timeout: 3600000 }, () => {
  p.inicializar();
  const rng = rngConSemilla(6), n = casosPor(12, 3);
  for (let k = 0; k < n; k++) {
    let real = p.estadoAleatorio(rng), preguntas = 0;
    let e = k % 2 ? visto(real) : real.map((c, i) => (ESQUINAS.flat().includes(i) ? c : -1));
    if (!esquinasBien(real)) {
      const r = p.resolver(e);
      const { mira } = r.parada;
      assert.deepEqual(r.parada, { en: p.puppet.distancia(real), faltan: true, mira });
      assert.equal(r.movimientos.length, r.parada.en);
      assert.ok(!r.movimientos.some(esMedio));
      real = seguir(real, r.movimientos, 'fase 1, sin saber lo de dentro');
      assert.ok(esquinasBien(real));
      // lo de dentro se ve justo por las tres caras hacia las que se gira la vista
      const caras = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]].map((v) => v.some((x, j) => x && x === mira[j]));
      CENTROS.forEach((i, j) => assert.equal(tapadas(real).has(i), !caras[j]));
      // con el cubo formado solo quedan tapados tres centros y tres aristas
      const t = tapadas(real);
      assert.equal(CENTROS.filter((i) => t.has(i)).length, 3);
      assert.equal(ARISTAS.filter((a) => a.every((i) => t.has(i))).length, 3);
      e = visto(real);
    }
    for (;;) {
      const r = p.resolver(e);
      assert.ok(r.ok);
      const sig = seguir(real, r.movimientos, 'con piezas sin ver');
      if (!r.pregunta) { assert.ok(p.estaResuelto(sig)); break; }
      const { pegatina, colores, posibles, lugar } = r.pregunta;
      assert.ok(posibles > 1 && colores.length > 1 && lugar);
      assert.ok(colores.includes(sig[pegatina]), 'el color de verdad está entre los que ofrece');
      assert.ok(!tapadas(sig).has(pegatina), 'se pregunta por algo que ya se ve');
      e = p.aplicarSecuencia(p.puppet.analizar(e).estado, r.movimientos);
      assert.ok(e.every((c, i) => c < 0 || c === sig[i]), 'lo deducido es verdad');
      e[pegatina] = sig[pegatina];
      real = sig;
      assert.ok(++preguntas <= 12);
    }
    assert.ok(preguntas > 0);
  }
  // guiado: pide lo que se ve y falta, y con todo puesto, nada
  const e = p.estadoAleatorio(rng), g = p.colocarPiezas.guiado, soloEsquinas = e.map((c, i) => (ESQUINAS.flat().includes(i) ? c : -1));
  assert.deepEqual(g.analizar(e0.map(() => -1)).errores, []);
  const a = g.analizar(soloEsquinas), t = tapadas(e);
  assert.equal(a.basta, true, 'con las esquinas ya se puede empezar');
  assert.ok(a.porDecir.length > 5 && a.porDecir.every((i) => !t.has(i)));
  assert.deepEqual(g.analizar(visto(e)).porDecir, []);
});

test('Puppet: vista separada: cada esquina se aleja en diagonal de su hueco y las piezas de dentro no se mueven; lo tapado, más pequeño', () => {
  const e = ap('U F R'), v = p.vista3D(e), escena = crearEscena3D(p.paleta), t = tapadas(e);
  assert.ok(v.geometria.separable);
  escena.mostrar(v);
  for (const q of v.geometria.pegatinas) {
    if (q.indice == null) continue;
    const esq = ESQUINAS.find((f) => f.includes(q.indice));
    if (!esq) { assert.ok(!q.desplazar || q.desplazar.every((x) => !x)); continue; }
    // hacia fuera por las tres caras del hueco, lo mismo en cada una
    const hacia = [0, 1, 2].map((k) => esq.reduce((s, i) => s + [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]][Math.floor(i / 9)][k], 0));
    const [x, y, z] = q.desplazar.map((d, k) => d * hacia[k]);
    assert.ok(x > 0 && Math.abs(x - y) < 1e-9 && Math.abs(x - z) < 1e-9);
  }
  // se distinguen las tapadas
  for (const q of v.geometria.pegatinas) if (q.indice != null && !ESQUINAS.flat().includes(q.indice)) assert.equal(!!q.encoger, t.has(q.indice), String(q.indice));
  assert.equal(escena.separacion, 0);
  escena.separar(1);
  assert.ok(escena.separacion > 0);
});

test('Puppet: la nota, la notación y cada capa se explican; el eje de cada capa es el suyo', () => {
  assert.match(p.leyendaNotacion().texto, /U2'/);
  for (const c of TODAS) assert.ok(CAPAS[c]);
  assert.match(p.descripcion, /sujeta la capa del medio/);
});

test('Puppet: los consejos van en el orden de las dos fases, con el aviso de sujetar la capa del medio', () => {
  const titulos = CONSEJOS_PUPPET_V2.partes[0].etapas.map((x) => x.titulo), orden = ['Sujeta la capa del medio', 'Fase 1: las esquinas', 'La parada: mira lo de dentro', 'Fase 2: aristas y centros'].map((x) => titulos.indexOf(x));
  assert.ok(orden[0] >= 0 && orden.every((x, i) => !i || x > orden[i - 1]), titulos.join(' / '));
});
