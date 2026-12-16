// @ts-check
// Datos del solver del Clover Cube (noche 19), generados con `node scripts/clover-datos.mjs 8` (no editar a mano).
// PALABRAS_ARISTAS: secuencias de giros (índices en ARISTAS de clover.js) que dejan todos los pétalos en su sitio y
// voltean algunas hojas. Con ellas, al iniciar, se calcula la secuencia más corta (combinándolas) para cada uno de
// los 512 patrones de hojas volteadas que quedan con los pétalos resueltos (la fase 2 del solver).
// 26 palabras; fase 2 de 29.21 giros de media y 42 como mucho (antes de simplificar).
/** @type {number[][]} */
export const PALABRAS_ARISTAS = [
  [0, 1, 4, 0, 1, 4, 0, 1, 4],
  [0, 3, 7, 0, 3, 7, 0, 3, 7],
  [1, 2, 5, 1, 2, 5, 1, 2, 5],
  [2, 3, 6, 2, 3, 6, 2, 3, 6],
  [4, 8, 9, 4, 8, 9, 4, 8, 9],
  [5, 9, 10, 5, 9, 10, 5, 9, 10],
  [6, 10, 11, 6, 10, 11, 6, 10, 11],
  [7, 8, 11, 7, 8, 11, 7, 8, 11],
  [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0],
  [4, 5, 1, 9, 4, 5, 9, 1, 5, 4, 9, 1],
  [4, 7, 0, 8, 4, 7, 8, 0, 7, 4, 8, 0],
  [5, 6, 2, 10, 5, 6, 10, 2, 6, 5, 10, 2],
  [6, 7, 3, 11, 6, 7, 11, 3, 7, 6, 11, 3],
  [9, 10, 11, 8, 9, 10, 11, 8, 9, 10, 11, 8],
  [1, 3, 0, 4, 1, 7, 3, 0, 7, 4, 0, 3, 7, 1, 4, 0],
  [1, 4, 0, 1, 8, 4, 9, 8, 0, 4, 9, 8, 1, 4, 9, 0],
  [1, 4, 0, 5, 1, 2, 4, 5, 1, 2, 5, 0, 1, 4, 2, 0],
  [2, 3, 6, 2, 7, 0, 3, 6, 7, 3, 0, 7, 2, 6, 3, 0],
  [2, 5, 1, 2, 9, 5, 10, 9, 1, 5, 10, 9, 2, 5, 10, 1],
  [2, 5, 1, 6, 2, 3, 5, 6, 2, 3, 6, 1, 2, 5, 3, 1],
  [3, 6, 2, 3, 10, 6, 11, 10, 2, 6, 11, 10, 3, 6, 11, 2],
  [3, 7, 0, 3, 8, 7, 11, 8, 0, 7, 11, 8, 3, 7, 11, 0],
  [5, 8, 9, 4, 10, 5, 9, 8, 10, 5, 9, 10, 4, 8, 9, 4],
  [6, 9, 10, 5, 11, 6, 10, 9, 11, 6, 10, 11, 5, 9, 10, 5],
  [7, 8, 9, 4, 11, 7, 8, 9, 11, 8, 7, 11, 4, 9, 8, 4],
  [7, 8, 10, 11, 6, 7, 11, 8, 10, 7, 6, 11, 10, 8, 11, 6],
];
