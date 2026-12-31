// Prueba de humo de la interfaz construida (dist/index.html) con jsdom.
//  1. Sin Worker (jsdom no tiene): todo en el hilo principal.
//  2. Editor del Square-1: mover piezas hasta una forma muy restringida, girar, resolver y reproducir.
//  3. Con un Worker de verdad: el código empaquetado del Worker se ejecuta en worker_threads.
//  4. Worker que falla al arrancar o durante el uso: la app pasa al hilo principal.
import { test } from './trozos.mjs';
import assert from 'node:assert/strict';
import { atender } from '../src/app/servicio.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { Worker as NodeWorker } from 'node:worker_threads';
import { CENTROS as CENTROS_MEGA } from '../src/puzzles/megaminx-piezas.js';
import { PALETA_MEGA } from '../src/puzzles/megaminx-geo.js';
import { rngConSemilla } from '../src/core/rng.js';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Esperas que no dependen de la velocidad de la máquina (sesión de mantenimiento, 27/11/2026) ----------
// Antes, `hasta(cond, ms)` fallaba si la condición no se cumplía en `ms` milisegundos de reloj: en un PC
// lento (o con la CPU cargada) las tablas generadas en el hilo principal o en el Worker se comían ese
// tiempo y el test fallaba sin que la app hiciera nada mal. Ahora el presupuesto se cuenta en VUELTAS
// OCIOSAS de INTERVALO ms: una vuelta solo cuenta si (a) el hilo principal no estaba bloqueado
// calculando (si lo está, el temporizador no salta y la vuelta no ocurre) y (b) ningún Worker
// (worker_threads) tiene una petición sin responder. Es decir: se espera a los eventos de la app el
// tiempo que haga falta y solo se cuenta el tiempo en que la app no está haciendo nada. En una máquina
// lenta cada vuelta dura lo mismo o más, nunca menos: el presupuesto nunca se queda corto por velocidad.
const INTERVALO = 20;
/**
 * @param {() => number} pendientes peticiones a un Worker aún sin respuesta (trabajo en marcha)
 * @param {() => string} detalle texto añadido al error (p. ej. los mensajes de la app)
 */
function crearHasta(pendientes = () => 0, detalle = () => '') {
  return async (cond, ms = 30000) => {
    const vueltas = Math.ceil(ms / INTERVALO);
    let ociosas = 0;
    while (!cond()) {
      if (ociosas >= vueltas) throw new Error('tiempo agotado (sin actividad de la app)' + detalle());
      await espera(INTERVALO);
      if (!pendientes()) ociosas++;
    }
  };
}
/** Peticiones sin responder de los Workers de instalarWorker en esa ventana (0 si no los hay). */
const pendientesDe = (win) => () => (win.__peticionesPendientes ? win.__peticionesPendientes() : 0);

// La interfaz arranca en una microtarea justo después del script (src/app/entrada.js la carga con import();
// sesión «carga más rápida»). En un navegador nada puede pasar entre el final del script y esa microtarea,
// pero el constructor de JSDOM devuelve el control antes de vaciarlas: los tests esperan a que se vacíen
// (un temporizador de 0 ms corre después de todas) antes de su primera acción, como un usuario real.
const trasArrancar = () => espera(0);
// Elegir un puzzle por primera vez lo construye (registro perezoso): import() de su módulo, que en el build es
// una cadena de microtareas. Los dos paneles cambian antes de que el navegador pinte o atienda cualquier otra
// cosa (otra tarea, otro clic), que es lo que ve el usuario. Los tests que comprueban «al momento» tras un clic
// ceden SOLO microtareas (ningún temporizador ni respuesta de un Worker puede colarse) antes de mirar.
const vaciarMicrotareas = async () => { for (let i = 0; i < 200; i++) await null; };

// Avisos de jsdom que no son errores de la app: no tiene WebGL (getContext) y su lector de CSS no entiende el de
// Tailwind v4 (@layer, @property, anidado; sesión «portada nueva»): los navegadores sí (comprobar-diseno.py, sin
// errores de consola). jsdom no maqueta, así que ese CSS no cambia nada en los tests.
const AVISO_JSDOM = /HTMLCanvasElement|Could not parse CSS stylesheet/;

let html = null;
function construir() {
  if (!html) {
    execFileSync(process.execPath, [path.join(raiz, 'scripts/build.mjs')], { stdio: 'ignore' });
    html = fs.readFileSync(path.join(raiz, 'dist/index.html'), 'utf8');
  }
  return html;
}

// La app saca los scrambles de crypto.getRandomValues (rngSeguro): en jsdom se cambia por una
// secuencia con semilla fija para que cada ejecución pruebe los mismos casos (APP_SEMILLA=n
// para probar otros). Los Workers reales (worker_threads) siguen usando el crypto de Node.
const SEMILLA_APP = parseInt(process.env.APP_SEMILLA || '20261123', 10);
function cryptoConSemilla(win) {
  const rng = rngConSemilla(SEMILLA_APP);
  const original = win.crypto;
  const getRandomValues = (buf) => { for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(rng() * 4294967296) % 2 ** (8 * buf.BYTES_PER_ELEMENT); return buf; };
  Object.defineProperty(win, 'crypto', { configurable: true, value: { getRandomValues, subtle: original && original.subtle, randomUUID: original && original.randomUUID && original.randomUUID.bind(original) } });
}

// Noche 11: la app abre en la portada (#/); las herramientas de siempre están en WCA Puzzles (#/wca),
// así que por defecto los tests abren #/wca. Los de bloqueos abren Bandaged Cubes (#/bandaged).
async function abrir(t, { beforeParse, url = 'https://localhost/#/wca', esperarHerramienta = true } = {}) {
  // (sin capturar: si jsdom no se puede cargar, el test falla; saltarlo dejaba la app sin probar y todo en verde)
  const { JSDOM, VirtualConsole } = await import('jsdom');
  const errores = [];
  // jsdom no tiene WebGL: la app usa la vista 2D (y el aviso de getContext no es un error)
  const vc = new VirtualConsole();
  vc.sendTo(console, { omitJSDOMErrors: true });
  vc.on('jsdomError', (e) => { if (!AVISO_JSDOM.test(e.message)) console.error(e); });
  const dom = new JSDOM(construir(), { runScripts: 'dangerously', pretendToBeVisual: true, url, beforeParse: (win) => { cryptoConSemilla(win); if (beforeParse) beforeParse(win); }, virtualConsole: vc });
  const w = dom.window;
  w.addEventListener('error', (e) => errores.push(e.message));
  await trasArrancar();
  const doc = w.document;
  const hasta = crearHasta(pendientesDe(w), () => ': ' + (doc.getElementById('mensajes')?.textContent || ''));
  if (esperarHerramienta) await hasta(() => doc.getElementById('scramble').textContent.length > 0 && !doc.getElementById('scramble').classList.contains('generando'));
  return { w, doc, hasta, errores };
}

async function elegirPuzzle(ctx, nombre) {
  const { doc, hasta } = ctx;
  const chip = () => [...doc.querySelectorAll('#selector .chip')].find((c) => c.textContent === nombre);
  chip().click();
  await hasta(() => chip().getAttribute('aria-pressed') === 'true' && doc.querySelector('#vista-scramble svg') && !doc.getElementById('nuevo').disabled && !doc.getElementById('scramble').classList.contains('generando'));
  await espera(60);
}

async function resolverYReproducir(ctx, nombre) {
  const { doc, hasta } = ctx;
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('.mensaje.error'));
  assert.equal(doc.querySelector('.mensaje.error'), null, `${nombre}: ${doc.getElementById('mensajes').textContent}`);
  // reproducir paso a paso hasta el final con "siguiente": cada paso debe dibujarse sin errores
  const n = doc.querySelectorAll('#movs li').length;
  for (let i = 0; i < n; i++) doc.getElementById('r-adelante').click();
  assert.match(doc.getElementById('paso').textContent, /Resuelto/);
  // y el estado mostrado al final de la solución está resuelto de verdad (no solo el texto)
  assert.equal(ctx.w.cuboSolver.resuelto(), true, `${nombre}: la solución no deja el puzzle resuelto`);
}

test('app: sin Worker, construye, carga y resuelve un scramble en cada puzzle con solver', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  assert.match(doc.getElementById('modo-calculo').textContent, /hilo principal/);
  const nChips = doc.querySelectorAll('#selector .chip').length;
  assert.ok(nChips >= 8);
  for (let k = 0; k < nChips; k++) {
    const nombre = doc.querySelectorAll('#selector .chip')[k].textContent;
    await elegirPuzzle(ctx, nombre);
    const chip = doc.querySelectorAll('#selector .chip')[k];
    assert.ok(doc.getElementById('scramble').textContent.length > 0, nombre + ': scramble vacío');
    assert.equal(doc.getElementById('nota-scramble').hidden, nombre !== 'Megaminx', nombre + ': indicación bajo la vista previa');
    const conSolver = chip.classList.contains('con-solver');
    assert.equal(doc.getElementById('proximamente').hidden, conSolver, nombre + ': aviso "próximamente"');
    if (nombre === 'Square-1') assert.ok(conSolver, 'el Square-1 ya no está "próximamente"');
    if (!conSolver) continue;
    doc.getElementById('cargar').click();
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('.mensaje.error'));
    assert.equal(doc.querySelector('.mensaje.error'), null, nombre + ': error al resolver');
    doc.getElementById('r-fin').click();
    assert.match(doc.getElementById('paso').textContent, /Resuelto/);
    assert.equal(w.cuboSolver.resuelto(), true, nombre + ': la solución no deja el puzzle resuelto');
    // pintar una pegatina y comprobar que el validador se queja
    doc.getElementById('resetear').click();
    const peg = doc.querySelector('#vista-editor .pegatina');
    doc.querySelectorAll('#paleta .color')[1].click();
    peg.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    doc.getElementById('resolver').click();
    try { await hasta(() => doc.querySelector('.mensaje.error'), 10000); } catch { assert.fail(`${nombre}: el validador no se queja tras pintar una pegatina (${doc.getElementById('mensajes').textContent})`); }
  }
  assert.deepEqual(errores, []);
  w.close();
});

// Sesión «509 giros» (26/11/2026): tras «Nuevo scramble», «Resolver» seguía resolviendo el estado
// cargado ANTES (el editor no cambiaba): cuatro scrambles distintos daban la misma solución.
test('app: tras un scramble nuevo, Resolver no resuelve el estado del scramble anterior', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const listo = () => doc.getElementById('scramble').textContent.length > 0 && !doc.getElementById('scramble').classList.contains('generando');
  const resolver = async () => {
    doc.getElementById('resolver').click();
    await hasta(() => (!doc.getElementById('solucion').hidden && !doc.getElementById('resolver').disabled) || doc.querySelector('.mensaje.error'));
    assert.equal(doc.querySelector('.mensaje.error'), null);
    return doc.getElementById('movs').textContent;
  };
  doc.getElementById('cargar').click();
  const e1 = JSON.stringify(Array.from(w.cuboSolver.editor()));
  const s1 = await resolver();
  // scramble nuevo SIN pulsar «Cargar»: el editor (sin tocar desde que se cargó) pasa al scramble nuevo
  const scr1 = doc.getElementById('scramble').textContent;
  doc.getElementById('nuevo').click();
  await hasta(() => listo() && doc.getElementById('scramble').textContent !== scr1);
  assert.notEqual(JSON.stringify(Array.from(w.cuboSolver.editor())), e1, 'el editor sigue con el estado del scramble anterior');
  assert.equal(doc.getElementById('solucion').hidden, true, 'la solución del scramble anterior sigue a la vista');
  const s2 = await resolver();
  assert.notEqual(s2, s1, 'misma solución que el scramble anterior');
  doc.getElementById('r-fin').click();
  assert.equal(w.cuboSolver.resuelto(), true);
  // si el usuario ha editado el estado, no se le borra: se le avisa de que no es el scramble actual
  doc.getElementById('resetear').click();
  const scr2 = doc.getElementById('scramble').textContent;
  doc.getElementById('cargar').click();
  // pintar una pegatina (editar el estado)
  doc.querySelectorAll('#paleta .color')[1].click();
  doc.querySelector('#vista-editor .pegatina').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const editado = JSON.stringify(Array.from(w.cuboSolver.editor()));
  doc.getElementById('nuevo').click();
  await hasta(() => listo() && doc.getElementById('scramble').textContent !== scr2);
  assert.equal(JSON.stringify(Array.from(w.cuboSolver.editor())), editado, 'se ha perdido el estado editado');
  assert.match(doc.getElementById('mensajes').textContent, /Cargar scramble actual/);
  assert.deepEqual(errores, []);
  w.close();
});

test('app: sin WebGL (jsdom), todo en 2D; el reproductor del scramble recorre los movimientos', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc, errores } = ctx;
  await elegirPuzzle(ctx, '3x3');
  assert.equal(doc.getElementById('modo-previa').hidden, true, 'sin WebGL no se ofrece el 3D');
  assert.equal(doc.getElementById('modo-editor').hidden, true);
  assert.equal(doc.getElementById('sin-3d').hidden, false, 'aviso de que no hay 3D');
  assert.equal(doc.getElementById('vista3d-scramble').hidden, true);
  assert.equal(doc.getElementById('vista-scramble').hidden, false);
  const n = doc.getElementById('scramble').textContent.trim().split(/\s+/).length;
  const svgFinal = doc.querySelector('#vista-scramble svg').outerHTML;
  assert.match(doc.getElementById('paso-scramble').textContent, /Scramble aplicado/);
  doc.getElementById('s-inicio').click();
  assert.match(doc.getElementById('paso-scramble').textContent, new RegExp(`Resuelto · 0/${n}`));
  const svgResuelto = doc.querySelector('#vista-scramble svg').outerHTML;
  assert.notEqual(svgResuelto, svgFinal);
  for (let i = 0; i < n; i++) doc.getElementById('s-adelante').click();
  assert.match(doc.getElementById('paso-scramble').textContent, /Scramble aplicado/);
  assert.equal(doc.querySelector('#vista-scramble svg').outerHTML, svgFinal, 'tras recorrer el scramble, la vista previa es la del scramble');
  doc.getElementById('s-atras').click();
  assert.match(doc.getElementById('paso-scramble').textContent, new RegExp(`${n - 1}/${n}`));
  // play en 2D: avanza solo
  doc.getElementById('s-inicio').click();
  doc.getElementById('s-play').click();
  // (antes: dormir 1,3 s y mirar; ahora se espera al primer paso, con presupuesto de vueltas ociosas)
  await ctx.hasta(() => parseInt(doc.getElementById('paso-scramble').textContent, 10) >= 1, 1300).catch(() => {});
  assert.ok(parseInt(doc.getElementById('paso-scramble').textContent, 10) >= 1, 'el play avanza: ' + doc.getElementById('paso-scramble').textContent);
  doc.getElementById('s-play').click();
  assert.equal(doc.getElementById('s-play').textContent, '▶');
  assert.deepEqual(errores, []);
  w.close();
});

// Piezas de cada capa leídas del SVG del editor: [{ j, esquina }]
function piezas(doc, capa) {
  const r = new Map();
  for (const el of doc.querySelectorAll('#vista-editor .pegatina')) {
    const i = +el.getAttribute('data-i');
    if (i === 9999 || Math.floor(i / 1000) !== capa) continue;
    const j = Math.floor((i % 1000) / 10), peg = i % 10;
    const x = r.get(j) || { j, esquina: false };
    if (peg === 2) x.esquina = true;
    r.set(j, x);
  }
  return [...r.values()].sort((a, b) => a.j - b.j);
}

test('app: editor del Square-1 (mover piezas hasta la estrella, girar, cargar, resetear, resolver y reproducir)', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  await elegirPuzzle(ctx, 'Square-1');
  const tocar = (i) => doc.querySelector(`#vista-editor .pegatina[data-i="${i}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const svgResuelto = doc.getElementById('vista-editor').innerHTML;
  // la herramienta "Mover piezas" está elegida por defecto
  assert.equal(doc.querySelector('#paleta .herramienta').getAttribute('aria-checked'), 'true');
  // Mover esquinas de abajo a arriba hasta que arriba haya 6 esquinas (la "estrella") y abajo 2
  for (let paso = 0; paso < 40; paso++) {
    const arriba = piezas(doc, 0), abajo = piezas(doc, 1);
    const nEsqArriba = arriba.filter((x) => x.esquina).length;
    if (nEsqArriba === 6) break;
    // una arista de arriba que tenga otra arista detrás, o si no cualquier arista
    const n = arriba.length;
    let a = arriba.find((x, k) => !x.esquina && !arriba[(k + 1) % n].esquina) || arriba.find((x) => !x.esquina);
    const b = abajo.find((x) => x.esquina);
    tocar(1000 + b.j * 10);
    assert.ok(doc.querySelector('#vista-editor .pegatina.sel'), 'la primera pieza tocada se marca');
    tocar(a.j * 10);
    assert.equal(doc.querySelector('.mensaje.error'), null, doc.getElementById('mensajes').textContent);
  }
  assert.equal(piezas(doc, 0).filter((x) => x.esquina).length, 6, 'arriba: estrella (6 esquinas, 0 aristas)');
  assert.equal(piezas(doc, 0).length, 6);
  assert.equal(piezas(doc, 1).filter((x) => x.esquina).length, 2, 'abajo: 2 esquinas y 8 aristas');
  // girar la estrella una casilla: con 6 esquinas solo hay dos alineaciones con "/" posible
  doc.querySelector('#acciones-editor [data-accion="a+"]').click();
  doc.querySelector('#acciones-editor [data-accion="b-"]').click();
  doc.querySelector('#acciones-editor [data-accion="medio"]').click();
  assert.match(doc.getElementById('vista-editor').textContent, /volteada/);
  await resolverYReproducir(ctx, 'Square-1 (estrella)');
  assert.equal(doc.getElementById('vista-editor').innerHTML.replace(/ sel/g, ''), svgResuelto, 'al final de la reproducción el puzzle está resuelto');
  // tocar la barra del medio con la herramienta la voltea
  doc.getElementById('resetear').click();
  tocar(9999);
  assert.match(doc.getElementById('vista-editor').textContent, /volteada/);
  // un estado imposible: pintar una pegatina
  doc.getElementById('resetear').click();
  doc.querySelectorAll('#paleta .color')[2].click();
  tocar(1);
  doc.getElementById('resolver').click();
  await hasta(() => doc.querySelector('.mensaje.error'));
  assert.match(doc.getElementById('mensajes').textContent, /pegatinas de color/);
  // cargar el scramble actual y resolverlo
  doc.getElementById('cargar').click();
  await resolverYReproducir(ctx, 'Square-1 (scramble)');
  assert.deepEqual(errores, []);
  w.close();
});

test('app: cubos grandes (4x4 y 5x5): vistas, rellenar cara, fases y reproducción', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  for (const nombre of ['4x4', '5x5']) {
    const N = +nombre[0];
    await elegirPuzzle(ctx, nombre);
    assert.equal(doc.getElementById('proximamente').hidden, true, `${nombre}: ya no está "próximamente"`);
    assert.equal(doc.querySelectorAll('#vista-editor .pegatina').length, 6 * N * N);
    // vista de una cara ampliada: solo se dibujan las N² pegatinas de esa cara
    doc.querySelector('#vistas-editor [data-vista="F"]').click();
    assert.equal(doc.querySelectorAll('#vista-editor .pegatina').length, N * N);
    assert.equal(doc.querySelector('#vistas-editor [data-vista="F"]').getAttribute('aria-pressed'), 'true');
    // rellenar la cara F de rojo con la herramienta: el validador se queja del número de pegatinas
    doc.querySelectorAll('#paleta .color')[1].click();
    doc.querySelector('#paleta [data-herramienta="rellenar"]').click();
    doc.querySelector('#vista-editor .pegatina').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const rojas = [...doc.querySelectorAll('#vista-editor .pegatina')].filter((x) => x.getAttribute('fill') === '#d62828').length;
    assert.equal(rojas, N * N, 'la cara entera queda roja');
    doc.getElementById('resolver').click();
    await hasta(() => doc.querySelector('.mensaje.error'));
    assert.match(doc.getElementById('mensajes').textContent, /debería haber/);
    // volver a verde con la misma herramienta: vuelve a ser el resuelto
    doc.querySelectorAll('#paleta .color')[2].click();
    doc.querySelector('#paleta [data-herramienta="rellenar"]').click();
    doc.querySelector('#vista-editor .pegatina').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    doc.getElementById('resolver').click();
    await hasta(() => doc.querySelector('.mensaje.ok'));
    assert.match(doc.getElementById('mensajes').textContent, /ya está resuelto/);
    // volver a la red, cargar el scramble y resolver
    doc.querySelector('#vistas-editor [data-vista="red"]').click();
    doc.getElementById('cargar').click();
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('.mensaje.error'));
    assert.equal(doc.querySelector('.mensaje.error'), null, doc.getElementById('mensajes').textContent);
    // barra de fases: centros, aristas y 3x3 siempre; los botones llevan al final de cada fase
    const fases = [...doc.querySelectorAll('#fases .fase')].map((b) => b.dataset.fase);
    for (const f of ['centros', 'aristas', '3x3']) assert.ok(fases.includes(f), `${nombre}: fase ${f}`);
    const bCentros = doc.querySelector('#fases [data-fase="centros"]');
    const finCentros = +bCentros.dataset.fin;
    bCentros.click();
    assert.match(doc.getElementById('paso').textContent, new RegExp(`Paso ${finCentros}/`));
    // un paso más: estamos en la fase de aristas (o de paridad)
    doc.getElementById('r-adelante').click();
    assert.match(doc.getElementById('paso').textContent, /· (Aristas|Paridad)/);
    assert.ok(doc.querySelector('#fases .fase.actual'));
    // los movimientos tienen la clase de su fase
    assert.ok(doc.querySelector('#movs li.f-centros') && doc.querySelector('#movs li.f-aristas') && doc.querySelector('#movs li.f-3x3'));
    // velocidad: cada una de la lista, en los dos botones a la vez
    for (const v of ['×0,25', '×0,5', '×0,75', '×2', '×4', '×8', '×1']) {
      elegirVelocidad(doc, 'r-velocidad', v);
      assert.deepEqual(['r-velocidad', 's-velocidad'].map((x) => doc.getElementById(x).textContent), [v, v]);
    }
    // reproducir paso a paso hasta el final
    const n = doc.querySelectorAll('#movs li').length;
    for (let i = 0; i < n; i++) doc.getElementById('r-adelante').click();
    assert.match(doc.getElementById('paso').textContent, /Resuelto/);
    assert.ok([...doc.querySelectorAll('#fases .fase')].every((b) => b.classList.contains('hecha')));
  }
  assert.deepEqual(errores, []);
  w.close();
});

test('app: Megaminx — vistas, rellenar cara, deshacer, leyenda, etapas y reproducción', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const tocar = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await elegirPuzzle(ctx, 'Megaminx');
  assert.equal(doc.getElementById('proximamente').hidden, true, 'el Megaminx ya no está "próximamente"');
  // vista previa del scramble: siempre con los centros en su sitio (blanco arriba, verde delante),
  // con la indicación de cómo sujetar el puzzle
  const centrosDe = (sel) => CENTROS_MEGA.map((i) => doc.querySelector(`${sel} polygon[data-i="${i}"]`).getAttribute('fill'));
  const ref = PALETA_MEGA.map((c) => c.hex);
  for (let k = 0; k < 3; k++) {
    assert.deepEqual(centrosDe('#vista-scramble'), ref, 'centros de la vista previa');
    assert.equal(doc.getElementById('nota-scramble').hidden, false);
    assert.match(doc.getElementById('nota-scramble').textContent, /el centro blanco queda en \w+ y el verde oscuro en \w+/);
    doc.getElementById('nuevo').click();
    await hasta(() => !doc.getElementById('scramble').classList.contains('generando'));
    await espera(60);
  }
  // "Cargar scramble actual" carga ese mismo estado ya reorientado
  doc.getElementById('cargar').click();
  assert.deepEqual(centrosDe('#vista-editor'), ref, 'centros del editor tras cargar');
  assert.equal(doc.querySelector('#vista-editor svg').innerHTML.replace(/ class="pegatina"/g, ''), doc.querySelector('#vista-scramble svg').innerHTML, 'el editor muestra lo mismo que la vista previa');
  doc.getElementById('deshacer').click(); // vuelve al resuelto, sin historial
  assert.equal(doc.querySelectorAll('#vista-editor .pegatina').length, 132);
  // vistas: cada "flor" ampliada tiene 66 pegatinas
  for (const v of ['arriba', 'abajo']) {
    doc.querySelector(`#vistas-editor [data-vista="${v}"]`).click();
    assert.equal(doc.querySelectorAll('#vista-editor .pegatina').length, 66, v);
  }
  doc.querySelector('#vistas-editor [data-vista="red"]').click();
  // la leyenda de la notación: la red con las 12 letras
  const ley = doc.getElementById('leyenda');
  assert.equal(ley.hidden, false);
  assert.equal(ley.querySelectorAll('text').length, 12);
  assert.match(ley.textContent, /R2' = 144° antihorario/);
  // rellenar una cara con otro color: 22 pegatinas de ese color; el validador se queja
  const deshacer = doc.getElementById('deshacer');
  assert.equal(deshacer.disabled, true);
  const color = doc.querySelectorAll('#paleta .color')[2]; // rojo
  color.click();
  doc.querySelector('#paleta [data-herramienta="rellenar"]').click();
  const cuenta = (hex) => [...doc.querySelectorAll('#vista-editor .pegatina')].filter((x) => x.getAttribute('fill') === hex).length;
  tocar(doc.querySelector('#vista-editor .pegatina[data-i="0"]'));
  const rojo = color.style.background;
  const nRojas = [...doc.querySelectorAll('#vista-editor .pegatina')].filter((x) => x.getAttribute('fill') === '#d62828').length;
  assert.equal(nRojas, 22, `rellenar cara (${rojo})`);
  assert.equal(deshacer.disabled, false);
  doc.getElementById('resolver').click();
  await hasta(() => doc.querySelector('.mensaje.error'));
  assert.match(doc.getElementById('mensajes').textContent, /debería haber 11/);
  // deshacer: vuelve al resuelto
  deshacer.click();
  assert.equal(cuenta('#d62828'), 11);
  assert.equal(deshacer.disabled, true);
  doc.getElementById('resolver').click();
  await hasta(() => doc.querySelector('.mensaje.ok'));
  assert.match(doc.getElementById('mensajes').textContent, /ya está resuelto/);
  // cargar el scramble y resolver
  doc.getElementById('cargar').click();
  assert.equal(deshacer.disabled, false, 'cargar también se puede deshacer');
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('.mensaje.error'), 60000);
  assert.equal(doc.querySelector('.mensaje.error'), null, doc.getElementById('mensajes').textContent);
  assert.match(doc.getElementById('sol-resumen').textContent, /giros de cara/);
  // etapas: Base 1..4, Anillo 1..3, F2L 1..3, Última capa (alguna puede quedar vacía al simplificar)
  const fases = [...doc.querySelectorAll('#fases .fase')].map((b) => b.dataset.fase);
  assert.ok(fases.length >= 9, fases.join(', '));
  assert.equal(fases[fases.length - 1], 'Última capa');
  for (const g of ['base', 'anillo', 'f2l', 'ultima']) assert.ok(doc.querySelector(`#fases .fase.f-${g}`), g);
  // durante la reproducción, el editor muestra la letra de cada cara en su centro
  assert.equal(doc.querySelectorAll('#vista-editor text').length, 12);
  const bAnillo = doc.querySelector('#fases [data-fase="Anillo 2"]');
  bAnillo.click();
  doc.getElementById('r-adelante').click();
  assert.match(doc.getElementById('paso').textContent, /· (Anillo 3|F2L 1|F2L 2)/);
  // solo giros de cara en la lista
  for (const li of doc.querySelectorAll('#movs li')) assert.match(li.textContent, /^(U|F|R|BR|BL|L|D|DR|DBR|B|DBL|DL)(2'|2|')?$/);
  const n = doc.querySelectorAll('#movs li').length;
  for (let i = 0; i < n; i++) doc.getElementById('r-adelante').click();
  assert.match(doc.getElementById('paso').textContent, /Resuelto/);
  // pintar sobre el estado mostrado y deshacer: vuelve a ese estado
  doc.querySelectorAll('#paleta .color')[0].click(); // blanco (con la herramienta de pintar)
  const k = [...doc.querySelectorAll('#vista-editor .pegatina')].findIndex((x) => x.getAttribute('fill') !== '#f4f4f4');
  const antes = doc.querySelectorAll('#vista-editor .pegatina')[k].getAttribute('fill');
  tocar(doc.querySelectorAll('#vista-editor .pegatina')[k]);
  assert.equal(doc.querySelectorAll('#vista-editor .pegatina')[k].getAttribute('fill'), '#f4f4f4');
  assert.equal(doc.getElementById('solucion').hidden, true, 'al editar se quita la solución');
  deshacer.click();
  assert.equal(doc.querySelectorAll('#vista-editor .pegatina')[k].getAttribute('fill'), antes);
  assert.deepEqual(errores, []);
  w.close();
});

/** Worker simulado con worker_threads que ejecuta el código empaquetado real. */
function instalarWorker(window, registro) {
  const blobs = new Map();
  let n = 0;
  window.Blob = class { constructor(partes) { this.texto = partes.join(''); } };
  // registro.senales (opcional, Int32Array compartido): el Worker puede preguntar si una URL de blob sigue viva, como con
  // http. [0]: cuántas veces ha preguntado; [1]: a 1, la pregunta espera; [10 + n]: 1 si blob:prueba/n sigue viva.
  const senales = registro.senales || null;
  window.URL.createObjectURL = (b) => { const u = `blob:prueba/${++n}`; blobs.set(u, b.texto); if (senales) Atomics.store(senales, 10 + n, 1); return u; };
  window.URL.revokeObjectURL = (u) => { blobs.delete(u); if (senales) Atomics.store(senales, 10 + Number(u.split('/')[1]), 0); };
  const vivos = new Set();
  // para crearHasta: mientras un Worker calcula, la espera no gasta presupuesto
  window.__peticionesPendientes = () => { let n = 0; for (const x of vivos) n += x.pendientes.size; return n; };
  window.Worker = class {
    constructor(url) {
      const codigo = blobs.get(url);
      if (registro.codigos) registro.codigos.push(codigo);
      const shim = `const { parentPort, workerData } = require('node:worker_threads');
        globalThis.self = globalThis;
        self.postMessage = (m) => parentPort.postMessage(m);
        const senales = workerData.senales;
        // con la espera puesta, cada lectura del reloj lo adelanta: la app pregunta por primera vez a los 200 ms, y una búsqueda
        // al azar puede acabar antes en una máquina rápida (y entonces no preguntaría nunca)
        if (senales) { const ahora = performance.now.bind(performance); let salto = 0; performance.now = () => ahora() + (Atomics.load(senales, 1) ? (salto += 300) : salto); }
        if (senales) globalThis.XMLHttpRequest = class {
          open(metodo, url) { this.n = Number(url.split('/')[1]); }
          send() {
            Atomics.add(senales, 0, 1);
            Atomics.wait(senales, 1, 1);
            if (!Atomics.load(senales, 10 + this.n)) throw new Error('NetworkError');
            this.status = 200;
          }
        };
        parentPort.on('message', (m) => self.onmessage && self.onmessage({ data: m }));\n`;
      // Al terminar de evaluar el código del Worker, avisa al hilo principal (ver abajo).
      const fin = '\n;{ const a = new Int32Array(workerData.listo); Atomics.store(a, 0, 1); Atomics.notify(a, 0); }\n';
      const listo = new Int32Array(new SharedArrayBuffer(4));
      this.pendientes = new Set();
      this.w = new NodeWorker(shim + codigo + fin, { eval: true, workerData: { listo: listo.buffer, senales } });
      this.w.on('message', (m) => { if (m && m.progreso) { if (registro.alProgreso) registro.alProgreso(m); if (this.onmessage) this.onmessage({ data: m }); return; } registro.respuestas++; if (m && m.id != null) this.pendientes.delete(m.id); if (this.onmessage) this.onmessage({ data: m }); });
      this.w.on('error', (e) => { this.pendientes.clear(); if (this.onerror) this.onerror({ message: e.message }); });
      // En un navegador el Worker arranca en paralelo y el ping de la app (PING_MS = 4 s) solo mide
      // la ida y vuelta. Aquí arrancar es evaluar el bundle entero en worker_threads, que en una
      // máquina lenta o cargada puede pasar de 4 s: el constructor espera (bloqueando, como si
      // arrancar fuera instantáneo para la app) a que el código esté evaluado. Así el test no pasa
      // a «hilo principal» por lentitud de la máquina. (2 min: solo por si el Worker no llega a arrancar.)
      Atomics.wait(listo, 0, 0, 120000);
      registro.workers.push(this);
      vivos.add(this);
    }
    postMessage(m) { registro.peticiones.push(m.op); if (registro.mensajes) registro.mensajes.push({ ...m, a: this, ...(registro.alEnviar ? registro.alEnviar() : {}) }); if (m && m.id != null) this.pendientes.add(m.id); this.w.postMessage(m); }
    terminate() { vivos.delete(this); this.pendientes.clear(); this.w.terminate(); }
  };
}

test('app: con Web Worker (código empaquetado real en worker_threads)', async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0 };
  const ctx = await abrir(t, { beforeParse: (win) => instalarWorker(win, reg) });
  if (!ctx) return;
  const { w, doc, errores } = ctx;
  try {
    assert.match(doc.getElementById('modo-calculo').textContent, /Web Worker/);
    for (const nombre of ['Square-1', '3x3', 'Skewb', '4x4', '5x5', 'Megaminx']) {
      await elegirPuzzle(ctx, nombre);
      // las tablas del solver se generan después de mostrar el scramble
      await ctx.hasta(() => /Web Worker/.test(doc.getElementById('aviso-tablas').textContent), 60000);
      doc.getElementById('cargar').click();
      await resolverYReproducir(ctx, nombre);
    }
    for (const op of ['ping', 'inicializar', 'scramble', 'validar', 'resolver']) assert.ok(reg.peticiones.includes(op), op);
    assert.equal(reg.workers.length, 2, 'un Worker principal y otro de fondo (scrambles)');
    assert.ok(reg.respuestas >= reg.peticiones.length - 1);
    assert.deepEqual(errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    w.close();
  }
});

test('build: el código de los solvers va una sola vez y el Worker es el mismo script que la página', async (t) => {
  // Sesión «carga más rápida»: antes el HTML llevaba el código del Worker otra vez entero, como texto
  // (136 de los 376 KB descargados). Ahora la página crea el Worker con el texto de su propio script.
  const html = construir();
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((x) => x.length > 10000);
  assert.equal(scripts.length, 1, 'un solo script con el código');
  // (textos ASCII: los que llevan tildes van escapados en el bundle)
  for (const txt of ['no tiene validador', 'el Worker no responde', 'Operaci\\xF3n desconocida']) {
    assert.equal(html.split(txt).length - 1, 1, `«${txt}» aparece una sola vez en el HTML`);
  }
  const reg = { workers: [], peticiones: [], respuestas: 0, codigos: [] };
  const ctx = await abrir(t, { beforeParse: (win) => instalarWorker(win, reg) });
  if (!ctx) return;
  try {
    assert.match(ctx.doc.getElementById('modo-calculo').textContent, /Web Worker/);
    assert.equal(reg.codigos.length, 2, 'dos Workers');
    for (const c of reg.codigos) assert.equal(c, scripts[0], 'el Worker ejecuta el texto del propio script');
    assert.deepEqual(ctx.errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    ctx.w.close();
  }
});

test('app: si el Worker no se puede crear o falla, todo sigue en el hilo principal', async (t) => {
  // a) el constructor lanza (por ejemplo, la página bloquea los workers de blob)
  let ctx = await abrir(t, {
    beforeParse: (win) => {
      win.Blob = class { constructor(p) { this.t = p.join(''); } };
      win.URL.createObjectURL = () => 'blob:x';
      win.Worker = class { constructor() { throw new Error('bloqueado'); } };
    },
  });
  if (!ctx) return;
  assert.match(ctx.doc.getElementById('modo-calculo').textContent, /hilo principal/);
  await elegirPuzzle(ctx, 'Square-1');
  ctx.doc.getElementById('cargar').click();
  await resolverYReproducir(ctx, 'Square-1 sin Worker');
  assert.deepEqual(ctx.errores, []);
  ctx.w.close();
  // b) el Worker arranca pero falla al recibir el primer mensaje: lo pendiente se rehace en el hilo principal
  ctx = await abrir(t, {
    beforeParse: (win) => {
      win.Blob = class { constructor(p) { this.t = p.join(''); } };
      win.URL.createObjectURL = () => 'blob:x';
      win.Worker = class {
        postMessage() { setTimeout(() => this.onerror && this.onerror({ message: 'fallo', preventDefault() {} }), 10); }
        terminate() {}
      };
    },
  });
  assert.match(ctx.doc.getElementById('modo-calculo').textContent, /hilo principal \(el Worker ha fallado\)/);
  await elegirPuzzle(ctx, 'Pyraminx');
  ctx.doc.getElementById('cargar').click();
  await resolverYReproducir(ctx, 'Pyraminx tras fallar el Worker');
  assert.deepEqual(ctx.errores, []);
  ctx.w.close();
});

// ---------- Cambio de puzzle: los dos paneles a la vez; scrambles precargados ----------
// (los puzzles del selector de WCA Puzzles; los de Cuboids tienen su propio test)
const LISTA = (await (await import('../src/puzzles/index.js')).todosLosPuzzles()).filter((p) => p.categoria === 'wca');
const porNombre = (n) => LISTA.find((p) => p.nombre === n);
const ESTADO_ALEATORIO = ['2x2', '3x3', 'pyraminx', 'skewb', 'square1', 'fto'];

/**
 * Vigila la página: tras cada cambio del DOM (y cada 5 ms), el panel del scramble y el de
 * resolver deben ser del mismo puzzle (el del chip pulsado), con la etiqueta de su tipo.
 */
function vigilar(w, doc) {
  const fallos = [];
  let comprobaciones = 0;
  const comprobar = () => {
    comprobaciones++;
    const chip = doc.querySelector('#selector .chip[aria-pressed="true"]');
    if (!chip) return;
    const p = porNombre(chip.textContent);
    const a = doc.getElementById('panel-scramble').dataset.puzzle, b = doc.getElementById('panel-resolver').dataset.puzzle;
    if (a !== p.id || b !== p.id) fallos.push(`chip ${p.id}, scramble ${a}, resolver ${b}`);
    if (doc.getElementById('tipo-scramble').textContent !== p.tipoScramble) fallos.push(`etiqueta de ${p.id}: ${doc.getElementById('tipo-scramble').textContent}`);
  };
  const obs = new w.MutationObserver(comprobar);
  obs.observe(doc.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const t = setInterval(comprobar, 5);
  return { fallos, n: () => comprobaciones, parar: () => { obs.disconnect(); clearInterval(t); } };
}
const chipDe = (doc, nombre) => [...doc.querySelectorAll('#selector .chip')].find((c) => c.textContent === nombre);
const generando = (doc) => doc.getElementById('scramble').classList.contains('generando');
/** SVG normalizado por el DOM (para comparar con lo que dibuja el puzzle). */
const normal = (doc, svg) => { const d = doc.createElement('div'); d.innerHTML = svg; return d.firstElementChild.outerHTML; };

async function cambiosRapidos(ctx, secuencia, { conWorker = true } = {}) {
  const { w, doc, hasta } = ctx;
  const v = vigilar(w, doc);
  // El ritmo de los clics lo fija el test (120 ms entre clics con Worker; sin Worker, las tablas de los
  // scrambles bloquean el hilo y por eso van casi sin pausa). Antes se comprobaba además que la
  // secuencia durase menos de 1 s de reloj: eso medía la máquina, no la app (sesión de mantenimiento).
  for (const n of secuencia) { chipDe(doc, n).click(); await espera(conWorker ? 120 : 20); }
  const final = porNombre(secuencia[secuencia.length - 1]);
  await hasta(() => !generando(doc), 60000);
  await espera(200);
  v.parar();
  assert.deepEqual(v.fallos.slice(0, 5), [], 'los dos paneles muestran siempre el mismo puzzle');
  // el vigilante ha mirado de verdad: cada clic cambia el DOM y dispara el MutationObserver (antes, «> 20»
  // comprobaciones, que contaba también las vueltas del setInterval de 5 ms: menos cuanto más se bloquea el hilo)
  assert.ok(v.n() >= secuencia.length, `comprobaciones: ${v.n()}`);
  assert.equal(doc.getElementById('panel-scramble').dataset.puzzle, final.id);
  // el scramble mostrado es de ese puzzle: se aplica con su notación y es su vista previa
  const movs = final.parsear(doc.getElementById('scramble').textContent);
  assert.ok(movs.length > 0);
  const estado = final.aplicarSecuencia(final.estadoResuelto(), movs);
  const vista = final.estadoVistaScramble ? final.estadoVistaScramble(estado) : estado;
  assert.equal(doc.querySelector('#vista-scramble svg').outerHTML, normal(doc, final.renderizar(vista, {})), 'vista previa = scramble del puzzle elegido');
}

test('app: cambiar rápidamente de puzzle (sin Worker): los dos paneles siempre del mismo puzzle', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  await cambiosRapidos(ctx, ['Pyraminx', '7x7', 'Skewb', 'Megaminx'], { conWorker: false });
  await cambiosRapidos(ctx, ['Square-1', '3x3', '6x6', 'Pyraminx', '2x2'], { conWorker: false });
  // precargados: sin Worker solo los que no necesitan tablas (4x4–7x7, Megaminx); el cambio es inmediato
  await espera(300);
  for (const n of ['7x7', 'Megaminx', '5x5']) {
    chipDe(ctx.doc, n).click();
    assert.equal(generando(ctx.doc), false, `${n}: el scramble precargado se muestra al momento`);
    assert.equal(ctx.doc.getElementById('panel-scramble').dataset.puzzle, porNombre(n).id);
    await espera(100);
  }
  assert.deepEqual(ctx.errores, []);
  ctx.w.close();
});

test('app: cambiar rápidamente de puzzle con los Workers reales', async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0 };
  const ctx = await abrir(t, { beforeParse: (win) => instalarWorker(win, reg) });
  if (!ctx) return;
  try {
    await cambiosRapidos(ctx, ['Pyraminx', '7x7', 'Skewb', 'Megaminx']);
    await cambiosRapidos(ctx, ['3x3', 'Square-1', '6x6', '2x2']);
    assert.deepEqual(ctx.errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    ctx.w.close();
  }
});

test('app: etiqueta del tipo de scramble correcta en todos los puzzles (al cambiar, al momento)', async (t) => {
  const ctx = await abrir(t);
  if (!ctx) return;
  const { doc } = ctx;
  const chips = [...doc.querySelectorAll('#selector .chip')];
  assert.equal(chips.length, LISTA.length);
  for (const c of chips) {
    const p = porNombre(c.textContent);
    c.click();
    await vaciarMicrotareas();
    const etiqueta = doc.getElementById('tipo-scramble').textContent;
    if (ESTADO_ALEATORIO.includes(p.id)) assert.equal(etiqueta, 'estado aleatorio', p.id);
    else assert.match(etiqueta, /^movimientos aleatorios/, p.id);
    assert.equal(doc.getElementById('panel-scramble').dataset.puzzle, p.id);
    assert.equal(doc.getElementById('panel-resolver').dataset.puzzle, p.id);
    // mientras se genera: el puzzle nuevo resuelto, "Generando scramble…" y los botones desactivados
    if (generando(doc)) {
      assert.equal(doc.getElementById('scramble').textContent, 'Generando scramble…');
      for (const id of ['copiar', 'cargar', 's-play', 's-inicio', 's-atras', 's-adelante', 's-fin']) assert.equal(doc.getElementById(id).disabled, true, id);
      assert.equal(doc.querySelector('#vista-scramble svg').outerHTML, normal(doc, p.renderizar(p.estadoResuelto(), {})), 'vista previa: el puzzle nuevo resuelto');
    }
    await ctx.hasta(() => !generando(doc), 60000);
    assert.equal(doc.getElementById('copiar').disabled, false);
  }
  ctx.w.close();
});

/** Worker simulado: responde a cada petición con un retraso que decide el test. */
function workerControlado(window, ctl) {
  const FALSO = { pyraminx: ['U', "L'", 'r'], skewb: ['R', "U'"], megaminx: ['R++', 'D--', 'U'], square1: ['(1,0)', '/'] };
  window.Blob = class { constructor(p) { this.t = p.join(''); } };
  window.URL.createObjectURL = () => 'blob:x';
  window.Worker = class {
    constructor() { ctl.workers++; }
    postMessage(m) {
      ctl.mensajes.push(m);
      const r = m.op === 'ping' ? 'ok'
        : m.op === 'inicializar' ? { ms: 1, yaEstaba: false }
        : m.op === 'scramble' ? { movimientos: (FALSO[m.puzzle] || ['R', 'U']).slice(), ms: 1 }
        : m.op === 'validar' ? { valido: true, errores: [] } : { ok: true, movimientos: [], errores: [], ms: 1 };
      const d = m.op === 'scramble' ? (ctl.retraso[m.puzzle] || 0) : ((ctl.retrasoOp || {})[m.op] || 0);
      setTimeout(() => { if (m.op === 'scramble' && m.puzzle === 'pyraminx') ctl.pyraminxRespondido = Date.now(); this.onmessage && this.onmessage({ data: { id: m.id, ok: true, resultado: r } }); }, d);
    }
    terminate() {}
  };
}

test('app: una respuesta tardía de un puzzle anterior no cambia la vista (y queda precargada)', async (t) => {
  const ctl = { workers: 0, mensajes: [], retraso: { pyraminx: 1200 } };
  const ctx = await abrir(t, { beforeParse: (win) => workerControlado(win, ctl) });
  if (!ctx) return;
  const { doc, hasta } = ctx;
  assert.equal(ctl.workers, 2);
  chipDe(doc, 'Pyraminx').click();
  await vaciarMicrotareas();
  assert.equal(generando(doc), true, 'el Pyraminx aún no tiene scramble (su respuesta tarda)');
  assert.equal(doc.getElementById('panel-scramble').dataset.puzzle, 'pyraminx');
  await espera(150);
  chipDe(doc, 'Skewb').click();
  await vaciarMicrotareas();
  await hasta(() => !generando(doc));
  const textoSkewb = doc.getElementById('scramble').textContent;
  const svgSkewb = doc.getElementById('vista-scramble').innerHTML;
  assert.equal(textoSkewb, "R U'");
  // llega la respuesta del Pyraminx: no se muestra
  await hasta(() => ctl.pyraminxRespondido, 5000);
  await espera(100);
  assert.equal(doc.getElementById('scramble').textContent, textoSkewb);
  assert.equal(doc.getElementById('vista-scramble').innerHTML, svgSkewb);
  assert.equal(doc.getElementById('panel-scramble').dataset.puzzle, 'skewb');
  // pero queda guardada: al volver al Pyraminx se muestra al momento
  chipDe(doc, 'Pyraminx').click();
  assert.equal(generando(doc), false, 'scramble precargado: al momento');
  assert.equal(doc.getElementById('scramble').textContent, "U L' r");
  // todas las peticiones llevan un identificador distinto
  const ids = ctl.mensajes.map((m) => m.id);
  assert.ok(ids.every((x) => Number.isInteger(x)));
  assert.equal(new Set(ids).size, ids.length);
  // las precargas van con prioridad baja después de lo pedido; ninguna petición de tablas
  // del 6x6/7x7 se hace sin que el usuario elija ese puzzle
  assert.ok(!ctl.mensajes.some((m) => m.op === 'inicializar' && ['6x6', '7x7'].includes(m.puzzle)));
  assert.deepEqual(ctx.errores, []);
  ctx.w.close();
});

// ---------- Primer "Resolver" tras cargar la página (corrección de la noche 9) ----------
// Antes, el puzzle inicial se elegía cuando los dos Workers respondían al ping (~1 s en
// Chromium de escritorio, ~1,6 s con la CPU a ×4; más en un móvil). En ese tiempo los botones
// estaban activos y un clic en "Resolver" llamaba a resolver() con st.p = null: TypeError en
// una promesa, nada en pantalla. El segundo clic (ya con el puzzle elegido) sí funcionaba.
async function abrirSinEsperar(t, ctl) {
  const { JSDOM, VirtualConsole } = await import('jsdom');
  const vc = new VirtualConsole();
  const errores = [];
  vc.on('jsdomError', (e) => { if (!AVISO_JSDOM.test(e.message)) errores.push(e.message); });
  const dom = new JSDOM(construir(), { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://localhost/#/wca', virtualConsole: vc, // noche 11: herramienta en #/wca
    beforeParse: (win) => {
      workerControlado(win, ctl);
      win.addEventListener('error', (e) => errores.push(e.message));
      win.addEventListener('unhandledrejection', (e) => errores.push(String(e.reason && e.reason.message)));
    } });
  await trasArrancar();
  const doc = dom.window.document;
  // (Worker simulado: sus retrasos son temporizadores fijos, no cálculo; cuentan como espera ociosa)
  const hasta = crearHasta(() => 0, () => ': ' + doc.getElementById('mensajes').textContent);
  return { w: dom.window, doc, hasta, errores };
}

test('app: el primer clic en Resolver nada más cargar la página basta (Workers aún arrancando y tablas generándose)', async (t) => {
  // ping de los Workers 1,5 s (como un móvil lento) y tablas del solver 1,2 s
  const ctl = { workers: 0, mensajes: [], retraso: {}, retrasoOp: { ping: 1500, inicializar: 1200 } };
  const ctx = await abrirSinEsperar(t, ctl);
  if (!ctx) return;
  const { doc, hasta, errores } = ctx;
  const msgs = () => doc.getElementById('mensajes').textContent;
  // nada más cargar (los Workers aún no han respondido al ping): un solo clic
  doc.getElementById('resolver').click();
  assert.equal(doc.querySelector('#selector .chip[aria-pressed="true"]').textContent, '3x3', 'el puzzle inicial se elige al momento');
  // se ve que está esperando a las tablas, con el tiempo
  await hasta(() => /Generando tablas… \d+,\d s/.test(msgs()), 3000);
  await espera(400);
  assert.match(msgs(), /Generando tablas… (0,[3-9]|[1-9]\d*,\d) s · la solución aparecerá al terminar/);
  assert.equal(doc.getElementById('resolver').disabled, true);
  // y la solución llega al terminar, sin otro clic
  await hasta(() => /ya está resuelto/.test(msgs()), 10000);
  assert.equal(ctl.mensajes.filter((m) => m.op === 'resolver').length, 1);
  assert.equal(ctl.mensajes.filter((m) => m.op === 'inicializar').length, 1, 'una sola petición de tablas');
  assert.deepEqual(errores, []);
  ctx.w.close();
});

test('app: Resolver con un scramble cargado mientras se generan las tablas: un clic y aparece la solución', async (t) => {
  const ctl = { workers: 0, mensajes: [], retraso: {}, retrasoOp: { ping: 300, inicializar: 1500 } };
  const ctx = await abrirSinEsperar(t, ctl);
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  // el Worker simulado responde la solución de verdad (R U → U' R')
  const original = w.Worker.prototype.postMessage;
  w.Worker.prototype.postMessage = function (m) {
    if (m.op !== 'resolver') return original.call(this, m);
    ctl.mensajes.push(m);
    setTimeout(() => this.onmessage({ data: { id: m.id, ok: true, resultado: { ok: true, movimientos: ["U'", "R'"], errores: [], ms: 1 } } }), 50);
  };
  await hasta(() => !doc.getElementById('cargar').disabled);
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden, 10000);
  assert.equal(doc.querySelectorAll('#movs li').length, 2);
  assert.equal(ctl.mensajes.filter((m) => m.op === 'resolver').length, 1);
  assert.deepEqual(errores, []);
  ctx.w.close();
});

// ---------- Bloqueos (cubo vendado) ----------
import { crear3x3Vendado } from '../src/puzzles/vendado.js';

/** Comprueba en Node que la solución mostrada solo tiene giros legales y resuelve el cubo. */
function comprobarSolucionVendada(doc, def, estadoInicial) {
  const movs = [...doc.querySelectorAll('#movs li')].map((li) => li.textContent);
  const p = crear3x3Vendado(def);
  let e = estadoInicial;
  for (const m of movs) {
    assert.ok(p.movimientoLegal(e, m).legal, `giro ilegal en la solución: ${m}`);
    e = p.aplicarMovimiento(e, m);
    assert.ok(p.bloquesIntactos(e));
  }
  assert.ok(p.estaResuelto(e));
  return movs;
}

async function probarBloqueos(ctx) {
  const { w, doc, hasta } = ctx;
  // Noche 11: el vendado es la sección Bandaged Cubes (#/bandaged, abierta por el test): el 3x3 ya
  // está elegido. Noche 13: con un selector de tres chips (3x3, 4x4, 5x5) y el 3x3 elegido.
  await hasta(() => w.cuboSolver.estado().seccion === 'bandaged' && doc.querySelector('#vista-scramble svg') && !doc.getElementById('nuevo').disabled);
  assert.equal(doc.getElementById('selector').hidden, false, 'Bandaged Cubes tiene selector de puzzle');
  assert.deepEqual([...doc.querySelectorAll('#selector .chip')].map((c) => c.textContent), ['3x3', '4x4', '5x5']);
  assert.equal(doc.querySelector('#selector .chip[data-vendado="3x3"]').getAttribute('aria-pressed'), 'true');
  assert.equal(doc.getElementById('panel-scramble').dataset.puzzle, '3x3');
  const panel = doc.getElementById('panel-bloqueos');
  assert.equal(panel.hidden, false, 'la sección de bloques se ve en Bandaged Cubes');
  // Crear un bloque tocando piezas en el editor (2D): UFR (pegatina 8) y UF (pegatina 7)
  doc.getElementById('bloq-nuevo').click();
  for (const i of [8, 7]) doc.querySelector(`#vista-editor [data-i="${i}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.match(doc.getElementById('bloq-grupos').textContent, /UFR \+ UF/);
  // tocar otra vez quita la pieza; volver a tocar la pone
  doc.querySelector('#vista-editor [data-i="7"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.doesNotMatch(doc.getElementById('bloq-grupos').textContent, /UFR \+ UF/);
  doc.querySelector('#vista-editor [data-i="7"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  // un segundo bloque, con un error (piezas que no son vecinas) que se ve al momento
  doc.getElementById('bloq-nuevo').click();
  for (const i of [45 + 8, 27 + 8]) doc.querySelector(`#vista-editor [data-i="${i}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await hasta(() => /no son vecinas/.test(doc.getElementById('bloq-errores').textContent));
  assert.equal(doc.getElementById('bloq-aplicar').disabled, true);
  // borrarlo y aplicar
  doc.querySelectorAll('#bloq-grupos button[data-accion="borrar"]')[1].click();
  assert.equal(doc.getElementById('bloq-aplicar').disabled, false);
  doc.getElementById('bloq-aplicar').click();
  await hasta(() => doc.getElementById('bloq-resumen').textContent === '1 bloque');
  await hasta(() => /24 geometrías/.test(doc.getElementById('bloq-analisis').textContent), 60000);
  assert.match(doc.getElementById('bloq-analisis').textContent, /1\.802\.166\.803\.103\.744\.000 estados/);
  assert.equal(doc.getElementById('bloq-firma-actual').textContent, '40000000000');
  // scramble legal, cargar y resolver
  await hasta(() => !doc.getElementById('scramble').classList.contains('generando') && doc.getElementById('scramble').textContent.length > 0, 60000);
  const scr = doc.getElementById('scramble').textContent.trim().split(/\s+/);
  const p = crear3x3Vendado([['UFR', 'UF']]);
  const ini = p.aplicarSecuencia(p.estadoResuelto(), scr); // lanza un error si algún giro es ilegal
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 60000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  assert.match(doc.getElementById('sol-resumen').textContent, /estrategia [AB]/);
  assert.match(doc.getElementById('sol-resumen').textContent, /sin bloqueos: \d+/);
  comprobarSolucionVendada(doc, [['UFR', 'UF']], ini);
  const n = doc.querySelectorAll('#movs li').length;
  for (let i = 0; i < n; i++) doc.getElementById('r-adelante').click();
  assert.match(doc.getElementById('paso').textContent, /Resuelto/);
  assert.ok(w.cuboSolver.resuelto());
  // La estrategia B forzada: fases Geometría / Permutación en la barra y en el paso
  doc.getElementById('bloq-estrategia').value = 'B';
  doc.getElementById('resolver').click();
  // (la solución anterior ya podía ser de la B: se espera a la nueva, que empieza en "Inicio")
  await hasta(() => (/estrategia B/.test(doc.getElementById('sol-resumen').textContent) && /^Inicio/.test(doc.getElementById('paso').textContent)) || doc.querySelector('#mensajes .mensaje.error'), 60000);
  const fases = [...doc.querySelectorAll('#fases .fase')].map((b) => b.dataset.fase);
  assert.ok(fases.includes('Permutación'), fases.join());
  if (fases.includes('Geometría')) {
    doc.getElementById('r-adelante').click();
    assert.match(doc.getElementById('paso').textContent, /Geometría/);
  }
  comprobarSolucionVendada(doc, [['UFR', 'UF']], ini);
  doc.getElementById('bloq-estrategia').value = '';
  // Ejemplo predefinido de espacio pequeño (CAB): scramble de estado aleatorio y solución óptima
  const sel = doc.getElementById('bloq-config');
  sel.value = 'ej:cab';
  sel.dispatchEvent(new w.Event('change'));
  await hasta(() => /15\.704 geometrías/.test(doc.getElementById('bloq-analisis').textContent), 60000);
  assert.match(doc.getElementById('bloq-analisis').textContent, /Espacio pequeño/);
  await hasta(() => !doc.getElementById('scramble').classList.contains('generando') && doc.getElementById('scramble').textContent.length > 0, 60000);
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 60000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  assert.match(doc.getElementById('sol-resumen').textContent, /BFS, óptima/);
  const cab = crear3x3Vendado('22006F100000C6');
  const scrCab = doc.getElementById('scramble').textContent.trim().split(/\s+/);
  comprobarSolucionVendada(doc, cab.bloqueos, cab.aplicarSecuencia(cab.estadoResuelto(), scrCab));
  // Firma no válida: error y no se aplica
  doc.getElementById('bloq-firma').value = 'XYZ';
  doc.getElementById('bloq-importar').click();
  await hasta(() => /hexadecimal/.test(doc.getElementById('mensajes').textContent));
  assert.match(doc.getElementById('bloq-resumen').textContent, /12 bloques/); // sigue el CAB
  // Firma válida importada (Bicube)
  doc.getElementById('bloq-firma').value = 'E0400B43FC5A1';
  doc.getElementById('bloq-importar').click();
  await hasta(() => /121 geometrías/.test(doc.getElementById('bloq-analisis').textContent), 60000);
  // Guardar en el navegador y volver a cargarla
  doc.getElementById('bloq-nombre').value = 'Mi bicube';
  doc.getElementById('bloq-guardar').click();
  assert.ok([...doc.querySelectorAll('#bloq-config option')].some((o) => o.textContent === 'Mi bicube'));
  assert.match(w.localStorage.getItem('cubo-solver:bloqueos-guardados'), /Mi bicube/);
  // Quitar todos: vuelve el 3x3 normal (Kociemba)
  sel.value = 'vacia';
  sel.dispatchEvent(new w.Event('change'));
  await hasta(() => doc.getElementById('bloq-resumen').textContent === 'Sin bloqueos');
  assert.equal(doc.getElementById('bloq-analisis').hidden, true);
}

test('app: bloqueos (sin Worker): crear bloques tocando piezas, aplicar, resolver, ejemplos, firmas y guardar', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/bandaged' });
  if (!ctx) return;
  await probarBloqueos(ctx);
  assert.deepEqual(ctx.errores, []);
  ctx.w.close();
});

test('app: bloqueos con los Workers reales (tablas por configuración en el Worker)', async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0 };
  const ctx = await abrir(t, { beforeParse: (win) => instalarWorker(win, reg), url: 'https://localhost/#/bandaged' });
  if (!ctx) return;
  try {
    assert.match(ctx.doc.getElementById('modo-calculo').textContent, /Web Worker/);
    await probarBloqueos(ctx);
    assert.deepEqual(ctx.errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    ctx.w.close();
  }
});

// Enlaces de antes de las secciones (noche 11): siguen funcionando y abren Bandaged Cubes con esa
// configuración; la URL pasa a la forma nueva (#/bandaged?…) para que recargar la conserve.
test('app: bloqueos compartidos por URL (#bloqueos=...) y ?firma=... (enlaces antiguos → Bandaged Cubes)', async (t) => {
  const casos = [
    ['https://localhost/#bloqueos=U.UF-DB.DBL', 2],
    ['https://localhost/?firma=300C0000000C03', null],
    ['https://localhost/?bloqueos=UFR.UF', 1],
    ['https://localhost/#firma=40000000000', 1],
    ['https://localhost/#/bandaged?bloqueos=UFR.UF', 1], // el enlace nuevo de "Copiar enlace"
  ];
  for (const [url, n] of casos) {
    const ctx = await abrir(t, { url });
    if (!ctx) return;
    const { w, doc, hasta } = ctx;
    await hasta(() => doc.getElementById('panel-bloqueos').hidden === false);
    await hasta(() => /bloques?$/.test(doc.getElementById('bloq-resumen').textContent));
    await hasta(() => /geometrías/.test(doc.getElementById('bloq-analisis').textContent), 60000);
    assert.equal(w.cuboSolver.estado().seccion, 'bandaged', url);
    if (n != null) assert.equal(w.cuboSolver.estado().bloqueos, n, url);
    assert.equal(doc.getElementById('t-seccion').textContent, 'Bandaged Cubes');
    assert.equal(doc.getElementById('portada').hidden, true);
    assert.match(w.location.hash, /^#\/bandaged\?bloqueos=/, `${url}: la URL pasa a la forma nueva`);
    assert.equal(w.location.search, '', `${url}: sin ?firma= en la URL nueva`);
    // el 3x3 de WCA Puzzles es el normal aunque haya bloques aplicados en Bandaged Cubes
    w.location.hash = '#/wca/3x3';
    await hasta(() => w.cuboSolver.estado().seccion === 'wca' && !doc.getElementById('scramble').classList.contains('generando'));
    assert.equal(w.cuboSolver.estado().bloqueos, 0, 'WCA: 3x3 sin bloqueos');
    assert.equal(doc.getElementById('panel-bloqueos').hidden, true, 'WCA: sin la sección de bloques');
    // y al volver a Bandaged Cubes siguen los mismos bloques
    w.location.hash = '#/bandaged';
    await hasta(() => w.cuboSolver.estado().seccion === 'bandaged' && w.cuboSolver.estado().bloqueos > 0);
    assert.match(w.location.hash, /^#\/bandaged\?bloqueos=/);
    assert.deepEqual(ctx.errores, []);
    w.close();
  }
});

// ---------- Noche 13: 4x4 y 5x5 vendados ----------
async function probarVendadoGrande(ctx, N) {
  const { w, doc, hasta } = ctx;
  const nombre = `${N}x${N}`;
  // elegir el puzzle en el selector de Bandaged Cubes
  doc.querySelector(`#selector .chip[data-vendado="${nombre}"]`).click();
  await hasta(() => w.cuboSolver.estado().puzzle === `vendado-${nombre}` && doc.querySelector('#vista-scramble svg') && !doc.getElementById('scramble').classList.contains('generando'), 60000);
  assert.match(w.location.hash, new RegExp(`^#/bandaged\\?puzzle=${nombre}`), 'la URL lleva el puzzle');
  assert.equal(doc.querySelector(`#selector .chip[data-vendado="${nombre}"]`).getAttribute('aria-pressed'), 'true');
  assert.equal(doc.getElementById('bloq-firmas').hidden, true, 'sin firmas (solo son del 3x3)');
  // pintar está desactivado, con un mensaje claro
  assert.match(doc.getElementById('paleta').textContent, /no se puede pintar/);
  doc.querySelector('#vista-editor [data-i="0"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await hasta(() => /no se puede pintar/.test(doc.getElementById('mensajes').textContent));
  // crear un bloque tocando piezas: UFR y la wing de UF a su lado (pegatinas de U)
  const n2 = N * N;
  doc.getElementById('bloq-nuevo').click();
  for (const i of [n2 - 1, n2 - 2]) doc.querySelector(`#vista-editor [data-i="${i}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const pareja = N === 4 ? /UFR \+ UF2/ : /UFR \+ UF3/;
  assert.match(doc.getElementById('bloq-grupos').textContent, pareja);
  doc.getElementById('bloq-aplicar').click();
  await hasta(() => doc.getElementById('bloq-resumen').textContent === '1 bloque');
  assert.match(w.location.hash, new RegExp(`^#/bandaged\\?puzzle=${nombre}&bloqueos=`));
  await hasta(() => /geometrías/.test(doc.getElementById('bloq-analisis').textContent), 120000);
  assert.match(doc.getElementById('bloq-analisis').textContent, /estados distinguibles/);
  assert.match(doc.getElementById('bloq-analisis').textContent, /Minkwitz \(completas\)/);
  // scramble legal, cargar, resolver y reproducir hasta el final
  await hasta(() => !doc.getElementById('scramble').classList.contains('generando') && doc.getElementById('scramble').textContent.length > 0, 60000);
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  assert.match(doc.getElementById('sol-resumen').textContent, /estrategia [AB]/);
  const n = doc.querySelectorAll('#movs li').length;
  assert.ok(n > 0);
  for (let i = 0; i < n; i++) doc.getElementById('r-adelante').click();
  assert.match(doc.getElementById('paso').textContent, /Resuelto/);
  assert.ok(w.cuboSolver.resuelto(), `${nombre}: la solución no deja el cubo resuelto`);
}

test('app: 4x4 y 5x5 vendados (selector, bloque tocando piezas, scramble, resolver, reproducir; pintar desactivado)', { timeout: 600000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/bandaged' });
  if (!ctx) return;
  await probarVendadoGrande(ctx, 4);
  await probarVendadoGrande(ctx, 5);
  // volver al 3x3: sus bloques (ninguno) y la URL sin puzzle
  ctx.doc.querySelector('#selector .chip[data-vendado="3x3"]').click();
  await ctx.hasta(() => ctx.w.cuboSolver.estado().puzzle === '3x3');
  assert.match(ctx.w.location.hash, /^#\/bandaged(\?bloqueos=|$)/);
  assert.equal(ctx.doc.getElementById('bloq-firmas').hidden, false);
  // y al volver al 4x4, su bloque sigue aplicado
  ctx.doc.querySelector('#selector .chip[data-vendado="4x4"]').click();
  await ctx.hasta(() => ctx.w.cuboSolver.estado().puzzle === 'vendado-4x4' && ctx.w.cuboSolver.estado().bloqueos === 1);
  assert.deepEqual(ctx.errores, []);
  ctx.w.close();
});

// Sesión «509 giros…», bloque 3: en el 5x5 de 16 barras (mezclar necesita 409.600 pasos) el scramble por
// defecto es práctico (100 giros al azar), con un aviso; un botón pide el de estado mezclado.
const BARRAS_5X5_APP = 'B.B12.B32.DB-B11.B21.B31.DB3-B13.B23.B33.DB1-BL.BL1.BL3.DBL-BR.BR1.BR3.DBR-DF.F.F12.F32-DF1.F11.F21.F31-DF3.F13.F23.F33-DFL.FL.FL1.FL3-DFR.FR.FR1.FR3-DL.L.L12.L32-DL1.L11.L21.L31-DL3.L13.L23.L33-DR.R.R12.R32-DR1.R13.R23.R33-DR3.R11.R21.R31';
test('app: configuración muy restringida: selector de longitud del práctico (30 · 60 WCA · 100 · mezclado), con la URL y el navegador', { timeout: 900000 }, async (t) => {
  // la URL pide 30: es lo que sale al llegar el análisis
  const ctx = await abrir(t, { url: 'https://localhost/#/bandaged?puzzle=5x5&bloqueos=' + BARRAS_5X5_APP + '&scramble=30', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const aviso = () => doc.getElementById('aviso-scramble');
  const listo = () => doc.getElementById('scramble').textContent.length > 0 && !doc.getElementById('scramble').classList.contains('generando');
  const lon = () => parseInt(doc.getElementById('longitud').textContent, 10);
  const marcada = () => doc.querySelector('#longitud-practico [aria-checked="true"]');
  await hasta(() => listo() && aviso() && !aviso().hidden && lon() === 30, 600000);
  assert.match(aviso().textContent, /Configuración muy restringida: scramble práctico de giros al azar, no de estado aleatorio/);
  const opciones = [...doc.querySelectorAll('#longitud-practico .opcion-longitud')].map((b) => b.textContent);
  assert.equal(opciones.length, 4);
  assert.deepEqual(opciones.slice(0, 3), ['30', '60 (WCA)', '100']);
  assert.equal(opciones[3], 'Mezclado (unos 922)', 'la longitud anunciada es la media medida (200 scrambles)');
  assert.equal(marcada().dataset.valor, '30');
  assert.match(doc.getElementById('calidad-practico').textContent, /^Mezcla de la forma: 24 %/);
  assert.match(w.location.hash, /&scramble=30$/);
  // elegir cada una: longitud, URL, navegador y calidad
  const elegir = async (valor, comprobar) => {
    const antes = doc.getElementById('scramble').textContent;
    doc.querySelector(`#longitud-practico [data-valor="${valor}"]`).click();
    await hasta(() => listo() && doc.getElementById('scramble').textContent !== antes, 120000);
    assert.equal(marcada().dataset.valor, valor);
    assert.match(w.location.hash, new RegExp(`&scramble=${valor}$`));
    assert.equal(w.localStorage.getItem('cubo-solver:scramble-practico'), valor);
    comprobar();
  };
  await elegir('100', () => { assert.equal(lon(), 100); assert.match(doc.getElementById('calidad-practico').textContent, /^Mezcla de la forma: 46 %/); });
  await elegir('mezclado', () => { assert.ok(lon() > 100); assert.match(aviso().textContent, /estado mezclado/); assert.match(doc.getElementById('calidad-practico').textContent, /^Mezcla de la forma: 90 %/); });
  // el mezclado se carga y se resuelve
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('.mensaje.error'), 120000);
  assert.equal(doc.querySelector('.mensaje.error'), null, doc.getElementById('mensajes').textContent);
  doc.getElementById('r-fin').click();
  assert.equal(w.cuboSolver.resuelto(), true);
  await elegir('60', () => { assert.equal(lon(), 60); assert.match(aviso().textContent, /no de estado aleatorio/); assert.match(doc.getElementById('calidad-practico').textContent, /^Mezcla de la forma: 36 %/); });
  // «Nuevo scramble» sigue con la longitud elegida
  const antes = doc.getElementById('scramble').textContent;
  doc.getElementById('nuevo').click();
  await hasta(() => listo() && doc.getElementById('scramble').textContent !== antes, 120000);
  assert.equal(lon(), 60);
  assert.deepEqual(errores, []);
  w.close();
});

test('app: la longitud recordada en el navegador se usa sin URL, y no toca las configuraciones sin práctico', { timeout: 900000 }, async (t) => {
  // recordada: 100; la URL no dice nada
  const ctx = await abrir(t, { url: 'https://localhost/#/bandaged?puzzle=5x5&bloqueos=' + BARRAS_5X5_APP, esperarHerramienta: false, beforeParse: (win) => win.localStorage.setItem('cubo-solver:scramble-practico', '100') });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const listo = () => doc.getElementById('scramble').textContent.length > 0 && !doc.getElementById('scramble').classList.contains('generando');
  await hasta(() => listo() && !doc.getElementById('aviso-scramble').hidden && parseInt(doc.getElementById('longitud').textContent, 10) === 100, 600000);
  assert.match(w.location.hash, /&scramble=100$/);
  assert.deepEqual(errores, []);
  w.close();
  // una configuración que cabe (bloque de ejemplo del 5x5): ni aviso, ni selector, ni scramble= en la URL
  const ctx2 = await abrir(t, { url: 'https://localhost/#/bandaged?puzzle=5x5&bloqueos=D.U.n%C3%BAcleo', esperarHerramienta: false, beforeParse: (win) => win.localStorage.setItem('cubo-solver:scramble-practico', '30') });
  await ctx2.hasta(() => ctx2.doc.getElementById('scramble').textContent.length > 0 && !ctx2.doc.getElementById('scramble').classList.contains('generando') && /generadas/.test(ctx2.doc.getElementById('aviso-tablas').textContent), 600000);
  assert.equal(ctx2.doc.getElementById('aviso-scramble').hidden, true);
  assert.doesNotMatch(ctx2.w.location.hash, /scramble=/);
  assert.notEqual(parseInt(ctx2.doc.getElementById('longitud').textContent, 10), 30);
  assert.deepEqual(ctx2.errores, []);
  ctx2.w.close();
});

test('app: enlaces con puzzle= (4x4 y 5x5) y enlaces antiguos sin puzzle (3x3)', { timeout: 600000 }, async (t) => {
  const casos = [
    ['https://localhost/#/bandaged?puzzle=4x4&bloqueos=UF2.UFR', 'vendado-4x4', 1],
    ['https://localhost/#/bandaged?puzzle=5x5&bloqueos=D.U.n%C3%BAcleo', 'vendado-5x5', 1],
    ['https://localhost/#/bandaged?puzzle=4x4', 'vendado-4x4', 0],
    ['https://localhost/#/bandaged?bloqueos=UFR.UF', '3x3', 1],
    ['https://localhost/#bloqueos=U.UF-DB.DBL', '3x3', 2],
    ['https://localhost/#/bandaged?puzzle=4x4&firma=40000000000', 'vendado-4x4', 0], // las firmas son solo del 3x3
    ['https://localhost/#/bandaged?puzzle=9x9', '3x3', 0], // puzzle desconocido: el 3x3
  ];
  for (const [url, id, n] of casos) {
    const ctx = await abrir(t, { url });
    if (!ctx) return;
    const { w, doc, hasta } = ctx;
    await hasta(() => w.cuboSolver.estado().puzzle === id && doc.getElementById('panel-bloqueos').hidden === false, 60000);
    assert.equal(w.cuboSolver.estado().bloqueos, n, url);
    if (id !== '3x3') assert.match(w.location.hash, new RegExp(`puzzle=${id.slice(-3)}`), url);
    else assert.doesNotMatch(w.location.hash, /puzzle=/, url);
    if (n) await hasta(() => /geometrías/.test(doc.getElementById('bloq-analisis').textContent), 120000);
    assert.deepEqual(ctx.errores, []);
    w.close();
  }
});

// Sesión «análisis que no acaba»: progreso a la vista y cancelar de verdad (se mata el Worker de los vendados)
const MAOISHA_APP = 'B.B23.BL-B13.BL3-B31.B32.B33.BL1-D.D21.DL-D11.DL3-D31.D32.D33.DL1-DB.DB1.DB3.DBL.DBR-F.F21.FL-F11.F12.F13.FL3.L13.U31.U32.U33.UF.UF1.UF3.UFL.UL3-F31.FL1-FR1.R31.R32-R13.R23.UR1-U.U21.UL-U11.UL1';
test('app: el análisis de los bloques muestra la fase, se puede cancelar a mitad y la app sigue usable', { timeout: 900000 }, async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0, progresos: 0, alProgreso() { reg.progresos++; } };
  const ctx = await abrir(t, { url: 'https://localhost/#/bandaged?puzzle=5x5&bloqueos=' + MAOISHA_APP, esperarHerramienta: false, beforeParse: (win) => instalarWorker(win, reg) });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  const boton = ver('analisis-boton');
  const listo = () => ver('scramble').textContent.length > 0 && !ver('scramble').classList.contains('generando');
  try {
    // fase y progreso (paso 2 o posterior: a mitad del análisis)
    await hasta(() => !ver('analisis-marcha').hidden && /paso [2-5] de 5/.test(ver('analisis-fase').textContent));
    assert.equal(boton.textContent, 'Cancelar');
    // en segundos enteros: con décimas, la página se repintaba 10 veces por segundo y frenaba al Worker
    assert.match(ver('analisis-fase').textContent, /^Analizando \(\d+ s\): /);
    assert.ok(Number(ver('analisis-progreso').value) >= 10);
    // se pueden seguir editando bloques mientras tanto
    ver('bloq-nuevo').click();
    assert.equal(ver('analisis-marcha').hidden, false);
    // cancelar: ese Worker muere sin haber respondido, y los otros dos siguen
    const antes = reg.workers.length, respuestas = reg.respuestas;
    const suyo = reg.workers[antes - 1];
    boton.click();
    assert.equal(suyo.pendientes.size, 0);
    await new Promise((r) => { if (suyo.w.threadId === -1) r(); else suyo.w.once('exit', r); });
    assert.equal(w.__peticionesPendientes(), 0, 'no queda nada calculándose');
    await hasta(() => /canceló/.test(ver('scramble').textContent));
    assert.match(ver('analisis-fase').textContent, /cancelado/);
    assert.equal(boton.textContent, 'Analizar');
    assert.equal(doc.querySelectorAll('#mensajes .error').length, 0, 'cancelar no es un error');
    // otro puzzle, con sus Workers de siempre
    w.location.hash = '#/wca/3x3';
    await hasta(() => w.cuboSolver.estado().puzzle === '3x3' && w.cuboSolver.estado().seccion === 'wca' && listo());
    assert.equal(reg.workers.length, antes, 'cancelar no toca los otros Workers');
    assert.equal(reg.respuestas > respuestas, true);
    // y otra configuración de bloques se analiza en un Worker nuevo
    w.location.hash = '#/bandaged?puzzle=3x3&bloqueos=UFR.UF';
    await hasta(() => /24 geometrías/.test(ver('bloq-analisis').textContent) && listo());
    assert.equal(reg.workers.length, antes + 1);
    assert.equal(ver('analisis-marcha').hidden, true);
    assert.deepEqual(errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    w.close();
  }
});

// ---------- Secciones, navegación y tema (noche 11) ----------
const esperaHash = (ctx, re) => ctx.hasta(() => re.test(ctx.w.location.hash));
// Orden de los paneles en el DOM (= orden visual y del tabulador), sin los ocultos.
const ordenPaneles = (doc) => [...doc.querySelectorAll('#paneles section.panel')].filter((e) => !e.hidden).map((e) => e.id);
const herramientaLista = (ctx, seccion, puzzle) => ctx.hasta(() => {
  const e = ctx.w.cuboSolver.estado();
  return e.seccion === seccion && (!puzzle || e.puzzle === puzzle) && ctx.doc.querySelector('#vista-scramble svg')
    && !ctx.doc.getElementById('scramble').classList.contains('generando') && ctx.doc.getElementById('scramble').textContent.length > 0;
});

test('app: navegación entre secciones (portada, WCA Puzzles con #/wca/<id>, Bandaged Cubes); las bloqueadas no se pueden abrir', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  // Portada
  assert.equal(doc.getElementById('portada').hidden, false);
  assert.equal(doc.getElementById('herramienta').hidden, true);
  assert.equal(w.cuboSolver.estado().seccion, 'portada');
  // (sesión «portada nueva»: el titular de la landing de la misión 5, en tres líneas)
  assert.match(doc.querySelector('.heroe h1').textContent, /^Mezcla\.\s*Resuelve\.\s*Aprende\.$/);
  // el enlace de cada tarjeta (a.tarjeta-seccion) está dentro de su tarjeta (article[data-seccion]), con el nombre
  const tarjetas = [...doc.querySelectorAll('#secciones-disponibles a.tarjeta-seccion')];
  const tarjeta = (a) => a.closest('article[data-seccion]');
  assert.deepEqual(tarjetas.map((a) => a.getAttribute('href')), ['#/wca', '#/bandaged', '#/shapemods', '#/cuboides', '#/otros', '#/siameses', '#/tutoriales']);
  assert.deepEqual(tarjetas.map((a) => tarjeta(a).querySelector('.nombre').textContent), ['WCA Puzzles', 'Bandaged Cubes', 'Shape Mods', 'Cuboides', 'Otros', 'Siamese Cubes', 'Tutoriales']);
  assert.deepEqual(tarjetas.map((a) => a.textContent.trim()), ['Abrir WCA Puzzles', 'Abrir Bandaged Cubes', 'Abrir Shape Mods', 'Abrir Cuboides', 'Abrir Otros', 'Abrir Siamese Cubes', 'Abrir Tutoriales']);
  // los puzzles de cada tarjeta salen del registro (WCA: los 11, con el FTO) y de BANDAGED
  const chips = (a) => [...tarjeta(a).querySelectorAll('ul li')].map((li) => li.textContent);
  assert.deepEqual(chips(tarjetas[0]), ['2x2', '3x3', '4x4', '5x5', '6x6', '7x7', 'Pyraminx', 'Skewb', 'Square-1', 'Megaminx', 'FTO']);
  assert.match(tarjeta(tarjetas[0]).textContent, /11 puzzles/);
  assert.deepEqual(chips(tarjetas[1]), ['3x3', '4x4', '5x5']);
  // Cuboids (noche 15; los tres grandes, sesión «cuboides 2x2x4, 3x3x4 y 3x3x5»): todos disponibles
  assert.deepEqual(chips(tarjetas[3]), ['3x3x1 Floppy', '3x3x2 Domino', '2x2x3 Tower', '2x2x4', '3x3x4', '3x3x5', 'Super Floppy', 'Super Floppy (imitación)']);
  // Shape Mods (noche 16): los disponibles y «más pronto»
  assert.match(tarjeta(tarjetas[2]).textContent, /Mirror.*Fisher.*Windmill.*Axis.*Mastermorphix.*Pyramorphix.*Puppet Cube V2.*más pronto/);
  // Others (noche 19): el Clover Cube y «más pronto»
  assert.match(tarjeta(tarjetas[4]).textContent, /Clover Cube.*Clover Cube con jumbling.*Kilominx.*Mixup Cube.*Time Machine.*Skewb 2x2.*más pronto/);
  // Siamese Cubes (sesión «Siamese Cubes»): los dos
  assert.deepEqual(chips(tarjetas[5]), ['Siamese 3', 'Siamese 6']);
  // etiqueta del titular: las secciones disponibles; scramble del titular: 3x3, 20 movimientos sin redundancias
  assert.equal(doc.getElementById('portada-etiqueta').textContent, 'WCA Puzzles · Bandaged Cubes · Shape Mods · Cuboides · Otros · Siamese Cubes · Tutoriales');
  const movsHeroe = doc.getElementById('portada-scramble').textContent.split(' ');
  assert.equal(movsHeroe.length, 20);
  assert.ok(movsHeroe.every((m) => /^[RLUDFB]['2]?$/.test(m)), movsHeroe.join(' '));
  for (let i = 1; i < movsHeroe.length; i++) assert.notEqual(movsHeroe[i][0], movsHeroe[i - 1][0], 'sin dos giros seguidos de la misma cara');
  // Bloqueadas: ni enlaces ni botones ni enfocables; con candado y "Próximamente" (desde la noche 19, ninguna: Others
  // ya tiene el Clover Cube; la comprobación sigue para cuando se anuncie otra)
  const bloq = [...doc.querySelectorAll('#secciones-bloqueadas .tarjeta-bloqueada')];
  assert.deepEqual(bloq.map((x) => x.querySelector('.nombre').textContent), []);
  for (const x of bloq) {
    assert.equal(x.querySelector('a, button, [tabindex], [href]'), null, 'una sección bloqueada no es un enlace');
    assert.match(x.textContent, /Próximamente/);
    assert.ok(x.querySelector('svg'), 'candado');
  }
  // «Más en camino» (antes, una tarjeta aparte): ahora en la introducción de «01 · Puzzles»
  assert.match(doc.getElementById('puzzles-intro').textContent, /Más en camino/);
  // Un clic en una sección bloqueada no navega
  if (bloq.length) bloq[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await espera(100);
  assert.equal(w.cuboSolver.estado().seccion, 'portada');
  // Clic en WCA Puzzles: la herramienta con el 3x3 (o el último elegido) y la URL #/wca/3x3
  tarjetas[0].click();
  await herramientaLista(ctx, 'wca', '3x3');
  await esperaHash(ctx, /^#\/wca\/3x3$/);
  assert.equal(doc.getElementById('portada').hidden, true);
  assert.equal(doc.getElementById('t-seccion').textContent, 'WCA Puzzles');
  assert.equal(doc.getElementById('panel-bloqueos').hidden, true);
  // WCA Puzzles: el orden de siempre (Scramble → Resolver; Tus bloques, oculto, al final)
  assert.deepEqual(ordenPaneles(doc), ['panel-scramble', 'panel-resolver']);
  assert.deepEqual([...doc.querySelectorAll('#paneles section.panel')].map((e) => e.id), ['panel-scramble', 'panel-resolver', 'panel-bloqueos']);
  assert.equal(doc.querySelector('#selector .chip[aria-pressed="true"]').textContent, '3x3');
  // FTO (noche 12): ya no está bloqueado; es un chip normal, como los demás
  assert.equal(doc.querySelector('#selector .chip-pronto'), null);
  assert.equal(doc.querySelector('#selector [data-pronto]'), null);
  const fto = chipDe(doc, 'FTO');
  assert.equal(fto.tagName, 'BUTTON');
  assert.doesNotMatch(fto.textContent, /pronto/);
  // Elegir un puzzle cambia la URL (#/wca/<id>)
  chipDe(doc, 'Pyraminx').click();
  await herramientaLista(ctx, 'wca', 'pyraminx');
  assert.equal(w.location.hash, '#/wca/pyraminx');
  // Y la URL elige el puzzle
  w.location.hash = '#/wca/skewb';
  await herramientaLista(ctx, 'wca', 'skewb');
  assert.equal(doc.querySelector('#selector .chip[aria-pressed="true"]').textContent, 'Skewb');
  // #/wca/fto abre el FTO (hasta la noche 11 estaba bloqueado)
  w.location.hash = '#/wca/fto';
  await herramientaLista(ctx, 'wca', 'fto');
  assert.equal(doc.querySelector('#selector .chip[aria-pressed="true"]').textContent, 'FTO');
  w.location.hash = '#/wca/skewb';
  await herramientaLista(ctx, 'wca', 'skewb');
  // Un puzzle que no existe: se queda en WCA Puzzles con el actual
  w.location.hash = '#/wca/nada';
  await esperaHash(ctx, /^#\/wca\/skewb$/);
  assert.equal(w.cuboSolver.estado().puzzle, 'skewb', '#/wca/nada');
  // "Inicio" vuelve a la portada
  doc.querySelector('.volver').click();
  await hasta(() => w.cuboSolver.estado().seccion === 'portada');
  assert.equal(doc.getElementById('portada').hidden, false);
  // Bandaged Cubes: 3x3, con su selector (3x3, 4x4 y 5x5 desde la noche 13) y la sección de bloques
  doc.querySelector('a.tarjeta-seccion[href="#/bandaged"]').click();
  await herramientaLista(ctx, 'bandaged', '3x3');
  assert.equal(doc.getElementById('t-seccion').textContent, 'Bandaged Cubes');
  assert.equal(doc.getElementById('selector').hidden, false);
  assert.equal(doc.querySelectorAll('#selector .chip').length, 3);
  assert.equal(doc.getElementById('panel-bloqueos').hidden, false);
  // Bandaged Cubes: Tus bloques → Resolver (lado a lado en escritorio, en .paneles-par) → Scramble
  assert.deepEqual(ordenPaneles(doc), ['panel-bloqueos', 'panel-resolver', 'panel-scramble']);
  assert.deepEqual([...doc.getElementById('paneles-par').children].map((e) => e.id), ['panel-bloqueos', 'panel-resolver']);
  // y al volver a WCA Puzzles, otra vez el orden de siempre (los paneles conservan sus nodos)
  const lienzo = doc.getElementById('vista-editor');
  w.location.hash = '#/wca/3x3';
  await herramientaLista(ctx, 'wca', '3x3');
  assert.deepEqual(ordenPaneles(doc), ['panel-scramble', 'panel-resolver']);
  assert.equal(doc.getElementById('vista-editor'), lienzo);
  w.location.hash = '#/bandaged';
  await herramientaLista(ctx, 'bandaged', '3x3');
  assert.deepEqual(ordenPaneles(doc), ['panel-bloqueos', 'panel-resolver', 'panel-scramble']);
  // Secciones bloqueadas o desconocidas por URL: vuelven a la portada
  // (noche 19: #/otros ya abre el Clover Cube; se prueba abajo)
  for (const h of ['#/shape-mods', '#/nada', '#algo', '#/others-no']) {
    w.location.hash = '#/wca/3x3';
    await herramientaLista(ctx, 'wca', '3x3');
    w.location.hash = h;
    await hasta(() => w.cuboSolver.estado().seccion === 'portada');
    assert.equal(w.location.hash, '#/', h);
    assert.equal(doc.getElementById('herramienta').hidden, true, h);
  }
  // Others (noche 19): #/otros abre el Clover Cube con su URL
  // (sin esperar al scramble: el del Clover sale del solver, con sus tablas; lo prueba «cada puzzle con solver»)
  w.location.hash = '#/otros';
  await hasta(() => w.cuboSolver.estado().seccion === 'others' && w.cuboSolver.estado().puzzle === 'clover');
  await esperaHash(ctx, /^#\/otros\/clover$/);
  assert.equal(doc.getElementById('t-seccion').textContent, 'Otros');
  // "Cómo funciona": la portada con el foco en esa parte
  w.location.hash = '#/como-funciona';
  await hasta(() => doc.activeElement && doc.activeElement.id === 'como-funciona');
  assert.equal(doc.getElementById('portada').hidden, false);
  // (sesión «portada nueva») Puzzles y Funciones, igual, desde los enlaces de la cabecera y desde una herramienta
  w.location.hash = '#/wca/3x3';
  await herramientaLista(ctx, 'wca', '3x3');
  doc.querySelector('header.cabecera a[href="#/funciones"]').click();
  await hasta(() => doc.activeElement && doc.activeElement.id === 'funciones');
  assert.equal(doc.getElementById('portada').hidden, false);
  assert.equal(doc.getElementById('herramienta').hidden, true);
  doc.querySelector('footer.pie a[href="#/puzzles"]').click();
  await hasta(() => doc.activeElement && doc.activeElement.id === 'puzzles');
  // un clic en el enlace de la ruta en la que ya se está vuelve a llevar a esa parte
  doc.getElementById('contenido').focus();
  doc.querySelector('header.cabecera a[href="#/puzzles"]').click();
  await hasta(() => doc.activeElement && doc.activeElement.id === 'puzzles');
  // cabecera y pie compartidos: los mismos en la portada y en las secciones (no se ocultan al entrar)
  for (const sel of ['header.cabecera', 'footer.pie', '#modo-calculo']) assert.ok(!doc.querySelector(sel).closest('[hidden]'), sel);
  assert.deepEqual(errores, []);
  w.close();
});

test('app: tema oscuro por defecto aunque el sistema esté en claro; el botón lo cambia y se guarda', async (t) => {
  // el sistema pide modo claro
  const sistemaClaro = (win) => {
    win.matchMedia = (q) => ({ matches: /prefers-color-scheme:\s*light/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  };
  let ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false, beforeParse: sistemaClaro });
  if (!ctx) return;
  let { w, doc } = ctx;
  const raiz = () => doc.documentElement;
  const boton = () => doc.getElementById('tema');
  assert.equal(raiz().dataset.theme, 'dark', 'oscuro por defecto');
  assert.equal(w.cuboSolver.estado().tema, 'oscuro');
  assert.equal(boton().tagName, 'BUTTON');
  assert.equal(boton().getAttribute('aria-label'), 'Cambiar a modo claro');
  assert.equal(doc.getElementById('tema-texto').textContent, 'Modo claro');
  boton().click();
  assert.equal(raiz().dataset.theme, 'light');
  assert.equal(w.localStorage.getItem('cubo-solver:tema'), 'claro');
  assert.equal(boton().getAttribute('aria-label'), 'Cambiar a modo oscuro');
  assert.equal(doc.getElementById('tema-texto').textContent, 'Modo oscuro');
  // en una sección con herramienta el tema se mantiene
  w.location.hash = '#/wca/2x2';
  await herramientaLista(ctx, 'wca', '2x2');
  assert.equal(raiz().dataset.theme, 'light');
  boton().click();
  assert.equal(raiz().dataset.theme, 'dark');
  assert.equal(w.localStorage.getItem('cubo-solver:tema'), 'oscuro');
  assert.deepEqual(ctx.errores, []);
  w.close();
  // persistencia: al volver a abrir la página con 'claro' guardado, sale en claro
  ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false, beforeParse: (win) => { sistemaClaro(win); win.localStorage.setItem('cubo-solver:tema', 'claro'); } });
  ({ w, doc } = ctx);
  assert.equal(doc.documentElement.dataset.theme, 'light', 'tema guardado');
  assert.equal(w.cuboSolver.estado().tema, 'claro');
  w.close();
  // sin almacenamiento (localStorage lanza): oscuro, y el botón funciona durante la sesión
  ctx = await abrir(t, {
    url: 'https://localhost/', esperarHerramienta: false,
    beforeParse: (win) => { Object.defineProperty(win, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } }); },
  });
  ({ w, doc } = ctx);
  assert.equal(doc.documentElement.dataset.theme, 'dark');
  doc.getElementById('tema').click();
  assert.equal(doc.documentElement.dataset.theme, 'light', 'sin almacenamiento el tema dura la sesión');
  assert.deepEqual(ctx.errores, []);
  w.close();
});

/** Abre la lista del botón y toca una velocidad. */
function elegirVelocidad(doc, id, v) {
  doc.getElementById(id).click();
  [...doc.querySelectorAll('.lista-velocidad button')].find((b) => b.textContent === v).click();
}

test('app: lista de velocidades (siete, la actual marcada; teclado, Escape y tocar fuera)', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/wca/2x2' });
  if (!ctx) return;
  const { w, doc, errores } = ctx;
  const b = doc.getElementById('s-velocidad');
  const lista = () => doc.querySelector('.lista-velocidad'), foco = () => doc.activeElement.textContent;
  const tecla = (key) => doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  assert.equal(b.textContent, '×1', 'se abre en ×1');
  assert.equal(b.getAttribute('aria-expanded'), 'false');
  b.click();
  assert.equal(b.getAttribute('aria-expanded'), 'true');
  assert.equal(lista().getAttribute('role'), 'menu');
  const ops = [...lista().querySelectorAll('[role="menuitemradio"]')];
  assert.deepEqual(ops.map((x) => x.textContent), ['×0,25', '×0,5', '×0,75', '×1', '×2', '×4', '×8']);
  assert.deepEqual(ops.filter((x) => x.getAttribute('aria-checked') === 'true').map((x) => x.textContent), ['×1']);
  assert.equal(foco(), '×1');
  tecla('ArrowLeft'); assert.equal(foco(), '×0,75');
  tecla('Home'); assert.equal(foco(), '×0,25');
  tecla('ArrowLeft'); assert.equal(foco(), '×8', 'da la vuelta');
  tecla('Escape');
  assert.equal(lista(), null);
  assert.equal(doc.activeElement, b, 'Escape devuelve el foco al botón');
  assert.equal(b.textContent, '×1', 'Escape no cambia la velocidad');
  b.click();
  doc.body.dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
  assert.equal(lista(), null, 'tocar fuera cierra');
  b.click(); b.click();
  assert.equal(lista(), null, 'el propio botón cierra');
  elegirVelocidad(doc, 's-velocidad', '×0,25');
  assert.equal(lista(), null, 'elegir cierra');
  assert.equal(doc.activeElement, b);
  assert.equal(b.textContent, '×0,25');
  assert.deepEqual(errores, []);
  w.close();
});

test('app: con solución, los controles, el giro que toca y los mensajes van bajo el dibujo; la página se coloca si no se ve y el usuario no la ha movido', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/wca/3x3' });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id), barra = ver('barra-solucion'), mensajes = ver('mensajes');
  const controles = ['r-inicio', 'r-atras', 'r-play', 'r-adelante', 'r-fin', 'r-velocidad', 'paso'];
  assert.ok(controles.every((id) => barra.contains(ver(id)) && doc.querySelectorAll('#' + id).length === 1), 'una sola barra, la de siempre');
  assert.equal(ver('vista3d-editor').nextElementSibling, barra, 'pegada al dibujo');
  assert.equal(barra.hidden, true, 'sin solución no se ve');
  assert.equal(mensajes.nextElementSibling, ver('solucion'), 'sin solución, los mensajes, tras los botones');
  // (jsdom no maqueta: el dibujo, por encima de la ventana, y los controles, dentro)
  const raiz = doc.scrollingElement || doc.documentElement;
  for (const id of ['vista-editor', 'vista3d-editor']) ver(id).getBoundingClientRect = () => ({ top: -300, bottom: 0 });
  barra.getBoundingClientRect = () => ({ top: 14, bottom: 140 });
  const resolver = () => { ver('cargar').click(); ver('resolver').click(); };
  const resuelto = () => hasta(() => !ver('solucion').hidden || doc.querySelector('.mensaje.error'));
  raiz.scrollTop = 1000;
  await resolver();
  await resuelto();
  await hasta(() => raiz.scrollTop !== 1000);
  assert.equal(raiz.scrollTop, 1000 - 308, 'el dibujo, arriba del todo');
  assert.equal(barra.hidden, false);
  assert.equal(barra.nextElementSibling, mensajes, 'con solución, los mensajes, bajo los controles');
  assert.match(mensajes.textContent, /Estado válido/);
  // el giro que toca y los siguientes, los de la lista
  const lista = [...doc.querySelectorAll('#movs li')].map((x) => x.textContent), n = lista.length;
  const enBarra = () => [ver('giro-actual').textContent, ...[...ver('giros-siguientes').children].map((x) => x.textContent)];
  assert.deepEqual(enBarra(), lista.slice(0, 13));
  ver('r-adelante').click();
  assert.deepEqual(enBarra(), lista.slice(1, 14));
  assert.equal(doc.querySelector('#movs li.actual').textContent, lista[0], 'la lista sigue marcando el paso');
  doc.querySelectorAll('#movs li')[n - 2].click();
  assert.deepEqual(enBarra(), lista.slice(n - 1));
  ver('r-fin').click();
  assert.deepEqual(enBarra(), ['Resuelto']);
  // si el usuario mueve la página mientras se busca, no se le mueve
  raiz.scrollTop = 1000;
  await resolver();
  assert.equal(barra.hidden, true, 'al volver a resolver se quita');
  assert.equal(mensajes.nextElementSibling, ver('solucion'));
  w.dispatchEvent(new w.Event('wheel'));
  raiz.scrollTop = 900;
  w.dispatchEvent(new w.Event('scroll'));
  await resuelto();
  await new Promise((r) => w.requestAnimationFrame(() => w.requestAnimationFrame(r)));
  assert.equal(raiz.scrollTop, 900);
  ver('resetear').click();
  assert.equal(barra.hidden, true);
  assert.deepEqual(errores, []);
  w.close();
});

async function reproducirHastaElFinal(ctx, nombre) {
  const { doc, hasta, w } = ctx;
  // velocidad ×8 y play: avanza solo hasta "Resuelto"
  elegirVelocidad(doc, 'r-velocidad', '×8');
  doc.getElementById('r-play').click();
  await hasta(() => /Resuelto/.test(doc.getElementById('paso').textContent), 60000);
  assert.equal(w.cuboSolver.resuelto(), true, `${nombre}: la reproducción deja el puzzle resuelto`);
}

test('app: recorrido completo (scramble → resolver → reproducir) en WCA Puzzles (3x3 y FTO) y en Bandaged Cubes', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  // WCA Puzzles (3x3)
  doc.querySelector('a.tarjeta-seccion[href="#/wca"]').click();
  await herramientaLista(ctx, 'wca', '3x3');
  doc.getElementById('nuevo').click();
  await herramientaLista(ctx, 'wca', '3x3');
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 60000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  await reproducirHastaElFinal(ctx, 'WCA 3x3');
  // FTO (noche 12): elegirlo, scramble, cargar, resolver y reproducir hasta el final
  chipDe(doc, 'FTO').click();
  await herramientaLista(ctx, 'wca', 'fto');
  assert.equal(w.location.hash, '#/wca/fto');
  await hasta(() => !doc.getElementById('cargar').disabled, 60000);
  const scrFto = doc.getElementById('scramble').textContent.trim().split(/\s+/);
  assert.ok(scrFto.length >= 2 && scrFto.every((m) => /^(U|F|R|L|B|D|BR|BL)'?$/.test(m)), scrFto.join(' '));
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 60000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  await reproducirHastaElFinal(ctx, 'WCA FTO');
  // Bandaged Cubes: una pareja (UFR + UF) por la URL, scramble legal, resolver y reproducir
  w.location.hash = '#/bandaged?bloqueos=UFR.UF';
  await hasta(() => w.cuboSolver.estado().seccion === 'bandaged' && w.cuboSolver.estado().bloqueos === 1);
  await hasta(() => /24 geometrías/.test(doc.getElementById('bloq-analisis').textContent), 60000);
  await herramientaLista(ctx, 'bandaged', '3x3');
  const scr = doc.getElementById('scramble').textContent.trim().split(/\s+/);
  const p = crear3x3Vendado([['UFR', 'UF']]);
  const ini = p.aplicarSecuencia(p.estadoResuelto(), scr); // lanza un error si algún giro es ilegal
  doc.getElementById('cargar').click();
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 60000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  comprobarSolucionVendada(doc, [['UFR', 'UF']], ini);
  await reproducirHastaElFinal(ctx, 'Bandaged pareja');
  assert.deepEqual(errores, []);
  w.close();
});

// ===========================================================================
// Noche 14: «Colocar piezas» en pantalla completa. Se introduce el estado de un scramble de la app
// pulsando la interfaz como un usuario (tocar un hueco de la red 2D, elegir la pieza en la lista,
// Girar; elegir un bloque en la bandeja y tocar un hueco, Girar / Siguiente posición), se aplica, se
// sale de la pantalla completa, se resuelve y se reproduce hasta el final.
// ===========================================================================
import { EJEMPLOS_NXN } from '../src/puzzles/nxn-identidad.js';

/** Colores de un estado (de colores o de identidades) según el modelo del editor. */
function coloresSegunModelo(M, e) {
  const color = new Map();
  for (const pz of M.piezas) pz.valores.forEach((v, j) => color.set(v, pz.colores[j]));
  return e.map((v) => (v < 0 ? -1 : color.get(v)));
}

/** Introduce `objetivo` en el editor abierto pulsando sus botones y la red 2D. Devuelve los toques. */
async function colocarPulsando(ctx, objetivo) {
  const { w, doc, hasta } = ctx;
  const ed = w.cuboSolver.colocar();
  const M = ed.modelo, S = ed.sesion;
  const raiz = doc.getElementById('colocar');
  const quiero = coloresSegunModelo(M, objetivo);
  let toques = 0;
  // (las pegatinas son polígonos SVG: en jsdom no tienen click(), se manda el evento)
  const pulsar = (el) => { assert.ok(el, 'falta un botón'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); toques++; };
  const pegatina = (i) => raiz.querySelector(`#colocar-2d [data-i="${i}"]`);
  // bloques
  for (const bq of M.bloques) {
    const ci = bq.colocaciones.findIndex((c) => c.tuplas.every((t, j) => t.every((i, k) => objetivo[i] === M.piezas[bq.piezas[j]].valores[k])));
    assert.ok(ci >= 0);
    pulsar(raiz.querySelector(`#colocar-bandeja [data-bloque="${bq.id}"]`));
    pulsar(pegatina(M.pegatinasHueco(bq.colocaciones[ci].huecos[0])[0]));
    for (let v = 0; S.colocacionBloque(bq.id) !== ci && v < 30; v++) pulsar(raiz.querySelector('#colocar-girar'));
    for (let v = 0; S.colocacionBloque(bq.id) !== ci && v < 200; v++) pulsar(raiz.querySelector('#colocar-siguiente'));
    assert.equal(S.colocacionBloque(bq.id), ci, `bloque ${bq.nombre}`);
  }
  // piezas sueltas
  for (let h = 0; h < M.piezas.length; h++) {
    const peg = M.pegatinasHueco(h);
    const ver = () => { const c = S.colores(); return peg.map((i) => c[i]).join(); };
    const bien = peg.map((i) => quiero[i]).join();
    const c = S.colocada(h);
    if (c && (c.bloque >= 0 || ver() === bien)) continue;
    pulsar(pegatina(peg[0]));
    if (!S.colocada(h)) {
      const clave = peg.map((i) => quiero[i]).sort((a, b) => a - b).join();
      const b = [...raiz.querySelectorAll('#colocar-contexto .pieza-boton')].find((x) => M.grupos[+x.dataset.grupo].colores.slice().sort((a, b2) => a - b2).join() === clave);
      pulsar(b);
    }
    for (let v = 0; ver() !== bien && v < 12; v++) pulsar(raiz.querySelector('#colocar-girar'));
    assert.equal(ver(), bien, `hueco ${h}`);
  }
  assert.match(doc.getElementById('colocar-faltan').textContent, /Todo colocado/);
  await hasta(() => doc.getElementById('colocar-mensaje').dataset.resultado, 120000);
  return { toques, M };
}

async function probarColocar(ctx, nombre, { objetivo }) {
  const { w, doc, hasta } = ctx;
  const boton = doc.getElementById('colocar-piezas');
  assert.equal(boton.hidden, false, `${nombre}: no está el botón «Colocar piezas»`);
  boton.click();
  assert.ok(doc.getElementById('colocar'), `${nombre}: no se abre el editor`);
  assert.ok(doc.documentElement.classList.contains('colocando'), `${nombre}: no ocupa la pantalla`);
  assert.equal(doc.getElementById('colocar').getAttribute('role'), 'dialog');
  // empieza vacío (salvo las piezas fijas): huecos en gris y bandeja con lo que hay que colocar
  assert.match(doc.getElementById('colocar-faltan').textContent, /^Faltan /);
  assert.ok(doc.querySelectorAll('#colocar-bandeja .pieza-boton').length > 0);
  const { toques, M } = await colocarPulsando(ctx, objetivo);
  assert.equal(doc.getElementById('colocar-mensaje').dataset.resultado, 'valido', `${nombre}: ${doc.getElementById('colocar-mensaje').textContent}`);
  assert.equal(doc.getElementById('colocar-aplicar').disabled, false);
  doc.getElementById('colocar-aplicar').click();
  assert.equal(doc.getElementById('colocar'), null, `${nombre}: el editor sigue abierto`);
  assert.ok(!doc.documentElement.classList.contains('colocando'));
  // el editor de la app tiene ese estado (los mismos colores) y se resuelve
  assert.deepEqual(coloresSegunModelo(M, w.cuboSolver.editor()), coloresSegunModelo(M, objetivo), `${nombre}: el estado aplicado no es el colocado`);
  doc.getElementById('resolver').click();
  await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, `${nombre}: ${doc.getElementById('mensajes').textContent}`);
  await reproducirHastaElFinal(ctx, nombre);
  return toques;
}

/** Estado del scramble actual (Cargar, leer, Resetear). */
async function estadoDelScramble(ctx) {
  const { w, doc, hasta } = ctx;
  await hasta(() => !doc.getElementById('cargar').disabled && !doc.getElementById('scramble').classList.contains('generando'), 120000);
  doc.getElementById('cargar').click();
  const e = w.cuboSolver.editor();
  doc.getElementById('resetear').click();
  return e;
}

test('app: colocar piezas en pantalla completa (WCA 3x3 y 4x4, Bandaged 3x3 y 4x4): colocar, aplicar, salir, resolver y reproducir', { timeout: 900000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/wca/3x3' });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const toques = {};
  // WCA 3x3
  toques['WCA 3x3'] = await probarColocar(ctx, 'WCA 3x3', { objetivo: await estadoDelScramble(ctx) });
  // Cancelar no cambia nada
  const antes = JSON.stringify(w.cuboSolver.editor());
  doc.getElementById('colocar-piezas').click();
  doc.getElementById('colocar-cancelar').click();
  assert.equal(doc.getElementById('colocar'), null);
  assert.equal(JSON.stringify(w.cuboSolver.editor()), antes);
  // WCA 4x4
  w.location.hash = '#/wca/4x4';
  await hasta(() => w.cuboSolver.estado().puzzle === '4x4');
  toques['WCA 4x4'] = await probarColocar(ctx, 'WCA 4x4', { objetivo: await estadoDelScramble(ctx) });
  // Bandaged 3x3 con una pareja
  w.location.hash = '#/bandaged?bloqueos=UFR.UF';
  await hasta(() => w.cuboSolver.estado().seccion === 'bandaged' && w.cuboSolver.estado().bloqueos === 1, 60000);
  await hasta(() => /geometrías/.test(doc.getElementById('bloq-analisis').textContent), 120000);
  toques['Bandaged 3x3'] = await probarColocar(ctx, 'Bandaged 3x3 (pareja)', { objetivo: await estadoDelScramble(ctx) });
  // Bandaged 4x4 con varios bloques (centros iguales: la app elige cuál es cuál)
  const def = EJEMPLOS_NXN[4].find((x) => x.id === 'varios').bloques;
  w.location.hash = '#/bandaged?puzzle=4x4&bloqueos=' + encodeURIComponent(def.map((b) => b.join('.')).join('-'));
  await hasta(() => w.cuboSolver.estado().puzzle === 'vendado-4x4' && w.cuboSolver.estado().bloqueos === def.length, 60000);
  await hasta(() => /geometrías/.test(doc.getElementById('bloq-analisis').textContent), 300000);
  toques['Bandaged 4x4'] = await probarColocar(ctx, 'Bandaged 4x4 (varios)', { objetivo: await estadoDelScramble(ctx) });
  console.log('  [toques en la app]', JSON.stringify(toques));
  assert.deepEqual(errores, []);
  w.close();
});

// ===========================================================================
// Noche 15: Cuboids. Portada → Cuboids → cada puzzle → scramble → cargar → resolver → reproducir;
// «Colocar piezas» con los tres; rutas nuevas (#/cuboides, #/cuboides/<id>) y las de siempre.
// ===========================================================================
test('app: Cuboids (portada, rutas, 3x3x1 / 3x3x2 / 2x2x3 / 2x2x4 / 3x3x4 / 3x3x5: scramble, cargar, resolver, reproducir y colocar piezas)', { timeout: 900000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  doc.querySelector('a.tarjeta-seccion[href="#/cuboides"]').click();
  await herramientaLista(ctx, 'cuboids', '3x3x1');
  await esperaHash(ctx, /^#\/cuboides\/3x3x1$/);
  assert.equal(doc.getElementById('t-seccion').textContent, 'Cuboides');
  assert.equal(doc.getElementById('panel-bloqueos').hidden, true);
  assert.deepEqual(ordenPaneles(doc), ['panel-scramble', 'panel-resolver']);
  // selector: todos, sin anunciados
  assert.deepEqual([...doc.querySelectorAll('#selector .chip')].map((c) => c.textContent), ['3x3x1 Floppy', '3x3x2 Domino', '2x2x3 Tower', '2x2x4', '3x3x4', '3x3x5', 'Super Floppy', 'Super Floppy (imitación)']);
  assert.equal(doc.querySelectorAll('#selector .chip-pronto').length, 0);
  const MOVS = { '3x3x1': /^[RLFB]$/, '3x3x2': /^(U['2]?|[RLFB]2)$/, '2x2x3': /^([UD]['2]?|[RF]2)$/,
    '2x2x4': /^(2?[UD]['2]?|[RLFB]2)$/, '3x3x4': /^(2?[UD]['2]?|[RLFB]2)$/, '3x3x5': /^(2?[UD]['2]?|[RLFB]2)$/ };
  const toques = {};
  for (const [id, nombre] of [['3x3x1', '3x3x1 Floppy'], ['3x3x2', '3x3x2 Domino'], ['2x2x3', '2x2x3 Tower'], ['2x2x4', '2x2x4'], ['3x3x4', '3x3x4'], ['3x3x5', '3x3x5']]) {
    chipDe(doc, nombre).click();
    await herramientaLista(ctx, 'cuboids', id);
    assert.equal(w.location.hash, `#/cuboides/${id}`);
    doc.getElementById('nuevo').click();
    await herramientaLista(ctx, 'cuboids', id);
    await hasta(() => !doc.getElementById('cargar').disabled, 120000);
    const scr = doc.getElementById('scramble').textContent.trim().split(/\s+/);
    assert.ok(scr.length >= 1 && scr.every((m) => MOVS[id].test(m)), `${id}: ${scr.join(' ')}`);
    doc.getElementById('cargar').click();
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
    assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
    await reproducirHastaElFinal(ctx, id);
    toques[id] = await probarColocar(ctx, `Cuboids ${id}`, { objetivo: await estadoDelScramble(ctx) });
  }
  console.log('  [toques en la app]', JSON.stringify(toques));
  // la URL elige el puzzle; uno que no existe se queda con el actual; el último se recuerda
  w.location.hash = '#/cuboides/3x3x2';
  await herramientaLista(ctx, 'cuboids', '3x3x2');
  w.location.hash = '#/cuboides/nada';
  await esperaHash(ctx, /^#\/cuboides\/3x3x2$/);
  w.location.hash = '#/wca/skewb';
  await herramientaLista(ctx, 'wca', 'skewb');
  assert.equal(doc.getElementById('t-seccion').textContent, 'WCA Puzzles');
  assert.ok(!chipDe(doc, '3x3x1 Floppy'), 'los cuboides no salen en WCA Puzzles');
  w.location.hash = '#/cuboides';
  await herramientaLista(ctx, 'cuboids', '3x3x2');
  await esperaHash(ctx, /^#\/cuboides\/3x3x2$/);
  // un puzzle de otra sección por la ruta de Cuboids no se abre allí
  w.location.hash = '#/cuboides/3x3';
  await esperaHash(ctx, /^#\/cuboides\/3x3x2$/);
  w.location.hash = '#/bandaged';
  await herramientaLista(ctx, 'bandaged', '3x3');
  w.location.hash = '#/wca';
  await herramientaLista(ctx, 'wca', 'skewb');
  assert.deepEqual(errores, []);
  w.close();
});

// ---------------------------------------------------------------------------
// Shape Mods (noche 16): Mirror Blocks
// ---------------------------------------------------------------------------
import { cargarPuzzle } from '../src/puzzles/index.js';
const SHAPE_MODS = {};
for (const id of ['mirror', 'fisher', 'windmill', 'axis', 'mastermorphix', 'pyramorphix']) SHAPE_MODS[id] = await cargarPuzzle(id);
const puzzleDelRegistro = (id) => SHAPE_MODS[id];

test('app: Shape Mods (portada, rutas, Mirror Blocks: scramble, cargar, resolver, reproducir y colocar piezas)', { timeout: 900000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  doc.querySelector('a.tarjeta-seccion[href="#/shapemods"]').click();
  await herramientaLista(ctx, 'shapemods', 'mirror');
  await esperaHash(ctx, /^#\/shapemods\/mirror$/);
  assert.equal(doc.getElementById('t-seccion').textContent, 'Shape Mods');
  assert.deepEqual([...doc.querySelectorAll('#selector .chip')].map((c) => c.textContent), ['Mirror Blocks', 'Fisher Cube', 'Windmill Cube', 'Axis Cube', 'Mastermorphix', 'Pyramorphix', 'Puppet Cube V2']);
  // (sesión «shape mods con colores») Fisher, Windmill y Axis ya están: queda un anuncio genérico
  assert.equal(doc.querySelectorAll('#selector .chip-pronto').length, 1);
  assert.match(doc.getElementById('selector').textContent, /Más shape mods · pronto/);
  const MOVS = /^([URFDLB]['2]?)$/;
  const toques = {};
  for (const [id, nombre] of [['mirror', 'Mirror Blocks']]) {
    const p = puzzleDelRegistro(id);
    chipDe(doc, nombre).click();
    await herramientaLista(ctx, 'shapemods', id);
    assert.equal(w.location.hash, `#/shapemods/${id}`);
    doc.getElementById('nuevo').click();
    await herramientaLista(ctx, 'shapemods', id);
    await hasta(() => !doc.getElementById('cargar').disabled, 120000);
    const scr = doc.getElementById('scramble').textContent.trim().split(/\s+/);
    assert.ok(scr.length >= 10 && scr.every((m) => MOVS.test(m)), `${id}: ${scr.join(' ')}`);
    doc.getElementById('cargar').click();
    // pintar no tiene sentido: tocar el puzzle lo explica
    const peg = doc.querySelector('#vista-editor [data-i]');
    if (peg) {
      peg.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
      await hasta(() => /un solo color/.test(doc.getElementById('mensajes').textContent));
    }
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
    assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
    await reproducirHastaElFinal(ctx, id);
    // colocar piezas: el estado del scramble
    const e = await estadoDelScramble(ctx);
    const objetivo = p.shapeMod.aMarcas(e);
    const boton = doc.getElementById('colocar-piezas');
    assert.equal(boton.hidden, false, `${id}: no está «Colocar piezas»`);
    boton.click();
    assert.ok(doc.getElementById('colocar'));
    // la bandeja enseña la forma de cada pieza (miniatura SVG), no colores
    assert.ok(doc.querySelectorAll('#colocar-bandeja .muestra-pieza.forma svg').length >= 20, `${id}: bandeja sin formas`);
    const r = await colocarPulsando(ctx, objetivo);
    toques[id] = r.toques;
    assert.equal(doc.getElementById('colocar-mensaje').dataset.resultado, 'valido', `${id}: ${doc.getElementById('colocar-mensaje').textContent}`);
    doc.getElementById('colocar-aplicar').click();
    assert.equal(doc.getElementById('colocar'), null);
    const ed = p.shapeMod.aMarcas(w.cuboSolver.editor());
    assert.deepEqual(ed, objetivo, `${id}: el estado aplicado no es el colocado`);
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
    assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
    await reproducirHastaElFinal(ctx, id);
  }
  console.log('  [toques en la app]', JSON.stringify(toques));
  w.location.hash = '#/shapemods/nada';
  await esperaHash(ctx, /^#\/shapemods\/mirror$/);
  w.location.hash = '#/shapemods/3x3';
  await esperaHash(ctx, /^#\/shapemods\/mirror$/);
  w.location.hash = '#/wca/3x3';
  await herramientaLista(ctx, 'wca', '3x3');
  assert.ok(!chipDe(doc, 'Mirror Blocks'), 'los shape mods no salen en WCA Puzzles');
  assert.deepEqual(errores, []);
  w.close();
});

// El Ghost Cube se quitó el 28/12/2026: sus enlaces (con un caso o no) llevan a Shape Mods, y quien lo tenía guardado como último
// puzzle, o con sus colores, abre la sección sin errores.
test('app: Shape Mods: los enlaces al Ghost Cube y haberlo dejado guardado llevan a la sección', { timeout: 300000 }, async (t) => {
  const guardar = (w) => { w.localStorage.setItem('cubo-solver:puzzle:shapemods', 'ghost'); w.localStorage.setItem('cubo-solver:colores:ghost', JSON.stringify({ v: 1, colores: [{ hex: '#112233' }] })); };
  for (const url of ['#/shapemods/ghost', '#/shapemods', "#/shapemods/ghost?caso=A%20U%20R%20A'"]) {
    const ctx = await abrir(t, { url: 'https://localhost/' + url, esperarHerramienta: false, beforeParse: guardar });
    if (!ctx) return;
    await herramientaLista(ctx, 'shapemods', 'mirror');
    assert.equal(ctx.w.location.hash, '#/shapemods/mirror', url);
    assert.equal(ctx.doc.querySelector('#mensajes .mensaje.error'), null, url);
    assert.ok(ctx.w.cuboSolver.resuelto(), `${url}: el caso del Ghost no es del Mirror`);
    assert.equal(chipDe(ctx.doc, 'Ghost Cube'), undefined);
    assert.deepEqual(ctx.errores, []);
    ctx.w.close();
  }
});

// Shape Mods con colores (sesión «shape mods con colores»): Fisher, Windmill y Axis. Pintar sí tiene sentido: se pinta sobre la forma
// que se ve y cada pieza se reconoce por su forma y sus colores.
test('app: Shape Mods con colores (Fisher, Windmill, Axis, Mastermorphix, Pyramorphix: scramble, pintar, deshacer, resolver, reproducir y colocar piezas)', { timeout: 900000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/shapemods/fisher', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const MOVS = /^[URFDLB]['2]?$/;
  for (const [id, nombre] of [['fisher', 'Fisher Cube'], ['windmill', 'Windmill Cube'], ['axis', 'Axis Cube'], ['mastermorphix', 'Mastermorphix'], ['pyramorphix', 'Pyramorphix']]) {
    const p = puzzleDelRegistro(id);
    if (id !== 'fisher') chipDe(doc, nombre).click();
    await herramientaLista(ctx, 'shapemods', id);
    assert.equal(w.location.hash, `#/shapemods/${id}`);
    // paleta de pintar: los seis colores, o los cuatro de los tetraedros (no el aviso de «un solo color»)
    assert.equal(doc.querySelectorAll('#paleta button.color').length, p.paleta.length, `${id}: paleta`);
    assert.equal(doc.querySelector('#paleta .aviso-pintar'), null);
    await hasta(() => !doc.getElementById('cargar').disabled, 120000);
    const scr = doc.getElementById('scramble').textContent.trim().split(/\s+/);
    // (Pyramorphix: óptimo, 9 giros como mucho)
    assert.ok(scr.length >= (id === 'pyramorphix' ? 4 : 10) && scr.every((m) => MOVS.test(m)), `${id}: ${scr.join(' ')}`);
    const e = await estadoDelScramble(ctx);
    doc.getElementById('cargar').click();
    // pintar una cara con otro color: el estado deja de ser válido (ninguna pieza con esa forma y esos colores)
    const peg = doc.querySelector('#vista-editor .pegatina');
    assert.ok(peg, `${id}: no hay caras que pintar`);
    const i = +peg.getAttribute('data-i');
    const vista = p.vista3D(w.cuboSolver.editor());
    const actual = vista.colores[vista.geometria.pegatinas.findIndex((q) => q.indice === i)];
    doc.querySelectorAll('#paleta button.color')[(actual + 1) % p.paleta.length].click();
    peg.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    assert.ok(w.cuboSolver.editor().pintura, `${id}: pintar no cambió el estado`);
    doc.getElementById('resolver').click();
    await hasta(() => doc.querySelector('#mensajes .mensaje.error'), 120000);
    assert.match(doc.getElementById('mensajes').textContent, /ninguna pieza con esa forma|dos veces/);
    doc.getElementById('deshacer').click();
    assert.equal(w.cuboSolver.editor().pintura, undefined, `${id}: deshacer no quitó la pintura`);
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
    assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
    await reproducirHastaElFinal(ctx, id);
    // colocar piezas (con colores en la bandeja) el estado del scramble
    const vis = (m) => m.map(p.shapeMod.valorVisible);
    const objetivo = p.shapeMod.aMarcas(e);
    doc.getElementById('colocar-piezas').click();
    assert.ok(doc.getElementById('colocar'));
    const mini = doc.querySelector('#colocar-bandeja .muestra-pieza.forma svg');
    assert.ok(mini && /fill="#(?!1b1c20)/.test(mini.innerHTML), `${id}: la bandeja no enseña colores`);
    await colocarPulsando(ctx, objetivo);
    assert.equal(doc.getElementById('colocar-mensaje').dataset.resultado, 'valido', `${id}: ${doc.getElementById('colocar-mensaje').textContent}`);
    doc.getElementById('colocar-aplicar').click();
    assert.deepEqual(vis(p.shapeMod.aMarcas(w.cuboSolver.editor())), vis(objetivo), `${id}: el estado aplicado no es el colocado`);
    doc.getElementById('resolver').click();
    await hasta(() => !doc.getElementById('solucion').hidden || doc.querySelector('#mensajes .mensaje.error'), 120000);
    assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, doc.getElementById('mensajes').textContent);
  }
  assert.deepEqual(errores, []);
  w.close();
});

// ---------------------------------------------------------------------------
// Registro perezoso (sesión «carga más rápida»): la portada no construye ningún puzzle, ni en la página ni en
// los Workers; al entrar en uno se construye ese (y en el Worker de fondo, los de las precargas que se le piden).
// ---------------------------------------------------------------------------
test('app: la portada no construye ningún puzzle (página y Workers); al entrar en el 3x3 se construye solo ese', async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0, mensajes: [] };
  const ctx = await abrir(t, { url: 'https://localhost/', esperarHerramienta: false, beforeParse: (win) => instalarWorker(win, reg) });
  if (!ctx) return;
  const { w, doc, errores } = ctx;
  try {
    await ctx.hasta(() => doc.querySelector('a.tarjeta-seccion'));
    assert.match(doc.getElementById('modo-calculo').textContent, /Web Worker/);
    assert.deepEqual([...w.cuboSolver.construidos()], [], 'página: ninguno en la portada');
    assert.deepEqual(JSON.parse(JSON.stringify(await w.cuboSolver.construidosWorkers())), { principal: [], fondo: [] }, 'Workers: ninguno en la portada');
    // qué tenía construido la página al enviar cada mensaje a un Worker
    reg.alEnviar = () => ({ enPagina: [...w.cuboSolver.construidos()] });
    w.location.hash = '#/wca/3x3';
    await herramientaLista(ctx, 'wca', '3x3');
    // Primer uso: el scramble se pide al Worker sin esperar a que la página construya el 3x3 (los dos lo
    // construyen a la vez); antes, la página lo construía y solo entonces lo pedía (el Worker esperaba).
    const primero = reg.mensajes.find((m) => m.op === 'scramble' && m.puzzle === '3x3');
    assert.ok(primero, 'se pide un scramble del 3x3');
    assert.deepEqual(primero.enPagina, [], 'el scramble se pide antes de tener el 3x3 construido en la página');
    assert.equal(reg.mensajes.filter((m) => m.op === 'scramble' && m.puzzle === '3x3' && m.enPagina.length === 0).length, 1, 'una sola petición (nuevoScramble la encuentra en camino)');
    assert.deepEqual([...w.cuboSolver.construidos()], ['3x3'], 'página: solo el 3x3');
    const enWorkers = JSON.parse(JSON.stringify(await w.cuboSolver.construidosWorkers()));
    // (copias: los arrays de jsdom son de otro «realm» y deepStrictEqual los da por distintos)
    // el principal genera las tablas del 3x3; el de fondo, el scramble del 3x3 y las precargas que se le pidan
    assert.deepEqual(enWorkers.principal.filter((id) => id !== '3x3'), [], 'Worker principal: solo el 3x3');
    const fondo = reg.workers.find((x) => reg.mensajes.some((m) => m.a === x && m.op === 'scramble' && m.puzzle === '3x3'));
    const pedidosAlFondo = new Set(reg.mensajes.filter((m) => m.puzzle && m.a === fondo).map((m) => m.puzzle));
    for (const id of enWorkers.fondo) assert.ok(id === '3x3' || pedidosAlFondo.has(id), `Worker de fondo: ${id} sin pedírselo`);
    assert.deepEqual(errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    w.close();
  }
});

test('app: la portada no crea ningún contexto WebGL (se comprueba al abrir un puzzle)', async (t) => {
  // sesión «carga más rápida» (e2): saber si hay WebGL cuesta crear un contexto; la portada no lo necesita
  const llamadas = [];
  const ctx = await abrir(t, {
    url: 'https://localhost/', esperarHerramienta: false,
    beforeParse: (win) => {
      const original = win.HTMLCanvasElement.prototype.getContext;
      win.HTMLCanvasElement.prototype.getContext = function (...a) { llamadas.push(a[0]); return original.apply(this, a); };
    },
  });
  if (!ctx) return;
  const { w, doc, errores } = ctx;
  await ctx.hasta(() => doc.querySelector('a.tarjeta-seccion'));
  // el arranque ha terminado cuando el motor sabe dónde calcula (los Workers han respondido o se ha
  // pasado al hilo principal); luego se vacían las microtareas y una vuelta de tareas (sin esperar reloj)
  await ctx.hasta(() => doc.getElementById('modo-calculo').dataset.modo);
  await vaciarMicrotareas();
  await espera(0);
  assert.deepEqual(llamadas, [], 'ningún getContext en la portada');
  w.location.hash = '#/wca/3x3';
  await herramientaLista(ctx, 'wca', '3x3');
  assert.ok(llamadas.includes('webgl'), 'al abrir un puzzle se comprueba si hay WebGL');
  // jsdom no tiene WebGL: todo en 2D y el aviso a la vista
  assert.equal(doc.getElementById('sin-3d').hidden, false);
  assert.deepEqual(errores, []);
  w.close();
});

// Sesión «Tutorials»: el índice no construye puzzles; un tutorial construye solo el suyo; «Ver» reproduce el
// algoritmo; «Abrir en la herramienta» carga el caso; un enlace del modo Aprender (quitado) acaba en el tutorial de su
// puzzle, también al navegar y sin dejar la URL antigua; y cada herramienta enlaza su tutorial o sus consejos.
test('app: Tutorials (índice, tutorial, ver, caso, enlaces antiguos de Aprender y enlaces de las herramientas)', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/tutoriales', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta } = ctx;
  try {
    await hasta(() => doc.querySelectorAll('.tarjeta-tutorial').length > 0);
    assert.equal(doc.querySelectorAll('.tarjeta-tutorial').length, 17, 'diecisiete tarjetas (11 básicos y 6 consejos)');
    assert.deepEqual([...w.cuboSolver.construidos()], [], 'el índice no construye puzzles');
    assert.equal(doc.getElementById('herramienta').hidden, true);
    // tutorial del 3x3
    w.location.hash = '#/tutoriales/3x3';
    await hasta(() => doc.querySelectorAll('.algoritmo').length > 0 && doc.querySelector('.dibujo-giro svg'));
    assert.match(doc.title, /3x3/);
    assert.deepEqual([...w.cuboSolver.construidos()], ['3x3'], 'solo el 3x3');
    // la notación: cada giro con su dibujo, que se amplía al tocarlo y se explica con palabras
    const dibujo = doc.querySelector('.dibujo-giro[data-giro="R"]');
    assert.equal(dibujo.tagName, 'BUTTON');
    assert.equal(dibujo.getAttribute('aria-label'), 'R: la cara derecha, un cuarto de vuelta en sentido horario. Pulsa para ampliarlo.');
    // ampliado, en una hoja encima: su sitio en la página no cambia, y al cerrarla el foco vuelve al dibujo
    const lista = dibujo.closest('.notacion'), antes = lista.innerHTML, hoja = () => doc.querySelector('.giro-ampliado');
    const cierres = {
      boton: () => hoja().querySelector('[data-accion="cerrar"]').click(),
      escape: () => doc.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })),
      fuera: () => hoja().click(),
      dibujo: () => hoja().querySelector('svg').dispatchEvent(new w.MouseEvent('click', { bubbles: true })),
    };
    for (const [como, cerrar] of Object.entries(cierres)) {
      dibujo.click();
      assert.equal(doc.querySelectorAll('.giro-ampliado [role="dialog"][aria-modal="true"]').length, 1, como);
      assert.equal(doc.getElementById('giro-ampliado-titulo').textContent, 'R');
      assert.equal(doc.getElementById('giro-ampliado-texto').textContent, 'La cara derecha, un cuarto de vuelta en sentido horario.');
      assert.equal(hoja().querySelector('.dibujo-ampliado').innerHTML, dibujo.innerHTML);
      assert.equal(doc.activeElement, hoja().querySelector('[data-accion="cerrar"]'), 'el foco entra en la hoja');
      assert.equal(lista.innerHTML, antes, 'las tarjetas no cambian al ampliar');
      cerrar();
      assert.equal(hoja(), null, como);
      assert.equal(doc.activeElement, dibujo, `${como}: el foco vuelve al dibujo`);
      assert.equal(lista.innerHTML, antes);
      assert.equal(doc.documentElement.classList.contains('con-dibujo'), false);
    }
    await hasta(() => [...doc.querySelectorAll('.dibujo-giro')].every((d) => d.querySelector('svg')));
    // el Sune (los primeros algoritmos empiezan en el resuelto: su «caso» es el cubo resuelto)
    const sune = [...doc.querySelectorAll('li.algoritmo')].find((li) => li.querySelector('h4, h5, strong, .nombre')?.textContent.trim() === 'Sune') || [...doc.querySelectorAll('li.algoritmo')].find((li) => li.textContent.includes('Sune'));
    const caja = sune.querySelector('.reproductor-tutorial');
    sune.querySelector('button.ver').click();
    await hasta(() => !caja.hidden && caja.querySelector('svg'));
    caja.querySelector('[data-acc="adelante"]').click();
    assert.match(caja.querySelector('.paso').textContent, /1/);
    // abrir el caso en la herramienta y volver
    const caso = caja.querySelector('.abrir-caso').getAttribute('href');
    w.location.hash = caso;
    await hasta(() => !doc.getElementById('herramienta').hidden && /caso/i.test(doc.getElementById('mensajes').textContent));
    assert.equal(w.cuboSolver.resuelto(), false, 'el editor tiene el caso');
    assert.match(doc.getElementById('enlace-tutorial').getAttribute('href'), /#\/tutoriales\/3x3$/);
    w.history.back();
    await hasta(() => !doc.getElementById('tutoriales').hidden && doc.querySelectorAll('.algoritmo').length > 0);
    // enlaces antiguos del modo Aprender: el tutorial del mismo puzzle (o el índice, si no tiene)
    assert.equal(doc.querySelectorAll('a[href*="aprender="], #sel-metodo, #explicacion').length, 0);
    for (const [vieja, nueva, tarjetas] of [
      ['#/wca/pyraminx?aprender=principiantes&etapa=Centros', '#/tutoriales/pyraminx', false],
      ['#/wca/fto?aprender=principiantes', '#/tutoriales/fto', false],
      ['#/otros/kilominx?aprender=principiantes', '#/tutoriales', true],
      ['#/wca/3x3?aprender=cfop&etapa=OLL', '#/tutoriales/3x3', false],
    ]) {
      w.location.hash = vieja;
      await hasta(() => w.location.hash === nueva && doc.querySelectorAll(tarjetas ? '.tarjeta-tutorial' : '.algoritmo').length > 0);
      assert.equal(w.location.hash, nueva, vieja);
      assert.equal(doc.getElementById('tutoriales').hidden, false, vieja);
      assert.equal(doc.getElementById('herramienta').hidden, true, vieja);
    }
    // los enlaces de cada herramienta
    for (const [hash, destino] of [['#/bandaged', 'bandaged'], ['#/cuboides/3x3x2', 'cuboids'], ['#/shapemods/axis', 'shapemods'], ['#/otros/clover', 'clover'], ['#/wca/pyraminx', 'pyraminx'], ['#/wca/fto', 'fto']]) {
      w.location.hash = hash;
      await hasta(() => !doc.getElementById('enlace-tutorial').hidden && doc.getElementById('enlace-tutorial').getAttribute('href') === `#/tutoriales/${destino}`);
    }
    w.location.hash = '#/otros/kilominx';
    await hasta(() => doc.getElementById('enlace-tutorial').hidden);
    // los consejos de los vendados enlazan la herramienta
    w.location.hash = '#/tutoriales/bandaged';
    await hasta(() => doc.querySelector('.abrir-herramienta') && doc.querySelectorAll('.algoritmo').length === 13);
    assert.equal(doc.querySelector('.abrir-herramienta').getAttribute('href'), '#/bandaged');
    assert.deepEqual(ctx.errores, []);
  } finally { w.close(); }
});

// Sesión «conmutadores de vendados»: cada ejemplo de los consejos de los vendados se ve con sus bloques dibujados
// unidos (los polígonos del 3x3 con esos bloques, no los del 3x3 normal) y su «Abrir en la herramienta» abre Bandaged
// Cubes con esos bloques y el caso en el editor (un estado legal, sin resolver); y se vuelve a los consejos.
test('app: consejos de vendados (bloques en el reproductor y cada ejemplo en Bandaged Cubes)', async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/tutoriales/bandaged', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta } = ctx;
  const { CONSEJOS_VENDADOS } = await import('../src/tutoriales/consejos.js');
  const { claveBloqueos } = await import('../src/core/bloqueos.js');
  const p3 = await cargarPuzzle('3x3');
  const ejemplos = CONSEJOS_VENDADOS.partes.flatMap((x) => x.etapas).flatMap((et) => et.algoritmos || []);
  /** @param {string} svg */
  const puntos = (svg) => [...svg.matchAll(/points="([^"]+)"/g)].map((m) => m[1]).sort().join('|');
  try {
    await hasta(() => doc.querySelectorAll('.algoritmo').length === ejemplos.length);
    for (const [k, a] of ejemplos.entries()) {
      const li = doc.querySelectorAll('li.algoritmo')[k];
      assert.equal(li.querySelector('h4').textContent, a.nombre);
      const caja = li.querySelector('.reproductor-tutorial');
      if (li.querySelector('button.ver').getAttribute('aria-expanded') !== 'true') li.querySelector('button.ver').click();
      await hasta(() => !caja.hidden && caja.querySelector('svg') && caja.querySelector('.abrir-caso'));
      // el dibujo: el del 3x3 con esos bloques (el estado que se ve: el caso, o el resuelto)
      const movs = p3.parsear(a.alg);
      const e0 = a.inicio === 'resuelto' ? p3.estadoResuelto() : p3.aplicarSecuencia(p3.estadoResuelto(), p3.invertir(movs));
      const v = crear3x3Vendado(a.efecto.bloques);
      const svg = caja.querySelector('.vista-reproductor').innerHTML;
      assert.equal(puntos(svg), puntos(v.renderizar(e0)), `${a.nombre}: los bloques, unidos`);
      assert.notEqual(puntos(svg), puntos(p3.renderizar(e0)), `${a.nombre}: no es el dibujo del 3x3 sin bloques`);
      // a la herramienta y vuelta
      const href = caja.querySelector('.abrir-caso').getAttribute('href');
      assert.match(href, /^#\/bandaged\?bloqueos=/);
      w.location.hash = href;
      await hasta(() => !doc.getElementById('herramienta').hidden && w.cuboSolver.estado().seccion === 'bandaged'
        && w.cuboSolver.estado().bloqueos === a.efecto.bloques.length
        && (a.inicio === 'resuelto' || /caso/i.test(doc.getElementById('mensajes').textContent)));
      assert.equal(doc.querySelector('.mensaje.error'), null, `${a.nombre}: ${doc.getElementById('mensajes').textContent}`);
      assert.equal(claveBloqueos(new URLSearchParams(w.location.hash.split('?')[1]).get('bloqueos').split('-').map((g) => g.split('.'))), claveBloqueos(a.efecto.bloques));
      if (a.inicio !== 'resuelto') {
        assert.equal(w.cuboSolver.resuelto(), false, `${a.nombre}: el editor tiene el caso`);
        assert.deepEqual([...w.cuboSolver.editor()], [...e0], `${a.nombre}: el caso del reproductor`);
      }
      w.history.back();
      await hasta(() => !doc.getElementById('tutoriales').hidden && doc.querySelectorAll('.algoritmo').length === ejemplos.length);
    }
    assert.deepEqual(ctx.errores, []);
  } finally { w.close(); }
});

// Sesión «botones de las secciones y nombres en español»: cada ruta de antes (#/cuboids, #/others, #/tutorials, con
// subrutas y parámetros) acaba en la nueva, con la sección, el puzzle y lo que pidan sus parámetros (el caso en el
// editor); los botones de la portada son todos iguales (el de WCA Puzzles); y el texto visible de cada sección, sin
// «vendado» ni los nombres en inglés.
test('app: las rutas antiguas redirigen a las nuevas (sin y con parámetros) y los nombres en español', { timeout: 600000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/', esperarHerramienta: false });
  if (!ctx) return;
  const { w, doc, hasta } = ctx;
  const PROHIBIDO = /vendad[oa]s?|\bTutorials\b|\bCuboids\b|\bOthers\b/i;
  try {
    // botones de la portada: todos con las mismas clases que el de WCA Puzzles
    const botones = [...doc.querySelectorAll('#portada a.tarjeta-seccion')];
    assert.equal(botones.length, 7); // (+ Siamese Cubes)
    assert.ok(botones.every((a) => a.className === botones[0].className), botones.map((a) => a.className).join(' | '));
    assert.doesNotMatch(botones[0].className, /underline/);
    assert.doesNotMatch(doc.getElementById('portada').textContent, PROHIBIDO);
    const casos = [
      ['#/cuboids', /^#\/cuboides\/[\w-]+$/, 'cuboids', null],
      ['#/cuboids/3x3x2', /^#\/cuboides\/3x3x2$/, 'cuboids', '3x3x2'],
      ['#/others', /^#\/otros\/clover$/, 'others', 'clover'],
      ['#/others/clover', /^#\/otros\/clover$/, 'others', 'clover'],
      ['#/tutorials', /^#\/tutoriales$/, 'tutorials', null],
      ['#/tutorials/3x3', /^#\/tutoriales\/3x3$/, 'tutorials', null],
      ['#/tutorials/bandaged', /^#\/tutoriales\/bandaged$/, 'tutorials', null],
    ];
    for (const [vieja, nueva, seccion, puzzle] of casos) {
      w.location.hash = '#/';
      await hasta(() => w.cuboSolver.estado().seccion === 'portada');
      w.location.hash = vieja;
      await hasta(() => nueva.test(w.location.hash) && w.cuboSolver.estado().seccion === seccion && (!puzzle || w.cuboSolver.estado().puzzle === puzzle));
      if (seccion === 'tutorials') {
        await hasta(() => doc.getElementById('t-tutoriales'));
        assert.match(doc.title, /Tutoriales/);
        assert.doesNotMatch(doc.getElementById('tutoriales').textContent + doc.title, PROHIBIDO, vieja);
      } else {
        assert.equal(doc.getElementById('t-seccion').textContent, seccion === 'cuboids' ? 'Cuboides' : 'Otros');
        assert.doesNotMatch(doc.getElementById('herramienta').textContent + doc.title, PROHIBIDO, vieja);
      }
    }
    // con parámetros: el caso llega al editor de la sección nueva
    w.location.hash = '#/';
    await hasta(() => w.cuboSolver.estado().seccion === 'portada');
    w.location.hash = '#/cuboids/3x3x2?caso=' + encodeURIComponent('R2 U2 R2');
    await hasta(() => /^#\/cuboides\/3x3x2$/.test(w.location.hash) && /caso/i.test(doc.getElementById('mensajes').textContent));
    assert.equal(w.cuboSolver.resuelto(), false, 'el caso está en el editor');
    assert.match(doc.getElementById('etiqueta-seccion').textContent, /^Cuboides · /);
    // y en un tutorial: su enlace a la herramienta ya es la ruta nueva
    w.location.hash = '#/tutorials/cuboids';
    await hasta(() => /^#\/tutoriales\/cuboids$/.test(w.location.hash) && doc.querySelector('#tutoriales .abrir-herramienta'));
    assert.equal(doc.querySelector('#tutoriales .abrir-herramienta').getAttribute('href'), '#/cuboides');
    // Bandaged Cubes: los textos de la herramienta y de sus consejos, con «bandaged»
    w.location.hash = '#/bandaged';
    await hasta(() => w.cuboSolver.estado().seccion === 'bandaged' && doc.getElementById('scramble').textContent.length > 0);
    assert.doesNotMatch(doc.getElementById('herramienta').textContent, PROHIBIDO);
    assert.match(doc.getElementById('herramienta').textContent, /cubo bandaged/);
    assert.deepEqual(ctx.errores, []);
  } finally { w.close(); }
});

// Sesión «conmutadores y conjugados para tu 3x3 bandaged»: «Con tu cubo» en los consejos de los bandaged. Desde Bandaged
// Cubes (bloques por enlace) se llega con el enlace de la herramienta; los algoritmos salen del Worker de los vendados;
// «Cancelar» lo mata y lo deja libre (otra búsqueda va a un Worker nuevo); el 5x5 de TheMaoiSha se abre con su crédito.
test('app: Con tu cubo: algoritmos para los bloques del enlace, cancelar y el 5x5 de TheMaoiSha', { timeout: 900000 }, async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0 };
  const ctx = await abrir(t, { url: 'https://localhost/#/bandaged?bloqueos=DBL.DFL.DL', esperarHerramienta: false, beforeParse: (win) => instalarWorker(win, reg) });
  if (!ctx) return;
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  try {
    await hasta(() => !ver('enlace-algoritmos').hidden, 120000);
    assert.equal(ver('enlace-algoritmos').getAttribute('href'), '#/tutoriales/bandaged?bloqueos=DBL.DFL.DL');
    w.location.hash = ver('enlace-algoritmos').getAttribute('href');
    await hasta(() => doc.querySelectorAll('#con-tu-cubo .ctc-tipo').length === 6, 300000);
    assert.equal(doc.getElementById('ctc-config').value, 'url');
    assert.ok(reg.peticiones.includes('algoritmos'));
    const tipo = (id) => doc.querySelector(`#con-tu-cubo .ctc-tipo[data-tipo="${id}"]`);
    assert.equal(tipo('esquinas3').dataset.estado, 'imposible');
    assert.match(tipo('esquinas3').textContent, /120 maneras/);
    assert.ok(tipo('aristas3').querySelectorAll('li.algoritmo').length > 0);
    const giros = [...doc.querySelectorAll('#con-tu-cubo .ctc-giro')].map((g) => g.dataset.cara + (g.dataset.libre === '1' ? '+' : '-')).join(' ');
    assert.equal(giros, 'U+ R+ F- D+ L+ B-');
    // «Ver en el puzzle»: el reproductor con los bloques
    const li = tipo('aristas3').querySelector('li.algoritmo');
    li.querySelector('button.ver').click();
    await hasta(() => li.querySelector('.vista-reproductor svg'), 60000);
    const probar = li.querySelector('a.probar').getAttribute('href');
    assert.match(probar, /^#\/bandaged\?bloqueos=DBL\.DFL\.DL&caso=/);
    // cancelar a mitad: el Worker de los vendados muere sin responder y la página lo dice; buscar otra vez funciona
    const select = doc.getElementById('ctc-config');
    select.value = 'ej:pareja';
    select.dispatchEvent(new w.Event('change'));
    await hasta(() => !doc.querySelector('#con-tu-cubo .ctc-cancelar').hidden && w.__peticionesPendientes() > 0, 60000);
    const antes = reg.workers.length;
    const suyo = reg.workers[antes - 1];
    doc.querySelector('#con-tu-cubo .ctc-cancelar').click();
    assert.equal(suyo.pendientes.size, 0);
    await new Promise((r) => { if (suyo.w.threadId === -1) r(); else suyo.w.once('exit', r); });
    assert.ok(!reg.workers.filter((x) => x.w.threadId !== -1).some((x) => x === suyo), 'el Worker de la búsqueda ya no está');
    assert.match(doc.querySelector('#con-tu-cubo .ctc-texto').textContent, /cancelada/);
    doc.querySelector('#con-tu-cubo .ctc-buscar').click();
    await hasta(() => doc.querySelectorAll('#con-tu-cubo .ctc-tipo').length === 6, 300000);
    assert.equal(reg.workers.length, antes + 1, 'la búsqueda nueva va a un Worker nuevo');
    assert.ok(tipo('esquinas3').querySelectorAll('li.algoritmo').length > 0, 'con la pareja hay 3-ciclos de esquinas');
    // «Probar en la herramienta»: Bandaged Cubes con la barra y el caso en el editor
    w.location.hash = probar;
    await hasta(() => w.cuboSolver.estado().seccion === 'bandaged' && ver('bloq-resumen').textContent === '1 bloque', 120000);
    // el 5x5 de TheMaoiSha desde los ejemplos, con su crédito
    w.location.hash = '#/bandaged?puzzle=5x5';
    await hasta(() => doc.querySelector('#bloq-config option[value="ej:maoisha"]'), 120000);
    const sel = ver('bloq-config');
    sel.value = 'ej:maoisha';
    sel.dispatchEvent(new w.Event('change'));
    await hasta(() => ver('bloq-resumen').textContent === '14 bloques' && !ver('bloq-credito').hidden, 120000);
    assert.match(ver('bloq-credito').textContent, /TheMaoiSha/);
    assert.equal(ver('bloq-credito').querySelector('a').getAttribute('href'), 'https://youtu.be/p8F3ApBOzqE');
    assert.equal(ver('enlace-algoritmos').hidden, true, 'el buscador es solo del 3x3');
    assert.deepEqual(errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    w.close();
  }
});

// ---------- Repaso general, parte 2 (23/12/2026): el editor mientras se resuelve o se editan los bloques ----------
/** Worker simulado que responde «R U → U' R'» al resolver cuando el test lo pide (ctl.responder()). */
async function abrirConBusqueda(t, url = 'https://localhost/#/wca', { atender = null } = {}) {
  const ctl = { workers: 0, mensajes: [], retraso: {}, espera: [] };
  ctl.responder = () => { const f = ctl.espera.shift(); assert.ok(f, 'hay una búsqueda sin responder'); f(); };
  ctl.busquedas = () => ctl.mensajes.filter((m) => m.op === 'resolver').length;
  const ctx = await abrir(t, { url, beforeParse: (win) => {
    workerControlado(win, ctl);
    const original = win.Worker.prototype.postMessage;
    win.Worker.prototype.postMessage = function (m) {
      if (atender && m.bloqueos && m.op !== 'resolver') { // (con bloques, lo demás lo hace el servicio de verdad)
        ctl.mensajes.push(m);
        Promise.resolve(atender(m)).then((resultado) => this.onmessage({ data: { id: m.id, ok: true, resultado } }));
        return undefined;
      }
      if (m.op !== 'resolver') return original.call(this, m);
      ctl.mensajes.push(m);
      ctl.espera.push(() => this.onmessage({ data: { id: m.id, ok: true, resultado: { ok: true, movimientos: ["U'", "R'"], errores: [], ms: 1 } } }));
    };
  } });
  t.after(() => ctx.w.close()); // también si el test falla: si no, el proceso no acaba
  return { ...ctx, ctl, ver: (id) => ctx.doc.getElementById(id) };
}

test('app: el editor no cambia mientras se busca, y la solución es siempre la del estado que se ve', async (t) => {
  const { w, doc, hasta, errores, ctl, ver } = await abrirConBusqueda(t);
  ver('cargar').click();
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 1);
  for (const id of ['resetear', 'cargar', 'resolver', 'colocar-piezas']) assert.equal(ver(id).disabled, true, id);
  // un scramble nuevo durante la búsqueda no enciende «Cargar»
  ver('nuevo').click();
  await hasta(() => !generando(doc));
  assert.equal(ver('cargar').disabled, true);
  ver('resetear').click();
  ctl.responder();
  await hasta(() => !ver('solucion').hidden);
  ver('r-fin').click();
  assert.match(ver('paso').textContent, /Resuelto/);
  assert.equal(w.cuboSolver.resuelto(), true, 'la solución resuelve el estado del editor');
  for (const id of ['resetear', 'cargar', 'resolver', 'colocar-piezas']) assert.equal(ver(id).disabled, false, id);
  // un enlace ?caso=… al mismo puzzle durante la búsqueda: manda el caso, y la respuesta vieja se descarta
  ver('cargar').click();
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 2);
  w.location.hash = '#/wca/3x3?caso=F';
  await hasta(() => /Caso del tutorial/.test(ver('mensajes').textContent));
  const caso = JSON.stringify(w.cuboSolver.editor());
  ctl.responder();
  await espera(60);
  assert.equal(ver('solucion').hidden, true);
  assert.equal(JSON.stringify(w.cuboSolver.editor()), caso);
  assert.equal(ver('resolver').disabled, false);
  assert.deepEqual(errores, []);
});

test('app: al volver a un puzzle que se dejó resolviendo se puede usar y resolver otra vez', async (t) => {
  const { w, doc, hasta, errores, ctl, ver } = await abrirConBusqueda(t);
  ver('cargar').click();
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 1);
  chipDe(doc, 'Skewb').click();
  await hasta(() => w.cuboSolver.estado().puzzle === 'skewb' && !generando(doc));
  chipDe(doc, '3x3').click();
  await hasta(() => w.cuboSolver.estado().puzzle === '3x3' && !generando(doc));
  assert.equal(ver('colocar-piezas').disabled, false);
  ver('cargar').click();
  ver('resolver').click();
  await espera(60);
  assert.doesNotMatch(ver('mensajes').textContent, /Ya se está calculando/);
  // llega la respuesta abandonada: no se muestra; la nueva, sí
  ctl.responder();
  await espera(60);
  assert.equal(ver('solucion').hidden, true);
  await hasta(() => ctl.busquedas() === 2);
  ctl.responder();
  await hasta(() => !ver('solucion').hidden);
  ver('r-fin').click();
  assert.equal(w.cuboSolver.resuelto(), true);
  assert.deepEqual(errores, []);
});

test('app: el estado del editor no se pierde al ir al tutorial y volver, al cambiar de puzzle ni al pulsar el chip del mismo', async (t) => {
  const { w, doc, hasta, errores, ctl, ver } = await abrirConBusqueda(t);
  const editor = () => JSON.stringify(w.cuboSolver.editor());
  const ir = async (hash, puzzle) => { w.location.hash = hash; await hasta(() => w.cuboSolver.estado().puzzle === puzzle && doc.getElementById('app').dataset.seccion === hash.slice(2).split('/')[0] && !generando(doc)); };
  const guardadoEnNavegador = () => JSON.stringify(Object.entries(w.localStorage).filter(([k]) => k !== 'cubo-solver:puzzle').sort());
  const antesDeTodo = guardadoEnNavegador();
  // pintar una pegatina
  doc.querySelectorAll('#paleta .color')[1].click();
  doc.querySelector('#vista-editor .pegatina').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(w.cuboSolver.resuelto(), false);
  const pintado = editor(), scramble = ver('scramble').textContent;
  const igual = (que) => {
    assert.equal(editor(), pintado, que);
    assert.equal(ver('deshacer').disabled, false, que + ': se puede deshacer');
    assert.equal(ver('scramble').textContent, scramble, que + ': el scramble que había');
  };
  chipDe(doc, '3x3').click();
  await espera(60);
  igual('el chip del mismo puzzle');
  // por el enlace al tutorial y con «atrás»
  ver('enlace-tutorial').click();
  await hasta(() => !ver('tutoriales').hidden);
  w.history.back();
  await hasta(() => !ver('herramienta').hidden && !generando(doc));
  igual('volver del tutorial');
  // Ctrl+Z donde no se ve el editor no lo deshace a ciegas; en la herramienta, sí
  const ctrlZ = () => doc.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true }));
  for (const [hash, id] of [['#/', 'portada'], ['#/tutoriales/3x3', 'tutoriales']]) {
    w.location.hash = hash;
    await hasta(() => !ver(id).hidden);
    ctrlZ();
    await ir('#/wca/3x3', '3x3');
    igual('Ctrl+Z en ' + hash);
  }
  ctrlZ();
  assert.equal(w.cuboSolver.resuelto(), true, 'Ctrl+Z en la herramienta');
  doc.querySelectorAll('#paleta .color')[1].click();
  doc.querySelector('#vista-editor .pegatina').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  igual('pintado otra vez');
  // otro puzzle empieza resuelto, y cada uno conserva lo suyo; tampoco se mezcla con el 3x3 de Bandaged Cubes
  chipDe(doc, 'Skewb').click();
  await hasta(() => w.cuboSolver.estado().puzzle === 'skewb' && !generando(doc));
  assert.equal(w.cuboSolver.resuelto(), true);
  assert.equal(ver('deshacer').disabled, true);
  await ir('#/bandaged', '3x3');
  assert.equal(w.cuboSolver.resuelto(), true, 'el 3x3 de Bandaged Cubes es otro');
  await ir('#/wca/3x3', '3x3');
  igual('volver de otro puzzle');
  // un enlace con estado manda; «Deshacer» devuelve lo de antes
  w.location.hash = '#/';
  await hasta(() => !ver('portada').hidden);
  w.location.hash = '#/wca/3x3?caso=F';
  await hasta(() => /Caso del tutorial/.test(ver('mensajes').textContent));
  assert.notEqual(editor(), pintado);
  const p = porNombre('3x3');
  assert.equal(editor(), JSON.stringify(p.aplicarMovimiento(p.estadoResuelto(), 'F')));
  ver('deshacer').click();
  igual('deshacer tras el enlace');
  ver('deshacer').click();
  assert.equal(w.cuboSolver.resuelto(), true);
  // con una solución a medias: se vuelve al mismo paso, y el scramble cargado sigue siendo el que se ve
  ver('cargar').click();
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 1);
  ctl.responder();
  await hasta(() => !ver('solucion').hidden);
  ver('r-adelante').click();
  const paso = ver('paso').textContent, aMedias = editor();
  await ir('#/wca/skewb', 'skewb');
  assert.equal(ver('solucion').hidden, true);
  await ir('#/wca/3x3', '3x3');
  assert.equal(ver('solucion').hidden, false);
  assert.equal(ver('paso').textContent, paso);
  assert.equal(editor(), aMedias);
  ver('r-fin').click();
  assert.equal(w.cuboSolver.resuelto(), true);
  // un scramble nuevo sustituye al cargado, como siempre
  ver('nuevo').click();
  await hasta(() => !generando(doc));
  assert.equal(ver('solucion').hidden, true);
  // nada nuevo en el navegador
  assert.equal(guardadoEnNavegador(), antesDeTodo);
  assert.deepEqual(errores, []);
});

test('app: al volver a un cubo bandaged, su scramble cargado se sigue resolviendo con la secuencia (no se valida como uno cualquiera)', async (t) => {
  const url = '#/bandaged?bloqueos=UFR.UF';
  const { w, doc, hasta, errores, ctl, ver } = await abrirConBusqueda(t, 'https://localhost/' + url, { atender });
  const enBandaged = () => doc.getElementById('app').dataset.seccion === 'bandaged' && !generando(doc);
  await hasta(enBandaged);
  const secuencia = ver('scramble').textContent.trim().split(/\s+/);
  ver('cargar').click();
  const cargado = JSON.stringify(w.cuboSolver.editor());
  w.location.hash = '#/wca/skewb';
  await hasta(() => w.cuboSolver.estado().puzzle === 'skewb' && !generando(doc));
  w.location.hash = url;
  await hasta(() => w.cuboSolver.estado().puzzle === '3x3' && enBandaged());
  assert.equal(JSON.stringify(w.cuboSolver.editor()), cargado);
  ver('resolver').click();
  await hasta(() => ctl.mensajes.some((m) => m.op === 'validar'));
  assert.deepEqual([...(ctl.mensajes.find((m) => m.op === 'validar').opciones?.secuencia || [])], secuencia);
  assert.deepEqual(errores, []);
});

test('app: mientras se editan los bloques no se resuelve ni se cambia el estado que no se ve', async (t) => {
  const { w, doc, hasta, errores, ctl, ver } = await abrirConBusqueda(t, 'https://localhost/#/bandaged');
  const botones = (apagados) => { for (const id of ['resetear', 'cargar', 'resolver', 'deshacer']) assert.equal(ver(id).disabled, apagados, id); };
  ver('cargar').click();
  botones(false);
  const antes = JSON.stringify(w.cuboSolver.editor());
  ver('bloq-nuevo').click();
  botones(true);
  ver('nuevo').click(); // tampoco con un scramble nuevo
  await hasta(() => !generando(doc));
  botones(true);
  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
  assert.equal(JSON.stringify(w.cuboSolver.editor()), antes, 'Ctrl+Z no deshace lo que no se ve');
  // al terminar (sin bloques: el 3x3 de siempre) se puede volver a resolver
  ver('bloq-aplicar').click();
  await hasta(() => !ver('resolver').disabled && !generando(doc));
  // empezar a editar durante una búsqueda: su respuesta ya no se muestra
  ver('cargar').click();
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 1);
  ver('bloq-nuevo').click();
  ctl.responder();
  await espera(60);
  assert.equal(ver('solucion').hidden, true);
  assert.deepEqual(errores, []);
});

test('app: al editar bloques tras cambiar de tamaño se dibuja el cubo de ese tamaño', async (t) => {
  const { w, doc, hasta, errores } = await abrirConBusqueda(t, 'https://localhost/#/bandaged');
  for (const [url, n] of [['3x3', 54], ['4x4', 96], ['5x5', 150], ['3x3', 54]]) {
    doc.querySelector(`#selector [data-vendado="${url}"]`).click();
    await hasta(() => doc.querySelectorAll('#vista-editor [data-i]').length === n);
    doc.getElementById('bloq-nuevo').click();
    assert.equal(doc.querySelectorAll('#vista-editor [data-i]').length, n, url);
  }
  assert.deepEqual(errores, []);
});

test('app: enlaces con un % suelto y bloques estropeados en el navegador: la app arranca igual', async (t) => {
  // (sin Worker cuando hay bloques: el simulado no sabe analizarlos)
  const conGuardado = (datos, simulado = true) => (win) => { if (simulado) workerControlado(win, { workers: 0, mensajes: [], retraso: {} }); for (const [k, v] of Object.entries(datos)) win.localStorage.setItem(k, v); };
  for (const [url, datos, puzzle] of [
    ['#/wca/%', {}, '3x3'],
    ['#/bandaged?bloqueos=%25', {}, '3x3'],
    ['#bloqueos=%', {}, '3x3'],
    ...['{}', '"x"', '[1]', '[[1]]', 'null'].map((v) => ['#/wca', { 'cubo-solver:bloqueos': v }, '3x3']),
    ...['{}', '[null]', '[{"nombre":"x"}]'].map((v) => ['#/bandaged', { 'cubo-solver:bloqueos-guardados': v }, '3x3']),
  ]) {
    const { w, hasta, errores } = await abrir(t, { url: 'https://localhost/' + url, esperarHerramienta: false, beforeParse: conGuardado(datos, !url.includes('bloqueos=')) });
    t.after(() => w.close());
    await espera(60);
    assert.deepEqual(errores, [], url + JSON.stringify(datos));
    await hasta(() => w.cuboSolver.estado().puzzle === puzzle, 2000);
  }
  // las guardadas que sí se entienden se conservan
  const { w, doc, hasta } = await abrir(t, { url: 'https://localhost/#/bandaged', beforeParse: conGuardado({ 'cubo-solver:bloqueos-guardados': '[null,{"nombre":"Mía","bloques":[["UFR","UF"]]}]' }) });
  t.after(() => w.close());
  await hasta(() => [...doc.querySelectorAll('#bloq-config option')].some((o) => o.textContent === 'Mía'));
  const tut = await abrir(t, { url: 'https://localhost/#/tutoriales/bandaged?bloqueos=%25', esperarHerramienta: false });
  t.after(() => tut.w.close());
  await tut.hasta(() => tut.doc.getElementById('ctc-config'), 5000);
  assert.deepEqual(tut.errores, []);
});

test('app: Time Machine: rellenar diales con la herramienta puesta, corregir un sector, girar un dial a mano y colocar sectores seguidos', { timeout: 600000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/otros/time-machine' });
  const { w, doc, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  assert.equal(w.cuboSolver.estado().puzzle, 'time-machine');
  assert.match(ver('nota-puzzle').textContent, /Li Chung Man \(SmaZ\)/);
  const color = (k) => ver('paleta').children[k], herramienta = () => ver('paleta').querySelector('[data-herramienta="dial"]');
  const tocar = (i) => ver('vista-editor').querySelector(`[data-i="${i}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const puesta = () => herramienta().getAttribute('aria-checked') === 'true';
  // la herramienta sigue puesta al elegir color: dos toques por dial
  herramienta().click();
  for (let f = 0; f < 6; f++) { color(5 - f).click(); assert.ok(puesta()); tocar(24 + 12 * f + 3); }
  assert.deepEqual([...w.cuboSolver.editor()].slice(24), Array.from({ length: 72 }, (_, i) => 5 - Math.floor(i / 12)));
  // tocarla otra vez vuelve a pintar de uno en uno, con el último color
  herramienta().click();
  assert.equal(puesta(), false);
  assert.equal(color(0).getAttribute('aria-checked'), 'true');
  tocar(30);
  assert.equal(w.cuboSolver.editor()[30], 0);
  assert.equal(w.cuboSolver.editor()[31], 5);
  // girar un dial a mano lo corre un sector
  assert.equal(ver('giros-capas').children.length, 12);
  ver('giros-capas').querySelector('[data-capa="Dial u"]').click();
  [...ver('giros-angulos').children].find((b) => b.dataset.giro === 'u').click();
  assert.equal(w.cuboSolver.editor()[31], 0);
  // colocar piezas: el color sigue elegido para el sector siguiente
  ver('colocar-piezas').click();
  const c = w.cuboSolver.colocar(), g = c.modelo.grupos.find((x) => x.piezas.length === 12).id;
  c.elegirGrupo(g);
  for (const i of [30, 31, 50]) c.tocar(i);
  assert.equal(c.sesion.restantes(g), 9);
  ver('colocar-cancelar').click();
  assert.deepEqual(errores, []);
});

test('app: Skewb 2x2: nota, notación, girar a mano una cara y una esquina, una cara ampliada y colocar triángulos seguidos', { timeout: 600000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/otros/skewb-2x2' });
  const { w, doc, errores } = ctx;
  const ver = (id) => doc.getElementById(id), p = await cargarPuzzle('skewb-2x2');
  assert.equal(w.cuboSolver.estado().puzzle, 'skewb-2x2');
  assert.match(ver('nota-puzzle').textContent, /Yaroslavskiy.*LimCube/);
  assert.ok(doc.querySelector('a[href="#/tutoriales/skewb-2x2"]'));
  // girar a mano: 6 caras y 8 esquinas
  assert.equal(ver('giros-capas').children.length, 14);
  let e = p.estadoResuelto();
  ver('resetear').click();
  for (const [capa, giro] of [['Cara R', 'R'], ['URF', "URF'"], ['DLF', 'DLF']]) {
    ver('giros-capas').querySelector(`[data-capa="${capa}"]`).click();
    [...ver('giros-angulos').children].find((b) => b.dataset.giro === giro).click();
    e = p.aplicarMovimiento(e, giro);
    assert.deepEqual([...w.cuboSolver.editor()], e, giro);
  }
  // una cara sola: sus 8 triángulos
  ver('vistas-editor').querySelector('[data-vista="F"]').click();
  assert.equal(ver('vista-editor').querySelectorAll('[data-i]').length, 8);
  // colocar piezas: el color sigue elegido para el triángulo siguiente
  ver('colocar-piezas').click();
  const c = w.cuboSolver.colocar(), g = c.modelo.grupos.find((x) => x.piezas.length === 4).id;
  c.elegirGrupo(g);
  for (const i of [24, 25, 34]) c.tocar(i);
  assert.equal(c.sesion.restantes(g), 1);
  ver('colocar-cancelar').click();
  assert.deepEqual(errores, []);
});

test('app: Puppet Cube V2: en el selector, la portada y Tutoriales; sentidos bloqueados con su motivo, empezar solo con las esquinas, la parada entre las dos fases, corregir lo arrastrado y preguntas hasta resolverlo', { timeout: 3600000 }, async (t) => {
  const ctx = await abrir(t, { url: 'https://localhost/#/shapemods/puppet-v2' });
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id), p = await cargarPuzzle('puppet-v2');
  assert.equal(w.cuboSolver.estado().puzzle, 'puppet-v2');
  // en el selector, en la portada y como puzzle recordado de la sección; sin aviso de pruebas, y con el de sujetar la capa del medio
  assert.equal(chipDe(doc, 'Puppet Cube V2').getAttribute('aria-pressed'), 'true');
  assert.ok([...doc.querySelectorAll('#secciones-disponibles article[data-seccion="shapemods"] ul li')].some((x) => x.textContent === 'Puppet Cube V2'));
  assert.equal(w.localStorage.getItem('cubo-solver:puzzle:shapemods'), 'puppet-v2');
  assert.match(ver('nota-puzzle').textContent, /MoYu/);
  assert.doesNotMatch(ver('herramienta').textContent, /en pruebas|publicado/i);
  assert.match(ver('desc-solver').textContent, /sujeta la capa del medio/);
  assert.ok(doc.querySelector('#herramienta a[href="#/tutoriales/puppet-v2"]'));
  // girar a mano: tras U, R solo en horario; el otro sentido dice qué choca y no gira
  const boton = (capa, giro) => { ver('giros-capas').querySelector(`[data-capa="${capa}"]`).click(); return [...ver('giros-angulos').children].find((b) => b.dataset.giro === giro); };
  const editor = () => [...w.cuboSolver.editor()];
  ver('resetear').click();
  boton('U', 'U').click();
  const u = editor();
  assert.deepEqual(u, p.aplicarMovimiento(p.estadoResuelto(), 'U'));
  boton('R', "R'").click();
  assert.match(ver('giros-texto').textContent, /R no puede dar un cuarto en sentido antihorario: .* choca con /);
  assert.deepEqual(editor(), u);
  boton('R', 'R2').click();
  assert.deepEqual(editor(), p.aplicarMovimiento(u, 'R2'));
  // colocar piezas, con un cubo mezclado en la mano: las esquinas y los colores que se ven
  const { tapadas } = await import('../src/puzzles/puppet-geo.js');
  let real = p.aplicarSecuencia(p.estadoResuelto(), ["L'", 'D', 'M', 'E']);
  ver('colocar-piezas').click();
  const c = w.cuboSolver.colocar();
  assert.ok(c.guiado);
  for (let k = 0; k < 7; k++) {
    const s = c.seleccion(), suyos = c.modelo.pegatinasHueco(s.h).map((i) => real[i]);
    const g = c.modelo.grupos.findIndex((x) => [...x.colores].sort().join() === suyos.slice().sort().join());
    doc.querySelector(`#colocar-contexto button[data-grupo="${g}"]`).click();
    for (let v = 0; v < 3 && c.modelo.pegatinasHueco(s.h).some((i) => c.sesion.estado()[i] !== real[i]); v++) ver('colocar-girar').click();
    if (!ver('colocar-otra').disabled) ver('colocar-otra').click();
  }
  // con las esquinas basta: no pide ningún color, aunque deja ponerlos
  assert.equal(c.seleccion(), null);
  assert.ok(ver('colocar-mas'));
  assert.match(ver('colocar-ayuda').textContent, /Con las esquinas basta/);
  await hasta(() => !ver('colocar-aplicar').disabled); // (lo valida el Worker)
  ver('colocar-aplicar').click();
  ver('resolver').click();
  const movimientos = () => [...doc.querySelectorAll('#movs li')].map((x) => x.textContent);
  const lista = () => hasta(() => !ver('resolver').disabled && !ver('solucion').hidden, 600000);
  await lista();
  // fase 1: solo giros de cara, y se para con el cubo formado
  assert.match(ver('mensajes').textContent, /Fase 1 de 2.*sujeta la capa del medio/);
  assert.ok(movimientos().length && !movimientos().some((m) => /^[MES]/.test(m)));
  real = p.aplicarSecuencia(real, movimientos());
  assert.equal(p.puppet.distancia(real), 0);
  ver('r-fin').click();
  assert.match(ver('mensajes').textContent, /Ya tienes el cubo\. Ahora di/);
  assert.match(ver('paso').textContent, /Cubo formado/);
  assert.equal(ver('parada-si'), null);
  ver('parada-no').click();
  // las esquinas ya están; pide los colores que se ven y, al aplicar, sigue solo
  const decirColores = (d) => {
    for (let k = 0; k < 40; k++) {
      const s = d.seleccion();
      if (!s || s.tipo !== 'pegatina') return k;
      assert.ok(!tapadas(real).has(s.i), 'solo pide lo que se ve');
      doc.querySelector(`#colocar-contexto button[data-color="${real[s.i]}"]`).click();
    }
    return -1;
  };
  const d = w.cuboSolver.colocar();
  assert.ok(decirColores(d) > 8);
  assert.ok(d.guiado.analisis().posibles > 1);
  await hasta(() => !ver('colocar-aplicar').disabled);
  ver('colocar-aplicar').click();
  for (let k = 0; ; k++) {
    assert.ok(k < 15);
    await hasta(() => !ver('resolver').disabled && (doc.querySelector('#mensajes .pregunta:not([data-vieja])') || !ver('solucion').hidden), 600000);
    assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, ver('mensajes').textContent);
    const q = doc.querySelector('#mensajes .pregunta:not([data-vieja])');
    if (q) assert.equal(ver('barra-solucion').nextElementSibling, ver('mensajes'), 'la pregunta sale bajo el dibujo');
    const movs = ver('solucion').hidden ? [] : [...doc.querySelectorAll('#movs li')].map((x) => x.textContent);
    real = p.aplicarSecuencia(real, movs);
    if (!q) break;
    // el color de verdad de la pegatina por la que pregunta (la dice con palabras)
    const texto = ver('mensajes').textContent, cara = /por la cara ([URFDLB])|de la cara ([URFDLB])/.exec(texto), letras = /arista ([URFDLB]{2})/.exec(texto);
    const { ARISTAS, CENTROS } = await import('../src/puzzles/puppet-geo.js'), f = 'URFDLB'.indexOf(cara[1] || cara[2]);
    const i = letras ? ARISTAS.find((a) => a.map((x) => 'URFDLB'[Math.floor(x / 9)]).join('') === letras[1]).find((x) => Math.floor(x / 9) === f) : CENTROS[f];
    q.dataset.vieja = '1';
    q.querySelector(`button[data-color="${real[i]}"]`).click();
  }
  assert.ok(p.estaResuelto(real), 'el cubo de la mano acaba resuelto');
  // con todo dicho: las dos fases, con la parada en medio; si coincide, se sigue; si no, se corrige lo que se ve
  ver('resetear').click();
  for (const m of ['U', 'R', 'M', 'E']) boton(m, m).click();
  real = editor();
  ver('resolver').click();
  await lista();
  const todos = movimientos(), en = p.puppet.distancia(real);
  assert.ok(todos.length > en);
  ver('r-fin').click();
  assert.equal(w.cuboSolver.estado().paso ?? en, en);
  assert.match(ver('mensajes').textContent, /¿Coincide lo de dentro\?/);
  ver('parada-si').click();
  assert.match(ver('mensajes').textContent, /Fase 2 de 2.* giros? de cara y \d+ de M, E y S/);
  ver('r-fin').click();
  assert.match(ver('paso').textContent, /Resuelto/);
  ver('resolver').click();
  await lista();
  ver('r-fin').click();
  // en la mano se ha arrastrado S en el último giro de la fase 1
  real = p.aplicarMovimiento(p.aplicarSecuencia(real, movimientos().slice(0, en)), 'S');
  ver('parada-no').click();
  const x = w.cuboSolver.colocar(), dibujado = x.guiado.estado();
  assert.equal(x.guiado.analisis().posibles, 1, 'sin cambiar nada, vale lo dibujado');
  const mal = dibujado.map((_, i) => i).filter((i) => dibujado[i] !== real[i] && !tapadas(real).has(i));
  assert.ok(mal.length > 2);
  for (const i of mal) { x.tocar(i); doc.querySelector(`#colocar-contexto button[data-color="${real[i]}"]`).click(); }
  assert.ok(x.guiado.analisis().posibles >= 1);
  assert.ok(x.guiado.estado().every((c, i) => c < 0 || c === real[i]));
  await hasta(() => !ver('colocar-aplicar').disabled);
  ver('colocar-aplicar').click();
  await hasta(() => !ver('resolver').disabled && (!!doc.querySelector('#mensajes .pregunta') || !ver('solucion').hidden), 600000);
  assert.equal(doc.querySelector('#mensajes .mensaje.error'), null, ver('mensajes').textContent);
  // sus consejos, en la lista de Tutoriales y con su enlace de siempre
  w.location.hash = '#/tutoriales';
  await hasta(() => doc.querySelectorAll('.tarjeta-tutorial').length > 0);
  assert.ok(doc.querySelector('.tarjeta-tutorial[data-tutorial="puppet-v2"]'));
  w.location.hash = '#/tutoriales/puppet-v2';
  await hasta(() => /viXra/i.test(ver('tutoriales').textContent));
  assert.deepEqual(errores, []);
});

test('app: Clover con jumbling: en la portada y en el selector, con su nota, casos del enlace, girar a mano y resolver', { timeout: 600000 }, async (t) => {
  const caso = encodeURIComponent('UF+ BL+ UL');
  const ctx = await abrir(t, { url: `https://localhost/#/otros/clover-jumbling?caso=${caso}` });
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  assert.equal(w.cuboSolver.estado().puzzle, 'clover-jumbling');
  assert.equal(ver('nota-puzzle').hidden, false);
  assert.match(ver('nota-puzzle').textContent, /^Jumbling: .*no se puede pintar.*Girar a mano/);
  assert.doesNotMatch(ver('herramienta').textContent, /\bbeta\b/i);
  // en el selector, en la portada y como puzzle recordado de la sección
  assert.deepEqual([...doc.querySelectorAll('#selector .chip')].map((c) => c.textContent), ['Clover Cube', 'Clover Cube con jumbling', 'Kilominx', 'Mixup Cube', 'Time Machine', 'Skewb 2x2']);
  assert.deepEqual([...doc.querySelectorAll('#secciones-disponibles article[data-seccion="others"] ul li')].map((x) => x.textContent), ['Clover Cube', 'Clover Cube con jumbling', 'Kilominx', 'Mixup Cube', 'Time Machine', 'Skewb 2x2', 'más pronto']);
  assert.equal(w.localStorage.getItem('cubo-solver:puzzle:others'), 'clover-jumbling');
  // el caso del enlace está en el editor
  assert.match(ver('mensajes').textContent, /Caso del enlace cargado en el editor: UF\+ BL\+ UL/);
  const capa = (n) => ver('giros-capas').querySelector(`[data-capa="${n}"]`);
  assert.equal(capa('UF').dataset.bloqueada, 'false');
  assert.equal(ver('giros-capas').children.length, 12);
  // una arista bloqueada dice por qué y no ofrece ningún giro; una libre gira y se puede deshacer
  const antes = JSON.stringify(w.cuboSolver.editor());
  [...ver('giros-capas').children].find((b) => b.dataset.bloqueada === 'true').click();
  assert.match(ver('giros-texto').textContent, /está bloqueada: su corte atraviesa/);
  assert.equal(ver('giros-angulos').children.length, 0);
  capa('DR').click();
  [...ver('giros-angulos').children].find((b) => b.dataset.giro === 'DR').click();
  assert.notEqual(JSON.stringify(w.cuboSolver.editor()), antes);
  ver('deshacer').click();
  assert.equal(JSON.stringify(w.cuboSolver.editor()), antes);
  // desde esa forma (no es un cubo), la solución lo resuelve
  await resolverYReproducir(ctx, 'Clover con jumbling');
  assert.ok([...doc.querySelectorAll('#fases button')].some((b) => b.dataset.fase === 'Volver al cubo'));
  // el scramble acaba deformado: lo dice, su imagen es la 3D (sin WebGL, un texto) y «Cargar» lo pasa al editor
  assert.match(ver('tipo-scramble').textContent, /acaba deformado/);
  const p = await cargarPuzzle('clover-jumbling');
  assert.match(ver('vista-scramble').textContent, /no tiene forma de cubo/);
  // cada giro, entero en su línea (partido por el guion, UL-109.47 se leía UL-)
  const giros = [...ver('scramble').querySelectorAll('span.whitespace-nowrap')].map((x) => x.textContent);
  assert.deepEqual(giros, p.parsear(ver('scramble').textContent));
  ver('cargar').click();
  const cargado = [...w.cuboSolver.editor()];
  assert.equal(p.jumbling.tieneFormaDeCubo(cargado), false);
  assert.deepEqual(cargado, [...p.aplicarSecuencia(p.estadoResuelto(), p.parsear(ver('scramble').textContent))]);
  // con el cubo deformado, «Colocar piezas» explica por qué no; con forma de cubo, se abre
  ver('colocar-piezas').click();
  assert.equal(w.cuboSolver.colocar(), null);
  assert.match(ver('mensajes').textContent, /solo vale con forma de cubo/);
  await resolverYReproducir(ctx, 'Clover con jumbling, su scramble');
  ver('resetear').click();
  ver('colocar-piezas').click();
  assert.ok(w.cuboSolver.colocar());
  w.cuboSolver.colocar().cerrar();
  // un caso con un giro bloqueado dice cuál y por qué
  w.location.hash = `#/otros/clover-jumbling?caso=${encodeURIComponent('UF+ UR')}`;
  await hasta(() => /no se puede hacer: UR está bloqueada/.test(ver('mensajes').textContent));
  // el «+» sin codificar es el de la notación; entre dos giros sigue valiendo como espacio
  for (const [escrito, leido] of [['UF+', /editor: UF\+$/], ['UF+%20UL+', /editor: UF\+ UL\+$/], ['UF+109.47', /editor: UF\+109\.47$/], ['UF++UL+', /editor: UF\+ UL\+$/], ['UF+UL', /editor: UF UL$/]]) {
    w.location.hash = `#/otros/clover-jumbling?caso=${escrito}`;
    await hasta(() => leido.test(ver('mensajes').textContent.trim()));
  }
  // un ángulo que la app no admite desde ahí: se dice y el editor no cambia
  const previo = JSON.stringify(w.cuboSolver.editor());
  w.location.hash = `#/otros/clover-jumbling?caso=${encodeURIComponent('UF+77.88')}`;
  await hasta(() => /no se puede hacer: no se puede girar UF\+77\.88/.test(ver('mensajes').textContent));
  assert.equal(JSON.stringify(w.cuboSolver.editor()), previo);
  // el Clover sin jumbling sigue igual: sin nota ni giros a mano
  [...doc.querySelectorAll('#selector .chip')][0].click();
  await hasta(() => w.cuboSolver.estado().puzzle === 'clover' && !ver('scramble').classList.contains('generando'));
  assert.equal(ver('nota-puzzle').hidden, true);
  assert.equal(ver('giros-manuales').hidden, true);
  assert.deepEqual(errores, []);
});

test('app: Mixup Cube: caso del enlace, girar a mano, pintar deformado, resolver, scramble deformado y colocar piezas', { timeout: 600000 }, async (t) => {
  const ctx = await abrir(t, { url: `https://localhost/#/otros/mixup?caso=${encodeURIComponent("E'/ M' U2 M E/ M' U2 M")}` });
  const { w, doc, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  const p = await cargarPuzzle('mixup');
  assert.equal(w.cuboSolver.estado().puzzle, 'mixup');
  assert.match(ver('nota-puzzle').textContent, /Sergey Makarov.*Oskar van Deventer/);
  assert.match(ver('mensajes').textContent, /Caso del enlace cargado en el editor: E\/' M' U2 M E\/ M' U2 M/);
  // el caso (una arista volteada) se resuelve
  await resolverYReproducir(ctx, 'Mixup, una arista volteada');
  // girar a mano: nueve capas, sin nada bloqueado; las caras, tres giros, y las del medio, siete
  ver('resetear').click();
  const capas = [...ver('giros-capas').children];
  assert.deepEqual(capas.map((b) => b.dataset.capa), ['U', 'D', 'R', 'L', 'F', 'B', 'M', 'E', 'S']);
  assert.ok(capas.every((b) => b.dataset.bloqueada === 'false'));
  const girar = (mov) => {
    [...ver('giros-capas').children].find((b) => b.dataset.capa === mov[0]).click();
    [...ver('giros-angulos').children].find((b) => b.dataset.giro === mov).click();
  };
  ver('giros-capas').querySelector('[data-capa="U"]').click();
  assert.equal(ver('giros-angulos').children.length, 3);
  for (const m of ['M/', 'U', "E//'"]) girar(m);
  assert.equal(ver('giros-angulos').children.length, 7);
  assert.deepEqual([...w.cuboSolver.editor()], p.aplicarSecuencia(p.estadoResuelto(), ['M/', 'U', "E//'"]));
  // deformado: sin vista 2D y sin «Colocar piezas» (lo explica), pero se resuelve
  assert.match(ver('vista-editor').textContent, /no tiene forma de cubo/);
  ver('colocar-piezas').click();
  assert.equal(w.cuboSolver.colocar(), null);
  assert.match(ver('mensajes').textContent, /solo vale con forma de cubo/);
  await resolverYReproducir(ctx, 'Mixup deformado');
  // el scramble acaba deformado y pasa al editor
  assert.match(ver('tipo-scramble').textContent, /siempre deformado/);
  ver('cargar').click();
  const cargado = [...w.cuboSolver.editor()];
  assert.equal(p.mixup.tieneFormaDeCubo(cargado), false);
  assert.deepEqual(cargado, p.aplicarSecuencia(p.estadoResuelto(), p.parsear(ver('scramble').textContent)));
  await resolverYReproducir(ctx, 'Mixup, su scramble');
  // con forma de cubo se pinta en 2D (un centro, entero) y se colocan piezas
  ver('resetear').click();
  const centro = ver('vista-editor').querySelector('.pegatina[data-i="4"]');
  assert.ok(centro);
  ver('paleta').children[1].click();
  ver('vista-editor').querySelector('.pegatina[data-i="4"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(p.validar([...w.cuboSolver.editor()]).valido, false);
  assert.equal([...w.cuboSolver.editor()].filter((c, i) => c !== p.estadoResuelto()[i]).length, 4);
  ver('resetear').click();
  ver('colocar-piezas').click();
  assert.ok(w.cuboSolver.colocar());
  w.cuboSolver.colocar().cerrar();
  assert.deepEqual(errores, []);
});

// ---------- TST-8: «Cancelar» la búsqueda de la solución y los siameses ----------
test('app: «Cancelar» para la búsqueda (también antes de que salga), lo dice y deja resolver otra vez', async (t) => {
  const { w, doc, hasta, errores, ctl, ver } = await abrirConBusqueda(t, 'https://localhost/#/cuboides/3x3x5');
  const terminados = [];
  w.Worker.prototype.terminate = function () { terminados.push(this); };
  const boton = () => doc.querySelector('.cancelar-resolver');
  const activos = (que) => { for (const id of ['resetear', 'cargar', 'resolver', 'colocar-piezas']) assert.equal(ver(id).disabled, false, `${que}: ${id}`); };
  ver('cargar').click();
  const cargado = JSON.stringify(w.cuboSolver.editor());
  const workers = ctl.workers;

  // a mitad de la búsqueda, con su avance a la vista
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 1);
  assert.ok(boton(), 'con la búsqueda en marcha se puede cancelar');
  assert.equal(ver('resolver').disabled, true);
  boton().click();
  await hasta(() => /Búsqueda cancelada: no hay solución/.test(ver('mensajes').textContent));
  assert.equal(terminados.length, 1, 'el Worker que buscaba se ha parado');
  assert.equal(ctl.workers, workers + 1, 'y hay otro en su lugar');
  assert.equal(boton(), null);
  activos('tras cancelar');
  // una respuesta que ya venía de camino no se muestra
  ctl.responder();
  await espera(60);
  assert.equal(ver('solucion').hidden, true);
  assert.equal(JSON.stringify(w.cuboSolver.editor()), cargado, 'el estado del editor sigue ahí');

  // pulsado en cuanto aparece, antes de que la petición llegue al Worker: no sale ninguna búsqueda
  let pulsado = false;
  const observador = new w.MutationObserver(() => { if (!pulsado && boton()) { pulsado = true; assert.equal(ctl.busquedas(), 1); boton().click(); } });
  observador.observe(ver('mensajes'), { childList: true, subtree: true });
  ver('resolver').click();
  await hasta(() => pulsado && /Búsqueda cancelada: no hay solución/.test(ver('mensajes').textContent));
  observador.disconnect();
  assert.equal(ctl.busquedas(), 1);
  assert.equal(terminados.length, 1, 'no había nada que parar');
  activos('tras cancelar antes de tiempo');

  // y resolver otra vez funciona (el Worker nuevo genera antes sus tablas)
  const tablas = () => ctl.mensajes.filter((m) => m.op === 'inicializar').length;
  assert.ok(tablas() >= 2, 'el Worker nuevo ha tenido que generar sus tablas');
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 2);
  ctl.responder();
  await hasta(() => !ver('solucion').hidden);
  ver('r-fin').click();
  assert.equal(w.cuboSolver.resuelto(), true);

  // donde la búsqueda no avisa de su avance no hay «Cancelar»
  w.location.hash = '#/cuboides/2x2x3';
  await hasta(() => w.cuboSolver.estado().puzzle === '2x2x3' && !generando(doc));
  ver('cargar').click();
  ver('resolver').click();
  await hasta(() => ctl.busquedas() === 3);
  assert.equal(boton(), null);
  ctl.responder();
  await hasta(() => !ver('solucion').hidden);
  assert.deepEqual(errores, []);
});

test('app: Siamese Cubes con los Workers reales (scramble, cargar, avance, resolver, reproducir y cancelar a mitad)', { timeout: 900000 }, async (t) => {
  const avances = [];
  const reg = { workers: [], peticiones: [], respuestas: 0, alProgreso: (m) => avances.push(m.progreso) };
  const ctx = await abrir(t, { url: 'https://localhost/#/siameses/siamese6', beforeParse: (win) => instalarWorker(win, reg) });
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  try {
    for (const id of ['siamese6', 'siamese3']) {
      w.location.hash = `#/siameses/${id}`;
      await hasta(() => w.cuboSolver.estado().puzzle === id && !generando(doc), 300000);
      assert.ok(ver('scramble').textContent.trim().split(/\s+/).length > 5, `${id}: scramble`);
      ver('cargar').click();
      assert.equal(w.cuboSolver.resuelto(), false, id);
      avances.length = 0;
      await resolverYReproducir(ctx, id);
      const suyos = avances.filter((a) => a.fase === 'resolver').map((a) => a.fraccion);
      assert.ok(suyos.length > 0, `${id}: la búsqueda avisa de su avance`);
      assert.ok(suyos.every((f, i) => f >= 0 && f <= 1 && (i === 0 || f >= suyos[i - 1])), `${id}: el avance no retrocede (${suyos})`);
    }
    // cancelar en cuanto el Worker recibe la búsqueda: muere sin responder y se puede volver a resolver
    ver('cargar').click();
    const pedidas = () => reg.peticiones.filter((op) => op === 'resolver').length;
    const antes = pedidas(), workers = reg.workers.length;
    let suyo = null;
    const enviar = w.Worker.prototype.postMessage;
    w.Worker.prototype.postMessage = function (m) {
      enviar.call(this, m);
      if (m.op === 'resolver' && !suyo) { suyo = this; w.queueMicrotask(() => doc.querySelector('.cancelar-resolver').click()); }
    };
    ver('resolver').click();
    await hasta(() => /Búsqueda cancelada: no hay solución/.test(ver('mensajes').textContent), 120000);
    assert.equal(pedidas(), antes + 1);
    await new Promise((r) => { if (suyo.w.threadId === -1) r(); else suyo.w.once('exit', r); });
    assert.equal(reg.workers.length, workers + 1, 'otro Worker en su lugar');
    assert.equal(ver('solucion').hidden, true);
    await resolverYReproducir(ctx, 'siamese3 tras cancelar');
    assert.deepEqual(errores, []);
  } finally {
    reg.workers.forEach((x) => x.terminate());
    w.close();
  }
});

// INT-4: al dejar un puzzle mientras se resuelve, el Worker corta esa búsqueda (si el navegador le deja ver la señal), no
// se mata y conserva sus tablas; el puzzle siguiente no espera a que acabe.
test('app: al dejar un puzzle mientras se resuelve, su búsqueda se corta sin perder el Worker ni las tablas', { timeout: 900000 }, async (t) => {
  const reg = { workers: [], peticiones: [], respuestas: 0, mensajes: [], senales: new Int32Array(new SharedArrayBuffer(4 * 1000)) };
  const ctx = await abrir(t, { url: 'https://localhost/#/siameses/siamese3', beforeParse: (win) => instalarWorker(win, reg) });
  const { w, doc, hasta, errores } = ctx;
  const ver = (id) => doc.getElementById(id);
  try {
    await hasta(() => /Tablas de Siamese 3 generadas/.test(ver('aviso-tablas').textContent), 300000);
    const respuestas = new Map();
    const principal = reg.workers[0], recibir = principal.onmessage;
    principal.onmessage = (ev) => { if (!ev.data.progreso) respuestas.set(ev.data.id, ev.data); recibir(ev); };
    ver('cargar').click();
    // la primera consulta del Worker se queda esperando a que la página haya dejado el puzzle (así no depende de la
    // velocidad de la máquina)
    Atomics.store(reg.senales, 1, 1);
    ver('resolver').click();
    await hasta(() => Atomics.load(reg.senales, 0) > 0, 120000);
    const vieja = reg.mensajes.find((m) => m.op === 'resolver');
    assert.equal(vieja.a, principal);
    w.location.hash = '#/siameses/siamese6';
    await hasta(() => w.cuboSolver.estado().puzzle === 'siamese6', 120000);
    Atomics.store(reg.senales, 1, 0);
    Atomics.notify(reg.senales, 1);
    await hasta(() => respuestas.has(vieja.id), 120000);
    assert.equal(respuestas.get(vieja.id).ok, false, 'la búsqueda se ha cortado, no ha acabado');
    assert.match(respuestas.get(vieja.id).error, /cancelada/);
    await hasta(() => !generando(doc), 300000);
    ver('cargar').click();
    await resolverYReproducir(ctx, 'siamese6');
    // al volver, las tablas siguen ahí: ni otro Worker ni otro «inicializar»
    const iniciar = () => reg.mensajes.filter((m) => m.op === 'inicializar' && m.puzzle === 'siamese3').length;
    const antes = iniciar();
    w.location.hash = '#/siameses/siamese3';
    await hasta(() => w.cuboSolver.estado().puzzle === 'siamese3' && !generando(doc), 300000);
    ver('cargar').click();
    await resolverYReproducir(ctx, 'siamese3');
    assert.equal(iniciar(), antes);
    assert.equal(reg.workers.length, 2);
    assert.deepEqual(errores, []);
  } finally {
    Atomics.store(reg.senales, 1, 0);
    Atomics.notify(reg.senales, 1);
    reg.workers.forEach((x) => x.terminate());
    w.close();
  }
});
