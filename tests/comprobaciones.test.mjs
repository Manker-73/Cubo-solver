// Los scripts de Chromium (scripts/comprobar-*.py) esperan a condiciones, nunca a un tiempo fijo (sesión «mantenimiento:
// pendientes pequeños»): con la máquina cargada, una espera de 300 ms o un plazo de 10 s daban fallos falsos. Las esperas
// están en scripts/esperas.py, que quita también los plazos por defecto de Playwright (30 s).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../scripts/', import.meta.url);
const SCRIPTS = fs.readdirSync(DIR).filter((f) => /^compro?bar-.*\.py$|^comparar-.*\.py$/.test(f));

/** Líneas de un script de Chromium que dependen de la velocidad de la máquina. @param {string} texto */
function esperasFijas(texto) {
  const malas = [];
  texto.split('\n').forEach((l, i) => {
    const codigo = l.replace(/^\s*#.*$/, '');
    if (/wait_for_timeout\(/.test(codigo)) malas.push(`${i + 1}: espera fija`);
    if (/\btimeout\s*=\s*[\d_]+/.test(codigo)) malas.push(`${i + 1}: plazo de reloj`);
    if (/setTimeout\(r, *(?!0\))\d*[1-9]\d*\)/.test(codigo) && !/while \(!cond\(\)\)/.test(codigo)) malas.push(`${i + 1}: espera fija en la página`);
    if (/while time\.time\(\)/.test(codigo)) malas.push(`${i + 1}: bucle con plazo`);
    if (/while (True|1)\b/.test(codigo)) malas.push(`${i + 1}: bucle sin tope`);
    if (/\.bounding_box\(\)/.test(codigo)) malas.push(`${i + 1}: caja sin esperar a que el elemento se vea (caja_de de esperas.py)`);
  });
  if (/playwright/.test(texto) && !/^(from esperas import|import esperas)/m.test(texto)) malas.push('no usa scripts/esperas.py (plazos por defecto de 30 s)');
  return malas;
}

test('scripts de Chromium: ninguna espera ni plazo depende de la velocidad de la máquina', () => {
  assert.ok(SCRIPTS.length >= 20, SCRIPTS.join());
  const fallos = SCRIPTS.flatMap((f) => esperasFijas(fs.readFileSync(new URL(f, DIR), 'utf8')).map((x) => `${f}:${x}`));
  assert.deepEqual(fallos, []);
});

test('scripts de Chromium: la comprobación ve las esperas fijas de antes (sabotaje)', () => {
  const cab = 'from playwright.async_api import x\nfrom esperas import ir\n';
  assert.deepEqual(esperasFijas(`${cab}await pg.wait_for_function(c)`), []);
  for (const mala of ['await pg.wait_for_timeout(300)', 'await pg.wait_for_function(c, timeout=10000)', 'await new Promise((r) => setTimeout(r, 60));', 'while time.time() - t0 < 180:', 'caja = await lienzo.bounding_box()']) {
    assert.equal(esperasFijas(cab + mala).length, 1, mala);
  }
  assert.equal(esperasFijas('from playwright.async_api import x\n').length, 1, 'sin esperas.py');
  assert.equal(esperasFijas(`${cab}    while True:\n        if listo: break`).length, 1, 'bucle sin tope');
});

// La Action «Capturas (Chromium)» y la skill comprobacion-visual deciden por el código de salida (repaso general, TST-7)
test('scripts de Chromium: todos pueden terminar con error', () => {
  const sinSalida = SCRIPTS.filter((f) => !/^\s*(sys\.exit\((?!0?\))|raise SystemExit|assert )/m.test(fs.readFileSync(new URL(f, DIR), 'utf8')));
  assert.deepEqual(sinSalida, []);
});
