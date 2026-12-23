// Colores personalizados por puzzle (sesión «colores personalizados»): solo presentación.
//   - colores.js: guardar / leer / restablecer, localStorage bloqueado, renombrador con género y número,
//     aviso de colores iguales o parecidos;
//   - la app (jsdom, sin WebGL): elegir colores en el panel, «recargar» (otra página con el mismo
//     localStorage), restablecer, nombres propios en los mensajes, localStorage bloqueado → esquema
//     estándar, y el mismo scramble y la misma solución con y sin colores propios (misma semilla);
//   - renderizar con opciones.paleta en los puzzles que dibujan con su paleta propia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import {
  leerAjustes, guardarAjustes, borrarAjustes, olvidarMemoria, paletaEfectiva, crearRenombrador, parecidosA, claveColores, formasNombre,
} from '../src/app/colores.js';
import { rngConSemilla } from '../src/core/rng.js';
import { cargarPuzzle } from '../src/puzzles/index.js';
// Avisos de jsdom que no son errores de la app: no tiene WebGL (getContext) y su lector de CSS no entiende el de
// Tailwind v4 (@layer, @property, anidado; sesión «portada nueva»): los navegadores sí (comprobar-diseno.py, sin
// errores de consola). jsdom no maqueta, así que ese CSS no cambia nada en los tests.
const AVISO_JSDOM = /HTMLCanvasElement|Could not parse CSS stylesheet/;

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** localStorage de mentira (Map) */
function almacenMemoria() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, m };
}
const bloqueado = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); }, removeItem() { throw new Error('SecurityError'); } };

const BASE = [
  { nombre: 'blanco', hex: '#f4f4f4' }, { nombre: 'rojo', hex: '#d62828' }, { nombre: 'verde', hex: '#1f9d55' },
  { nombre: 'amarillo', hex: '#ffd500' }, { nombre: 'naranja', hex: '#f47c00' }, { nombre: 'azul', hex: '#1d5ad8' },
];

test('colores: guardar, leer, restablecer; los valores iguales al estándar no se guardan', () => {
  olvidarMemoria();
  const a = almacenMemoria();
  assert.equal(leerAjustes('3x3', a), null, 'sin nada guardado: estándar');
  assert.equal(guardarAjustes('3x3', BASE, [{ hex: '#1C1C1E', nombre: 'negro' }, { hex: '#d62828' }, null, null, null, null], a), true);
  olvidarMemoria(); // «recargar»
  const leido = leerAjustes('3x3', a);
  assert.deepEqual(leido?.colores[0], { hex: '#1c1c1e', nombre: 'negro' });
  assert.equal(leido?.colores[1], null, 'el rojo estándar no se guarda');
  const ef = paletaEfectiva(BASE, leido);
  assert.equal(ef[0].hex, '#1c1c1e');
  assert.equal(ef[0].nombre, 'negro');
  assert.equal(ef[2], BASE[2]);
  assert.notEqual(ef, BASE);
  assert.equal(paletaEfectiva(BASE, null), BASE, 'sin cambios, la misma paleta');
  // por puzzle: el del 2x2 no cambia
  assert.equal(leerAjustes('2x2', a), null);
  borrarAjustes('3x3', a);
  olvidarMemoria();
  assert.equal(leerAjustes('3x3', a), null, 'restablecido');
  assert.equal(a.m.has(claveColores('3x3')), false);
  // basura en localStorage: se ignora
  a.setItem(claveColores('3x3'), '{no es json');
  assert.equal(leerAjustes('3x3', a), null);
  a.setItem(claveColores('3x3'), JSON.stringify({ v: 1, colores: [{ hex: 'rojo', nombre: '<b>' }] }));
  const raro = leerAjustes('3x3', a);
  assert.equal(paletaEfectiva(BASE, raro)[0].hex, '#f4f4f4', 'hex no válido ignorado');
  assert.equal(paletaEfectiva(BASE, raro)[0].nombre, 'blanco', 'nombre no válido ignorado');
});

test('colores: localStorage bloqueado → estándar al cargar; los cambios valen hasta recargar', () => {
  olvidarMemoria();
  assert.equal(leerAjustes('square1', bloqueado), null);
  assert.equal(guardarAjustes('square1', BASE, [{ hex: '#1c1c1e', nombre: 'negro' }], bloqueado), false, 'avisa de que no se pudo guardar');
  assert.equal(leerAjustes('square1', bloqueado)?.colores[0]?.nombre, 'negro', 'en memoria mientras no se recarga');
  olvidarMemoria();
  assert.equal(leerAjustes('square1', bloqueado), null, 'tras recargar: estándar');
  assert.doesNotThrow(() => borrarAjustes('square1', bloqueado));
});

test('colores: renombrador con género, número y mayúsculas', () => {
  assert.deepEqual(formasNombre('blanco'), { ms: 'blanco', fs: 'blanca', mp: 'blancos', fp: 'blancas' });
  const ef = BASE.map((c) => ({ ...c }));
  ef[0] = { nombre: 'negro', hex: '#1c1c1e' };
  ef[2] = { nombre: 'dorado', hex: '#d4af37' };
  const T = crearRenombrador(BASE, ef);
  assert.equal(T('Haz la cruz blanca con las aristas blancas.'), 'Haz la cruz negra con las aristas negras.');
  assert.equal(T('Blanco arriba, el centro blanco y los bordes blancos'), 'Negro arriba, el centro negro y los bordes negros');
  assert.equal(T('la cara verde y el centro verde; las caras verdes'), 'la cara dorada y el centro dorado; las caras doradas');
  assert.equal(T('blanquecino y emblanco no se tocan'), 'blanquecino y emblanco no se tocan');
  assert.equal(T('rojo y azul siguen igual'), 'rojo y azul siguen igual');
  // sin nombres cambiados (solo el hex), el texto no cambia
  const soloHex = BASE.map((c) => ({ ...c }));
  soloHex[0] = { nombre: 'blanco', hex: '#000000' };
  assert.equal(crearRenombrador(BASE, soloHex)('la cruz blanca'), 'la cruz blanca');
  // intercambio de nombres: una sola pasada (blanco→amarillo y amarillo→blanco)
  const cruzado = BASE.map((c) => ({ ...c }));
  cruzado[0] = { ...cruzado[0], nombre: 'amarillo' };
  cruzado[3] = { ...cruzado[3], nombre: 'blanco' };
  assert.equal(crearRenombrador(BASE, cruzado)('cara blanca opuesta a la amarilla'), 'cara amarilla opuesta a la blanca');
});

test('colores: aviso de colores iguales o casi iguales', () => {
  const ef = BASE.map((c) => ({ ...c }));
  ef[5] = { nombre: 'azul', hex: '#d62828' };
  const p = parecidosA(ef, 5);
  assert.deepEqual(p.map((x) => [x.j, x.igual]), [[1, true]]);
  ef[5] = { nombre: 'azul', hex: '#d42a2a' };
  assert.deepEqual(parecidosA(ef, 5).map((x) => [x.j, x.igual]), [[1, false]], 'casi igual');
  assert.equal(parecidosA(BASE, 5).length, 0, 'la paleta estándar no tiene parecidos');
});

test('colores: renderizar con opciones.paleta (2D) en los puzzles que dibujan con su paleta', async () => {
  for (const id of ['3x3', 'pyraminx', 'skewb', 'square1', 'megaminx', 'fto', '3x3x2', 'mirror']) {
    const p = await cargarPuzzle(id);
    const pal = p.paleta.map((c, i) => (i === 0 ? { nombre: 'prueba', hex: '#123456' } : c));
    const estado = p.estadoResuelto();
    const normal = p.renderizar(estado);
    const otro = p.renderizar(estado, { paleta: pal });
    assert.ok(!/#123456/i.test(normal), `${id}: sin paleta propia no sale el color`);
    // los shape mods sombrean el material por cara: no sale el hex exacto, pero el dibujo cambia
    if (id === 'mirror') assert.notEqual(otro, normal, `${id}: con otro material el dibujo cambia`);
    else assert.ok(/#123456/i.test(otro), `${id}: con paleta propia se dibuja el color nuevo`);
    assert.equal(p.renderizar(estado), normal, `${id}: la paleta propia no se queda pegada`);
  }
});

// ---------------- la app en jsdom ----------------

let html = null;
function construir() {
  if (!html) {
    execFileSync(process.execPath, [path.join(raiz, 'scripts/build.mjs')], { stdio: 'ignore' });
    html = fs.readFileSync(path.join(raiz, 'dist/index.html'), 'utf8');
  }
  return html;
}
// mismas esperas que tests/app.test.mjs: vueltas ociosas, no reloj
function crearHasta(detalle) {
  return async (cond, ms = 30000) => {
    const vueltas = Math.ceil(ms / 20);
    let n = 0;
    while (!cond()) { if (n++ >= vueltas) throw new Error('tiempo agotado' + detalle()); await espera(20); }
  };
}
function cryptoConSemilla(win, semilla) {
  const rng = rngConSemilla(semilla);
  const getRandomValues = (buf) => { for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(rng() * 4294967296) % 2 ** (8 * buf.BYTES_PER_ELEMENT); return buf; };
  Object.defineProperty(win, 'crypto', { configurable: true, value: { getRandomValues } });
}
/** Abre la app; `guardado` se copia en su localStorage antes de arrancar (= recargar con lo guardado). */
async function abrir(t, { url = 'https://localhost/#/wca/3x3', guardado = null, bloquear = false, semilla = 20261209 } = {}) {
  let JSDOM, VirtualConsole;
  try { ({ JSDOM, VirtualConsole } = await import('jsdom')); } catch { t.skip('jsdom no instalado'); return null; }
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => { if (!AVISO_JSDOM.test(e.message)) console.error(e); });
  const errores = [];
  const dom = new JSDOM(construir(), {
    runScripts: 'dangerously', pretendToBeVisual: true, url, virtualConsole: vc,
    beforeParse: (win) => {
      cryptoConSemilla(win, semilla);
      if (guardado) for (const [k, v] of Object.entries(guardado)) win.localStorage.setItem(k, v);
      if (bloquear) Object.defineProperty(win, 'localStorage', { configurable: true, get() { throw new win.DOMException('bloqueado', 'SecurityError'); } });
    },
  });
  const w = dom.window;
  w.addEventListener('error', (e) => errores.push(e.message));
  await espera(0);
  const doc = w.document;
  const hasta = crearHasta(() => ': ' + (doc.getElementById('mensajes')?.textContent || ''));
  await hasta(() => doc.getElementById('scramble').textContent.length > 0 && !doc.getElementById('scramble').classList.contains('generando') && !doc.getElementById('nuevo').disabled);
  t.after(() => w.close());
  return { w, doc, hasta, errores };
}
/** Todo el localStorage de la página (para «recargar»). */
function volcar(w) {
  const o = {};
  for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); }
  return o;
}
async function resolver(ctx) {
  const { doc, hasta } = ctx;
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('.mensaje.error'), 60000);
  assert.equal(doc.querySelector('.mensaje.error'), null, doc.getElementById('mensajes').textContent);
  return [...doc.querySelectorAll('#movs li')].map((li) => li.textContent).join(' ');
}

test('app: colores — cambiar un nombre no rehace el panel (el clic siguiente no se pierde) y el tabulador no sale de él', async (t) => {
  const { w, doc } = await abrir(t);
  doc.getElementById('colores').click();
  const hoja = doc.getElementById('hoja-colores');
  const listo = hoja.querySelector('.hoja-pie .principal'), campo = hoja.querySelector('li[data-i="0"] .color-nombre'), otro = hoja.querySelector('li[data-i="1"] .color-nombre');
  // como al escribir y pulsar «Listo»: el change llega antes que el click, y el botón tiene que seguir siendo el mismo
  campo.value = 'Oro';
  otro.focus();
  campo.dispatchEvent(new w.Event('change', { bubbles: true }));
  assert.ok(listo.isConnected && campo.isConnected, 'los mismos botones y campos');
  assert.equal(doc.activeElement, otro, 'el foco no se pierde');
  assert.equal(campo.value, 'oro');
  assert.match(hoja.querySelector('li[data-i="0"] .color-etiqueta').textContent, /Blanco \(estándar: blanco\)/);
  assert.match(hoja.querySelector('li[data-i="0"] .color-muestra').getAttribute('aria-label'), /^Blanco: oro\./);
  assert.equal(hoja.querySelector('[data-accion="restablecer"]').disabled, false);
  assert.equal(w.cuboSolver.paleta()[0].nombre, 'oro');
  // el foco da la vuelta dentro del panel
  const tab = (shiftKey) => doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }));
  listo.focus();
  tab(false);
  assert.equal(doc.activeElement, hoja.querySelector('button'), 'del último al primero');
  tab(true);
  assert.equal(doc.activeElement, listo, 'del primero al último');
  listo.click();
  assert.equal(doc.getElementById('hoja-colores'), null);
});

test('app: colores — elegir en el panel, recargar, restablecer; mismo scramble y solución', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc } = ctx;
  const scramble = doc.getElementById('scramble').textContent;
  const boton = doc.getElementById('colores');
  assert.equal(boton.hidden, false, 'botón «Colores» visible');
  boton.click();
  const hoja = doc.getElementById('hoja-colores');
  assert.ok(hoja, 'panel abierto');
  assert.equal(hoja.querySelectorAll('li[data-i]').length, 6);
  // blanco → negro desde los colores sugeridos (el nombre sigue al color)
  hoja.querySelector('li[data-i="0"] .color-muestra').click();
  doc.querySelector('#hoja-colores li[data-i="0"] .color-sugerido[data-hex="#1c1c1e"]').click();
  assert.equal(doc.querySelector('#hoja-colores li[data-i="0"] .color-nombre').value, 'negro');
  // aviso al elegir un color igual a otro (azul = rojo) y desaparece al deshacerlo
  doc.querySelector('#hoja-colores li[data-i="5"] .color-muestra').click();
  const azul = doc.querySelector('#hoja-colores li[data-i="5"] .color-sugerido[data-hex="#d62828"]');
  if (azul) {
    azul.click();
    assert.match(doc.querySelector('#hoja-colores li[data-i="5"] .color-aviso').textContent, /mismo color/);
    w.cuboSolver.panelColores().restablecer();
    assert.equal(doc.querySelectorAll('#hoja-colores .color-aviso').length, 0);
    w.cuboSolver.panelColores().elegir(0, '#1c1c1e', 'negro');
  }
  // nombre propio escrito a mano (tras el color: no lo pisa)
  const campo = doc.querySelector('#hoja-colores li[data-i="2"] .color-nombre');
  campo.value = 'Esmeralda';
  campo.dispatchEvent(new w.Event('change', { bubbles: true }));
  w.cuboSolver.panelColores().elegir(2, '#0b6e4f', 'verde');
  assert.equal(w.cuboSolver.paleta()[2].nombre, 'esmeralda', 'el nombre propio se conserva al cambiar el color');
  doc.querySelector('#hoja-colores .hoja-pie .principal').click();
  assert.equal(doc.getElementById('hoja-colores'), null, 'panel cerrado');
  assert.equal(w.cuboSolver.paleta()[0].hex, '#1c1c1e');
  assert.equal(doc.getElementById('scramble').textContent, scramble, 'el scramble no cambia');
  assert.ok(doc.getElementById('vista-scramble').innerHTML.includes('#1c1c1e'), 'la vista 2D usa el negro');
  assert.ok(!doc.getElementById('vista-scramble').innerHTML.includes('#f4f4f4'), 'y ya no el blanco');
  const conColores = await resolver(ctx);

  // misma semilla sin colores propios: mismo scramble y misma solución
  const limpia = await abrir(t);
  assert.equal(limpia.w.cuboSolver.paleta()[0].hex, '#f4f4f4', 'otra página sin nada guardado: estándar');
  assert.equal(limpia.doc.getElementById('scramble').textContent, scramble);
  assert.equal(await resolver(limpia), conColores, 'la solución no depende de los colores');

  // recargar: se conserva
  const guardado = volcar(w);
  assert.ok(guardado[claveColores('3x3')], 'guardado en localStorage');
  const otra = await abrir(t, { guardado });
  assert.deepEqual(JSON.parse(JSON.stringify(otra.w.cuboSolver.paleta().map((c) => c.nombre).slice(0, 3))), ['negro', 'rojo', 'esmeralda']);
  // otro puzzle conserva su esquema
  const dos = await abrir(t, { guardado, url: 'https://localhost/#/wca/2x2' });
  assert.equal(dos.w.cuboSolver.paleta()[0].nombre, 'blanco', 'los colores son de cada puzzle');
  // restablecer
  otra.doc.getElementById('colores').click();
  otra.doc.querySelector('#hoja-colores [data-accion="restablecer"]').click();
  otra.doc.querySelector('#hoja-colores .hoja-pie .principal').click();
  assert.equal(otra.w.cuboSolver.paleta()[0].hex, '#f4f4f4');
  assert.equal(otra.w.localStorage.getItem(claveColores('3x3')), null, 'borrado de localStorage');
  for (const c of [ctx, limpia, otra, dos]) assert.deepEqual(c.errores, []);
});

test('app: colores — nombres propios en los mensajes (3x3 con una pegatina de otro color)', async (t) => {
  // una pegatina blanca pintada de otro color: el validador dice cuántas faltan y de qué color
  const mensajes = async (guardado) => {
    const ctx = await abrir(t, { guardado });
    if (!ctx) return null;
    const { doc, w, hasta } = ctx;
    // en el resuelto, la primera pegatina de la cara U es blanca y no es un centro
    doc.querySelectorAll('#paleta .color')[1].click();
    doc.querySelector('#vista-editor [data-i="0"]').dispatchEvent(new w.Event('click', { bubbles: true }));
    doc.getElementById('resolver').click();
    await hasta(() => doc.querySelector('.mensaje.error'), 60000);
    assert.deepEqual(ctx.errores, []);
    return doc.getElementById('mensajes').textContent;
  };
  const propio = await mensajes({ [claveColores('3x3')]: JSON.stringify({ v: 1, colores: [{ hex: '#1c1c1e', nombre: 'negro' }] }) });
  if (propio === null) return;
  assert.match(propio, /negr[oa]/, 'los mensajes dicen «negro»');
  assert.doesNotMatch(propio, /blanc[oa]/i, 'y nunca «blanco»');
  assert.match(/** @type {string} */ (await mensajes(null)), /blanc[oa]/i, 'sin colores propios, «blanco»');
});

test('app: colores — localStorage bloqueado: esquema estándar y el panel funciona hasta recargar', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/wca/square1', bloquear: true });
  if (!ctx) return;
  const { w, doc } = ctx;
  assert.equal(w.cuboSolver.paleta()[0].nombre, 'blanco');
  doc.getElementById('colores').click();
  w.cuboSolver.panelColores().elegir(0, '#1c1c1e', 'negro');
  assert.match(doc.getElementById('hoja-colores').textContent, /no deja guardar/);
  assert.equal(w.cuboSolver.paleta()[0].hex, '#1c1c1e', 'se usa mientras no se recarga');
  w.cuboSolver.panelColores().cerrar();
  assert.deepEqual(ctx.errores, []);
});
