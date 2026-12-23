// Buscador de algoritmos de los 3x3 bandaged (sesión «conmutadores y conjugados para tu 3x3 bandaged»): cada algoritmo
// que devuelve se comprueba aquí por otro camino (colores, giro a giro con aplicarMovimiento, que lanza un error si un
// giro rompe un bloque): legal, deja los bloques en su sitio y hace exactamente lo que dice (las piezas de sus ciclos y
// nada más). Además: determinismo (reloj lento), lo que no existe se demuestra con el grupo, configuraciones al azar y
// el conjugado para una pieza.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crear3x3Vendado } from '../src/puzzles/vendado.js';
import { EJEMPLOS_BLOQUEOS } from '../src/puzzles/cubo3-bloqueos.js';
import { buscarAlgoritmos, conjugadoParaPieza, comprobarAlgoritmo, TIPOS_ALGORITMO } from '../src/core/bloqueos-algoritmos.js';
import { rngConSemilla } from '../src/core/rng.js';
import { conRelojLento, COMPLETO } from './util.mjs';

const BARRA = [['DFL', 'DL', 'DBL']];
const PAREJA = [['UFR', 'UF']];

/** @type {Map<string, any>} */
const cache = new Map();
/** Puzzle con esos bloques y su resultado (una vez por configuración). */
function buscar(def, opciones = {}) {
  const k = JSON.stringify(def) + JSON.stringify(opciones);
  if (!cache.has(k)) {
    const p = crear3x3Vendado(def);
    p.inicializar();
    cache.set(k, { p, r: buscarAlgoritmos(p, opciones) });
  }
  return cache.get(k);
}

/**
 * Comprobación independiente del buscador: aplica el algoritmo al resuelto con aplicarMovimiento (cada giro legal) y
 * mira los colores de cada pieza. Las de los ciclos: la pieza de cada posición pasa a la siguiente (por sus colores);
 * las que giran: misma pieza, otros colores en sus pegatinas; todas las demás, exactamente como en el resuelto.
 */
function comprobarIndependiente(p, a) {
  const sop = p.soporteBloqueos;
  const porClave = new Map(sop.piezas.map((pz) => [pz.clave, pz]));
  const e0 = p.estadoResuelto();
  let e = e0;
  for (const m of p.parsear(a.alg)) e = p.aplicarMovimiento(e, m); // lanza si es ilegal
  const colores = (est, pz) => pz.puntos.filter((x) => x < est.length).map((x) => est[x]);
  const conjunto = (cs) => cs.slice().sort().join();
  const tocadas = new Set();
  for (const c of a.efecto.ciclos) {
    for (let j = 0; j < c.length; j++) {
      const de = porClave.get(c[j]), a2 = porClave.get(c[(j + 1) % c.length]);
      assert.ok(de && a2, `piezas del ciclo ${c}`);
      assert.equal(conjunto(colores(e, a2)), conjunto(colores(e0, de)), `${a.alg}: la pieza de ${c[j]} tiene que estar en ${c[(j + 1) % c.length]}`);
      tocadas.add(c[j]);
    }
  }
  for (const k of a.efecto.giran) {
    const pz = porClave.get(k);
    assert.equal(conjunto(colores(e, pz)), conjunto(colores(e0, pz)), `${a.alg}: ${k} sigue en su sitio`);
    assert.notDeepEqual(colores(e, pz), colores(e0, pz), `${a.alg}: ${k} tiene que girar`);
    tocadas.add(k);
  }
  for (const pz of sop.piezas) {
    if (tocadas.has(pz.clave)) continue;
    assert.deepEqual(colores(e, pz), colores(e0, pz), `${a.alg}: ${pz.clave} no debería cambiar (${a.descripcion})`);
  }
  // el número de piezas que dice el tipo
  const n = { aristas3: 3, esquinas3: 3, giro2esquinas: 2, volteo2aristas: 2, parejasEsquinas: 4, parejasAristas: 4 }[a.tipo];
  assert.equal(tocadas.size, n, `${a.alg}: ${a.tipo} mueve ${n} piezas`);
  const tipoPieza = TIPOS_ALGORITMO.find((t) => t.id === a.tipo).pieza;
  for (const k of tocadas) assert.equal(porClave.get(k).tipo, tipoPieza, `${a.alg}: ${k} es una ${tipoPieza}`);
  // la forma escrita ([A, B], [S: X] o (W) ×k), desarrollada y simplificada, da el mismo algoritmo
  if (a.forma) assert.deepEqual(desarrollar(p, a.forma), p.parsear(a.alg), `${a.forma} = ${a.alg}`);
}

/** Desarrolla [A, B], [S: X] y (W) ×k en giros, y simplifica (giros de la misma cara seguidos). */
function desarrollar(p, f) {
  const inv = (w) => p.invertir(w);
  function expr(s) {
    s = s.trim();
    let m = /^\((.*)\) ×(\d+)$/.exec(s);
    if (m) return Array.from({ length: Number(m[2]) }, () => p.parsear(m[1])).flat();
    if (s.startsWith('[') && s.endsWith(']')) {
      const dentro = s.slice(1, -1);
      // separador de nivel superior: «:» (conjugado) o «,» (conmutador)
      let nivel = 0;
      for (let i = 0; i < dentro.length; i++) {
        const c = dentro[i];
        if (c === '[') nivel++; else if (c === ']') nivel--;
        else if (nivel === 0 && (c === ':' || c === ',')) {
          const A = expr(dentro.slice(0, i)), B = expr(dentro.slice(i + 1));
          return c === ':' ? [...A, ...B, ...inv(A)] : [...A, ...B, ...inv(A), ...inv(B)];
        }
      }
    }
    return p.parsear(s);
  }
  return simplificar(expr(f));
}
/** Une giros de la misma cara (y del mismo eje en medio), como reducirPalabra. */
function simplificar(w) {
  const eje = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 };
  const veces = (m) => (m.endsWith("'") ? 3 : m.endsWith('2') ? 2 : 1);
  const r = [];
  for (const m of w) {
    let j = r.length - 1;
    while (j >= 0 && eje[r[j][0]] === eje[m[0]] && r[j][0] !== m[0]) j--;
    if (j >= 0 && r[j][0] === m[0]) {
      const v = (veces(r[j]) + veces(m)) % 4;
      if (v === 0) r.splice(j, 1); else r[j] = m[0] + ['', '', '2', "'"][v];
    } else r.push(m);
  }
  return r;
}

/** Configuraciones al azar (semilla fija): de 1 a 3 bloques de 2–3 piezas vecinas, sin repetir piezas. */
function configuracionesAlAzar(n, semilla) {
  const p = crear3x3Vendado([]);
  const sop = p.soporteBloqueos;
  const rng = rngConSemilla(semilla);
  const libres = sop.piezas.map((pz, k) => k).filter((k) => sop.piezas[k].tipo !== 'nucleo');
  const r = [];
  while (r.length < n) {
    const usadas = new Set();
    const def = [];
    const nb = 1 + Math.floor(rng() * 3);
    for (let b = 0; b < nb; b++) {
      const k0 = libres[Math.floor(rng() * libres.length)];
      if (usadas.has(k0)) continue;
      const g = [k0];
      const tam = 2 + Math.floor(rng() * 2);
      for (let t = 1; t < tam; t++) {
        const vecinas = libres.filter((k) => !usadas.has(k) && !g.includes(k) && g.some((x) => sop.adyacentes(x, k)));
        if (!vecinas.length) break;
        g.push(vecinas[Math.floor(rng() * vecinas.length)]);
      }
      if (g.length < 2) continue;
      g.forEach((k) => usadas.add(k));
      def.push(g.map((k) => sop.piezas[k].clave));
    }
    if (!def.length) continue;
    const q = crear3x3Vendado(def);
    if (q.erroresBloqueos.length || !q.analisis().legalesResuelto || q.analisis().bloqueado) continue;
    r.push(def);
  }
  return r;
}

// algoritmos conocidos (los de los consejos): con la pareja, el 3-ciclo de esquinas de 8 giros y el de aristas
const CONOCIDOS = { pareja: { esquinas3: 8, aristas3: 8 }, '1x2x2': { esquinas3: 8 }, barras: { aristas3: 12 }, '2x2x2': { aristas3: 8 } };
const EJEMPLOS = EJEMPLOS_BLOQUEOS.map((e) => ({ nombre: e.nombre, def: e.firma || e.bloques, conocido: CONOCIDOS[e.id] }));
const CONFIGS = [
  { nombre: 'una barra 3x1x1', def: BARRA, conocido: { aristas3: 10, parejasEsquinas: 12, giro2esquinas: 12 } },
  ...EJEMPLOS,
  ...configuracionesAlAzar(COMPLETO ? 8 : 3, 20261218).map((def, i) => ({ nombre: `al azar ${i + 1} (${def.map((g) => g.join('.')).join('-')})`, def })),
];

for (const c of CONFIGS) {
  test(`bloqueos: algoritmos de «${c.nombre}»: legales, conservan la forma y hacen lo que dicen`, { timeout: 300000 }, () => {
    const { p, r } = buscar(c.def);
    if (!r.ok) {
      // (solo una configuración totalmente bloqueada no da resultado)
      assert.ok(r.errores.some((e) => /bloquead/.test(e)), r.errores.join(' '));
      return;
    }
    assert.equal(r.tipos.length, TIPOS_ALGORITMO.length);
    for (const t of r.tipos) {
      if (t.estado === 'encontrados') assert.ok(t.algoritmos.length > 0);
      else assert.ok(t.motivo.length > 20, `${t.id}: sin motivo`);
      for (const a of [...t.algoritmos, ...(t.mas || [])]) {
        assert.equal(a.tipo, t.id);
        comprobarIndependiente(p, a);
        assert.equal(comprobarAlgoritmo(p, a.alg, a.efecto), null);
        assert.equal(a.largo, p.parsear(a.alg).length);
      }
      // los mejores primero: conmutadores y conjugados por largo, luego potencias, luego óptimos sin forma
      const rango = (a) => (a.clase === 'potencia' ? 1 : a.clase === 'optimo' ? 2 : 0) * 1000 + a.largo;
      for (let i = 1; i < t.algoritmos.length; i++) assert.ok(rango(t.algoritmos[i - 1]) <= rango(t.algoritmos[i]));
    }
    // (si un tipo existe según el grupo, «sin-cortos», está bien; pero en una configuración con 3-ciclos de aristas
    // de hasta 10 giros conocidos el buscador tiene que dar alguno: la comprobación interna no puede tirarlos todos)
    if (c.conocido) for (const [id, max] of Object.entries(c.conocido)) {
      const t = r.tipos.find((x) => x.id === id);
      assert.equal(t.estado, 'encontrados', `${id}: ${t.motivo}`);
      assert.ok(t.algoritmos[0].largo <= max, `${id}: el más corto tiene ${t.algoritmos[0].largo} giros`);
    }
    // giros del resuelto: libre = legal, y los que no lo son dicen qué bloque los impide
    for (const g of r.giros) {
      assert.equal(g.libre, p.analisis().legalesResuelto.includes(g.cara), g.cara);
      if (!g.libre) assert.ok(g.bloquean.length > 0);
    }
  });
}

test('bloqueos: algoritmos con una barra: lo que se sabe (3-ciclos de aristas, dos parejas de esquinas; ningún 3-ciclo de esquinas)', { timeout: 300000 }, () => {
  const { r } = buscar(BARRA);
  const t = Object.fromEntries(r.tipos.map((x) => [x.id, x]));
  assert.equal(t.aristas3.estado, 'encontrados');
  assert.equal(t.parejasEsquinas.estado, 'encontrados');
  assert.equal(t.giro2esquinas.estado, 'encontrados');
  // demostrado con el grupo (sesión «conmutadores de vendados»: 120 colocaciones de las esquinas)
  assert.equal(t.esquinas3.estado, 'imposible');
  assert.match(t.esquinas3.motivo, /120 maneras/);
  assert.match(t.esquinas3.motivo, /Schreier–Sims/);
  assert.equal(r.grupo.colocacionesEsquinas, '120');
  // con la barra en DL: F y B bloqueados por la barra; U y R libres sin tocarla; D y L se la llevan
  const g = Object.fromEntries(r.giros.map((x) => [x.cara, x]));
  assert.equal(g.F.libre, false); assert.equal(g.B.libre, false);
  assert.deepEqual(g.F.bloquean, [['DFL', 'DL', 'DBL']]);
  assert.ok(g.U.libre && g.R.libre && !g.U.seLleva.length && !g.R.seLleva.length);
  assert.ok(g.D.libre && g.L.libre && g.D.seLleva.length === 1 && g.L.seLleva.length === 1);
  // el más corto de los 3-ciclos de aristas es un conmutador de 10 giros (o menos)
  assert.ok(t.aristas3.algoritmos[0].largo <= 10 && t.aristas3.algoritmos[0].clase === 'conmutador');
});

test('bloqueos: algoritmos de una configuración muy restrictiva: todo imposible, demostrado (Casi bloqueado)', { timeout: 120000 }, () => {
  const { r } = buscar(EJEMPLOS_BLOQUEOS.find((e) => e.id === 'casi').bloques);
  assert.ok(r.ok);
  for (const t of r.tipos) {
    assert.equal(t.estado, 'imposible', t.id);
    assert.match(t.motivo, /Comprobado con el grupo/);
  }
  assert.deepEqual(r.giros.filter((g) => g.libre).map((g) => g.cara), ['B']);
});

test('bloqueos: algoritmos: sin piezas sueltas suficientes lo dice (Quintamese: todas las esquinas en bloques)', { timeout: 120000 }, () => {
  const { r } = buscar('300C0000000C03');
  const t = Object.fromEntries(r.tipos.map((x) => [x.id, x]));
  for (const id of ['esquinas3', 'giro2esquinas', 'parejasEsquinas']) {
    assert.equal(t[id].estado, 'sin-piezas');
    assert.match(t[id].motivo, /no hay ninguna/);
  }
  assert.equal(t.aristas3.estado, 'encontrados');
});

test('bloqueos: algoritmos: el BFS completo da el más corto posible en los espacios pequeños (Meffert)', { timeout: 300000 }, () => {
  const { r } = buscar('1680008C2FB461');
  const t = Object.fromEntries(r.tipos.map((x) => [x.id, x]));
  assert.equal(t.volteo2aristas.estado, 'imposible');
  for (const x of r.tipos) {
    if (x.estado !== 'encontrados') continue;
    assert.ok(Number.isInteger(x.minimo), `${x.id}: mínimo exacto`);
    assert.ok(x.algoritmos.every((a) => a.largo >= x.minimo), `${x.id}: ninguno más corto que el mínimo`);
    // el óptimo (si lo hay en la lista) tiene exactamente el mínimo
    const opt = x.algoritmos.filter((a) => a.clase === 'optimo');
    if (opt.length) assert.equal(opt[0].largo, x.minimo);
  }
});

test('bloqueos: algoritmos deterministas (mismo resultado con un reloj muchísimo más lento)', { timeout: 300000 }, () => {
  for (const def of [BARRA, PAREJA]) {
    const p = crear3x3Vendado(def);
    p.inicializar();
    const normal = buscarAlgoritmos(p, { presupuesto: 3000000 });
    const lento = conRelojLento(() => buscarAlgoritmos(p, { presupuesto: 3000000 }));
    const sinMs = (r) => JSON.stringify({ ...r, trabajo: { ...r.trabajo, ms: 0 } });
    assert.equal(sinMs(lento), sinMs(normal));
    // y en otro puzzle con los mismos bloques (otra «máquina»)
    const q = crear3x3Vendado(def);
    q.inicializar();
    assert.equal(sinMs(buscarAlgoritmos(q, { presupuesto: 3000000 })), sinMs(normal));
  }
});

test('bloqueos: algoritmos: el presupuesto es de pasos y se respeta', { timeout: 120000 }, () => {
  const p = crear3x3Vendado(PAREJA);
  p.inicializar();
  const r = buscarAlgoritmos(p, { presupuesto: 200000 });
  assert.ok(r.ok && r.trabajo.agotado);
  assert.ok(r.trabajo.pasos < 200000 * 1.3, `${r.trabajo.pasos} pasos`);
  // con poco presupuesto también encuentra los más cortos (3-ciclos de 8 giros)
  const t = r.tipos.find((x) => x.id === 'esquinas3');
  assert.equal(t.estado, 'encontrados');
  assert.equal(t.algoritmos[0].largo, 8);
});

test('bloqueos: algoritmos: conjugado para una pieza, legal y que la mueve', { timeout: 300000 }, () => {
  const { p, r } = buscar(BARRA);
  const t = r.tipos.find((x) => x.id === 'aristas3');
  const algs = [...t.algoritmos, ...(t.mas || [])];
  const sop = p.soporteBloqueos;
  for (const pz of sop.piezas.filter((x) => x.tipo === 'arista' && x.clave !== 'DL')) {
    const c = conjugadoParaPieza(p, { tipo: 'aristas3', pieza: pz.clave, algoritmos: algs });
    assert.ok(c.ok, pz.clave);
    assert.ok(c.algoritmo, `${pz.clave}: sin conjugado`);
    comprobarIndependiente(p, c.algoritmo);
    assert.ok(c.algoritmo.efecto.ciclos.flat().includes(pz.clave), `${pz.clave}: ${c.algoritmo.descripcion}`);
  }
  // una pieza de la barra: no
  const mal = conjugadoParaPieza(p, { tipo: 'aristas3', pieza: 'DL', algoritmos: algs });
  assert.equal(mal.ok, false);
  // con solo un algoritmo, hace falta una preparación de verdad (un conjugado [S: X])
  const uno = algs.find((a) => !a.efecto.ciclos.flat().includes('UF'));
  const c = conjugadoParaPieza(p, { tipo: 'aristas3', pieza: 'UF', algoritmos: [uno] });
  assert.ok(c.ok && c.algoritmo && !c.yaLaMueve && c.algoritmo.clase === 'conjugado', JSON.stringify(c));
  assert.match(c.algoritmo.forma, /^\[[^:]+: \[/);
  comprobarIndependiente(p, c.algoritmo);
});

test('bloqueos: algoritmos: el conjugado de un algoritmo óptimo (sin forma) dice lo que es', { timeout: 300000 }, () => {
  const { p, r } = buscar([['UR', 'U'], ['BR', 'B', 'DBR', 'DR'], ['UF', 'UFL'], ['R', 'FR', 'DFR'], ['UBL', 'UL'], ['F', 'DF']]);
  const t = r.tipos.find((x) => x.id === 'aristas3');
  const a = t.algoritmos[0];
  assert.equal(a.clase, 'optimo');
  // sin preparación: el mismo algoritmo, con su clase (antes salía «conmutador» y nada detrás)
  const c = conjugadoParaPieza(p, { tipo: 'aristas3', pieza: a.efecto.ciclos[0][0], algoritmos: [a] });
  assert.ok(c.yaLaMueve);
  assert.deepEqual([c.algoritmo.alg, c.algoritmo.clase], [a.alg, 'optimo']);
  // con preparación, la secuencia va escrita (antes, «[S: ]»): con la barra, un algoritmo al que se le quita la forma
  const b = buscar(BARRA), algs = b.r.tipos.find((x) => x.id === 'aristas3').algoritmos;
  const uno = { ...algs.find((x) => !x.efecto.ciclos.flat().includes('UF')), forma: '', clase: 'optimo' };
  const d = conjugadoParaPieza(b.p, { tipo: 'aristas3', pieza: 'UF', algoritmos: [uno] });
  assert.equal(d.algoritmo.clase, 'conjugado');
  assert.ok(d.algoritmo.forma.endsWith(`: ${uno.alg}]`), d.algoritmo.forma);
});

test('bloqueos: algoritmos: el motivo de un 3-ciclo imposible no niega los que además mueven otras piezas', { timeout: 300000 }, () => {
  const { p, r } = buscar([['DBR', 'DR'], ['BL', 'B', 'L'], ['UB', 'UBR', 'UR', 'BR'], ['UFR', 'UF', 'F']]);
  const t = r.tipos.find((x) => x.id === 'aristas3');
  assert.equal(t.estado, 'imposible');
  // en el grupo hay un elemento con las aristas en ciclo de tres (y las esquinas movidas)
  const { mod, g2 } = p.analisisInterno(), rng = rngConSemilla(1), z = mod.piezas;
  const mueve = (g, tipo) => z.filter((pz) => pz.tipo === tipo && z[mod.puntoAPieza[g[pz.puntos[0]]]] !== pz).length;
  let hay = false;
  for (let i = 0; i < 3000 && !hay; i++) { const g = g2.cadena.aleatorio(rng); hay = mueve(g, 'arista') === 3 && mueve(g, 'esquina') > 0; }
  assert.ok(hay);
  assert.match(t.motivo, /24 maneras \(de 720\)/);
  assert.doesNotMatch(t.motivo, /ninguna es un ciclo de tres/);
  assert.match(t.motivo, /sin mover además otras piezas/);
});

test('bloqueos: algoritmos: la comprobación rechaza lo que no hace lo que dice', () => {
  const p = crear3x3Vendado(BARRA);
  // ilegal (F con la barra en DL)
  assert.match(comprobarAlgoritmo(p, "F R F'", { tipo: 'aristas3', ciclos: [['UF', 'UR', 'UB']], giran: [] }), /ilegal|romper/i);
  // legal pero otro efecto
  assert.ok(comprobarAlgoritmo(p, "R U R' U'", { tipo: 'aristas3', ciclos: [['UF', 'UR', 'UB']], giran: [] }));
  // bueno, pero con el ciclo al revés
  const { r } = buscar(BARRA);
  const a = r.tipos.find((x) => x.id === 'aristas3').algoritmos[0];
  assert.equal(comprobarAlgoritmo(p, a.alg, a.efecto), null);
  assert.ok(comprobarAlgoritmo(p, a.alg, { ...a.efecto, ciclos: [a.efecto.ciclos[0].slice().reverse()] }));
});
