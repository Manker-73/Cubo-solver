// @ts-check
// Puppet Cube V2: vista 3D y miniaturas (docs/decisiones/shapemods.md). Cada unidad es un cubito; las caras de una misma pieza
// se juntan (pegatinas en L y de 2x2) y las que tocan otra pieza son plástico sin pegatina, que se ve al girar o al separar.

import { CAMARA_CUBO } from '../core/modelo3d.js';
import { svgDePegatinas } from '../core/render.js';
import {
  ARISTAS, CAPAS, CENTROS, ESQUINAS, NORMAL, SITIO_ARISTA, SITIO_ESQUINA, UNIDADES, girarVector, leerGiro, posturas, tapadas,
} from './puppet-geo.js';

/** @import { ColorPaleta, EstadoPegatinas, Geometria3D, Movimiento, ParteGiro3D, Pegatina3D, Vec3, Vista3D } from '../core/tipos.js' */

const mas = (/** @type {Vec3} */ a, /** @type {Vec3} */ b) => a.map((x, k) => x + b[k]);
const escalar = (/** @type {Vec3} */ a, /** @type {number} */ s) => a.map((x) => x * s);
/** Los otros dos ejes de cada cara, para que sus cuatro lados salgan en orden. */
const LADOS = NORMAL.map((n) => {
  const k = n.findIndex((x) => x !== 0), u = [0, 0, 0], v = [0, 0, 0];
  u[(k + 1) % 3] = 1; v[(k + 2) % 3] = n[k];
  return [u, v];
});
/**
 * Caras de una pieza hecha de unidades. color(cara, unidad): su pegatina, o null si es plástico.
 * @param {Vec3[]} unidades @param {string} pieza @param {(cara: number, u: Vec3) => number | null} color @param {Partial<Pegatina3D>} [extra]
 * @returns {Pegatina3D[]}
 */
function carasDe(unidades, pieza, color, extra = {}) {
  const llenas = new Set(unidades.map(String)), hay = (/** @type {Vec3} */ u) => llenas.has(String(u));
  /** @type {Pegatina3D[]} */
  const r = [];
  for (const u of unidades) NORMAL.forEach((n, c) => {
    if (hay(mas(u, n))) return;
    // (el plástico, un pelo más adentro: donde se tocan dos piezas no coinciden sus caras)
    const i = color(c, u), [a, b] = LADOS[c], centro = mas(u, escalar(n, i === null ? 0.49 : 0.5));
    // lados del cuadrado: de esquina a esquina, mirando hacia −b, a, b y −a
    const puntos = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => mas(centro, mas(escalar(a, x / 2), escalar(b, y / 2))));
    const vecinas = [escalar(b, -1), a, b, escalar(a, -1)].map((d) => mas(u, d));
    const juntas = vecinas.map((v) => hay(v) && !hay(mas(v, n)) && color(c, v) === i);
    r.push({ puntos, centro, normal: n, indice: i, pieza, ...(i === null ? { sinPegatina: true } : juntas.some(Boolean) ? { expandir: juntas } : {}), ...extra });
  });
  return r;
}
const NOMBRE = (/** @type {number[]} */ s) => s.join();
/** @type {Map<string, { geometria: Geometria3D, sitio: Vec3[] }>} */
const formas = new Map();
/** Geometría de una forma (la misma mientras no cambien las esquinas) y el sitio de la pieza de cada cara. @param {EstadoPegatinas} e */
function geometriaDe(e) {
  const clave = ESQUINAS.map((f) => f.map((i) => e[i] ?? -1).join('')).join();
  const ya = formas.get(clave);
  if (ya) return ya;
  /** @type {Pegatina3D[]} */
  const pegatinas = [];
  /** @type {Vec3[]} */
  const sitio = [];
  const meter = (/** @type {Vec3} */ s, /** @type {Pegatina3D[]} */ l) => { for (const p of l) { pegatinas.push(p); sitio.push(s); } };
  posturas(e).forEach((p, pos) => {
    const s = SITIO_ESQUINA[pos], desplazar = escalar(s, 1 / Math.sqrt(3));
    // caras con pegatina: las que en el resuelto dan fuera, que son las de sus tres colores más alejadas del centro
    const unidades = p ? UNIDADES[p.pieza].map((u) => girarVector(p.eje, u)) : [s];
    const tope = NORMAL.map((n) => Math.max(...unidades.map((u) => u[0] * n[0] + u[1] * n[1] + u[2] * n[2])));
    meter(s, carasDe(unidades, NOMBRE(s), (c, u) => {
      const i = ESQUINAS[pos].find((x) => Math.floor(x / 9) === c), n = NORMAL[c];
      return i !== undefined && u[0] * n[0] + u[1] * n[1] + u[2] * n[2] === tope[c] ? i : null;
    }, { desplazar }));
  });
  const ocultas = tapadas(e);
  const suelta = (/** @type {Vec3} */ s, /** @type {number[]} */ f) => meter(s, carasDe([s], NOMBRE(s), (c) => f.find((i) => Math.floor(i / 9) === c) ?? null)
    .map((p) => (p.indice !== null && ocultas.has(p.indice) ? { ...p, encoger: 0.52 } : p)));
  ARISTAS.forEach((f, k) => suelta(SITIO_ARISTA[k], f));
  CENTROS.forEach((i, k) => suelta(NORMAL[k], [i]));
  /** @type {Geometria3D} */
  const geometria = {
    pegatinas, radio: 2.5 * Math.sqrt(3), camara: CAMARA_CUBO,
    // una varilla del hueco a su esquina, que solo se ve al separarlas
    separable: { distancia: 3, varillas: SITIO_ESQUINA.map((s) => ({ de: escalar(s, 0.5), hacia: escalar(s, 1 / Math.sqrt(3)), con: sitio.indexOf(s) })) },
  };
  if (formas.size > 400) formas.clear();
  const r = { geometria, sitio };
  formas.set(clave, r);
  return r;
}
/** @param {EstadoPegatinas} e @returns {Vista3D} */
export function vista3D(e) {
  const { geometria } = geometriaDe(e);
  return { geometria, colores: geometria.pegatinas.map((p) => (p.indice === null ? -1 : e[p.indice] ?? -1)) };
}
/** @param {EstadoPegatinas} e @param {Movimiento} mov @returns {ParteGiro3D[]} */
export function giro3D(e, mov) {
  const { capa, cuartos } = leerGiro(mov), { eje, capa: nivel, lado } = CAPAS[capa], v = [0, 0, 0];
  v[eje] = lado;
  const { sitio } = geometriaDe(e);
  return [{ eje: v, angulo: (-cuartos * Math.PI) / 2, pegatinas: sitio.flatMap((s, k) => (s[eje] === nivel ? [k] : [])) }];
}

/**
 * Miniatura de una pieza por sus colores en el resuelto: las esquinas, con su forma (en perspectiva, por fuera).
 * @param {number[]} colores @param {ColorPaleta[]} paleta
 */
export function miniatura(colores, paleta) {
  const k = ESQUINAS.findIndex((f) => f.every((i) => colores.includes(Math.floor(i / 9))));
  if (colores.length !== 3 || k < 0) {
    const lado = colores.length === 1 ? 1 : 0.8;
    return svgDePegatinas(colores.map((_, j) => ({ poligono: [[0, j * lado], [1, j * lado], [1, (j + 1) * lado], [0, (j + 1) * lado]] })), colores, paleta, { margen: 0.8 });
  }
  const s = SITIO_ESQUINA[k];
  // se mira desde fuera, por su diagonal y un poco por encima
  const z = [s[0] * 0.55, s[1] * 0.65, s[2] * 0.6], l = Math.hypot(...z), w = z.map((x) => x / l);
  const x = [w[2], 0, -w[0]].map((q) => q / Math.hypot(w[0], w[2])), y = [w[1] * x[2] - w[2] * x[1], w[2] * x[0] - w[0] * x[2], w[0] * x[1] - w[1] * x[0]];
  const punto = (/** @type {Vec3} */ p, /** @type {Vec3} */ q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const l1 = carasDe(UNIDADES[k], '', (c) => (s[NORMAL[c].findIndex((q) => q !== 0)] === NORMAL[c].find((q) => q !== 0) ? c : null))
    .filter((p) => punto(p.normal, w) > 0.01).sort((a, b) => punto(/** @type {Vec3} */ (a.centro), w) - punto(/** @type {Vec3} */ (b.centro), w));
  return svgDePegatinas(l1.map((p) => ({ poligono: p.puntos.map((q) => [punto(q, x), -punto(q, y)]) })), l1.map((p) => p.indice ?? -1), paleta, { margen: 0.1, grosor: 2 });
}
