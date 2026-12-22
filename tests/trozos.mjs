// `test` de node:test para los ficheros que se pueden partir entre varias máquinas (scripts/reparto.mjs).
//
// Sin la variable TROZO es exactamente el `test` de Node. Con TROZO=2/5 se registran solo los tests del fichero que
// tocan al trozo 2: cada test cae en un trozo y solo en uno, también los nuevos sin tiempo guardado. Para poder
// partir un fichero, sus tests no pueden depender de que se haya ejecutado otro antes.
import fs from 'node:fs';
import path from 'node:path';
import testNode from 'node:test';
import { crearTrozos, leerTiempos } from '../scripts/reparto.mjs';
import { NIVEL } from './util.mjs';

const [trozo, de] = (process.env.TROZO || '1/1').split('/').map(Number);

function partir() {
  const fichero = path.basename(process.argv[1]);
  const trozoDe = crearTrozos(leerTiempos(NIVEL).tests[fichero], de);
  let enFichero = 0, propios = 0;
  const envolver = (original) => (...args) => {
    const nombre = typeof args[0] === 'string' ? args[0] : args.find((a) => typeof a === 'function')?.name ?? '';
    if (trozoDe(nombre, enFichero++) !== trozo) return undefined;
    propios++;
    return original(...args);
  };
  // para que el último trabajo de la Action compruebe que entre todos los trozos no falta ningún test
  process.on('exit', () => { if (process.env.TROZO_INFORME) fs.writeFileSync(process.env.TROZO_INFORME, JSON.stringify({ enFichero, propios })); });
  return Object.assign(envolver(testNode), { skip: envolver(testNode.skip), todo: envolver(testNode.todo), only: envolver(testNode.only) });
}

/** @type {typeof testNode} */
export const test = de > 1 ? partir() : testNode;
export default test;
