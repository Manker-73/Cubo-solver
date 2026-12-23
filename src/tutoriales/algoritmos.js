// Algoritmos de los tutoriales, en notación WCA (sin movimientos de capa central: M = Rw' R). Es la única fuente: los
// tutoriales los importan de aquí y tests/tutoriales.test.mjs comprueba sobre el modelo del puzzle lo que dice cada uno.
// Los de la última capa del 3x3 (OLL y PLL) respetan las dos primeras capas y cubren todos los casos
// (tests/ultima-capa.test.mjs).

/**
 * OLL: orientar la última capa. `n` = número de caso según la numeración del wiki de speedsolving.com,
 * comprobado contra dos referencias de la comunidad en tests/oll-numeros.test.mjs (el caso que
 * resuelve cada algoritmo se calcula sobre el cubo y tiene que ser el del número).
 */
export const OLL = [
  ['R U2 R2 F R F\' U2 R\' F R F\'', 1],
  ['F R U R\' U\' F\' Fw R U R\' U\' Fw\'', 2],
  ['Fw R U R\' U\' Fw\' U\' F R U R\' U\' F\'', 3],
  ['Fw R U R\' U\' Fw\' U F R U R\' U\' F\'', 4],
  ['Rw\' U2 R U R\' U Rw', 5],
  ['Rw U2 R\' U\' R U\' Rw\'', 6],
  ['Rw U R\' U R U2 Rw\'', 7],
  ['Lw\' U\' L U\' L\' U2 Lw', 8],
  ['R U R\' U\' R\' F R2 U R\' U\' F\'', 9],
  ['R U R\' U R\' F R F\' R U2 R\'', 10],
  ['Rw U R\' U R\' F R F\' R U2 Rw\'', 11],
  ['F R U R\' U\' F\' U F R U R\' U\' F\'', 12],
  ['F U R U\' R2 F\' R U R U\' R\'', 13],
  ['R\' F R U R\' F\' R F U\' F\'', 14],
  ['Lw\' U\' Lw L\' U\' L U Lw\' U Lw', 15],
  ['Rw U Rw\' R U R\' U\' Rw U\' Rw\'', 16],
  ['R U R\' U R\' F R F\' U2 R\' F R F\'', 17],
  ['Rw U R\' U R U2 Rw2 U\' R U\' R\' U2 Rw', 18],
  ['R\' U2 F R U R\' U\' F2 U2 F R', 19],
  ['Rw U R\' U\' Rw2 R2 U R U\' R\' U\' Rw R\'', 20], // r U R' U' M2 U R U' R' U' M' (la variante de antes no era una OLL)
  ['R U2 R\' U\' R U R\' U\' R U\' R\'', 21, 'H'],
  ['R U2 R2 U\' R2 U\' R2 U2 R', 22, 'Pi'],
  ['R2 D\' R U2 R\' D R U2 R', 23, 'Headlights'],
  ['Rw U R\' U\' Rw\' F R F\'', 24, 'T'],
  ['F\' Rw U R\' U\' Rw\' F R', 25, 'Bowtie'],
  ['R U2 R\' U\' R U\' R\'', 26, 'Antisune'],
  ['R U R\' U R U2 R\'', 27, 'Sune'],
  ['Rw U R\' U\' Rw\' R U R U\' R\'', 28],
  ['R U R\' U\' R U\' R\' F\' U\' F R U R\'', 29],
  ['F R\' F R2 U\' R\' U\' R U R\' F2', 30],
  ['R\' U\' F U R U\' R\' F\' R', 31],
  ['L U F\' U\' L\' U L F L\'', 32],
  ['R U R\' U\' R\' F R F\'', 33],
  ['R U R2 U\' R\' F R U R U\' F\'', 34],
  ['R U2 R2 F R F\' R U2 R\'', 35],
  ['L\' U\' L U\' L\' U L U L F\' L\' F', 36],
  ['F R\' F\' R U R U\' R\'', 37],
  ['R U R\' U R U\' R\' U\' R\' F R F\'', 38],
  ['L F\' L\' U\' L U F U\' L\'', 39],
  ['R\' F R U R\' U\' F\' U R', 40],
  ['R U R\' U R U2 R\' F R U R\' U\' F\'', 41],
  ['R\' U\' R U\' R\' U2 R F R U R\' U\' F\'', 42],
  ['F\' U\' L\' U L F', 43],
  ['Fw R U R\' U\' Fw\'', 44],
  ['F R U R\' U\' F\'', 45],
  ['R\' U\' R\' F R F\' U R', 46],
  ['R\' U\' R\' F R F\' R\' F R F\' U R', 47],
  ['F R U R\' U\' R U R\' U\' F\'', 48],
  ['Rw U\' Rw2 U Rw2 U Rw2 U\' Rw', 49],
  ['Rw\' U Rw2 U\' Rw2 U\' Rw2 U Rw\'', 50],
  ['F U R U\' R\' U R U\' R\' F\'', 51],
  ['R U R\' U R U\' B U\' B\' R\'', 52],
  ['Lw\' U2 L U L\' U\' L U L\' U Lw', 53],
  ['Rw U2 R\' U\' R U R\' U\' R U\' Rw\'', 54],
  ['R U2 R2 U\' R U\' R\' U2 F R F\'', 55],
  ['Rw U Rw\' U R U\' R\' U R U\' R\' Rw U\' Rw\'', 56],
  ['R U R\' U\' Rw R\' U R U\' Rw\'', 57],
  // otras formas de algunos casos (por si alguna de arriba no cubriera el suyo)
  ['R\' U\' R U\' R\' U2 R', 26],
  ['R U2 R\' U2 R\' F R F\'', 8],
  ['F U R U\' R\' F\'', 44],
  ['Fw\' L\' U\' L U Fw', 43],
].map(([alg, n = null, apodo = null]) => ({ alg, n, apodo }));

/** OLL en dos pasos: primero la cruz amarilla (aristas) y después las esquinas (OCLL). */
export const OLL_ARISTAS = [
  { alg: "F R U R' U' F'", nombre: "F R U R' U' F'" },
  { alg: "Fw R U R' U' Fw'", nombre: "Fw R U R' U' Fw'" },
];

/** PLL: permutar la última capa. `familia` se comprueba en tests/ultima-capa.test.mjs. */
export const PLL = [
  ['Ua', "R U' R U R U R U' R' U' R2", 'U'],
  ['Ub', "R2 U R U R' U' R' U' R' U R'", 'U'],
  ['H', "R2 U2 R U2 R2 U2 R2 U2 R U2 R2", 'H'],
  ['Z', "R' U' R U' R U R U' R' U R U R2 U' R'", 'Z'],
  ['Aa', "R' F R' B2 R F' R' B2 R2", 'A'],
  ['Ab', "R2 B2 R F R' B2 R F' R", 'A'],
  ['E', "x' R U' R' D R U R' D' R U R' D R U' R' D' x", 'E'],
  ['T', "R U R' U' R' F R2 U' R' U' R U R' F'", 'T'],
  ['F', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", 'F'],
  ['Ja', "L' U' L F L' U' L U L F' L2 U L", 'J'],
  ['Jb', "R U R' F' R U R' U' R' F R2 U' R'", 'J'],
  ['Ra', "R U' R' U' R U R D R' U' R D' R' U2 R'", 'R'],
  ['Rb', "R2 F R U R U' R' F' R U2 R' U2 R", 'R'],
  ['V', "R' U R' U' y R' F' R2 U' R' U R' F R F", 'V'],
  ['Y', "F R U' R' U' R U R' F' R U R' U' R' F R F'", 'Y'],
  ['Na', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'", 'N'],
  ['Nb', "R' U R U' R' F' U' F R U R' F R' F' R U' R", 'N'],
  ['Ga', "R2 U R' U R' U' R U' R2 U' D R' U R D'", 'G'],
  ['Gb', "R' U' R U D' R2 U R' U R U' R U' R2 D", 'G'],
  ['Gc', "R2 U' R U' R U R' U R2 U D' R U' R' D", 'G'],
  ['Gd', "R U R' U' D R2 U' R U' R' U R' U R2 D'", 'G'],
].map(([nombre, alg, familia]) => ({ nombre, alg, familia }));

/** Los del método de principiantes (última capa en cuatro pasos). */
export const PRINCIPIANTES = {
  cruz: { alg: "F R U R' U' F'", nombre: "F R U R' U' F'" },
  sune: { alg: "R U R' U R U2 R'", nombre: 'Sune' },
  // A-perm (3-ciclo de esquinas) y U-perm (3-ciclo de aristas), en los dos sentidos
  esquinas: ['Aa', 'Ab'],
  aristas: ['Ua', 'Ub'],
  sexy: "R U R' U'",
  derecha: "U R U' R' U' F' U F",
  izquierda: "U' L' U L U F U' F'",
};

/** 2x2 (Ortega): los siete casos de orientar las esquinas (como la OCLL del 3x3; sin capas anchas). [nombre, alg] */
export const OLL_2x2 = [
  ['Sune', "R U R' U R U2 R'"],
  ['Antisune', "R U2 R' U' R U' R'"],
  ['H', "R U2 R' U' R U R' U' R U' R'"],
  ['Pi', "R U2 R2 U' R2 U' R2 U2 R"],
  ['U (Headlights)', "R2 D' R U2 R' D R U2 R"],
  ['T', "R U R' U' R' F R F'"],
  ['L (Bowtie)', "F R' F' R U R U' R'"],
];

/** 2x2 (Ortega): PBL, las dos capas a la vez. */
export const PBL_2x2 = [
  { nombre: 'T-perm', parejas: { U: 'L', D: 'todas' }, alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { nombre: 'Y-perm', parejas: { U: '', D: 'todas' }, alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
  { nombre: 'Doble diagonal', parejas: { U: '', D: '' }, alg: 'R2 F2 R2' },
  { nombre: 'Doble contigua', parejas: { U: 'F', D: 'F' }, alg: "R2 U' B2 U2 R2 U' R2" },
  { nombre: 'Contigua arriba y diagonal abajo', parejas: { U: 'F', D: '' }, alg: "R U' R F2 R' U R'" },
  { nombre: 'Diagonal arriba y contigua abajo', parejas: { U: '', D: 'B' }, alg: "x2 R U' R F2 R' U R' x2" },
  { nombre: 'Contigua abajo', parejas: { U: 'todas', D: 'L' }, alg: "x2 R U R' U' R' F R2 U' R' U' R U R' F' x2" },
  { nombre: 'Diagonal abajo', parejas: { U: 'todas', D: '' }, alg: "x2 F R U' R' U' R U R' F' R U R' U' R' F R F' x2" },
];

/** Pyraminx: última capa (no tocan la primera capa). */
export const ULTIMA_CAPA_PYRAMINX = [
  { nombre: 'Ciclo de tres aristas', alg: "R U R' U R U R'" },
  { nombre: 'Ciclo de tres aristas', alg: "R U' R' U' R U' R'" },
  { nombre: 'Ciclo de tres aristas', alg: "L' U' L U' L' U' L" },
  { nombre: 'Ciclo de tres aristas', alg: "L' U L U L' U L" },
  { nombre: 'Voltear dos aristas', alg: "R' L R L' U L' U' L" },
  { nombre: 'Voltear dos aristas', alg: "L R' L' R U' R U R'" },
  { nombre: 'Voltear dos aristas', alg: "R U' R' U R' L R L'" },
];

/** Cubos grandes: emparejar aristas (sin romper los centros). */
export const EMPAREJAR_ARISTAS = [
  { nombre: 'Emparejar', alg: "Uw' R U R' F R' F' R Uw" },
  { nombre: 'Emparejar', alg: "Uw R U R' F R' F' R Uw'" },
  { nombre: 'Emparejar', alg: "Dw R U R' F R' F' R Dw'" },
  { nombre: 'Emparejar', alg: "Dw' R U R' F R' F' R Dw" },
  { nombre: 'Emparejar dos', alg: "Dw R F' U R' F Dw'" },
  { nombre: 'Emparejar dos', alg: "Dw' R F' U R' F Dw" },
  { nombre: 'Emparejar dos', alg: "Uw R F' U R' F Uw'" },
  { nombre: 'Emparejar dos', alg: "Uw' R F' U R' F Uw" },
];

// 5x5: paridad de las aristas (dos piezas de una arista al revés)
// r2 B2 U2 l U2 r' U2 r U2 F2 r F2 l' B2 r2 con r y l = solo la segunda capa (en WCA, r = Rw R')
export const PARIDAD_ARISTA_5 = { nombre: 'Paridad de aristas', alg: "Rw2 R2 B2 U2 Lw L' U2 Rw' R U2 Rw R' U2 F2 Rw R' F2 Lw' L B2 Rw2 R2" };

/** 4x4: paridad OLL (voltea una arista entera). */
export const PARIDAD_OLL_4 = "Rw U2 x Rw U2 Rw U2 Rw' U2 Lw U2 Rw' U2 Rw U2 Rw' U2 Rw'";

/** 4x4: paridad PLL (intercambia dos aristas enteras). */
// r2 U2 r2 Uw2 r2 Uw2 con r = la capa interior (en notación WCA, Rw2 R2)
export const PARIDAD_PLL_4 = "Rw2 R2 U2 Rw2 R2 Uw2 Rw2 R2 Uw2";

/** 6x6 y 7x7: las paridades del 4x4 con las capas anchas de tres (3Rw, 3Uw…) y la de aristas del 5x5 por capas. */
export const PARIDADES_GRANDES = {
  oll6: "3Rw U2 x 3Rw U2 3Rw U2 3Rw' U2 3Lw U2 3Rw' U2 3Rw U2 3Rw' U2 3Rw'",
  pll6: '3Rw2 R2 U2 3Rw2 R2 3Uw2 3Rw2 R2 3Uw2',
  // la del 5x5 tal cual (capa 2) y con la capa 3 (3Rw Rw' en lugar de Rw R')
  arista7capa2: PARIDAD_ARISTA_5.alg,
  arista7capa3: "3Rw2 Rw2 B2 U2 3Lw Lw' U2 3Rw' Rw U2 3Rw Rw' U2 F2 3Rw Rw' F2 3Lw' Lw B2 3Rw2 Rw2",
};

/** Skewb: sledgehammer (conmutador de cuatro giros que no toca la capa de arriba) y algoritmos de centros. */
export const SKEWB = {
  sledgehammer: "R' B R B'",
  sledgehammerEspejo: "L B' L' B",
  centros3: "R U' L B R' B' R U R",
  centros2y2: "R U' L U' R' L U' L",
};

/** Megaminx (por capas, como el 3x3 de principiantes). Giros de 72° (R) y de 144° (R2, R2'). */
export const MEGAMINX = {
  sexy: "R U R' U'",
  derecha: "U R U' R' U' F' U F",
  estrella: "F R U R' U' F'",
  sune: "R U R' U R U2' R'",
  esquinas: "R U2' L' U2 R' U2' L U2",
  girarEsquina: "R' DR' R DR",
};

/**
 * FTO (aristas, esquinas y triángulos). Los de esquinas son conmutadores de dos caras que solo comparten un vértice: no
 * mueven aristas. Los de triángulos (un espejo del otro) mueven tres y nada más; no hay ninguno de menos de 10 giros con
 * U, R, F y L, y estos, de 11, tienen las dos caras a la vista (docs/decisiones/wca-otros.md).
 */
export const FTO = {
  aristaDerecha: "R U R'",
  aristaIzquierda: "L' U' L",
  esquinasCruzadas: "U F U' F'",
  esquinasDeCara: "U F' U' F",
  esquinasDeCaraReves: "F' U F U'",
  girarEsquinas: "U F U' F' L' R' L R",
  trianguloIzquierda: "L U' R U R' L F R' F' R L",
  trianguloDerecha: "R' U L' U' L R' F' L F L' R'",
};

/** Square-1 (buscados con el solver de la app: los de menos barras para cada caso; scripts/tutoriales-square1.mjs). */
export const SQUARE1 = {
  esquinasEntreCapas: '(3,-4) / (0,-3) / (4,4) / (5,2) / (3,-2)',
  aristasEntreCapas: '(0,5) / (1,1) / (-1,6)',
  esquinasContiguas: '(3,-4) / (0,3) / (4,4) / (-1,2) / (3,-2)',
  esquinasDiagonal: '(0,2) / (1,-5) / (2,2) / (-3,3) / (0,-2)',
  paridad: '/ (0,3) / (1,-4) / (2,-2) / (4,-4) / (1,-4) / (3,0) / (6,-2) / (0,-3) / (-1,-4) / (4,1) / (-1,2) / (0,-3) / (-3,6) / (-3,4)',
  cicloAristas: '(0,2) / (1,1) / (-1,-4) / (0,3) / (1,4) / (-1,2) / (0,3) / (1,4) / (-1,3)',
  dosParesAristas: '(0,2) / (1,-5) / (-1,5) / (3,0) / (1,-5) / (-1,5) / (-3,-2)',
};
