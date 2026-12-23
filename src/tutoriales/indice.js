// @ts-check
// Todos los tutoriales (sesión «Tutorials»): los básicos de cada puzzle y los consejos por categoría. El orden es el de
// la página #/tutoriales. Solo datos: lo carga el trozo de los tutoriales (src/tutoriales/entrada.js) al entrar en la
// sección, y los tests.

import { TUTORIAL_2x2, TUTORIAL_3x3 } from './cubos.js';
import { TUTORIALES_GRANDES } from './grandes.js';
import { CONSEJOS } from './consejos.js';
import { TUTORIAL_PYRAMINX, TUTORIAL_SKEWB, TUTORIAL_SQUARE1, TUTORIAL_MEGAMINX } from './wca.js';
import { TUTORIAL_FTO } from './fto.js';

/** @import { Tutorial } from '../core/tipos.js' */

/** @type {Tutorial[]} */
export const TUTORIALES = [TUTORIAL_2x2, TUTORIAL_3x3, ...TUTORIALES_GRANDES, TUTORIAL_PYRAMINX, TUTORIAL_SKEWB, TUTORIAL_SQUARE1, TUTORIAL_MEGAMINX, TUTORIAL_FTO, ...CONSEJOS];

/** @param {string} id */
export const tutorial = (id) => TUTORIALES.find((t) => t.id === id) || null;
