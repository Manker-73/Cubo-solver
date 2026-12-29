// @ts-check
// Time Machine (#/otros/time-machine; docs/decisiones/otros.md): geometría, giros y dibujos.
//
// Un 2x2 con un dial en cada cara: un anillo de 12 sectores de 30° alrededor de un disco que es de las cuatro esquinas de la
// cara. Los cortes de las esquinas siguen a través del anillo, y los 12 cortes del dial están cada 30° desde ellos: con el
// dial parado en un múltiplo de 30° siempre hay un corte del dial debajo de cada corte del 2x2 y ninguna capa se bloquea.
//
// Estado: 96 colores. 0–23, las pegatinas del 2x2 (cara·4 + fila·2 + columna, como nxn.js; en el dibujo, cada una son dos
// trozos: la esquina de la cara y su cuarto del disco); 24 + cara·12 + k, el sector k del dial de esa cara, en sentido
// horario desde el corte de arriba (el lado de arriba de la cara en la red).
//
// Notación, la de la comunidad (wikiwiki.jp/rubik): las capas, U R F D L B como en el 2x2; los diales, la letra de su cara en
// minúscula, cuántos sectores de 30° (2–6; el 1 no se escribe) y «'» si es antihorario: u3' es el dial de U, 90° antihorario.
// (Los giros anchos de la web son siempre con w: Uw.)

import { aplicarPerm, componer, identidad, invertir } from '../core/perm.js';
import { CAMARA_CUBO } from '../core/modelo3d.js';
import { rotacion } from '../core/geometria.js';
import { CARAS, PALETA_CUBO, baseNxN } from './nxn.js';

/** @import { EstadoPegatinas, Movimiento, OpcionesRender, ParteGiro3D, Pegatina3D, Vec3, Geometria3D } from '../core/tipos.js' */

const b2 = baseNxN(2);
export const N = 96;
export const SECTORES = 12;
/** Primer sector del dial de una cara. */
export const DIAL = (/** @type {number} */ f) => 24 + f * SECTORES;
export const RESUELTO = /** @type {EstadoPegatinas} */ (Array.from({ length: N }, (_, i) => caraDe(i)));
/** Cara de una pegatina o un sector. @param {number} i */
export function caraDe(i) { return i < 24 ? i >> 2 : Math.floor((i - 24) / SECTORES); }

// ---------- caras ----------
const NORMAL = /** @type {Vec3[]} */ ([[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]]);
/** Derecha y arriba de cada cara tal y como se ve en la red (de las posiciones de las pegatinas del 2x2). */
const EJES = NORMAL.map((_, f) => {
  const p = /** @type {number[][]} */ (b2.geo.pos), r = (/** @type {number} */ a, /** @type {number} */ c) => p[f * 4 + a].map((x, k) => (x - p[f * 4 + c][k]) / 2);
  return { der: r(1, 0), arr: r(0, 2) };
});
/** Punto de la cara f a distancia r del centro y ángulo t (radianes, horario desde arriba), a altura z. */
const punto = (/** @type {number} */ f, /** @type {number} */ r, /** @type {number} */ t, /** @type {number} */ z) => {
  const { der, arr } = EJES[f], s = Math.sin(t) * r, c = Math.cos(t) * r;
  return [0, 1, 2].map((k) => NORMAL[f][k] * z + der[k] * s + arr[k] * c);
};
const PASO = Math.PI / 6;
const dot = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------- giros ----------
const EJE = [0, 1, 2, 0, 1, 2];
const RE_DIAL = /^([urfdlb])([1-6]?)('?)$/, RE_CAPA = /^([URFDLB])(2'|2|')?$/, RE_ROT = /^[xyz](2'|2|')?$/;
/**
 * Un giro leído: de capa (cuartos horarios, 1–3) o de dial (sectores horarios, 1–11). Las rotaciones del puzzle entero (x, y, z)
 * también se leen: las usan los tutoriales.
 * @param {Movimiento} m
 * @returns {{ tipo: 'capa' | 'dial' | 'rotacion', cara: number, n: number }}
 */
export function leerGiro(m) {
  const cuartos = (/** @type {string | undefined} */ s) => (!s ? 1 : s === "'" ? 3 : 2);
  const c = RE_CAPA.exec(m);
  if (c) return { tipo: 'capa', cara: CARAS.indexOf(c[1]), n: cuartos(c[2]) };
  const d = RE_DIAL.exec(m);
  if (d) return { tipo: 'dial', cara: CARAS.indexOf(d[1].toUpperCase()), n: d[3] ? 12 - (+d[2] || 1) : +d[2] || 1 };
  const r = RE_ROT.exec(m);
  if (r) return { tipo: 'rotacion', cara: { x: 1, y: 0, z: 2 }[m[0]] ?? 0, n: cuartos(r[1]) };
  throw new Error(`Movimiento no válido: "${m}"`);
}
export const nombreCapa = (/** @type {number} */ cara, /** @type {number} */ n) => CARAS[cara] + ['', '', '2', "'"][n];
/** @param {number} cara @param {number} n sectores horarios (se reduce a −5..6) */
export function nombreDial(cara, n) { const k = ((n % 12) + 12) % 12; const v = Math.min(k, 12 - k); return CARAS[cara].toLowerCase() + (v > 1 ? v : '') + (k > 6 ? "'" : ''); }
/** @param {Movimiento} m */
export function invertirMovimiento(m) {
  const { tipo, cara, n } = leerGiro(m);
  if (tipo === 'dial') return nombreDial(cara, 12 - n);
  return m[0] + ['', '', '2', "'"][4 - n];
}

/** Sector cuyo centro está en p (o −1). */
const CENTROS = Array.from({ length: 72 }, (_, i) => punto(Math.floor(i / 12), 1, ((i % 12) + 0.5) * PASO, 1));
/** Permutación de los 72 sectores en un cuarto horario de la capa f (o del puzzle entero). @param {number} f @param {boolean} todo */
function cuartoDiales(f, todo) {
  const P = identidad(72), g = rotacion(NORMAL[f], -Math.PI / 2);
  CENTROS.forEach((p, i) => {
    if (!todo && dot(p, NORMAL[f]) < 0) return;
    const q = g(p), j = CENTROS.findIndex((c) => Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < 1e-6);
    if (j < 0) throw new Error('Time Machine: un cuarto de vuelta no lleva un sector a otro');
    P[j] = i;
  });
  return P;
}
/** @type {Map<string, number[]>} */
const PERMS = new Map();
/** Permutación (nuevo[i] = viejo[P[i]]) de un giro. @param {Movimiento} m */
export function permDe(m) {
  const { tipo, cara, n } = leerGiro(m), clave = `${tipo}${cara}.${n}`;
  let P = PERMS.get(clave);
  if (P) return P;
  if (tipo === 'dial') {
    P = identidad(N);
    for (let k = 0; k < 12; k++) P[DIAL(cara) + ((k + n) % 12)] = DIAL(cara) + k;
  } else {
    const q = [...b2.permDe(tipo === 'capa' ? CARAS[cara] : m[0]), ...cuartoDiales(cara, tipo === 'rotacion').map((i) => i + 24)];
    P = q;
    for (let k = 1; k < n; k++) P = componer(P, q);
  }
  PERMS.set(clave, P);
  return P;
}
/** @param {EstadoPegatinas} e @param {Movimiento} m */
export const aplicar = (e, m) => /** @type {EstadoPegatinas} */ (aplicarPerm(e, permDe(m)));

/**
 * Giro que sobra: el de una capa o un dial al que se podría sumar otro anterior (todo lo de en medio conmuta con él). Los
 * diales conmutan entre sí y con su capa y la opuesta; dos capas opuestas seguidas son una sola y un giro del puzzle entero.
 * @param {Movimiento[]} movs
 */
export function buscarRedundancia(movs) {
  const g = movs.map(leerGiro);
  for (let i = 0; i < g.length; i++) {
    const a = g[i];
    if (a.tipo === 'rotacion') continue;
    for (let j = i - 1; j >= 0; j--) {
      const c = g[j], mismoEje = EJE[c.cara] === EJE[a.cara];
      if (c.tipo === 'rotacion') break;
      if (c.tipo === a.tipo && (a.tipo === 'dial' ? c.cara === a.cara : mismoEje)) return `movimiento redundante en la posición ${i + 1} (${movs[i]})`;
      if (!mismoEje && !(a.tipo === 'dial' && c.tipo === 'dial')) break;
    }
  }
  return null;
}
/** Las 24 rotaciones del puzzle entero, como permutaciones de los 96. */
export const ROTACIONES = (() => {
  const gens = [permDe('x'), permDe('y')], lista = [identidad(N)], vistas = new Set([lista[0].join()]);
  for (const P of lista) for (const g of gens) { const Q = componer(P, g); if (!vistas.has(Q.join())) { vistas.add(Q.join()); lista.push(Q); } }
  return lista;
})();
export const inversa = invertir;

// ---------- vista 3D ----------
// Medidas (cubo de lado 2) a ojo sobre las fotos del LeFun: el anillo va de 0,5 a 0,92 y sobresale 0,3.
const R0 = 0.5, R1 = 0.92, ALTO = 1.3, BORDE = 0.05;
/** Malla que se va llenando con cuadriláteros. */
function crearMalla() {
  /** @type {number[]} */ const pos = [], /** @type {number[]} */ nor = [], /** @type {number[]} */ bor = [];
  /** @param {Vec3[]} p cuatro puntos en orden @param {Vec3[]} n normal de cada uno @param {number[]} b distancia al borde de cada uno */
  const quad = (p, n, b) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); nor.push(...n[i]); bor.push(b[i]); } };
  /** Rejilla: P(u, v) con u en us, v en vs; el borde, el que dé B. @param {number[]} us @param {number[]} vs @param {(u: number, v: number) => Vec3} P @param {(u: number, v: number) => Vec3} Nn @param {(u: number, v: number) => number} B */
  const rejilla = (us, vs, P, Nn, B) => {
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
      const c = [[us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]];
      quad(c.map(([u, v]) => P(u, v)), c.map(([u, v]) => Nn(u, v)), c.map(([u, v]) => Math.max(0, B(u, v))));
    }
  };
  return { rejilla, malla: () => ({ posiciones: Float32Array.from(pos), normales: Float32Array.from(nor), borde: Float32Array.from(bor) }) };
}
const entre = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Trozo de anillo (o de disco, con r0 = 0) entre dos ángulos: arriba y paredes de color; los cortes, negros (borde 0). */
function trozo(/** @type {ReturnType<typeof crearMalla>} */ M, /** @type {number} */ f, /** @type {number} */ t0, /** @type {number} */ t1, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ partes) {
  const n = NORMAL[f];
  // v: 0 y partes + 2, los cortes; 1 y partes + 1, a BORDE de ellos (a cualquier radio, para que la línea negra tenga el mismo
  // grueso en todo el corte)
  const fin = partes + 2, vs = entre(0, fin, fin);
  const angulo = (/** @type {number} */ r, /** @type {number} */ v) => { const d = BORDE / Math.max(r, 0.071); return v === 0 ? t0 : v === fin ? t1 : t0 + d + ((t1 - t0 - 2 * d) * (v - 1)) / partes; };
  const lado = (/** @type {number} */ v) => (v === 0 || v === fin ? 0 : BORDE);
  const rs = r0 > 0 ? [r0, r0 + BORDE, r1 - BORDE, r1] : [0, 0.071, 0.25, r1 - BORDE, r1];
  M.rejilla(rs, vs, (r, v) => punto(f, r, angulo(r, v), ALTO), () => n, (r, v) => Math.min(r0 > 0 ? r - r0 : r, r1 - r, lado(v)));
  const radial = (/** @type {number} */ t) => punto(f, 1, t, 0);
  if (r0 > 0) M.rejilla([1, 1 + BORDE, ALTO - BORDE, ALTO], vs, (z, v) => punto(f, r1, angulo(r1, v), z), (_, v) => radial(angulo(r1, v)), (z, v) => Math.min(z - 1, ALTO - z, lado(v)));
  for (const [t, s] of [[t0, -1], [t1, 1]]) M.rejilla([1, ALTO], [r0, r1], (z, r) => punto(f, r, t, z), () => punto(f, s, t + Math.PI / 2, 0), () => 0);
}
/** Pieza (esquina) de cada pegatina del 2x2: por el signo de su posición. */
const ESQUINA_DE = Array.from({ length: 24 }, (_, i) => `e${/** @type {number[]} */ (b2.geo.pos[i]).map((x) => (x > 0 ? '1' : '0')).join('')}`);
/** Cuadrante (0–3, horario desde arriba a la derecha) de la pegatina de fila r y columna c. */
const CUADRANTE = [3, 0, 2, 1];

function crearGeometria() {
  /** @type {Pegatina3D[]} */
  const pegatinas = [];
  for (let i = 0; i < 24; i++) {
    const f = i >> 2, q = CUADRANTE[i & 3], t0 = (q * Math.PI) / 2, M = crearMalla(), n = NORMAL[f];
    // la esquina plana de la cara: del borde del anillo al del cuadrado
    const fuera = (/** @type {number} */ t) => 1 / Math.max(Math.cos(t), Math.sin(t));
    const ts = [0, 0.05, ...entre(0.05, Math.PI / 2 - 0.05, 12).slice(1), Math.PI / 2];
    M.rejilla([0, 0.5, 1], ts, (u, t) => punto(f, R1 + (fuera(t) - R1) * u, t0 + t, 1), () => n, (u, t) => (u === 0.5 ? Math.min((fuera(t) - R1) / 2, t * R1, (Math.PI / 2 - t) * R1) : 0));
    trozo(M, f, t0, t0 + Math.PI / 2, 0, R0, 6);
    // la cara de dentro de la esquina, enfrente de esta pegatina (se ve al girar una capa)
    const p = /** @type {number[]} */ (b2.geo.pos[i]), k = n.findIndex((x) => x !== 0), [a, b] = [(k + 1) % 3, (k + 2) % 3];
    const dentro = (/** @type {number} */ u, /** @type {number} */ v) => { const x = [0, 0, 0]; x[a] = u * Math.sign(p[a]); x[b] = v * Math.sign(p[b]); return x; };
    M.rejilla([0, 1], [0, 1], dentro, () => n.map((x) => -x), () => 0);
    const puntos = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => dentro(u, v).map((x, j) => x + n[j]));
    pegatinas.push({ puntos, normal: n, centro: [0, 1, 2].map((j) => (puntos[0][j] + puntos[2][j]) / 2), indice: i, pieza: ESQUINA_DE[i], malla: M.malla() });
  }
  for (let f = 0; f < 6; f++) for (let k = 0; k < 12; k++) {
    const M = crearMalla(), t0 = k * PASO, t1 = t0 + PASO;
    trozo(M, f, t0, t1, R0, R1, 2);
    const puntos = [[R0, t0], [R1, t0], [R1, t1], [R0, t1]].map(([r, t]) => punto(f, r, t, 1));
    pegatinas.push({ puntos, normal: NORMAL[f], centro: punto(f, (R0 + R1) / 2, t0 + PASO / 2, ALTO), indice: DIAL(f) + k, pieza: `d${f}.${k}`, malla: M.malla(), encima: true });
  }
  return /** @type {Geometria3D} */ ({ pegatinas, radio: 1.74, camara: CAMARA_CUBO });
}
/** @type {Geometria3D | null} */
let geometria = null;
/** @param {EstadoPegatinas} e */
export function vista3D(e) {
  geometria ??= crearGeometria();
  return { geometria, colores: e.map((c) => (c == null ? -1 : c)) };
}
/** @param {EstadoPegatinas} _e @param {Movimiento} m @returns {ParteGiro3D[]} */
export function giro3D(_e, m) {
  const { tipo, cara, n } = leerGiro(m), eje = NORMAL[cara];
  const angulo = tipo === 'dial' ? -(n <= 6 ? n : n - 12) * PASO : -(n === 3 ? -1 : n) * (Math.PI / 2);
  /** @type {number[]} */
  const pegatinas = [];
  for (let i = 0; i < N; i++) {
    const va = tipo === 'rotacion' || (tipo === 'dial' ? i >= DIAL(cara) && i < DIAL(cara) + 12
      : dot(i < 24 ? /** @type {number[]} */ (b2.geo.pos[i]) : CENTROS[i - 24], eje) > 0);
    if (va) pegatinas.push(i);
  }
  return [{ eje, angulo, pegatinas }];
}

// ---------- red 2D ----------
/** Columna y fila de cada cara en la red. */
const RED = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [3, 1]];
const LADO = 100, HUECO = 8;
const r1 = (/** @type {number} */ x) => String(Math.round(x * 10) / 10);
/**
 * Los trozos de una cara centrada en (cx, cy) y lado 100: [índice, atributos SVG de la forma].
 * @param {number} f @param {number} cx @param {number} cy @returns {Array<[number, string]>}
 */
export function formasCara(f, cx, cy) {
  const m = LADO / 2, xy = (/** @type {number} */ r, /** @type {number} */ t) => `${r1(cx + Math.sin(t) * r * m)} ${r1(cy - Math.cos(t) * r * m)}`;
  const arco = (/** @type {number} */ r) => r1(r * m);
  /** @type {Array<[number, string]>} */
  const res = [];
  for (let q = 0; q < 4; q++) {
    // la esquina de la cara: por el borde del anillo, hasta el lado, el vértice y el otro lado
    const i = f * 4 + CUADRANTE.indexOf(q), t = (q * Math.PI) / 2, t2 = t + Math.PI / 2;
    // (dos trozos, uno a cada lado del dial, y una sola pegatina: un solo elemento)
    res.push([i, `d="M${xy(R1, t)}A${arco(R1)} ${arco(R1)} 0 0 1 ${xy(R1, t2)}L${xy(1, t2)}L${xy(Math.SQRT2, t + Math.PI / 4)}L${xy(1, t)}ZM${xy(0, 0)}L${xy(R0, t)}A${arco(R0)} ${arco(R0)} 0 0 1 ${xy(R0, t2)}Z"`]);
  }
  for (let k = 0; k < 12; k++) {
    const a = k * PASO, b = a + PASO;
    res.push([DIAL(f) + k, `d="M${xy(R0, a)}L${xy(R1, a)}A${arco(R1)} ${arco(R1)} 0 0 1 ${xy(R1, b)}L${xy(R0, b)}A${arco(R0)} ${arco(R0)} 0 0 0 ${xy(R0, a)}Z"`]);
  }
  return res;
}
/** @param {EstadoPegatinas} e @param {OpcionesRender} [op] */
export function renderizar(e, op = {}) {
  const paleta = op.paleta || PALETA_CUBO, editables = op.editables ? new Set(op.editables) : null;
  const sola = op.vista ? CARAS.indexOf(op.vista) : -1;
  const caras = sola >= 0 ? [sola] : [0, 1, 2, 3, 4, 5];
  const centro = (/** @type {number} */ f) => (sola >= 0 ? [LADO / 2, LADO / 2] : RED[f].map((x) => x * (LADO + HUECO) + LADO / 2));
  const [w, h] = sola >= 0 ? [LADO, LADO] : [4 * LADO + 3 * HUECO, 3 * LADO + 2 * HUECO];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 ${w + 6} ${h + 6}" class="puzzle-svg${op.editable ? ' editable' : ''}">`;
  for (const f of caras) {
    const [cx, cy] = centro(f);
    for (const [i, d] of formasCara(f, cx, cy)) {
      const c = e[i], color = c != null && c >= 0 && paleta[c] ? paleta[c].hex : '#3a3a40';
      const pintable = op.editable && (!editables || editables.has(i));
      s += `<path ${d} fill="${color}" stroke="#111" stroke-width="${sola >= 0 ? 1 : 1.6}" stroke-linejoin="round" data-i="${i}"${pintable ? ' class="pegatina"' : ''}/>`;
    }
  }
  return s + '</svg>';
}
