// Funciones de empaquetado (las usan scripts/build.mjs y los tests).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// tsconfig.json es solo para comprobar tipos (npm run tipos). esbuild lo leería por su cuenta
// (con "strict" añadiría "use strict" al IIFE y cambiaría lo que se ejecuta): se le pasa uno vacío.
const tsconfigRaw = '{}';
const MARCA_VERSION = '@@VERSION_CALCULO@@';

/**
 * Código de la app (texto): un solo script para la página y el Web Worker (src/app/entrada.js).
 * Sin trozos (`splitting`), los import() de entrada.js quedan dentro del mismo fichero, cada uno envuelto
 * en una función que solo se ejecuta al pedirlo (la página no ejecuta el Worker y al revés).
 */
export async function construirApp() {
  const r = await build({
    entryPoints: [path.join(raiz, 'src/app/entrada.js')],
    bundle: true, format: 'iife', minify: true, target: ['es2020'], write: false, legalComments: 'none', tsconfigRaw,
    define: { __VERSION_CALCULO__: JSON.stringify(MARCA_VERSION) },
  });
  // versión de los análisis guardados en el navegador (src/app/analisis-guardado.js): la huella del código
  const texto = r.outputFiles[0].text;
  return { app: texto.replaceAll(MARCA_VERSION, createHash('sha256').update(texto).digest('hex').slice(0, 12)) };
}

/**
 * Trozo de los tutoriales (sesión «Tutorials»): otro script (src/tutoriales/entrada.js), que la página solo carga al
 * entrar en #/tutoriales. No importa ningún puzzle (los pide a la app), solo textos y src/tutoriales/algoritmos.js.
 */
export async function construirTutoriales() {
  const r = await build({
    entryPoints: [path.join(raiz, 'src/tutoriales/entrada.js')],
    bundle: true, format: 'iife', minify: true, target: ['es2020'], write: false, legalComments: 'none', tsconfigRaw,
  });
  return r.outputFiles[0].text;
}

/**
 * CSS de Tailwind (v4, solo en compilación; sesión «portada nueva»): compila src/app/tailwind.css con las clases
 * que encuentra en los ficheros de sus @source (la plantilla y la portada) y lo minimiza. Nada de Tailwind llega
 * al navegador salvo este CSS.
 */
export async function construirTailwind() {
  const { compile, optimize } = await import('@tailwindcss/node');
  const { Scanner } = await import('@tailwindcss/oxide');
  const entrada = path.join(raiz, 'src/app/tailwind.css');
  const compilador = await compile(fs.readFileSync(entrada, 'utf8'), { base: path.dirname(entrada), onDependency: () => {} });
  const candidatos = new Scanner({ sources: compilador.sources }).scan();
  const css = optimize(compilador.build(candidatos), { minify: true });
  return typeof css === 'string' ? css : css.code;
}
