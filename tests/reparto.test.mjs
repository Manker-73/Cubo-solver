// Reparto de los tests entre máquinas (scripts/reparto.mjs), áreas de test:solo y la Action (tests.yml).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { raiz, ficherosDeTests, sePuedePartir, leerTiempos, repartir, crearTrozos, comprobarInformes } from '../scripts/reparto.mjs';
import { AREAS, COMUN, COMPARTIDOS, areasDeFichero, deducirAreas } from '../scripts/areas.mjs';
import { REGISTRO, OCULTOS } from '../src/puzzles/index.js';

const enDisco = fs.readdirSync(path.join(raiz, 'tests')).filter((f) => f.endsWith('.test.mjs')).sort();
const partibles = enDisco.filter((f) => sePuedePartir(f));

/** Afirma que las partes contienen cada fichero una vez (los partidos, todos sus trozos una vez). */
function esReparto(partes, ficheros) {
  const claves = partes.flat().map((u) => `${u.fichero} ${u.trozo}/${u.de}`).sort();
  const deFichero = new Map(partes.flat().map((u) => [u.fichero, u.de]));
  const esperadas = ficheros.flatMap((f) => Array.from({ length: deFichero.get(f) ?? 1 }, (_, i) => `${f} ${i + 1}/${deFichero.get(f) ?? 1}`)).sort();
  assert.deepEqual(claves, esperadas);
}

test('reparto: las partes, juntas, son exactamente los ficheros de tests/*.test.mjs, sin repetir ni olvidar', () => {
  assert.deepEqual(ficherosDeTests(), enDisco);
  assert.ok(partibles.includes('app.test.mjs') && partibles.includes('bloqueos.test.mjs'));
  for (const nivel of ['rapido', 'completo']) for (let n = 1; n <= 10; n++) {
    const partes = repartir(enDisco, partibles, leerTiempos(nivel), n);
    assert.equal(partes.length, n);
    esReparto(partes, enDisco);
    assert.deepEqual(repartir(enDisco, partibles, leerTiempos(nivel), n), partes, 'todas las máquinas calculan el mismo');
  }
});

test('reparto: un fichero nuevo sin tiempo guardado se ejecuta (y también sin ningún tiempo)', () => {
  const conNuevo = [...enDisco, 'zz-nuevo.test.mjs'];
  for (const nivel of ['rapido', 'completo']) {
    assert.equal(leerTiempos(nivel).ficheros['zz-nuevo.test.mjs'], undefined);
    const partes = repartir(conNuevo, partibles, leerTiempos(nivel), 8);
    esReparto(partes, conNuevo);
    assert.equal(partes.flat().filter((u) => u.fichero === 'zz-nuevo.test.mjs').length, 1);
  }
  esReparto(repartir(conNuevo, partibles, { ficheros: {}, tests: {} }, 8), conNuevo);
});

test('reparto: cada test de un fichero partido cae en un trozo y solo en uno, con o sin tiempo guardado', () => {
  for (const nivel of ['rapido', 'completo']) for (const f of partibles) for (let k = 1; k <= 10; k++) {
    const trozoDe = crearTrozos(leerTiempos(nivel).tests[f], k);
    [...Object.keys(leerTiempos(nivel).tests[f] || {}), 'uno nuevo', 'otro nuevo'].forEach((nombre, i) => {
      const t = trozoDe(nombre, i);
      assert.ok(Number.isInteger(t) && t >= 1 && t <= k, `${f}: «${nombre}» → ${t}`);
    });
  }
});

test('reparto: los trozos de un fichero, ejecutados de verdad, suman todos sus tests, una vez cada uno', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trozos-'));
  try {
    const fichero = path.join(dir, 'muestra.test.mjs');
    fs.writeFileSync(fichero, `import { test } from ${JSON.stringify(pathToFileURL(path.join(raiz, 'tests/trozos.mjs')).href)};\n`
      + 'for (let i = 0; i < 7; i++) test(`caso ${i}`, () => {});\ntest(\'con opciones\', { timeout: 1000 }, () => {});\ntest.skip(\'omitido\', () => {});\n');
    const lanzar = (trozo) => {
      const env = { ...process.env, TROZO: trozo, TROZO_INFORME: path.join(dir, 'informe.json') };
      delete env.NODE_TEST_CONTEXT; // si no, Node no ejecuta un --test dentro de otro
      const r = spawnSync(process.execPath, ['--test', `--test-reporter=${pathToFileURL(path.join(raiz, 'scripts/reporter-tiempos.mjs')).href}`, fichero], { cwd: raiz, env, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      return r.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l).nombre);
    };
    const todos = lanzar('1/1').sort();
    assert.equal(todos.length, 9);
    const porTrozos = [];
    for (const trozo of ['1/3', '2/3', '3/3']) {
      const nombres = lanzar(trozo);
      assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'informe.json'), 'utf8')), { enFichero: 9, propios: nombres.length });
      porTrozos.push(...nombres);
    }
    assert.deepEqual(porTrozos.sort(), todos);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('reparto: el resumen final falla si falta una parte, un fichero, un trozo o un test, si algo se repite o si algo falla', () => {
  const informes = () => repartir(enDisco, partibles, leerTiempos('rapido'), 8).map((us, i) => ({
    nivel: 'rapido', parte: i + 1, partes: 8, unidades: us.map((u) => ({ ...u, estado: 0, enFichero: u.de * 2, propios: 2, tests: [] })),
  }));
  assert.deepEqual(comprobarInformes(informes(), enDisco), []);
  const partido = (is) => is.flatMap((i) => i.unidades).find((u) => u.de > 1);
  assert.ok(partido(informes()), 'con 8 partes hay algún fichero partido');
  const sabotajes = {
    'sin informes': () => [],
    'falta una parte': (is) => is.slice(1),
    'parte repetida': (is) => [...is, is[0]],
    'falta un fichero': (is) => { is[0].unidades.pop(); return is; },
    'fichero repetido': (is) => { is[0].unidades.push(is[1].unidades[0]); return is; },
    'un trozo lanza un test de menos': (is) => { partido(is).propios--; return is; },
    'un trozo sin recuento': (is) => { delete partido(is).propios; return is; },
    'algo falla': (is) => { is[3].unidades[0].estado = 1; return is; },
    'un test omitido': (is) => { is[2].unidades[0].tests.push({ nombre: 'x', nivel: 0, ms: 1, ok: true, omitido: true }); return is; },
  };
  for (const [que, sabotear] of Object.entries(sabotajes)) assert.ok(comprobarInformes(sabotear(informes()), enDisco).length > 0, que);
  assert.ok(comprobarInformes(informes(), [...enDisco, 'zz-nuevo.test.mjs']).some((e) => e.includes('zz-nuevo')), 'un fichero de tests/ que nadie ha ejecutado');
});

test('reparto: la Action lanza todas las partes, como mucho 10, y el resultado depende de todas', () => {
  const yml = fs.readFileSync(path.join(raiz, '.github/workflows/tests.yml'), 'utf8');
  const listas = [...yml.matchAll(/'(\["1\/\d+".*?\])'/g)].map((m) => JSON.parse(m[1]));
  assert.equal(listas.length, 3, 'humo, completo y rápido');
  for (const partes of listas) {
    assert.ok(partes.length <= 10);
    assert.deepEqual(partes, partes.map((_, i) => `${i + 1}/${partes.length}`));
  }
  assert.match(yml, /fail-fast: false/);
  assert.match(yml, /needs: partes\n\s+if: always\(\)/);
});

test('reparto: ningún test lee la documentación (los push que solo la cambian no lanzan los tests)', () => {
  const ficheros = [...fs.readdirSync(path.join(raiz, 'tests')).filter((f) => f.endsWith('.mjs') && f !== 'reparto.test.mjs').map((f) => `tests/${f}`), 'scripts/build.mjs', 'scripts/construir.mjs'];
  for (const f of ficheros) {
    const codigo = fs.readFileSync(path.join(raiz, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    assert.doesNotMatch(codigo, /\.md\b|\bdocs\b/, `${f} usa documentación: quítalo de paths-ignore en tests.yml o lanza ese test aparte`);
  }
});

test('areas: todo src/ y todo tests/ tiene regla, con áreas que existen; cada fichero de tests está en algún área', () => {
  const rutas = ['src', 'tests'].flatMap((d) => fs.readdirSync(path.join(raiz, d), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.parentPath.includes('.resultados')).map((e) => path.relative(raiz, path.join(e.parentPath, e.name)).replaceAll('\\', '/')));
  const comunesDeTests = ['tests/util.mjs', 'tests/paralelo.mjs', 'tests/trabajador.mjs'];
  for (const r of rutas) {
    const a = areasDeFichero(r);
    if (a === null) assert.ok(comunesDeTests.includes(r), `${r}: sin regla en scripts/areas.mjs`);
    else if (a !== COMUN) for (const x of a) assert.ok(x.startsWith('=') || AREAS[x], `${r}: área desconocida ${x}`);
  }
  const conArea = new Set(Object.values(AREAS).flatMap((a) => a.ficheros.map((f) => `${f}.test.mjs`)));
  assert.deepEqual(enDisco.filter((f) => !conArea.has(f)), []);
  assert.deepEqual([...conArea].filter((f) => !enDisco.includes(f)), []);
});

test('areas: deducción a partir de los ficheros cambiados', () => {
  assert.deepEqual(deducirAreas(['src/puzzles/skewb.js', 'README.md', 'docs/carga/final.json']), { areas: ['skewb'], ficheros: [], comunes: [] });
  assert.deepEqual(deducirAreas(['src/core/perm.js', 'src/puzzles/index.js', 'package.json']), { areas: [], ficheros: [], comunes: ['src/core/perm.js', 'src/puzzles/index.js', 'package.json'] });
  assert.deepEqual(deducirAreas(['tests/fto.test.mjs', 'src/app/vista3d.js']), { areas: ['3d', 'app'], ficheros: ['fto'], comunes: [] });
});

// Repaso general (TST-6): con la página de tutoriales rota, o `colocarPiezas` roto en un puzzle, `test:solo` decía «todo pasa»
test('areas: al cambiar un tutorial se prueba su página, y al cambiar un puzzle, su «Colocar piezas»', () => {
  assert.ok(['app', 'colocar'].every((f) => COMPARTIDOS.includes(f)));
  const casa = (area, nombre) => new RegExp(AREAS[area].patron).test(nombre);
  const app = [...fs.readFileSync(path.join(raiz, 'tests/app.test.mjs'), 'utf8').matchAll(/^test\('(app: [^']+)'/gm)].map((m) => m[1]);
  for (const inicio of ['app: Tutorials', 'app: consejos de vendados', 'app: Con tu cubo']) {
    const suyos = app.filter((n) => n.startsWith(inicio));
    assert.ok(suyos.length && suyos.every((n) => casa('tutoriales', n)), inicio);
  }
  const deId = { fto: 'fto', clover: 'clover', 'clover-jumbling': 'clover' };
  for (const { id, nombre, categoria } of [...REGISTRO, ...OCULTOS]) {
    const area = AREAS[id] ? id : deId[id] ?? { shapemods: 'shapemods', siamese: 'siamese', cuboids: 'cuboides', cuboides: 'cuboides' }[categoria];
    assert.ok(area, `${id} (${categoria}): sin área`);
    assert.ok(casa(area, `colocar: modelo de cada puzzle, ${nombre} (tipos y piezas fijas colocadas solas)`), `${id}: test:solo ${area} no prueba «Colocar piezas»`);
  }
});
