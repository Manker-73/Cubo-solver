// La versión de GitHub Pages (dist/pages): JavaScript y fuentes aparte, con hash (para que el navegador los guarde ya
// preparados), y el CSS dentro del HTML: en una hoja aparte, el primer pintado en frío espera otra petición (medido:
// 1,95 → 1,38 s con Fast 3G y CPU ×4; docs/decisiones/build-carga-y-tipos.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));

test('build: en Pages el CSS va dentro del HTML, y el JavaScript y las fuentes, en ficheros con su hash', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cubo-build-'));
  try {
    const env = { ...process.env, SALIDA: dir };
    delete env.PAGES;
    execFileSync(process.execPath, [path.join(RAIZ, 'scripts/build.mjs')], { cwd: RAIZ, env, stdio: 'pipe' });
    const pages = path.join(dir, 'pages');
    const html = fs.readFileSync(path.join(pages, 'index.html'), 'utf8');
    // nada que espere otra petición antes de pintar
    assert.doesNotMatch(html, /<link[^>]*rel="stylesheet"/);
    const cabeza = html.slice(0, html.indexOf('</head>'));
    assert.doesNotMatch(cabeza, /<script[^>]*src=/);
    assert.doesNotMatch(html, /\/\*(FUENTES|ESTILOS|TAILWIND|SCRIPT|TUTORIALES)\*\//, 'queda un hueco de la plantilla sin rellenar');
    for (const trozo of ['--color-superficie', '@font-face', '.bg-superficie']) assert.ok(cabeza.includes(trozo), trozo);
    // lo de fuera existe y su nombre lleva el hash de su contenido
    const ficheros = fs.readdirSync(pages).filter((f) => /\.(js|woff2|css)$/.test(f));
    assert.deepEqual(ficheros.map((f) => f.replace(/-[0-9a-f]{8}\./, '.')).sort(), ['app.js', 'inter.woff2', 'jetbrains-mono-500.woff2', 'space-grotesk-700.woff2', 'tutoriales.js']);
    for (const f of ficheros) {
      assert.ok(html.includes(f), `${f}: no se pide`);
      assert.ok(f.includes(createHash('sha256').update(fs.readFileSync(path.join(pages, f))).digest('hex').slice(0, 8)), f);
    }
    assert.doesNotMatch(html, /data:font\/woff2/);
    // el de un solo fichero, sin nada fuera; y no se escribe nada más
    assert.deepEqual(fs.readdirSync(dir).sort(), ['index.html', 'pages']);
    assert.doesNotMatch(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), /<link[^>]*rel="stylesheet"|<script[^>]*\ssrc=/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
