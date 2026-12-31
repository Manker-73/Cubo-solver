// Diseño (noche 11): rutas de las secciones y contraste de los colores de los dos temas.
// Sin navegador: lee src/app/estilos.css, src/app/tailwind.css (sesión «portada nueva»), src/app/secciones.js y
// src/app/portada.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECCIONES, leerRuta, hashDe, disponible, etiquetaHerramienta, tutorialDe } from '../src/app/secciones.js';
import * as CLASES from '../src/app/clases.js';
import { htmlTarjetas, puzzlesDeSeccion, etiquetaHeroe, scrambleDeEjemplo, ESTILO_TARJETA, BOTON_SECCION } from '../src/app/portada.js';
import { REGISTRO, BANDAGED } from '../src/puzzles/index.js';
import { rngConSemilla } from '../src/core/rng.js';
import { buscarRedundancia } from '../src/core/scramble.js';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---------- Rutas ----------
test('diseño: rutas de las secciones (leerRuta / hashDe)', () => {
  assert.deepEqual(leerRuta('', ''), { seccion: 'portada', redirigir: false });
  assert.deepEqual(leerRuta('#/', ''), { seccion: 'portada' });
  assert.deepEqual(leerRuta('#/como-funciona', ''), { seccion: 'portada', ancla: 'como-funciona' });
  // partes de la portada con ruta (sesión «portada nueva»); sin la barra no son rutas
  assert.deepEqual(leerRuta('#/puzzles', ''), { seccion: 'portada', ancla: 'puzzles' });
  assert.deepEqual(leerRuta('#/funciones', ''), { seccion: 'portada', ancla: 'funciones' });
  assert.deepEqual(leerRuta('#/puzzles/3x3', ''), { seccion: 'portada', redirigir: true });
  assert.deepEqual(leerRuta('#puzzles', ''), { seccion: 'portada', redirigir: true });
  assert.deepEqual(leerRuta('#/wca', ''), { seccion: 'wca', puzzle: null });
  assert.deepEqual(leerRuta('#/wca/megaminx', ''), { seccion: 'wca', puzzle: 'megaminx' });
  assert.deepEqual(leerRuta('#/bandaged', ''), { seccion: 'bandaged', consulta: '' });
  // Cuboides (noche 15): como WCA Puzzles; desde la sesión «nombres en español», en #/cuboides
  assert.deepEqual(leerRuta('#/cuboides', ''), { seccion: 'cuboids', puzzle: null });
  assert.deepEqual(leerRuta('#/cuboides/3x3x2', ''), { seccion: 'cuboids', puzzle: '3x3x2' });
  assert.equal(hashDe({ seccion: 'cuboids', puzzle: '2x2x3' }), '#/cuboides/2x2x3');
  assert.equal(hashDe({ seccion: 'cuboids' }), '#/cuboides');
  assert.equal(hashDe({ seccion: 'others', puzzle: 'clover' }), '#/otros/clover');
  // (sesión «Siamese Cubes») #/siameses con el id interno siamese
  assert.deepEqual(leerRuta('#/siameses/siamese6', ''), { seccion: 'siamese', puzzle: 'siamese6' });
  assert.equal(hashDe({ seccion: 'siamese', puzzle: 'siamese3' }), '#/siameses/siamese3');
  // Shape Mods (noche 16)
  assert.deepEqual(leerRuta('#/shapemods', ''), { seccion: 'shapemods', puzzle: null });
  assert.deepEqual(leerRuta('#/shapemods/axis', ''), { seccion: 'shapemods', puzzle: 'axis' });
  assert.equal(hashDe({ seccion: 'shapemods', puzzle: 'mirror' }), '#/shapemods/mirror');
  assert.deepEqual(leerRuta('#/bandaged?bloqueos=UFR.UF', ''), { seccion: 'bandaged', consulta: 'bloqueos=UFR.UF' });
  // enlaces antiguos
  assert.deepEqual(leerRuta('#bloqueos=U.UF-DB.DBL', ''), { seccion: 'bandaged', consulta: 'bloqueos=U.UF-DB.DBL', antigua: true });
  assert.deepEqual(leerRuta('#firma=40000000000', ''), { seccion: 'bandaged', consulta: 'firma=40000000000', antigua: true });
  assert.deepEqual(leerRuta('', '?firma=300C0000000C03'), { seccion: 'bandaged', consulta: 'firma=300C0000000C03', antigua: true });
  assert.deepEqual(leerRuta('', '?bloqueos=UFR.UF'), { seccion: 'bandaged', consulta: 'bloqueos=UFR.UF', antigua: true });
  // bloqueadas y desconocidas: a la portada
  for (const s of SECCIONES.filter((x) => x.estado === 'bloqueada')) {
    assert.deepEqual(leerRuta(`#/${s.id}`, ''), { seccion: 'portada', redirigir: true }, s.id);
    assert.equal(disponible(s.id), false);
  }
  assert.deepEqual(leerRuta('#/nada', ''), { seccion: 'portada', redirigir: true });
  // un «%» suelto (enlace cortado) no es un error: se queda como está, y será un puzzle desconocido
  assert.deepEqual(leerRuta('#/wca/%', ''), { seccion: 'wca', puzzle: '%' });
  assert.deepEqual(leerRuta('#/wca/%E0', ''), { seccion: 'wca', puzzle: '%E0' });
  assert.deepEqual(leerRuta('#/tutoriales/%', ''), { seccion: 'tutorials', puzzle: '%' });
  assert.deepEqual(leerRuta('#/%', ''), { seccion: 'portada', redirigir: true });
  assert.deepEqual(leerRuta('#algo', ''), { seccion: 'portada', redirigir: true });
  // ida y vuelta
  for (const r of [{ seccion: 'portada' }, { seccion: 'wca', puzzle: '3x3' }, { seccion: 'cuboids', puzzle: '3x3x1' }, { seccion: 'shapemods', puzzle: 'axis' }, { seccion: 'bandaged', consulta: 'bloqueos=UFR.UF' }]) {
    const h = hashDe(r);
    const v = leerRuta(h, '');
    assert.equal(v.seccion, r.seccion, h);
    if (r.puzzle) assert.equal(v.puzzle, r.puzzle);
    if (r.consulta) assert.equal(v.consulta, r.consulta);
  }
  // Tutoriales (sesión «Tutorials»): índice, un tutorial y los enlaces de los tutoriales a las herramientas
  assert.deepEqual(leerRuta('#/tutoriales', ''), { seccion: 'tutorials', puzzle: null });
  assert.deepEqual(leerRuta('#/tutoriales/3x3', ''), { seccion: 'tutorials', puzzle: '3x3' });
  assert.equal(hashDe({ seccion: 'tutorials', puzzle: 'bandaged' }), '#/tutoriales/bandaged');
  assert.equal(hashDe({ seccion: 'tutorials' }), '#/tutoriales');
  assert.deepEqual(leerRuta('#/wca/3x3?caso=R%20U', ''), { seccion: 'wca', puzzle: '3x3', consulta: 'caso=R%20U' });
  assert.deepEqual(leerRuta('#/wca/3x3', ''), { seccion: 'wca', puzzle: '3x3' });
  assert.equal(tutorialDe('wca', '3x3'), '3x3');
  assert.equal(tutorialDe('wca', 'fto'), 'fto');
  assert.equal(tutorialDe('others', 'kilominx'), null);
  assert.equal(tutorialDe('bandaged', '3x3'), 'bandaged');
  assert.equal(tutorialDe('cuboids', 'superfloppy'), 'cuboids');
  assert.equal(tutorialDe('others', 'clover'), 'clover');
  // la lista de secciones: ids únicos y las disponibles (Cuboids desde la noche 15, Others desde la 19)
  assert.equal(new Set(SECCIONES.map((s) => s.id)).size, SECCIONES.length);
  assert.deepEqual(SECCIONES.filter((s) => s.estado === 'disponible').map((s) => s.id), ['wca', 'bandaged', 'shapemods', 'cuboids', 'others', 'siamese', 'tutorials']);
  assert.ok(SECCIONES.every((s) => ['disponible', 'bloqueada'].includes(s.estado)));
});

// ---------- Contraste ----------
const lum = (hex) => {
  const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Colores con significado de las herramientas (sesión «herramientas con el estilo nuevo»): un solo juego de tokens.
// El @theme de tailwind.css los define para el tema oscuro (--color-fondo: var(--color-ink-950)…) y el bloque
// :root[data-theme="light"] los cambia para el claro; cada uno es un color de la paleta (oklch). estilos.css no
// define colores: los usa.
function temasHerramientas() {
  const css = fs.readFileSync(path.join(raiz, 'src/app/tailwind.css'), 'utf8');
  const paleta = coloresTailwind();
  const refs = (cuerpo) => Object.fromEntries([...cuerpo.matchAll(/--color-([a-z0-9-]+):\s*var\(--color-([a-z0-9-]+)\)\s*;/g)].map((m) => [m[1], m[2]]));
  const tema = css.slice(css.indexOf('@theme'), css.indexOf('\n}\n', css.indexOf('@theme')));
  const i = css.indexOf(':root[data-theme="light"] {');
  assert.ok(i >= 0, 'bloque del tema claro en tailwind.css');
  const oscuro = refs(tema), claro = { ...oscuro, ...refs(css.slice(i, css.indexOf('}', i))) };
  const resolver = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => { assert.ok(paleta[v], `--color-${k}: --color-${v} no es de la paleta`); return [k, paleta[v]]; }));
  return { oscuro: resolver(oscuro), claro: resolver(claro), refs: { oscuro, claro } };
}

// Pares de texto / fondo que usan las herramientas (texto normal: 4,5:1 como mínimo en los dos temas).
const PARES = [
  ['tinta', 'fondo'], ['tinta', 'superficie'], ['tinta', 'realce'], ['tinta', 'acento-suave'], ['tinta', 'lienzo'], ['tinta', 'raya-1'], ['tinta', 'raya-2'],
  ['tenue', 'fondo'], ['tenue', 'superficie'], ['tenue', 'realce'], ['tenue', 'acento-suave'], ['tenue', 'lienzo'], ['tenue', 'raya-1'], ['tenue', 'raya-2'],
  ['acento-texto', 'fondo'], ['acento-texto', 'superficie'], ['acento-texto', 'realce'], // etiquetas, enlaces, «Copiar», «Inicio»
  ['acento-tinta', 'acento'], ['acento-tinta', 'acento-hover'],  // botones principales, chip elegido, paso actual
  ['fondo', 'tinta'],                                          // (inverso)
  ['error', 'error-suave'], ['ok', 'ok-suave'], ['tinta', 'error-suave'], ['tinta', 'ok-suave'],
  ['error', 'superficie'], ['ok', 'superficie'],               // mensajes de «Colocar piezas» sobre su panel
];

test('diseño: contraste ≥ 4,5:1 de cada par de texto y fondo de las herramientas en los temas oscuro y claro', () => {
  const temas = temasHerramientas();
  // los colores pedidos (sesión «herramientas con el estilo nuevo», propuesta 2): fondo ink-950 / paper-50 y
  // paneles ink-900 / paper-100, como la portada
  assert.equal(temas.refs.oscuro.fondo, 'ink-950');
  assert.equal(temas.refs.oscuro.superficie, 'ink-900');
  assert.equal(temas.refs.claro.fondo, 'paper-50');
  assert.equal(temas.refs.claro.superficie, 'paper-100');
  assert.equal(temas.refs.oscuro.acento, 'cube-blue');
  const fallos = [];
  for (const [nombre, v] of Object.entries({ oscuro: temas.oscuro, claro: temas.claro })) {
    for (const [t, f] of PARES) {
      assert.ok(v[t] && v[f], `${nombre}: falta --color-${t} o --color-${f}`);
      const c = contraste(v[t], v[f]);
      if (c < 4.5) fallos.push(`${nombre}: --color-${t} (${v[t]}) sobre --color-${f} (${v[f]}) = ${c.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(fallos, [], 'contraste insuficiente');
  // comprobación de la fórmula: negro sobre blanco = 21:1, iguales = 1:1
  assert.equal(contraste('#000000', '#ffffff').toFixed(1), '21.0');
  assert.equal(contraste('#7d97ff', '#7d97ff'), 1);
});

test('diseño: un solo juego de colores (estilos.css no define colores propios: usa los del @theme)', () => {
  const css = fs.readFileSync(path.join(raiz, 'src/app/estilos.css'), 'utf8');
  // ninguna variable de color con un valor escrito (#…, rgb(), oklch()) salvo las transparencias que no son de la paleta
  const propias = [...css.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{3,8}|oklch\(|hsl\()/gi)].map((m) => m[1]);
  assert.deepEqual(propias, []);
  // y todo color con significado que usa existe en el tema
  const { oscuro } = temasHerramientas();
  const usados = new Set([...css.matchAll(/var\(--color-([a-z0-9-]+)/g)].map((m) => m[1]));
  const paleta = coloresTailwind();
  assert.deepEqual([...usados].filter((k) => !oscuro[k] && !paleta[k]), []);
});

// Herramientas (sesión «herramientas con el estilo nuevo»): componentes de Tailwind compartidos.
const FICHEROS_HERRAMIENTAS = ['src/app/plantilla.html', 'src/app/clases.js', 'src/app/main.js', 'src/app/bloqueos-ui.js', 'src/app/colocar-ui.js', 'src/app/colores-ui.js'];

test('diseño: los colores de texto de las herramientas tienen su par en el test de contraste', () => {
  const { oscuro } = temasHerramientas();
  const fuentes = FICHEROS_HERRAMIENTAS.map((f) => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
  const textos = new Set([...fuentes.matchAll(/(?<![\w-])(?:[a-z-]+:)*text-([a-z]+(?:-[a-z0-9]+)*)(?![\w/-])/g)].map((m) => m[1]).filter((x) => oscuro[x]));
  assert.ok(textos.has('tenue') && textos.has('acento-tinta'));
  const conPar = new Set(PARES.map((p) => p[0]));
  assert.deepEqual([...textos].filter((x) => !conPar.has(x)), []);
  // y ninguna clase de color de la paleta con dark: en las herramientas (los colores con significado ya cambian
  // con el tema; un dark: suelto sería un color sin su par del otro tema)
  const herramienta = fs.readFileSync(path.join(raiz, 'src/app/plantilla.html'), 'utf8').split('id="herramienta"')[1].split('</main>')[0];
  const js = FICHEROS_HERRAMIENTAS.filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
  assert.doesNotMatch(herramienta + js, /\bdark:(text|bg|border)-/);
});

test('diseño: la plantilla usa las mismas clases que clases.js para los botones, paneles y campos', () => {
  const html = fs.readFileSync(path.join(raiz, 'src/app/plantilla.html'), 'utf8');
  const herramienta = html.slice(html.indexOf('id="herramienta"'), html.indexOf('</main>'));
  const cadenas = Object.values(CLASES).filter((v) => typeof v === 'string');
  // cada botón de la herramienta (salvo los del interruptor 2D/3D) lleva una cadena entera de clases.js
  const botones = [...herramienta.matchAll(/<button [^>]*class="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(botones.length >= 30, `${botones.length} botones`);
  const sueltos = botones.filter((c) => !cadenas.some((k) => c === k || c.startsWith(k + ' ')));
  assert.deepEqual(sueltos, []);
  for (const id of ['panel-scramble', 'panel-resolver', 'panel-bloqueos']) assert.match(herramienta, new RegExp(`<section class="${CLASES.PANEL}[^"]*"[^>]*id="${id}"`), id);
  // todas las clases van enteras: ninguna termina en - ni tiene ${…} dentro de un nombre
  for (const v of cadenas) assert.doesNotMatch(v, /(^|\s)[\w:[\]-]*-(\s|$)/, v);
  // los mapas por estado, completos
  for (const t of ['tenue', 'acento', 'ok', 'aviso', 'error', '', 'actual']) assert.ok(CLASES.FASE[t] && CLASES.MOV[t], t);
  for (const t of ['error', 'ok', 'info', 'aviso']) assert.match(CLASES.MENSAJE[t], new RegExp(`^mensaje ${t} `));
  assert.equal(CLASES.tonoFase('centros'), 'acento');
  assert.equal(CLASES.tonoFase('nueva'), '');
});

test('diseño: etiqueta de cada herramienta («WCA · 3x3»)', () => {
  assert.equal(etiquetaHerramienta('wca', '3x3'), 'WCA · 3x3');
  assert.equal(etiquetaHerramienta('bandaged', '4x4'), 'Bandaged · 4x4');
  assert.equal(etiquetaHerramienta('shapemods', 'Mirror Blocks'), 'Shape Mods · Mirror Blocks');
  assert.equal(etiquetaHerramienta('cuboids'), 'Cuboides');
  assert.equal(etiquetaHerramienta('cuboids', '3x3x2 Domino'), 'Cuboides · 3x3x2 Domino');
  assert.equal(etiquetaHerramienta('others', 'Clover Cube'), 'Otros · Clover Cube');
  assert.equal(etiquetaHerramienta('tutorials'), 'Tutoriales');
  for (const s of SECCIONES.filter((x) => x.estado === 'disponible')) assert.ok(s.etiqueta, s.id);
});

// ---------- Colores de Tailwind (sesión «portada nueva»): portada, cabecera y pie ----------
// Los tokens del @theme de src/app/tailwind.css (oklch) a sRGB (fórmulas de Björn Ottosson, como CSS Color 4).
function coloresTailwind() {
  const css = fs.readFileSync(path.join(raiz, 'src/app/tailwind.css'), 'utf8');
  const v = {};
  for (const m of css.matchAll(/--color-([a-z0-9-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)\s*;/g)) v[m[1]] = oklchAHex(+m[2] / 100, +m[3], +m[4]);
  return v;
}
function oklchAHex(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  const gamma = (x) => { x = Math.min(1, Math.max(0, x)); return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055; };
  return '#' + lin.map((x) => Math.round(gamma(x) * 255).toString(16).padStart(2, '0')).join('');
}
/** Un color con transparencia (bg-ink-950/25) sobre otro, como lo pinta el navegador (en sRGB). */
function encima(hex, alfa, fondo) {
  const c = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const [x, y] = [c(hex), c(fondo)];
  return '#' + x.map((v, i) => Math.round(alfa * v + (1 - alfa) * y[i]).toString(16).padStart(2, '0')).join('');
}

// [texto, fondo, capa?]: capa = [color, alfa] sobre el fondo (chips e insignias de las tarjetas).
const PARES_TW = {
  // tema claro (el fondo de la portada, la cabecera y el pie es paper-50; las bandas, paper-100)
  claro: [
    ['ink-900', 'paper-50'], ['ink-700', 'paper-50'], ['ink-600', 'paper-50'], ['ink-700', 'paper-100'], ['ink-900', 'paper-100'],
    ['ink-800', 'paper-100'],                       // scramble del titular
    ['acento-claro', 'paper-50'], ['acento-claro', 'paper-100'], // «01 · Puzzles», «Resuelve.», etiquetas de los scrambles
    ['paper-50', 'ink-900'],                        // botón GitHub
    ['ink-700', 'paper-50', ['ink-950', 0.1]],      // pasar el ratón por «Ver el código» (sobre amarillo: abajo)
    ['paper-50', 'ink-900', ['cube-white', 0.15]], ['paper-50', 'ink-900', ['cube-white', 0.25]], // tarjeta Tutorials (chips y notación)
  ],
  oscuro: [
    ['paper-100', 'ink-950'], ['ink-400', 'ink-950'], ['ink-300', 'ink-950'], ['ink-400', 'ink-900'], ['paper-100', 'ink-900'],
    ['ink-400', 'ink-800'],                         // etiqueta del titular
    ['paper-200', 'ink-900'],                       // scramble del titular
    ['cube-yellow', 'ink-950'], ['cube-yellow', 'ink-900'], // acento del tema oscuro
    ['ink-950', 'cube-yellow'],                     // botón GitHub
    ['ink-950', 'paper-100'], ['ink-950', 'paper-100', ['ink-950', 0.1]], ['ink-950', 'paper-100', ['cube-white', 0.25]], // tarjeta Tutorials
  ],
  // igual en los dos temas: tarjetas, botones y bloques de color
  ambos: [
    ['cube-white', 'cube-blue'], ['cube-white', 'cube-blue', ['ink-950', 0.25]], // WCA Puzzles (y sus chips), «Elegir puzzle», OLL
    ['cube-white', 'acento-claro'],                 // «Elegir puzzle» con el ratón encima
    ['ink-950', 'cube-white'],                      // «Abrir WCA Puzzles», número de la OLL
    ['ink-950', 'cube-orange'], ['ink-950', 'cube-orange', ['cube-white', 0.4]],
    ['ink-950', 'cube-green'], ['ink-950', 'cube-green', ['cube-white', 0.4]],
    ['ink-950', 'cube-red'], ['ink-950', 'cube-red', ['cube-white', 0.4]],
    ['ink-950', 'cube-yellow'], ['ink-950', 'cube-yellow', ['ink-950', 0.1]], ['paper-50', 'ink-950'], // llamada final
    ['ink-900', 'cube-white'],                      // «U» del desarrollo plano
    // (sesión «color de Tutoriales») tarjeta morada con el texto blanco, sus chips y la notación
    ['cube-white', 'morado'], ['cube-white', 'morado', ['ink-950', 0.25]], ['ink-950', 'cube-yellow'],
    // (sesión «Siamese Cubes») tarjeta turquesa con el texto casi negro y sus chips
    ['ink-950', 'turquesa'], ['ink-950', 'turquesa', ['cube-white', 0.4]],
  ],
};

test('diseño: contraste ≥ 4,5:1 de los colores de Tailwind (portada, cabecera y pie) en los dos temas', () => {
  const c = coloresTailwind();
  // los de la landing de la misión 5
  assert.equal(Object.keys(c).filter((k) => k.startsWith('cube-')).length, 6);
  assert.ok(c['ink-950'] && c['paper-50'] && c['acento-claro']);
  // la conversión: blanco y negro de oklch
  assert.equal(oklchAHex(1, 0, 0), '#ffffff');
  assert.equal(oklchAHex(0, 0, 0), '#000000');
  const fallos = [];
  for (const [tema, pares] of Object.entries(PARES_TW)) {
    for (const [t, f, capa] of pares) {
      assert.ok(c[t] && c[f] && (!capa || c[capa[0]]), `${tema}: falta --color-${t} o --color-${f}`);
      const fondo = capa ? encima(c[capa[0]], capa[1], c[f]) : c[f];
      const r = contraste(c[t], fondo);
      if (r < 4.5) fallos.push(`${tema}: ${t} sobre ${f}${capa ? ` + ${capa[0]}/${capa[1] * 100}` : ''} = ${r.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(fallos, [], 'contraste insuficiente');
  // la razón de --color-acento-claro: el azul del cubo sobre paper-100 no llega
  assert.ok(contraste(c['cube-blue'], c['paper-100']) < 4.5);
});

// (sesión «color de Tutoriales») Las tarjetas y sus botones semitransparentes, leídos de las clases de verdad
// (ESTILO_TARJETA y BOTON_SECCION), en cada tema: el fondo de la tarjeta (con su dark: si lo tiene), el texto, los
// chips y el botón con su transparencia en reposo, con el ratón encima y pulsado; el contorno del foco, ≥ 3:1.
test('diseño: contraste de las tarjetas de la portada y de sus botones semitransparentes en los dos temas', () => {
  const c = coloresTailwind();
  assert.ok(c.morado, 'falta --color-morado en el @theme');
  /** clase de color (bg-, text-) de una lista para un tema; con dark:, la del tema oscuro */
  const color = (clases, pre, tema) => {
    const l = clases.split(/\s+/);
    const oscura = l.find((x) => x.startsWith(`dark:${pre}-`));
    const base = l.find((x) => x.startsWith(`${pre}-`) && c[x.slice(pre.length + 1).split('/')[0]]);
    const k = (tema === 'oscuro' && oscura ? oscura.slice(5) : base);
    assert.ok(k, `${pre}- en «${clases}»`);
    const [nombre, alfa] = k.slice(pre.length + 1).split('/');
    return { hex: c[nombre], alfa: alfa ? +alfa / 100 : 1, nombre };
  };
  const capa = (fondo, x) => (x.alfa < 1 ? encima(x.hex, x.alfa, fondo) : x.hex);
  const b = BOTON_SECCION.split(/\s+/);
  const reposo = b.find((x) => /^bg-cube-white\/\d+$/.test(x));
  const raton = b.find((x) => /^hover:bg-/.test(x));
  const pulsado = b.find((x) => /^active:bg-/.test(x));
  const foco = b.find((x) => x.startsWith('focus-visible:outline-') && c[x.slice('focus-visible:outline-'.length)]);
  assert.ok(reposo && raton && pulsado && foco, 'el botón tiene transparencia, estado con el ratón, pulsado y foco');
  const alfa = (k) => +(k.split('/')[1] || 100) / 100;
  assert.ok(alfa(reposo) < 1 && alfa(reposo) < alfa(raton) && alfa(raton) <= alfa(pulsado), 'menos transparente con el ratón y al pulsar');
  const texto = color(BOTON_SECCION, 'text', 'claro').hex;
  const fallos = [];
  let tarjetas = 0;
  for (const tema of ['claro', 'oscuro']) {
    for (const [id, e] of Object.entries(ESTILO_TARJETA)) {
      const fondo = color(e.tarjeta, 'bg', tema).hex;
      const tinta = color(e.tarjeta, 'text', tema).hex;
      const pares = [['texto', tinta, fondo], ['chip', tinta, capa(fondo, color(e.chip, 'bg', tema))]];
      for (const [nombre, k] of [['botón', reposo], ['botón con el ratón', raton], ['botón pulsado', pulsado]]) {
        pares.push([nombre, texto, alfa(k) < 1 ? encima(c['cube-white'], alfa(k), fondo) : c['cube-white']]);
      }
      for (const [nombre, t, f] of pares) {
        const r = contraste(t, f);
        if (r < 4.5) fallos.push(`${tema} · ${id} · ${nombre}: ${r.toFixed(2)}:1`);
      }
      const rf = contraste(c[foco.split('outline-')[1]], fondo);
      if (rf < 3) fallos.push(`${tema} · ${id} · foco: ${rf.toFixed(2)}:1`);
      tarjetas++;
    }
  }
  assert.deepEqual(fallos, [], 'contraste insuficiente');
  assert.equal(tarjetas, 2 * Object.keys(ESTILO_TARJETA).length);
  // Tutoriales, morada (y no neutra)
  assert.match(ESTILO_TARJETA.tutorials.tarjeta, /\bbg-morado\b/);
  // Siamese Cubes, turquesa
  assert.match(ESTILO_TARJETA.siamese.tarjeta, /\bbg-turquesa\b/);
});

test('diseño: las clases de color que usan la portada, la cabecera y el pie tienen su par en el test de contraste', () => {
  // Cada text-X que aparece en la plantilla y en portada.js debe estar como texto en algún par (si alguien añade un
  // color de texto nuevo, este test le pide añadir su par).
  const fuentes = ['src/app/plantilla.html', 'src/app/portada.js'].map((f) => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
  const c = coloresTailwind();
  const textos = new Set([...fuentes.matchAll(/(?<![\w-])(?:dark:|hover:|dark:hover:)?text-([a-z]+-[a-z0-9]+)(?![\w/-])/g)].map((m) => m[1]).filter((x) => c[x]));
  const conPar = new Set(Object.values(PARES_TW).flat().map((p) => p[0]));
  assert.deepEqual([...textos].filter((x) => !conPar.has(x)), []);
});

// ---------- Portada (sesión «portada nueva»): tarjetas a partir de los datos ----------
test('diseño: las tarjetas de la portada salen de SECCIONES y del registro (sin construir puzzles)', () => {
  const datos = { secciones: SECCIONES, registro: REGISTRO, bandaged: BANDAGED, hashDe };
  const { disponibles, bloqueadas } = htmlTarjetas(datos);
  for (const s of SECCIONES) {
    if (s.estado === 'disponible') {
      // (sesión «botones de las secciones») el botón de cada tarjeta, el mismo que el de WCA Puzzles
      assert.ok(disponibles.includes(`<a href="${hashDe({ seccion: s.id })}" class="${BOTON_SECCION}" data-seccion="${s.id}">`), s.id);
      for (const n of puzzlesDeSeccion(s.id, datos).nombres) assert.ok(disponibles.includes(`>${n}</li>`), `${s.id}: ${n}`);
      assert.ok(ESTILO_TARJETA[s.id], `${s.id}: con su aspecto`);
    } else {
      assert.ok(bloqueadas.includes(`data-seccion="${s.id}"`) && !disponibles.includes(`data-seccion="${s.id}"`), s.id);
    }
  }
  assert.equal(puzzlesDeSeccion('wca', datos).nombres.length, 11);
  assert.ok(puzzlesDeSeccion('wca', datos).nombres.includes('FTO'));
  assert.deepEqual(puzzlesDeSeccion('bandaged', datos).nombres, ['3x3', '4x4', '5x5']);
  assert.deepEqual(puzzlesDeSeccion('others', datos).nombres, ['Clover Cube', 'Clover Cube con jumbling', 'Kilominx', 'Mixup Cube', 'Time Machine', 'Skewb 2x2']);
  // nada anunciado: solo los puzzles que hay
  assert.doesNotMatch(disponibles, /pronto|próximamente/i);
  assert.equal(bloqueadas, '');
  assert.doesNotMatch(bloqueadas, /<a |<button|tabindex|href=/, 'una sección bloqueada no se puede abrir');
  // todos los botones iguales: ni subrayados ni otro estilo; con el texto casi negro sobre blanco (≥ 4,5:1, en PARES_TW)
  assert.equal((disponibles.match(/class="tarjeta-seccion /g) || []).length, SECCIONES.filter((s) => s.estado === 'disponible').length);
  assert.equal((disponibles.match(new RegExp(`class="${BOTON_SECCION}"`, 'g')) || []).length, SECCIONES.filter((s) => s.estado === 'disponible').length);
  assert.doesNotMatch(disponibles, /underline/);
  assert.match(BOTON_SECCION, /\bmin-h-11\b/);
  assert.match(BOTON_SECCION, /\bbg-cube-white\/\d+\b.*\btext-ink-950\b/);
  // una sección nueva (sin aspecto propio) sale neutra; una bloqueada, con el candado
  const otra = htmlTarjetas({ ...datos, secciones: [{ id: 'nueva', nombre: 'Nueva', descripcion: 'x', estado: 'disponible' }, { id: 'wca', nombre: 'WCA Puzzles', descripcion: 'y', estado: 'bloqueada' }] });
  assert.match(otra.disponibles, /bg-paper-100/);
  assert.match(otra.bloqueadas, /Próximamente/);
  assert.equal(etiquetaHeroe(SECCIONES), SECCIONES.filter((s) => s.estado === 'disponible').map((s) => s.nombre).join(' · '));
  // nada de emojis: el candado es un SVG
  assert.doesNotMatch(disponibles + bloqueadas, /\p{Extended_Pictographic}/u);
});

test('diseño: el scramble del titular es de 3x3, sin redundancias y cambia con el azar', () => {
  const info = (m) => ({ eje: 'RLUDFB'.indexOf(m[0]) >> 1, clave: m[0] });
  const vistos = new Set();
  for (let semilla = 1; semilla <= 200; semilla++) {
    const movs = scrambleDeEjemplo(rngConSemilla(semilla)).split(' ');
    assert.equal(movs.length, 20);
    assert.ok(movs.every((m) => /^[RLUDFB]['2]?$/.test(m)));
    assert.equal(buscarRedundancia(movs, info), null, movs.join(' '));
    vistos.add(movs.join(' '));
  }
  assert.equal(vistos.size, 200);
});

// ---------- Nombres en español (sesión «botones de las secciones y nombres en español») ----------
// Cada ruta de antes (#/cuboids, #/others, #/tutorials) lleva a la misma sección con rutaAntigua (main.js reescribe la
// URL con hashDe), con su subruta y sus parámetros; y la URL nueva es la ruta en español.
test('diseño: las rutas antiguas llevan a las nuevas (con subrutas y parámetros)', () => {
  const casos = [
    ['#/cuboids', '#/cuboides', { seccion: 'cuboids', puzzle: null }],
    ['#/cuboids/3x3x2', '#/cuboides/3x3x2', { seccion: 'cuboids', puzzle: '3x3x2' }],
    ['#/cuboids/3x3x2?caso=R2%20U2', '#/cuboides/3x3x2?caso=R2%20U2', { seccion: 'cuboids', puzzle: '3x3x2', consulta: 'caso=R2%20U2' }],
    ['#/others', '#/otros', { seccion: 'others', puzzle: null }],
    ['#/others/clover', '#/otros/clover', { seccion: 'others', puzzle: 'clover' }],
    ['#/others/clover?caso=x&y=z', '#/otros/clover?caso=x&y=z', { seccion: 'others', puzzle: 'clover', consulta: 'caso=x&y=z' }],
    ['#/tutorials', '#/tutoriales', { seccion: 'tutorials', puzzle: null }],
    ['#/tutorials/3x3', '#/tutoriales/3x3', { seccion: 'tutorials', puzzle: '3x3' }],
    ['#/tutorials/bandaged', '#/tutoriales/bandaged', { seccion: 'tutorials', puzzle: 'bandaged' }],
  ];
  for (const [vieja, nueva, r] of casos) {
    assert.deepEqual(leerRuta(vieja, ''), { ...r, rutaAntigua: true }, vieja);
    assert.equal(hashDe(leerRuta(vieja, '')), nueva, vieja);
    // la nueva es la misma ruta, sin redirigir
    assert.deepEqual(leerRuta(nueva, ''), r, nueva);
  }
  // las que no cambian, sin rutaAntigua
  for (const h of ['#/wca/3x3', '#/bandaged', '#/shapemods/axis']) assert.equal(leerRuta(h, '').rutaAntigua, undefined, h);
  // nombres en la URL y en la interfaz
  assert.deepEqual(SECCIONES.map((s) => hashDe({ seccion: s.id })), ['#/wca', '#/bandaged', '#/shapemods', '#/cuboides', '#/otros', '#/siameses', '#/tutoriales']);
  assert.deepEqual(SECCIONES.map((s) => s.nombre), ['WCA Puzzles', 'Bandaged Cubes', 'Shape Mods', 'Cuboides', 'Otros', 'Siamese Cubes', 'Tutoriales']);
});

// Los enlaces del modo Aprender (sesión «quitar el modo Aprender»): el tutorial del mismo puzzle o, si no tiene, el índice.
test('diseño: los enlaces antiguos del modo Aprender llevan a Tutoriales', () => {
  for (const [vieja, nueva] of [
    ...['2x2', '3x3', '4x4', '5x5', 'pyraminx', 'skewb', 'square1'].map((p) => [`#/wca/${p}?aprender=principiantes&etapa=Primera%20capa`, `#/tutoriales/${p}`]),
    ['#/wca/3x3?aprender=cfop', '#/tutoriales/3x3'],
    ['#/wca/3x3?caso=R&aprender=cfop', '#/tutoriales/3x3'],
    ['#/wca/fto?aprender=x', '#/tutoriales/fto'],
    ['#/otros/kilominx?aprender=x', '#/tutoriales'],
    ['#/wca?aprender=cfop', '#/tutoriales'],
    ['#/others/clover?aprender=x&etapa=y', '#/tutoriales/clover'],
    ['#/cuboides/3x3x2?aprender=x', '#/tutoriales/cuboids'],
  ]) {
    const r = leerRuta(vieja, '');
    assert.equal(r.seccion, 'tutorials', vieja);
    assert.equal(r.rutaAntigua, true, vieja);
    assert.equal(hashDe(r), nueva, vieja);
  }
});

// Ningún texto visible (cadenas de src/ con prosa, texto de plantilla.html, la cabecera que escribe el build) dice
// «vendado/a/os/as» ni usa los nombres de antes de las secciones (Tutorials, Cuboids, Others).
test('diseño: ningún texto visible con «vendado», con «SuperZ» ni con los nombres antiguos en inglés', async () => {
  const { textosProhibidos, cadenasJS, textosHTML, SUPERZ } = await import('./textos-visibles.mjs');
  assert.deepEqual(textosProhibidos(), []);
  assert.ok(['Skewb 2x2 (SuperZ)', 'el Super Z', 'super-z'].every((x) => SUPERZ.test(x)) && !SUPERZ.test('Super Floppy'));
  // el detector los encuentra (que no pase por no mirar)
  const malos = (lista) => lista.filter(({ texto }) => /vendad[oa]s?/i.test(texto) && /\s/.test(texto) || /\b(Tutorials|Cuboids|Others)\b/.test(texto)).length;
  assert.equal(malos(cadenasJS("// un comentario vendado\nconst a = 'vendado'; const b = `En el ${n} vendado`; const c = \"Abrir Cuboids\"; /* Others */")), 2);
  assert.equal(malos(textosHTML('<!-- Tutorials --><p title="Cubos vendados">Tutorials</p><script>x("Others")</script>')), 2);
});

// Nada de lo que viene se anuncia (31/12/2026): ni «más pronto» ni «· pronto» ni «en camino» en los textos visibles. («Próximamente»
// solo está en la tarjeta de una sección bloqueada, y no hay ninguna: lo comprueba el test de las tarjetas.)
test('diseño: ningún texto visible anuncia lo que viene («pronto»)', async () => {
  const { anuncios, ANUNCIO, cadenasJS, textosHTML } = await import('./textos-visibles.mjs');
  assert.deepEqual(anuncios(), []);
  // el detector los encuentra (que no pase por no mirar), y no confunde un «pronto» normal
  const n = (lista) => lista.filter(({ texto }) => ANUNCIO.test(texto)).length;
  assert.equal(n(cadenasJS("// más pronto\nconst a = 'Axis · más pronto', b = `${c}${p.nombre} · pronto`, d = 'demasiado pronto para girar', e = 'pronto';")), 3);
  assert.equal(n(textosHTML('<!-- más pronto --><p title="Kilominx: próximamente">Más en camino: ya vienen</p><i>Pronto</i>')), 3);
});

// Diagramas de los algoritmos (sesión «diagramas de los algoritmos»): las piezas que el algoritmo no toca, en un gris
// que se distingue del lienzo del diagrama (≥ 3:1, elemento gráfico) en los dos temas; las flechas y marcas, casi
// negras con halo blanco: sobre cualquier pegatina (las paletas de todos los puzzles), el gris o el lienzo, al menos uno
// de los dos llega a 3:1.
test('diseño: contraste del gris, las flechas y las marcas de los diagramas en los dos temas', async () => {
  const temas = temasHerramientas();
  const fallos = [];
  const { cargarPuzzle } = await import('../src/puzzles/index.js');
  const colores = new Set();
  // las paletas de los puzzles de los tutoriales (las demás son las mismas)
  for (const id of ['3x3', 'pyraminx', 'megaminx', 'clover', '3x3x2', 'skewb']) { const p = await cargarPuzzle(id); for (const c of p.paleta || []) colores.add(c.hex.toLowerCase()); }
  for (const [nombre, v] of Object.entries({ oscuro: temas.oscuro, claro: temas.claro })) {
    const { 'diagrama-gris': gris, 'diagrama-flecha': flecha, 'diagrama-halo': halo, lienzo } = v;
    assert.ok(gris && flecha && halo && lienzo, `${nombre}: faltan los colores de los diagramas`);
    if (contraste(gris, lienzo) < 3) fallos.push(`${nombre}: gris ${gris} sobre el lienzo ${lienzo} = ${contraste(gris, lienzo).toFixed(2)}:1`);
    if (contraste(flecha, halo) < 3) fallos.push(`${nombre}: flecha sobre su halo = ${contraste(flecha, halo).toFixed(2)}:1`);
    for (const fondo of [gris, lienzo, ...colores]) {
      const mejor = Math.max(contraste(flecha, fondo), contraste(halo, fondo));
      if (mejor < 3) fallos.push(`${nombre}: flecha y halo sobre ${fondo} = ${mejor.toFixed(2)}:1`);
    }
  }
  // el mismo gris en los dos temas (y en todos los diagramas: una sola variable)
  assert.equal(temas.refs.oscuro['diagrama-gris'], temas.refs.claro['diagrama-gris']);
  assert.deepEqual(fallos, [], 'contraste insuficiente');
});

test('diseño: las anclas de la portada dejan su parte bajo la cabecera con su altura real (sin cifras fijas)', async () => {
  // Medido en Chromium a 360, 768 y 1280 px por scripts/comprobar-anclas.py (con sabotaje); aquí, lo que lo sostiene:
  // cada parte de ANCLAS_PORTADA usa --alto-cabecera de scroll-margin-top y main.js la mide de la cabecera.
  const { ANCLAS_PORTADA } = await import('../src/app/secciones.js');
  const html = fs.readFileSync(path.join(raiz, 'src/app/plantilla.html'), 'utf8');
  for (const id of ANCLAS_PORTADA) {
    const etiqueta = html.match(new RegExp(`<section[^>]*id="${id}"[^>]*>`));
    assert.ok(etiqueta, `#${id} en la plantilla`);
    assert.match(etiqueta[0], /\bscroll-mt-\(--alto-cabecera\)/, `#${id} con scroll-mt-(--alto-cabecera)`);
    assert.doesNotMatch(etiqueta[0], /scroll-mt-\d|scroll-mt-\[/, `#${id} sin margen fijo`);
  }
  const main = fs.readFileSync(path.join(raiz, 'src/app/main.js'), 'utf8');
  assert.match(main, /setProperty\('--alto-cabecera'/);
  assert.match(main, /new ResizeObserver\(medirCabecera\)/);
});
