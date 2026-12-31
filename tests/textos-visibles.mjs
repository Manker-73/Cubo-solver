// Textos visibles de la web en el código (sesión «nombres en español»): las cadenas de src/ (sin comentarios) y el texto
// de plantilla.html (sin comentarios ni atributos que no se ven). Lo usa tests/diseno.test.mjs para que no quede ningún
// texto visible con «vendado/a/os/as» ni con los nombres de antes de las secciones (Tutorials, Cuboids, Others), y
// sirve para buscarlos a mano: node tests/textos-visibles.mjs
//
// Qué cuenta como texto visible: una cadena con un espacio (prosa: «3x3 vendado», «Cubos vendados…»), o cualquier
// cadena con los nombres de antes en inglés. Las cadenas sin espacios con «vendado» son nombres internos (el Worker
// 'vendado', ids 'vendado-4x4', tipoScramble 'vendado'): no se ven.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Ficheros de src/ con código o textos de la interfaz. */
function ficheros(dir = path.join(raiz, 'src')) {
  /** @type {string[]} */
  const r = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) r.push(...ficheros(p));
    else if (/\.(js|html)$/.test(e.name)) r.push(p);
  }
  return r;
}

/**
 * Cadenas de un fichero JS, sin los comentarios: '…', "…" y `…` (las plantillas, enteras, con sus ${…}). Un lector
 * sencillo: basta para el código del proyecto (las expresiones regulares con comillas dentro se tratan como división
 * o se saltan si empiezan tras un operador).
 * @param {string} s
 */
export function cadenasJS(s) {
  /** @type {{ texto: string, linea: number }[]} */
  const out = [];
  let i = 0, linea = 1, ultimo = '';
  const n = s.length;
  while (i < n) {
    const c = s[i];
    if (c === '\n') { linea++; i++; continue; }
    if (c === '/' && s[i + 1] === '/') { while (i < n && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { const f = s.indexOf('*/', i + 2); const fin = f < 0 ? n : f + 2; linea += (s.slice(i, fin).match(/\n/g) || []).length; i = fin; continue; }
    if (c === '/' && /[(,=:[!&|?{};+\-*%<>~^]$|^$|return$|typeof$/.test(ultimo)) {
      // expresión regular: hasta la / que la cierra (fuera de clases [..])
      let j = i + 1, clase = false;
      while (j < n && s[j] !== '\n') { if (s[j] === '\\') j += 2; else { if (s[j] === '[') clase = true; else if (s[j] === ']') clase = false; else if (s[j] === '/' && !clase) break; j++; } }
      i = j + 1; ultimo = 'x'; continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, prof = 0;
      const ini = linea;
      while (j < n) {
        if (s[j] === '\\') { j += 2; continue; }
        if (s[j] === '\n') linea++;
        if (c === '`' && s[j] === '$' && s[j + 1] === '{') { prof++; j += 2; continue; }
        if (c === '`' && prof && s[j] === '}') { prof--; j++; continue; }
        if (!prof && s[j] === c) break;
        j++;
      }
      out.push({ texto: s.slice(i + 1, j), linea: ini });
      i = j + 1; ultimo = 'x'; continue;
    }
    if (!/\s/.test(c)) {
      if (/[\w$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(s[j])) j++; ultimo = s.slice(i, j); i = j; continue; }
      ultimo = c;
    }
    i++;
  }
  return out;
}

/** Texto de plantilla.html que se ve: sin comentarios, sin <script>/<style> y sin atributos salvo los que se leen. @param {string} s */
export function textosHTML(s) {
  const sin = s.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' ')).replace(/<(script|style)[\s\S]*?<\/\1>/g, (m) => m.replace(/[^\n]/g, ' '));
  /** @type {{ texto: string, linea: number }[]} */
  const out = [];
  const lineaDe = (k) => sin.slice(0, k).split('\n').length;
  for (const m of sin.matchAll(/>([^<]+)</g)) if (m[1].trim()) out.push({ texto: m[1].trim(), linea: lineaDe(m.index) });
  for (const m of sin.matchAll(/\b(?:aria-label|title|placeholder|alt|content)="([^"]*)"/g)) out.push({ texto: m[1], linea: lineaDe(m.index) });
  return out;
}

/** Nombres de antes, en inglés, de las secciones que ahora se llaman en español. */
export const NOMBRES_ANTIGUOS = /\b(Tutorials|Cuboids|Others)\b/;
/** «vendado», «vendada», «vendados», «vendadas» (y «Vendado…»). */
export const VENDADO = /vendad[oa]s?/i;
/** El Skewb 2x2 se llama así en la web (el otro nombre, solo en docs/decisiones/otros.md, como dato de las fuentes). */
export const SUPERZ = /super[\s-]?z\b/i;

/** Anuncios de lo que viene: «más pronto», «Más puzzles · pronto», «Pronto», «próximamente», «Más en camino» (no «Colócalas pronto»). */
export const ANUNCIO = /(?:\bmás|·)\s+pronto\b|^\s*pronto\s*$|próximamente|más en camino|próxima versión/i;

/** Textos visibles que cumplen `malo`: [{ fichero, linea, texto }]. @param {(texto: string) => boolean} malo */
function textosQue(malo) {
  /** @type {{ fichero: string, linea: number, texto: string }[]} */
  const malos = [];
  // (el build escribe la cabecera del HTML: su meta description también se ve, en los buscadores)
  for (const f of [...ficheros(), path.join(raiz, 'scripts/build.mjs')]) {
    const s = fs.readFileSync(f, 'utf8');
    const lista = f.endsWith('.html') ? textosHTML(s) : cadenasJS(s);
    for (const { texto, linea } of lista) {
      if (malo(texto)) malos.push({ fichero: path.relative(raiz, f).replace(/\\/g, '/'), linea, texto: texto.slice(0, 140) });
    }
  }
  return malos;
}

/** Textos visibles con nombres que ya no se usan. */
export const textosProhibidos = () => textosQue((texto) => NOMBRES_ANTIGUOS.test(texto) || SUPERZ.test(texto) || (VENDADO.test(texto) && /\s/.test(texto.replace(/\$\{[^}]*\}/g, 'x'))));
/** Textos visibles que anuncian lo que viene (menos el de la tarjeta de una sección bloqueada: no hay ninguna). */
export const anuncios = () => textosQue((texto) => ANUNCIO.test(texto) && !texto.includes('tarjeta-bloqueada'));

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const malos = [...textosProhibidos(), ...anuncios()];
  for (const m of malos) console.log(`${m.fichero}:${m.linea}: ${m.texto}`);
  console.log(`${malos.length} textos`);
}
