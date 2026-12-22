// Busca los algoritmos del tutorial del Square-1 (sesión «Tutorials»): para cada caso (un estado a un paso de una etapa
// del método de principiantes), la solución con menos barras (/) del solver de la app. El resultado se copia a mano
// en SQUARE1 (src/tutoriales/algoritmos.js) y tests/tutoriales.test.mjs comprueba qué piezas cambia cada uno.
//   node scripts/tutoriales-square1.mjs
// Piezas por id (src/puzzles/square1-motor.js): esquinas 0–7 (dos huecos), aristas 8–15; arriba 0–3 y 8–11.
import { estadoResueltoIds, resolverIds, aplicarSecuenciaIds } from '../src/puzzles/square1-motor.js';

const CASOS = {
  esquinasEntreCapas: (e) => { e.arriba[1] = e.arriba[2] = 4; e.arriba[4] = e.arriba[5] = 5; e.abajo[1] = e.abajo[2] = 0; e.abajo[4] = e.abajo[5] = 1; },
  aristasEntreCapas: (e) => { e.arriba[0] = 12; e.abajo[0] = 8; e.arriba[6] = 14; e.abajo[6] = 10; },
  esquinasContiguas: (e) => { e.arriba[1] = e.arriba[2] = 1; e.arriba[4] = e.arriba[5] = 0; e.abajo[1] = e.abajo[2] = 5; e.abajo[4] = e.abajo[5] = 4; },
  esquinasDiagonal: (e) => { e.arriba[1] = e.arriba[2] = 2; e.arriba[7] = e.arriba[8] = 0; e.abajo[1] = e.abajo[2] = 6; e.abajo[7] = e.abajo[8] = 4; },
  paridad: (e) => { e.arriba[0] = 10; e.arriba[6] = 8; },
  cicloAristas: (e) => { e.arriba[0] = 9; e.arriba[3] = 10; e.arriba[6] = 8; },
  dosParesAristas: (e) => { e.arriba[0] = 10; e.arriba[6] = 8; e.arriba[3] = 11; e.arriba[9] = 9; },
};
for (const [nombre, poner] of Object.entries(CASOS)) {
  const e = estadoResueltoIds();
  poner(e);
  const r = resolverIds(e, { msMax: 4000 });
  const ok = JSON.stringify(aplicarSecuenciaIds(e, r.movimientos)) === JSON.stringify(estadoResueltoIds());
  console.log(`${nombre}: '${r.movimientos.join(' ')}'${ok ? '' : '  (¡NO RESUELVE!)'}`);
}
