// @ts-check
// Super Floppy (sesión «carga con caché + Super Floppy», 15/12/2026): un Floppy 3x3x1 cuyos lados giran 90°
// y no solo 180°. Fuente: Jaap Scherphuis, «The Super 3x3x1 / The Super Floppy»
// (https://www.jaapsch.net/puzzles/floppy2.htm); detalles y supuestos en DECISIONES.md.
//
//  - Piezas: el centro (fijo), 4 aristas que no se mueven de sitio pero tienen 4 orientaciones cada una, y 4
//    esquinas que van por 12 sitios: los 4 del plano y, por cada arista, uno encima y otro debajo (al girar un
//    lado 90°, sus esquinas pasan a estar encima y debajo de su arista: el puzzle se deforma).
//  - Giros: R, L, F y B (90°, 180° y −90°; cada uno cuenta 1, como en la tabla de Jaap). En la versión oficial
//    (la de Okamoto, la que se modela) un lado sin ninguna esquina —solo su arista— está bloqueado por el
//    mecanismo y no gira. La imitación no lo tiene (Jaap); aquí no se modela.
//  - Espacio: 12·11·10·9 · 4⁴ = 3.041.280 posiciones (Jaap; el BFS completo de inicializar() lo comprueba) y
//    número de Dios 15 (giros de cara; Jaap).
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
/** El lado se puede girar: tiene alguna esquina (versión oficial). @param {EstadoPegatinas} e @param {number} lado */
const sePuedeGirarLado = (e, lado) => { for (let p = ESQ0; p < POS.length; p++) if (enCapa(lado, p) && ocupada(e, p)) return true; return false; };

/** @param {EstadoPegatinas} e @param {string} m */
function aplicar(e, m) {
  const d = MOVS.get(m);
  if (!d) throw new Error(`Movimiento no válido: "${m}"`);
  if (!sePuedeGirarLado(e, d.lado)) throw new Error(`"${m}" no se puede hacer: el lado ${LADOS[d.lado].letra} no tiene ninguna esquina y el mecanismo lo bloquea`);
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
      if (!sePuedeGirarLado(x, d.lado)) continue;
      const y = aplicar(x, m);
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

/** Vecino del índice x con el giro m (o −1 si está bloqueado). */
function vecino(/** @type {number} */ x, /** @type {number} */ m) {
  let eo = x & 255, c = x >>> 8;
  const s3 = c % 12; c = (c - s3) / 12;
  const s2 = c % 12; c = (c - s2) / 12;
  const s1 = c % 12; const s0 = (c - s1) / 12;
  const lado = ladoDe[m];
  const mask = capa[lado];
  if (!((mask >> s0) & 1 || (mask >> s1) & 1 || (mask >> s2) & 1 || (mask >> s3) & 1)) return -1;
  const t = sitioTras[m];
  const sh = 2 * lado;
  eo = (eo & ~(3 << sh)) | ((((eo >> sh) & 3) + cuartosDe[m]) & 3) << sh;
  return (((t[s0] * 12 + t[s1]) * 12 + t[s2]) * 12 + t[s3]) * 256 + eo;
}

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

// ---------- BFS completo y solver óptimo ----------
/** @type {Uint8Array | null} */
let dist = null;
/** @type {number[] | null} */
let distribucion = null;
const IDX_RESUELTO = indiceCompacto([0, 1, 2, 3], [0, 0, 0, 0]);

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
      if (!(capa[lado] & ocupados)) { m += 2; continue; } // lado bloqueado: sus tres giros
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

/** @param {Rng} rng */
function scrambleDetallado(rng) {
  for (;;) {
    const x = indiceAleatorio(rng);
    if (x === IDX_RESUELTO) continue;
    const sol = /** @type {string[]} */ (resolverIndice(x));
    return { movimientos: sol.slice().reverse().map(invertirMovimiento), estado: expandir(x), indice: x };
  }
}

// ---------- Vistas ----------
// medio lado de cada pieza: algo menos de 0,5 para que las caras de dos piezas que se tocan no coincidan (las
// seis caras de cada pieza se dibujan siempre: al girar se ve el plástico de dentro)
const SEMI = 0.485;
/** @type {Map<string, any>} */
const cacheGeo = new Map();
const CAMARA = { desde: [0.62, 0.95, 1], arriba: [0, 1, 0] };

/** Geometría 3D: un cubo por pieza (el plástico de las caras sin pegatina, también). @param {EstadoPegatinas} e */
function vista3D(e) {
  // la geometría solo depende de qué caras tienen pegatina (la forma y dónde está el plástico)
  const k = e.map((c) => (c >= 0 ? 1 : 0)).join('');
  let geo = cacheGeo.get(k);
  if (!geo) {
    /** @type {Pegatina3D[]} */
    const pegatinas = [];
    /** @type {number[]} */
    const indices = [];
    for (let p = 0; p < POS.length; p++) {
      if (!ocupada(e, p)) continue;
      const c = POS[p];
      for (let d = 0; d < 6; d++) {
        const n = NORMALES[d];
        // dos ejes del plano de la cara
        const u = /** @type {V3} */ (n[1] !== 0 ? [1, 0, 0] : [0, 1, 0]);
        const w = /** @type {V3} */ ([n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]);
        const centro = /** @type {V3} */ ([0, 1, 2].map((i) => c[i] + n[i] * SEMI));
        const puntos = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => /** @type {V3} */ ([0, 1, 2].map((i) => centro[i] + (a * u[i] + b * w[i]) * SEMI)));
        const i = p * 6 + d;
        const conPegatina = e[i] >= 0;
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

/** @param {EstadoPegatinas} e @param {Movimiento} m */
function giro3D(e, m) {
  const d = MOVS.get(m);
  if (!d) throw new Error(`Movimiento no válido: "${m}"`);
  if (!sePuedeGirarLado(e, d.lado)) throw new Error(`"${m}" no se puede hacer: el lado no tiene esquinas`);
  const { geometria } = vista3D(e);
  /** @type {number[]} */
  const pegatinas = [];
  geometria.pegatinas.forEach((/** @type {any} */ p, /** @type {number} */ k) => { if (enCapa(d.lado, p.casilla)) pegatinas.push(k); });
  return [{ eje: NORMALES[LADOS[d.lado].cara], angulo: -d.k * Math.PI / 2, pegatinas }];
}

/**
 * Vista 2D: el puzzle visto desde arriba y desde abajo (proyección), como el Square-1. En cada columna se ve la
 * pieza más cercana; las que sobresalen (encima o debajo de una arista) llevan un borde grueso.
 * @param {EstadoPegatinas} e @param {OpcionesRender} [opciones]
 */
function renderizar(e, opciones = {}) {
  const paleta = opciones.paleta || PALETA_CUBO;
  const editables = opciones.editables ? new Set(opciones.editables) : null;
  const a = 40, hueco = 3;
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 316 196" class="puzzle-svg' + (opciones.editable ? ' editable' : '') + '">';
  [0, 1].forEach((vista) => {
    const cx = vista === 0 ? 79 : 237, cy = 104, sy = vista === 0 ? 1 : -1;
    s += `<text x="${cx}" y="13" font-size="11" text-anchor="middle" fill="currentColor" font-family="sans-serif">${vista === 0 ? 'arriba' : 'abajo (vista desde abajo)'}</text>`;
    for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
      // de fuera hacia dentro: la casilla que sobresale y luego la del plano
      let p = -1, fuera = false;
      const alto = indicePos.get(clave([x, sy, z]));
      if (alto !== undefined && ocupada(e, alto)) { p = alto; fuera = true; }
      else { const b = /** @type {number} */ (indicePos.get(clave([x, 0, z]))); if (ocupada(e, b)) p = b; }
      if (p < 0) continue;
      const i = p * 6 + (vista === 0 ? 0 : 3);
      const col = e[i] >= 0 && paleta[e[i]] ? paleta[e[i]].hex : '#1b1b1f';
      // desde abajo se ve como en un espejo: x cambia de lado
      const px = cx + (vista === 0 ? x : -x) * (a + hueco) - a / 2, pz = cy + z * (a + hueco) - a / 2;
      const editable = opciones.editable && e[i] >= 0 && (!editables || editables.has(i));
      s += `<rect x="${px}" y="${pz}" width="${a}" height="${a}" rx="4" fill="${col}" stroke="${fuera ? 'currentColor' : '#111'}" stroke-width="${fuera ? 3 : 1.2}" data-i="${i}"${editable ? ' class="pegatina"' : ''}/>`;
      if (fuera) s += `<text x="${px + a - 6}" y="${pz + 12}" font-size="10" text-anchor="end" fill="#111" font-family="sans-serif" pointer-events="none">${vista === 0 ? '▲' : '▼'}</text>`;
    }
  });
  s += '<text x="158" y="190" font-size="10" text-anchor="middle" fill="currentColor" font-family="sans-serif">borde grueso: pieza que sobresale encima o debajo de una arista</text>';
  return s + '</svg>';
}

/** @param {EstadoPegatinas} estado */
function validar(estado) {
  const r = compactar(estado);
  return 'errores' in r ? { valido: false, errores: r.errores } : { valido: true, errores: [] };
}

export default definirPuzzle({
  id: 'superfloppy',
  nombre: 'Super Floppy',
  capacidades: { scramble: true, validar: true, resolver: true, editar: true },
  descripcion: 'Floppy 3x3x1 con giros de 90°: las esquinas pasan encima y debajo de las aristas. Un lado sin ninguna esquina no gira (versión oficial). Solución óptima con R, L, F, B (90°, 180° y −90°; cada giro cuenta 1).',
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
  // Pintar, aún no: la forma cambia con los giros y hay pegatinas que no se ven (pendiente; DECISIONES.md).
  // El estado se introduce con los giros de la mezcla.
  pegatinasEditables: () => [],
  avisoPintar: 'El Super Floppy aún no se puede pintar ni colocar pieza a pieza: su forma cambia con los giros. Mezcla tu puzzle con el scramble de la app y pulsa «Cargar scramble actual».',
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
