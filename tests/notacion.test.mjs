// Dibujos de la notación de los tutoriales (sesión «notación con flechas»). Regla general: todo tutorial con algoritmos
// tiene dibujado cada giro que usa. Y en cada dibujo, lo que va a color y la flecha son el giro de verdad: se lee la
// flecha del SVG, se deshace la proyección, se mide cuánto y hacia dónde gira alrededor de su eje, se giran con eso las
// pegatinas a color y tiene que salir, posición a posición, lo que da el modelo al aplicar el giro (aplicarMovimiento, no
// giro3D). Sabotajes: una flecha al revés o una pieza de menos tienen que fallar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUTORIALES } from '../src/tutoriales/indice.js';
import { cargarPuzzle } from '../src/puzzles/index.js';
import { calcularGiro, svgGiro, elegirVista, VISTA_MINIMA } from '../src/tutoriales/diagrama-giro.js';
import { giroEnPalabras } from '../src/tutoriales/giro-palabras.js';
import { compararFotos } from '../src/core/modelo3d.js';
import { rotacion, dot, cruz, res, sum, esc, centroide } from '../src/core/geometria.js';

/** Los algoritmos de un tutorial. @param {import('../src/core/tipos.js').Tutorial} t */
const algoritmosDe = (t) => t.partes.flatMap((x) => x.etapas.flatMap((et) => [...(et.algoritmos || []), ...((et.tabla && et.tabla.algoritmos) || [])]));
/** Los grupos de giros dibujados. */
const gruposDe = (t) => (t.notacion ? [{ giros: t.notacion.giros, puzzle: t.puzzle }, ...(t.notacion.otros || []).map((o) => ({ giros: o.giros, puzzle: o.puzzle || t.puzzle }))] : []);

/** Giros que usan los algoritmos de un tutorial y no están dibujados con su puzzle. */
async function sinDibujo(t) {
  const dibujados = new Set(gruposDe(t).flatMap((g) => g.giros.map((x) => `${g.puzzle}: ${x}`)));
  const faltan = new Set();
  for (const a of algoritmosDe(t)) {
    const id = a.puzzle || t.puzzle, p = await cargarPuzzle(id);
    for (const m of p.parsear(a.alg)) if (!dibujados.has(`${id}: ${m}`)) faltan.add(`${id}: ${m}`);
  }
  return [...faltan];
}

/** El estado con cada pegatina distinta, si es una lista (así no se escapa un giro entre pegatinas del mismo color). */
const distinto = (p, e) => (Array.isArray(e) ? e.map((c, i) => (c < 0 ? c : i)) : e);

/** Las flechas de un SVG: los puntos del arco y el vértice de la punta. */
function flechasDe(svg) {
  return [...svg.matchAll(/<g class="flecha-giro"[^>]*data-arco="([^"]*)">(.*?)<\/g>/g)].map((m) => {
    const trazos = [...m[2].matchAll(/ d="M(-?[\d.]+),(-?[\d.]+)/g)];
    const ultimo = trazos[trazos.length - 1];
    return { arco: m[1].split(' ').map((q) => q.split(',').map(Number)), punta: [Number(ultimo[1]), Number(ultimo[2])] };
  });
}

/** Ángulo (con signo) que recorre un arco del dibujo alrededor del eje de su flecha, deshaciendo la proyección. */
function anguloDibujado(arco, f, cam) {
  const ez = dot(f.eje, cam.z);
  assert.ok(Math.abs(ez) > 0.02, 'el giro se ve de canto: no se puede leer la flecha');
  const v = arco.map(([x, y]) => {
    const enPantalla = sum(esc(cam.x, x), esc(cam.y, -y));
    const h = f.altura + dot(f.centro, f.eje);
    const q = sum(enPantalla, esc(cam.z, (h - dot(enPantalla, f.eje)) / ez)); // en el plano del arco
    return res(q, sum(f.centro, esc(f.eje, f.altura)));
  });
  let a = 0;
  for (let i = 1; i < v.length; i++) a += Math.atan2(dot(cruz(v[i - 1], v[i]), f.eje), dot(v[i - 1], v[i]));
  return a;
}

/** Fallo del dibujo de un giro (null si es el del modelo). */
function comprobarDibujo(p, estado, giro, datos, svg) {
  const flechas = flechasDe(svg);
  if (!flechas.length || flechas.length !== datos.flechas.length) return 'faltan flechas';
  // lo que va a color en el SVG es lo que mueve (de lo que se ve)
  for (const m of svg.matchAll(/data-k="(\d+)"( data-mueve="1")?/g)) if (!!m[2] !== datos.mueve.has(Number(m[1]))) return `la pegatina ${m[1]} no va como toca`;
  // y a color de verdad: cada pegatina que se mueve, con el suyo
  for (const m of svg.matchAll(/ (fill|style)="([^"]*)"[^>]*data-k="(\d+)" data-mueve="1"/g)) {
    const k = Number(m[3]);
    if (!datos.foto.geometria.pegatinas[k].sinPegatina && m[2] !== p.paleta[datos.foto.colores[k]].hex) return `la pegatina ${k} se mueve y no va con su color`;
  }
  let e = distinto(p, estado);
  // (Mixup: la forma del dibujo sale de los colores; con pegatinas distintas sería otra)
  if (p.vista3D(e).geometria.pegatinas.length !== datos.foto.geometria.pegatinas.length) e = estado;
  const antes = p.vista3D(e), despues = p.vista3D(p.aplicarSecuencia(e, p.parsear(giro)));
  const pegs = antes.geometria.pegatinas;
  const centros = pegs.map((q) => (q.centro || centroide(q.puntos)).slice());
  const giradas = new Set();
  for (const [i, f] of datos.flechas.entries()) {
    const { arco, punta } = flechas[i];
    const fin = arco[arco.length - 1];
    if (Math.hypot(fin[0] - punta[0], fin[1] - punta[1]) > 0.02) return 'la punta no está al final del arco';
    const rot = rotacion(f.eje, anguloDibujado(arco, f, datos.camara));
    for (const k of f.pegatinas) { if (giradas.has(k)) return 'una pegatina con dos flechas'; giradas.add(k); centros[k] = sum(f.centro, rot(res(centros[k], f.centro))); }
  }
  if (giradas.size !== datos.mueve.size || [...giradas].some((k) => !datos.mueve.has(k))) return 'lo que va a color no es lo que giran las flechas';
  return compararFotos(centros, antes.colores, despues, 2e-3); // (los puntos del SVG van redondeados)
}

/** El sentido y los grados que tiene que decir el texto de un giro, por su notación. */
function esperado(id, giro) {
  if (id === 'square1' && giro !== '/') return giro.slice(1, -1).split(',').map(Number).filter(Boolean).map((n) => ({ grados: Math.abs(n) * 30, horario: n > 0 }));
  return [{ horario: !giro.endsWith("'") }];
}

/** Hacia dónde cae cada palabra de los nombres de las capas: eje y signo. */
const DONDE = /** @type {const} */ ([[/arriba/, 1, 1], [/abajo/, 1, -1], [/derecha/, 0, 1], [/izquierda/, 0, -1], [/delante/, 2, 1], [/detrás/, 2, -1]]);
const cuenta = {};
for (const t of TUTORIALES) {
  test(`tutorial ${t.id}: cada giro que usan sus algoritmos está dibujado en la notación`, async () => {
    assert.ok(t.notacion, 'sin notación');
    assert.deepEqual(await sinDibujo(t), []);
    const todos = gruposDe(t).flatMap((g) => g.giros.map((x) => `${g.puzzle}: ${x}`));
    assert.equal(new Set(todos).size, todos.length, 'giros repetidos');
    cuenta[t.id] = todos.length;
  });
  test(`tutorial ${t.id}: en cada dibujo, lo que va a color y la flecha son el giro del modelo`, async () => {
    const fallos = [];
    for (const { giros, puzzle } of gruposDe(t)) {
      const p = await cargarPuzzle(puzzle);
      const base = puzzle === t.puzzle && t.vista ? p.aplicarSecuencia(p.estadoResuelto(), p.parsear(t.vista)) : p.estadoResuelto();
      const vistos = new Map(), dichos = new Map();
      for (const g of giros) {
        const datos = calcularGiro(p, g, base);
        const svg = svgGiro(p, datos);
        const mal = comprobarDibujo(p, base, g, datos, svg);
        if (mal) fallos.push(`${puzzle} ${g}: ${mal}`);
        if (vistos.has(svg)) fallos.push(`${puzzle} ${g}: el mismo dibujo que ${vistos.get(svg)}`);
        vistos.set(svg, g);
        if (!/data-mueve/.test(svg)) fallos.push(`${puzzle} ${g}: no se ve nada de lo que se mueve`);
        // punta doble: 144° o más
        if ((svg.match(/data-doble/g) || []).length !== datos.flechas.filter((f) => Math.abs(f.angulo) > 2.5).length) fallos.push(`${puzzle} ${g}: punta doble`);
        // el texto dice el sentido que dice la notación
        const { largo, corto } = giroEnPalabras(p.id, g, datos);
        const cortas = corto.replace(/, visto desde (detrás|abajo)$/, '').split(', ');
        datos.flechas.forEach((f, i) => {
          // el pie del dibujo: los grados y el sentido de su flecha
          const grados = Math.round(Math.abs(f.angulo) * 180 / Math.PI), sentido = (grados === 180 && puzzle !== 'puppet-v2') || /^[xyz]/.test(g) ? '' : f.angulo < 0 ? ' horario' : ' antihorario';
          if (cortas[i].replace(/^(arriba|abajo) /, '') !== `${grados}°${sentido}`) fallos.push(`${puzzle} ${g}: al pie «${corto}»`);
          // y el nombre de la capa, hacia donde está de verdad
          const capa = largo.split('; ')[i].split(/, (?:un|dos|tres|cinco|media)/)[0];
          if (DONDE.some(([palabra, k, signo]) => palabra.test(capa) && f.eje[k] * signo < 0.05)) fallos.push(`${puzzle} ${g}: «${capa}» y está en ${f.eje.map((x) => x.toFixed(2))}`);
        });
        if (dichos.has(largo)) fallos.push(`${puzzle} ${g}: se explica igual que ${dichos.get(largo)}`);
        dichos.set(largo, g);
        const partes = largo.replace(/ \(dibujado desde (detrás|abajo)\)$/, '').split('; ');
        esperado(p.id, g).forEach((x, i) => {
          const cubo = /^[xyz]/.test(g);
          const bien = cubo ? partes[i].endsWith(`como ${{ x: 'R', y: 'U', z: 'F' }[g[0]]}${g.slice(1)}`)
            : /media vuelta$/.test(partes[i]) || partes[i].endsWith(x.horario ? ' en sentido horario' : ' en sentido antihorario');
          if (!bien) fallos.push(`${puzzle} ${g}: «${largo}»`);
          if (x.grados && Math.round(Math.abs(datos.flechas[i].angulo) * 180 / Math.PI) !== x.grados) fallos.push(`${puzzle} ${g}: grados`);
        });
      }
    }
    assert.deepEqual(fallos, []);
  });
}

/** Parte de la capa que enseña un dibujo, leída del SVG: lo que va a color entre la superficie de verdad de la capa. */
function capaALaVista(datos, svg) {
  const pegs = datos.foto.geometria.pegatinas;
  const area = (pts) => Math.hypot(...pts.reduce((s, a, i) => sum(s, cruz(a, pts[(i + 1) % pts.length])), [0, 0, 0])) / 2;
  const cuenta = (k) => pegs[k].puntos.length > 2 && !pegs[k].sinPegatina;
  let visto = 0;
  for (const m of svg.matchAll(/<polygon points="([^"]*)"[^>]*data-k="(\d+)" data-mueve="1"/g)) if (cuenta(Number(m[2]))) visto += area(m[1].split(' ').map((q) => [...q.split(',').map(Number), 0]));
  return visto / [...datos.mueve].filter(cuenta).reduce((s, k) => s + area(pegs[k].puntos), 0);
}

// Sesión «remates del repaso»: ningún dibujo casi sin capa, tampoco en los tutoriales que vengan. El umbral es el mismo
// para todos y se mide en el SVG, no con la función que elige el lado.
test('notación: cada dibujo enseña al menos la décima parte de su capa; si no, desde detrás o desde abajo, y se dice', async () => {
  const fallos = [], cambian = new Set();
  for (const t of TUTORIALES) for (const { giros, puzzle } of gruposDe(t)) {
    const p = await cargarPuzzle(puzzle);
    const base = puzzle === t.puzzle && t.vista ? p.aplicarSecuencia(p.estadoResuelto(), p.parsear(t.vista)) : p.estadoResuelto();
    for (const g of giros) {
      const datos = calcularGiro(p, g, base), svg = svgGiro(p, datos), { largo, corto } = giroEnPalabras(p.id, g, datos);
      const { visto } = elegirVista(datos.foto, datos.mueve);
      const ve = capaALaVista(datos, svg), donde = `${puzzle} ${g}`;
      if (ve < 0.1) fallos.push(`${donde}: solo se ve el ${(100 * ve).toFixed(1)} % de la capa`);
      if (Math.abs(ve - visto[datos.desde]) > 0.01) fallos.push(`${donde}: se ve ${ve} y se midió ${visto[datos.desde]}`);
      // solo se cambia de lado si hace falta
      if (datos.desde && visto[''] >= 0.1) fallos.push(`${donde}: cambia de lado sin hacer falta`);
      if (datos.desde) cambian.add(`${puzzle} ${g.replace(/['2]+$/, '')} ${datos.desde}`);
      if (/desde (detrás|abajo)/.exec(corto)?.[1] !== (datos.desde || undefined) || /dibujado desde (detrás|abajo)/.exec(largo)?.[1] !== (datos.desde || undefined)) fallos.push(`${donde}: no dice desde dónde se ve: «${corto}», «${largo}»`);
      // la cámara está donde se dice, con lo de arriba arriba, y no es un espejo (la flecha iría al revés)
      const { x, y, z } = datos.camara, { desde: d, arriba } = datos.foto.geometria.camara;
      if (Math.hypot(...res(cruz(x, y), z)) > 1e-9 || dot(y, arriba) <= 0) fallos.push(`${donde}: cámara en espejo o del revés`);
      const alto = dot(z, arriba) * dot(d, arriba) > 0, llano = (v) => res(v, esc(arriba, dot(v, arriba) / dot(arriba, arriba)));
      if (alto === (datos.desde === 'abajo') || (dot(llano(z), llano(d)) > 0) === (datos.desde === 'detrás')) fallos.push(`${donde}: la cámara no está donde se dice (${datos.desde || 'la de siempre'})`);
    }
  }
  assert.equal(VISTA_MINIMA, 0.1);
  assert.deepEqual(fallos, []);
  for (const x of ['megaminx D abajo', 'megaminx BL detrás', 'megaminx DBL detrás', 'megaminx B detrás', 'pyraminx b detrás', 'pyraminx B detrás', 'skewb B detrás', 'clover DB detrás']) assert.ok(cambian.has(x), `${x}: ${[...cambian].join(', ')}`);
  assert.ok(![...cambian].some((x) => /^(2x2|3x3) /.test(x)), 'el 2x2 y el 3x3, desde donde siempre');
  console.log(`desde otro lado: ${[...cambian].join(', ')}`);
});

test('notación: los consejos de bandaged dibujan los 18 giros (los algoritmos de «Con tu cubo» pueden usar cualquiera)', () => {
  const g = new Set(gruposDe(TUTORIALES.find((t) => t.id === 'bandaged')).flatMap((x) => x.giros));
  for (const c of 'URFDLB') for (const s of ['', "'", '2']) assert.ok(g.has(c + s), c + s);
});

test('notación: con palabras, como se lee', async () => {
  const dice = async (id, g) => { const p = await cargarPuzzle(id); return giroEnPalabras(id, g, calcularGiro(p, g)).largo; };
  assert.equal(await dice('3x3', 'R'), 'la cara derecha, un cuarto de vuelta en sentido horario');
  assert.equal(await dice('3x3', "L'"), 'la cara izquierda, un cuarto de vuelta en sentido antihorario');
  assert.equal(await dice('6x6', '3Uw2'), 'las tres capas de arriba, media vuelta');
  assert.equal(await dice('3x3', "x'"), "el cubo entero, un cuarto de vuelta, como R'");
  assert.equal(await dice('megaminx', "R2'"), 'la cara derecha, dos quintos de vuelta (144°) en sentido antihorario');
  assert.equal(await dice('pyraminx', 'u'), 'solo la punta de arriba, un tercio de vuelta (120°) en sentido horario');
  assert.equal(await dice('square1', '(3,-4)'), 'la capa de arriba, un cuarto de vuelta en sentido horario; la capa de abajo, un tercio de vuelta (120°) en sentido antihorario');
  assert.equal(await dice('clover', 'UF'), 'la arista entre la cara de arriba y la de delante, media vuelta');
  // 45° (Mixup: sin tutorial todavía, pero su dibujo ya vale)
  const p = await cargarPuzzle('mixup'), d = calcularGiro(p, 'M');
  assert.equal(comprobarDibujo(p, p.estadoResuelto(), 'M', d, svgGiro(p, d)), null);
});

test('notación (sabotaje): una flecha al revés, una pieza de menos o un giro sin dibujar fallan', async () => {
  for (const [id, giros] of [['3x3', ['R', "R'", 'x']], ['pyraminx', ['U', 'r', 'B', "b'"]], ['skewb', ['B', "B'"]], ['megaminx', ["R2'", 'U', 'D', "D2'", 'BL', "DBL'"]], ['square1', ['(3,0)', '(1,-5)']], ['fto', ['BL']], ['axis', ['F']], ['clover', ['UF']]]) {
    const p = await cargarPuzzle(id), e = p.estadoResuelto();
    for (const g of giros) {
      const d = calcularGiro(p, g), svg = svgGiro(p, d);
      assert.equal(comprobarDibujo(p, e, g, d, svg), null, `${id} ${g}`);
      if (id !== 'clover') { // (media vuelta: igual en los dos sentidos)
        const reves = { ...d, flechas: d.flechas.map((f, i) => (i ? f : { ...f, puntos: f.puntos.slice().reverse() })) };
        assert.ok(comprobarDibujo(p, e, g, reves, svgGiro(p, reves)), `${id} ${g}: una flecha al revés pasa`);
      }
      const pegs = d.foto.geometria.pegatinas;
      const f0 = d.flechas[0], quitada = pegs[f0.pegatinas.find((k) => !pegs[k].sinPegatina && Math.hypot(...cruz(pegs[k].centro, f0.eje)) > 0.1)].pieza;
      const sin = f0.pegatinas.filter((k) => pegs[k].pieza !== quitada);
      const menos = { ...d, flechas: [{ ...f0, pegatinas: sin }, ...d.flechas.slice(1)] };
      menos.mueve = new Set(menos.flechas.flatMap((f) => f.pegatinas));
      assert.ok(comprobarDibujo(p, e, g, menos, svgGiro(p, menos)), `${id} ${g}: con una pieza de menos pasa`);
    }
  }
  const t = TUTORIALES.find((x) => x.id === 'skewb');
  assert.deepEqual(await sinDibujo({ ...t, notacion: { ...t.notacion, giros: t.notacion.giros.filter((g) => g !== "B'") } }), ["skewb: B'"]);
  assert.ok((await sinDibujo({ ...t, notacion: undefined })).length > 0);
});

test('notación: cuántos dibujos hay por tutorial', () => { console.log(`dibujos: ${JSON.stringify(cuenta)}`); });
