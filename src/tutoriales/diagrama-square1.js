// @ts-check
// Diagramas 2D de los algoritmos del Square-1 (sesión «anclas y diagramas del Square-1»): su estado no es una lista de
// pegatinas sino dos capas de piezas de 30° (aristas) y 60° (esquinas), así que no sirve diagrama.js tal cual. Se
// calcula igual que allí, nunca a mano: se aplica el algoritmo al resuelto con el propio puzzle (su modelo de colores,
// el de la herramienta) y se mira qué pieza acaba en cada hueco. Se dibuja la capa de arriba vista desde arriba y la de
// abajo vista desde abajo, una junto a la otra (como la vista 2D de la herramienta), con la forma real de cada pieza y
// la línea del corte (/); solo van a color las piezas que se mueven (con los colores del caso que resuelve el
// algoritmo) y el resto en el gris común; flechas del hueco de origen al de destino (las de los intercambios, con dos
// puntas) y la capa del medio marcada si se voltea. Flechas, marcas y gris: los de diagrama.js.

import { COLORES_DIAGRAMA, flecha, marca } from './diagrama.js';

/** @import { Puzzle } from '../core/tipos.js' */
/**
 * @typedef {{ ini: number, piezas: number[][] }} CapaSq1
 * @typedef {{ arriba: CapaSq1, abajo: CapaSq1, medio: number }} EstadoSq1
 * @typedef {{ capa: 'arriba' | 'abajo', casilla: number, ancho: number, nombre: string }} HuecoSq1
 * @typedef {{ de: number, a: number, doble: boolean }} FlechaSq1  de / a: índices de hueco
 * @typedef {{
 *   vista: 'square1',
 *   caso: EstadoSq1,
 *   afectadas: number[],
 *   flechas: FlechaSq1[],
 *   medio: boolean,
 *   descripcion: string,
 * }} DatosSquare1
 */

const CAPAS = /** @type {const} */ (['arriba', 'abajo']);
/** Letra de cada color de la paleta del Square-1 (0 arriba, 1 abajo, 2 detrás, 3 izquierda, 4 frente, 5 derecha). */
const LETRAS = ['U', 'D', 'B', 'L', 'F', 'R'];
const ORDEN = ['U', 'D', 'F', 'B', 'R', 'L'];
const RAD = Math.PI / 180;
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const mod12 = (/** @type {number} */ k) => ((k % 12) + 12) % 12;

/** Las piezas de una capa por su casilla de inicio: casilla → colores (en el orden de esa capa). @param {CapaSq1} capa */
function porCasilla(capa) {
  /** @type {Map<number, number[]>} */
  const m = new Map();
  let k = capa.ini;
  for (const p of capa.piezas) { m.set(mod12(k), p); k += p.length - 1; }
  return m;
}
/** Una pieza, por sus colores (todas las del Square-1 son distintas). @param {number[]} p */
const clavePieza = (p) => p.slice().sort((a, b) => a - b).join(',');
/** @param {number[]} p */
const nombrePieza = (p) => p.map((c) => LETRAS[c] || '?').sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b)).join('');

/**
 * Lo que el diagrama necesita del Square-1 (una vez por puzzle).
 * @param {Puzzle<any>} p el Square-1 del registro (modelo de colores: { arriba, abajo, medio })
 */
export function crearDiagramasSquare1(p) {
  const s0 = /** @type {EstadoSq1} */ (p.estadoResuelto());
  /** @type {HuecoSq1[]} huecos del resuelto (la forma de cubo): 8 por capa */
  const huecos = [];
  for (const capa of CAPAS) for (const [casilla, pz] of porCasilla(s0[capa])) huecos.push({ capa, casilla, ancho: pz.length - 1, nombre: nombrePieza(pz) });
  /** Clave de la forma de un estado: los huecos en el mismo orden. @param {EstadoSq1} e */
  const forma = (e) => CAPAS.map((c) => [...porCasilla(e[c])].map(([k, pz]) => `${k}:${pz.length - 1}`).sort().join(' ')).join('|');
  const formaCubo = forma(s0);
  /** Pieza (clave de colores) en cada hueco. @param {EstadoSq1} e */
  const piezasEn = (e) => { const m = CAPAS.map((c) => porCasilla(e[c])); return huecos.map((h) => clavePieza(/** @type {number[]} */ (m[CAPAS.indexOf(h.capa)].get(h.casilla)))); };
  const inicial = piezasEn(s0);

  /**
   * Lo que hace el algoritmo y cómo se dibuja. null si no deja la forma de cubo (no se podría dibujar sobre los mismos
   * huecos: ningún algoritmo de los tutoriales lo hace).
   * @param {string} alg
   * @returns {DatosSquare1 | null}
   */
  function calcular(alg) {
    const movs = p.parsear(alg.trim());
    const tras = /** @type {EstadoSq1} */ (p.aplicarSecuencia(s0, movs));
    // el caso que resuelve: el algoritmo al revés aplicado al resuelto
    const caso = /** @type {EstadoSq1} */ (p.aplicarSecuencia(s0, p.invertir(movs)));
    if (forma(tras) !== formaCubo || forma(caso) !== formaCubo) return null;
    const final = piezasEn(tras);
    /** @type {Map<number, number>} hueco de origen → hueco de destino */
    const siguiente = new Map();
    huecos.forEach((_, i) => { if (final[i] !== inicial[i]) siguiente.set(inicial.indexOf(final[i]), i); });
    const afectadas = [...siguiente.values()].sort((a, b) => a - b);
    /** @type {FlechaSq1[]} */
    const flechas = [];
    for (const [de, a] of siguiente) {
      if (siguiente.get(a) === de) { if (de < a) flechas.push({ de, a, doble: true }); }
      else flechas.push({ de, a, doble: false });
    }
    const medio = tras.medio !== s0.medio;
    return { vista: 'square1', caso, afectadas, flechas, medio, descripcion: describir(siguiente, medio) };
  }

  /** @param {Map<number, number>} siguiente @param {boolean} medio */
  function describir(siguiente, medio) {
    const partes = ['Diagrama de la capa de arriba, vista desde arriba, y de la de abajo, vista desde abajo.'];
    /** @type {string[]} */
    const ciclos = [];
    const vistos = new Set();
    for (const k of [...siguiente.keys()].sort((a, b) => a - b)) {
      if (vistos.has(k)) continue;
      const c = [];
      let x = k;
      while (!vistos.has(x)) { vistos.add(x); c.push(x); x = /** @type {number} */ (siguiente.get(x)); }
      ciclos.push(c.length === 2 ? `${huecos[c[0]].nombre} ↔ ${huecos[c[1]].nombre}` : c.concat([c[0]]).map((h) => huecos[h].nombre).join(' → '));
    }
    if (ciclos.length) partes.push(`Cambian de sitio: ${ciclos.join('; ')}.`);
    if (medio) partes.push('La capa del medio se voltea.');
    return partes.join(' ');
  }

  return { p, s0, huecos, calcular };
}

/** @typedef {ReturnType<typeof crearDiagramasSquare1>} DiagramasSquare1 */

// ---------- SVG ----------
const A = 44; // apotema de la capa (como la vista 2D de la herramienta)
const R_ARISTA = A / Math.cos(15 * RAD), R_PUNTA = A * Math.SQRT2, EXT = 1.18;
const CX = [80, 240], CY = 82;
const MEDIO_Y = 170, MEDIO_ALTO = 12;

/**
 * Punto de una capa: ángulo de casilla (grados, el frente en 15°, abajo en el dibujo) y radio; la de abajo, vista desde
 * abajo (en espejo), como `renderizar` del Square-1.
 * @param {number} capa 0 arriba, 1 abajo @param {number} ang @param {number} r
 */
function pt(capa, ang, r) {
  const t = (ang - 15) * RAD;
  return [CX[capa] + Math.sin(t) * r * (capa ? -1 : 1), CY + Math.cos(t) * r];
}

/**
 * SVG del diagrama.
 * @param {DiagramasSquare1} D @param {DatosSquare1} datos
 * @param {{ paleta?: Array<{ hex: string }>, titulo?: string }} [opciones]
 */
export function svgDiagramaSquare1(D, datos, opciones = {}) {
  const paleta = opciones.paleta || D.p.paleta || [];
  const hex = (/** @type {number} */ c) => (paleta[c] ? paleta[c].hex : '#3a3a40');
  const afectado = new Set(datos.afectadas);
  const titulo = `<title>${(opciones.titulo || datos.descripcion).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] || c)}</title>`;
  const casos = CAPAS.map((c) => porCasilla(datos.caso[c]));
  /** @type {Map<number, { x: number, y: number, lado: number }>} centro de la cara de arriba (o de abajo) de cada hueco */
  const centros = new Map();
  let cuerpo = '';
  const poligono = (/** @type {number[][]} */ pts, /** @type {string} */ relleno, /** @type {string} */ datosAttr) =>
    `<polygon points="${pts.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ')}" ${relleno} stroke="#111" stroke-width="1.2" stroke-linejoin="round" ${datosAttr}/>`;
  D.huecos.forEach((h, i) => {
    const capa = h.capa === 'arriba' ? 0 : 1;
    const pz = /** @type {number[]} */ (casos[capa].get(h.casilla));
    const gris = !afectado.has(i);
    const relleno = (/** @type {number} */ c) => (gris ? `fill="${hex(-1)}" style="fill:${COLORES_DIAGRAMA.gris}" data-gris="1"` : `fill="${hex(c)}"`);
    const attr = (/** @type {number} */ peg) => `data-hueco="${i}" data-pegatina="${peg}"`;
    const t0 = h.casilla * 30;
    const c = [CX[capa], CY];
    const sc = (/** @type {number[]} */ q) => [c[0] + (q[0] - c[0]) * EXT, c[1] + (q[1] - c[1]) * EXT];
    /** @type {number[][]} */
    let cara;
    if (h.ancho === 2) {
      const p1 = pt(capa, t0, R_ARISTA), punta = pt(capa, t0 + 30, R_PUNTA), p3 = pt(capa, t0 + 60, R_ARISTA);
      cuerpo += poligono([p1, punta, sc(punta), sc(p1)], relleno(pz[1]), attr(1));
      cuerpo += poligono([punta, p3, sc(p3), sc(punta)], relleno(pz[2]), attr(2));
      cara = [c, p1, punta, p3];
    } else {
      const p1 = pt(capa, t0, R_ARISTA), p2 = pt(capa, t0 + 30, R_ARISTA);
      cuerpo += poligono([p1, p2, sc(p2), sc(p1)], relleno(pz[1]), attr(1));
      cara = [c, p1, p2];
    }
    cuerpo += poligono(cara, relleno(pz[0]), attr(0));
    // centro para las flechas: hacia fuera de la cara (lejos del centro de la capa, donde se juntan todas)
    const m = [cara.slice(1).reduce((s, q) => s + q[0], 0) / (cara.length - 1), cara.slice(1).reduce((s, q) => s + q[1], 0) / (cara.length - 1)];
    centros.set(i, { x: c[0] + (m[0] - c[0]) * 0.72, y: c[1] + (m[1] - c[1]) * 0.72, lado: A * 0.5 });
  });
  // la línea del corte (/): entre las casillas 11|0 y 5|6, en las dos capas
  for (const capa of [0, 1]) {
    const a = pt(capa, 0, R_PUNTA * EXT * 1.08), b = pt(capa, 180, R_PUNTA * EXT * 1.08);
    const linea = `x1="${r2(a[0])}" y1="${r2(a[1])}" x2="${r2(b[0])}" y2="${r2(b[1])}"`;
    cuerpo += `<g class="corte"><line ${linea} style="stroke:${COLORES_DIAGRAMA.halo}" stroke-width="4.2" stroke-linecap="round"/>`
      + `<line ${linea} style="stroke:${COLORES_DIAGRAMA.corte}" stroke-width="2" stroke-dasharray="5 3.5" stroke-linecap="round"/></g>`;
  }
  // la capa del medio, vista desde delante: la mitad izquierda fija y la derecha (la que gira con /)
  const ancho = 56, x0 = (CX[0] + CX[1]) / 2 - ancho;
  const izquierda = `fill="${hex(-1)}" style="fill:${COLORES_DIAGRAMA.gris}" data-gris="1"`;
  const derecha = datos.medio ? `fill="${hex(2)}"` : izquierda;
  cuerpo += `<rect x="${x0}" y="${MEDIO_Y}" width="${ancho}" height="${MEDIO_ALTO}" ${izquierda} stroke="#111" stroke-width="1.2" data-medio="izquierda"/>`;
  cuerpo += `<rect x="${x0 + ancho}" y="${MEDIO_Y}" width="${ancho}" height="${MEDIO_ALTO}" ${derecha} stroke="#111" stroke-width="1.2" data-medio="derecha"/>`;
  const t = 3.1;
  let extra = '';
  for (const f of datos.flechas) {
    const a = centros.get(f.de), b = centros.get(f.a);
    if (a && b) extra += flecha(a, b, f.doble, t, `data-de="${f.de}" data-a="${f.a}"${f.doble ? ' data-doble="1"' : ''}`);
  }
  if (datos.medio) {
    const c = { x: x0 + ancho * 1.5, y: MEDIO_Y + MEDIO_ALTO / 2, lado: ancho * 0.6 };
    extra += marca(c, 'volteo', t * 0.85, { x: c.x + 1, y: c.y }, 'data-medio="volteo"');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -2 328 ${MEDIO_Y + MEDIO_ALTO + 10}" class="diagrama-svg" data-vista="square1">${titulo}${cuerpo}${extra}</svg>`;
}
