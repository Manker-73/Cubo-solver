// Áreas de `npm run test:solo` y qué áreas tocan los ficheros cambiados.

// ficheros: se ejecutan enteros; patron: nombres de tests de los ficheros compartidos (humo, vista 3D,
// registro, app, colocar) que también son de esa área.
export const AREAS = {
  '2x2': { ficheros: ['cubo2'], patron: '2x2' },
  '3x3': { ficheros: ['cubo3', 'oll-numeros', 'ultima-capa'], patron: '3x3' },
  nxn: { ficheros: ['cubo-grande', 'nxn', 'nxn-grupo'], patron: 'NxN|[4-7]x[4-7]' },
  pyraminx: { ficheros: ['pyraminx'], patron: 'Pyraminx' },
  skewb: { ficheros: ['skewb'], patron: 'Skewb' },
  square1: { ficheros: ['square1'], patron: 'Square-1' },
  megaminx: { ficheros: ['megaminx', 'megaminx-pochmann'], patron: 'Megaminx' },
  fto: { ficheros: ['fto', 'tutorial-fto'], patron: 'FTO' },
  cuboides: { ficheros: ['cuboides', 'cuboides-base', 'cuboide-2x2x4', 'cuboide-3x3x4', 'cuboide-3x3x5', 'super-floppy'], patron: 'Cuboids|cuboides|3x3x1|3x3x2|2x2x3|2x2x4|3x3x4|3x3x5|Super Floppy' },
  shapemods: { ficheros: ['shapemods', 'shapemods-colores', 'shapemods-tetraedro'], patron: 'Shape Mods|shape mods|Mirror|Fisher|Windmill|Axis|Mastermorphix|Pyramorphix' },
  'puppet-v2': { ficheros: ['puppet-v2'], patron: 'Puppet' },
  siamese: { ficheros: ['siameses'], patron: 'Siamese' },
  vendado: { ficheros: ['bloqueos', 'algoritmos-bandaged'], patron: 'vendado|bloqueos' },
  algoritmos: { ficheros: ['algoritmos-bandaged'], patron: 'algoritmos de|Con tu cubo' },
  clover: { ficheros: ['clover', 'clover-jumbling'], patron: 'Clover' },
  kilominx: { ficheros: ['kilominx'], patron: 'Kilominx' },
  mixup: { ficheros: ['mixup'], patron: 'Mixup' },
  'time-machine': { ficheros: ['time-machine'], patron: 'Time Machine' },
  'skewb-2x2': { ficheros: ['skewb-2x2'], patron: 'Skewb 2x2' },
  colocar: { ficheros: ['colocar'], patron: 'colocar|Colocar' },
  '3d': { ficheros: ['vista3d'], patron: '3D' },
  app: { ficheros: ['app', 'diseno', 'colores'], patron: null },
  colores: { ficheros: ['colores'], patron: null },
  diseno: { ficheros: ['diseno'], patron: 'diseño' },
  humo: { ficheros: ['humo'], patron: null },
  cercanos: { ficheros: ['cercanos'], patron: 'cerca del resuelto' },
  resuelto: { ficheros: ['esta-resuelto'], patron: 'estaResuelto' },
  azar: { ficheros: ['azar'], patron: 'azar' },
  cancelacion: { ficheros: ['cancelacion'], patron: 'cancelación|se corta|Cancelar' },
  registro: { ficheros: ['registro'], patron: 'registro|interfaz' },
  reparto: { ficheros: ['reparto'], patron: null },
  comprobaciones: { ficheros: ['comprobaciones', 'build'], patron: null },
  tutoriales: { ficheros: ['tutoriales', 'diagramas', 'notacion', 'tutorial-fto'], patron: 'tutorial|notación|Tutorials|diagrama|consejos de vendados|Con tu cubo' },
};
export const ALIAS = { siameses: 'siamese', siames: 'siamese', tutorials: 'tutoriales', tutorial: 'tutoriales', 'shape-mods': 'shapemods', mirror: 'shapemods', fisher: 'shapemods', windmill: 'shapemods', axis: 'shapemods', mastermorphix: 'shapemods', pyramorphix: 'shapemods', cuboids: 'cuboides', cuboide: 'cuboides', superfloppy: 'cuboides', 'super-floppy': 'cuboides', 'diseño': 'diseno', tema: 'diseno', sq1: 'square1', 'square-1': 'square1', bloqueos: 'vendado', mega: 'megaminx', pyra: 'pyraminx', vista3d: 'vista3d', '3D': '3d', interfaz: 'registro' };
for (const N of [4, 5, 6, 7]) AREAS[`${N}x${N}`] = { ficheros: ['cubo-grande', 'nxn'], patron: `NxN|${N}x${N}`, tamano: N };
AREAS.vista3d = AREAS['3d'];
// (app y colocar: lo que monta la página de tutoriales y los `colocarPiezas` de cada puzzle solo se prueba ahí)
export const COMPARTIDOS = ['humo', 'vista3d', 'registro', 'app', 'colocar', 'cercanos', 'esta-resuelto', 'azar', 'cancelacion'];

// Qué áreas toca cada fichero (la primera regla que casa). COMUN: lo usa casi todo, no se deduce un área. []: ningún
// test. '=fichero': ese fichero de tests entero. tests/reparto.test.mjs comprueba que todo src/ tiene regla.
export const COMUN = 'comun';
const REGLAS = [
  [/\.md$|^docs\/|^dist\/|^tests\/resultados\/|^\.gitignore$/, []],
  [/^tests\/reparto\.test|^tests\/(tiempos\.json|trozos\.mjs)$|^scripts\/(tests|reparto|areas|reporter-tiempos)\.mjs$|^\.github\/workflows\/tests\.yml$/, ['reparto']],
  [/^tests\/(.+)\.test\.mjs$/, ['=']],
  [/^tests\/huellas\.json$/, ['humo']],
  [/^tests\/tutoriales-efecto/, ['tutoriales']],
  [/^tests\/textos-visibles/, ['diseno']],
  [/^tests\/kociemba-referencia/, ['shapemods']],
  [/^scripts\/(build|construir)\.mjs$/, ['app', 'comprobaciones']],
  [/^scripts\/(comprobar|comparar)-.*\.py$|^scripts\/esperas\.py$/, ['comprobaciones']],
  [/^(scripts|\.github|\.claude)\//, []],
  [/^src\/core\/(bloqueos|calidad-practico|tabla-estados|minkwitz)/, ['vendado']],
  [/^src\/core\/colocar\.js$/, ['colocar']],
  [/^src\/core\/cortes-esfericos/, ['clover']],
  [/^src\/core\/cancelacion/, ['cancelacion', 'app']],
  [/^src\/core\/busqueda-corta/, ['nxn', 'fto']],
  [/^src\/core\/|^src\/puzzles\/(index|nxn|cubo-comun)\.js$/, COMUN],
  [/^src\/puzzles\/cubo2/, ['2x2']],
  [/^src\/puzzles\/(cubo3-bloqueos|nxn-bloqueos|nxn-identidad|vendado)/, ['vendado']],
  [/^src\/puzzles\/cubo3/, ['3x3', 'nxn', 'vendado']],
  [/^src\/puzzles\/kociemba/, ['3x3', 'nxn', 'vendado', 'shapemods']],
  [/^src\/puzzles\/nxn-colocar/, ['colocar']],
  [/^src\/puzzles\/(cubo-grande|nxn-|tpr4)/, ['nxn', 'vendado']],
  [/^src\/puzzles\/(cuboide|super-floppy)/, ['cuboides']],
  [/^src\/puzzles\/fto/, ['fto']],
  [/^src\/puzzles\/megaminx-geo/, ['megaminx', 'kilominx']],
  [/^src\/puzzles\/megaminx/, ['megaminx']],
  [/^src\/puzzles\/pyraminx/, ['pyraminx']],
  [/^src\/puzzles\/shapemod/, ['shapemods']],
  [/^src\/puzzles\/puppet/, ['puppet-v2']],
  [/^tests\/puppet-modelo/, ['puppet-v2']],
  [/^src\/puzzles\/siames/, ['siamese']],
  [/^src\/puzzles\/skewb-2x2/, ['skewb-2x2']],
  [/^src\/puzzles\/skewb/, ['skewb']],
  [/^src\/puzzles\/square1/, ['square1']],
  [/^src\/puzzles\/clover/, ['clover']],
  [/^src\/puzzles\/kilominx/, ['kilominx']],
  [/^src\/puzzles\/mixup/, ['mixup']],
  // (su tabla de las esquinas es también la del Skewb 2x2)
  [/^src\/puzzles\/time-machine/, ['time-machine', 'skewb-2x2']],
  [/^src\/tutoriales\/algoritmos/, ['tutoriales', '3x3']],
  [/^src\/tutoriales\//, ['tutoriales']],
  [/^src\/app\/(vista3d|escena3d)/, ['3d', 'app']],
  [/^src\/app\//, ['app']],
];

/** Regla de un fichero (ruta con /, relativa a la raíz): lista de áreas, COMUN, o null si no hay ninguna. */
export function areasDeFichero(ruta) {
  const regla = REGLAS.find(([re]) => re.test(ruta));
  if (!regla) return null;
  return Array.isArray(regla[1]) ? regla[1].map((a) => (a === '=' ? '=' + ruta.match(regla[0])[1] : a)) : regla[1];
}

/** Áreas de una lista de ficheros cambiados; `comunes`: los que usa casi todo (o que no tienen regla). */
export function deducirAreas(rutas) {
  const areas = new Set(), ficheros = new Set(), comunes = [];
  for (const r of rutas) {
    const a = areasDeFichero(r);
    if (a === null || a === COMUN) comunes.push(r);
    else for (const x of a) if (x.startsWith('=')) ficheros.add(x.slice(1)); else areas.add(x);
  }
  return { areas: [...areas], ficheros: [...ficheros], comunes };
}
