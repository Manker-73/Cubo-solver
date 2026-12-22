// @ts-check
// Diagramas 2D de los algoritmos de los shape mods con colores (sesión «mantenimiento: pendientes pequeños»; hoy, el del
// Axis Cube): su estado va por piezas, no es una lista de pegatinas, así que no sirve diagrama.js tal cual. Lo que
// enseñan estos algoritmos es girar centros sobre sí mismos. Se calcula igual que allí, nunca a mano: se aplica el
// algoritmo al resuelto con el propio puzzle y se mira cuánto ha girado cada centro y si se ha movido algo más (entonces
// no hay diagrama: quedaría a medias). Se dibuja el modelo 3D del puzzle proyectado como en su vista 2D (desde delante y
// desde detrás; solo las vistas en las que se ve algún centro que gira), con esos centros a color, el resto en el gris
// común y una marca de giro sobre cada uno. (La vista se inclina hacia los centros que giran, para que se vean.) Marcas y gris: los de diagrama.js.

import { COLORES_DIAGRAMA, marca } from './diagrama.js';

/** @import { Puzzle } from '../core/tipos.js' */
/** @typedef {[number, number, number]} V3 */
/** @typedef {'horario' | 'antihorario' | 'media'} GiroCentro */
/**
 * @typedef {{
 *   vista: 'shapemod',
 *   caso: any,
 *   centros: Array<{ cara: string, giro: GiroCentro }>,
 *   descripcion: string,
 * }} DatosShapeMod
 */

/** Los centros en el orden del estado (`ct`), con la dirección en la que miran. @type {Array<{ cara: string, dir: V3 }>} */
export const CENTROS = [
  { cara: 'U', dir: [0, 1, 0] }, { cara: 'R', dir: [1, 0, 0] }, { cara: 'F', dir: [0, 0, 1] },
  { cara: 'D', dir: [0, -1, 0] }, { cara: 'L', dir: [-1, 0, 0] }, { cara: 'B', dir: [0, 0, -1] },
];
/** Hueco del primer centro en las claves de pieza de `vista3D` (8 esquinas y 12 aristas antes). */
const PRIMER_CENTRO = 20;
/** Giro de un centro según sus cuartos de vuelta en sentido horario (1–3). @type {GiroCentro[]} */
const GIROS = ['horario', 'media', 'antihorario'];
const PLASTICO = '#1b1c20';

/** @param {number[]} a @param {number[]} b */
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {number[]} a @param {number[]} b */
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {number[]} a */
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return a.map((x) => x / l); };
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/**
 * Lo que hace el algoritmo, o null si no se puede dibujar (mueve o gira alguna pieza que no es un centro, o nada).
 * @param {Puzzle<any>} p un shape mod con colores @param {string} alg @param {{ inicio?: 'caso' | 'resuelto' }} [opciones]
 * @returns {DatosShapeMod | null}
 */
export function calcularShapeMod(p, alg, opciones = {}) {
  const s0 = p.estadoResuelto();
  const movs = p.parsear(alg.trim());
  const e = p.aplicarSecuencia(s0, movs);
  if (['cp', 'co', 'ep', 'eo'].some((k) => e[k].join() !== s0[k].join())) return null;
  const centros = CENTROS.flatMap(({ cara }, i) => {
    const cuartos = (((e.ct[i] - s0.ct[i]) % 4) + 4) % 4;
    return cuartos ? [{ cara, giro: GIROS[cuartos - 1] }] : [];
  });
  if (!centros.length) return null;
  // antes de aplicarlo: el resuelto, o el caso que resuelve el algoritmo (como el reproductor)
  const caso = opciones.inicio === 'resuelto' ? s0 : p.aplicarSecuencia(s0, movs.slice().reverse().map((m) => p.invertirMovimiento(m)));
  const sentido = { horario: 'un cuarto de vuelta en sentido horario', antihorario: 'un cuarto de vuelta en sentido antihorario', media: 'media vuelta' };
  return { vista: 'shapemod', caso, centros, descripcion: `Diagrama del puzzle. Giran sobre sí mismos los centros: ${centros.map((c) => `${c.cara} (${sentido[c.giro]})`).join(', ')}. Nada más cambia.` };
}

/**
 * SVG del diagrama.
 * @param {Puzzle<any>} p @param {DatosShapeMod} datos @param {{ paleta?: Array<{ hex: string }> }} [opciones]
 */
export function svgShapeMod(p, datos, opciones = {}) {
  const paleta = opciones.paleta || p.paleta || [];
  const v = /** @type {any} */ (p).vista3D(datos.caso);
  const { pegatinas, radio, camara } = v.geometria;
  /** hueco → centro que gira @type {Map<string, { cara: string, giro: GiroCentro, dir: V3 }>} */
  const giran = new Map(datos.centros.map((c) => { const i = CENTROS.findIndex((x) => x.cara === c.cara); return [String(PRIMER_CENTRO + i), { ...c, dir: CENTROS[i].dir }]; }));
  // cada centro, en la vista desde la que se ve de frente
  const vistas = [camara.desde, camara.desde.map((/** @type {number} */ x) => -x)]
    .map((desde) => ({ z: unit(desde), centros: [...giran].filter(([, c]) => punto(c.dir, desde) > 0) }))
    .filter((x) => x.centros.length)
    // el puzzle se inclina un poco hacia los centros que giran: de lado apenas se verían bajo su marca
    .map(({ z, centros }) => ({ centros, z: unit(z.map((x, k) => x + 0.9 * (centros.reduce((a, [, c]) => a + c.dir[k], 0) / centros.length))) }));
  const lado = 2 * radio, hueco = 0.4, t = 0.08;
  let cuerpo = '';
  vistas.forEach(({ z, centros }, iv) => {
    const x = unit(cruz(camara.arriba, z)), y = cruz(z, x), dx = iv * (lado + hueco);
    const plano = (/** @type {number[]} */ q) => [punto(q, x) + dx, -punto(q, y)];
    // de atrás hacia delante, solo las caras que miran hacia aquí (como la vista 2D del puzzle)
    const caras = pegatinas.map((/** @type {any} */ q, /** @type {number} */ k) => ({ q, color: v.colores[k], prof: punto(q.centro, z) }))
      .filter((/** @type {any} */ c) => punto(c.q.normal, z) > 1e-6)
      .sort((/** @type {any} */ a, /** @type {any} */ b) => a.prof - b.prof);
    for (const { q, color } of caras) {
      const pts = q.puntos.map((/** @type {number[]} */ w) => plano(w).map(r2).join(',')).join(' ');
      const relleno = q.sinPegatina ? `fill="${PLASTICO}"`
        : giran.has(q.pieza) ? `fill="${(paleta[color] || {}).hex || '#3a3a40'}" data-centro="${/** @type {any} */ (giran.get(q.pieza)).cara}"`
          : `style="fill:${COLORES_DIAGRAMA.gris}" data-gris="1"`;
      cuerpo += `<polygon points="${pts}" ${relleno} stroke="#111" stroke-width="0.03" stroke-linejoin="round"/>`;
    }
    for (const [pieza, c] of centros) {
      // la marca, donde el eje del centro sale de la pieza: el punto medio de sus pegatinas que se ven
      const vs = caras.filter((/** @type {any} */ f) => f.q.pieza === pieza && !f.q.sinPegatina).flatMap((/** @type {any} */ f) => f.q.puntos.map(plano));
      const xs = vs.map((/** @type {number[]} */ w) => w[0]), ys = vs.map((/** @type {number[]} */ w) => w[1]);
      const ancho = Math.max(...xs) - Math.min(...xs), alto = Math.max(...ys) - Math.min(...ys);
      cuerpo += marca({ x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, lado: Math.min(ancho, alto) }, c.giro, t, null, `data-centro="${c.cara}" data-giro="${c.giro}"`);
    }
  });
  const total = vistas.length * lado + (vistas.length - 1) * hueco, m = 0.08;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r2(-radio - m)} ${r2(-radio - m)} ${r2(total + 2 * m)} ${r2(lado + 2 * m)}" class="diagrama-svg" data-vista="shapemod"><title>${datos.descripcion}</title>${cuerpo}</svg>`;
}
