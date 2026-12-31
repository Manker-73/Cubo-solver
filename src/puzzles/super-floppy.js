// @ts-check
// Super Floppy (sesión «carga con caché + Super Floppy», 15/12/2026): un Floppy 3x3x1 cuyos lados giran 90°
// y no solo 180°. Fuente: Jaap Scherphuis, «The Super 3x3x1 / The Super Floppy»
// (https://www.jaapsch.net/puzzles/floppy2.htm); detalles y supuestos en DECISIONES.md.
//
//  - Piezas: el centro (fijo), 4 aristas que no se mueven de sitio pero tienen 4 orientaciones cada una, y 4
//    esquinas que van por 12 sitios: los 4 del plano y, por cada arista, uno encima y otro debajo (al girar un
//    lado 90°, sus esquinas pasan a estar encima y debajo de su arista: el puzzle se deforma).
//  - Giros: R, L, F y B (90°, 180° y −90°; cada uno cuenta 1, como en la tabla de Jaap). En la versión oficial
//    (la de Okamoto, `superfloppy`) un lado sin ninguna esquina —solo su arista— está bloqueado por el
//    mecanismo y no gira. La imitación no lo tiene (Jaap): es el Super Floppy V2, otro puzzle del registro, con el mismo modelo y sin
//    el bloqueo (crearSuperFloppy({ bloqueo: false }); sesión «mantenimiento: pendientes pequeños»).
//  - Espacio: 12·11·10·9 · 4⁴ = 3.041.280 posiciones (Jaap; el BFS completo de inicializar() lo comprueba) y
//    número de Dios 15 (giros de cara; Jaap); en la imitación, las mismas posiciones y 13.
//
// Estado: colores por «cara de casilla»: 17 casillas (centro, 4 aristas, 12 sitios de esquina) × 6 caras
// (U R F D L B, índices de CARAS), −1 donde no hay pegatina (cara de plástico o sitio vacío). Así cada giro es
// una permutación fija y el estado se pinta, dibuja y anima como el de cualquier otro puzzle de pegatinas.
// La orientación de una esquina depende solo de su sitio (se comprueba al construir): el estado compacto para
// el BFS y el solver es (sitio de cada esquina, orientación de cada arista).

import { definirPuzzle } from '../core/puzzle.js';
import { rngSeguro } from '../core/rng.js';
import { PALETA_CUBO } from './nxn.js';

/** @import { EstadoPegatinas, Movimiento, Rng, Pegatina3D, OpcionesRender } from '../core/tipos.js' */

/** @typedef {[number, number, number]} V3 */

export const CARAS = ['U', 'R', 'F', 'D', 'L', 'B'];
/** @type {V3[]} */
const NORMALES = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const NOMBRE_CARA = ['arriba', 'derecha', 'delante', 'abajo', 'izquierda', 'detrás'];
// Casillas: 0 centro; 1–4 aristas R F L B; 5–8 esquinas del plano RF FL LB BR; 9–16 encima/debajo de R F L B
/** @type {V3[]} */
const POS = [
  [0, 0, 0],
  [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1],
  [1, 0, 1], [-1, 0, 1], [-1, 0, -1], [1, 0, -1],
  [1, 1, 0], [1, -1, 0], [0, 1, 1], [0, -1, 1], [-1, 1, 0], [-1, -1, 0], [0, 1, -1], [0, -1, -1],
];
const NOMBRE_POS = ['el centro', 'la arista R', 'la arista F', 'la arista L', 'la arista B',
  'la esquina RF', 'la esquina FL', 'la esquina LB', 'la esquina BR',
  'encima de R', 'debajo de R', 'encima de F', 'debajo de F', 'encima de L', 'debajo de L', 'encima de B', 'debajo de B'];
const N = POS.length * 6;
const ESQ0 = 5; // primera casilla de esquina (12 sitios: 5..16)
// Lados que giran: R, F, L, B (cara de CARAS y arista que lleva)
const LADOS = [{ letra: 'R', cara: 1, arista: 1 }, { letra: 'F', cara: 2, arista: 2 }, { letra: 'L', cara: 4, arista: 3 }, { letra: 'B', cara: 5, arista: 4 }];
const SUFIJOS = ['', '2', "'"]; // 1, 2 y 3 cuartos de vuelta en sentido horario (mirando el lado)

const clave = (/** @type {number[]} */ v) => v.join(',');
const indicePos = new Map(POS.map((p, i) => [clave(p), i]));
const indiceDir = new Map(NORMALES.map((d, i) => [clave(d), i]));
/** giro de −90° (horario visto desde fuera) alrededor del eje unitario n: v' = −(n×v) + n(n·v) @param {V3} n @param {V3} v @returns {V3} */
const cuarto = (n, v) => {
  const d = n[0] * v[0] + n[1] * v[1] + n[2] * v[2];
  const c = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
  return /** @type {V3} */ ([0, 1, 2].map((i) => -c[i] + n[i] * d + 0));
};
const enCapa = (/** @type {number} */ lado, /** @type {number} */ p) => {
  const n = NORMALES[LADOS[lado].cara];
  return POS[p][0] * n[0] + POS[p][1] * n[1] + POS[p][2] * n[2] === 1;
};

// Permutación de cada giro (k cuartos): destino[i] = a dónde va la cara de casilla i
/** @type {Map<string, { lado: number, k: number, destino: Int16Array, nombre: string }>} */
const MOVS = new Map();
LADOS.forEach((L, lado) => {
  const n = NORMALES[L.cara];
  const uno = new Int16Array(N);
  for (let i = 0; i < N; i++) {
    const p = Math.floor(i / 6), d = i % 6;
    if (!enCapa(lado, p)) { uno[i] = i; continue; }
    const p2 = /** @type {number} */ (indicePos.get(clave(cuarto(n, POS[p])))), d2 = /** @type {number} */ (indiceDir.get(clave(cuarto(n, NORMALES[d]))));
    uno[i] = p2 * 6 + d2;
  }
  let dest = Int16Array.from(uno);
  for (let k = 1; k <= 3; k++) {
    const nombre = L.letra + SUFIJOS[k - 1];
    MOVS.set(nombre, { lado, k, destino: Int16Array.from(dest), nombre });
    dest = dest.map((x) => uno[x]);
  }
});
export const MOVIMIENTOS = [...MOVS.keys()];

// Resuelto: centro U/D; aristas su lado + U/D; esquinas del plano sus dos lados + U/D; arriba y abajo, vacío
const RESUELTO = /** @type {EstadoPegatinas} */ (new Array(N).fill(-1));
for (let p = 0; p <= 8; p++) {
  for (let d = 0; d < 6; d++) {
    const n = NORMALES[d];
    // cara exterior: la que mira hacia fuera en la dirección de una coordenada no nula, o U/D
    const fuera = n[1] !== 0 || POS[p][0] * n[0] + POS[p][2] * n[2] === 1;
    if (fuera) RESUELTO[p * 6 + d] = d;
  }
}
/** @param {EstadoPegatinas} e @param {number} p */
const ocupada = (e, p) => { for (let d = 0; d < 6; d++) if (e[p * 6 + d] >= 0) return true; return false; };
/** El lado tiene alguna esquina (en la versión oficial, si no, está bloqueado). @param {EstadoPegatinas} e @param {number} lado */
const tieneEsquina = (e, lado) => { for (let p = ESQ0; p < POS.length; p++) if (enCapa(lado, p) && ocupada(e, p)) return true; return false; };

/** El giro, sin mirar si el mecanismo lo bloquea. @param {EstadoPegatinas} e @param {string} m */
function girar(e, m) {
  const d = MOVS.get(m);
  if (!d) throw new Error(`Movimiento no válido: "${m}"`);
  const r = /** @type {EstadoPegatinas} */ (new Array(N));
  for (let i = 0; i < N; i++) r[d.destino[i]] = e[i];
  return r;
}

// ---------- Piezas: colores de cada esquina en cada sitio y de cada arista en cada orientación ----------
// La orientación de una esquina queda fijada por su sitio: se recorre el grafo de sitios con cada esquina sola
// y se comprueba que al volver a un sitio por otro camino tiene los mismos colores (si no, lanza).
const ESQUINAS = [5, 6, 7, 8]; // casilla de cada esquina en el resuelto
/** coloresEsquina[c][s] = los 6 colores de la casilla ESQ0+s con la esquina c dentro */
const coloresEsquina = ESQUINAS.map((casa) => {
  /** @type {(number[] | null)[]} */
  const tabla = new Array(12).fill(null);
  let e = /** @type {EstadoPegatinas} */ (new Array(N).fill(-1));
  for (let d = 0; d < 6; d++) e[casa * 6 + d] = RESUELTO[casa * 6 + d];
  e[0 * 6 + 0] = 0; // (el centro no importa)
  const pendientes = [e];
  tabla[casa - ESQ0] = RESUELTO.slice(casa * 6, casa * 6 + 6);
  while (pendientes.length) {
    const x = /** @type {EstadoPegatinas} */ (pendientes.pop());
    for (const m of MOVIMIENTOS) {
      const d = /** @type {{ lado: number }} */ (MOVS.get(m));
      if (!tieneEsquina(x, d.lado)) continue; // (no la mueve)
      const y = girar(x, m);
      let s = ESQ0; while (!ocupada(y, s)) s++;
      const cols = y.slice(s * 6, s * 6 + 6);
      const t = tabla[s - ESQ0];
      if (t) { if (clave(t) !== clave(cols)) throw new Error('Super Floppy: la orientación de una esquina no depende solo de su sitio'); continue; }
      tabla[s - ESQ0] = cols;
      pendientes.push(y);
    }
  }
  if (tabla.some((t) => !t)) throw new Error('Super Floppy: una esquina no llega a todos los sitios');
  return /** @type {number[][]} */ (tabla);
});
/** coloresArista[a][o] = los 6 colores de la casilla de la arista a tras o cuartos de vuelta de su lado */
const coloresArista = LADOS.map((L, lado) => {
  const r = [RESUELTO.slice(L.arista * 6, L.arista * 6 + 6)];
  for (let k = 1; k < 4; k++) {
    const m = /** @type {{ destino: Int16Array }} */ (MOVS.get(L.letra));
    const prev = r[k - 1], nuevo = new Array(6).fill(-1);
    for (let d = 0; d < 6; d++) nuevo[m.destino[L.arista * 6 + d] - L.arista * 6] = prev[d];
    r.push(nuevo);
    void lado;
  }
  return r;
});

// ---------- Estado compacto: índice = (sitios de las 4 esquinas) · 256 + orientaciones de las aristas ----------
const TAM = 12 ** 4 * 256; // 5.308.416 (los válidos: 12·11·10·9·256 = 3.041.280)
const TOTAL = 12 * 11 * 10 * 9 * 256;
/** sitioTras[m][s]: sitio de una esquina en s tras el giro m (índice en MOVIMIENTOS) */
const sitioTras = MOVIMIENTOS.map((m) => {
  const d = /** @type {{ destino: Int16Array }} */ (MOVS.get(m));
  return Int8Array.from({ length: 12 }, (_, s) => Math.floor(d.destino[(ESQ0 + s) * 6] / 6) - ESQ0);
});
const ladoDe = MOVIMIENTOS.map((m) => /** @type {{ lado: number }} */ (MOVS.get(m)).lado);
const cuartosDe = MOVIMIENTOS.map((m) => /** @type {{ k: number }} */ (MOVS.get(m)).k);
/** capa[lado]: máscara de los 12 sitios de esquina de ese lado */
const capa = LADOS.map((_, lado) => { let b = 0; for (let s = 0; s < 12; s++) if (enCapa(lado, ESQ0 + s)) b |= 1 << s; return b; });

/** @param {number[]} sitios @param {number[]} ori */
const indiceCompacto = (sitios, ori) => (((sitios[0] * 12 + sitios[1]) * 12 + sitios[2]) * 12 + sitios[3]) * 256 + ori[0] + 4 * ori[1] + 16 * ori[2] + 64 * ori[3];

/** @param {EstadoPegatinas} e @returns {{ indice: number } | { errores: string[] }} */
function compactar(e) {
  /** @type {string[]} */
  const errores = [];
  if (!Array.isArray(e) || e.length !== N) return { errores: [`El estado debe tener ${N} casillas de pegatina.`] };
  const sitios = [-1, -1, -1, -1], ori = [0, 0, 0, 0];
  const centro = e.slice(0, 6);
  if (clave(centro) !== clave(RESUELTO.slice(0, 6))) errores.push('El centro tiene que ser blanco arriba y amarillo abajo (el Super Floppy se sujeta con el blanco arriba).');
  LADOS.forEach((L, a) => {
    const cols = clave(e.slice(L.arista * 6, L.arista * 6 + 6));
    const o = coloresArista[a].findIndex((c) => clave(c) === cols);
    if (o < 0) errores.push(`La arista de ${NOMBRE_CARA[L.cara]} (${L.letra}) no tiene los colores de esa arista en ninguna de sus cuatro orientaciones.`);
    else ori[a] = o;
  });
  for (let s = 0; s < 12; s++) {
    const p = ESQ0 + s;
    if (!ocupada(e, p)) continue;
    const cols = clave(e.slice(p * 6, p * 6 + 6));
    const c = coloresEsquina.findIndex((t) => clave(t[s]) === cols);
    if (c < 0) { errores.push(`La pieza de ${NOMBRE_POS[p]} no es ninguna esquina del Super Floppy en ese sitio (colores u orientación imposibles).`); continue; }
    if (sitios[c] >= 0) errores.push(`Una esquina aparece dos veces (${NOMBRE_POS[ESQ0 + sitios[c]]} y ${NOMBRE_POS[p]}).`);
    sitios[c] = s;
  }
  if (!errores.length && sitios.some((s) => s < 0)) errores.push(`Faltan esquinas: hay ${sitios.filter((s) => s >= 0).length} y tiene que haber 4.`);
  return errores.length ? { errores } : { indice: indiceCompacto(sitios, ori) };
}

/** @param {number} x @returns {EstadoPegatinas} */
function expandir(x) {
  const e = /** @type {EstadoPegatinas} */ (RESUELTO.map((c, i) => (i < 6 ? c : -1)));
  let eo = x & 255, c = x >>> 8;
  const sitios = [0, 0, 0, 0];
  for (let k = 3; k >= 0; k--) { sitios[k] = c % 12; c = (c - sitios[k]) / 12; }
  LADOS.forEach((L, a) => { coloresArista[a][(eo >> (2 * a)) & 3].forEach((col, d) => { e[L.arista * 6 + d] = col; }); });
  sitios.forEach((s, k) => { coloresEsquina[k][s].forEach((col, d) => { e[(ESQ0 + s) * 6 + d] = col; }); });
  void eo;
  return e;
}

const IDX_RESUELTO = indiceCompacto([0, 1, 2, 3], [0, 0, 0, 0]);

/** @param {Movimiento} m */
function invertirMovimiento(m) {
  const d = MOVS.get(m);
  if (!d) throw new Error(`Movimiento no válido: "${m}"`);
  return LADOS[d.lado].letra + SUFIJOS[(4 - d.k) - 1];
}

/** Estado aleatorio uniforme entre las 3.041.280 posiciones (todas alcanzables: lo comprueba el BFS). @param {Rng} rng */
function indiceAleatorio(rng) {
  const libres = [...Array(12).keys()];
  const sitios = [0, 1, 2, 3].map(() => libres.splice(Math.floor(rng() * libres.length), 1)[0]);
  const ori = [0, 1, 2, 3].map(() => Math.floor(rng() * 4));
  return indiceCompacto(sitios, ori);
}

// ---------- Vistas ----------
// medio lado de cada pieza: algo menos de 0,5 para que las caras de dos piezas que se tocan no coincidan (las
// seis caras de cada pieza se dibujan siempre: al girar se ve el plástico de dentro)
const SEMI = 0.485;
/** @type {Map<string, any>} */
const cacheGeo = new Map();
const CAMARA = { desde: [0.62, 0.95, 1], arriba: [0, 1, 0] };

// Pegatinas que puede tener cada casilla (con cualquier pieza dentro, en cualquier orientación): las del
// centro, las de cada arista en sus 4 orientaciones y las de una esquina en cada sitio. Es el «sitio» de
// «Colocar piezas» (noche 19): la vista de colocar dibuja los 17 sitios, vacíos o no.
const MASCARA = new Uint8Array(N);
for (let d = 0; d < 6; d++) if (RESUELTO[d] >= 0) MASCARA[d] = 1;
LADOS.forEach((L, a) => coloresArista[a].forEach((cols) => cols.forEach((c, d) => { if (c >= 0) MASCARA[L.arista * 6 + d] = 1; })));
coloresEsquina.forEach((t) => t.forEach((cols, s) => cols.forEach((c, d) => { if (c >= 0) MASCARA[(ESQ0 + s) * 6 + d] = 1; })));
/** Estado con todos los sitios ocupados (para `colocarPiezas.sitios`: solo cuenta dónde hay pegatina). */
const SITIOS = /** @type {EstadoPegatinas} */ (Array.from(MASCARA, (m) => (m ? 0 : -1)));

/**
 * Geometría 3D: un cubo por pieza (el plástico de las caras sin pegatina, también). `todos` (vista de «Colocar
 * piezas»): también los sitios vacíos, con sus pegatinas sin pintar para poder tocarlos.
 * @param {EstadoPegatinas} e @param {boolean} [todos]
 */
function vista3DDe(e, todos = false) {
  // la geometría solo depende de qué caras tienen pegatina (la forma y dónde está el plástico)
  const k = (todos ? 't' : '') + e.map((c) => (c >= 0 ? 1 : 0)).join('');
  let geo = cacheGeo.get(k);
  if (!geo) {
    /** @type {Pegatina3D[]} */
    const pegatinas = [];
    /** @type {number[]} */
    const indices = [];
    for (let p = 0; p < POS.length; p++) {
      if (!todos && !ocupada(e, p)) continue;
      const c = POS[p];
      for (let d = 0; d < 6; d++) {
        const n = NORMALES[d];
        // dos ejes del plano de la cara
        const u = /** @type {V3} */ (n[1] !== 0 ? [1, 0, 0] : [0, 1, 0]);
        const w = /** @type {V3} */ ([n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]);
        const centro = /** @type {V3} */ ([0, 1, 2].map((i) => c[i] + n[i] * SEMI));
        const puntos = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => /** @type {V3} */ ([0, 1, 2].map((i) => centro[i] + (a * u[i] + b * w[i]) * SEMI)));
        const i = p * 6 + d;
        const conPegatina = todos ? (e[i] >= 0 || (MASCARA[i] === 1 && !ocupada(e, p))) : e[i] >= 0;
        pegatinas.push(/** @type {Pegatina3D} */ ({ puntos, normal: n, centro, pieza: `p${p}`, indice: conPegatina ? i : null, ...(conPegatina ? {} : { sinPegatina: true }), casilla: p }));
        indices.push(i);
      }
    }
    geo = { geometria: { pegatinas, radio: 2.3, camara: CAMARA }, indices };
    if (cacheGeo.size > 400) cacheGeo.clear();
    cacheGeo.set(k, geo);
  }
  return { geometria: geo.geometria, colores: geo.indices.map((/** @type {number} */ i) => e[i]) };
}
const vista3D = (/** @type {EstadoPegatinas} */ e) => vista3DDe(e);

/**
 * Vista 2D (noche 19): las tres capas vistas desde arriba (lo que está encima de las aristas, el plano y lo que
 * está debajo). Cada casilla: el cuadro es su cara de arriba, el cuadrito de dentro la de abajo y las tiras las de
 * los lados (derecha, izquierda, delante —abajo en el dibujo— y detrás). Así se ven y se pueden pintar todas las
 * pegatinas. `todos` (vista de «Colocar piezas»): también los sitios vacíos, con borde discontinuo.
 * @param {EstadoPegatinas} e @param {OpcionesRender} [opciones] @param {boolean} [todos]
 */
function renderizarCapas(e, opciones = {}, todos = false) {
  const paleta = opciones.paleta || PALETA_CUBO;
  const a = 36, t = 6, paso = a + 2 * t + 3;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${3 * (3 * paso + 14)} ${3 * paso + 40}" class="puzzle-svg${opciones.editable ? ' editable' : ''}">`;
  const color = (/** @type {number} */ i) => (e[i] >= 0 && paleta[e[i]] ? paleta[e[i]].hex : '#8a8f9c');
  [1, 0, -1].forEach((y, col) => {
    const x0 = col * (3 * paso + 14) + 7 + 1.5 * paso, y0 = 22 + 1.5 * paso;
    s += `<text x="${x0}" y="14" font-size="11" text-anchor="middle" fill="currentColor" font-family="sans-serif">${['encima', 'plano', 'debajo'][col]}</text>`;
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      const p = indicePos.get(clave([x, y, z]));
      if (p === undefined) continue;
      const vacio = !ocupada(e, p);
      if (vacio && !todos) continue;
      const cx = x0 + x * paso, cz = y0 + z * paso;
      // en un sitio vacío (colocar) se dibujan las pegatinas que puede tener, sin pintar
      const hay = (/** @type {number} */ d) => (vacio ? MASCARA[p * 6 + d] === 1 : e[p * 6 + d] >= 0);
      const peg = (/** @type {number} */ d, /** @type {string} */ forma) => {
        const i = p * 6 + d;
        // (todas las pegatinas que se ven se pueden pintar: no hace falta mirar `editables`)
        const editable = !!opciones.editable;
        return `<${forma} fill="${vacio ? 'none' : color(i)}" stroke="${vacio ? 'currentColor' : '#111'}" stroke-width="1"${vacio ? ' stroke-dasharray="3 2"' : ''} data-i="${i}"${editable ? ' class="pegatina"' : ''}/>`;
      };
      // cuerpo de la pieza
      if (!vacio) s += `<rect x="${cx - a / 2 - t}" y="${cz - a / 2 - t}" width="${a + 2 * t}" height="${a + 2 * t}" rx="4" fill="#1b1b1f"/>`;
      if (hay(0)) s += peg(0, `rect x="${cx - a / 2}" y="${cz - a / 2}" width="${a}" height="${a}" rx="3"`);
      if (hay(3)) s += peg(3, `rect x="${cx - a / 6}" y="${cz - a / 6}" width="${a / 3}" height="${a / 3}" rx="2"`);
      if (hay(1)) s += peg(1, `rect x="${cx + a / 2 + 1}" y="${cz - a / 2}" width="${t - 1}" height="${a}"`);
      if (hay(4)) s += peg(4, `rect x="${cx - a / 2 - t}" y="${cz - a / 2}" width="${t - 1}" height="${a}"`);
      if (hay(2)) s += peg(2, `rect x="${cx - a / 2}" y="${cz + a / 2 + 1}" width="${a}" height="${t - 1}"`);
      if (hay(5)) s += peg(5, `rect x="${cx - a / 2}" y="${cz - a / 2 - t}" width="${a}" height="${t - 1}"`);
    }
  });
  s += `<text x="${(3 * (3 * paso + 14)) / 2}" y="${3 * paso + 36}" font-size="10" text-anchor="middle" fill="currentColor" font-family="sans-serif">desde arriba · cuadro: arriba · cuadrito: abajo · tiras: lados (delante, abajo en el dibujo)</text>`;
  return s + '</svg>';
}
const renderizar = (/** @type {EstadoPegatinas} */ e, /** @type {OpcionesRender} */ opciones = {}) => renderizarCapas(e, opciones);
const renderizarColocar = (/** @type {EstadoPegatinas} */ e, /** @type {OpcionesRender} */ opciones = {}) => renderizarCapas(e, opciones, true);

/** @param {EstadoPegatinas} estado */
function validar(estado) {
  const r = compactar(estado);
  return 'errores' in r ? { valido: false, errores: r.errores } : { valido: true, errores: [] };
}

// «Colocar piezas» (noche 19): sobre un adaptador con el mismo estado que dibuja los 17 sitios, vacíos o no
// (`colocarPiezas.sitios`: las esquinas van por 12 sitios y solo hay 4; los demás se quedan vacíos).
const GENERADORES = LADOS.map((L) => L.letra);
/** @param {number[]} t @returns {[string, string]} */
const nombreTipo = (t) => (t.length === 2 ? ['Centro', 'centro'] : t.length === 3 ? ['Aristas (giran en su sitio)', 'arista'] : ['Esquinas', 'esquina']);
/**
 * El Super Floppy oficial (con el bloqueo de los lados sin esquinas) o la imitación (sin él): las mismas piezas, posiciones
 * y pegatinas; solo cambia qué giros se pueden hacer en cada forma y, con eso, las distancias.
 * @param {{ id: string, nombre: string, bloqueo: boolean }} opciones
 */
export function crearSuperFloppy({ id, nombre, bloqueo }) {
  const sePuedeGirarLado = (/** @type {EstadoPegatinas} */ e, /** @type {number} */ lado) => !bloqueo || tieneEsquina(e, lado);

  /** @param {EstadoPegatinas} e @param {string} m */
  function aplicar(e, m) {
    const d = MOVS.get(m);
    if (d && !sePuedeGirarLado(e, d.lado)) throw new Error(`"${m}" no se puede hacer: el lado ${LADOS[d.lado].letra} no tiene ninguna esquina y el mecanismo lo bloquea`);
    return girar(e, m);
  }

  /** Vecino del índice x con el giro m (o −1 si está bloqueado). */
  function vecino(/** @type {number} */ x, /** @type {number} */ m) {
    let eo = x & 255, c = x >>> 8;
    const s3 = c % 12; c = (c - s3) / 12;
    const s2 = c % 12; c = (c - s2) / 12;
    const s1 = c % 12; const s0 = (c - s1) / 12;
    const lado = ladoDe[m];
    const mask = capa[lado];
    if (bloqueo && !((mask >> s0) & 1 || (mask >> s1) & 1 || (mask >> s2) & 1 || (mask >> s3) & 1)) return -1;
    const t = sitioTras[m];
    const sh = 2 * lado;
    eo = (eo & ~(3 << sh)) | ((((eo >> sh) & 3) + cuartosDe[m]) & 3) << sh;
    return (((t[s0] * 12 + t[s1]) * 12 + t[s2]) * 12 + t[s3]) * 256 + eo;
  }

  // ---------- BFS completo y solver óptimo ----------
  /** @type {Uint8Array | null} */
  let dist = null;
  /** @type {number[] | null} */
  let distribucion = null;

  /** Distancia (giros de cara) de todas las posiciones al resuelto. */
  function inicializar() {
    const t0 = performance.now();
    if (dist) return { ms: 0 };
    const d = new Uint8Array(TAM).fill(255);
    const cola = new Int32Array(TOTAL);
    let ini = 0, fin = 0;
    d[IDX_RESUELTO] = 0; cola[fin++] = IDX_RESUELTO;
    /** @type {number[]} */
    const cuenta = [1];
    // (lo mismo que vecino(), con cada estado descifrado una vez y no doce)
    while (ini < fin) {
      const x = cola[ini++], dx = d[x] + 1;
      const eo = x & 255;
      let c = x >>> 8;
      const s3 = c % 12; c = (c - s3) / 12;
      const s2 = c % 12; c = (c - s2) / 12;
      const s1 = c % 12; const s0 = (c - s1) / 12;
      const ocupados = (1 << s0) | (1 << s1) | (1 << s2) | (1 << s3);
      for (let m = 0; m < 12; m++) {
        const lado = ladoDe[m];
        if (bloqueo && !(capa[lado] & ocupados)) { m += 2; continue; } // lado bloqueado: sus tres giros
        const t = sitioTras[m], sh = 2 * lado;
        const y = (((t[s0] * 12 + t[s1]) * 12 + t[s2]) * 12 + t[s3]) * 256 + ((eo & ~(3 << sh)) | ((((eo >> sh) & 3) + cuartosDe[m]) & 3) << sh);
        if (d[y] !== 255) continue;
        d[y] = dx; cola[fin++] = y;
        cuenta[dx] = (cuenta[dx] || 0) + 1;
      }
    }
    dist = d; distribucion = cuenta;
    return { ms: performance.now() - t0 };
  }

  /** Solución óptima desde el índice x: en cada paso, un giro que baja la distancia. @param {number} x */
  function resolverIndice(x) {
    inicializar();
    const d = /** @type {Uint8Array} */ (dist);
    if (d[x] === 255) return null;
    /** @type {string[]} */
    const movs = [];
    while (d[x] > 0) {
      let sig = -1;
      for (let m = 0; m < 12 && sig < 0; m++) {
        const y = vecino(x, m);
        if (y >= 0 && d[y] === d[x] - 1) { sig = y; movs.push(MOVIMIENTOS[m]); }
      }
      x = sig;
    }
    return movs;
  }

  /** @param {Rng} rng */
  function scrambleDetallado(rng) {
    for (;;) {
      const x = indiceAleatorio(rng);
      if (x === IDX_RESUELTO) continue;
      const sol = /** @type {string[]} */ (resolverIndice(x));
      return { movimientos: sol.slice().reverse().map(invertirMovimiento), estado: expandir(x), indice: x };
    }
  }

  /** @param {EstadoPegatinas} e @param {Movimiento} m */
  function giro3D(e, m) {
    const d = MOVS.get(m);
    if (!d) throw new Error(`Movimiento no válido: "${m}"`);
    if (!sePuedeGirarLado(e, d.lado)) throw new Error(`"${m}" no se puede hacer: el lado no tiene esquinas`);
    const { geometria } = vista3D(e);
    /** @type {number[]} */
    const pegatinas = [];
    geometria.pegatinas.forEach((/** @type {any} */ p, /** @type {number} */ k) => { if (enCapa(d.lado, p.casilla)) pegatinas.push(k); });
    return [{ eje: NORMALES[LADOS[d.lado].cara], angulo: (-Math.PI / 2) * (d.k === 3 ? -1 : d.k), pegatinas }];
  }

  const ADAPTADOR = definirPuzzle({
    id,
    nombre,
    capacidades: { scramble: false, validar: true, resolver: false, editar: true },
    paleta: PALETA_CUBO,
    estadoResuelto: () => /** @type {EstadoPegatinas} */ (RESUELTO.slice()),
    aplicarMovimiento: aplicar,
    estaResuelto: (e) => clave(e) === clave(RESUELTO),
    invertirMovimiento,
    infoMovimiento: (m) => ({ eje: m[0], clave: m[0] }),
    generarScramble: () => [],
    renderizar: renderizarColocar,
    vista3D: (e) => vista3DDe(e, true),
    validar,
    colocarPiezas: { generadores: GENERADORES, sitios: SITIOS, nombreTipo },
  });

  return definirPuzzle({
    id,
    nombre,
    capacidades: { scramble: true, validar: true, resolver: true, editar: true },
    descripcion: `Floppy 3x3x1 con giros de 90°: las esquinas pasan encima y debajo de las aristas. ${bloqueo ? 'Un lado que se queda sin esquinas no gira; en el V2 giran siempre los cuatro.' : 'Los cuatro lados giran siempre; en el Super Floppy, uno que se queda sin esquinas no gira.'} Solución óptima con R, L, F, B (90°, 180° y −90°; cada giro cuenta 1).`,
    tipoScramble: 'estado aleatorio',
    costeScramble: 400,
    avisoInicializacion: 'Calculando las 3.041.280 posiciones del Super Floppy…',
    paleta: PALETA_CUBO,
    estadoResuelto: () => /** @type {EstadoPegatinas} */ (RESUELTO.slice()),
    aplicarMovimiento: aplicar,
    estaResuelto: (e) => clave(e) === clave(RESUELTO),
    invertirMovimiento,
    infoMovimiento(m) {
      const d = MOVS.get(m);
      if (!d) throw new Error(`Movimiento no válido: "${m}"`);
      return { eje: LADOS[d.lado].letra, clave: LADOS[d.lado].letra };
    },
    renderizar,
    vista3D,
    giro3D,
    // Pintar (noche 19): las pegatinas que se ven; la forma (dónde hay esquinas) no cambia al pintar: para
    // cambiarla, «Colocar piezas» (las esquinas por sus 12 sitios).
    pegatinasEditables: (e = RESUELTO) => e.flatMap((c, i) => (c >= 0 ? [i] : [])),
    colocarPiezas: { generadores: GENERADORES, adaptador: ADAPTADOR, desdeColocar: (/** @type {EstadoPegatinas} */ e) => e },
    inicializar,
    estaInicializado: () => !!dist,
    validar,
    resolver(estado) {
      const t0 = performance.now();
      const r = compactar(estado);
      if ('errores' in r) return { ok: false, errores: r.errores };
      const movs = resolverIndice(r.indice);
      if (!movs) return { ok: false, errores: ['Este estado no se puede alcanzar con giros del Super Floppy.'] };
      return { ok: true, movimientos: movs, ms: performance.now() - t0 };
    },
    generarScramble: (rng = rngSeguro()) => scrambleDetallado(rng).movimientos,
    sePuedeGirar: (/** @type {EstadoPegatinas} */ e, /** @type {Movimiento} */ m) => { const d = MOVS.get(m); return !!d && sePuedeGirarLado(e, d.lado); },
    // propio: para los tests
    superFloppy: { compactar, expandir, resolverIndice, scrambleDetallado, distribucion: () => distribucion, total: TOTAL, movimientos: MOVIMIENTOS, dist: () => dist },
  });
}

export default crearSuperFloppy({ id: 'superfloppy', nombre: 'Super Floppy', bloqueo: true });
