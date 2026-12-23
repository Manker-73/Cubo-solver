// @ts-check
// Kilominx: solver en tres fases con bases de patrones, eligiendo la combinación más corta.
//
//   1. Las cinco esquinas de una cara (de cualquiera de las 12), colocadas entre sí: con las 12 caras.
//   2. Cinco esquinas más, sin tocar las anteriores: con las seis caras que no las tocan.
//   3. Las diez que quedan, con tres caras vecinas entre sí (<U, F, R>).
// (La misma división que usa csTimer; aquí, con tablas mayores y combinando muchas soluciones de las fases 1 y 2.)
//
// Orientación del puzzle entero: el Kilominx no tiene centros, así que «resuelto» es cualquiera de las 60
// orientaciones. La fase 1 no fija dónde se monta la cara: sus tablas miden las esquinas RESPECTO A UNA de ellas (la
// de referencia). Con la primera cara montada, el resto se mira girado (`marco`) para que esa cara sea siempre la de
// abajo, y las 60 maneras de mirarlo comparten las mismas tablas.
//
// Representación: hueco = posición·3 + orientación (60). La pegatina t de la pieza p (número p·3 + t) está en el hueco
// `imagen`; un giro o una rotación llevan huecos a huecos. Una rotación queda determinada por adónde lleva un hueco.
//
// Presupuestos en nodos (no en tiempo): el resultado no depende de la máquina. Métrica: cualquier giro de una cara = 1.

import { invertir } from '../core/perm.js';
import { CARAS, MOVS_CARA, VECINAS } from './megaminx-geo.js';
import { ESQUINAS, IDX, geo, permDe } from './kilominx-geo.js';
import { siCancelada } from '../core/cancelacion.js';

const NM = MOVS_CARA.length; // 48: cara·4 + (quintos − 1)
export const NOMBRES_FASE = ['Primera cara', 'Cinco esquinas más', 'Últimas diez'];

/** Presupuestos: soluciones que se guardan de las fases 1 y 2, y nodos de la búsqueda directa, de la fase 2 y de la 3. */
export const PRESUPUESTO = { directa: 60_000, primeras: 4000, segundas: 60_000, nodos1: 1_500_000, nodos2: 3_000_000, nodos3: 5_000_000 };

// ---------- huecos, giros y rotaciones ----------
const pegHueco = ESQUINAS.flatMap((e) => e.pegatinas);
const huecoPeg = invertir(pegHueco);
/** Permutación de pegatinas («viene de») -> a dónde va cada hueco. @param {number[]} P */
const aHuecos = (P) => { const d = invertir(P); return Uint8Array.from(pegHueco, (i) => huecoPeg[d[i]]); };
/** MOV[m·60 + hueco] = hueco tras el giro m */
const MOV = new Uint8Array(NM * 60);
MOVS_CARA.forEach((m, k) => MOV.set(aHuecos(permDe(m)), k * 60));
/** GIRA[t·60 + hueco]: hueco de la pegatina t de una pieza cuya pegatina 0 está en `hueco` */
const GIRA = new Uint8Array(180);
for (let t = 0; t < 3; t++) for (let h = 0; h < 60; h++) GIRA[t * 60 + h] = h - (h % 3) + ((h + t) % 3);
/** Cara de cada hueco. */
const CARA_HUECO = Uint8Array.from(pegHueco, (i) => geo.pegatinas[i].cara);
const vecinas = VECINAS.map((v) => new Set(v));
/** ADY[f·12 + g]: las caras f y g son vecinas (no conmutan) */
const ADY = new Uint8Array(144);
vecinas.forEach((v, f) => v.forEach((/** @type {number} */ g) => { ADY[f * 12 + g] = 1; }));

const rots = geo.rotaciones.map(aHuecos);
const sigEnCara = (() => { const r = aHuecos(permDe('D')); return (/** @type {number} */ h) => r[h]; })();
/** hueco de partida: la pegatina de la cara D de una de sus esquinas; CORRO_D: las cinco de la cara, en orden */
const BASE = CARA_HUECO.indexOf(IDX.D);
const CORRO_D = [BASE];
while (CORRO_D.length < 5) CORRO_D.push(sigEnCara(CORRO_D[CORRO_D.length - 1]));
/** ROT[x·60 + h]: la rotación que lleva BASE a x; ROTI: su inversa (la que lleva x a BASE) */
const ROT = new Uint8Array(3600), ROTI = new Uint8Array(3600);
for (const r of rots) { const x = r[BASE]; ROT.set(r, x * 60); r.forEach((d, h) => { ROTI[x * 60 + d] = h; }); }
/** ROT_CARA[x·12 + f]: a qué cara lleva f la rotación x */
const ROT_CARA = new Uint8Array(720);
for (let x = 0; x < 60; x++) for (let h = 0; h < 60; h++) ROT_CARA[x * 12 + CARA_HUECO[h]] = CARA_HUECO[ROT[x * 60 + h]];
/** CORROS[c][k]: pegatinas de la cara c, en el mismo orden que CORRO_D */
const CORROS = CARAS.map((_, c) => { const x = CARA_HUECO.indexOf(c); return CORRO_D.map((h) => ROT[x * 60 + h]); });

/** @param {Uint8Array} sl @param {number} peg */
const imagen = (sl, peg) => GIRA[(peg % 3) * 60 + sl[(peg / 3) | 0]];

// ---------- piezas y caras de las fases 2 y 3 (con la primera cara abajo) ----------
const CARAS3 = [IDX.U, IDX.F, IDX.R];
const CARAS2 = [IDX.U, IDX.F, IDX.R, IDX.BR, IDX.BL, IDX.L];
const toca = (/** @type {number} */ p, /** @type {number[]} */ cs) => ESQUINAS[p].caras.some((f) => cs.includes(f));
const TODAS = [...ESQUINAS.keys()];
export const PIEZAS1 = TODAS.filter((p) => toca(p, [IDX.D]));
export const PIEZAS3 = TODAS.filter((p) => toca(p, CARAS3));
export const PIEZAS2 = TODAS.filter((p) => !PIEZAS1.includes(p) && !PIEZAS3.includes(p));
if (PIEZAS1.length !== 5 || PIEZAS2.length !== 5 || PIEZAS3.length !== 10 || PIEZAS1.some((p) => PIEZAS3.includes(p))) throw new Error('Kilominx: fases mal repartidas');
const movsDe = (/** @type {number[]} */ cs) => cs.flatMap((f) => [0, 1, 2, 3].map((q) => f * 4 + q));
const MOVS1 = movsDe(CARAS.map((_, f) => f)), MOVS2 = movsDe(CARAS2), MOVS3 = movsDe(CARAS3);

/** Huecos de las posiciones dadas numerados desde 0 y giros sobre ellos. @param {number[]} pos @param {number[]} movs */
function region(pos, movs) {
  const loc = new Uint8Array(60).fill(255);
  pos.forEach((p, i) => { for (let o = 0; o < 3; o++) loc[p * 3 + o] = i * 3 + o; });
  const n = pos.length * 3;
  const mov = new Uint8Array(movs.length * n);
  movs.forEach((m, k) => pos.forEach((p) => { for (let o = 0; o < 3; o++) {
    const d = loc[MOV[m * 60 + p * 3 + o]];
    if (d === 255) throw new Error('Kilominx: un giro saca una pieza de su región');
    mov[k * n + loc[p * 3 + o]] = d;
  } }));
  return { loc, n, mov };
}
const POS2 = TODAS.filter((p) => !PIEZAS1.includes(p));
const REG2 = region(POS2, MOVS2), REG3 = region(PIEZAS3, MOVS3);
if (REG2.n !== 45 || REG3.n !== 30) throw new Error('Kilominx: regiones inesperadas');

// fase 3: un patrón de 5 esquinas y sus dos giros de 120° alrededor de U-F-R (entre los tres, las 10): la misma tabla
const EJE3 = (() => {
  // la rotación que lleva U -> F -> R -> U
  for (let x = 0; x < 60; x++) if (ROT_CARA[x * 12 + IDX.U] === IDX.F && ROT_CARA[x * 12 + IDX.F] === IDX.R && ROT_CARA[x * 12 + IDX.R] === IDX.U) return x;
  throw new Error('Kilominx: falta la rotación de U-F-R');
})();
const giro3 = (/** @type {number} */ h) => ROT[EJE3 * 60 + h];
/** @type {number[][]} pegatinas (p·3 + t) de cada uno de los tres patrones */
const PATRON3 = (() => {
  const centro = ESQUINAS.findIndex((e) => CARAS3.every((f) => e.caras.includes(f)));
  const a = [centro * 3];
  const cubiertas = new Set([centro]);
  // de cada órbita de la rotación, una pieza; y una más de la última para tener cinco
  for (const p of PIEZAS3) {
    if (cubiertas.has(p)) continue;
    a.push(p * 3);
    for (let q = 0, h = p * 3; q < 3; q++, h = giro3(h)) cubiertas.add((h / 3) | 0);
  }
  if (a.length === 4) a.push(giro3(a[3]) - (giro3(a[3]) % 3));
  const b = a.map(giro3);
  return [a, b, b.map(giro3)];
})();
if (new Set(PATRON3.flat().map((h) => (h / 3) | 0)).size !== 10 || PATRON3[0].length !== 5) throw new Error('Kilominx: los patrones de la fase 3 no cubren las diez esquinas');
/** Giro de la región 3 de un hueco local que deshace la rotación k (para mirar el patrón k con la tabla del 0). */
const DESHACE3 = [0, 1, 2].map((k) => Uint8Array.from({ length: 30 }, (_, l) => {
  let h = REG3.loc.indexOf(l);
  for (let q = 0; q < (3 - k) % 3; q++) h = giro3(h);
  return REG3.loc[h];
}));

// ---------- tablas ----------
/** @type {{ t1: Int8Array, t2: Int8Array[], t3: Int8Array, rango: Int16Array, info: { ms: number, bytes: number, max: number[], estados: number[] } } | null} */
let TAB = null;

/** Fase 1: distancia de cuatro esquinas seguidas de una cara, respecto a la primera (60³). */
function tablaFase1() {
  const t = new Int8Array(216000).fill(-1);
  const ini = CORRO_D[1] * 3600 + CORRO_D[2] * 60 + CORRO_D[3];
  t[ini] = 0;
  let fr = [ini], d = 0, n = 1;
  while (fr.length) {
    d++;
    const sig = [];
    for (const x of fr) {
      const c = x % 60, b = ((x / 60) | 0) % 60, a = (x / 3600) | 0;
      for (const m of MOVS1) {
        const o = m * 60, r = MOV[o + BASE] * 60;
        const y = ROTI[r + MOV[o + a]] * 3600 + ROTI[r + MOV[o + b]] * 60 + ROTI[r + MOV[o + c]];
        if (t[y] < 0) { t[y] = d; sig.push(y); n++; }
      }
    }
    fr = sig;
  }
  return { t, max: d - 1, n };
}

/** Los dos patrones de cuatro piezas de la fase 2 (entre los dos, las cinco). */
const PATRON2 = [[0, 1, 2, 3], [1, 2, 3, 4]];
/** Fase 2: distancia de cuatro de sus esquinas (45⁴). @param {number[]} pz */
function tablaFase2(pz) {
  const n = 45, { mov, loc } = REG2;
  const t = new Int8Array(n ** 4).fill(-1);
  const [a0, b0, c0, d0] = pz.map((k) => loc[PIEZAS2[k] * 3]);
  const ini = ((a0 * n + b0) * n + c0) * n + d0;
  t[ini] = 0;
  // cola de todos los estados (15·14·13·12·3⁴), por capas
  const cola = new Int32Array(15 * 14 * 13 * 12 * 81);
  cola[0] = ini;
  let fin = 1, max = 0;
  for (let q = 0; q < fin; q++) {
    let x = cola[q];
    const g = t[x] + 1;
    const d = x % n; x = (x - d) / n; const c = x % n; x = (x - c) / n; const b = x % n, a = (x - b) / n;
    for (let o = 0; o < mov.length; o += n) {
      const y = ((mov[o + a] * n + mov[o + b]) * n + mov[o + c]) * n + mov[o + d];
      if (t[y] < 0) { t[y] = g; cola[fin++] = y; max = g; }
    }
  }
  return { t, max, n: fin };
}

/** Fase 3: distancia de las cinco esquinas del patrón (10·9·8·7·6 posiciones × 3⁵ orientaciones). */
function tablaFase3() {
  const rango = new Int16Array(100000).fill(-1);
  /** @type {number[]} */
  const claves = [];
  for (let k = 0; k < 100000; k++) {
    const s = String(k).padStart(5, '0');
    if (new Set(s).size === 5) { rango[k] = claves.length; claves.push(k); }
  }
  const nP = claves.length, nM = MOVS3.length;
  // transiciones: posiciones -> posiciones y suma de orientaciones (en base 3, sin acarreo)
  const posT = new Int32Array(nP * nM), oriT = new Uint8Array(nP * nM);
  claves.forEach((k, i) => {
    const ps = [...String(k).padStart(5, '0')].map(Number);
    for (let m = 0; m < nM; m++) {
      let p2 = 0, o2 = 0;
      for (const p of ps) { const h = REG3.mov[m * 30 + p * 3]; p2 = p2 * 10 + ((h / 3) | 0); o2 = o2 * 3 + (h % 3); }
      posT[i * nM + m] = rango[p2]; oriT[i * nM + m] = o2;
    }
  });
  const suma = new Uint8Array(243 * 243);
  for (let a = 0; a < 243; a++) for (let b = 0; b < 243; b++) { let r = 0; for (let e = 1; e < 243; e *= 3) r += ((((a / e) | 0) + ((b / e) | 0)) % 3) * e; suma[a * 243 + b] = r; }
  const t = new Int8Array(nP * 243).fill(-1);
  let pi = 0, oi = 0;
  for (const g of PATRON3[0]) { const h = REG3.loc[g]; pi = pi * 10 + ((h / 3) | 0); oi = oi * 3 + (h % 3); }
  t[rango[pi] * 243 + oi] = 0;
  let n = 1, d = 0;
  for (let nuevos = 1; nuevos; d++) {
    nuevos = 0;
    // hacia delante mientras haya pocos hechos; después, hacia atrás (cada giro tiene su inverso en la lista)
    const atras = n > t.length / 2;
    for (let i = 0; i < nP; i++) for (let o = 0; o < 243; o++) {
      const x = i * 243 + o;
      if (atras ? t[x] >= 0 : t[x] !== d) continue;
      for (let m = 0; m < nM; m++) {
        const y = posT[i * nM + m] * 243 + suma[oriT[i * nM + m] * 243 + o];
        if (atras) { if (t[y] === d) { t[x] = d + 1; nuevos++; break; } } else if (t[y] < 0) { t[y] = d + 1; nuevos++; }
      }
    }
    n += nuevos;
  }
  return { t, rango, max: d - 1, n };
}

export function inicializarSolver() {
  if (TAB) return TAB.info;
  const t0 = Date.now();
  const a = tablaFase1(), b = PATRON2.map(tablaFase2), c = tablaFase3();
  TAB = {
    t1: a.t, t2: b.map((x) => x.t), t3: c.t, rango: c.rango,
    info: {
      ms: Date.now() - t0,
      bytes: a.t.length + b.reduce((s, x) => s + x.t.length, 0) + c.t.length + c.rango.byteLength,
      max: [a.max, ...b.map((x) => x.max), c.max], estados: [a.n, ...b.map((x) => x.n), c.n],
    },
  };
  return TAB.info;
}
export const solverInicializado = () => !!TAB;
const tablas = () => { inicializarSolver(); return /** @type {NonNullable<typeof TAB>} */ (TAB); };

// ---------- cotas ----------
/** Cota de la fase 1 para una cara: v[b + k] = hueco de su pegatina k. @param {Int8Array} t @param {Uint8Array} v @param {number} b */
function cota1(t, v, b) {
  let h = 0;
  for (let k = 0; k < 5; k++) {
    const r = v[b + k] * 60;
    const d = t[ROTI[r + v[b + (k + 1) % 5]] * 3600 + ROTI[r + v[b + (k + 2) % 5]] * 60 + ROTI[r + v[b + (k + 3) % 5]]];
    if (d > h) h = d;
  }
  return h;
}
/** @param {Int8Array[]} t @param {Uint8Array} v @param {number} b */
function cota2(t, v, b) {
  const x = ((v[b + 1] * 45 + v[b + 2]) * 45 + v[b + 3]);
  const p = t[0][v[b] * 91125 + x], q = t[1][x * 45 + v[b + 4]];
  return p > q ? p : q;
}
/** Piezas de cada patrón de la fase 3 (índices en PIEZAS3) y su pegatina. */
const IND3 = PATRON3.map((pp) => pp.map((g) => PIEZAS3.indexOf((g / 3) | 0)));
const PEG3 = PATRON3.map((pp) => pp.map((g) => g % 3));
/** CONV3[k][j·30 + hueco local de la pegatina 0] = hueco local en la tabla del patrón 0 */
const CONV3 = PATRON3.map((_, k) => {
  const r = new Uint8Array(150);
  for (let j = 0; j < 5; j++) for (let h = 0; h < 30; h++) r[j * 30 + h] = DESHACE3[k][h - (h % 3) + ((h + PEG3[k][j]) % 3)];
  return r;
});
const DIV3 = Uint8Array.from({ length: 30 }, (_, i) => (i / 3) | 0), MOD3 = Uint8Array.from({ length: 30 }, (_, i) => i % 3);
/** @param {Int8Array} t @param {Int16Array} rango @param {Uint8Array} v @param {number} b @param {number} tope basta con saber si lo pasa */
function cota3(t, rango, v, b, tope) {
  let h = 0;
  for (let k = 0; k < 3; k++) {
    const ind = IND3[k], conv = CONV3[k];
    let p = 0, o = 0;
    for (let j = 0; j < 5; j++) { const x = conv[j * 30 + v[b + ind[j]]]; p = p * 10 + DIV3[x]; o = o * 3 + MOD3[x]; }
    const d = t[rango[p] * 243 + o];
    if (d > h) { h = d; if (h > tope) return h; }
  }
  return h;
}

/** ¿Se puede poner la cara f después de la `ultima`? (dos caras que conmutan, en un solo orden) @param {number} ultima @param {number} f */
const sigue = (ultima, f) => ultima < 0 || (f !== ultima && (f > ultima || ADY[f * 12 + ultima] === 1));

/** Contador de nodos con avisos de progreso. @typedef {{ n: number, avisar: (() => void) | null, siguiente: number }} Cuenta */

/**
 * Todas las secuencias de exactamente `lim` giros que llevan a cota 0 (y no antes), una a una a `alEncontrar`
 * (que devuelve true para parar).
 * @param {{ v0: Uint8Array, movs: number[], mov: Uint8Array, n: number, cota: (v: Uint8Array, b: number, tope: number) => number,
 *   lim: number, ultima: number, nodosMax: number, cuenta: Cuenta, alEncontrar: (camino: number[]) => boolean }} o
 * @returns {boolean} true si se ha parado (por alEncontrar o por los nodos)
 */
function buscar({ v0, movs, mov, n, cota, lim, ultima, nodosMax, cuenta, alEncontrar }) {
  const np = v0.length;
  const pila = new Uint8Array((lim + 1) * np);
  pila.set(v0);
  /** @type {number[]} */
  const camino = [];
  const tope = cuenta.n + nodosMax;
  /** @param {number} g @param {number} ult @returns {boolean} */
  const dfs = (g, ult) => {
    const b = g * np, s = b + np;
    for (let i = 0; i < movs.length; i++) {
      const f = movs[i] >> 2;
      if (!sigue(ult, f)) { i |= 3; continue; }
      const o = i * n;
      for (let j = 0; j < np; j++) pila[s + j] = mov[o + pila[b + j]];
      if (++cuenta.n > tope) return true;
      if ((cuenta.n & 4095) === 0) siCancelada();
      if (cuenta.avisar && cuenta.n >= cuenta.siguiente) cuenta.avisar();
      const resto = lim - g - 1;
      const h = cota(pila, s, resto);
      if (h > resto) continue;
      camino.push(movs[i]);
      if (h === 0) {
        // (resuelto antes de tiempo: ya salió con un límite menor)
        if (resto === 0 && alEncontrar(camino.slice())) return true;
      } else if (dfs(g + 1, f)) return true;
      camino.pop();
    }
    return false;
  };
  const h0 = cota(pila, 0, lim);
  if (h0 > lim) return false;
  if (lim === 0) return alEncontrar([]);
  return h0 === 0 ? false : dfs(0, ultima);
}

/** @param {Uint8Array} sl @param {number[]} movs */
function aplicarMovs(sl, movs) {
  const r = sl.slice();
  for (const m of movs) for (let p = 0; p < 20; p++) r[p] = MOV[m * 60 + r[p]];
  return r;
}
/** El primer giro permitido tras un camino: su última cara (o −1). @param {number[]} c */
const ultimaCara = (c) => (c.length ? c[c.length - 1] >> 2 : -1);

/**
 * Une los giros de la misma cara separados solo por caras que conmutan con ella; cada giro lleva su fase.
 * @param {{ m: number, fase: number }[]} lista
 */
export function simplificar(lista) {
  /** @type {{ m: number, fase: number }[]} */
  let r = lista;
  for (let cambio = true; cambio;) {
    cambio = false;
    /** @type {{ m: number, fase: number }[]} */
    const out = [];
    for (const x of r) {
      const f = x.m >> 2;
      let j = out.length - 1;
      while (j >= 0 && out[j].m >> 2 !== f && !ADY[(out[j].m >> 2) * 12 + f]) j--;
      if (j >= 0 && out[j].m >> 2 === f) {
        const q = ((out[j].m & 3) + (x.m & 3) + 2) % 5;
        if (q) out[j] = { m: f * 4 + q - 1, fase: out[j].fase }; else out.splice(j, 1);
        cambio = true;
      } else out.push(x);
    }
    r = out;
  }
  return r;
}

/**
 * Resuelve un estado (posición y orientación de las 20 esquinas; alcanzable).
 * @param {{ perm: number[], ori: number[] }} est
 * @param {{ alProgreso?: (fraccion: number) => void, presupuesto?: Partial<typeof PRESUPUESTO> }} [opciones]
 * @returns {{ movs: number[], fases: { nombre: string, grupo: string, inicio: number, fin: number }[], nodos: number, metodo: 'directa' | 'fases' }}
 */
export function resolverKilominx(est, opciones = {}) {
  const { t1, t2, t3, rango } = tablas();
  const P = { ...PRESUPUESTO, ...(opciones.presupuesto || {}) };
  const sl = new Uint8Array(20);
  est.perm.forEach((id, p) => { sl[id] = p * 3 + est.ori[p]; });
  const total = P.directa + P.nodos1 + P.nodos2 + P.nodos3;
  /** @type {Cuenta} */
  const cuenta = { n: 0, siguiente: 0, avisar: null };
  let hechos = 0; // nodos de las partes ya terminadas, aunque no los hayan gastado todos
  const { alProgreso } = opciones;
  let inicioParte = 0;
  if (alProgreso) cuenta.avisar = () => { cuenta.siguiente = cuenta.n + total / 60; alProgreso(Math.min(1, (hechos + cuenta.n - inicioParte) / total)); };
  const acabaParte = (/** @type {number} */ nodos) => { hechos += nodos; inicioParte = cuenta.n; };
  const c1 = (/** @type {Uint8Array} */ v, /** @type {number} */ b) => cota1(t1, v, b);
  const c2 = (/** @type {Uint8Array} */ v, /** @type {number} */ b) => cota2(t2, v, b);
  const c3 = (/** @type {Uint8Array} */ v, /** @type {number} */ b, /** @type {number} */ tope) => cota3(t3, rango, v, b, tope);

  // 0) búsqueda directa (IDA* con las 12 caras a la vez): los estados a pocos giros, con su solución más corta
  const v12 = Uint8Array.from(CORROS.flat(), (g) => imagen(sl, g));
  const cota12 = (/** @type {Uint8Array} */ v, /** @type {number} */ b, /** @type {number} */ tope) => {
    let h = 0;
    for (let c = 0; c < 60; c += 5) { const d = cota1(t1, v, b + c); if (d > h) { h = d; if (h > tope) break; } }
    return h;
  };
  /** @type {number[] | null} */
  let directa = null;
  for (let lim = cota12(v12, 0, 99); !directa && cuenta.n < P.directa; lim++) {
    buscar({ v0: v12, movs: MOVS1, mov: MOV, n: 60, cota: cota12, lim, ultima: -1, nodosMax: P.directa - cuenta.n, cuenta, alEncontrar: (c) => { directa = c; return true; } });
  }
  if (directa) {
    const m = /** @type {number[]} */ (directa);
    return { movs: m, fases: m.length ? [{ nombre: 'Solución directa', grupo: 'base', inicio: 0, fin: m.length }] : [], nodos: cuenta.n, metodo: 'directa' };
  }
  acabaParte(P.directa);

  // 1) soluciones de la primera cara, en las 12, de la más corta en adelante
  /** @type {{ c: number, movs: number[] }[]} */
  const primeras = [];
  const v1 = CORROS.map((g) => Uint8Array.from(g, (x) => imagen(sl, x)));
  const fin1 = cuenta.n + P.nodos1;
  for (let lim = Math.min(...v1.map((v) => c1(v, 0))); !primeras.length || (primeras.length < P.primeras && cuenta.n < fin1); lim++) {
    for (let c = 0; c < 12 && primeras.length < P.primeras; c++) {
      // (mientras no haya ninguna, sin tope: siempre se encuentra)
      const nodosMax = primeras.length ? Math.max(0, fin1 - cuenta.n) : Infinity;
      buscar({ v0: v1[c], movs: MOVS1, mov: MOV, n: 60, cota: c1, lim, ultima: -1, nodosMax, cuenta, alEncontrar: (m) => { primeras.push({ c, movs: m }); return primeras.length >= P.primeras; } });
    }
  }
  acabaParte(P.nodos1);

  // 2) segundo bloque: con la primera cara abajo, en sus cinco giros (cada uno deja otras tres caras para el final)
  /** @type {{ a: { c: number, movs: number[] }, marco: number, v2: Uint8Array, v3: Uint8Array, h: number }[]} */
  const inicios = [];
  for (const a of primeras) {
    const s = aplicarMovs(sl, a.movs);
    for (let k = 0; k < 5; k++) {
      const x = CORROS[a.c][k]; // piezas: x hace de BASE
      const marco = imagen(s, x); // posiciones: dónde está ahora
      const local = (/** @type {number} */ p, /** @type {Uint8Array} */ loc) => loc[ROTI[marco * 60 + imagen(s, ROT[x * 60 + p * 3])]];
      const v2 = Uint8Array.from(PIEZAS2, (p) => local(p, REG2.loc));
      inicios.push({ a, marco, v2, v3: Uint8Array.from(TODAS, (p) => ROTI[marco * 60 + imagen(s, ROT[x * 60 + p * 3])]), h: a.movs.length + c2(v2, 0) });
    }
  }
  /** @type {{ i: typeof inicios[number], movs: number[], v: Uint8Array, g: number, h: number }[]} */
  const segundas = [];
  const fin2 = cuenta.n + P.nodos2;
  for (let T = inicios.reduce((x, i) => Math.min(x, i.h), 99); !segundas.length || (segundas.length < P.segundas && cuenta.n < fin2); T++) {
    for (const i of inicios) {
      if (i.h > T) continue;
      if (segundas.length >= P.segundas) break;
      const nodosMax = segundas.length ? Math.max(0, fin2 - cuenta.n) : Infinity;
      buscar({
        v0: i.v2, movs: MOVS2, mov: REG2.mov, n: 45, cota: c2, lim: T - i.a.movs.length, ultima: -1, nodosMax, cuenta,
        alEncontrar: (m) => {
          const s = aplicarMovs(i.v3, m);
          const v = Uint8Array.from(PIEZAS3, (p) => REG3.loc[s[p]]);
          segundas.push({ i, movs: m, v, g: T, h: T + c3(v, 0, 99) });
          return segundas.length >= P.segundas;
        },
      });
    }
  }
  acabaParte(P.nodos2);

  // 3) tres caras: por longitud total, en todas las combinaciones que pueden darla. La primera que sale es la más corta.
  segundas.sort((x, y) => x.h - y.h || y.g - x.g);
  /** @type {{ s: typeof segundas[number], movs: number[] } | null} */
  let mejor = null;
  const fin3 = cuenta.n + P.nodos3;
  for (let T = segundas[0].h; !mejor && cuenta.n < fin3; T++) {
    for (const s of segundas) {
      if (s.h > T || mejor || cuenta.n >= fin3) break;
      buscar({ v0: s.v, movs: MOVS3, mov: REG3.mov, n: 30, cota: c3, lim: T - s.g, ultima: ultimaCara(s.movs), nodosMax: fin3 - cuenta.n, cuenta, alEncontrar: (m) => { mejor = { s, movs: m }; return true; } });
    }
  }
  // (sin presupuesto y sin solución: la combinación más prometedora, hasta el final)
  for (let lim = segundas[0].h - segundas[0].g; !mejor; lim++) {
    const s = segundas[0];
    buscar({ v0: s.v, movs: MOVS3, mov: REG3.mov, n: 30, cota: c3, lim, ultima: -1, nodosMax: Infinity, cuenta, alEncontrar: (m) => { mejor = { s, movs: m }; return true; } });
  }
  if (alProgreso) alProgreso(1);

  const { s, movs: m3 } = /** @type {{ s: typeof segundas[number], movs: number[] }} */ (mejor);
  // de los giros con la primera cara abajo a los del puzzle como está puesto
  const traducir = (/** @type {number} */ m) => ROT_CARA[s.i.marco * 12 + (m >> 2)] * 4 + (m & 3);
  const lista = simplificar([
    ...s.i.a.movs.map((m) => ({ m, fase: 0 })),
    ...s.movs.map((m) => ({ m: traducir(m), fase: 1 })),
    ...m3.map((m) => ({ m: traducir(m), fase: 2 })),
  ]);
  /** @type {{ nombre: string, grupo: string, inicio: number, fin: number }[]} */
  const fases = [];
  ['base', 'f2l', 'ultima'].forEach((grupo, k) => {
    // (un giro unido queda en la fase del primero: los trozos siguen en orden)
    const fin = lista.reduce((u, x, i) => (x.fase <= k ? i + 1 : u), 0), inicio = fases.length ? fases[fases.length - 1].fin : 0;
    if (fin > inicio) fases.push({ nombre: NOMBRES_FASE[k], grupo, inicio, fin });
  });
  return { movs: lista.map((x) => x.m), fases, nodos: cuenta.n, metodo: 'fases' };
}
