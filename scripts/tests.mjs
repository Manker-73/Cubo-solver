// Lanza la suite de tests por niveles (ver README.md, "Tests"):
//
//   node scripts/tests.mjs humo                 # ~2,5 min: tipos (tsc), humo de los puzzles, registro y humo de la app
//   node scripts/tests.mjs rapido               # todo, con menos casos en los tests caros
//   node scripts/tests.mjs completo             # los mismos tests y casos que npm test
//   node scripts/tests.mjs rapido --parte 3/8   # solo la parte 3 de 8 (la Action las lanza a la vez); también completo
//   node scripts/tests.mjs solo skewb aprender  # solo lo de esas áreas (nivel rápido)
//   node scripts/tests.mjs solo                 # las áreas, deducidas de los ficheros cambiados respecto a origin/main
//   node scripts/tests.mjs resumen <dir>        # junta los informes de las partes: ✔/✘ y tiempos por fichero
//                                               # (--guardar: actualiza tests/tiempos.json con ellos)
//
// Siempre un fichero a la vez (--test-concurrency=1): los tests largos ya reparten los casos
// entre worker_threads y varios solvers tienen límite de tiempo (ver DECISIONES.md).
// Variables que se respetan si vienen de fuera: CASOS, NIVEL, HILOS, CASOS_NXN, CASOS_MEGA,
// CASOS_BLOQUEOS, CASOS_APRENDER, TAMANOS, BLOQUEOS. INFORME=<fichero>: dónde dejar el informe de una parte.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AREAS, ALIAS, COMPARTIDOS, deducirAreas } from './areas.mjs';
import { raiz, FICHERO_TIEMPOS, ficherosDeTests, sePuedePartir, leerTiempos, repartir, nombreUnidad, comprobarInformes } from './reparto.mjs';

const todos = ficherosDeTests();
const f = (nombre) => `tests/${nombre}.test.mjs`;

function ejecutar(ficheros, { patrones = [], env = {} } = {}) {
  if (!ficheros.length) return 0;
  const args = ['--test', '--test-concurrency=1', '--test-reporter=spec', ...patrones.map((p) => `--test-name-pattern=${p}`), ...ficheros];
  const r = spawnSync(process.execPath, args, { cwd: raiz, stdio: 'inherit', env: { ...process.env, ...env } });
  return r.status ?? 1;
}

/** npm run tipos (tsc --noEmit, < 1 s): comprueba los ficheros con // @ts-check contra src/core/tipos.d.ts. */
function tipos() {
  console.log('tipos: tsc --noEmit');
  const t = Date.now();
  const r = spawnSync(process.execPath, [path.join(raiz, 'node_modules/typescript/bin/tsc'), '--noEmit', '-p', raiz], { cwd: raiz, stdio: 'inherit' });
  console.log(`tipos: ${r.status === 0 ? 'sin errores' : 'HAY ERRORES'} (${((Date.now() - t) / 1000).toFixed(1)} s)\n`);
  return r.status ?? 1;
}

/** Ejecuta unidades (ficheros o trozos) una detrás de otra y mide cada una. */
function ejecutarUnidades(unidades, env) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tests-'));
  const hechas = [];
  for (const u of unidades) {
    console.log(`\n▶ ${nombreUnidad(u)}`);
    const lineas = path.join(tmp, 'tests.jsonl'), delTrozo = path.join(tmp, 'trozo.json');
    for (const x of [lineas, delTrozo]) fs.rmSync(x, { force: true });
    const t = Date.now();
    const r = spawnSync(process.execPath, ['--test', '--test-concurrency=1',
      '--test-reporter=spec', '--test-reporter-destination=stdout',
      '--test-reporter=./scripts/reporter-tiempos.mjs', `--test-reporter-destination=${lineas}`, `tests/${u.fichero}`],
    { cwd: raiz, stdio: 'inherit', env: { ...process.env, ...env, ...(u.de > 1 ? { TROZO: `${u.trozo}/${u.de}`, TROZO_INFORME: delTrozo } : {}) } });
    const tests = fs.existsSync(lineas) ? fs.readFileSync(lineas, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const { enFichero, propios } = fs.existsSync(delTrozo) ? JSON.parse(fs.readFileSync(delTrozo, 'utf8')) : {};
    hechas.push({ fichero: u.fichero, trozo: u.trozo, de: u.de, enFichero, propios, estado: r.status ?? 1, s: (Date.now() - t) / 1000, tests });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return hechas;
}

/** Tabla de tiempos por fichero y recuento de tests; devuelve las líneas (en Markdown si se pide). */
function tablaDeTiempos(unidades, markdown = false) {
  const porFichero = new Map();
  for (const u of unidades) {
    const x = porFichero.get(u.fichero) || { s: 0, tests: 0, de: u.de, mal: false };
    x.s += u.s; x.tests += u.tests.length; x.mal ||= u.estado !== 0;
    porFichero.set(u.fichero, x);
  }
  const filas = [...porFichero].sort((a, b) => b[1].s - a[1].s);
  const tests = unidades.flatMap((u) => u.tests);
  const total = `${tests.length} tests en ${filas.length} ficheros: ${tests.filter((t) => t.ok && !t.omitido).length} pasan, ${tests.filter((t) => !t.ok).length} fallan, ${tests.filter((t) => t.omitido).length} omitidos`;
  const texto = markdown
    ? ['| Fichero | Segundos | Tests | Trozos |', '|---|--:|--:|--:|', ...filas.map(([n, x]) => `| ${x.mal ? '✘ ' : ''}${n} | ${x.s.toFixed(0)} | ${x.tests} | ${x.de} |`), '', total]
    : ['Tiempo por fichero:', ...filas.map(([n, x]) => `${x.s.toFixed(1).padStart(8)} s  ${String(x.tests).padStart(3)} tests  ${n}${x.de > 1 ? ` (en ${x.de} trozos)` : ''}${x.mal ? '  ✘' : ''}`), '', total];
  return texto;
}

/** Niveles rapido y completo: todos los ficheros, o solo una parte del reparto. */
function suite(nivel, env, args) {
  const i = args.indexOf('--parte');
  let unidades = todos.map((fichero) => ({ fichero, trozo: 1, de: 1 }));
  let parte = 1, partes = 1;
  if (i >= 0) {
    [parte, partes] = (/^\d+\/\d+$/.test(args[i + 1] || '') ? args[i + 1] : '0/0').split('/').map(Number);
    if (!(parte >= 1 && parte <= partes)) { console.error('Uso: --parte <n>/<total>, p. ej. --parte 3/8'); process.exit(2); }
    unidades = repartir(todos, todos.filter((x) => sePuedePartir(x)), leerTiempos(nivel), partes)[parte - 1];
    console.log(`${nivel}, parte ${parte}/${partes}: ${unidades.map(nombreUnidad).join(', ')}`);
  }
  const hechas = ejecutarUnidades(unidades, env);
  if (process.env.INFORME) fs.writeFileSync(process.env.INFORME, JSON.stringify({ nivel, parte, partes, unidades: hechas }));
  console.log('\n' + tablaDeTiempos(hechas).join('\n'));
  const mal = hechas.filter((u) => u.estado !== 0);
  if (mal.length) console.log(`\nCon fallos: ${mal.map(nombreUnidad).join(', ')}\n${mal.flatMap((u) => u.tests.filter((t) => !t.ok).map((t) => `  ✖ ${t.nombre}`)).join('\n')}`);
  return mal.length ? 1 : 0;
}

/** Último trabajo de la Action: junta los informes de las partes y comprueba que no falta nada. */
function resumen(args) {
  const dir = args.find((a) => !a.startsWith('--'));
  if (!dir) { console.error('Uso: node scripts/tests.mjs resumen <directorio con los informes> [--guardar]'); process.exit(2); }
  const informes = fs.readdirSync(dir, { recursive: true }).filter((x) => x.endsWith('.json')).map((x) => JSON.parse(fs.readFileSync(path.join(dir, x), 'utf8'))).sort((a, b) => a.parte - b.parte);
  const unidades = informes.flatMap((i) => i.unidades);
  const errores = comprobarInformes(informes, todos);
  for (const i of informes) console.log(`parte ${i.parte}/${i.partes}: ${i.unidades.reduce((a, u) => a + u.s, 0).toFixed(0)} s — ${i.unidades.map(nombreUnidad).join(', ')}`);
  console.log('\n' + tablaDeTiempos(unidades).join('\n'));
  console.log(errores.length ? `\nProblemas:\n${errores.map((e) => `  ✘ ${e}`).join('\n')}` : '\nCada fichero se ha ejecutado exactamente una vez.');
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, [...errores.map((e) => `- ✘ ${e}`), '', ...tablaDeTiempos(unidades, true), ''].join('\n'));
  if (args.includes('--guardar') && !errores.length) guardarTiempos(informes[0].nivel, unidades);
  return errores.length ? 1 : 0;
}

/** tests/tiempos.json: segundos de cada fichero y, en los que se pueden partir, de cada test. */
function guardarTiempos(nivel, unidades) {
  const ficheros = {}, tests = {};
  for (const x of todos) {
    const suyas = unidades.filter((u) => u.fichero === x);
    ficheros[x] = +suyas.reduce((a, u) => a + u.s, 0).toFixed(1);
    if (sePuedePartir(x)) tests[x] = Object.fromEntries(suyas.flatMap((u) => u.tests).filter((t) => t.nivel === 0).map((t) => [t.nombre, +(t.ms / 1000).toFixed(1)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  }
  let previo = {};
  try { previo = JSON.parse(fs.readFileSync(FICHERO_TIEMPOS, 'utf8')); } catch { /* primera vez */ }
  fs.writeFileSync(FICHERO_TIEMPOS, JSON.stringify({ ...previo, [nivel]: { ficheros, tests } }, null, 1) + '\n');
  console.log(`Tiempos guardados en ${path.relative(raiz, FICHERO_TIEMPOS)} (${nivel})`);
}

/** Ficheros cambiados respecto a origin/main: commits sin subir, cambios sin commitear y ficheros nuevos. */
function ficherosCambiados() {
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: raiz, encoding: 'utf8' });
    if (r.status !== 0) { console.error(`No se puede comparar con origin/main (git ${args[0]}: ${(r.stderr || '').trim()}). Di las áreas a mano.`); process.exit(2); }
    return r.stdout;
  };
  const base = git('merge-base', 'origin/main', 'HEAD').trim();
  const lista = git('diff', '--name-only', '--no-renames', '-z', base) + git('ls-files', '--others', '--exclude-standard', '-z');
  return [...new Set(lista.split('\0').filter(Boolean))].sort();
}

const [nivel = 'rapido', ...resto] = process.argv.slice(2);
const t0 = Date.now();
let estado;
const rapido = { CASOS: process.env.CASOS || '100', NIVEL: process.env.NIVEL || 'rapido' };

if (nivel === 'completo') {
  estado = suite(nivel, { CASOS: process.env.CASOS || '1000' }, resto);
} else if (nivel === 'rapido') {
  estado = suite(nivel, rapido, resto);
} else if (nivel === 'resumen') {
  estado = resumen(resto);
} else if (nivel === 'humo') {
  const errTipos = tipos();
  estado = ejecutar([f('humo'), f('registro'), f('diseno'), f('app')], {
    env: { NIVEL: 'humo', CASOS: process.env.CASOS || '100' },
    // noche 11: diseño (rutas y contraste), navegación entre secciones, tema, enlaces antiguos y recorrido completo
    patrones: ['^humo:', '^registro:', '^interfaz:', '^diseño:', '^app: sin Worker, construye', '^app: con Web Worker',
      '^app: navegación', '^app: tema', '^app: bloqueos compartidos por URL', '^app: recorrido completo',
      // noche 14: colocar piezas en pantalla completa (WCA y Bandaged, 3x3 y 4x4)
      '^app: colocar piezas',
      // noche 15: Cuboids (portada, rutas, los tres puzzles y colocar piezas)
      '^app: Cuboids',
      // sesión «conmutadores y conjugados para tu 3x3 bandaged»: «Con tu cubo», cancelar y el 5x5 de TheMaoiSha
      '^app: Con tu cubo'],
  }) || errTipos;
} else if (nivel === 'solo') {
  let areas = resto.map((a) => ALIAS[a] || ALIAS[a.toLowerCase()] || a.toLowerCase());
  const malas = areas.filter((a) => !AREAS[a]);
  if (malas.length) {
    console.error(`Área desconocida: ${malas.join(', ')}. Uso: npm run test:solo [-- <área> <área>…]\nÁreas: ${Object.keys(AREAS).join(', ')}`);
    process.exit(2);
  }
  let sueltos = [];
  if (!areas.length) {
    const cambiados = ficherosCambiados();
    const d = deducirAreas(cambiados);
    areas = d.areas;
    sueltos = d.ficheros.filter((x) => todos.includes(`${x}.test.mjs`)); // uno borrado no se ejecuta
    console.log(`test:solo sin áreas: ${cambiados.length} ficheros cambiados respecto a origin/main → ${[...areas, ...sueltos.map((x) => `${x}.test.mjs`)].join(', ') || 'ningún área'}`);
    if (d.comunes.length) console.log(`\nAVISO: ha cambiado algo común, que usa casi todo: ${d.comunes.join(', ')}\nEsto no lo cubre un área. Lanza además «npm run test:humo» y las áreas que usen lo cambiado («npm run test:solo -- <área>…»);\nal hacer push, la Action pasa todos los tests, y si afecta a solvers, modelos o bloqueos, lanza la suite completa en GitHub.\n`);
    if (!areas.length && !sueltos.length && !d.comunes.length) { console.log('Nada de lo cambiado tiene tests.'); process.exit(0); }
  }
  const propios = [...new Set([...areas.flatMap((a) => AREAS[a].ficheros), ...sueltos])];
  // las huellas de los giros siempre (2 s): son lo único que detecta un giro invertido
  const patrones = [...new Set([...areas.map((a) => AREAS[a].patron).filter(Boolean), '^humo: huellas'])];
  const tamanos = areas.map((a) => AREAS[a].tamano).filter(Boolean);
  // solo un tamaño de NxN pedido (y no "nxn" entero): el fichero de cubos grandes solo con esos
  const env = { ...rapido, ...(tamanos.length && !areas.includes('nxn') && !process.env.TAMANOS ? { TAMANOS: tamanos.join(',') } : {}) };
  console.log(`test:solo ${areas.join(' ')} — ficheros: ${propios.join(', ') || '(ninguno)'}; y en ${COMPARTIDOS.filter((c) => !propios.includes(c)).join(', ')}: /${patrones.join('|') || '(nada)'}/`);
  estado = ejecutar(propios.map(f), { env });
  const compartidos = COMPARTIDOS.filter((c) => !propios.includes(c));
  if (patrones.length) estado = ejecutar(compartidos.map(f), { env, patrones }) || estado;
} else {
  console.error('Uso: node scripts/tests.mjs <humo|rapido|completo|solo|resumen> [áreas… | --parte n/total]');
  process.exit(2);
}
console.log(`\n${nivel}: ${estado === 0 ? 'todo pasa' : 'HAY FALLOS'} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(estado);
