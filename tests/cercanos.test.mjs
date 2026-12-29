// Estados casi resueltos (sesión «cubos casi resueltos», 23/12/2026): a 1, 2 o 3 giros del resuelto, cada puzzle del
// registro da una solución corta. Un scramble nunca deja el puzzle ahí, pero girarlo a mano, pintarlo o colocar
// las piezas, sí. Un puzzle nuevo se prueba solo, con el máximo más estricto: los giros de la mezcla.
import fs from 'node:fs';
import { test } from './trozos.mjs';
import { probarCercanos, casosPor } from './util.mjs';
import { REGISTRO, OCULTOS, cargarPuzzle } from '../src/puzzles/index.js';

const HUELLAS = JSON.parse(fs.readFileSync(new URL('./huellas.json', import.meta.url), 'utf8'));
// (el Puppet va en dos fases a propósito: tras B M no vale deshacer M y luego B; primero B', con las esquinas, y después M dentro de B; con dos
// caras antes de la capa del medio, hasta 13 giros en 400 casos)
const MAXIMOS = /** @type {Record<string, number[]>} */ ({ 'puppet-v2': [1, 4, 14] });
const CASOS_CERCA = casosPor(60, 12, 'CASOS_CERCA');

for (const { id, nombre } of [...REGISTRO, ...OCULTOS]) {
  test(`cerca del resuelto: ${nombre}, a 1, 2 y 3 giros, solución corta`, { timeout: 3600000 }, async () => {
    const p = await cargarPuzzle(id);
    p.inicializar();
    // en los cuboides, los giros que cuenta su solver (en el 3x3x5, M2 son dos: R2 L2); en los demás, los de sus huellas
    // sin las rotaciones del puzzle entero
    const giros = p.cuboide ? p.cuboide.G.busqueda : Object.keys(HUELLAS[id].giros).filter((g) => !/^[xyz]['2]*$/.test(g));
    const max = probarCercanos(p, { giros, casos: CASOS_CERCA, maximos: MAXIMOS[id] });
    console.log(`  [cercanos] ${id}: ${max.join(', ')}`);
  });
}
