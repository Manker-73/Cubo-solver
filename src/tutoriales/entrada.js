// @ts-check
// Punto de entrada del trozo de los tutoriales (sesión «Tutorials»): otro script, aparte del de la app, que la página
// solo carga y ejecuta al entrar en #/tutoriales (main.js, cargarTutoriales). Deja su API en globalThis.

import { mostrarTutoriales } from './ui.js';

/** @type {any} */ (globalThis).cuboTutoriales = { mostrar: mostrarTutoriales };
