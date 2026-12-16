// Tutoriales (sesión «Tutorials»): cada algoritmo y cada ejemplo de los tutoriales y de los consejos se aplica al
// modelo de su puzzle y tiene que hacer lo que dice su `efecto` (qué piezas cambia, qué deja igual, su orden…); cada
// giro de la notación existe; cada «practicar» apunta a un método y una etapa reales del modo aprender.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIALES } from '../src/tutoriales/indice.js';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { crearEfecto } from './tutoriales-efecto.mjs';
import { estadoResueltoIds, aplicarSecuenciaIds } from '../src/puzzles/square1-motor.js';
import { crear3x3Vendado } from '../src/puzzles/vendado.js';
import { rngConSemilla } from '../src/core/rng.js';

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
  if (!cache.has(id)) cache.set(id, await crearEfecto(id));
  const E = cache.get(id);
  let res;
  try { res = E.efecto(a.alg); } catch (err) { return [`no se puede aplicar: ${err.message}`]; }
  const { cambios, porTipo } = res;
  if (!cambios.length && !ef.orden) fallos.push('no cambia nada');
  if (ef.respeta) for (const c of ef.respeta) { const n = cambios.filter((x) => x.caras.includes(c)).length; if (n) fallos.push(`cambian ${n} piezas de la cara ${c}`); }
  if (ef.capa) { const n = cambios.filter((x) => !x.caras.includes(ef.capa)).length; if (n) fallos.push(`cambian ${n} piezas fuera de la capa ${ef.capa}`); }
  if (ef.cambia) {
    const tipos = new Set([...Object.keys(ef.cambia), ...Object.keys(porTipo)]);
    for (const t of tipos) if ((porTipo[t] || 0) !== (ef.cambia[t] || 0)) fallos.push(`${t} que cambian: ${porTipo[t] || 0}, dice ${ef.cambia[t] || 0}`);
  }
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
  if (ef.bloques) {
    const v = crear3x3Vendado(ef.bloques);
    try { v.aplicarSecuencia(v.estadoResuelto(), v.parsear(a.alg)); } catch (err) { fallos.push(`con esos bloques no se puede: ${err.message}`); }
  }
  return fallos;
}

/**
 * Secuencias de dos o más movimientos escritas en los textos (párrafos y descripciones): cada una tiene que ser un trozo
 * de un algoritmo comprobado del mismo tutorial (o de su puzzle de ejemplo). Devuelve las que no lo son.
 */
async function secuenciasSinComprobar(t) {
  // un movimiento escrito: cara o capas (con w o número), punta del Pyraminx, cara del Megaminx o giro del Square-1;
  // las rotaciones sueltas (x, y, z) no cuentan (la «y» es también una palabra)
  const MOV = /^(\d*[URFDLB]w?|[urlb]|DBR|DBL|DR|DL|BR|BL)(2'|2|'|\+\+|--)?$|^\(-?\d+,-?\d+\)$|^\/$/;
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
  test(`tutorial ${t.id}: notación, rutas y etapas del modo aprender`, async () => {
    const p = await cargarPuzzle(t.puzzle);
    for (const g of (t.notacion && t.notacion.giros) || []) p.aplicarSecuencia(p.estadoResuelto(), p.parsear(g));
    if (t.vista) p.aplicarSecuencia(p.estadoResuelto(), p.parsear(t.vista));
    const practicas = t.partes.flatMap((x) => x.etapas).map((et) => et.practicar).filter(Boolean);
    if (!practicas.length) return;
    assert.ok(p.metodosAprender, `${t.puzzle} no tiene modo aprender`);
    const rng = rngConSemilla(7);
    /** @type {Map<string, Set<string>>} */
    const vistas = new Map();
    const falta = () => practicas.filter((x) => !(vistas.get(x.metodo) || new Set()).has(x.etapa));
    for (let k = 0; k < 40 && falta().length; k++) {
      const scr = p.generarScramble(rng);
      for (const m of new Set(falta().map((x) => x.metodo))) {
        assert.ok(p.metodosAprender.some((x) => x.id === m), `método ${m}`);
        const r = p.aprender(p.aplicarSecuencia(p.estadoResuelto(), scr), m);
        assert.ok(r.ok);
        if (!vistas.has(m)) vistas.set(m, new Set());
        for (const et of r.etapas) /** @type {Set<string>} */ (vistas.get(m)).add(et.nombre);
      }
    }
    assert.deepEqual(falta(), []);
  });
}
test('tutoriales: ids únicos y cuenta de algoritmos', () => {
  assert.equal(new Set(TUTORIALES.map((t) => t.id)).size, TUTORIALES.length);
  console.log(`algoritmos comprobados: ${contados.algoritmos}`);
});
