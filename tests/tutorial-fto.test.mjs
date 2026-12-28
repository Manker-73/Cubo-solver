// Tutorial del FTO: el método está completo. Un robot sigue las etapas del tutorial tal como están escritas, solo con sus
// algoritmos (los lee del tutorial, por su nombre) y sus reglas, desde scrambles al azar, y tiene que llegar al resuelto.
// Además, lo que dicen los textos de las piezas (cuántas, dónde van, qué grupos de caras) y, para esquinas y triángulos,
// que los casos que puede dejar la etapa anterior están todos cubiertos, sin depender del azar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { TUTORIAL_FTO } from '../src/tutoriales/fto.js';
import { rngConSemilla } from '../src/core/rng.js';
import { CARAS, ESQUINAS, ARISTAS, TRI_A, TRI_B, OPUESTA, TETRADA_A, TETRADA_B } from '../src/puzzles/fto-geo.js';
import { casosPor, guardarResultado } from './util.mjs';

const p = await cargarPuzzle('fto');
const geo = p.geo;
const R0 = p.estadoResuelto();
const ID = R0.map((_, i) => i);
const caraDe = geo.pegatinas.map((x) => x.cara);
const letra = (m) => m.replace("'", '');
const inversa = (movs) => movs.slice().reverse().map((m) => p.invertirMovimiento(m));
const aplicar = (e, movs) => movs.reduce((x, m) => p.aplicarMovimiento(x, m), e);

/** Las 24 formas de sujetarlo: qué cara de verdad es cada letra del tutorial. */
const FORMAS = geo.rotaciones.map((R) => Object.fromEntries(CARAS.map((c, f) => [c, CARAS[caraDe[R[caraDe.indexOf(f)]]]])));
const ESTANDAR = FORMAS.find((h) => CARAS.every((c) => h[c] === c));
const sujetar = (h, movs) => movs.map((m) => h[letra(m)] + (m.endsWith("'") ? "'" : ''));

// ---------- piezas por el nombre de sus caras ----------
const nombre = (l) => l.slice().sort().join('-');
const deCaras = (lista) => new Map(lista.map((x) => [nombre(x.caras.map((f) => CARAS[f])), x.pegatinas]));
const E = deCaras(ESQUINAS), A = deCaras(ARISTAS);
/** Triángulo de una cara junto al vértice que comparte con otras dos. */
const T = new Map([...TRI_A, ...TRI_B].map((t) => {
  const c = CARAS[caraDe[t.pegatinas[0]]];
  return [`${c}:${nombre(t.caras.map((f) => CARAS[f]).filter((x) => x !== c))}`, t.pegatinas[0]];
}));
const triangulo = (h, cara, a, b) => { const i = T.get(`${h[cara]}:${nombre([h[a], h[b]])}`); assert.notEqual(i, undefined); return i; };
/** Pieza (por sus colores) que hay en un sitio. */
const enSitio = (e, pegs) => nombre(pegs.map((i) => CARAS[e[i]]));
const donde = (e, mapa, pieza) => [...mapa].find(([, pegs]) => enSitio(e, pegs) === pieza)[0];
const bien = (e, pegs) => pegs.every((i) => e[i] === R0[i]);

// ---------- los algoritmos, leídos del tutorial ----------
const etapas = TUTORIAL_FTO.partes[0].etapas;
const alg = (texto) => {
  const a = etapas.flatMap((x) => x.algoritmos || []).find((x) => x.nombre === texto);
  assert.ok(a, `el tutorial no tiene «${texto}»`);
  return p.parsear(a.alg);
};
const ALG = {
  derecha: alg('Al hueco de la derecha'), izquierda: alg('Al hueco de la izquierda'),
  esquinas: ['Cruzadas', 'De una cara', 'De una cara, al revés'].map(alg),
  girar: alg('Girar dos esquinas'),
  subirIzq: alg('Subir por la izquierda'), subirDer: alg('Subir por la derecha'),
};
/** Con el blanco arriba, la forma que deja la cara `f` delante. */
const conDelante = (f) => FORMAS.find((h) => h.U === 'U' && h.F === f);

/** Ciclos de tres esquinas de los algoritmos en las 24 formas de sujetarlo: 'x>y>z' → giros. */
const CICLOS = new Map();
for (const movs of ALG.esquinas) for (const h of FORMAS) {
  const m = sujetar(h, movs), r = aplicar(ID, m);
  const va = new Map();
  for (const [a, pegs] of E) { const de = [...E].find(([, q]) => q.includes(r[pegs[0]]))[0]; if (de !== a) va.set(de, a); }
  assert.equal(va.size, 3);
  for (const x of va.keys()) CICLOS.set([x, va.get(x), va.get(va.get(x))].join('>'), m);
}

/** Resuelve siguiendo el tutorial. Devuelve los giros de cada etapa. */
function seguirTutorial(e0) {
  let e = e0;
  const giros = [];
  const hacer = (movs) => { e = aplicar(e, movs); giros.at(-1).push(...movs); };
  const etapa = (comprobar) => { if (giros.length) comprobar(); giros.push([]); };
  const LADOS = ['F', 'BR', 'BL'];

  // 1. Aristas amarillas
  etapa();
  for (const f of LADOS) {
    const pieza = nombre(['D', f]), h = conDelante(f);
    let s = donde(e, A, pieza);
    if (s === pieza) continue;
    if (s.split('-').includes('D')) { hacer([s.split('-').find((c) => c !== 'D')]); s = donde(e, A, pieza); }
    // a un lado de F, girando solo caras que no tocan las aristas amarillas
    const meta = [nombre([h.F, h.R]), nombre([h.F, h.L])];
    let cola = [[]], camino = null;
    while (!camino) {
      const sig = [];
      for (const c of cola) {
        if (meta.includes(donde(aplicar(e, c), A, pieza))) { camino = c; break; }
        for (const m of ['U', 'R', 'L', 'B']) sig.push([...c, m], [...c, m + "'"]);
      }
      cola = sig;
      assert.ok(camino || cola[0].length <= 3, 'la arista amarilla no llega a un lado de F');
    }
    hacer(camino);
    hacer(sujetar(h, [donde(e, A, pieza) === meta[0] ? 'F' : "F'"]));
    assert.equal(donde(e, A, pieza), pieza);
  }
  const amarillas = () => LADOS.forEach((f) => assert.ok(bien(e, A.get(nombre(['D', f])))));

  // 2. Aristas de los lados, y el giro de U que falta
  etapa(amarillas);
  const HUECOS = LADOS.flatMap((f) => { const h = conDelante(f); return [[nombre([h.F, h.R]), h, ALG.derecha], [nombre([h.F, h.L]), h, ALG.izquierda]]; });
  for (let i = 0; HUECOS.some(([s]) => !bien(e, A.get(s))); i++) {
    assert.ok(i < 12, 'las aristas de los lados no acaban');
    const enU = HUECOS.find(([s]) => donde(e, A, s).split('-').includes('U'));
    const [s, h, movs] = enU || HUECOS.find(([x]) => !bien(e, A.get(x)));
    if (enU) while (donde(e, A, s) !== nombre(['U', h.B])) hacer(donde(e, A, s) === nombre(['U', h.R]) ? ["U'"] : ['U']);
    hacer(sujetar(h, movs));
    if (enU) assert.ok(bien(e, A.get(s)), 'la arista entra bien a la primera');
  }
  const aristas = () => [...A.values()].forEach((x) => assert.ok(bien(e, x), 'aristas resueltas'));
  for (const m of [['U'], ["U'"]]) if (![...A.values()].every((x) => bien(e, x)) && [...A.values()].every((x) => bien(aplicar(e, m), x))) hacer(m);

  // 3. Esquinas en su sitio: x a su sitio y, una tercera, otra que tampoco esté bien
  etapa(() => { amarillas(); aristas(); });
  const mal = () => [...E.keys()].filter((s) => enSitio(e, E.get(s)) !== s);
  for (let i = 0; mal().length; i++) {
    assert.ok(i < 4, 'más de cuatro veces');
    const antes = mal(), x = antes[0], y = enSitio(e, E.get(x)), z = antes.find((s) => s !== x && s !== y);
    hacer(CICLOS.get([x, y, z].join('>')));
    assert.ok(!mal().includes(y) && mal().every((s) => antes.includes(s)), 'coloca una y no pierde ninguna');
  }

  // 4. Girar las esquinas, de dos en dos
  etapa(() => { aristas(); assert.equal(mal().length, 0); });
  const giradas = () => [...E.keys()].filter((s) => !bien(e, E.get(s)));
  const vecinas = (a, b) => a.split('-').filter((c) => b.split('-').includes(c)).length === 2;
  const girar = (a, b) => hacer(sujetar(FORMAS.find((h) => nombre([h.U, h.F, h.R, h.L]) === a && nombre([h.U, h.R, h.B, h.BR]) === b), ALG.girar));
  for (let i = 0; giradas().length; i++) {
    assert.ok(i < 4, 'más de cuatro veces');
    const l = giradas();
    assert.equal(l.length % 2, 0);
    const par = l.flatMap((a) => l.filter((b) => vecinas(a, b)).map((b) => [a, b]))[0] || [l[0], [...E.keys()].find((b) => vecinas(l[0], b))];
    girar(...par);
  }

  // 5. Triángulos: la cara de arriba, la de delante, los giros de preparación y la secuencia de un lado
  etapa(() => { aristas(); assert.equal(giradas().length, 0); });
  let veces = 0;
  for (const grupo of [TETRADA_A, TETRADA_B]) {
    const buenos = () => [...T.values()].filter((i) => e[i] === R0[i]);
    for (;;) {
      const opciones = [];
      for (const U of grupo) for (const F of grupo) {
        const h = FORMAS.find((x) => x.U === U && x.F === F);
        if (U === F) continue;
        const color = CARAS.indexOf(U);
        for (const [movs, lado, atras] of [[ALG.subirIzq, 'L', ['L', 'B']], [ALG.subirDer, 'R', ['R', 'B']]]) {
          for (const f of [[], ['F'], ["F'"]]) for (const u of [[], ['U'], ["U'"]]) {
            const previa = sujetar(h, [...f, ...u]), x = aplicar(e, previa);
            // abajo, a ese lado, un triángulo de la cara de arriba; el que sale de arriba no es de los suyos
            if (x[triangulo(h, 'F', lado, 'D')] === color && x[triangulo(h, 'U', ...atras)] !== color) opciones.push([...previa, ...sujetar(h, movs), ...inversa(previa)]);
          }
        }
      }
      if (!opciones.length) break;
      const antes = buenos();
      hacer(opciones.sort((a, b) => a.length - b.length)[0]);
      veces++;
      assert.ok(antes.every((i) => e[i] === R0[i]) && buenos().length > antes.length, 'entra uno bueno y no se estropea ninguno');
    }
  }
  assert.ok(p.estaResuelto(e), 'resuelto');
  return { etapas: giros.map((x) => x.length), movimientos: giros.flat(), veces };
}

test('tutorial FTO: siguiendo solo sus etapas y algoritmos se resuelve desde cualquier scramble', { timeout: 600000 }, () => {
  const rng = rngConSemilla(12), n = casosPor(400, 100);
  const suma = [0, 0, 0, 0, 0];
  let max = 0, veces = 0;
  for (let i = 0; i < n; i++) {
    // unos cuantos de estado aleatorio (los de la app) y los demás, 60 giros al azar
    const scramble = i < 20 ? p.generarScramble(rng) : Array.from({ length: 60 }, () => CARAS[Math.floor(rng() * 8)] + (rng() < 0.5 ? "'" : ''));
    const e = aplicar(R0, scramble);
    const r = seguirTutorial(e);
    assert.ok(p.estaResuelto(aplicar(e, r.movimientos)), scramble.join(' '));
    r.etapas.forEach((x, k) => { suma[k] += x; });
    max = Math.max(max, r.movimientos.length);
    veces += r.veces;
  }
  const media = suma.map((x) => +(x / n).toFixed(1));
  guardarResultado('tutorial-fto', { metodo: { casos: n, girosPorEtapa: media, media: +media.reduce((a, b) => a + b).toFixed(1), max, secuenciasDeTriangulos: +(veces / n).toFixed(1) } });
  assert.deepEqual(seguirTutorial(R0).movimientos, [], 'resuelto: nada que hacer');
});

test('tutorial FTO: los algoritmos de esquinas cubren los 40 ciclos de tres, y cada pareja de caras de un grupo se puede tener arriba y delante', () => {
  // tres esquinas cualesquiera, en los dos sentidos: 20 · 2, contados tres veces (por cuál se empieza)
  assert.equal(CICLOS.size, 120);
  const N = [...E.keys()];
  for (const x of N) for (const y of N) for (const z of N) if (new Set([x, y, z]).size === 3) assert.ok(CICLOS.has([x, y, z].join('>')));
  // «Cruzadas» sirve para los dos sentidos; «De una cara» necesita el suyo al revés: sin él faltan 8
  const ciclosDe = (algs) => { const s = new Set(); for (const [k, m] of CICLOS) if (algs.some((a) => FORMAS.some((h) => sujetar(h, a).join() === m.join()))) s.add(k); return s.size / 3; };
  assert.deepEqual([ciclosDe([ALG.esquinas[0]]), ciclosDe([ALG.esquinas[1]]), ciclosDe([ALG.esquinas[2]])], [24, 8, 8]);
  for (const g of [TETRADA_A, TETRADA_B]) for (const U of g) for (const F of g) if (U !== F) assert.equal(FORMAS.filter((h) => h.U === U && h.F === F).length, 1);
});

test('tutorial FTO: lo que dicen los textos de las piezas, los colores y los grupos', () => {
  const texto = [...TUTORIAL_FTO.notacion.texto, ...TUTORIAL_FTO.partes.flatMap((x) => [...x.texto, ...x.etapas.flatMap((et) => et.texto)])].join('\n');
  assert.match(texto, /6 esquinas .* 12 aristas .* 24 triángulos/);
  assert.deepEqual([E.size, A.size, T.size], [6, 12, 24]);
  const r = aplicar(ID, ['U']);
  const mueve = (m) => [...m.values()].filter((x) => [x].flat().some((i) => r[i] !== i)).length;
  assert.deepEqual([mueve(E), mueve(A), mueve(T)], [3, 3, 9]);
  const deCara = {};
  for (const [k, i] of T) if (r[i] !== i) deCara[k.split(':')[0]] = (deCara[k.split(':')[0]] || 0) + 1;
  assert.deepEqual(deCara, { U: 3, R: 2, L: 2, B: 2 });
  // detrás: qué cara toca a cuál (comparten arista)
  for (const [, a, b] of ['B toca a U', 'D toca a F', 'BR toca a R', 'BL toca a L'].map((x) => /^(\w+) toca a (\w+)$/.exec(x))) {
    assert.ok(texto.includes(`${a} toca a ${b}`) && A.has(nombre([a, b])), `${a} y ${b}`);
  }
  // los colores de cada cara y los dos grupos: un triángulo recorre las cuatro caras del suyo y ninguna más
  const color = (c) => p.paleta[CARAS.indexOf(c)].nombre;
  const m = /blanco arriba, (\w+) en F, (\w+) en R, (\w+) en L, (\w+) en B, (\w+) en BR, (\w+) en BL y (\w+) en D/.exec(texto);
  assert.deepEqual(m.slice(1), ['F', 'R', 'L', 'B', 'BR', 'BL', 'D'].map(color));
  const g = /dos grupos que nunca se mezclan: ([^;]+) por un lado; ([^.]+) por el otro/.exec(texto);
  const lista = (x) => x.split(/, | y /).sort();
  assert.deepEqual([lista(g[1]), lista(g[2])], [TETRADA_A, TETRADA_B].map((x) => x.map(color).sort()));
  for (const grupo of [TETRADA_A, TETRADA_B]) {
    const inicio = [...T].find(([k]) => k.startsWith(`${grupo[0]}:`))[1], vistas = new Set([inicio]), cola = [inicio];
    for (const i of cola) for (const mov of CARAS) { const j = aplicar(ID, [mov]).indexOf(i); if (!vistas.has(j)) { vistas.add(j); cola.push(j); } }
    assert.deepEqual([...new Set([...vistas].map((i) => CARAS[caraDe[i]]))].sort(), grupo.slice().sort());
    for (const a of grupo) for (const b of grupo) if (a !== b) { assert.ok(!A.has(nombre([a, b]))); assert.equal([...E.keys()].filter((s) => [a, b].every((c) => s.split('-').includes(c))).length, 1); }
  }
  for (const c of CARAS) assert.ok(!A.has(nombre([c, OPUESTA[c]])));
  // U, R, L y B no mueven las aristas amarillas; los dos disparadores tampoco, ni los otros huecos
  const amarillas = ['F', 'BR', 'BL'].map((f) => A.get(nombre(['D', f])));
  for (const c of ['U', 'R', 'L', 'B']) for (const pegs of amarillas) assert.ok(pegs.every((i) => aplicar(ID, [c])[i] === i), c);
  for (const [movs, hueco] of [[ALG.derecha, ['F', 'R']], [ALG.izquierda, ['F', 'L']]]) {
    const x = aplicar(ID, movs), cambian = [...A].filter(([, q]) => q.some((i) => x[i] !== i)).map(([k]) => k);
    assert.equal(cambian.filter((k) => !k.split('-').includes('U')).join(), nombre(hueco));
    assert.ok(A.get(nombre(['U', 'B'])).includes(x[A.get(nombre(hueco))[0]]), 'la de detrás va al hueco');
  }
  assert.ok(ESTANDAR);
});

test('tutorial FTO: en uno mezclado, la cara que va arriba se elige como dice el texto, y desde ahí se resuelve', () => {
  const texto = TUTORIAL_FTO.partes[0].etapas[0].texto.join('\n');
  const m = /pon arriba una cara con triángulos (\w+), (\w+), (\w+) o (\w+)/.exec(texto);
  assert.ok(m, 'el tutorial no dice qué cara va arriba');
  const valen = m.slice(1).map((c) => p.paleta.findIndex((x) => x.nombre.startsWith(c.replace(/e?s$/, ''))));
  const rng = rngConSemilla(31);
  const deU = [...T].filter(([k]) => k.startsWith('U:')).map(([, i]) => i);
  for (let i = 0; i < 5; i++) {
    const e = aplicar(R0, p.generarScramble(rng));
    let buenas = 0;
    for (const giro of geo.rotaciones) {
      const x = giro.map((j) => e[j]);
      const si = deU.map((j) => valen.includes(x[j]));
      assert.equal(new Set(si).size, 1, 'los tres triángulos de una cara dicen lo mismo');
      if (si[0]) { buenas++; seguirTutorial(x); } else assert.throws(() => seguirTutorial(x), 'con una cara del otro grupo arriba no se puede');
    }
    assert.equal(buenas, 12);
  }
});

test('tutorial FTO: lo que los textos dicen que hace cada giro y cada algoritmo es lo que hace', () => {
  const V = { delante: 'FLRU', 'abajo izquierda': ['F', 'L', 'D', 'BL'], 'abajo derecha': ['F', 'R', 'D', 'BR'], 'arriba derecha': ['U', 'R', 'B', 'BR'] };
  const esquina = (v) => E.get(nombre([...V[v]]));
  const tri = (cara, lado) => [triangulo(ESTANDAR, cara, lado === 'derecha' ? 'R' : 'L', cara === 'F' ? 'D' : 'B')];
  const FI = tri('F', 'izquierda'), FD = tri('F', 'derecha'), UI = tri('U', 'izquierda'), UD = tri('U', 'derecha');
  const arista = (a, b) => A.get(nombre([a, b]));
  /** ¿La pieza de cada sitio acaba en el siguiente? */
  const lleva = (movs, sitios) => { const r = aplicar(ID, p.parsear(movs)); return sitios.slice(1).every((s, i) => s.every((x) => sitios[i].includes(r[x]))); };
  const todo = etapas.flatMap((x) => [...x.texto, ...(x.algoritmos || []).map((a) => `${a.nombre}: ${a.texto}`)]).join('\n');
  const algDe = (n) => etapas.flatMap((x) => x.algoritmos || []).find((a) => a.nombre === n).alg;
  const [d, ai, ad, arr] = ['delante', 'abajo izquierda', 'abajo derecha', 'arriba derecha'].map(esquina);
  for (const [frase, movs, sitios] of [
    ["F si está a la derecha, F' si está a la izquierda", 'F', [arista('F', 'R'), arista('F', 'D')]],
    ["F si está a la derecha, F' si está a la izquierda", "F'", [arista('F', 'L'), arista('F', 'D')]],
    ['Al hueco de la derecha: Lleva la arista de arriba, detrás, al hueco entre F y R.', algDe('Al hueco de la derecha'), [arista('U', 'B'), arista('F', 'R')]],
    ['Al hueco de la izquierda: El espejo: la misma arista, al hueco entre F y L.', algDe('Al hueco de la izquierda'), [arista('U', 'B'), arista('F', 'L')]],
    ['Cruzadas: La de delante baja a la izquierda, esa sube a la derecha y la de arriba a la derecha viene delante.', algDe('Cruzadas'), [d, ai, arr, d]],
    ['De una cara: Las tres de la cara R: la de delante baja, la de abajo sube y la de arriba viene delante.', algDe('De una cara'), [d, ad, arr, d]],
    ['De una cara, al revés: Las mismas tres en el otro sentido: la de delante sube, la de arriba baja y la de abajo viene delante.', algDe('De una cara, al revés'), [d, arr, ad, d]],
    ['ponlas una delante y otra arriba a la derecha', algDe('Girar dos esquinas'), [d, d]],
    ['Da media vuelta a la de delante y a la de arriba a la derecha.', algDe('Girar dos esquinas'), [arr, arr]],
    ['La secuencia de la izquierda sube el de F de abajo a la izquierda, y saca de U el de arriba a la izquierda.', algDe('Subir por la izquierda'), [UI, FI, UD]],
    ['sube el de abajo a la derecha y saca el de arriba a la derecha', algDe('Subir por la derecha'), [UD, FD, UI]],
    ['el de F de abajo a la izquierda sube a U, a la derecha; el de ahí pasa a la izquierda, y el de la izquierda baja a F', algDe('Subir por la izquierda'), [FI, UD, UI, FI]],
    ['el de F de abajo a la derecha sube a U, a la izquierda; el de ahí pasa a la derecha, y el de la derecha baja a F', algDe('Subir por la derecha'), [FD, UI, UD, FD]],
  ]) {
    assert.ok(todo.includes(frase), `ya no dice: «${frase}»`);
    assert.ok(lleva(movs, sitios), `no es verdad: «${frase}»`);
  }
  const g = aplicar(ID, p.parsear(algDe('Girar dos esquinas')));
  for (const s of [d, arr]) assert.ok(s.every((x) => g[x] !== x), 'giradas media vuelta');
});

test('tutorial FTO: el robot detecta un algoritmo cambiado (sabotaje)', () => {
  const e = aplicar(R0, p.parsear("U R F' L B D' BR BL U' F R' L D B' BR' U F"));
  assert.ok(seguirTutorial(e).movimientos.length > 0);
  for (const [k, malo] of [['derecha', "R U' R'"], ['girar', "U F U' F' L R L' R'"], ['subirIzq', "L U' R U R' L F R' F' R L'"], ['subirDer', "R' U L' U' L R' F' L F L' R"]]) {
    const bueno = ALG[k];
    ALG[k] = p.parsear(malo);
    try { assert.throws(() => { for (let i = 0; i < 5; i++) seguirTutorial(aplicar(e, Array.from({ length: i }, () => ['R', 'F', 'BL']).flat())); }, k); } finally { ALG[k] = bueno; }
  }
});
