// Tutoriales (sesión «Tutorials»): cada algoritmo y cada ejemplo de los tutoriales y de los consejos se aplica al
// modelo de su puzzle y tiene que hacer lo que dice su `efecto` (qué piezas cambia, qué deja igual, su orden…); cada
// giro de la notación existe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIALES } from '../src/tutoriales/indice.js';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { crearEfecto } from './tutoriales-efecto.mjs';
import { estadoResueltoIds, aplicarSecuenciaIds } from '../src/puzzles/square1-motor.js';
import { crear3x3Vendado } from '../src/puzzles/vendado.js';
import { SQUARE1, PARIDADES_GRANDES, PBL_2x2, OLL, OLL_ARISTAS, PLL } from '../src/tutoriales/algoritmos.js';

/** @param {import('../src/core/tipos.js').Tutorial} t */
function* algoritmosDe(t) {
  for (const parte of t.partes) for (const et of parte.etapas) {
    for (const a of et.algoritmos || []) yield { a, et };
    for (const a of (et.tabla && et.tabla.algoritmos) || []) yield { a, et };
  }
}

/** Comprueba lo que dice un algoritmo. Devuelve los fallos (textos). */
export async function comprobarAlgoritmo(puzzle, a, cache = new Map()) {
  const fallos = [];
  const ef = a.efecto || {};
  const id = a.puzzle || puzzle;
  if (id === 'square1') {
    const p = await cargarPuzzle(id);
    const movs = p.parsear(a.alg);
    const e0 = estadoResueltoIds();
    const e = aplicarSecuenciaIds(e0, movs);
    const cambian = { esquinas: new Set(), aristas: new Set() };
    for (const capa of ['arriba', 'abajo']) e[capa].forEach((x, k) => { if (x !== e0[capa][k]) cambian[x < 8 ? 'esquinas' : 'aristas'].add(x); });
    if (e.medio !== e0.medio) fallos.push('la capa del medio cambia');
    if (ef.square1) {
      if (cambian.esquinas.size !== ef.square1.esquinas) fallos.push(`esquinas que cambian: ${cambian.esquinas.size}, dice ${ef.square1.esquinas}`);
      if (cambian.aristas.size !== ef.square1.aristas) fallos.push(`aristas que cambian: ${cambian.aristas.size}, dice ${ef.square1.aristas}`);
    }
    if (!cambian.esquinas.size && !cambian.aristas.size) fallos.push('no hace nada');
    return fallos;
  }
  if (ef.centros) {
    // shape mods (estado por piezas, sesión «Shape Mods con colores»): solo cambia la orientación de los centros, y
    // repetido `veces` veces vuelve al resuelto
    const p = await cargarPuzzle(id);
    const s0 = p.estadoResuelto();
    const movs = p.parsear(a.alg);
    let e = p.aplicarSecuencia(s0, movs);
    for (const k of ['cp', 'co', 'ep', 'eo']) if (JSON.stringify(e[k]) !== JSON.stringify(s0[k])) fallos.push(`cambia ${k}`);
    if (JSON.stringify(e.ct) === JSON.stringify(s0.ct)) fallos.push('no gira ningún centro');
    for (let i = 1; i < ef.centros.veces; i++) { if (p.estaResuelto(e)) fallos.push(`resuelto tras ${i} veces`); e = p.aplicarSecuencia(e, movs); }
    if (!p.estaResuelto(e)) fallos.push(`no vuelve al resuelto tras ${ef.centros.veces} veces`);
    return fallos;
  }
  if (!cache.has(id)) cache.set(id, await crearEfecto(id));
  const E = cache.get(id);
  let res;
  try { res = E.efecto(a.alg); } catch (err) { return [`no se puede aplicar: ${err.message}`]; }
  const { cambios, porTipo } = res;
  if (!cambios.length && !ef.orden) fallos.push('no cambia nada');
  if (ef.bloqueAlReves && ef.cambia) fallos.push('bloqueAlReves no dice qué piezas cambian');
  if (ef.respeta) for (const c of ef.respeta) { const n = cambios.filter((x) => x.caras.includes(c)).length; if (n) fallos.push(`cambian ${n} piezas de la cara ${c}`); }
  if (ef.capa) { const n = cambios.filter((x) => !x.caras.includes(ef.capa)).length; if (n) fallos.push(`cambian ${n} piezas fuera de la capa ${ef.capa}`); }
  if (ef.cambia) {
    const tipos = new Set([...Object.keys(ef.cambia), ...Object.keys(porTipo)]);
    for (const t of tipos) if ((porTipo[t] || 0) !== (ef.cambia[t] || 0)) fallos.push(`${t} que cambian: ${porTipo[t] || 0}, dice ${ef.cambia[t] || 0}`);
  }
  if (ef.mueveExacto) { const m = E.movidas(a.alg); for (const t of new Set([...Object.keys(m), ...Object.keys(ef.mueveExacto)])) if (m[t] !== ef.mueveExacto[t]) fallos.push(`${t} que se mueven: ${m[t] || 0}, dice ${ef.mueveExacto[t] || 0}`); }
  if (ef.sinCambiar) for (const t of ef.sinCambiar) if (porTipo[t]) fallos.push(`cambian ${porTipo[t]} ${t}`);
  if (ef.mueve) for (const t of ef.mueve) if (!porTipo[t]) fallos.push(`no cambia ningún ${t}`);
  if (ef.enCara) { const n = cambios.filter((x) => x.caras.includes(ef.enCara.cara)).length; if (n !== ef.enCara.n) fallos.push(`piezas de la cara ${ef.enCara.cara} que cambian: ${n}, dice ${ef.enCara.n}`); }
  if (ef.soloGiran && cambios.some((x) => x.como !== 'gira')) fallos.push('alguna pieza cambia de sitio');
  if (ef.caraIgual || ef.orientaCara) {
    const r = E.colores(a.alg);
    for (const c of ef.caraIgual || []) { const k = E.caras.indexOf(c); if (E.pegatinasCara(c).some((i) => r[i] !== k)) fallos.push(`la cara ${c} no queda de su color`); }
  }
  if (ef.orientaCara) {
    // el caso que resuelve (el algoritmo al revés desde el resuelto) no tiene la cara de su color, y el algoritmo no
    // sale de esa capa: lo que deja es la cara entera
    const c = ef.orientaCara, k = E.caras.indexOf(c);
    const caso = E.p.aplicarSecuencia(E.s0.slice(), E.p.invertir(E.p.parsear(a.alg)));
    if (E.pegatinasCara(c).every((i) => caso[i] === k)) fallos.push(`su caso ya tiene la cara ${c} de su color`);
    const n = cambios.filter((x) => !x.caras.includes(c)).length;
    if (n) fallos.push(`cambian ${n} piezas fuera de la capa ${c}`);
  }
  if (ef.sinColor) { const n = E.sinColorDeCara(a.alg, ef.sinColor.cara, ef.sinColor.tipo); if (n !== ef.sinColor.n) fallos.push(`${ef.sinColor.tipo} sin el color de ${ef.sinColor.cara}: ${n}, dice ${ef.sinColor.n}`); }
  if (ef.orden) { const n = E.orden(a.alg); if (n !== ef.orden) fallos.push(`orden ${n}, dice ${ef.orden}`); }
  if (ef.piezas) {
    // las piezas que cambian, exactas (por las letras de sus caras, en cualquier orden)
    const norma = (x) => [...x].sort().join('');
    const hay = cambios.map((x) => norma(x.caras.join(''))).sort();
    const dice = ef.piezas.map(norma).sort();
    if (hay.join() !== dice.join()) fallos.push(`cambian ${hay.join(' ')}, dice ${dice.join(' ')}`);
  }
  if (ef.bloques) {
    const v = crear3x3Vendado(ef.bloques);
    // aplicarSecuencia no rechaza los giros bloqueados: se comprueba cada uno en el estado al que se llega, desde el
    // resuelto y desde el caso que resuelve (el que ve el reproductor y abre la herramienta), que tiene que acabar
    // resuelto
    /** @param {any} e @param {string[]} movs @param {string} desde */
    const recorrer = (e, movs, desde) => {
      for (const m of movs) {
        const l = v.movimientoLegal(e, m);
        if (!l.legal) { fallos.push(`${desde}, con esos bloques no se puede hacer ${v.formatear([m])}: ${l.motivo}`); return null; }
        e = v.aplicarSecuencia(e, [m]);
      }
      return e;
    };
    const movs = v.parsear(a.alg);
    const fin = recorrer(v.estadoResuelto(), movs, 'desde el resuelto');
    const caso = recorrer(v.estadoResuelto(), v.invertir(movs), 'al preparar el caso');
    if (caso) { const e = recorrer(caso, movs, 'desde el caso'); if (e && !v.estaResuelto(e)) fallos.push('desde el caso no acaba resuelto'); }
    if (fin && ef.bloqueAlReves) {
      const antes = v.piezasDeBloques(), ahora = v.piezasDeBloques(fin);
      ahora.forEach((b, k) => {
        const p0 = antes[k].pegatinas;
        if ([...b.pegatinas].sort((x, y) => x - y).join() !== [...p0].sort((x, y) => x - y).join()) fallos.push(`el bloque ${k + 1} no acaba en su sitio`);
        else if (b.pegatinas.join() === p0.join()) fallos.push(`el bloque ${k + 1} acaba del derecho`);
      });
    }
  } else if (ef.bloqueAlReves) fallos.push('bloqueAlReves sin bloques');
  return fallos;
}

/**
 * Secuencias de dos o más movimientos escritas en los textos (párrafos y descripciones): cada una tiene que ser un trozo
 * de un algoritmo comprobado del mismo tutorial (o de su puzzle de ejemplo). Devuelve las que no lo son.
 */
async function secuenciasSinComprobar(t) {
  // un movimiento escrito: cara o capas (con w o número), punta del Pyraminx, cara del Megaminx o giro del Square-1;
  // las rotaciones sueltas (x, y, z) no cuentan (la «y» es también una palabra)
  const MOV = /^(\d*[URFDLB]w?|[urlb]|[URFDLB]{2,3})(2'|2|'|\+\+|--)?$|^\(-?\d+,-?\d+\)$|^\/$/;
  const algs = [...algoritmosDe(t)].map(({ a }) => ` ${a.alg} `);
  // los párrafos y las descripciones (la notación nombra las caras una a una: no son secuencias)
  const textos = t.partes.flatMap((x) => [...(x.texto || []), ...x.etapas.flatMap((et) => [...et.texto, ...(et.algoritmos || []).map((a) => a.texto)])]);
  const malas = [];
  for (const texto of textos) {
    const palabras = texto.split(/\s+/).map((w) => w.replace(/^[(«¿¡]+|[.,;:)»?!]+$/g, ''));
    let run = [];
    const cerrar = () => { if (run.length >= 2 && !algs.some((a) => a.includes(` ${run.join(' ')} `))) malas.push(run.join(' ')); run = []; };
    for (const w of palabras) { if (MOV.test(w)) run.push(w); else cerrar(); }
    cerrar();
  }
  return malas;
}

const contados = { algoritmos: 0 };
for (const t of TUTORIALES) {
  test(`tutorial ${t.id}: cada algoritmo hace lo que dice`, async () => {
    const cache = new Map();
    const fallos = [];
    for (const { a, et } of algoritmosDe(t)) {
      const f = await comprobarAlgoritmo(t.puzzle, a, cache);
      contados.algoritmos++;
      for (const x of f) fallos.push(`${et.titulo} · ${a.nombre} (${a.alg}): ${x}`);
    }
    assert.deepEqual(fallos, []);
  });
  test(`tutorial ${t.id}: toda secuencia de los textos es un algoritmo comprobado`, async () => {
    assert.deepEqual(await secuenciasSinComprobar(t), []);
  });
  test(`tutorial ${t.id}: notación`, async () => {
    const p = await cargarPuzzle(t.puzzle);
    for (const g of (t.notacion && t.notacion.giros) || []) p.aplicarSecuencia(p.estadoResuelto(), p.parsear(g));
    if (t.vista) p.aplicarSecuencia(p.estadoResuelto(), p.parsear(t.vista));
  });
}
test('tutoriales: ids únicos y cuenta de algoritmos', () => {
  assert.equal(new Set(TUTORIALES.map((t) => t.id)).size, TUTORIALES.length);
  console.log(`algoritmos comprobados: ${contados.algoritmos}`);
});

test('tutoriales: el comprobador detecta efectos falsos', async () => {
  const cache = new Map();
  const falso = async (puzzle, alg, efecto) => (await comprobarAlgoritmo(puzzle, { nombre: 'x', alg, texto: '', efecto }, cache)).length > 0;
  const T = "R U R' U' R' F R2 U' R' U' R U R' F'";
  assert.ok(await falso('3x3', T, { cambia: { esquinas: 2, aristas: 0 } }), 'T-perm cambia aristas');
  assert.ok(await falso('3x3', "R U R' U R U2 R'", { capa: 'D' }), 'Sune no es de la capa D');
  assert.ok(await falso('3x3', "R U R' U'", { orden: 5 }), 'el sexy tiene orden 6');
  assert.ok(await falso('3x3', T, { caraIgual: ['U'], soloGiran: true }), 'T-perm mueve piezas');
  assert.ok(await falso('3x3', "R U R' U'", { bloques: [['UFR', 'UF', 'UR', 'FR', 'U', 'F', 'R']] }), 'R está bloqueado');
  assert.ok(await falso('square1', SQUARE1.paridad, { square1: { esquinas: 0, aristas: 4 } }), 'la paridad cambia dos aristas');
  assert.ok(await falso('axis', "U R L U2 R' L' U R L U2 R' L'", { centros: { veces: 3 } }), 'el giro de centros es de orden 2');
  assert.ok(await falso('axis', 'U', { centros: { veces: 4 } }), 'U mueve aristas y esquinas');
  assert.ok(await falso('3x3x1', 'R F R F', { cambia: { aristas: 3 } }), 'en el Floppy mueve esquinas');
  // los de los vendados sencillos (sesión «conmutadores de vendados»)
  const barra = [['DFL', 'DL', 'DBL']];
  assert.ok(await falso('3x3', "R U R' U2 R2 U2 R U' R' U' R2 U", { bloques: barra, cambia: { aristas: 3 }, piezas: ['UB', 'RF', 'UR'] }), 'otras aristas');
  assert.ok(await falso('3x3', "R U R' U' R U R' U' R U R' U'", { bloques: barra, cambia: { esquinas: 3 } }), 'cambia cuatro esquinas');
  assert.ok(await falso('3x3', "L' U' L U L' U' L U L' U' L U", { bloques: barra, cambia: { esquinas: 4 } }), 'con la barra en DL, U queda bloqueado');
  assert.ok(await falso('3x3', "R U' R U R U R U' R' U' R2", { bloques: barra, bloqueAlReves: true }), 'no da la vuelta a la barra');
  assert.ok(await falso('3x3', "L' F' D' D F L L' F' D'", { bloques: [['UFR', 'UF']], bloqueAlReves: true }), 'la pareja no acaba en su sitio');
  assert.ok(!(await falso('3x3', "L' F' D'", { bloques: barra, bloqueAlReves: true })), 'la vuelta de la barra pasa');
  assert.ok(!(await falso('3x3', "L' F D2 F' L U2 L' F D2 F' L U2", { bloques: barra, cambia: { esquinas: 2 }, soloGiran: true, piezas: ['UFR', 'BLU'] })), 'las piezas en otro orden pasan');
  assert.ok(!(await falso('3x3', T, { cambia: { esquinas: 2, aristas: 2 }, capa: 'U', caraIgual: ['U'] })), 'lo cierto pasa');
});

// Lo que dicen los textos de los consejos de vendados (sesión «conmutadores de vendados»): qué giros quedan libres con
// cada bloque, las 24 posiciones de la barra y que las esquinas, con la barra, solo tienen 120 colocaciones (ninguna
// mueve solo tres: ni dos ni tres esquinas solas), demostrado con Schreier–Sims sobre el grupo exacto.
test('consejos de vendados: giros libres, posiciones de la barra y esquinas', async () => {
  const { BARRA, PAREJA, BLOQUE_1x2x2, DOS_BARRAS } = await import('../src/tutoriales/consejos.js');
  const caras = (b) => [...new Set(crear3x3Vendado(b).analisis().legalesResuelto.map((m) => m[0]))].sort().join('');
  assert.equal(caras(BARRA), 'DLRU', 'barra en DL: F y B bloqueados');
  assert.equal(caras(PAREJA), 'BDFLU', 'pareja: solo R bloqueado');
  assert.equal(caras(BLOQUE_1x2x2), 'BDLU', '1x2x2: R y F bloqueados');
  assert.equal(caras(DOS_BARRAS), 'BDFU', 'dos barras: R y L bloqueados');
  const v = crear3x3Vendado(BARRA);
  const info = v.analisis();
  assert.equal(info.geometrias, 24);
  assert.equal(info.diametroGeometria, 3);
  // U y R no tocan la barra; D y L se la llevan
  const peg = v.piezasDeBloques()[0].pegatinas.join();
  for (const [m, quieta] of [['U', true], ['R', true], ['D', false], ['L', false]]) {
    assert.equal(v.piezasDeBloques(v.aplicarSecuencia(v.estadoResuelto(), [m]))[0].pegatinas.join() === peg, quieta, m);
  }
  // el grupo con la barra en su sitio: generado por los lazos legales de hasta 4 giros que la dejan igual; tiene el
  // orden exacto del análisis (grupoFase2), así que es todo, y sus esquinas solo se colocan de 120 maneras
  const { ordenGrupo } = await import('../src/core/grupo.js');
  const p = await cargarPuzzle('3x3');
  const s0 = p.estadoResuelto();
  const id = s0.map((_, i) => i);
  const pegs = v.piezasDeBloques()[0].pegatinas;
  const TODOS = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((c) => [c, `${c}'`, `${c}2`]);
  const gens = [];
  const vistos = new Set();
  const dfs = (A, e, d) => {
    if (A.length && pegs.every((i) => e[i] === s0[i])) { const P = p.aplicarSecuencia(id, A); const k = P.join(); if (!vistos.has(k)) { vistos.add(k); gens.push(P); } }
    if (!d) return;
    for (const m of TODOS) {
      if (A.length && A[A.length - 1][0] === m[0]) continue;
      if (!v.movimientoLegal(e, m).legal) continue;
      dfs([...A, m], v.aplicarSecuencia(e, [m]), d - 1);
    }
  };
  dfs([], v.estadoResuelto(), 4);
  assert.equal(ordenGrupo(gens).toString(), info.grupoFase2);
  const vista = p.vista3D(s0).geometria.pegatinas;
  /** @type {Map<string, number[]>} */
  const porPieza = new Map();
  vista.forEach((q) => { if (q.indice == null) return; const k = String(q.pieza); if (!porPieza.has(k)) porPieza.set(k, []); const l = porPieza.get(k); if (!l.includes(q.indice)) l.push(q.indice); });
  const esquinas = [...porPieza.values()].filter((l) => l.length === 3);
  const dondeEsq = new Map(); esquinas.forEach((l, k) => l.forEach((i) => dondeEsq.set(i, k)));
  const proy = gens.map((P) => esquinas.map((l) => dondeEsq.get(P[l[0]])));
  assert.equal(ordenGrupo(proy), 120n);
  // ninguna colocación deja quietas tres o más de las seis esquinas sueltas salvo la identidad: ningún algoritmo mueve
  // solo dos o tres esquinas
  const mul = (a, b) => b.map((x) => a[x]);
  const ident = esquinas.map((_, k) => k);
  const elems = new Map([[ident.join(), ident]]);
  const cola = [ident];
  while (cola.length) { const g = cola.shift(); for (const s of proy) { const h = mul(s, g); if (!elems.has(h.join())) { elems.set(h.join(), h); cola.push(h); } } }
  assert.equal(elems.size, 120);
  for (const g of elems.values()) { const movidas = g.filter((x, i) => x !== i).length; assert.ok(movidas === 0 || movidas >= 4, `una colocación mueve ${movidas} esquinas`); }
  // y la herramienta lo dice igual: tres esquinas de arriba en ciclo (A-perm) no se puede alcanzar
  const aPerm = p.aplicarSecuencia(s0, p.parsear("R' F R' B2 R F' R' B2 R2"));
  assert.equal(v.validar(aPerm).valido, false);
  assert.equal(v.validar(p.aplicarSecuencia(s0, p.parsear("R U R' U' R U R' U' R U R' U'"))).valido, true);
});

test('consejos de vendados: «Abrir en la herramienta» usa el formato de bloqueos de la app', async () => {
  const { hashVendado } = await import('../src/tutoriales/ui.js');
  const { textoDeBloqueos, bloqueosDeURL } = await import('../src/app/bloqueos-ui.js');
  const { claveBloqueos } = await import('../src/core/bloqueos.js');
  const { DOS_BARRAS } = await import('../src/tutoriales/consejos.js');
  const h = hashVendado(DOS_BARRAS, "F2 U D' R2 D U' F2");
  const consulta = h.replace(/^#\/bandaged\?/, '');
  assert.equal(new URLSearchParams(consulta).get('bloqueos'), textoDeBloqueos(DOS_BARRAS));
  assert.equal(claveBloqueos(bloqueosDeURL({ hash: '#' + consulta, search: '' })), claveBloqueos(DOS_BARRAS));
  assert.equal(new URLSearchParams(consulta).get('caso'), "F2 U D' R2 D U' F2");
});

// ---------- Lo que dicen las frases, no solo el algoritmo (repaso general, parte 2, 23/12/2026) ----------
const textosDe = (id) => { const t = TUTORIALES.find((x) => x.id === id); return t.partes.flatMap((x) => [...(x.texto || []), ...x.etapas.flatMap((et) => [...et.texto, ...(et.algoritmos || []).map((a) => a.texto)])]).join('\n'); };
const etapaDe = (id, titulo) => TUTORIALES.find((x) => x.id === id).partes.flatMap((x) => x.etapas).find((et) => et.titulo === titulo);
/** Pegatina de la pieza `c` (p. ej. UFR) que está en la cara k. */
const pegatina = (E, c, k) => E.piezas.find((z) => z.caras.length === c.length && [...c].every((q) => z.caras.includes(q))).pegatinas.find((i) => E.caras[E.s0[i]] === k);
const aplicar = (E, e, alg) => (alg ? E.p.aplicarSecuencia(e, E.p.parsear(alg)) : e);
const casoDe = (E, alg) => E.p.aplicarSecuencia(E.s0.slice(), E.p.invertir(E.p.parsear(alg)));
/** Lados de una capa en los que las dos esquinas enseñan el mismo color («faros»). */
const faros = (E, e, capa) => ['F', 'R', 'B', 'L'].filter((f) => { const [a, b] = 'FB'.includes(f) ? 'LR' : 'FB'; return e[pegatina(E, capa + f + a, f)] === e[pegatina(E, capa + f + b, f)]; }).join('');
const GIROS_U = ['', 'U', 'U2', "U'"];

test('tutoriales 4x4 y 6x6: el orden de los centros que dice el texto es el del cubo', async () => {
  const COLOR = ['blanco', 'rojo', 'verde', 'amarillo', 'naranja', 'azul'];
  for (const id of ['4x4', '6x6']) {
    const E = await crearEfecto(id), e = aplicar(E, E.s0.slice(), 'z2');
    const ver = (c) => COLOR[e[E.pegatinasCara(c)[0]]];
    const m = /con el (\w+) abajo y el (\w+) delante, el (\w+) a la derecha/.exec(textosDe(id));
    assert.ok(m, id);
    assert.deepEqual(m.slice(1), [ver('D'), ver('F'), ver('R')], id);
  }
});

test('tutorial 6x6: hay algoritmo para la paridad de una sola capa de aristas; en el 4x4 no se habla de ella', () => {
  const algs = etapaDe('6x6', 'Paridades').algoritmos.map((a) => a.alg);
  assert.ok(algs.includes(PARIDADES_GRANDES.arista7capa2) && algs.includes(PARIDADES_GRANDES.arista7capa3));
  assert.doesNotMatch(textosDe('4x4'), /paridad de aristas/);
});

test('tutorial 2x2: cada PBL es el caso que dice su nombre, con las parejas donde dice', async () => {
  const E = await crearEfecto('2x2');
  const tipo = (f) => (f.length === 4 ? 'todas' : f);
  for (const q of PBL_2x2) {
    const e = casoDe(E, q.alg), U = tipo(faros(E, e, 'U')), D = tipo(faros(E, e, 'D'));
    assert.deepEqual({ U, D }, q.parejas, q.nombre);
    const dice = (x) => (x === 'todas' ? 'resuelta' : x ? 'contigua' : 'diagonal');
    if (/ arriba y /.test(q.nombre)) assert.equal(q.nombre.toLowerCase(), `${dice(U)} arriba y ${dice(D)} abajo`);
    else if (/^Doble/.test(q.nombre)) assert.deepEqual([dice(U), dice(D)], Array(2).fill(q.nombre.split(' ')[1]));
    else if (/ abajo$/.test(q.nombre)) assert.deepEqual([dice(U), dice(D)], ['resuelta', q.nombre.split(' ')[0].toLowerCase()]);
  }
});

test('tutorial 3x3: la cruz con capas anchas y las esquinas amarillas acaban como dice el texto', async () => {
  const E = await crearEfecto('3x3');
  const cruz = (e) => ['UB', 'UR', 'UF', 'UL'].filter((c) => e[pegatina(E, c, 'U')] === 0).join('+') || 'punto';
  const ancha = OLL_ARISTAS[1].alg;
  const pasos = new Map();
  for (const o of OLL.filter((x) => x.n)) for (const u of GIROS_U) { const e = aplicar(E, casoDe(E, String(o.alg)), u); pasos.set(cruz(e), cruz(aplicar(E, e, ancha))); }
  assert.equal(pasos.get('UR+UF'), 'UB+UR+UF+UL', 'con la L delante a la derecha, la cruz');
  assert.equal(pasos.get('punto'), 'UB+UF', 'desde el punto, la línea');
  assert.match(textosDe('3x3'), /con la L delante a la derecha, la cruz; desde el punto, la línea/);
  // esquinas: Aa con los faros detrás y Ab con los faros a la derecha las colocan todas; sin faros, uno los da
  const alg = (n) => PLL.find((x) => x.nombre === n).alg;
  let sin = 0;
  for (const c of PLL) for (const u of GIROS_U) {
    const e = aplicar(E, casoDe(E, c.alg), u), f = faros(E, e, 'U');
    if (f === 'B') assert.equal(faros(E, aplicar(E, e, alg('Aa')), 'U').length, 4, c.nombre);
    if (f === 'R') assert.equal(faros(E, aplicar(E, e, alg('Ab')), 'U').length, 4, c.nombre);
    if (!f) { sin++; for (const n of ['Aa', 'Ab']) assert.equal(faros(E, aplicar(E, e, alg(n)), 'U').length, 1); }
  }
  assert.ok(sin > 0);
  assert.match(textosDe('3x3'), /ponlas detrás y aplica Aa/);
  assert.match(textosDe('3x3'), /con los faros a la derecha/);
});

test('tutorial Pyraminx: la última capa tiene los casos que dice (la mitad, ciclo y dos volteadas: ciclo y después voltear)', async () => {
  const E = await crearEfecto('pyraminx'), U = ['', 'U', "U'"];
  const [ciclo, reves, voltear] = etapaDe('pyraminx', 'Última capa').algoritmos.map((a) => a.alg);
  const tras = (estados, algs) => estados.flatMap((e) => U.flatMap((u) => algs.flatMap((a) => U.map((v) => aplicar(E, aplicar(E, aplicar(E, e, u), a), v)))));
  const claves = (l) => new Set(l.map((e) => e.join()));
  const resueltos = U.map((u) => aplicar(E, E.s0.slice(), u));
  const ciclos = tras(resueltos, [ciclo, reves]), volteos = tras(resueltos, [voltear]);
  // (los casos que resuelven ciclo y después voltear, en ese orden: sus inversos, voltear y después ciclo)
  const ambos = claves(tras(volteos, [ciclo, reves]));
  for (const k of [...claves(resueltos), ...claves(ciclos), ...claves(volteos)]) ambos.delete(k);
  // salvo el ajuste de U (3 posiciones): 1 resuelto, 2 ciclos, 3 volteos y 6 con las dos cosas
  assert.deepEqual([claves(resueltos).size, claves(ciclos).size, claves(volteos).size, ambos.size].map((n) => n / 3), [1, 2, 3, 6]);
  assert.match(textosDe('pyraminx'), /la mitad de los casos/);
});

test('tutorial Skewb: con una capa hecha las otras esquinas solo pueden estar giradas, y los casos de centros que dice', async () => {
  const E = await crearEfecto('skewb'), p = E.p;
  const abajo = E.piezas.filter((z) => z.pegatinas.length === 3 && !z.caras.includes('U'));
  assert.equal(abajo.length, 4);
  // cada giro de las esquinas de abajo por el orden de sus pegatinas; ninguna colocación distinta de la buena es posible
  const perms = (l) => (l.length ? l.flatMap((x, i) => perms([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r])) : [[]]);
  let validos = 0;
  for (const q of perms([0, 1, 2, 3])) for (let g = 0; g < 81; g++) {
    const e = E.s0.slice();
    abajo.forEach((z, k) => { const o = abajo[q[k]].pegatinas, giro = Math.floor(g / 3 ** k) % 3; z.pegatinas.forEach((i, j) => { e[i] = E.s0[o[(j + giro) % 3]]; }); });
    if (!p.validar(e).valido) continue;
    validos++;
    assert.deepEqual(q, [0, 1, 2, 3], 'solo con cada esquina en su sitio');
  }
  assert.ok(validos > 1);
  assert.match(textosDe('skewb'), /las cuatro esquinas de abajo ya están en su sitio: solo pueden estar giradas/);
  // centros: las colocaciones de los cinco que faltan (pares) y cuántos algoritmos piden, sujetando el cubo de cualquier forma
  const L = [...'URFDLB'], centro = Object.fromEntries(E.piezas.filter((z) => z.pegatinas.length === 1).map((z) => [z.caras[0], z.pegatinas[0]]));
  const comp = (a, b) => L.map((_, k) => a[b[k]]);
  const inv = (a) => { const r = []; a.forEach((x, k) => { r[x] = k; }); return r; };
  const deLetras = (t) => [...t].map((c) => L.indexOf(c));
  const cerrar = (gens) => { const d = new Map([[[0, 1, 2, 3, 4, 5].join(), 0]]); let f = [[0, 1, 2, 3, 4, 5]]; for (let n = 1; f.length; n++) { const s = []; for (const a of f) for (const g of gens) { const c = comp(a, g); if (!d.has(c.join())) { d.set(c.join(), n); s.push(c); } } f = s; } return d; };
  const rotaciones = [...cerrar([deLetras('BRUFLD'), deLetras('UFLDBR')]).keys()].map((k) => k.split(',').map(Number)); // x e y
  assert.equal(rotaciones.length, 24);
  const gens = etapaDe('skewb', 'Centros').algoritmos.flatMap(({ alg }) => { const r = E.colores(alg); const g = L.map((c) => L.indexOf(E.caras[r[centro[c]]])); return rotaciones.map((q) => comp(q, comp(g, inv(q)))); });
  const cuenta = {};
  for (const [k, n] of cerrar(gens)) {
    const a = k.split(',').map(Number);
    if (a[0] !== 0) continue; // el de arriba ya está
    const mal = a.filter((x, i) => x !== i).length, tipo = { 0: 'resuelto', 3: 'tres', 4: 'parejas', 5: 'cinco' }[mal];
    (cuenta[tipo] ||= []).push(n);
  }
  assert.deepEqual(Object.fromEntries(Object.entries(cuenta).map(([k, v]) => [k, v.length])), { resuelto: 1, tres: 20, parejas: 15, cinco: 24 });
  assert.equal(Math.max(...Object.values(cuenta).flat()), 4, 'nunca más de cuatro algoritmos');
  assert.ok(Math.min(...cuenta.cinco) > 1, 'los cinco en ciclo no salen con uno solo');
  assert.match(textosDe('skewb'), /24 de las 60 colocaciones/);
  assert.match(textosDe('skewb'), /nunca hacen falta más de cuatro/);
});

test('consejos de shape mods: dos centros a un cuarto de vuelta con todo lo demás bien es un estado normal', async () => {
  const alg = etapaDe('shapemods', 'Herramientas').algoritmos.find((a) => a.efecto.centros.veces === 4).alg;
  const cuantos = {};
  for (const id of ['axis', 'fisher', 'windmill']) {
    const p = await cargarPuzzle(id), s0 = p.estadoResuelto(), e = p.aplicarSecuencia(s0, p.parsear(alg));
    for (const k of ['cp', 'co', 'ep', 'eo']) assert.deepEqual([...e[k]], [...s0[k]]);
    assert.equal(p.validar(e).valido, true);
    assert.equal(p.estaResuelto(e), false);
    cuantos[id] = e.ct.filter((x, i) => x !== s0.ct[i]).length;
  }
  assert.deepEqual(cuantos, { axis: 2, fisher: 1, windmill: 1 });
  assert.doesNotMatch(textosDe('shapemods'), /hay algo mal en otro sitio/);
});

test('consejos de vendados: dos barras, dónde están tras cada parte de A', () => {
  const a = etapaDe('bandaged', 'Dos barras (3x1x1)').algoritmos[0];
  const v = crear3x3Vendado(a.efecto.bloques);
  const LET = 'URFDLB', s0 = v.estadoResuelto();
  const sitio = (e) => v.piezasDeBloques(e).map((b) => [...new Set(b.pegatinas.map((i) => LET[s0[i]]))].sort().join(''));
  const tras = (alg) => sitio(v.aplicarSecuencia(s0, v.parsear(alg)));
  const A = "U D' R2 U' D";
  assert.ok(a.alg.startsWith(A));
  const [arriba, abajo] = sitio(s0);
  assert.ok(tras("U D'")[1].includes('R') && !tras("U D'")[0].includes('R'), "tras U D', la de abajo está en la capa R y la de arriba no");
  assert.equal(tras(A)[0], arriba, 'la de arriba vuelve');
  assert.notEqual(tras(A)[1], abajo, 'la de abajo no');
  assert.ok(tras(A)[1].includes('U') && tras(A)[1].includes('B'), 'está arriba detrás');
  assert.deepEqual(tras(a.alg), [arriba, abajo], 'al final, las dos en su sitio');
  assert.match(a.texto, /Al acabar A, la barra de abajo está en otro sitio \(arriba detrás\)/);
});
