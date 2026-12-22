// Construye la app en un único HTML autocontenido:
//   dist/index.html    -> documento completo (abrir con doble clic, sin servidor)
//   dist/artifact.html -> el mismo contenido sin <html>/<head>/<body> (para publicarlo como artifact)
//   El Web Worker es el mismo script (src/app/entrada.js): la app lo crea desde un blob con el texto del script.
//   dist/pages/        -> la versión de GitHub Pages en varios ficheros con hash en el nombre (sesión «carga con
//                         caché»): el navegador guarda el JavaScript ya compilado y las fuentes, y nunca mezcla
//                         ficheros de dos versiones. El CSS va dentro del HTML: aparte retrasaba el
//                         primer pintado. PAGES=fuentes|js|ambas|js-fuentes elige qué va aparte (para medir; por
//                         defecto, VARIANTE_PAGES).
//   SALIDA=<carpeta>   -> construye ahí en vez de en dist/ (tests/build.test.mjs).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { construirApp, construirTailwind, construirTutoriales, raiz } from './construir.mjs';

const salida = process.env.SALIDA ? path.resolve(process.env.SALIDA) : path.join(raiz, 'dist');

const { app } = await construirApp();
// Tutoriales (sesión «Tutorials»): en un solo HTML van como texto (no se ejecutan hasta entrar en la sección); en
// Pages, en su fichero, que la página solo descarga al entrar.
const tutoriales = await construirTutoriales();
const jsTutoriales = tutoriales.replace(/<\/script/gi, '<\\/script');
// Tailwind CSS v4 (solo en compilación): portada, cabecera y pie (src/app/tailwind.css; sesión «portada nueva»).
const tailwind = await construirTailwind();
const js = app.replace(/<\/script/gi, '<\\/script');
const css = fs.readFileSync(path.join(raiz, 'src/app/estilos.css'), 'utf8');
const plantilla = fs.readFileSync(path.join(raiz, 'src/app/plantilla.html'), 'utf8');
// Fuentes: subconjuntos woff2 incrustados en base64 (sin peticiones de red; ver DECISIONES.md, noche 11).
// SIN_FUENTES=1 construye sin ellas (pilas de fuentes del sistema), para comparar tamaños.
const FUENTES = [
  { familia: 'Inter', fichero: 'inter.woff2', peso: '100 900' },
  { familia: 'JetBrains Mono', fichero: 'jetbrains-mono-500.woff2', peso: '500' },
  { familia: 'Space Grotesk', fichero: 'space-grotesk-700.woff2', peso: '700' },
];
const fuentes = process.env.SIN_FUENTES ? '' : FUENTES.map((f) => {
  const b64 = fs.readFileSync(path.join(raiz, 'src/app/fuentes', f.fichero)).toString('base64');
  return `@font-face{font-family:"${f.familia}";font-style:normal;font-weight:${f.peso};font-display:swap;src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
}).join('\n');
const CORTE_APP = '<div class="app"';
const cuerpo = plantilla.replace('/*FUENTES*/', () => fuentes).replace('/*ESTILOS*/', () => css).replace('/*TAILWIND*/', () => tailwind).replace('/*SCRIPT*/', () => js)
  .replace('/*TUTORIALES*/', () => jsTutoriales);

fs.mkdirSync(salida, { recursive: true });
fs.writeFileSync(path.join(salida, 'artifact.html'), cuerpo);
/**
 * Documento completo (index.html) a partir del cuerpo del artifact.
 * @param {string} cuerpo
 * @param {string} [cabeza] lo que va al principio de <head> (precargas)
 */
function documento(cuerpo, cabeza = '') {
  const corte = cuerpo.indexOf(CORTE_APP);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Scrambles oficiales, validador de estados y soluciones animadas en 3D para tus puzzles (WCA y cubos bandaged), con métodos humanos explicados paso a paso.">
<meta name="theme-color" content="#060911">
${cabeza}<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3E%3Crect width='30' height='30' rx='7' fill='%23060911'/%3E%3Crect x='3' y='3' width='24' height='24' rx='5' fill='none' stroke='%23fbd530' stroke-width='2'/%3E%3Cpath d='M11 3v24M19 3v24M3 11h24M3 19h24' stroke='%23fbd530' stroke-width='2'/%3E%3C/svg%3E">
${cuerpo.slice(0, corte)}
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}[hidden]{display:none!important}</style>
<script>try{var t=localStorage.getItem('cubo-solver:tema');if(t==='claro')document.documentElement.dataset.theme='light'}catch(e){}</script>
</head>
<body>
${cuerpo.slice(corte)}
</body>
</html>
`;
}
const completo = documento(cuerpo);
fs.writeFileSync(path.join(salida, 'index.html'), completo);

// ---------- Versión de GitHub Pages (varios ficheros) ----------
const VARIANTE_PAGES = 'js-fuentes';
const variante = process.env.PAGES || VARIANTE_PAGES;
const dirPages = path.join(salida, 'pages');
fs.rmSync(dirPages, { recursive: true, force: true });
fs.mkdirSync(dirPages, { recursive: true });
/** @param {string} nombre @param {string} ext @param {string | Buffer} datos nombre con hash (8 cifras del sha256) */
function conHash(nombre, ext, datos) {
  const f = `${nombre}-${createHash('sha256').update(datos).digest('hex').slice(0, 8)}${ext}`;
  fs.writeFileSync(path.join(dirPages, f), datos);
  return f;
}
const fuentesAparte = variante === 'fuentes' || variante === 'ambas' || variante === 'js-fuentes';
const codigoAparte = variante === 'js' || variante === 'ambas' || variante === 'js-fuentes';
// js-fuentes: el JavaScript y las fuentes aparte, el CSS dentro del HTML (sin una petición más antes de pintar)
const cssDentro = variante === 'js-fuentes';
let precargas = '';
let fuentesPages = fuentes;
if (fuentesAparte && fuentes) {
  // las tres fuentes se usan en la primera pantalla (titulares, texto y chips de las tarjetas): se precargan todas
  fuentesPages = FUENTES.map((f) => {
    const nombre = conHash(f.fichero.replace(/\.woff2$/, ''), '.woff2', fs.readFileSync(path.join(raiz, 'src/app/fuentes', f.fichero)));
    precargas += `<link rel="preload" href="${nombre}" as="font" type="font/woff2" crossorigin>\n`;
    return `@font-face{font-family:"${f.familia}";font-style:normal;font-weight:${f.peso};font-display:swap;src:url(${nombre}) format("woff2")}`;
  }).join('\n');
}
let cuerpoPages;
if (codigoAparte) {
  const script = conHash('app', '.js', app);
  if (cssDentro) {
    cuerpoPages = plantilla.replace('/*FUENTES*/', () => fuentesPages).replace('/*ESTILOS*/', () => css).replace('/*TAILWIND*/', () => tailwind);
  } else {
    const hoja = conHash('estilos', '.css', `${fuentesPages}\n${css}\n${tailwind}`);
    cuerpoPages = plantilla.replace('<style>/*FUENTES*/</style>\n', '').replace('<style>/*ESTILOS*/</style>\n', '')
      .replace('<style>/*TAILWIND*/</style>', `<link rel="stylesheet" href="${hoja}">`);
  }
  cuerpoPages = cuerpoPages.replace('<script>/*SCRIPT*/</script>', `<script src="${script}"></script>`)
    .replace('<script type="text/plain" id="codigo-tutoriales">/*TUTORIALES*/</script>', `<script type="text/plain" id="codigo-tutoriales" data-src="${conHash('tutoriales', '.js', tutoriales)}"></script>`);
  precargas += `<link rel="preload" href="${script}" as="script">\n`;
} else {
  cuerpoPages = plantilla.replace('/*FUENTES*/', () => fuentesPages).replace('/*ESTILOS*/', () => css).replace('/*TAILWIND*/', () => tailwind).replace('/*SCRIPT*/', () => js)
    .replace('/*TUTORIALES*/', () => jsTutoriales);
}
fs.writeFileSync(path.join(dirPages, 'index.html'), documento(cuerpoPages, precargas));
fs.writeFileSync(path.join(dirPages, '.nojekyll'), '');
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log(`dist/pages (${variante}): ${fs.readdirSync(dirPages).filter((f) => !f.startsWith('.')).map((f) => `${f} ${kb(fs.statSync(path.join(dirPages, f)).size)}`).join(', ')}`);
console.log(`dist/index.html: ${kb(Buffer.byteLength(completo))} (fuentes: ${kb(Buffer.byteLength(fuentes))}; JS (página y Worker): ${kb(Buffer.byteLength(js))}; CSS: ${kb(Buffer.byteLength(css))}; Tailwind: ${kb(Buffer.byteLength(tailwind))}; tutoriales: ${kb(Buffer.byteLength(jsTutoriales))})`);
