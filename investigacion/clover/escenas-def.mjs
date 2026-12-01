// Escenas del prototipo de dibujo (las comprueba comprobar-escenas.mjs: solo giros permitidos).
// Ángulos en radianes, positivos = antihorario mirando la arista desde fuera.
import { NOMBRES_ARISTAS } from './geo.mjs';
const A = Math.acos(1 / 3); const e = (n) => NOMBRES_ARISTAS.indexOf(n); const g = (x) => x * Math.PI / 180;
// mezcla legal generada por comprobar-escenas.mjs (semilla 11)
const MEZCLA = [['UF', 70.5288], ['UR', 180], ['BL', 109.4712], ['UR', 250.5288], ['DB', 109.4712], ['UR', 180], ['DB', 141.0576], ['BL', 141.0576]];
export const ESCENAS = {
  resuelto: [],
  'mitad-180': [[e('UF'), Math.PI / 2]],
  'jumbling-UFp': [[e('UF'), -A]],
  'jumbling-UFp-FR-mitad': [[e('UF'), -A], [e('FR'), Math.PI * 0.6]],
  'jumbling-UFp-FR': [[e('UF'), -A], [e('FR'), Math.PI]],
  'mezcla-jumbling': MEZCLA.map(([n, d]) => [e(n), g(d)]),
};
