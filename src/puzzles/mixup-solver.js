// @ts-check
// Solver del Mixup Cube 3x3x3 (docs/decisiones/otros.md). Dos fases:
//  1. Forma: la secuencia más corta (o casi) que devuelve la forma de cubo Y deja un cubo que un 3x3 sabe resolver: los
//     centros como en un cubo girado entero, un número par de aristas volteadas y la paridad de siempre. Una de cada 120
//     maneras de volver al cubo lo cumple, así que las «paridades» del Mixup no necesitan algoritmos aparte.
//     Búsqueda IDA* con la distancia EXACTA a la forma de cubo de las 76 millones de formas (18 sobre 6 sitios para los
//     centros × 2¹² aristas cruzadas o no), guardada por simetría en una tabla de ~2 MB.
//  2. El solver del 3x3 (Kociemba, cubo3.js), sin tocar.
// Los presupuestos son de nodos, nunca de tiempo.

import cubo3 from './cubo3.js';
import { siCancelada } from '../core/cancelacion.js';
import { crearBusquedaCorta } from '../core/busqueda-corta.js';
import { piezasCubo } from './cubo-comun.js';
import { FACETAS, HUECOS, NOMBRE_HUECO, DE_HUECO, GIROS, CAPAS, PERMS, RESUELTO, ROTACIONES, SIMETRIAS, permutar, tipoEnHueco, tieneFormaDeCubo, leerGiro, nombreGiro } from './mixup-geo.js';

/** @import { EstadoPegatinas, Movimiento } from '../core/tipos.js' */

const bits = (/** @type {number} */ m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

// ---------- simplificar ----------
/** Capas de cada eje, de menos a más: [lado −, medio, lado +], y la rotación de 90° del cubo entero sobre él (como la capa del medio). */
const CAPAS_EJE = [['L', 'M', 'R'], ['D', 'E', 'U'], ['B', 'S', 'F']];
const NORMALES = Object.fromEntries(Object.entries(CAPAS).filter(([, c]) => c.lado).map(([n, c]) => [n, [0, 1, 2].map((k) => (k === c.eje ? c.lado : 0))]));
/** Cómo se llama una capa (y si cambia de sentido) tras una rotación del cubo entero dada por adónde va cada eje. */
/** @typedef {number[][]} Marco  marco[k] = dirección a la que ha ido el eje k */
/** @param {Marco} R @param {number[]} v */
const llevar = (R, v) => [0, 1, 2].map((i) => R[0][i] * v[0] + R[1][i] * v[1] + R[2][i] * v[2]);
/**
 * Junta los giros de la misma capa y quita los que solo giran el cubo entero (M con L y R', por ejemplo): en cada tramo de
 * un mismo eje deja los menos giros posibles, y lo de después se cambia de nombre como si el cubo se hubiera girado.
 * El resultado deja el mismo estado salvo una rotación del cubo entero.
 * @param {Movimiento[]} movs @returns {Movimiento[]}
 */
export function simplificar(movs) {
  /** giros de cada capa en octavos, en sentido del eje positivo @type {Array<{ eje: number, v: number[] }>} */
  let tramos = [];
  for (const m of movs) {
    const { capa, octavos } = leerGiro(m), { eje, lado, signo } = CAPAS[capa];
    let t = tramos[tramos.length - 1];
    if (!t || t.eje !== eje) tramos.push(t = { eje, v: [0, 0, 0] });
    t.v[lado + 1] = (t.v[lado + 1] + signo * octavos + 8) % 8;
  }
  for (let cambia = true; cambia;) {
    cambia = false;
    for (let i = 0; i < tramos.length; i++) {
      const { eje, v } = tramos[i];
      const cuantos = (/** @type {number} */ g) => v.filter((x) => (x - g + 8) % 8).length;
      let g = 0; // octavos que se quitan a las tres capas (un giro del cubo entero)
      for (const k of [2, 4, 6]) if (cuantos(k) < cuantos(g)) g = k;
      if (g) {
        tramos[i] = { eje, v: v.map((x) => (x - g + 8) % 8) };
        // lo de después se hacía con el cubo girado g: ahora, sin girar
        const a = -g * (Math.PI / 4), c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), j = (eje + 1) % 3, k = (eje + 2) % 3;
        /** @type {Marco} */
        const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        R[eje][eje] = 1; R[j][j] = c; R[j][k] = s; R[k][k] = c; R[k][j] = -s;
        tramos = tramos.map((t, n) => {
          if (n <= i) return t;
          const d = R[t.eje], e2 = d.findIndex((x) => x !== 0);
          return { eje: e2, v: d[e2] > 0 ? t.v : [(8 - t.v[2]) % 8, (8 - t.v[1]) % 8, (8 - t.v[0]) % 8] };
        });
        cambia = true;
      }
    }
    const antes = tramos.length;
    /** @type {typeof tramos} */
    const r = [];
    for (const t of tramos) {
      if (t.v.every((x) => !x)) continue;
      const u = r[r.length - 1];
      if (u && u.eje === t.eje) u.v = u.v.map((x, k) => (x + t.v[k]) % 8); else r.push({ eje: t.eje, v: t.v.slice() });
    }
    tramos = r;
    if (r.length !== antes) cambia = true;
  }
  return tramos.flatMap(({ eje, v }) => v.flatMap((x, k) => { const capa = CAPAS_EJE[eje][k]; return x ? [nombreGiro(capa, CAPAS[capa].signo > 0 ? x : 8 - x)] : []; }));
}

// ---------- formas: máscaras de 18 bits (centros) y de aristas cruzadas ----------
/** Efecto de una permutación de facetas en los huecos: de dónde viene cada uno y si cambia la dirección de referencia. @param {ArrayLike<number>} P */
function efectoEnHuecos(P) {
  const de = new Int8Array(18);
  let cambia = 0;
  for (let h = 0; h < 18; h++) {
    const o = P[DE_HUECO[h][0]];
    de[h] = FACETAS[o].hueco;
    if (DE_HUECO[de[h]].indexOf(o) % 2) cambia |= 1 << h;
  }
  /** máscara nueva de las mitades baja y alta de la vieja */
  const baja = new Int32Array(512), alta = new Int32Array(512);
  for (let x = 0; x < 512; x++) for (let h = 0; h < 18; h++) {
    if (de[h] < 9) { if ((x >> de[h]) & 1) baja[x] |= 1 << h; } else if ((x >> (de[h] - 9)) & 1) alta[x] |= 1 << h;
  }
  return { baja, alta, cambia };
}
const EFECTO = GIROS.map((m) => efectoEnHuecos(/** @type {number[]} */ (PERMS.get(m))));
/** @param {ArrayLike<number>} e @returns {[number, number]} centros y aristas cruzadas */
export function formaDe(e) {
  let c = 0, x = 0;
  for (let h = 0; h < 18; h++) { const t = tipoEnHueco(e, h); if (t === 0) c |= 1 << h; else if (t === 2) x |= 1 << h; }
  return [c, x];
}
/** @typedef {{ clase: Int16Array, simetria: Uint8Array, reps: Int32Array, tabla: Int8Array, sim: ReturnType<typeof efectoEnHuecos>[], comprimir: Uint16Array }} Tablas */
/** @type {Tablas | null} */
let TABLAS = null;
/** Distancia (giros) a la forma de cubo. @param {number} c @param {number} x @param {Tablas} t */
function distancia(c, x, t) {
  const k = t.clase[c], s = t.sim[t.simetria[c]];
  const y = ((s.baja[x & 511] | s.alta[x >> 9]) ^ s.cambia) & ~t.reps[k];
  return t.tabla[k * 4096 + comprime(t.comprimir, t.reps[k], y)];
}
/** Los bits de y en los 12 huecos que no son de la máscara c, seguidos. @param {Uint16Array} T @param {number} c @param {number} y */
function comprime(T, c, y) {
  const b = c & 511;
  return T[b * 512 + (y & 511)] | (T[(c >> 9) * 512 + (y >> 9)] << (9 - bits(b)));
}
export function crearTablas() {
  if (TABLAS) return TABLAS;
  const comprimir = new Uint16Array(512 * 512);
  for (let c = 0; c < 512; c++) for (let y = 0; y < 512; y++) {
    let r = 0, n = 0;
    for (let i = 0; i < 9; i++) if (!((c >> i) & 1)) r |= ((y >> i) & 1) << n++;
    comprimir[c * 512 + y] = r;
  }
  const sim = SIMETRIAS.map((s) => efectoEnHuecos(s.perm));
  const clase = new Int16Array(1 << 18).fill(-1), simetria = new Uint8Array(1 << 18);
  /** @type {number[]} */
  const lista = [];
  /** simetrías que dejan igual cada representante @type {number[][]} */
  const fijan = [];
  const mover = (/** @type {ReturnType<typeof efectoEnHuecos>} */ s, /** @type {number} */ m) => s.baja[m & 511] | s.alta[m >> 9];
  // inversa de cada simetría
  const inversa = SIMETRIAS.map((s) => SIMETRIAS.findIndex((t) => permutar(s.perm, t.perm).every((v, i) => v === i)));
  for (let c = 0; c < 1 << 18; c++) {
    if (clase[c] >= 0 || bits(c) !== 6) continue;
    const k = lista.push(c) - 1;
    fijan.push([]);
    sim.forEach((s, i) => { const d = mover(s, c); if (d === c) fijan[k].push(i); if (clase[d] < 0) { clase[d] = k; simetria[d] = inversa[i]; } });
  }
  const reps = Int32Array.from(lista), nEstados = reps.length * 4096;
  const tabla = new Int8Array(nEstados).fill(-1);
  /** @type {Tablas} */
  const t = { clase, simetria, reps, tabla, sim, comprimir };
  /** los 12 huecos de arista de cada representante: de comprimido a máscara */
  const expandir = (/** @type {number} */ c) => {
    const libres = [];
    for (let h = 0; h < 18; h++) if (!((c >> h) & 1)) libres.push(h);
    const r = new Int32Array(4096);
    for (let y = 1; y < 4096; y++) { const b = 31 - Math.clz32(y); r[y] = r[y ^ (1 << b)] | (1 << libres[b]); }
    return r;
  };
  let hechos = 0;
  /** Marca un estado y sus imágenes por las simetrías que dejan igual su representante. @param {number} k @param {number} y @param {number} d */
  const marcar = (k, y, d) => {
    for (const i of fijan[k]) {
      const s = sim[i], j = k * 4096 + comprime(comprimir, reps[k], (mover(s, y) ^ s.cambia) & ~reps[k]);
      if (tabla[j] < 0) { tabla[j] = d; hechos++; }
    }
  };
  marcar(clase[63], 0, 0);
  // Paso de cada clase con cada giro: sobre los 12 bits comprimidos es una permutación de bits y un XOR, así que basta con
  // guardarlo en dos trozos de 6 bits (bajo: 0–63; alto: 64–127) y juntarlos con otro XOR. (Tres veces más rápido.)
  const nM = GIROS.length, destino = new Int32Array(reps.length * nM), paso = new Int16Array(reps.length * nM * 128);
  const mascaras = Array.from(reps, expandir);
  for (let k = 0; k < reps.length; k++) for (let m = 0; m < nM; m++) {
    const g = EFECTO[m], cn = mover(g, reps[k]), kn = clase[cn], s = sim[simetria[cn]], r = reps[kn], o = (k * nM + m) * 128;
    const llega = (/** @type {number} */ y) => comprime(comprimir, r, (mover(s, (mover(g, mascaras[k][y]) ^ g.cambia) & ~cn) ^ s.cambia) & ~r);
    destino[k * nM + m] = kn * 4096;
    const cero = paso[o] = llega(0);
    for (let y = 1; y < 64; y++) {
      const i = 31 - Math.clz32(y), resto = y ^ (1 << i);
      paso[o + y] = resto ? paso[o + resto] ^ paso[o + (1 << i)] ^ cero : llega(y);
      paso[o + 64 + y] = resto ? paso[o + 64 + resto] ^ paso[o + 64 + (1 << i)] : llega(y << 6) ^ cero;
    }
  }
  for (let d = 0; hechos < nEstados; d++) {
    const atras = hechos > nEstados / 3, antes = hechos;
    for (let k = 0; k < reps.length; k++) for (let y = 0; y < 4096; y++) {
      const p = tabla[k * 4096 + y];
      if (atras ? p >= 0 : p !== d) continue;
      for (let m = 0, i = k * nM, o = i * 128; m < nM; m++, i++, o += 128) {
        const z = paso[o + (y & 63)] ^ paso[o + 64 + (y >> 6)], v = tabla[destino[i] + z];
        if (atras) { if (v === d) { marcar(k, mascaras[k][y], d + 1); break; } } else if (v < 0) marcar(destino[i] >> 12, mascaras[destino[i] >> 12][z], d + 1);
      }
    }
    if (hechos === antes) break; // (lo que quede no se alcanza: el test comprueba que no queda nada)
  }
  return (TABLAS = t);
}
export const tablasListas = () => !!TABLAS;

// ---------- cerca del resuelto ----------
const CORTA = crearBusquedaCorta({
  resuelto: RESUELTO, radio: 2, alcance: 2,
  giros: GIROS.map((m) => { const { capa, octavos } = leerGiro(m); return { nombre: m, perm: /** @type {number[]} */ (PERMS.get(m)), eje: CAPAS[capa].eje, inverso: nombreGiro(capa, 8 - octavos) }; }),
});

// ---------- fase 1 ----------
const P_GIROS = GIROS.map((m) => /** @type {number[]} */ (PERMS.get(m)));
/** Giros que cambian la forma: los de 45° y 135°. Un camino acaba en uno de ellos (los demás son ya de la fase 2). */
const DEFORMA = GIROS.map((m) => leerGiro(m).octavos % 2 === 1);
/** Centros (los seis colores de las caras) de las 24 orientaciones de un cubo. */
const CENTROS_BIEN = new Set(ROTACIONES.map((P) => permutar(RESUELTO, P).filter((_, i) => i < 54 && i % 9 === 4).join('')));
/** ¿Es un estado que resuelve un 3x3? @param {ArrayLike<number>} e con forma de cubo */
export function esDe3x3(e) {
  let c = '';
  for (let i = 4; i < 54; i += 9) c += e[i];
  return CENTROS_BIEN.has(c) && /** @type {NonNullable<typeof cubo3.validar>} */ (cubo3.validar)(Array.from(e).slice(0, 54)).valido;
}

// ---------- con forma de cubo pero no de 3x3: secuencias que lo arreglan ----------
// Lo que un 3x3 no puede cambiar de un cubo: el orden de los centros, la suma de volteos de las aristas (con el criterio de
// Kociemba) y la paridad de esquinas y aristas juntas. Son 720·2·2 clases; las 24 de un cubo girado entero son buenas. Cerca
// de la forma de cubo la distancia a la forma no guía hacia una buena (una arista volteada está a distancia 0 y necesita
// 8 giros), así que se sabe de antemano, para cada clase, el arreglo más corto con unas secuencias que vuelven al cubo.
/** Faceta de la primera letra de cada hueco de arista (UR → la de U) y la otra. */
const PEGATINAS_ARISTA = HUECOS.slice(6).map((d, k) => {
  const i = DE_HUECO[k + 6].filter((j) => j < 54), u = HUECOS[NOMBRE_HUECO.indexOf(NOMBRE_HUECO[k + 6][0])];
  const primera = i.findIndex((j) => FACETAS[j].u[0] * u[0] + FACETAS[j].u[1] * u[1] + FACETAS[j].u[2] * u[2] > 0.1);
  return [i[primera], i[1 - primera]];
});
const PEGATINAS_ESQUINA = /** @type {number[][]} */ (piezasCubo(3).esquinas);
const par = (/** @type {number[]} */ a) => { let s = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[j] < a[i]) s ^= 1; return s; };
const mascara = (/** @type {ArrayLike<number>} */ e, /** @type {number[]} */ q) => q.reduce((m, i) => m | (1 << e[i]), 0);
/** Clase: los seis centros, el volteo y la paridad. @param {ArrayLike<number>} e con forma de cubo */
export function claseDe(e) {
  let centros = '', volteo = 0;
  for (let i = 4; i < 54; i += 9) centros += e[i];
  const aristas = PEGATINAS_ARISTA.map((q) => {
    const m = mascara(e, q), k = PEGATINAS_ARISTA.findIndex((r) => mascara(RESUELTO, r) === m);
    if (e[q[0]] !== RESUELTO[PEGATINAS_ARISTA[k][0]]) volteo ^= 1;
    return k;
  });
  const esquinas = PEGATINAS_ESQUINA.map((q) => { const m = mascara(e, q); return PEGATINAS_ESQUINA.findIndex((r) => mascara(RESUELTO, r) === m); });
  return centros + volteo + (par(aristas) ^ par(esquinas));
}
/**
 * Bucles que cambian lo que no cambian los de tres giros: una arista volteada (wikiwiki.jp/rubik, sin sus tres últimos giros,
 * que son de 3x3) y los más cortos con un número IMPAR de giros de 45° (un BFS de encuentro no da ninguno de menos de 9):
 * sin uno así, dos aristas cambiadas no tienen arreglo.
 */
const BUCLES = ["E/' M' U2 M E/", "M/ U B F E// B F U' M/'", "M/ U S' F2 M// B2 S U' M/'", "M/ E/ M/ S/ E/ S/' M/' E//' M/'", "M/ E/ M E/ S/ E/' M' E/' M/'", "M/ E F U2 M/ D2 F' E' M/'"];
/** @type {Array<Map<string, string>> | null} */
let NOMBRES = null;
/** Nombre de cada giro visto desde cada una de las 48 simetrías (en el orden de SIMETRIAS). */
export function nombresPorSimetria() {
  if (NOMBRES) return NOMBRES;
  const porPerm = new Map(GIROS.map((m) => [/** @type {number[]} */ (PERMS.get(m)).join(), m]));
  return (NOMBRES = SIMETRIAS.map((s) => {
    const inv = s.perm.map((_, i) => s.perm.indexOf(i));
    return new Map(GIROS.map((m) => [m, /** @type {string} */ (porPerm.get(permutar(permutar(inv, /** @type {number[]} */ (PERMS.get(m))), s.perm).join()))]));
  }));
}
/** Cada arreglo: sus giros y lo que hace con la clase (de dónde viene cada centro, volteo y paridad). */
/** @typedef {{ movs: string[], de: number[], volteo: number, paridad: number }} Arreglo */
/** @typedef {Map<string, { giros: number, arreglo: Arreglo | null, sigue: string }>} Arreglos */
/** @type {Arreglos | null} */
let ARREGLOS = null;
/** @returns {Arreglos} */
export function crearArreglos() {
  if (ARREGLOS) return ARREGLOS;
  /** @type {Map<string, Arreglo>} */
  const unicos = new Map();
  const probar = (/** @type {string[]} */ movs) => {
    const e = movs.reduce((x, m) => permutar(x, /** @type {number[]} */ (PERMS.get(m))), RESUELTO);
    if (!tieneFormaDeCubo(e)) return;
    const k = claseDe(e), ya = unicos.get(k);
    if (!ya || ya.movs.length > movs.length) unicos.set(k, { movs, de: [...k.slice(0, 6)].map(Number), volteo: Number(k[6]), paridad: Number(k[7]) });
  };
  const medias = GIROS.filter((_, i) => DEFORMA[i]);
  for (const m of GIROS) if (/^[MES]/.test(m)) probar([m]);
  for (const a of medias) for (const g of GIROS) for (const b of medias) if (g[0] !== a[0] && a[0] === b[0]) probar([a, g, b]);
  for (const b of BUCLES) for (const s of nombresPorSimetria()) probar(b.split(' ').map((m) => /** @type {string} */ (s.get(m))));
  const lista = [...unicos.values()].sort((a, b) => a.movs.length - b.movs.length);
  // desde las clases buenas hacia atrás, por número de giros (Dijkstra con una cola por longitud)
  /** @type {Arreglos} */
  const r = new Map();
  /** @type {string[][]} */
  const colas = [ROTACIONES.map((P) => claseDe(permutar(RESUELTO, P)))];
  for (const k of colas[0]) r.set(k, { giros: 0, arreglo: null, sigue: k });
  for (let d = 0; d < colas.length; d++) for (const k of colas[d] || []) {
    if (/** @type {{ giros: number }} */ (r.get(k)).giros !== d) continue;
    for (const a of lista) {
      // la clase j tal que el arreglo la lleva a k
      const j = [0, 0, 0, 0, 0, 0];
      a.de.forEach((o, i) => { j[o] = Number(k[i]); });
      const clave = j.join('') + (Number(k[6]) ^ a.volteo) + (Number(k[7]) ^ a.paridad), g = d + a.movs.length, ya = r.get(clave);
      if (ya && ya.giros <= g) continue;
      r.set(clave, { giros: g, arreglo: a, sigue: k });
      (colas[g] ||= []).push(clave);
    }
  }
  return (ARREGLOS = r);
}
const MAX_CUBOS = 300;
/** De varias maneras de volver a un cubo, las más cortas contando su arreglo. @param {EstadoPegatinas} e0 @param {number[][]} caminos */
function arreglar(e0, caminos) {
  const A = crearArreglos();
  return caminos.map((camino) => {
    let e = e0;
    for (const k of camino) e = permutar(e, P_GIROS[k]);
    const movs = camino.map((k) => GIROS[k]);
    for (let a = A.get(claseDe(e)); a && a.arreglo; a = A.get(a.sigue)) for (const m of a.arreglo.movs) { movs.push(m); e = permutar(e, /** @type {number[]} */ (PERMS.get(m))); }
    return { movs, e };
  }).sort((a, b) => a.movs.length - b.movs.length);
}
/** Arreglos directos que se pasan al 3x3: los que dejan menos pegatinas fuera de su cara. */
const MAX_DIRECTOS = 4;
/**
 * Con forma de cubo, el arreglo desde ahí mismo, visto desde las simetrías del cubo: la tabla guarda uno por clase, que voltea o
 * cambia unas piezas concretas, y la que sobra puede ser otra. Primero, los que dejan el cubo más ordenado.
 * @param {EstadoPegatinas} e0
 */
function arreglosDirectos(e0) {
  const [{ movs }] = arreglar(e0, [[]]);
  /** @type {Map<string, { movs: Movimiento[], e: EstadoPegatinas, fuera: number }>} */
  const r = new Map();
  for (const s of nombresPorSimetria()) {
    const ms = movs.map((m) => /** @type {string} */ (s.get(m)));
    const e = ms.reduce((x, m) => permutar(x, /** @type {number[]} */ (PERMS.get(m))), e0), clave = e.join('');
    if (r.has(clave) || !tieneFormaDeCubo(e) || !esDe3x3(e)) continue;
    let fuera = 0;
    for (let i = 0; i < 54; i++) if (e[i] !== e[i - (i % 9) + 4]) fuera++;
    r.set(clave, { movs: ms, e, fuera });
  }
  return [...r.values()].sort((a, b) => a.fuera - b.fuera).slice(0, MAX_DIRECTOS).map(({ movs: m, e }) => ({ movs: m, e }));
}
export const PRESUPUESTO = { candidatos: 8, nodosForma: 1_500_000, nodosCara: 3_000, objetivo: 18, giros: 40 };
// tras un giro no vale otro de la misma capa ni, en el mismo eje, uno de una capa anterior (conmutan: basta un orden)
const ORDEN = GIROS.map((m) => { const { eje, lado } = CAPAS[leerGiro(m).capa]; return eje * 4 + lado + 1; });
const SIGUIENTES = GIROS.map((_, a) => GIROS.map((_g, b) => b).filter((b) => ORDEN[b] >> 2 !== ORDEN[a] >> 2 || ORDEN[b] > ORDEN[a]));
const TODOS = GIROS.map((_, i) => i);

/**
 * Secuencias cortas que dejan un estado de 3x3, de menos a más giros.
 * @param {EstadoPegatinas} e0 @param {typeof PRESUPUESTO} [op]
 * @returns {{ candidatos: Array<{ movs: Movimiento[], e: EstadoPegatinas }>, nodos: number, minimo: number }}
 */
export function volverAlCubo(e0, op = PRESUPUESTO) {
  const t = crearTablas(), [c0, x0] = formaDe(e0);
  /** @type {Array<{ movs: Movimiento[], e: EstadoPegatinas }>} */
  const candidatos = [];
  const vistos = new Set();
  let nodos = 0;
  if (tieneFormaDeCubo(e0) && esDe3x3(e0)) candidatos.push({ movs: [], e: e0 });
  const h0 = distancia(c0, x0, t);
  /** @type {number[]} */
  const camino = [];
  /** primeras maneras de volver a un cubo, valga o no @type {number[][]} */
  const cubos = tieneFormaDeCubo(e0) ? [[]] : [];
  const basta = () => candidatos.length >= op.candidatos || nodos >= op.nodosForma;
  /** @param {number} c @param {number} x @param {number} quedan */
  const buscar = (c, x, quedan) => {
    const ultimo = camino.length ? camino[camino.length - 1] : -1;
    for (const m of ultimo < 0 ? TODOS : SIGUIENTES[ultimo]) {
      if (quedan === 1 && !DEFORMA[m]) continue;
      const g = EFECTO[m], c2 = g.baja[c & 511] | g.alta[c >> 9], x2 = ((g.baja[x & 511] | g.alta[x >> 9]) ^ g.cambia) & ~c2;
      if ((++nodos & 1023) === 0) siCancelada();
      if (distancia(c2, x2, t) > quedan - 1) continue;
      camino.push(m);
      if (quedan > 1) buscar(c2, x2, quedan - 1);
      else {
        if (cubos.length < MAX_CUBOS) cubos.push(camino.slice());
        // primero, solo los centros (de dónde viene cada uno): 29 de cada 30 veces ya no vale
        let centros = '';
        for (let i = 4; i < 54; i += 9) { let j = i; for (let k = camino.length - 1; k >= 0; k--) j = P_GIROS[camino[k]][j]; centros += e0[j]; }
        if (CENTROS_BIEN.has(centros)) {
          let e = e0;
          for (const k of camino) e = permutar(e, P_GIROS[k]);
          const clave = e.join('');
          if (!vistos.has(clave)) { vistos.add(clave); if (esDe3x3(e)) candidatos.push({ movs: camino.map((k) => GIROS[k]), e }); }
        }
      }
      camino.pop();
      if (basta()) return;
    }
  };
  for (let L = Math.max(1, h0); L <= op.giros && !candidatos.length && nodos < op.nodosForma; L++) buscar(c0, x0, L);
  if (!candidatos.length && cubos.length) candidatos.push(...arreglar(e0, cubos).slice(0, op.candidatos));
  // con forma de cubo, también el arreglo desde ahí mismo: una arista volteada son 8 giros y no hace falta deshacer nada más
  if (candidatos[0]?.movs.length && tieneFormaDeCubo(e0)) candidatos.push(...arreglosDirectos(e0));
  return { candidatos, nodos, minimo: h0 };
}

/**
 * Solución de un estado posible.
 * @param {EstadoPegatinas} e @param {{ alProgreso?: (f: number) => void, presupuesto?: typeof PRESUPUESTO }} [opciones]
 * @returns {{ movs: Movimiento[], nodos: number }}
 */
export function resolverEstado(e, { alProgreso = () => {}, presupuesto = PRESUPUESTO } = {}) {
  const corta = CORTA.resolver(e);
  if (corta) return { movs: corta, nodos: 0 };
  const { candidatos, nodos } = volverAlCubo(e, presupuesto);
  alProgreso(0.4);
  /** @type {{ movs: Movimiento[], nodos: number } | null} */
  let mejor = null;
  candidatos.forEach((c, i) => {
    siCancelada();
    const r = /** @type {NonNullable<typeof cubo3.resolver>} */ (cubo3.resolver)(c.e.slice(0, 54), { objetivo: presupuesto.objetivo, msMax: Infinity, nodosMax: presupuesto.nodosCara });
    if (!r.ok) throw new Error(r.errores.join(' '));
    const movs = simplificar([...c.movs, ...r.movimientos]);
    if (!mejor || movs.length < mejor.movs.length) mejor = { movs, nodos };
    alProgreso(0.4 + (0.6 * (i + 1)) / candidatos.length);
  });
  if (!mejor) throw new Error('no se ha encontrado cómo volver a la forma de cubo');
  return mejor;
}
