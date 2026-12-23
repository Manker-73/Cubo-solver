// Shape mods con un 2x2 por dentro (Pyramorphix): solver óptimo con una tabla de TODAS las posiciones.
//
// Con la pieza DBL quieta bastan U, R y F. Un estado = permutación de las otras siete esquinas (7! = 5040) × giro de
// las que se ven giradas (en el Pyramorphix, las cuatro puntas: 3⁴ = 81; la pieza DBL es de las que no). En total,
// 408.240 estados: un BFS desde los resueltos da la distancia exacta de cada uno. Los resueltos son varios porque el
// puzzle entero se puede girar sin mover la pieza DBL de su sitio (120° alrededor de su diagonal): los da quien llama.
import { MOV_CUBO, NOMBRES_MOV, multiplicar, cuboResuelto } from './kociemba.js';

const FIJA = 6; // DBL
const MOVS = ['U', 'U2', "U'", 'R', 'R2', "R'", 'F', 'F2', "F'"];
const LIBRES = [0, 1, 2, 3, 4, 5, 7];

/** número de orden de la permutación de las siete esquinas libres (0–5039) */
function rango(cp) {
  let r = 0;
  for (let i = 0; i < 7; i++) {
    let menores = 0;
    for (let j = i + 1; j < 7; j++) if (cp[LIBRES[j]] < cp[LIBRES[i]]) menores++;
    r = r * (7 - i) + menores;
  }
  return r;
}
function desdeRango(r) {
  const dig = [];
  for (let b = 1; b <= 7; b++) { dig.unshift(r % b); r = Math.floor(r / b); }
  const quedan = LIBRES.slice();
  const cp = [];
  LIBRES.forEach((s, i) => { cp[s] = quedan.splice(dig[i], 1)[0]; });
  cp[FIJA] = FIJA;
  return cp;
}

/**
 * @param {number[]} conGiro piezas (esquinas) cuya orientación se ve
 * @param {{ cp: number[], co: number[] }[]} resueltos estados resueltos con la pieza DBL en su sitio
 */
export function crearSolver2(conGiro, resueltos) {
  if (conGiro.includes(FIJA)) throw new Error('La orientación de la pieza DBL no puede verse: el estado se mide respecto a ella.');
  const t0 = performance.now();
  const nG = 3 ** conGiro.length, N = 5040 * nG;
  const codGiros = (giros) => giros.reduce((a, x) => a * 3 + (x % 3), 0);
  const codigo = (e) => {
    const donde = [];
    e.cp.forEach((k, i) => { donde[k] = i; });
    return rango(e.cp) * nG + codGiros(conGiro.map((k) => e.co[donde[k]]));
  };
  // suma de dos vectores de giros
  const digitos = Array.from({ length: nG }, (_, c) => { const d = []; for (let i = 0; i < conGiro.length; i++) { d.unshift(c % 3); c = Math.floor(c / 3); } return d; });
  const suma = digitos.map((a) => Uint16Array.from(digitos, (b) => codGiros(a.map((x, i) => x + b[i]))));
  // cada giro: adónde va cada permutación y cuánto gira cada pieza (depende de dónde esté)
  const movPerm = new Uint16Array(5040 * 9), movGiro = new Uint16Array(5040 * 9);
  const indices = MOVS.map((m) => NOMBRES_MOV.indexOf(m));
  const base = cuboResuelto();
  for (let p = 0; p < 5040; p++) {
    const e = { ...base, cp: desdeRango(p) };
    indices.forEach((i, m) => { const v = codigo(multiplicar(e, MOV_CUBO[i])); movPerm[p * 9 + m] = Math.floor(v / nG); movGiro[p * 9 + m] = v % nG; });
  }
  const vecino = (v, m) => { const p = Math.floor(v / nG); return movPerm[p * 9 + m] * nG + suma[v % nG][movGiro[p * 9 + m]]; };
  const dist = new Uint8Array(N).fill(255);
  let frente = [...new Set(resueltos.map(codigo))];
  for (const v of frente) dist[v] = 0;
  /** estados a cada distancia */
  const niveles = [];
  for (let d = 0; frente.length; d++) {
    niveles.push(frente.length);
    const sig = [];
    for (const v of frente) for (let m = 0; m < 9; m++) { const w = vecino(v, m); if (dist[w] === 255) { dist[w] = d + 1; sig.push(w); } }
    frente = sig;
  }
  return {
    ms: performance.now() - t0,
    niveles,
    /** solución óptima (giros U, R, F) o null si el estado no es alcanzable @returns {string[] | null} */
    resolver(e) {
      let v = codigo(e);
      if (dist[v] === 255) return null;
      const r = [];
      while (dist[v]) {
        for (let m = 0; m < 9; m++) { const w = vecino(v, m); if (dist[w] === dist[v] - 1) { r.push(MOVS[m]); v = w; break; } }
      }
      return r;
    },
  };
}
