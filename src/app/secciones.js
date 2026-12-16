// @ts-check
// Secciones de la app y navegación por hash (#/, #/wca, #/wca/<id>, #/bandaged, #/cuboids, #/cuboids/<id>,
// #/shapemods, #/shapemods/<id>, #/tutorials, #/tutorials/<id>).
//
// SECCIONES es la única lista: la portada pinta una tarjeta por sección y el router
// solo deja entrar en las 'disponible'. Añadir una sección o desbloquearla es
// cambiar una línea aquí (y, si es una herramienta nueva, decir en main.js qué
// puzzles muestra). Los nombres van en inglés: así se llaman en la comunidad.
// Sin DOM: lo usan main.js y los tests.
// Tipos: Seccion y Ruta en src/core/tipos.d.ts.

/** @import { Seccion, Ruta } from '../core/tipos.js' */

/** @type {Seccion[]} */
export const SECCIONES = [
  { id: 'wca', nombre: 'WCA Puzzles', etiqueta: 'WCA', descripcion: '2x2–7x7 · Pyraminx · Skewb · Square-1 · Megaminx · FTO', descripcionCorta: '2x2–7x7 · Pyraminx · Skewb · Square-1 · Megaminx · FTO', estado: 'disponible', estilo: 'acento', resumen: 'Todos los puzzles oficiales de competición: scrambles como los de la WCA, validador de estados y solución paso a paso, en 2D y 3D, con el modo aprender.' },
  { id: 'bandaged', nombre: 'Bandaged Cubes', etiqueta: 'Bandaged', descripcion: '3x3, 4x4 y 5x5 con tus bloques · firmas de la comunidad', descripcionCorta: '3x3–5x5 con tus bloques', estado: 'disponible', estilo: 'suave', resumen: 'Pega piezas con tus propios bloques y resuelve cualquier configuración vendada de 3x3, 4x4 o 5x5 (en el 3x3, también las firmas de la comunidad).' },
  { id: 'shapemods', nombre: 'Shape Mods', etiqueta: 'Shape Mods', descripcion: 'Mirror Blocks · Ghost Cube · Fisher · Windmill · Axis · más pronto', descripcionCorta: 'Mirror · Ghost · Fisher · Windmill · Axis', estado: 'disponible', estilo: 'suave', resumen: 'Un 3x3 por dentro con otra forma por fuera, de un solo color o con los seis, con la forma real de cada pieza.' },
  { id: 'cuboids', nombre: 'Cuboids', etiqueta: 'Cuboids', descripcion: '3x3x1 Floppy · 3x3x2 Domino · 2x2x3 Tower · más pronto', descripcionCorta: '3x3x1 · 3x3x2 · 2x2x3 · más pronto', estado: 'disponible', estilo: 'suave', resumen: 'Puzzles con forma de prisma, cuyas caras no cuadradas solo giran media vuelta. Solución óptima.' },
  { id: 'others', nombre: 'Others', etiqueta: 'Others', descripcion: 'Clover Cube · más pronto', descripcionCorta: 'Clover Cube · más pronto', estado: 'disponible', estilo: 'suave', resumen: 'Puzzles que no encajan en las otras secciones. El primero, el Clover Cube: gira por las aristas con cortes curvos (sin jumbling por ahora).' },
  { id: 'tutorials', nombre: 'Tutorials', etiqueta: 'Tutorials', descripcion: 'Cómo se resuelve cada puzzle · consejos para los demás', descripcionCorta: 'Básicos y consejos', estado: 'disponible', estilo: 'suave', resumen: 'Cómo se resuelve cada puzzle de la WCA, con su notación y los algoritmos de cada etapa (para verlos en el puzzle y practicarlos), y consejos para vendados, cuboides, shape mods y el Clover.' },
];

/**
 * Tutoriales (sesión «Tutorials»): los básicos (uno por puzzle de la WCA, salvo el FTO) y los consejos (por categoría).
 * Solo ids y nombres: el contenido es el trozo de los tutoriales (src/tutoriales/), que se carga al entrar en la
 * sección. Lo usan la portada (su tarjeta) y las herramientas (el enlace a su tutorial); tests/tutoriales.test.mjs
 * comprueba que coincide con el contenido.
 */
export const TUTORIALES_BASICOS = ['2x2', '3x3', '4x4', '5x5', '6x6', '7x7', 'pyraminx', 'skewb', 'square1', 'megaminx'];
export const TUTORIALES_CONSEJOS = ['bandaged', 'cuboids', 'shapemods', 'clover'];

/**
 * Tutorial o consejos de un puzzle de una herramienta (el id de #/tutorials/<id>), o null si no tiene.
 * @param {string} seccionId @param {string | null | undefined} puzzle id del registro
 */
export function tutorialDe(seccionId, puzzle) {
  if (seccionId === 'bandaged' || seccionId === 'cuboids' || seccionId === 'shapemods') return seccionId;
  if (puzzle && TUTORIALES_CONSEJOS.includes(puzzle)) return puzzle;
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
  wca: 'Scrambles oficiales, validador de estados y solucionador de los puzzles de la WCA, con la solución animada en 3D y el modo aprender.',
  cuboids: 'Cuboides: puzzles con forma de prisma cuyas caras no cuadradas solo giran media vuelta. Scramble de estado aleatorio, validador (pintando o colocando piezas) y solución óptima, en 2D y 3D.',
  shapemods: 'Shape mods: un 3x3 por dentro con otra forma por fuera. Los de un solo color (Mirror, Ghost) se distinguen por la forma de sus piezas; Fisher, Windmill y Axis tienen los seis colores. Scramble de estado aleatorio, validador (pintando o colocando piezas, con su forma) y solución, en 2D y 3D.',
  others: 'Puzzles que no encajan en las otras secciones. Clover Cube: gira por las aristas (media vuelta) con cortes curvos; sin jumbling por ahora. Scramble de estado aleatorio, validador (pintando o colocando piezas) y solución, en 2D y 3D.',
  bandaged: 'Un 3x3, 4x4 o 5x5 con piezas pegadas entre sí: crea tus bloques tocando el cubo, carga ejemplos (o firmas de la comunidad en el 3x3), y obtén scrambles y soluciones con giros legales.',
};

/**
 * Partes de la portada con ruta propia (#/puzzles, #/funciones, #/como-funciona): la portada con esa parte arriba y
 * el foco en ella. Las enlazan la cabecera y el pie desde cualquier sección (sesión «portada nueva»; antes solo
 * existía #/como-funciona). Un #puzzles sin barra no sirve: la app usa el hash para las rutas.
 */
export const ANCLAS_PORTADA = ['puzzles', 'funciones', 'como-funciona'];

/** Secciones de catálogo: un selector con los puzzles del registro de su `categoria` (#/<id>/<puzzle>). */
export const CATALOGOS = ['wca', 'cuboids', 'shapemods', 'others'];

/** @param {string} id @returns {Seccion | null} */
export const seccion = (id) => SECCIONES.find((s) => s.id === id) || null;
/** @param {string} id */
export const disponible = (id) => !!seccion(id) && /** @type {Seccion} */ (seccion(id)).estado === 'disponible';

/**
 * Lee la ruta de la URL.
 *   #/  (o nada)          -> { seccion: 'portada' }
 *   #/como-funciona       -> { seccion: 'portada', ancla: 'como-funciona' } (igual #/puzzles y #/funciones)
 *   #/wca, #/wca/<id>     -> { seccion: 'wca', puzzle: id | null }
 *   #/cuboids, #/cuboids/<id> -> { seccion: 'cuboids', puzzle: id | null } (noche 15)
 *   #/shapemods, #/shapemods/<id> -> { seccion: 'shapemods', puzzle: id | null } (noche 16)
 *   #/others, #/others/<id> -> { seccion: 'others', puzzle: id | null } (noche 19: Clover Cube)
 *   #/<catálogo>/<id>?caso=…|?aprender=…&etapa=… -> { …, consulta } (sesión «Tutorials»: el caso de un
 *                         algoritmo en el editor, o el modo aprender con un método y una etapa)
 *   #/tutorials, #/tutorials/<id> -> { seccion: 'tutorials', puzzle: id | null } (sesión «Tutorials»)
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
  const partes = ruta.split('/').filter(Boolean).map((x) => decodeURIComponent(x));
  if (!partes.length) return { seccion: 'portada' };
  if (ANCLAS_PORTADA.includes(partes[0]) && partes.length === 1) return { seccion: 'portada', ancla: partes[0] };
  if (!disponible(partes[0])) return { seccion: 'portada', redirigir: true };
  if (CATALOGOS.includes(partes[0])) return consulta ? { seccion: partes[0], puzzle: partes[1] || null, consulta } : { seccion: partes[0], puzzle: partes[1] || null };
  if (partes[0] === 'tutorials') return { seccion: 'tutorials', puzzle: partes[1] || null };
  if (partes[0] === 'bandaged') {
    const puzzle = new URLSearchParams(consulta).get('puzzle');
    if (puzzle) return { seccion: 'bandaged', consulta, puzzle };
    return { seccion: 'bandaged', consulta: conConfig(consulta) ? consulta : '' };
  }
  return { seccion: partes[0] };
}

/** Hash de una ruta (lo contrario de leerRuta). @param {Ruta} ruta */
export function hashDe({ seccion: id, puzzle, consulta }) {
  if (!id || id === 'portada') return '#/';
  if (CATALOGOS.includes(id) || id === 'tutorials') return puzzle ? `#/${id}/${encodeURIComponent(puzzle)}` : `#/${id}`;
  if (id === 'bandaged') return consulta ? `#/bandaged?${consulta}` : '#/bandaged';
  return `#/${id}`;
}
