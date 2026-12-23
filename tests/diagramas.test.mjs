// Diagramas 2D de los algoritmos de los tutoriales (sesión «diagramas de los algoritmos»): para cada algoritmo de los
// tutoriales y de los consejos, las flechas, las marcas de giro y las pegatinas a color del diagrama coinciden con lo
// que hace el algoritmo aplicado al puzzle, comprobado por otro camino (los colores tras aplicarlo, con
// tests/tutoriales-efecto.mjs, no la permutación que usa el diagrama ni los textos). Y el sabotaje: el diagrama de un
// algoritmo no pasa la comprobación de otro, ni con una flecha al revés, un giro cambiado o una pieza de menos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIALES } from '../src/tutoriales/indice.js';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { crearDiagramas, svgDiagrama, centrosDeSvg } from '../src/tutoriales/diagrama.js';
import { puzzleConBloqueos } from '../src/core/bloqueos.js';
import { crearEfecto } from './tutoriales-efecto.mjs';
import { crearDiagramasSquare1, svgDiagramaSquare1 } from '../src/tutoriales/diagrama-square1.js';
import { estadoResueltoIds, aplicarSecuenciaIds } from '../src/puzzles/square1-motor.js';
import { calcularShapeMod, svgShapeMod, CENTROS } from '../src/tutoriales/diagrama-shapemod.js';
import { SQUARE1 } from '../src/tutoriales/algoritmos.js';

/** @param {import('../src/core/tipos.js').Tutorial} t */
function* algoritmosDe(t) {
  for (const parte of t.partes) for (const et of parte.etapas) {
    for (const a of et.algoritmos || []) yield a;
    for (const a of (et.tabla && et.tabla.algoritmos) || []) yield a;
  }
}

const cacheD = new Map(), cacheE = new Map();
async function preparar(id) {
  if (!cacheD.has(id)) {
    const p = await cargarPuzzle(id);
    cacheD.set(id, crearDiagramas(p));
    if (cacheD.get(id)) cacheE.set(id, await crearEfecto(id));
  }
  return { D: cacheD.get(id), E: cacheE.get(id) };
}

const clave = (pegatinas) => pegatinas.slice().sort((a, b) => a - b).join(',');
const multiconjunto = (l) => l.slice().sort((a, b) => a - b).join(',');

/**
 * Sentido del giro de una pieza que no se mueve, por los colores: la pegatina que ahora tiene el color c estaba en la
 * posición de la pieza que tenía c en el resuelto; ángulo de una a otra alrededor del eje de la pieza (atan2 en una
 * base del plano perpendicular), visto desde fuera.
 */
function sentidoPorColores(D, E, k, despues) {
  const pz = D.piezas[k];
  if (pz.pegatinas.length === 2) return 'volteo';
  // tres pegatinas o más: girar una esquina las cambia todas; si solo se intercambian dos y las demás siguen igual (la
  // arista del Floppy), es un volteo, sin sentido
  const cambian = pz.pegatinas.filter((i) => despues[i] !== E.s0[i]);
  if (cambian.length === 2 && despues[cambian[0]] === E.s0[cambian[1]] && despues[cambian[1]] === E.s0[cambian[0]]) return 'volteo';
  // esquina del FTO: media vuelta, si cada pegatina se cambia por otra y esa por ella
  if (D.p.id === 'fto' && pz.pegatinas.every((i) => { const j = pz.pegatinas.find((x) => E.s0[x] === despues[i]); return j !== i && despues[j] === E.s0[i]; })) return 'media';
  const c = (i) => D.geo[i].centro;
  const eje = (() => { const s = pz.pegatinas.reduce((a, i) => a.map((x, j) => x + c(i)[j]), [0, 0, 0]); const l = Math.hypot(...s); return s.map((x) => x / l); })();
  const q = pz.pegatinas.find((i) => despues[i] !== E.s0[i]);
  const origen = pz.pegatinas.find((i) => E.s0[i] === despues[q]);
  // base del plano perpendicular al eje
  const proy = (v) => { const d = v[0] * eje[0] + v[1] * eje[1] + v[2] * eje[2]; return v.map((x, j) => x - d * eje[j]); };
  const u = proy(c(origen)); const lu = Math.hypot(...u); const e1 = u.map((x) => x / lu);
  const e2 = [eje[1] * e1[2] - eje[2] * e1[1], eje[2] * e1[0] - eje[0] * e1[2], eje[0] * e1[1] - eje[1] * e1[0]];
  const w = proy(c(q));
  const ang = Math.atan2(w[0] * e2[0] + w[1] * e2[1] + w[2] * e2[2], w[0] * e1[0] + w[1] * e1[1] + w[2] * e1[2]);
  return ang > 0 ? 'antihorario' : 'horario';
}

/**
 * Triángulos del FTO: se siguen uno a uno (una pegatina marcada cada vez), porque dos de los tres son iguales y por los
 * colores no se distinguen. @param {any} D @param {any} E @param {any} datos @param {string} alg
 */
function comprobarTriangulos(D, E, datos, alg) {
  const va = new Map();
  for (const [k, x] of D.piezas.entries()) {
    if (x.pegatinas.length !== 1) continue;
    const fin = E.p.aplicarSecuencia(E.s0.map((_, i) => (i === x.pegatinas[0] ? 1 : 0)), E.p.parsear(alg)).indexOf(1);
    if (fin !== x.pegatinas[0]) va.set(k, D.piezas.findIndex((y) => y.pegatinas.includes(fin)));
  }
  const dice = datos.flechas.map((f) => `${f.de}>${f.a}`).sort().join(), es = [...va].map(([a, b]) => `${a}>${b}`).sort().join();
  const fallos = dice === es ? [] : [`flechas ${dice}, son ${es}`];
  if (datos.marcas.length || datos.flechas.some((f) => f.doble) || datos.afectadas.slice().sort((a, b) => a - b).join() !== [...va.keys()].sort((a, b) => a - b).join()) fallos.push('marcas o piezas de más');
  return fallos;
}

/**
 * Comprueba los datos del diagrama de un algoritmo con lo que hace `alg` según los colores. Devuelve los fallos.
 * `solo`: el diagrama enseña solo ese tipo de pieza (FTO).
 * @param {any} D @param {any} E @param {any} datos @param {string} alg
 */
function comprobarDatos(D, E, datos, alg, solo) {
  const fallos = [];
  if (solo === 'triángulos') return comprobarTriangulos(D, E, datos, alg);
  const cambios = E.efecto(alg).cambios.filter((x) => !solo || x.tipo === solo);
  const despues = E.colores(alg);
  const esperadas = new Set(cambios.map((x) => clave(x.pegatinas)));
  const dibujadas = new Set(datos.afectadas.map((k) => clave(D.piezas[k].pegatinas)));
  for (const x of esperadas) if (!dibujadas.has(x)) fallos.push(`falta la pieza ${x}`);
  for (const x of dibujadas) if (!esperadas.has(x)) fallos.push(`sobra la pieza ${x}`);
  // cada pieza que cambia: destino de una flecha o una marca, una sola vez
  const destinos = [];
  for (const f of datos.flechas) { destinos.push(f.a); if (f.doble) destinos.push(f.de); }
  for (const m of datos.marcas) destinos.push(m.pieza);
  const vistas = new Set();
  for (const k of destinos) { if (vistas.has(k)) fallos.push(`pieza ${k} dos veces`); vistas.add(k); }
  for (const k of datos.afectadas) if (!vistas.has(k)) fallos.push(`pieza ${k} sin flecha ni marca`);
  // flechas: lo que había en el origen (resuelto) está en el destino tras el algoritmo
  const llega = (de, a) => multiconjunto(D.piezas[de].pegatinas.map((i) => E.s0[i])) === multiconjunto(D.piezas[a].pegatinas.map((i) => despues[i]));
  for (const f of datos.flechas) {
    if (!llega(f.de, f.a)) fallos.push(`la pieza de ${f.de} no acaba en ${f.a}`);
    if (f.doble && !llega(f.a, f.de)) fallos.push(`la pieza de ${f.a} no acaba en ${f.de}`);
  }
  // marcas: la pieza sigue en su sitio, girada, y en ese sentido
  for (const m of datos.marcas) {
    const pz = D.piezas[m.pieza];
    if (!llega(m.pieza, m.pieza)) fallos.push(`la pieza ${m.pieza} marcada como giro se mueve`);
    else if (pz.pegatinas.every((i) => despues[i] === E.s0[i])) fallos.push(`la pieza ${m.pieza} no gira`);
    else if (sentidoPorColores(D, E, m.pieza, despues) !== m.giro) fallos.push(`la pieza ${m.pieza} gira al revés (${m.giro})`);
  }
  return fallos;
}

/**
 * Lo que dibuja el diagrama frente a lo que el tutorial dice del algoritmo (su `efecto`, escrito aparte): si alguien
 * cambia un algoritmo y ya no hace lo mismo, falla también aquí.
 */
function comprobarDeclarado(D, E, datos, ef, solo) {
  const fallos = [];
  const tipo = new Map(E.piezas.map((x) => [clave(x.pegatinas), x.tipo]));
  const caras = new Map(E.piezas.map((x) => [clave(x.pegatinas), x.caras]));
  const porTipo = {};
  for (const k of datos.afectadas) { const t = tipo.get(clave(D.piezas[k].pegatinas)); porTipo[t] = (porTipo[t] || 0) + 1; }
  if (ef.mueveExacto && !solo) fallos.push('mueveExacto sin diagrama de un tipo');
  if (ef.mueveExacto && (porTipo[solo] || 0) !== ef.mueveExacto[solo]) fallos.push(`dibuja ${porTipo[solo] || 0} ${solo}, el tutorial dice ${ef.mueveExacto[solo]}`);
  if (ef.cambia) for (const t of new Set([...Object.keys(ef.cambia), ...Object.keys(porTipo)])) if ((!solo || t === solo) && (porTipo[t] || 0) !== (ef.cambia[t] || 0)) fallos.push(`dibuja ${porTipo[t] || 0} ${t}, el tutorial dice ${ef.cambia[t] || 0}`);
  if (ef.piezas) {
    const ord = (n) => [...n].sort().join('');
    const dib = datos.afectadas.map((k) => ord(D.piezas[k].nombre || '?')).sort().join(' ');
    if (dib !== ef.piezas.map(ord).sort().join(' ')) fallos.push(`dibuja ${dib}, el tutorial dice ${ef.piezas.join(' ')}`);
  }
  if (ef.soloGiran && datos.flechas.length) fallos.push('dibuja flechas y el tutorial dice que solo giran');
  if (ef.capa && datos.afectadas.some((k) => !caras.get(clave(D.piezas[k].pegatinas)).includes(ef.capa))) fallos.push(`dibuja piezas fuera de la capa ${ef.capa}`);
  if (ef.respeta) for (const c of ef.respeta) if (datos.afectadas.some((k) => caras.get(clave(D.piezas[k].pegatinas)).includes(c))) fallos.push(`dibuja piezas de la cara ${c}`);
  return fallos;
}

/** Comprueba el SVG: pegatinas a color = las de las piezas afectadas (las dibujadas), flechas y marcas. */
function comprobarSvg(D, datos, svg, paleta) {
  const fallos = [];
  const afectadas = new Set(datos.afectadas.flatMap((k) => D.piezas[k].pegatinas));
  const dibujadas = new Set();
  for (const m of svg.matchAll(/<(polygon|path)\b[^>]*data-i="(\d+)"[^>]*>/g)) {
    const i = Number(m[2]);
    dibujadas.add(i);
    const gris = /data-gris="1"/.test(m[0]);
    if (gris === afectadas.has(i)) fallos.push(`pegatina ${i}: ${gris ? 'gris y es de una pieza afectada' : 'a color y no es de una pieza afectada'}`);
    if (gris && !/style="fill:var\(--color-diagrama-gris\)"/.test(m[0])) fallos.push(`pegatina ${i}: gris sin la variable del tema`);
    if (!gris) {
      const fill = /fill="([^"]+)"/.exec(m[0])[1];
      if (fill !== paleta[datos.colores[i]].hex) fallos.push(`pegatina ${i}: color ${fill}, el caso tiene ${paleta[datos.colores[i]].hex}`);
    }
  }
  for (const i of afectadas) if (!dibujadas.has(i) && datos.vista === 'red') fallos.push(`pegatina ${i} afectada y no dibujada`);
  const flechas = [...svg.matchAll(/<g class="flecha" data-de="(\d+)" data-a="(\d+)"( data-doble="1")?/g)].map((m) => `${m[1]}>${m[2]}${m[3] ? '<' : ''}`).sort();
  const esperadas = datos.flechas.map((f) => `${f.de}>${f.a}${f.doble ? '<' : ''}`).sort();
  if (flechas.join() !== esperadas.join()) fallos.push(`flechas del SVG ${flechas} ≠ ${esperadas}`);
  const marcas = [...svg.matchAll(/<g class="marca" data-pieza="(\d+)" data-giro="(\w+)"/g)].map((m) => `${m[1]}:${m[2]}`).sort();
  const marcasEsp = datos.marcas.map((m) => `${m.pieza}:${m.giro}`).sort();
  if (marcas.join() !== marcasEsp.join()) fallos.push(`marcas del SVG ${marcas} ≠ ${marcasEsp}`);
  if (!/<title>[^<]+<\/title>/.test(svg)) fallos.push('sin <title>');
  return fallos;
}

test('diagramas: flechas, marcas y pegatinas a color de cada algoritmo de los tutoriales, contra el algoritmo aplicado', async () => {
  const fallos = [];
  const porVista = { cenital: 0, red: 0 };
  const sinDiagrama = new Set();
  let n = 0;
  for (const t of TUTORIALES) {
    for (const a of algoritmosDe(t)) {
      const id = a.puzzle || t.puzzle;
      if (id === 'square1') continue; // diagrama propio: test de abajo
      const { D, E } = await preparar(id);
      if (!D) { sinDiagrama.add(id); continue; }
      const p = D.p;
      const vista = id === t.puzzle ? t.vista || '' : '';
      const base = vista ? p.aplicarSecuencia(p.estadoResuelto(), p.parsear(vista)) : p.estadoResuelto();
      const datos = D.calcular(a.alg, { base, inicio: a.inicio, forzarRed: !!a.efecto.bloques, solo: a.diagrama });
      porVista[datos.vista]++;
      n++;
      const nombre = `${t.id} · ${a.nombre}`;
      for (const f of comprobarDatos(D, E, datos, a.alg, a.diagrama)) fallos.push(`${nombre}: ${f}`);
      for (const f of comprobarDeclarado(D, E, datos, a.efecto, a.diagrama)) fallos.push(`${nombre}: ${f}`);
      // vista: cenital solo en cubos y Megaminx sin bloques, y solo si todo lo que cambia está arriba
      const arriba = datos.afectadas.every((k) => D.piezas[k].pegatinas.some((i) => D.enArriba[i]));
      const debe = /^(\d+x\d+|megaminx)$/.test(id) && !a.efecto.bloques && arriba;
      if ((datos.vista === 'cenital') !== debe) fallos.push(`${nombre}: vista ${datos.vista}`);
      // el caso: aplicando el algoritmo a sus colores sale la base (sin rotaciones del cubo entero: con ellas se vuelve
      // a sujetar)
      if (a.inicio !== 'resuelto' && !/(^|\s)[xyz]/.test(a.alg)) {
        const r = p.aplicarSecuencia(datos.colores.slice(), p.parsear(a.alg));
        if (r.some((c, i) => c !== base[i])) fallos.push(`${nombre}: el algoritmo no resuelve los colores del diagrama`);
      }
      const dibujo = a.efecto.bloques ? puzzleConBloqueos(p, a.efecto.bloques) : p;
      const svg = svgDiagrama(D, datos, { dibujo });
      for (const f of comprobarSvg(D, datos, svg, p.paleta)) fallos.push(`${nombre}: ${f}`);
      // el que se gira (AUF) dibuja las mismas flechas y marcas
      if (datos.vista === 'cenital') for (const f of comprobarSvg(D, datos, svgDiagrama(D, datos, { giro: 1 }), p.paleta)) fallos.push(`${nombre} (girado): ${f}`);
    }
  }
  assert.deepEqual(fallos, [], fallos.slice(0, 20).join('\n'));
  // Axis: su estado no es una lista de pegatinas; tiene diagrama propio, como el Square-1 (tests de abajo)
  assert.deepEqual([...sinDiagrama].sort(), ['axis']);
  assert.ok(porVista.cenital > 50 && porVista.red > 20, JSON.stringify(porVista));
  console.log(`diagramas: ${n} (cenital ${porVista.cenital}, red ${porVista.red}); sin diagrama: ${[...sinDiagrama].join(', ')}`);
});

test('diagramas: casos conocidos (T-perm, Ua, giro de esquina, colores personalizados y gris)', async () => {
  const { D } = await preparar('3x3');
  const nombres = (datos) => datos.descripcion;
  assert.match(nombres(D.calcular("R U R' U' R' F R2 U' R' U' R U R' F'")), /Cambian de sitio: UBR ↔ UFR; UL ↔ UR\./);
  const ua = D.calcular("R U' R U R U R U' R' U' R2");
  assert.equal(ua.vista, 'cenital');
  assert.equal(ua.flechas.length, 3);
  assert.ok(ua.flechas.every((f) => !f.doble));
  // (R' D' R D) ×2 gira la esquina UFR: tras aplicarlo, la pegatina de U tiene el color de R (comprobado a mano con
  // los colores): visto desde fuera de la esquina, la pegatina de U baja hacia F, en sentido antihorario
  const giro = D.calcular("R' D' R D R' D' R D");
  const ufr = D.piezas.findIndex((x) => x.nombre === 'UFR');
  assert.deepEqual(giro.marcas.find((m) => m.pieza === ufr), { pieza: ufr, giro: 'antihorario' });
  assert.equal(giro.vista, 'red');
  // las aristas del Floppy (tres pegatinas) solo pueden voltearse: ni horario ni antihorario
  const floppy = (await preparar('3x3x1')).D.calcular('F R F R F R', { inicio: 'resuelto' });
  assert.deepEqual(floppy.marcas.map((m) => m.giro), ['volteo', 'volteo']);
  assert.match(floppy.descripcion, /UDR \(volteada\), UDF \(volteada\)/);
  // colores personalizados: los del caso, con la paleta que se pase
  const paleta = D.p.paleta.map((c, k) => ({ ...c, hex: `#00000${k}` }));
  const svg = svgDiagrama(D, ua, { paleta });
  assert.ok(/fill="#00000\d"/.test(svg));
  assert.ok(!D.p.paleta.some((c) => svg.includes(`fill="${c.hex}"`)), 'usa la paleta pasada');
  // el gris: siempre la variable del tema; y ninguna pegatina de las que no cambian a color
  const grises = (svg.match(/data-gris="1"/g) || []).length;
  assert.equal(grises, [...D.cenital.keys()].length - ua.afectadas.flatMap((k) => D.piezas[k].pegatinas).length);
  // centros de una red con caminos (Clover): uno por pegatina
  const clover = await cargarPuzzle('clover');
  assert.equal(centrosDeSvg(clover.renderizar(clover.estadoResuelto())).size, clover.estadoResuelto().length);
});

test('diagramas: FTO, casos conocidos y sabotaje', async () => {
  const { D, E } = await preparar('fto');
  const girar = "U F U' F' L' R' L R", subir = "L U' R U R' L F R' F' R L";
  assert.match(D.calcular(girar, { solo: 'esquinas' }).descripcion, /Giran en su sitio: U·F·R·L \(media vuelta\), U·B·R·BR \(media vuelta\)\./);
  assert.match(D.calcular("R U R'", { solo: 'aristas' }).descripcion, /Cambian de sitio: [^;]*U·B → F·R/);
  const datos = D.calcular(subir, { solo: 'triángulos' });
  assert.equal(datos.flechas.length, 3);
  assert.deepEqual(comprobarDatos(D, E, datos, subir, 'triángulos'), []);
  assert.ok(comprobarDatos(D, E, { ...datos, flechas: datos.flechas.map((f) => ({ ...f, de: f.a, a: f.de })) }, subir, 'triángulos').length > 0, 'flechas al revés');
  assert.ok(comprobarDatos(D, E, D.calcular(girar, { solo: 'esquinas' }), "U F U' F'", 'esquinas').length > 0, 'otro algoritmo');
});

test('diagramas: sabotaje (otro algoritmo, flecha al revés, giro cambiado, pieza de menos, pegatina a color)', async () => {
  const { D, E } = await preparar('3x3');
  const T = "R U R' U' R' F R2 U' R' U' R U R' F'";
  const datos = D.calcular(T);
  assert.deepEqual(comprobarDatos(D, E, datos, T), []);
  // el diagrama de la T-perm no vale para la Y-perm (si el diagrama no se calculara con el algoritmo, fallaría)
  assert.ok(comprobarDatos(D, E, datos, "F R U' R' U' R U R' F' R U R' U' R' F R F'").length > 0);
  const U = "R U' R U R U R U' R' U' R2";
  const ua = D.calcular(U);
  const alReves = { ...ua, flechas: ua.flechas.map((f) => ({ ...f, de: f.a, a: f.de })) };
  assert.ok(comprobarDatos(D, E, alReves, U).length > 0, 'flechas al revés');
  const G = "R' D' R D R' D' R D";
  const g = D.calcular(G);
  const cambiado = { ...g, marcas: g.marcas.map((m) => ({ ...m, giro: m.giro === 'horario' ? 'antihorario' : m.giro === 'antihorario' ? 'horario' : m.giro })) };
  assert.ok(comprobarDatos(D, E, cambiado, G).length > 0, 'giro cambiado');
  const menos = { ...ua, afectadas: ua.afectadas.slice(1) };
  assert.ok(comprobarDatos(D, E, menos, U).length > 0, 'pieza de menos');
  // una pegatina de las que no cambian, a color
  const svg = svgDiagrama(D, ua, {}).replace(/ fill="#010203" style="fill:var\(--color-diagrama-gris\)" data-gris="1"/, ` fill="${D.p.paleta[0].hex}"`);
  assert.ok(comprobarSvg(D, ua, svg, D.p.paleta).some((f) => f.includes('a color y no es de una pieza afectada')));
  // una flecha de menos en el dibujo
  const sinFlecha = svgDiagrama(D, ua, {}).replace(/<g class="flecha"[^]*?<\/g>/, '');
  assert.ok(comprobarSvg(D, ua, sinFlecha, D.p.paleta).some((f) => f.startsWith('flechas')));
});

// ---------- Square-1 (diagrama propio: src/tutoriales/diagrama-square1.js) ----------
// Se comprueba por otro camino: el motor de ids (square1-motor.js, el del solver), no el modelo de colores que usa el
// diagrama. Cada hueco del diagrama es la casilla donde empieza una pieza en el resuelto.

/**
 * Fallos de los datos del diagrama frente al algoritmo aplicado con el motor de ids.
 * @param {any} D @param {any} datos @param {string} alg
 */
function comprobarSquare1(D, datos, alg) {
  const fallos = [];
  const e0 = estadoResueltoIds();
  const e = aplicarSecuenciaIds(e0, D.p.parsear(alg));
  const id = (est, h) => est[D.huecos[h].capa][D.huecos[h].casilla];
  const esperadas = D.huecos.map((_, h) => h).filter((h) => id(e, h) !== id(e0, h));
  if (esperadas.join() !== datos.afectadas.slice().sort((a, b) => a - b).join()) fallos.push(`a color ${datos.afectadas}, cambian ${esperadas}`);
  const destinos = [];
  for (const f of datos.flechas) {
    destinos.push(f.a);
    if (id(e, f.a) !== id(e0, f.de)) fallos.push(`la pieza de ${D.huecos[f.de].nombre} no acaba en ${D.huecos[f.a].nombre}`);
    if (f.doble) { destinos.push(f.de); if (id(e, f.de) !== id(e0, f.a)) fallos.push(`la pieza de ${D.huecos[f.a].nombre} no acaba en ${D.huecos[f.de].nombre}`); }
  }
  if (destinos.slice().sort((a, b) => a - b).join() !== esperadas.join()) fallos.push(`destinos de las flechas ${destinos} ≠ ${esperadas}`);
  if (datos.medio !== (e.medio !== e0.medio)) fallos.push(`capa del medio: el diagrama dice ${datos.medio}`);
  // el caso: con el algoritmo, el resuelto (modelo de colores)
  const r = D.p.aplicarSecuencia(datos.caso, D.p.parsear(alg));
  if (JSON.stringify(r) !== JSON.stringify(D.p.estadoResuelto())) fallos.push('el algoritmo no resuelve los colores del diagrama');
  return fallos;
}

/** Fallos del SVG: piezas a color = las afectadas, con los colores del caso; flechas; corte; título. */
function comprobarSvgSquare1(D, datos, svg, paleta) {
  const fallos = [];
  const afectadas = new Set(datos.afectadas);
  const capas = { arriba: new Map(), abajo: new Map() };
  for (const c of ['arriba', 'abajo']) { let k = datos.caso[c].ini; for (const pz of datos.caso[c].piezas) { capas[c].set(((k % 12) + 12) % 12, pz); k += pz.length - 1; } }
  const vistas = new Map();
  for (const m of svg.matchAll(/<polygon\b[^>]*data-hueco="(\d+)" data-pegatina="(\d)"[^>]*>/g)) {
    const h = Number(m[1]), peg = Number(m[2]);
    vistas.set(h, (vistas.get(h) || 0) + 1);
    const gris = /data-gris="1"/.test(m[0]);
    if (gris === afectadas.has(h)) fallos.push(`hueco ${D.huecos[h].nombre}: ${gris ? 'gris y lo mueve el algoritmo' : 'a color y no lo mueve'}`);
    if (gris && !/style="fill:var\(--color-diagrama-gris\)"/.test(m[0])) fallos.push(`hueco ${h}: gris sin la variable del tema`);
    if (!gris) {
      const color = capas[D.huecos[h].capa].get(D.huecos[h].casilla)[peg];
      if (/fill="([^"]+)"/.exec(m[0])[1] !== paleta[color].hex) fallos.push(`hueco ${D.huecos[h].nombre}, pegatina ${peg}: no es el color del caso`);
    }
  }
  D.huecos.forEach((h, i) => { if (vistas.get(i) !== h.ancho + 1) fallos.push(`hueco ${h.nombre}: ${vistas.get(i) || 0} polígonos`); });
  const flechas = [...svg.matchAll(/<g class="flecha" data-de="(\d+)" data-a="(\d+)"( data-doble="1")?/g)].map((m) => `${m[1]}>${m[2]}${m[3] ? '<' : ''}`).sort();
  const esperadas = datos.flechas.map((f) => `${f.de}>${f.a}${f.doble ? '<' : ''}`).sort();
  if (flechas.join() !== esperadas.join()) fallos.push(`flechas del SVG ${flechas} ≠ ${esperadas}`);
  if ((svg.match(/<g class="corte">/g) || []).length !== 2) fallos.push('sin la línea del corte en las dos capas');
  if (/data-medio="volteo"/.test(svg) !== datos.medio) fallos.push('marca de la capa del medio');
  if (!/<title>[^<]+<\/title>/.test(svg)) fallos.push('sin <title>');
  return fallos;
}

test('diagramas: Square-1, piezas a color y flechas de cada algoritmo contra el motor de ids, y lo que dice el tutorial', async () => {
  const p = await cargarPuzzle('square1');
  const D = crearDiagramasSquare1(p);
  assert.equal(D.huecos.length, 16);
  const fallos = [];
  let n = 0;
  for (const t of TUTORIALES) for (const a of algoritmosDe(t)) {
    if ((a.puzzle || t.puzzle) !== 'square1') continue;
    n++;
    const nombre = `${t.id} · ${a.nombre}`;
    const datos = D.calcular(a.alg);
    if (!datos) { fallos.push(`${nombre}: sin diagrama`); continue; }
    for (const f of comprobarSquare1(D, datos, a.alg)) fallos.push(`${nombre}: ${f}`);
    for (const f of comprobarSvgSquare1(D, datos, svgDiagramaSquare1(D, datos), p.paleta)) fallos.push(`${nombre}: ${f}`);
    // lo que dice el tutorial (su efecto, escrito aparte)
    const ef = a.efecto.square1;
    const esquinas = datos.afectadas.filter((h) => D.huecos[h].ancho === 2).length;
    if (ef && (esquinas !== ef.esquinas || datos.afectadas.length - esquinas !== ef.aristas)) fallos.push(`${nombre}: dibuja ${esquinas} esquinas y ${datos.afectadas.length - esquinas} aristas, el tutorial dice ${ef.esquinas} y ${ef.aristas}`);
  }
  assert.deepEqual(fallos, [], fallos.join('\n'));
  assert.equal(n, 7);
  // casos conocidos: la paridad cambia UF y UB (dos puntas); el ciclo de tres aristas, tres flechas de una punta
  assert.match(D.calcular(SQUARE1.paridad).descripcion, /Cambian de sitio: UF ↔ UB\./);
  const ciclo = D.calcular(SQUARE1.cicloAristas);
  assert.equal(ciclo.flechas.length, 3);
  assert.ok(ciclo.flechas.every((f) => !f.doble));
  // colores personalizados: los de la paleta que se pase
  const paleta = p.paleta.map((c, k) => ({ ...c, hex: `#00000${k}` }));
  const svg = svgDiagramaSquare1(D, ciclo, { paleta });
  assert.deepEqual(comprobarSvgSquare1(D, ciclo, svg, paleta), []);
  assert.ok(!p.paleta.some((c) => svg.includes(`fill="${c.hex}"`)), 'usa la paleta pasada');
});

test('diagramas: Square-1, sabotaje (algoritmo cambiado, otro algoritmo, flechas al revés, pieza gris a color)', async () => {
  const p = await cargarPuzzle('square1');
  const D = crearDiagramasSquare1(p);
  const alg = SQUARE1.esquinasContiguas;
  const datos = D.calcular(alg);
  assert.deepEqual(comprobarSquare1(D, datos, alg), []);
  // un algoritmo cambiado (la capa de abajo del último giro, de -2 a 1): el diagrama de antes ya no vale
  const cambiado = alg.replace(/\(3,-2\)$/, '(3,1)');
  assert.notEqual(cambiado, alg);
  assert.ok(comprobarSquare1(D, datos, cambiado).length > 0, 'algoritmo cambiado');
  // el de las esquinas contiguas no vale para las de la diagonal
  assert.ok(comprobarSquare1(D, datos, SQUARE1.esquinasDiagonal).length > 0, 'otro algoritmo');
  const ciclo = D.calcular(SQUARE1.cicloAristas);
  const alReves = { ...ciclo, flechas: ciclo.flechas.map((f) => ({ ...f, de: f.a, a: f.de })) };
  assert.ok(comprobarSquare1(D, alReves, SQUARE1.cicloAristas).length > 0, 'flechas al revés');
  const menos = { ...ciclo, afectadas: ciclo.afectadas.slice(1) };
  assert.ok(comprobarSquare1(D, menos, SQUARE1.cicloAristas).length > 0, 'pieza de menos');
  const svg = svgDiagramaSquare1(D, datos).replace(/ fill="[^"]*" style="fill:var\(--color-diagrama-gris\)" data-gris="1"/, ` fill="${p.paleta[0].hex}"`);
  assert.ok(comprobarSvgSquare1(D, datos, svg, p.paleta).some((f) => f.includes('a color y no lo mueve')), 'pieza gris a color');
  const sinFlecha = svgDiagramaSquare1(D, datos).replace(/<g class="flecha"[^]*?<\/g>/, '');
  assert.ok(comprobarSvgSquare1(D, datos, sinFlecha, p.paleta).some((f) => f.startsWith('flechas')), 'flecha de menos');
});

// ---------- Shape mods con colores (Axis; diagrama propio: src/tutoriales/diagrama-shapemod.js) ----------
// Se comprueba por otro camino: la geometría 3D del puzzle (dónde acaba cada cara de cada centro, y el ángulo entre antes
// y después medido alrededor de su eje), no los contadores de giro del estado que usa el diagrama.

/** Giro de cada centro por la geometría, y las piezas que no son centros y cambian. @param {any} p @param {string} alg */
function girosPorGeometria(p, alg) {
  const caras = (e) => { const g = p.vista3D(e).geometria.pegatinas; return new Map(g.filter((q) => q.indice != null).map((q) => [q.indice, q])); };
  const antes = caras(p.estadoResuelto()), despues = caras(p.aplicarSecuencia(p.estadoResuelto(), p.parsear(alg)));
  const giros = {}, otras = new Set();
  for (const [i, a] of antes) {
    const d = despues.get(i);
    if (Math.hypot(...a.centro.map((x, k) => x - d.centro[k])) < 1e-6 && a.pieza === d.pieza) continue;
    const c = CENTROS[Number(a.pieza) - 20];
    if (!c || a.pieza !== d.pieza) { otras.add(a.pieza); continue; }
    // ángulo de a.centro a d.centro alrededor del eje (visto desde fuera, positivo = antihorario)
    const n = c.dir, proy = (v) => { const h = v.reduce((s, x, k) => s + x * n[k], 0); return v.map((x, k) => x - h * n[k]); };
    const u = proy(a.centro), w = proy(d.centro);
    const cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const g = Math.round((Math.atan2(cr.reduce((s, x, k) => s + x * n[k], 0), u.reduce((s, x, k) => s + x * w[k], 0)) * 180) / Math.PI);
    const giro = Math.abs(g) === 180 ? 'media' : g === 90 ? 'antihorario' : g === -90 ? 'horario' : `${g}°`;
    if (giros[c.cara] && giros[c.cara] !== giro) giros[c.cara] = 'incoherente'; else giros[c.cara] = giro;
  }
  return { giros, otras };
}

/** Fallos del diagrama (datos y SVG) de un algoritmo de centros. */
function comprobarShapeMod(p, datos, svg, alg, paleta = p.paleta) {
  const fallos = [];
  const { giros, otras } = girosPorGeometria(p, alg);
  if (otras.size) fallos.push(`cambian piezas que no son centros: ${[...otras]}`);
  const texto = (l) => l.map(([c, g]) => `${c}:${g}`).sort().join();
  const esperado = texto(Object.entries(giros));
  if (texto(datos.centros.map((c) => [c.cara, c.giro])) !== esperado) fallos.push(`datos ${texto(datos.centros.map((c) => [c.cara, c.giro]))} ≠ ${esperado}`);
  const marcas = [...svg.matchAll(/<g class="marca" data-centro="(\w)" data-giro="(\w+)"/g)].map((m) => [m[1], m[2]]);
  if (texto(marcas) !== esperado) fallos.push(`marcas ${texto(marcas)} ≠ ${esperado}`);
  // a color, solo esos centros (con los colores de la paleta que se pase); lo demás, en el gris del tema
  const aColor = new Set();
  for (const m of svg.matchAll(/<polygon\b[^>]*>/g)) {
    const c = /data-centro="(\w)"/.exec(m[0]), fill = (/ fill="([^"]+)"/.exec(m[0]) || [])[1];
    if (c) { aColor.add(c[1]); if (!paleta.some((x) => x.hex === fill)) fallos.push(`centro ${c[1]}: color ${fill}`); }
    else if (/data-gris="1"/.test(m[0]) ? !/style="fill:var\(--color-diagrama-gris\)"/.test(m[0]) : fill !== '#1b1c20') fallos.push(`cara ni gris ni plástico: ${m[0].slice(-120)}`);
  }
  if ([...aColor].sort().join() !== Object.keys(giros).sort().join()) fallos.push(`a color ${[...aColor]}, giran ${Object.keys(giros)}`);
  if (!/<title>[^<]+<\/title>/.test(svg)) fallos.push('sin <title>');
  return fallos;
}

/** El arco de una marca gira en pantalla en el sentido que dice (barrido del arco SVG: 1 = horario). */
const barridos = (svg) => [...svg.matchAll(/data-giro="(\w+)"><path d="M[^A]*A[\d.]+,[\d.]+ 0 \d (\d)/g)].map((m) => [m[1], m[2]]);

test('diagramas: Axis, los centros que giran (marca y sentido) contra la geometría del puzzle', async () => {
  const p = await cargarPuzzle('axis');
  let n = 0;
  for (const t of TUTORIALES) for (const a of algoritmosDe(t)) {
    if ((a.puzzle || t.puzzle) !== 'axis') continue;
    n++;
    const datos = calcularShapeMod(p, a.alg, { inicio: a.inicio });
    assert.ok(datos, `${a.nombre}: sin diagrama`);
    assert.deepEqual(comprobarShapeMod(p, datos, svgShapeMod(p, datos), a.alg), [], a.nombre);
  }
  assert.equal(n, 2);
  // los del tutorial: solo el centro de arriba, media vuelta; el de arriba y el de la derecha, un cuarto cada uno
  assert.deepEqual(calcularShapeMod(p, "R L' F B' U D' R D U' B F' L R' U'").centros, [{ cara: 'U', giro: 'antihorario' }, { cara: 'R', giro: 'horario' }]);
  const U2 = "U R L U2 R' L' U R L U2 R' L'";
  assert.deepEqual(calcularShapeMod(p, U2).centros, [{ cara: 'U', giro: 'media' }]);
  // cuartos de vuelta con sentido, en los dos lados del puzzle: conmutadores de centros en varias direcciones
  const M = "R L' F2 B2 R L' "; // deja las piezas en su sitio al rodearlo con el giro de la cara opuesta
  const cuartos = [`${M}U ${M}D'`, `${M}U' ${M}D`];
  const vistos = new Set();
  for (const alg of cuartos) {
    const datos = calcularShapeMod(p, alg);
    assert.ok(datos, `${alg}: mueve algo más que centros`);
    const svg = svgShapeMod(p, datos);
    assert.deepEqual(comprobarShapeMod(p, datos, svg, alg), [], alg);
    assert.equal(barridos(svg).length, datos.centros.length);
    for (const [giro, barrido] of barridos(svg)) assert.equal(barrido, giro === 'antihorario' ? '0' : '1', `${alg}: ${giro}`);
    for (const c of datos.centros) vistos.add(c.giro);
    // el caso: con el algoritmo, el resuelto
    assert.ok(p.estaResuelto(p.aplicarSecuencia(datos.caso, p.parsear(alg))));
  }
  assert.ok(vistos.has('horario') && vistos.has('antihorario'), [...vistos].join());
  // colores personalizados
  const paleta = p.paleta.map((c, k) => ({ ...c, hex: `#00000${k}` }));
  const datos = calcularShapeMod(p, U2);
  assert.deepEqual(comprobarShapeMod(p, datos, svgShapeMod(p, datos, { paleta }), U2, paleta), []);
});

test('diagramas: Axis, sabotaje (otro algoritmo, sentido cambiado, centro de menos, marca o color de menos)', async () => {
  const p = await cargarPuzzle('axis');
  const M = "R L' F2 B2 R L' ", alg = `${M}U ${M}D'`, contrario = `${M}U' ${M}D`;
  const datos = calcularShapeMod(p, alg), svg = svgShapeMod(p, datos);
  assert.deepEqual(comprobarShapeMod(p, datos, svg, alg), []);
  assert.ok(comprobarShapeMod(p, datos, svg, contrario).length > 0, 'el diagrama de otro algoritmo');
  const alReves = { ...datos, centros: datos.centros.map((c) => ({ ...c, giro: c.giro === 'horario' ? 'antihorario' : 'horario' })) };
  assert.ok(comprobarShapeMod(p, alReves, svgShapeMod(p, alReves), alg).length > 0, 'sentido cambiado');
  const menos = { ...datos, centros: datos.centros.slice(1) };
  assert.ok(comprobarShapeMod(p, menos, svgShapeMod(p, menos), alg).length > 0, 'centro de menos');
  assert.ok(comprobarShapeMod(p, datos, svg.replace(/<g class="marca"[^]*?<\/g>/, ''), alg).length > 0, 'marca de menos');
  // un algoritmo que mueve piezas no tiene diagrama de centros, ni el que no hace nada
  assert.equal(calcularShapeMod(p, 'U'), null);
  assert.equal(calcularShapeMod(p, "U U'"), null);
});
