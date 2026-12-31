// @ts-check
// Secciones de la app y navegación por hash (#/, #/wca, #/wca/<id>, #/bandaged, #/cuboides, #/cuboides/<id>,
// #/shapemods, #/shapemods/<id>, #/otros, #/otros/<id>, #/tutoriales, #/tutoriales/<id>).
// Sesión «nombres en español»: Cuboids, Others y Tutorials pasan a llamarse Cuboides, Otros y Tutoriales, con rutas
// en español; los ids internos (y la `categoria` del registro) siguen siendo cuboids, others y tutorials, y las rutas
// de antes (#/cuboids…) llevan a las nuevas.
//
// SECCIONES es la única lista: la portada pinta una tarjeta por sección y el router
// solo deja entrar en las 'disponible'. Añadir una sección o desbloquearla es
// cambiar una línea aquí (y, si es una herramienta nueva, decir en main.js qué
// puzzles muestra). WCA Puzzles, Bandaged Cubes y Shape Mods van en inglés (así se llaman en la comunidad); las
// demás, en español.
// Sin DOM: lo usan main.js y los tests.
// Tipos: Seccion y Ruta en src/core/tipos.d.ts.

/** @import { Seccion, Ruta } from '../core/tipos.js' */

/** @type {Seccion[]} */
export const SECCIONES = [
  { id: 'wca', nombre: 'WCA Puzzles', etiqueta: 'WCA', descripcion: '2x2–7x7 · Pyraminx · Skewb · Square-1 · Megaminx · FTO', descripcionCorta: '2x2–7x7 · Pyraminx · Skewb · Square-1 · Megaminx · FTO', estado: 'disponible', estilo: 'acento', resumen: 'Todos los puzzles oficiales de competición: scrambles como los de la WCA, validador de estados y solución paso a paso, en 2D y 3D.' },
  { id: 'bandaged', nombre: 'Bandaged Cubes', etiqueta: 'Bandaged', descripcion: '3x3, 4x4 y 5x5 con tus bloques · firmas de la comunidad', descripcionCorta: '3x3–5x5 con tus bloques', estado: 'disponible', estilo: 'suave', resumen: 'Pega piezas con tus propios bloques y resuelve cualquier configuración bandaged de 3x3, 4x4 o 5x5 (en el 3x3, también las firmas de la comunidad).' },
  { id: 'shapemods', nombre: 'Shape Mods', etiqueta: 'Shape Mods', descripcion: 'Mirror Blocks · Fisher · Windmill · Axis · Mastermorphix · Pyramorphix · Puppet Cube V2 · más pronto', descripcionCorta: 'Mirror · Fisher · Windmill · Axis · Mastermorphix · Pyramorphix · Puppet V2', estado: 'disponible', estilo: 'suave', resumen: 'Un 3x3 o un 2x2 por dentro con otra forma por fuera, de uno, cuatro o seis colores, con la forma real de cada pieza. En el Puppet Cube V2, además, los bloques chocan y muchos giros solo van hacia un lado.' },
  { id: 'cuboids', nombre: 'Cuboides', etiqueta: 'Cuboides', ruta: 'cuboides', rutasAntiguas: ['cuboids'], descripcion: '3x3x1 Floppy · 3x3x2 Domino · 2x2x3 Tower · Super Floppy · 2x2x4 · 3x3x4 · 3x3x5', descripcionCorta: '3x3x1 · 3x3x2 · 2x2x3 · 2x2x4 · 3x3x4 · 3x3x5', estado: 'disponible', estilo: 'suave', resumen: 'Puzzles con forma de prisma, cuyas caras no cuadradas solo giran media vuelta. Solución óptima en los pequeños y corta en el 3x3x4 y el 3x3x5.' },
  { id: 'others', nombre: 'Otros', etiqueta: 'Otros', ruta: 'otros', rutasAntiguas: ['others'], descripcion: 'Clover Cube · Clover Cube con jumbling · Kilominx · Mixup Cube · Time Machine · Skewb 2x2 · más pronto', descripcionCorta: 'Clover Cube (sin y con jumbling) · Kilominx · Mixup Cube · Time Machine · Skewb 2x2 · más pronto', estado: 'disponible', estilo: 'suave', resumen: 'Puzzles que no encajan en las otras secciones. El Clover Cube, que gira por las aristas con cortes curvos (con medias vueltas o con jumbling, que cambia su forma), el Kilominx, un Megaminx con solo las esquinas, el Mixup Cube, un 3x3 en el que centros y aristas se intercambian, la Time Machine de Li Chung Man (SmaZ), un 2x2 con un dial en cada cara, y el Skewb 2x2, que gira por las caras y por las esquinas.' },
  { id: 'siamese', nombre: 'Siamese Cubes', etiqueta: 'Siamese', ruta: 'siameses', descripcion: 'Siamese 3 · Siamese 6', descripcionCorta: 'Siamese 3 · Siamese 6', estado: 'disponible', estilo: 'suave', resumen: 'Dos 3x3 que comparten un bloque de piezas que no se mueve nunca: solo giran las capas que no lo tocan. Cada cubo se resuelve por separado.' },
  { id: 'tutorials', nombre: 'Tutoriales', etiqueta: 'Tutoriales', ruta: 'tutoriales', rutasAntiguas: ['tutorials'], descripcion: 'Cómo se resuelve cada puzzle · consejos para los demás', descripcionCorta: 'Básicos y consejos', estado: 'disponible', estilo: 'suave', resumen: 'Cómo se resuelve cada puzzle de la WCA, con su notación y los algoritmos de cada etapa (para verlos en el puzzle), y consejos para los bandaged, cuboides, shape mods, el Clover, la Time Machine, el Skewb 2x2 y el Puppet Cube V2.' },
];

/**
 * Tutoriales (sesión «Tutorials»): los básicos (uno por puzzle de la WCA) y los consejos (por categoría).
 * Solo ids y nombres: el contenido es el trozo de los tutoriales (src/tutoriales/), que se carga al entrar en la
 * sección. Lo usan la portada (su tarjeta) y las herramientas (el enlace a su tutorial); tests/tutoriales.test.mjs
 * comprueba que coincide con el contenido.
 */
export const TUTORIALES_BASICOS = ['2x2', '3x3', '4x4', '5x5', '6x6', '7x7', 'pyraminx', 'skewb', 'square1', 'megaminx', 'fto'];
export const TUTORIALES_CONSEJOS = ['bandaged', 'cuboids', 'shapemods', 'clover', 'time-machine', 'skewb-2x2', 'puppet-v2'];
/** Los consejos que se enseñan: los de un puzzle oculto (OCULTOS del registro) solo se enlazan desde su página. @param {{ id: string }[]} ocultos */
export const consejosVisibles = (ocultos) => TUTORIALES_CONSEJOS.filter((id) => !ocultos.some((e) => e.id === id));

/**
 * Tutorial o consejos de un puzzle de una herramienta (el id de #/tutoriales/<id>), o null si no tiene.
 * @param {string} seccionId @param {string | null | undefined} puzzle id del registro
 */
export function tutorialDe(seccionId, puzzle) {
  if (puzzle && seccionId !== 'bandaged' && TUTORIALES_CONSEJOS.includes(puzzle)) return puzzle;
  if (seccionId === 'bandaged' || seccionId === 'cuboids' || seccionId === 'shapemods') return seccionId;
  return puzzle && TUTORIALES_BASICOS.includes(puzzle) ? puzzle : null;
}

/**
 * Etiqueta encima del título de una herramienta («WCA · 3x3», «Bandaged · 4x4»; sesión «herramientas con el estilo
 * nuevo»): la etiqueta corta de la sección y el puzzle elegido (sin puzzle, solo la sección).
 * @param {string} id @param {string} [puzzle]
 */
export function etiquetaHerramienta(id, puzzle) {
  const s = SECCIONES.find((x) => x.id === id);
  const corta = s ? s.etiqueta || s.nombre : id;
  return puzzle ? `${corta} · ${puzzle}` : corta;
}

/** Textos de cabecera de cada sección con herramienta (en español). @type {Record<string, string>} */
export const INTRO_SECCION = {
  wca: 'Scrambles oficiales, validador de estados y solucionador de los puzzles de la WCA, con la solución animada en 3D.',
  cuboids: 'Cuboides: puzzles con forma de prisma cuyas caras no cuadradas solo giran media vuelta. Scramble de estado aleatorio, validador (pintando o colocando piezas) y solución (óptima en los pequeños, corta en el 3x3x4 y el 3x3x5), en 2D y 3D.',
  shapemods: 'Shape mods: un 3x3 (o un 2x2, en el Pyramorphix) por dentro con otra forma por fuera. El Mirror es de un solo color y sus piezas se distinguen por la forma; Fisher, Windmill y Axis tienen los seis colores; Mastermorphix y Pyramorphix son tetraedros de cuatro, y el Puppet Cube V2 es un 3x3 con siete esquinas agrandadas que chocan entre ellas. Scramble de estado aleatorio, validador (pintando, salvo el Mirror y el Puppet, o colocando piezas, con su forma) y solución, en 2D y 3D.',
  others: 'Puzzles que no encajan en las otras secciones. Clover Cube: gira por las aristas (media vuelta) con cortes curvos. Clover Cube con jumbling: el mismo, con giros parciales que cambian su forma. Kilominx: un Megaminx con solo las esquinas. Mixup Cube: un 3x3 cuyas capas del medio también giran 45° y que cambia de forma. Time Machine: un 2x2 con un dial de 12 sectores en cada cara, diseñada por Li Chung Man (SmaZ). Skewb 2x2: gira a la vez como un 2x2 y como un Skewb. Scramble de estado aleatorio, validador (pintando, salvo con jumbling, o colocando piezas) y solución, en 2D y 3D.',
  siamese: 'Siamese Cubes: dos 3x3 unidos por un bloque de piezas que comparten y que no se mueve nunca, así que solo giran las capas que no lo tocan y ninguna pieza pasa de un cubo al otro. Scramble de estado aleatorio de cada cubo, validador (pintando o colocando piezas) y solución de cada cubo por separado, en 2D y 3D.',
  bandaged: 'Un 3x3, 4x4 o 5x5 con piezas pegadas entre sí: crea tus bloques tocando el cubo, carga ejemplos (o firmas de la comunidad en el 3x3), y obtén scrambles y soluciones con giros legales.',
};

/**
 * Partes de la portada con ruta propia (#/puzzles, #/funciones, #/como-funciona): la portada con esa parte arriba y
 * el foco en ella. Las enlazan la cabecera y el pie desde cualquier sección (sesión «portada nueva»; antes solo
 * existía #/como-funciona). Un #puzzles sin barra no sirve: la app usa el hash para las rutas.
 */
export const ANCLAS_PORTADA = ['puzzles', 'funciones', 'como-funciona'];

/** Secciones de catálogo: un selector con los puzzles del registro de su `categoria` (#/<id>/<puzzle>). */
export const CATALOGOS = ['wca', 'cuboids', 'shapemods', 'others', 'siamese'];

/** @param {string} id @returns {Seccion | null} */
export const seccion = (id) => SECCIONES.find((s) => s.id === id) || null;
/** Nombre de una sección en la URL. @param {string} id */
export const rutaDe = (id) => { const s = seccion(id); return (s && s.ruta) || id; };
/**
 * Sección de un nombre de la URL: la nueva (#/cuboides), su id (wca) o una ruta antigua (#/cuboids, que redirige).
 * @param {string} nombre @returns {{ id: string, antigua: boolean } | null}
 */
function seccionDeRuta(nombre) {
  for (const s of SECCIONES) {
    if ((s.ruta || s.id) === nombre) return { id: s.id, antigua: false };
    if ((s.rutasAntiguas || []).includes(nombre)) return { id: s.id, antigua: true };
  }
  return null;
}
/** @param {string} id */
export const disponible = (id) => !!seccion(id) && /** @type {Seccion} */ (seccion(id)).estado === 'disponible';

/**
 * Lee la ruta de la URL.
 *   #/  (o nada)          -> { seccion: 'portada' }
 *   #/como-funciona       -> { seccion: 'portada', ancla: 'como-funciona' } (igual #/puzzles y #/funciones)
 *   #/wca, #/wca/<id>     -> { seccion: 'wca', puzzle: id | null }
 *   #/cuboides, #/cuboides/<id> -> { seccion: 'cuboids', puzzle: id | null } (noche 15)
 *   #/shapemods, #/shapemods/<id> -> { seccion: 'shapemods', puzzle: id | null } (noche 16)
 *   #/otros, #/otros/<id> -> { seccion: 'others', puzzle: id | null } (noche 19: Clover Cube)
 *   #/siameses, #/siameses/<id> -> { seccion: 'siamese', puzzle: id | null } (sesión «Siamese Cubes»)
 *   #/<catálogo>/<id>?caso=… -> { …, consulta } (sesión «Tutorials»: el caso de un algoritmo en el editor)
 *   #/<catálogo>/<id>?aprender=…[&etapa=…] (enlaces de antes, sesión «quitar el modo Aprender») -> el tutorial de ese
 *                         puzzle o, si no tiene, el índice de Tutoriales, con rutaAntigua: true
 *   #/tutoriales, #/tutoriales/<id> -> { seccion: 'tutorials', puzzle: id | null } (sesión «Tutorials»)
 *   #/cuboids…, #/others…, #/tutorials… (las rutas de antes) -> lo mismo, con rutaAntigua: true (main.js reescribe
 *                         la URL con hashDe, con la subruta y los parámetros)
 *   #/bandaged[?bloqueos=…|?firma=…] -> { seccion: 'bandaged', consulta }
 *   #/bandaged?puzzle=4x4[&bloqueos=…] -> { seccion: 'bandaged', consulta, puzzle: '4x4' } (noche 13;
 *                         sin puzzle, el 3x3: los enlaces de antes siguen igual)
 * Enlaces antiguos (antes de las secciones): #bloqueos=…, #firma=…, ?bloqueos=…, ?firma=…
 * abren Bandaged Cubes con esa configuración (antigua: true; main.js reescribe la URL).
 * Una sección bloqueada o desconocida -> portada con redirigir: true.
 * consulta = texto "bloqueos=…" o "firma=…" (sin '?', con "puzzle=…" si lo hay), o '' si no hay.
 * @param {string} [hash]
 * @param {string} [search]
 * @returns {Ruta}
 */
export function leerRuta(hash = '', search = '') {
  const h = (hash || '').replace(/^#/, '');
  const s = (search || '').replace(/^\?/, '');
  /** @param {string} q */
  const conConfig = (q) => /(^|&)(bloqueos|firma)=/.test(q);
  // enlaces antiguos: la configuración del vendado en el hash sin ruta o en la búsqueda
  if (!h.startsWith('/') && conConfig(h)) return { seccion: 'bandaged', consulta: h, antigua: true };
  if (conConfig(s) && !(h.startsWith('/bandaged') && conConfig(h))) return { seccion: 'bandaged', consulta: s, antigua: true };
  if (!h.startsWith('/')) return { seccion: 'portada', redirigir: h !== '' };
  const [ruta, consulta = ''] = h.slice(1).split('?');
  const partes = ruta.split('/').filter(Boolean).map(descodificar);
  if (!partes.length) return { seccion: 'portada' };
  if (ANCLAS_PORTADA.includes(partes[0]) && partes.length === 1) return { seccion: 'portada', ancla: partes[0] };
  const sec = seccionDeRuta(partes[0]);
  if (!sec || !disponible(sec.id)) return { seccion: 'portada', redirigir: true };
  const id = sec.id;
  const antigua = sec.antigua ? { rutaAntigua: true } : {};
  if (CATALOGOS.includes(id) && new URLSearchParams(consulta).has('aprender')) return { seccion: 'tutorials', puzzle: tutorialDe(id, partes[1]), rutaAntigua: true };
  if (CATALOGOS.includes(id)) return consulta ? { seccion: id, puzzle: partes[1] || null, consulta, ...antigua } : { seccion: id, puzzle: partes[1] || null, ...antigua };
  // (la consulta de los tutoriales: ?bloqueos=… de «Con tu cubo» en los consejos de los bandaged)
  if (id === 'tutorials') return consulta ? { seccion: 'tutorials', puzzle: partes[1] || null, consulta, ...antigua } : { seccion: 'tutorials', puzzle: partes[1] || null, ...antigua };
  if (id === 'bandaged') {
    const puzzle = new URLSearchParams(consulta).get('puzzle');
    if (puzzle) return { seccion: 'bandaged', consulta, puzzle };
    return { seccion: 'bandaged', consulta: conConfig(consulta) ? consulta : '' };
  }
  return { seccion: id, ...antigua };
}

/** decodeURIComponent, pero un texto mal codificado (un «%» suelto, un enlace cortado) se queda como está. @param {string} t */
export function descodificar(t) {
  try { return decodeURIComponent(t); } catch { return t; }
}

/** Hash de una ruta (lo contrario de leerRuta; con las rutas en español). @param {Ruta} ruta */
export function hashDe({ seccion: id, puzzle, consulta }) {
  if (!id || id === 'portada') return '#/';
  const r = rutaDe(id);
  if (CATALOGOS.includes(id) || id === 'tutorials') return `#/${r}${puzzle ? `/${encodeURIComponent(puzzle)}` : ''}${consulta ? `?${consulta}` : ''}`;
  if (id === 'bandaged') return consulta ? `#/bandaged?${consulta}` : '#/bandaged';
  return `#/${r}`;
}
