// @ts-check
// Diagramas 2D de lo que hace un algoritmo (sesión «diagramas de los algoritmos»): calculados, nunca dibujados a mano.
// Se aplica el algoritmo a la identidad (cada pegatina, su número) y se sacan los ciclos de piezas y los giros en su
// sitio; se dibujan sobre la vista 2D natural del puzzle:
// - cenital (cubos y Megaminx, si todas las piezas que cambian están en la capa de arriba): la cara U y la fila de
//   pegatinas de cada lado que pertenece a esa capa, desplegada alrededor (como los diagramas de OLL/PLL);
// - desplegada: la red del propio puzzle (`renderizar`, con los bloques de los bandaged unidos como en la herramienta).
// Solo van a color las piezas que mueve o gira el algoritmo; el resto, en gris (--color-diagrama-gris). Flechas del
// sitio de origen al de destino (las dobles, intercambios) y marcas de giro (horario / antihorario, visto desde fuera
// de la pieza; volteo en las de dos pegatinas). Solo puzzles cuyo estado es una lista de pegatinas (el Square-1, en
// diagrama-square1.js).
//
// Los colores que se dibujan son los del caso que resuelve el algoritmo (o los del resuelto si `inicio` es
// 'resuelto'), como el reproductor: la pieza que se ve en el origen de una flecha es la que el algoritmo lleva al destino.

/** @import { Puzzle } from '../core/tipos.js' */

/** Letras de las caras por color del resuelto (como tests/tutoriales-efecto.mjs). */
const CARAS = {
  cubo: ['U', 'R', 'F', 'D', 'L', 'B'],
  pyraminx: ['F', 'L', 'R', 'D'],
  megaminx: ['U', 'F', 'R', 'BR', 'BL', 'L', 'D', 'DR', 'DBR', 'B', 'DBL', 'DL'],
  fto: ['U', 'F', 'R', 'L', 'B', 'D', 'BR', 'BL'],
};
/** Pegatinas de cada tipo de pieza del FTO (`diagrama` de un algoritmo: solo ese tipo a color). */
const PEGATINAS_TIPO = { 'triángulos': 1, aristas: 2, esquinas: 4 };
/** Orden de las letras en el nombre de una pieza (UFR, UF, DB…). */
const ORDEN_LETRAS = ['U', 'D', 'F', 'B', 'R', 'L', 'BR', 'BL', 'DR', 'DBR', 'DBL', 'DL'];
/** Las 24 formas de sujetar un cubo (si el algoritmo gira el cubo entero, se vuelve a sujetar como al principio). */
const ROTACIONES = ['', 'y', 'y2', "y'", 'x', "x'", 'x2', 'z', "z'", 'z2', 'x y', 'x y2', "x y'", "x' y", "x' y2", "x' y'", 'z y', 'z y2', "z y'", "z' y", "z' y2", "z' y'", 'x2 y', "x2 y'"];
/** Puzzles con vista cenital cuando el algoritmo solo toca la capa de arriba. */
const CENITAL = /^(\d+x\d+|megaminx)$/;
/** Color provisional de las pegatinas grises al pedir la red al puzzle (se cambia por la variable del tema). */
const GRIS_PROVISIONAL = '#010203';
/** Colores del diagrama: variables del @theme (src/app/tailwind.css), iguales en los dos temas. */
export const COLORES_DIAGRAMA = {
  gris: 'var(--color-diagrama-gris)',
  flecha: 'var(--color-diagrama-flecha)',
  halo: 'var(--color-diagrama-halo)',
  /** la línea del corte (/) del Square-1 (diagrama-square1.js) */
  corte: 'var(--color-diagrama-corte)',
};

/** @typedef {[number, number, number]} V3 */
/** @param {V3} a @param {V3} b */
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {V3} a @param {V3} b @returns {V3} */
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {V3} a @param {V3} b @returns {V3} */
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** @param {V3} a @param {number} k @returns {V3} */
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** @param {V3} a @param {V3} b @returns {V3} */
const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** @param {V3} a @returns {V3} */
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** Gira v alrededor del eje unitario k un ángulo t (Rodrigues). @param {V3} v @param {V3} k @param {number} t @returns {V3} */
const rotar = (v, k, t) => {
  const c = Math.cos(t), s = Math.sin(t);
  return suma(suma(por(v, c), por(cruz(k, v), s)), por(k, punto(k, v) * (1 - c)));
};
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/**
 * @typedef {{ pegatinas: number[], nombre: string | null, tipo: number }} PiezaDiagrama
 * @typedef {{ de: number, a: number, doble: boolean }} FlechaDiagrama  de / a: índices de pieza
 * @typedef {{ pieza: number, giro: 'horario' | 'antihorario' | 'volteo' | 'media' }} MarcaDiagrama
 * @typedef {{
 *   vista: 'cenital' | 'red',
 *   colores: number[],
 *   afectadas: number[],
 *   ciclos: number[][],
 *   flechas: FlechaDiagrama[],
 *   marcas: MarcaDiagrama[],
 *   descripcion: string,
 * }} DatosDiagrama
 */

/**
 * Lo que el diagrama necesita de un puzzle (se calcula una vez por puzzle: geometría 3D, piezas, nombres).
 * @param {Puzzle<any>} p
 */
export function crearDiagramas(p) {
  const s0 = /** @type {number[]} */ (p.estadoResuelto());
  if (!Array.isArray(s0) || !p.vista3D) return null;
  const n = s0.length;
  const ident = Array.from({ length: n }, (_, i) => i);
  const caras = p.id === 'pyraminx' ? CARAS.pyraminx : p.id === 'megaminx' ? CARAS.megaminx : p.id === 'fto' ? CARAS.fto : CARAS.cubo;
  const esCubo = /^\d+x\d+$/.test(p.id);
  /** @type {Array<{ centro: V3, normal: V3, puntos: V3[] } | null>} */
  const geo = Array(n).fill(null);
  /** @type {Map<string, number[]>} */
  const porPieza = new Map();
  /** @type {number[][]} centros 3D de cada índice (el Clover tiene varias mallas por pegatina) */
  const sumas = Array.from({ length: n }, () => [0, 0, 0, 0]);
  for (const q of p.vista3D(s0).geometria.pegatinas) {
    if (q.indice == null || q.indice < 0 || s0[q.indice] < 0 || !q.centro) continue;
    const i = q.indice;
    const s = sumas[i];
    s[0] += q.centro[0]; s[1] += q.centro[1]; s[2] += q.centro[2]; s[3]++;
    if (!geo[i]) geo[i] = { centro: /** @type {V3} */ ([0, 0, 0]), normal: /** @type {V3} */ (q.normal.slice(0, 3)), puntos: q.puntos.map((/** @type {number[]} */ v) => /** @type {V3} */ (v.slice(0, 3))) };
    const k = String(q.pieza);
    if (!porPieza.has(k)) porPieza.set(k, []);
    const l = /** @type {number[]} */ (porPieza.get(k));
    if (!l.includes(i)) l.push(i);
  }
  geo.forEach((g, i) => { if (g) g.centro = /** @type {V3} */ (sumas[i].slice(0, 3).map((x) => x / sumas[i][3])); });
  /** @type {PiezaDiagrama[]} */
  const piezas = [...porPieza.values()].map((pegatinas) => {
    const letras = pegatinas.map((i) => caras[s0[i]]).sort((a, b) => ORDEN_LETRAS.indexOf(a) - ORDEN_LETRAS.indexOf(b));
    return { pegatinas, nombre: p.id === 'megaminx' || p.id === 'fto' ? letras.join('·') : letras.join(''), tipo: pegatinas.length };
  });
  // nombres solo si no se repiten (en los cubos grandes hay varias «UF»: se describe por número)
  const repetidos = new Set(piezas.map((x) => x.nombre).filter((x, k, l) => l.indexOf(x) !== k));
  // (en el FTO, aristas y esquinas tienen nombre; los triángulos, tres por cara, no)
  if (p.id === 'clover' || repetidos.size) for (const x of piezas) if (p.id !== 'fto' || x.tipo === 1) x.nombre = null;
  const piezaDe = new Int32Array(n).fill(-1);
  piezas.forEach((x, k) => { for (const i of x.pegatinas) piezaDe[i] = k; });
  /** @param {number} c */
  const normalDeColor = (c) => unit(/** @type {V3} */ ([0, 1, 2].map((k) => ident.filter((i) => s0[i] === c && geo[i]).reduce((a, i) => a + /** @type {any} */ (geo[i]).normal[k], 0))));
  const arriba = normalDeColor(0);
  const frente = (() => { const f = normalDeColor(p.id === 'megaminx' || p.id === 'fto' ? 1 : 2); return unit(resta(f, por(arriba, punto(f, arriba)))); })();
  const derecha = cruz(arriba, frente);
  /** Pegatinas en la cara de arriba (posición). */
  const enArriba = ident.map((i) => !!geo[i] && punto(/** @type {any} */ (geo[i]).normal, arriba) > 0.99);
  /** Pegatina que representa a cada pieza (la más cercana a «arriba»; en empate, a «delante»). */
  const representante = piezas.map((x) => x.pegatinas.slice().sort((a, b) => {
    const ga = /** @type {any} */ (geo[a]), gb = /** @type {any} */ (geo[b]);
    return (punto(gb.normal, arriba) - punto(ga.normal, arriba)) * 4 + (punto(gb.normal, frente) - punto(ga.normal, frente)) || a - b;
  })[0]);

  /**
   * Permutación del algoritmo: r[i] = pegatina que acaba en la posición i (aplicado a la identidad); si gira el cubo
   * entero, vuelto a sujetar como al principio (la rotación que deja menos pegatinas de otro color).
   * @param {string} alg
   */
  function permutacion(alg) {
    const movs = p.parsear(alg.trim());
    const r = /** @type {number[]} */ (p.aplicarSecuencia(ident.slice(), movs));
    if (!esCubo || !movs.some((m) => /^[xyz]/.test(m))) return r;
    let mejor = r, menos = Infinity;
    for (const rot of ROTACIONES) {
      const e = rot ? /** @type {number[]} */ (p.aplicarSecuencia(r.slice(), p.parsear(rot))) : r;
      const d = e.reduce((a, x, i) => a + (s0[x] !== s0[i] ? 1 : 0), 0);
      if (d < menos) { menos = d; mejor = e; }
    }
    return mejor;
  }

  /**
   * Sentido del giro de una pieza que se queda en su sitio, visto desde fuera de ella: la pegatina r[q] pasa a q.
   * @param {number} k pieza @param {number[]} r
   * @returns {'horario' | 'antihorario' | 'volteo' | 'media'}
   */
  function sentido(k, r) {
    const pz = piezas[k];
    if (pz.tipo === 2) return 'volteo';
    // media vuelta (la arista del Floppy: arriba y abajo se cambian y la del lado se queda): también es un volteo
    const de = (/** @type {number | undefined} */ i) => pz.pegatinas.find((j) => i != null && s0[j] === s0[r[i]]);
    if (pz.pegatinas.every((i) => de(de(i)) === i)) return p.id === 'fto' ? 'media' : 'volteo'; // (FTO: una esquina girada media vuelta)
    const eje = unit(pz.pegatinas.reduce((a, i) => suma(a, /** @type {any} */ (geo[i]).centro), /** @type {V3} */ ([0, 0, 0])));
    // la pegatina de la pieza que tenía el color que ahora tiene q (la misma que r[q] si la pieza no se mueve; si llega
    // otra igual, la que se ve igual)
    const q = pz.pegatinas.find((i) => s0[r[i]] !== s0[i]);
    if (q == null) return 'volteo';
    const o = pz.pegatinas.find((i) => s0[i] === s0[r[q]]);
    if (o == null) return 'volteo';
    const s = punto(cruz(/** @type {any} */ (geo[o]).centro, /** @type {any} */ (geo[q]).centro), eje);
    return s > 0 ? 'antihorario' : 'horario';
  }

  /**
   * Lo que hace el algoritmo y cómo se dibuja.
   * @param {string} alg
   * @param {{ base?: number[], inicio?: 'caso' | 'resuelto', forzarRed?: boolean, solo?: 'aristas' | 'esquinas' | 'triángulos' }} [opciones] solo: a color, solo
   *   ese tipo de pieza (FTO: lo que importa en esa etapa); base: colores antes del
   *   caso (el resuelto con la `vista` del tutorial); forzarRed: la red aunque solo toque la capa de arriba (bandaged)
   * @returns {DatosDiagrama}
   */
  function calcular(alg, opciones = {}) {
    const base = opciones.base || s0;
    const r = permutacion(alg);
    // piezas que cambian: alguna pegatina con otro color (lo que se ve; dos centros iguales que se cambian no cuentan)
    // (los triángulos del FTO, todos los que se mueven: dos de los tres del ciclo son iguales)
    const cambia = (/** @type {number} */ i) => (opciones.solo === 'triángulos' ? r[i] !== i : s0[r[i]] !== s0[i]);
    const afectadas = piezas.map((x, k) => (x.pegatinas.some(cambia) ? k : -1))
      .filter((k) => k >= 0 && (!opciones.solo || piezas[k].tipo === PEGATINAS_TIPO[opciones.solo]));
    /** @type {Map<number, number>} origen → destino */
    const siguiente = new Map();
    /** @type {MarcaDiagrama[]} */
    const marcas = [];
    const esAfectada = new Set(afectadas);
    /** @type {number[]} destinos que reciben una pieza de un sitio que no cambia (otro centro del mismo color) */
    const sinOrigen = [];
    for (const k of afectadas) {
      const de = piezaDe[r[piezas[k].pegatinas[0]]];
      // en su sitio, o una igual (dos aristas iguales de un cubo grande que se cambian: se ve la arista volteada)
      const mismos = piezas[k].pegatinas.map((i) => s0[r[i]]).sort((x, y) => x - y).join() === piezas[k].pegatinas.map((i) => s0[i]).sort((x, y) => x - y).join();
      if (de === k || (mismos && opciones.solo !== 'triángulos')) marcas.push({ pieza: k, giro: sentido(k, r) });
      else if (esAfectada.has(de)) siguiente.set(de, k);
      else sinOrigen.push(k);
    }
    // ...y las piezas que se van a uno de esos sitios: se emparejan por sus colores (se ven iguales)
    if (sinOrigen.length) {
      const colores = (/** @type {number} */ k) => piezas[k].pegatinas.map((i) => s0[i]).sort((a, b) => a - b).join();
      const llegan = (/** @type {number} */ k) => piezas[k].pegatinas.map((i) => s0[r[i]]).sort((a, b) => a - b).join();
      const libres = afectadas.filter((k) => !siguiente.has(k) && !marcas.some((m) => m.pieza === k));
      // (las que se cambian por otra igual ya tienen su marca: no son origen de nada que se vea)
      // (Time Machine: del revés, para que las flechas de varios sectores seguidos queden paralelas y no una sobre otra)
      if (p.id === 'time-machine') libres.reverse();
      for (const k of sinOrigen) {
        const j = libres.findIndex((y) => colores(y) === llegan(k));
        if (j >= 0) siguiente.set(libres.splice(j, 1)[0], k);
      }
    }
    /** @type {number[][]} */
    const ciclos = [];
    const vistos = new Set();
    for (const k of afectadas) {
      if (vistos.has(k) || !siguiente.has(k)) continue;
      const c = [];
      let x = k;
      while (!vistos.has(x) && siguiente.has(x)) { vistos.add(x); c.push(x); x = /** @type {number} */ (siguiente.get(x)); }
      if (c.length) ciclos.push(c);
    }
    /** @type {FlechaDiagrama[]} */
    const flechas = [];
    // una flecha por pieza que cambia de sitio; los intercambios, una sola con dos puntas
    for (const [de, a] of siguiente) {
      if (siguiente.get(a) === de) { if (de < a) flechas.push({ de, a, doble: true }); }
      else flechas.push({ de, a, doble: false });
    }
    // colores del caso: tras el algoritmo, la posición i tiene lo que había en r[i] → caso[r[i]] = base[i]
    const colores = base.slice();
    if (opciones.inicio !== 'resuelto') for (let i = 0; i < n; i++) colores[r[i]] = base[i];
    const cenital = !opciones.forzarRed && CENITAL.test(p.id) && afectadas.length > 0
      && afectadas.every((k) => piezas[k].pegatinas.some((i) => enArriba[i]));
    return { vista: cenital ? 'cenital' : 'red', colores, afectadas, ciclos, flechas, marcas, descripcion: describir(cenital, ciclos, siguiente, marcas) };
  }

  /**
   * @param {boolean} cenital @param {number[][]} ciclos @param {Map<number, number>} siguiente @param {MarcaDiagrama[]} marcas
   */
  function describir(cenital, ciclos, siguiente, marcas) {
    const partes = [cenital ? 'Diagrama de la capa de arriba, vista desde arriba.' : 'Diagrama del puzzle desplegado.'];
    const nombre = (/** @type {number} */ k) => piezas[k].nombre;
    if (ciclos.length) {
      if (ciclos.every((c) => c.every((k) => nombre(k)))) {
        partes.push(`Cambian de sitio: ${ciclos.map((c) => (c.length === 2 && siguiente.get(c[1]) === c[0] ? `${nombre(c[0])} ↔ ${nombre(c[1])}` : c.concat(siguiente.get(c[c.length - 1]) === c[0] ? [c[0]] : []).map(nombre).join(' → '))).join('; ')}.`);
      } else {
        const total = ciclos.reduce((a, c) => a + c.length, 0);
        partes.push(`Cambian de sitio ${total} piezas (${ciclos.map((c) => (c.length === 2 ? 'un intercambio' : `un ciclo de ${c.length}`)).join(', ')}).`);
      }
    }
    if (marcas.length) {
      const sentidos = { horario: 'en sentido horario', antihorario: 'en sentido antihorario', volteo: 'volteada', media: 'media vuelta' };
      if (marcas.every((m) => nombre(m.pieza))) partes.push(`Giran en su sitio: ${marcas.map((m) => `${nombre(m.pieza)} (${sentidos[m.giro]})`).join(', ')}.`);
      else partes.push(`Giran en su sitio ${marcas.length} ${marcas.length === 1 ? 'pieza' : 'piezas'} (${marcas.map((m) => sentidos[m.giro]).join(', ')}).`);
    }
    return partes.join(' ');
  }

  // ---------- Vista cenital ----------
  /** Polígonos 2D de la vista cenital (cara U y la fila de cada lado de las piezas de arriba), por pegatina. */
  const cenital = (() => {
    if (!CENITAL.test(p.id)) return null;
    const alturaU = punto(/** @type {any} */ (geo[ident.find((i) => enArriba[i]) ?? 0]).centro, arriba);
    const deArriba = new Set(piezas.filter((x) => x.pegatinas.some((i) => enArriba[i])).flatMap((x) => x.pegatinas));
    /** @type {Map<number, number[][]>} */
    const poligonos = new Map();
    const plano = (/** @type {V3} */ v) => [punto(v, derecha), punto(v, frente)];
    for (const i of deArriba) {
      const g = /** @type {{ centro: V3, normal: V3, puntos: V3[] }} */ (geo[i]);
      if (enArriba[i]) { poligonos.set(i, g.puntos.map(plano)); continue; }
      // se despliega alrededor de la arista que comparte su cara con la de arriba y se estrecha a la mitad
      const nrm = g.normal, c = punto(nrm, arriba), d = punto(g.centro, nrm);
      const beta = (d - alturaU * c) / (1 - c * c), alfa = alturaU - beta * c;
      const p0 = suma(por(arriba, alfa), por(nrm, beta));
      const eje = unit(cruz(nrm, arriba)), ang = Math.acos(Math.max(-1, Math.min(1, c)));
      const fuera = unit(resta(nrm, por(arriba, c)));
      poligonos.set(i, g.puntos.map((v) => {
        const q = suma(p0, rotar(resta(v, p0), eje, ang));
        const t = punto(resta(q, p0), fuera);
        return plano(resta(q, por(fuera, t * 0.45)));
      }));
    }
    return poligonos;
  })();

  return { p, s0, piezas, piezaDe, representante, geo, arriba, frente, enArriba, permutacion, calcular, cenital };
}

/** @typedef {NonNullable<ReturnType<typeof crearDiagramas>>} Diagramas */

// ---------- SVG ----------
/** Centros 2D de las pegatinas de un SVG de `renderizar` (polígonos y caminos con data-i). @param {string} svg */
export function centrosDeSvg(svg) {
  /** @type {Map<number, { x: number, y: number, lado: number }>} */
  const centros = new Map();
  for (const m of svg.matchAll(/<(polygon|path)\b[^>]*>/g)) {
    const tag = m[0];
    const di = /data-i="(\d+)"/.exec(tag);
    if (!di) continue;
    /** @type {number[][]} */
    let pts = [];
    const pa = /\spoints="([^"]*)"/.exec(tag);
    if (pa) pts = pa[1].trim().split(/\s+/).map((x) => x.split(',').map(Number));
    else {
      const d = /\sd="([^"]*)"/.exec(tag);
      if (!d) continue;
      const toks = d[1].match(/[A-Za-z]|-?[\d.]+(?:e-?\d+)?/g) || [];
      let cmd = '';
      for (let k = 0; k < toks.length;) {
        if (/[A-Za-z]/.test(toks[k])) { cmd = toks[k++].toUpperCase(); continue; }
        const nums = cmd === 'A' ? 7 : 2;
        const v = toks.slice(k, k + nums).map(Number);
        k += nums;
        pts.push(v.slice(-2));
      }
    }
    if (!pts.length) continue;
    const x = pts.reduce((a, v) => a + v[0], 0) / pts.length, y = pts.reduce((a, v) => a + v[1], 0) / pts.length;
    const xs = pts.map((v) => v[0]), ys = pts.map((v) => v[1]);
    centros.set(Number(di[1]), { x, y, lado: Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) });
  }
  return centros;
}

/**
 * Flecha (con su halo) de a hacia b; dos puntas si es un intercambio; curva un poco si no lo es (en un ciclo, las de
 * ida y vuelta no se tapan).
 * @param {{ x: number, y: number }} a @param {{ x: number, y: number }} b @param {boolean} doble @param {number} t grosor @param {string} datos
 */
export function flecha(a, b, doble, t, datos) {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
  const ux = dx / l, uy = dy / l;
  const recorte = Math.min(t * 2.2, l * 0.2);
  const x0 = a.x + ux * recorte, y0 = a.y + uy * recorte, x1 = b.x - ux * recorte, y1 = b.y - uy * recorte;
  const curva = doble ? 0 : l * 0.12;
  const cx = (x0 + x1) / 2 - uy * curva, cy = (y0 + y1) / 2 + ux * curva;
  const cabeza = t * 3.2;
  /** @param {number} px @param {number} py @param {number} qx @param {number} qy (punta en p, viniendo de q) */
  const punta = (px, py, qx, qy) => {
    const vx = px - qx, vy = py - qy, lv = Math.hypot(vx, vy) || 1, wx = vx / lv, wy = vy / lv;
    return `M${r2(px)},${r2(py)} L${r2(px - wx * cabeza - wy * cabeza * 0.6)},${r2(py - wy * cabeza + wx * cabeza * 0.6)} L${r2(px - wx * cabeza + wy * cabeza * 0.6)},${r2(py - wy * cabeza - wx * cabeza * 0.6)} Z`;
  };
  // la línea acaba en la base de la punta (si no, asoma por delante)
  const fin = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ qx, /** @type {number} */ qy) => {
    const vx = px - qx, vy = py - qy, lv = Math.hypot(vx, vy) || 1;
    return [px - vx / lv * cabeza * 0.8, py - vy / lv * cabeza * 0.8];
  };
  const [ex, ey] = fin(x1, y1, cx, cy);
  const [sx, sy] = doble ? fin(x0, y0, cx, cy) : [x0, y0];
  const linea = `M${r2(sx)},${r2(sy)} Q${r2(cx)},${r2(cy)} ${r2(ex)},${r2(ey)}`;
  const puntas = punta(x1, y1, cx, cy) + (doble ? ' ' + punta(x0, y0, cx, cy) : '');
  return `<g class="flecha" ${datos}>`
    + `<path d="${linea}" fill="none" style="stroke:${COLORES_DIAGRAMA.halo}" stroke-width="${r2(t * 2.6)}" stroke-linecap="round"/>`
    + `<path d="${puntas}" style="fill:${COLORES_DIAGRAMA.halo};stroke:${COLORES_DIAGRAMA.halo}" stroke-width="${r2(t * 1.6)}" stroke-linejoin="round"/>`
    + `<path d="${linea}" fill="none" style="stroke:${COLORES_DIAGRAMA.flecha}" stroke-width="${r2(t)}" stroke-linecap="round"/>`
    + `<path d="${puntas}" style="fill:${COLORES_DIAGRAMA.flecha}"/></g>`;
}

/**
 * Marca de giro sobre una pegatina: arco con punta (horario / antihorario en pantalla) o doble flecha (volteo, hacia la
 * otra pegatina de la pieza). Media vuelta (centros: da igual el sentido): dos arcos que se persiguen.
 * @param {{ x: number, y: number, lado: number }} c @param {'horario' | 'antihorario' | 'volteo' | 'media'} giro @param {number} t
 * @param {{ x: number, y: number } | null} hacia @param {string} datos
 */
export function marca(c, giro, t, hacia, datos) {
  const rr = Math.max(c.lado * 0.28, t * 2.5);
  const trazo = (/** @type {string} */ d, /** @type {string} */ puntas) => `<g class="marca" ${datos}>`
    + `<path d="${d}" fill="none" style="stroke:${COLORES_DIAGRAMA.halo}" stroke-width="${r2(t * 2.6)}" stroke-linecap="round"/>`
    + `<path d="${puntas}" style="fill:${COLORES_DIAGRAMA.halo};stroke:${COLORES_DIAGRAMA.halo}" stroke-width="${r2(t * 1.6)}" stroke-linejoin="round"/>`
    + `<path d="${d}" fill="none" style="stroke:${COLORES_DIAGRAMA.flecha}" stroke-width="${r2(t)}" stroke-linecap="round"/>`
    + `<path d="${puntas}" style="fill:${COLORES_DIAGRAMA.flecha}"/></g>`;
  const cab = t * 2.6;
  /** punta en (px,py) apuntando en (wx,wy) */
  const punta = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ wx, /** @type {number} */ wy) =>
    `M${r2(px + wx * cab * 0.5)},${r2(py + wy * cab * 0.5)} L${r2(px - wx * cab * 0.7 - wy * cab * 0.6)},${r2(py - wy * cab * 0.7 + wx * cab * 0.6)} L${r2(px - wx * cab * 0.7 + wy * cab * 0.6)},${r2(py - wy * cab * 0.7 - wx * cab * 0.6)} Z`;
  if (giro === 'volteo') {
    let wx = 0, wy = 1;
    if (hacia) { const l = Math.hypot(hacia.x - c.x, hacia.y - c.y) || 1; wx = (hacia.x - c.x) / l; wy = (hacia.y - c.y) / l; }
    const a = [c.x - wx * rr, c.y - wy * rr], b = [c.x + wx * rr, c.y + wy * rr];
    return trazo(`M${r2(a[0] + wx * cab * 0.6)},${r2(a[1] + wy * cab * 0.6)} L${r2(b[0] - wx * cab * 0.6)},${r2(b[1] - wy * cab * 0.6)}`, `${punta(b[0], b[1], wx, wy)} ${punta(a[0], a[1], -wx, -wy)}`);
  }
  if (giro === 'media') {
    const arcos = [0, Math.PI].map((a) => {
      const a0 = a - Math.PI * 0.38, a1 = a + Math.PI * 0.38;
      const p = [a0, a1].map((x) => [c.x + rr * Math.cos(x), c.y + rr * Math.sin(x)]);
      return { d: `M${r2(p[0][0])},${r2(p[0][1])} A${r2(rr)},${r2(rr)} 0 0 1 ${r2(p[1][0])},${r2(p[1][1])}`, punta: punta(p[1][0], p[1][1], -Math.sin(a1), Math.cos(a1)) };
    });
    return trazo(arcos.map((x) => x.d).join(' '), arcos.map((x) => x.punta).join(' '));
  }
  // arco de 270°: en pantalla (y hacia abajo), horario = ángulo creciente
  const s = giro === 'horario' ? 1 : -1;
  const a0 = -Math.PI / 2 - s * Math.PI * 0.6, a1 = a0 + s * Math.PI * 1.45;
  const p0 = [c.x + rr * Math.cos(a0), c.y + rr * Math.sin(a0)], p1 = [c.x + rr * Math.cos(a1), c.y + rr * Math.sin(a1)];
  const d = `M${r2(p0[0])},${r2(p0[1])} A${r2(rr)},${r2(rr)} 0 1 ${s > 0 ? 1 : 0} ${r2(p1[0])},${r2(p1[1])}`;
  const tx = -Math.sin(a1) * s, ty = Math.cos(a1) * s; // tangente en el final, en el sentido del giro
  return trazo(d, punta(p1[0], p1[1], tx, ty));
}

/**
 * SVG del diagrama.
 * @param {Diagramas} D
 * @param {DatosDiagrama} datos
 * @param {{ paleta?: Array<{ hex: string }>, dibujo?: Puzzle<any>, giro?: number, titulo?: string }} [opciones]
 *   dibujo: el puzzle que dibuja la red (el de los bloques en los bandaged); giro: vueltas de la vista cenital (90° en
 *   los cubos, 72° en el Megaminx)
 */
export function svgDiagrama(D, datos, opciones = {}) {
  const paleta = opciones.paleta || D.p.paleta || [];
  const colorAfectado = new Set(datos.afectadas.flatMap((k) => D.piezas[k].pegatinas));
  const titulo = `<title>${(opciones.titulo || datos.descripcion).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] || c)}</title>`;
  /** @type {Map<number, { x: number, y: number, lado: number }>} */
  let centros;
  let svg;
  if (datos.vista === 'cenital' && D.cenital) {
    const pol = D.cenital;
    const todos = [...pol.values()].flat();
    const xs = todos.map((v) => v[0]), ys = todos.map((v) => v[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const m = Math.max(x1 - x0, y1 - y0) * 0.06;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, lado = Math.max(x1 - x0, y1 - y0) + 2 * m;
    const trazo = lado * 0.008;
    const angulo = (opciones.giro || 0) * (D.p.id === 'megaminx' ? 72 : 90);
    centros = new Map();
    let cuerpo = '';
    for (const [i, poly] of pol) {
      const pts = poly.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ');
      const gris = !colorAfectado.has(i);
      const c = datos.colores[i];
      const fill = gris ? `fill="${GRIS_PROVISIONAL}" style="fill:${COLORES_DIAGRAMA.gris}" data-gris="1"` : `fill="${c >= 0 && paleta[c] ? paleta[c].hex : '#3a3a40'}"`;
      cuerpo += `<polygon points="${pts}" ${fill} stroke="#111" stroke-width="${r2(trazo)}" stroke-linejoin="round" data-i="${i}"/>`;
      const px = poly.reduce((a, v) => a + v[0], 0) / poly.length, py = poly.reduce((a, v) => a + v[1], 0) / poly.length;
      // centros ya girados (las flechas y marcas se dibujan fuera del grupo girado: sus puntas no giran raras)
      const t = angulo * Math.PI / 180, ddx = px - cx, ddy = py - cy;
      centros.set(i, { x: cx + ddx * Math.cos(t) - ddy * Math.sin(t), y: cy + ddx * Math.sin(t) + ddy * Math.cos(t), lado: Math.min(Math.max(...poly.map((v) => v[0])) - Math.min(...poly.map((v) => v[0])), Math.max(...poly.map((v) => v[1])) - Math.min(...poly.map((v) => v[1]))) });
    }
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r2(cx - lado / 2)} ${r2(cy - lado / 2)} ${r2(lado)} ${r2(lado)}" class="diagrama-svg" data-vista="cenital">${titulo}<g transform="rotate(${angulo} ${r2(cx)} ${r2(cy)})">${cuerpo}</g></svg>`;
  } else {
    const dibujo = opciones.dibujo || D.p;
    const colores = datos.colores.map((c, i) => (colorAfectado.has(i) || c < 0 ? c : paleta.length));
    svg = dibujo.renderizar(colores, { paleta: [...paleta.map((c) => ({ nombre: '', ...c })), { nombre: 'gris', hex: GRIS_PROVISIONAL }] })
      .replace(/fill="#010203"/g, `fill="${GRIS_PROVISIONAL}" style="fill:${COLORES_DIAGRAMA.gris}" data-gris="1"`)
      .replace(/^<svg\b([^>]*?)class="[^"]*"/, '<svg$1class="diagrama-svg" data-vista="red"')
      .replace(/^(<svg\b[^>]*>)/, `$1${titulo}`);
    // las etiquetas de texto de algunos puzzles (Square-1…) no van en el diagrama
    centros = centrosDeSvg(svg);
  }
  // grosor de las flechas: proporcional al tamaño de las pegatinas
  const lados = [...centros.values()].map((c) => c.lado).filter((x) => x > 0).sort((a, b) => a - b);
  // (en la red, las pegatinas salen más pequeñas en el mismo hueco: flechas algo más gruesas para que se lean)
  const t = (lados[Math.floor(lados.length / 2)] || 1) * (datos.vista === 'red' && D.p.id !== 'time-machine' ? 0.17 : 0.11);
  let extra = '';
  const rep = (/** @type {number} */ k) => {
    const pz = D.piezas[k];
    const i = datos.vista === 'cenital' ? pz.pegatinas.find((x) => D.enArriba[x]) ?? D.representante[k] : D.representante[k];
    return centros.get(i) || centros.get(pz.pegatinas.find((x) => centros.has(x)) ?? -1) || null;
  };
  for (const f of datos.flechas) {
    const a = rep(f.de), b = rep(f.a);
    if (a && b) extra += flecha(a, b, f.doble, t, `data-de="${f.de}" data-a="${f.a}"${f.doble ? ' data-doble="1"' : ''}`);
  }
  for (const mk of datos.marcas) {
    const c = rep(mk.pieza);
    if (!c) continue;
    const pz = D.piezas[mk.pieza];
    const iRep = pz.pegatinas.find((x) => centros.get(x) === c);
    const otra = pz.pegatinas.find((x) => x !== iRep && centros.has(x));
    extra += marca(c, mk.giro, t * 0.85, otra != null ? /** @type {any} */ (centros.get(otra)) : null, `data-pieza="${mk.pieza}" data-giro="${mk.giro}"`);
  }
  return svg.replace(/<\/svg>\s*$/, `${extra}</svg>`);
}
