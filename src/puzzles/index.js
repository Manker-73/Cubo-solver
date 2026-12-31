// @ts-check
// Registro de puzzles. Para añadir un puzzle nuevo: crear su módulo (que exporte un puzzle hecho con
// definirPuzzle, o una función que lo construya) y añadir aquí su entrada.
// La interfaz y los tests no necesitan ningún otro cambio.
//
// Registro PEREZOSO (sesión «carga más rápida», 27/11/2026): cada entrada dice lo que la portada y los
// selectores necesitan (id, nombre, categoría, coste del scramble y capacidades) SIN construir el puzzle.
// Se construye la primera vez que se pide con `cargarPuzzle(id)`: es asíncrona porque su módulo se carga
// con import() y así tampoco se ejecuta hasta entonces el código de nivel superior del módulo (geometrías,
// piezas). Antes, al abrir la página se construían los 16, en la página y otra vez en el Worker (~0,35 s
// de CPU en un portátil, ~1,7 s en un móvil; ver docs/investigacion-carga.md). En el build (un solo
// fichero), esbuild deja cada módulo cargado con import() en una función que se ejecuta al pedirlo.
// Una vez cargado, `puzzleCargado(id)` lo da sin esperar. El test del registro comprueba que cada entrada
// coincide con su puzzle construido (nombre, coste, capacidades).
//
// `categoria`: sección de la app en la que aparece cada puzzle (ver src/app/secciones.js): 'wca' = WCA
// Puzzles, 'cuboids' = Cuboids (noche 15), 'shapemods' = Shape Mods (noche 16), 'others' = Others (noche 19), 'siamese' = Siamese Cubes. Es un dato del registro,
// no de la interfaz común: los módulos de los puzzles no lo conocen. El 3x3 vendado (Bandaged Cubes) es el
// 3x3 de esta lista envuelto por puzzleConBloqueos; el 4x4 y el 5x5 vendados (noche 13), los de esta lista
// con el estado de identidades (nxn-identidad.js), en BANDAGED.

/** @import { Categoria, Capacidades, EntradaRegistro, EntradaBandaged, PuzzleRegistrado, PuzzlePronto, Puzzle, EstadoPegatinas } from '../core/tipos.js' */

/** @type {Capacidades} */
const TODAS = { scramble: true, validar: true, resolver: true, editar: true };

/** Colores de los shape mods con forma de tetraedro: los del Pyraminx. */
const PALETA_TETRAEDRO = [{ nombre: 'verde', hex: '#2a9d4b' }, { nombre: 'rojo', hex: '#d62828' }, { nombre: 'azul', hex: '#1d5ad8' }, { nombre: 'amarillo', hex: '#ffd60a' }];

/**
 * Entradas de una categoría.
 * @param {Categoria} categoria
 * @param {Array<Omit<EntradaRegistro, 'categoria'>>} lista
 * @returns {EntradaRegistro[]}
 */
const conCategoria = (categoria, lista) => lista.map((e) => ({ ...e, categoria }));

/** Un cubo NxN grande (4x4–7x7): todos de cubo-grande.js. @param {number} n @returns {Omit<EntradaRegistro, 'categoria'>} */
const cuboGrande = (n) => ({
  id: `${n}x${n}`, nombre: `${n}x${n}`, costeScramble: 0, capacidades: TODAS,
  crear: async () => (await import('./cubo-grande.js')).crearCuboGrande(n),
});

/**
 * Cuboids (noche 15): a = ancho (R/L), b = fondo (F/B), c = alto (U/D); las caras cuadradas arriba y abajo.
 * Un cuboide pequeño más es una línea aquí: crearCuboide deduce todo de las medidas (los grandes, con su solver, abajo).
 * @param {number} a @param {number} b @param {number} c @param {string} nombre @param {number} costeScramble
 * @param {number} [distanciaMinima] giros, como poco, de un scramble (su distancia al resuelto)
 * @returns {Omit<EntradaRegistro, 'categoria'>}
 */
const cuboide = (a, b, c, nombre, costeScramble, distanciaMinima = 1) => {
  const id = `${a}x${b}x${c}`;
  return { id, nombre, costeScramble, capacidades: TODAS, crear: async () => (await import('./cuboide.js')).crearCuboide(a, b, c, { id, nombre, costeScramble, distanciaMinima }) };
};

/** @type {EntradaRegistro[]} */
export const REGISTRO = conCategoria('wca', [
  { id: '2x2', nombre: '2x2', costeScramble: 300, capacidades: TODAS, crear: async () => (await import('./cubo2.js')).default },
  { id: '3x3', nombre: '3x3', costeScramble: 800, capacidades: TODAS, crear: async () => (await import('./cubo3.js')).default },
  cuboGrande(4),
  cuboGrande(5),
  cuboGrande(6),
  cuboGrande(7),
  { id: 'pyraminx', nombre: 'Pyraminx', costeScramble: 250, capacidades: TODAS, crear: async () => (await import('./pyraminx.js')).default },
  { id: 'skewb', nombre: 'Skewb', costeScramble: 100, capacidades: TODAS, crear: async () => (await import('./skewb.js')).default },
  { id: 'square1', nombre: 'Square-1', costeScramble: 1200, capacidades: TODAS, crear: async () => (await import('./square1.js')).default },
  { id: 'megaminx', nombre: 'Megaminx', costeScramble: 0, capacidades: TODAS, crear: async () => (await import('./megaminx.js')).default },
  { id: 'fto', nombre: 'FTO', costeScramble: 2500, capacidades: TODAS, crear: async () => (await import('./fto.js')).default },
]).concat(conCategoria('cuboids', [
  cuboide(3, 3, 1, '3x3x1 Floppy', 5, 3), // (scrambles de 3 giros o más: ver docs/decisiones/cuboides.md)
  cuboide(3, 3, 2, '3x3x2 Domino', 1200),
  cuboide(2, 2, 3, '2x2x3 Tower', 120),
  // (sesión «cuboides 2x2x4, 3x3x4 y 3x3x5») crearCuboide con un solver propio cada uno
  { id: '2x2x4', nombre: '2x2x4', costeScramble: 50, capacidades: TODAS, crear: async () => (await import('./cuboide-2x2x4.js')).default },
  { id: '3x3x4', nombre: '3x3x4', costeScramble: 500, capacidades: TODAS, crear: async () => (await import('./cuboide-3x3x4.js')).default },
  { id: '3x3x5', nombre: '3x3x5', costeScramble: 1500, capacidades: TODAS, crear: async () => (await import('./cuboide-3x3x5.js')).default },
  // Super Floppy (sesión «carga con caché + Super Floppy»): 3x3x1 con giros de 90° que lo deforman; modelo propio
  // (la forma cambia, como en el Square-1), no crearCuboide. Fuente: Jaap's Puzzle Page (floppy2.htm).
  { id: 'superfloppy', nombre: 'Super Floppy', costeScramble: 400, capacidades: TODAS, crear: async () => (await import('./super-floppy.js')).default },
  // La imitación (sesión «mantenimiento: pendientes pequeños»): sin el bloqueo de los lados sin esquinas (Jaap, misma página)
  { id: 'superfloppy-imitacion', nombre: 'Super Floppy (imitación)', costeScramble: 400, capacidades: TODAS, crear: async () => (await import('./super-floppy.js')).crearSuperFloppy({ id: 'superfloppy-imitacion', nombre: 'Super Floppy (imitación)', bloqueo: false }) },
])).concat(conCategoria('shapemods', [
  // Shape Mods (noche 16): un 3x3 por dentro (planos de corte a ±corte en los tres ejes del mecanismo) con
  // otro cuerpo por fuera. Otro shape mod = otra definición de cortes. Fuentes y supuestos: DECISIONES.md.
  {
    id: 'mirror', nombre: 'Mirror Blocks', costeScramble: 900, capacidades: TODAS,
    crear: async () => (await import('./shapemod.js')).crearShapeMod({
      id: 'mirror',
      nombre: 'Mirror Blocks',
      // capa del medio = 1 (19 mm en un cubo de 57 mm); cuerpo desplazado: grosores U 0,5 · L 0,67 · F 0,83 ·
      // B 1,17 · R 1,33 · D 1,5 (el orden publicado, de la más fina a la más gruesa, con pasos iguales)
      cortes: { corte: 0.5, semilado: 1.5, centro: [1 / 3, -1 / 2, -1 / 6] },
      material: { nombre: 'plateado', hex: '#c9ced6' },
    }),
  },
  // Sesión «Shape Mods con colores»: tres shape mods con los seis colores del 3x3 (cada cara del cuerpo, la de su cara del 3x3). El cuerpo
  // es el cubo girado respecto al mecanismo; los colores y las orientaciones que se ven salen de la geometría.
  // Fuentes y supuestos: DECISIONES.md («Sesión «Shape Mods con colores»»).
  shapeModGirado('fisher', 'Fisher Cube', [0, 1, 0], 45, 1 / 3, 1),
  shapeModGirado('windmill', 'Windmill Cube', [0, 1, 0], (Math.atan(1 / 2) * 180) / Math.PI, 1 / Math.sqrt(5), 1),
  shapeModGirado('axis', 'Axis Cube', [1, 1, 1], 60, 0.5, 1.5),
  // Sesión «más shape mods»: cuerpo tetraedro. Mastermorphix: un 3x3 por dentro, cortes a 1/5 del semilado (supuesto; con 1/3
  // o más, los centros de las caras desaparecerían); Pyramorphix: un 2x2 (un solo corte por eje, por el centro).
  shapeModTetraedro('mastermorphix', 'Mastermorphix', 1 / 5, 3, 900, [0, 1, 2, 3], 3.5),
  // (el Pyramorphix de Óscar lleva el verde y el rojo al revés que el Mastermorphix)
  shapeModTetraedro('pyramorphix', 'Pyramorphix', 0, 2, 200, [1, 0, 2, 3]),
  // (sesión «Puppet Cube V2», 29/12/2026) un 3x3 con siete esquinas agrandadas, con modelo propio; docs/decisiones/shapemods.md
  { id: 'puppet-v2', nombre: 'Puppet Cube V2', costeScramble: 3500, capacidades: TODAS, crear: async () => (await import('./puppet-v2.js')).default },
])).concat(conCategoria('siamese', [
  // Siamese Cubes (sesión «Siamese Cubes», 20/12/2026): dos 3x3 que comparten un bloque fijo (siames.js). El cubo B es
  // el A desplazado en la rejilla (x de L a R, y de D a U, z de F a B). Colores (U R F D L B): los del Siamese 3 de Óscar; el
  // bloque lleva la arista verde–roja de A, que es la naranja–azul de B (docs/decisiones/siamese.md).
  { id: 'siamese3', nombre: 'Siamese 3', costeScramble: 2500, capacidades: TODAS, crear: async () => (await import('./siames.js')).crearSiames({ id: 'siamese3', nombre: 'Siamese 3', desplazamiento: [2, 0, 2], colores: ['blanco', 'verde', 'naranja', 'amarillo', 'azul', 'rojo'], costeScramble: 2500 }) },
  { id: 'siamese6', nombre: 'Siamese 6', costeScramble: 700, capacidades: TODAS, crear: async () => (await import('./siames.js')).crearSiames({ id: 'siamese6', nombre: 'Siamese 6', desplazamiento: [2, 1, 0], colores: ['rojo', 'verde', 'blanco', 'naranja', 'azul', 'amarillo'], costeScramble: 700 }) },
])).concat(conCategoria('others', [
  // Others (noche 19): el Clover Cube sin jumbling (cortes esféricos; docs/investigacion-clover.md)
  { id: 'clover', nombre: 'Clover Cube', costeScramble: 1500, capacidades: TODAS, crear: async () => (await import('./clover.js')).default },
  // el mismo cubo con giros parciales (cambia de forma); docs/decisiones/clover.md
  { id: 'clover-jumbling', nombre: 'Clover Cube con jumbling', costeScramble: 2500, capacidades: TODAS, crear: async () => (await import('./clover-jumbling.js')).default },
  // (sesión «Kilominx», 23/12/2026) el Megaminx con solo las esquinas; docs/decisiones/otros.md
  { id: 'kilominx', nombre: 'Kilominx', costeScramble: 1800, capacidades: TODAS, crear: async () => (await import('./kilominx.js')).default },
  // (sesión «Mixup Cube», 24/12/2026) un 3x3 con las capas del medio también a 45°; docs/decisiones/otros.md
  { id: 'mixup', nombre: 'Mixup Cube', costeScramble: 2300, capacidades: TODAS, crear: async () => (await import('./mixup.js')).default },
  // (sesión «Time Machine», 29/12/2026) un 2x2 con un dial de 12 sectores en cada cara; docs/decisiones/otros.md
  { id: 'time-machine', nombre: 'Time Machine', costeScramble: 2500, capacidades: TODAS, crear: async () => (await import('./time-machine.js')).default },
  // (sesión «Skewb + 2x2 (SuperZ)», 29/12/2026) gira por las caras y por las esquinas; docs/decisiones/otros.md
  { id: 'skewb-2x2', nombre: 'Skewb 2x2', costeScramble: 1500, capacidades: TODAS, crear: async () => (await import('./skewb-2x2.js')).default },
]));

/**
 * Shape mod con colores: cuerpo = cubo de semilado h girado `grados` alrededor de `eje` respecto al
 * mecanismo (planos de corte a ±corte); centrado.
 *  - Fisher: 45° alrededor de U (twistypuzzles, ruwix); cortes a 1/3 (supuesto).
 *  - Windmill: atan(1/2) ≈ 26,57° alrededor de U (cubesimulator: «~26,6°»); los cortes pasan por las aristas
 *    verticales del cuerpo (c = h/√5: cada lateral enseña 6 piezas, como describe ruwix).
 *  - Axis: 60° alrededor de la diagonal (1, 1, 1), cortes a ±0,5 con semilado 1,5 (jstar0/axis-cube-solver).
 * @param {string} id @param {string} nombre @param {number[]} eje @param {number} grados @param {number} corte @param {number} semilado
 */
function shapeModGirado(id, nombre, eje, grados, corte, semilado) {
  return {
    id, nombre, costeScramble: 900, capacidades: TODAS,
    crear: async () => {
      const [{ crearShapeMod }, { cuboGirado }] = await Promise.all([import('./shapemod.js'), import('./shapemod-geo.js')]);
      return crearShapeMod({ id, nombre, cortes: { corte, semilado, centro: [0, 0, 0], ejes: cuboGirado(eje, (grados * Math.PI) / 180), colores: true } });
    },
  };
}

/**
 * Shape mod con forma de tetraedro y cuatro colores (los del Pyraminx, en el mismo orden: verde delante, rojo a la
 * izquierda, azul a la derecha y amarillo en la cara opuesta a la punta URF).
 * @param {string} id @param {string} nombre @param {number} corte @param {2 | 3} mecanismo @param {number} costeScramble
 * @param {number[]} [orden] color (índice en PALETA_TETRAEDRO) de cada cara, si no es el del Pyraminx
 * @param {number} [redondeo] puntas y aristas romas, solo en el dibujo (cuanto menor, más; 0 = caras planas)
 */
function shapeModTetraedro(id, nombre, corte, mecanismo, costeScramble, orden = [0, 1, 2, 3], redondeo = 0) {
  return {
    id, nombre, costeScramble, capacidades: TODAS,
    crear: async () => (await import('./shapemod.js')).crearShapeMod({
      id, nombre, costeScramble,
      cortes: { corte, semilado: 1, centro: [0, 0, 0], colores: true, cuerpo: 'tetraedro', mecanismo, redondeo },
      paleta: orden.map((i) => ({ ...PALETA_TETRAEDRO[i] })),
    }),
  };
}

/** Puzzles anunciados que aún no existen: el selector los muestra bloqueados ("pronto"). */
/** @type {PuzzlePronto[]} */
export const PUZZLES_PRONTO = [
  // (sesión «shape mods con colores»: Fisher, Windmill y Axis ya están, y el Mastermorphix y el Pyramorphix; queda un anuncio genérico para los que vengan)
  { id: 'mas-shapemods', nombre: 'Más shape mods', categoria: 'shapemods' },
  // Otros: el Clover Cube (sin y con jumbling) y el Kilominx ya están; los demás, pronto
  { id: 'mas-others', nombre: 'Más puzzles', categoria: 'others' },
];

/**
 * Puzzles en beta: con su enlace directo (#/<sección>/<id>) pero fuera de REGISTRO, así que no salen en la portada ni en el
 * selector, ni se precargan. Publicar uno es mover su entrada a REGISTRO. Mientras esté aquí, su página
 * avisa de que está en pruebas y sus consejos no salen en la lista de Tutoriales (ahora, ninguno: el Clover con jumbling se publicó el 23/12/2026 y el Puppet Cube V2, el 31/12/2026); una entrada lleva su categoría: conCategoria('others', [{ id, nombre, … }]).
 * @type {EntradaRegistro[]}
 */
export const OCULTOS = [];

/**
 * Bandaged Cubes (noche 13): los puzzles que se pueden vendar, con su nombre en la URL
 * (#/bandaged?puzzle=4x4) y el id del puzzle base. El 3x3 es el del registro (estado de colores: sus
 * piezas se distinguen); el 4x4 y el 5x5 llevan la identidad de los centros iguales en el estado y
 * comparten el solver (sin bloques) con los de la lista.
 * @type {EntradaBandaged[]}
 */
export const BANDAGED = [
  { url: '3x3', id: '3x3' },
  { url: '4x4', id: 'vendado-4x4' },
  { url: '5x5', id: 'vendado-5x5' },
];
/** Cómo se construyen las bases del 4x4 y el 5x5 vendados. @type {Record<string, () => Promise<Puzzle<unknown>>>} */
const CREAR_BASE_VENDADA = {
  'vendado-4x4': async () => (await import('./nxn-identidad.js')).crearCuboConIdentidad(/** @type {Puzzle<EstadoPegatinas>} */ (await cargarPuzzle('4x4')), 4),
  'vendado-5x5': async () => (await import('./nxn-identidad.js')).crearCuboConIdentidad(/** @type {Puzzle<EstadoPegatinas>} */ (await cargarPuzzle('5x5')), 5),
};

/** @param {string} id @returns {EntradaRegistro | undefined} */
export const entradaDe = (id) => REGISTRO.find((e) => e.id === id) || OCULTOS.find((e) => e.id === id);

/** Puzzles ya construidos (por id) y los que se están construyendo. */
/** @type {Map<string, Puzzle<unknown>>} */
const construidos = new Map();
/** @type {Map<string, Promise<Puzzle<unknown>>>} */
const enCamino = new Map();

/** ¿Es el id de un puzzle del registro o de una base del modo vendado? @param {string} id */
export const existePuzzle = (id) => !!entradaDe(id) || id in CREAR_BASE_VENDADA;

/**
 * El puzzle de ese id (los del registro y las bases del modo vendado), construyéndolo la primera vez.
 * Rechaza si el id no existe. Cada puzzle se construye una sola vez (las llamadas a la vez comparten la promesa).
 * @param {string} id
 * @returns {Promise<Puzzle<unknown>>}
 */
export function cargarPuzzle(id) {
  const ya = construidos.get(id);
  if (ya) return Promise.resolve(ya);
  let prom = enCamino.get(id);
  if (!prom) {
    const entrada = entradaDe(id);
    const crear = entrada ? entrada.crear : CREAR_BASE_VENDADA[id];
    if (!crear) return Promise.reject(new Error(`Puzzle desconocido: ${id}`));
    prom = crear().then((p) => {
      // la categoría es del registro (como antes: se añadía al puzzle construido)
      if (entrada) /** @type {PuzzleRegistrado} */ (p).categoria = entrada.categoria;
      construidos.set(id, p);
      enCamino.delete(id);
      return p;
    }, (err) => { enCamino.delete(id); throw err; });
    enCamino.set(id, prom);
  }
  return prom;
}

/** El puzzle de ese id si ya está construido (si no, undefined). @param {string} id @returns {Puzzle<unknown> | undefined} */
export const puzzleCargado = (id) => construidos.get(id);

/** Ids de los puzzles construidos hasta ahora, en orden (para los tests y el diagnóstico). @returns {string[]} */
export const puzzlesConstruidos = () => [...construidos.keys()];

/**
 * Todos los puzzles del registro, construidos, en su orden (los tests y los scripts que los recorren todos).
 * @returns {Promise<PuzzleRegistrado[]>}
 */
export async function todosLosPuzzles() {
  const lista = [];
  for (const e of REGISTRO) lista.push(/** @type {PuzzleRegistrado} */ (await cargarPuzzle(e.id)));
  return lista;
}
