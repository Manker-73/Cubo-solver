// Centros de los cubos grandes (5x5, 6x6, 7x7): giros, tablas de distancias y plan
// de la búsqueda (que está en nxn-haz.js).
//
//   E1  (todos los movimientos del grupo)  los centros de R y L a las caras R/L
//   E2  (eje R cualquiera; U, F, D, B solo caras exteriores o medias vueltas)
//       los de U y D a U/D (y con ello los de F y B a F/B)
//   E3  (caras exteriores y medias vueltas)  todos resueltos
//
// Cada órbita de centros (24 piezas) es una máscara de 24 bits; las posiciones
// se ordenan por grupos de caras: U/D (bits 0-7), R/L (8-15), F/B (16-23).
// Hay una tabla de distancias por tipo de órbita, etapa y juego de movimientos;
// en la E3 además una por cada grupo de caras y pareja de órbitas (70 x 70).

import { nombreMovimiento, invertirMovimientoNxN, simplificarNxN, CARAS } from './nxn.js';
import { aplicarPerm } from '../core/perm.js';
import { crearHaz } from './nxn-haz.js';

const popcount = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
const EJE = [0, 1, 2, 0, 1, 2];

const C = Array.from({ length: 25 }, () => new Int32Array(25));
for (let n = 0; n <= 24; n++) { C[n][0] = 1; for (let k = 1; k <= n; k++) C[n][k] = C[n - 1][k - 1] + (k <= n - 1 ? C[n - 1][k] : 0); }
const r70 = new Int8Array(256).fill(-1);
{ let k = 0; for (let x = 0; x < 256; x++) if (popcount(x) === 4) r70[x] = k++; }
const r16 = new Int16Array(65536).fill(-1);
{ let k = 0; for (let x = 0; x < 65536; x++) if (popcount(x) === 8) r16[x] = k++; }
// índice de cada etapa
// rango de una máscara de 24 bits con 8 bits a 1, por bytes: RB[k][bits ya vistos][byte]
const PC = new Int8Array(256); for (let x = 0; x < 256; x++) PC[x] = popcount(x);
const RB = [0, 1, 2].map((k) => Array.from({ length: 9 }, (_, t0) => {
  const T = new Int32Array(256);
  for (let x = 0; x < 256; x++) {
    let r = 0, t = t0;
    for (let i = 0; i < 8; i++) if (x & (1 << i)) { t++; if (t <= 8) r += C[8 * k + i][t]; }
    T[x] = r;
  }
  return T;
}));
const rango8 = (x) => { const b0 = x & 255, b1 = (x >>> 8) & 255, p0 = PC[b0]; return RB[0][0][b0] + RB[1][p0][b1] + RB[2][p0 + PC[b1]][x >>> 16]; };
const INDICE = [
  null,
  rango8,
  (x) => r16[(x & 255) | ((x >>> 16) << 8)],
  (x) => (r70[x & 255] * 70 + r70[(x >>> 8) & 255]) * 70 + r70[x >>> 16],
];
const TAM = [0, C[24][8], 12870, 343000];

/** BFS con costes 1 o 2 (cubos de Dial). perms: [{ T, coste }]. */
function bfs(tam, inicios, indice, perms) {
  const T = new Int8Array(tam).fill(-1);
  const cubos = [[], [], []];
  for (const s of inicios) { const k = indice(s); if (T[k] < 0) { T[k] = 0; cubos[0].push(s); } }
  for (let d = 0; cubos[d % 3].length || cubos[(d + 1) % 3].length || cubos[(d + 2) % 3].length; d++) {
    const actual = cubos[d % 3];
    cubos[d % 3] = [];
    for (const s of actual) {
      if (T[indice(s)] !== d) continue;
      for (const { T: P, coste } of perms) {
        const t = (P[s & 255] | P[256 + ((s >>> 8) & 255)] | P[512 + (s >>> 16)]) >>> 0;
        const k = indice(t);
        if (T[k] < 0 || T[k] > d + coste) { T[k] = d + coste; cubos[(d + coste) % 3].push(t); }
      }
    }
  }
  return T;
}

export function crearCentrosNxN(N, b, orbitas, paridad, conmutadores) {
  const n2 = N * N;
  const h = Math.floor(N / 2);
  const caraDe = (f) => Math.floor(f / n2);
  const orbs = orbitas.filter((o) => o.tipo === 'centros');
  const ordenCaras = [0, 3, 1, 4, 2, 5];
  const pos = orbs.map((o) => {
    const p = [];
    for (const f of ordenCaras) for (const pz of o.piezas) if (caraDe(pz[0]) === f) p.push(pz[0]);
    return p;
  });
  const bitsCara = (k, f) => { let x = 0; pos[k].forEach((s, j) => { if (caraDe(s) === f) x |= 1 << j; }); return x >>> 0; };
  const meta = (k, etapa) => (etapa === 1 ? bitsCara(k, 1) | bitsCara(k, 4)
    : etapa === 2 ? bitsCara(k, 0) | bitsCara(k, 3) : bitsCara(k, 0) | bitsCara(k, 1) | bitsCara(k, 2)) >>> 0;

  // ---- movimientos ----
  function crearMovimiento(nombres, cara, bloque, eje, v, coste, esCara) {
    let D = null;
    for (const nm of nombres) {
      const P = b.permDe(nm);
      const Dm = new Int32Array(P.length);
      for (let i = 0; i < P.length; i++) Dm[P[i]] = i;
      D = D ? D.map((x) => Dm[x]) : Dm; // destino tras el anterior y luego este
    }
    const T = pos.map((p) => {
      const idx = new Map(p.map((s, j) => [s, j]));
      const c = p.map((s) => idx.get(D[s]));
      const Tk = new Uint32Array(768);
      for (let k = 0; k < 3; k++) for (let x = 0; x < 256; x++) {
        let r = 0;
        for (let t = 0; t < 8; t++) if (x & (1 << t)) r |= 1 << c[k * 8 + t];
        Tk[k * 256 + x] = r >>> 0;
      }
      return { T: Tk, id: c.join(',') };
    });
    let flip = 0;
    if (paridad) { let e = b.estadoResuelto(); for (const nm of nombres) e = b.aplicarMovimiento(e, nm); flip = paridad.bits(e); }
    return { nombres, cara, bloque, eje, v, coste, esCara, flip, T: T.map((x) => x.T), id: T.map((x) => x.id) };
  }
  const MOVS = [];
  CARAS.forEach((c, f) => {
    for (let p = 1; p <= h; p++) for (const v of [1, 2, 3]) MOVS.push(crearMovimiento([nombreMovimiento(c, p, v)], f, f * 8 + p, EJE[f], v, 1, p === 1));
  });
  if (N >= 7) {
    // capa 3 suelta (no toca las órbitas de la capa 2)
    CARAS.forEach((c, f) => {
      for (const v of [1, 2, 3]) {
        const m = crearMovimiento([nombreMovimiento(c, 3, v), nombreMovimiento(c, 2, 4 - v)], f, f * 8 + 7, EJE[f], v, 2, false);
        m.capa3 = true;
        MOVS.push(m);
      }
    });
  }
  const ID0 = pos.map((p) => p.map((_, j) => j).join(','));
  const mueve = (m, k, x) => (m.T[k][x & 255] | m.T[k][256 + ((x >>> 8) & 255)] | m.T[k][512 + (x >>> 16)]) >>> 0;
  // juegos de movimientos de cada etapa (con bloques; la capa 3 suelta solo donde se dice)
  const bloque = (m) => !m.capa3;
  const J1 = (m) => bloque(m);
  const J2 = (m) => bloque(m) && (m.esCara || m.v === 2 || m.eje === 1);
  const J3 = (m) => bloque(m) && (m.esCara || m.v === 2);
  const permitido = (a, c) => !a || a.eje !== c.eje || c.bloque > a.bloque;

  // ---- plan: los haces de cada etapa ----
  const JUEGOS = [null, J1, J2, J3];
  let PLAN;
  if (N < 7) PLAN = JUEGOS.map((juego) => juego && [{ juego, pesos: orbs.map(() => 1) }]);
  else {
    // A (capa 2) con bloques; B (capa 3) después, con movimientos que no estropean lo hecho en A
    const grupo = (texto) => orbs.flatMap((o, k) => (o.nombre.includes(texto) ? [k] : []));
    const A = grupo('exteriores'), B = grupo('interiores');
    if (A.length !== 2 || B.length !== 2) throw new Error('nxn-centros: órbitas del 7x7 no encontradas');
    const haz = (juego, G) => ({ juego, pesos: orbs.map((_, k) => (G.includes(k) ? 1 : 0)), obligadas: G });
    PLAN = [null,
      [haz(J1, A), haz((m) => J2(m) || m.capa3, B)],
      [haz(J2, A), haz((m) => J3(m) || (m.capa3 && m.eje === 1), B)],
      [haz(J3, A), haz((m) => m.esCara || (m.capa3 && m.v === 2), B)],
    ];
  }

  // ---- tablas (por tipo de órbita, juego de movimientos y etapa) ----
  const cacheTablas = new Map();
  function tablaDe(k, movs, etapa, par = 0) {
    // con par != 0 (solo E2): la tabla incluye la paridad de las wings (bits de `par`): índice * 4 + paridad
    const firma = etapa + ':' + par + ':' + [...new Set(movs.map((m) => m.id[k] + '/' + m.coste + '/' + (m.flip & par)))].sort().join('|');
    if (!cacheTablas.has(firma)) {
      if (!par) {
        const perms = [...new Map(movs.map((m) => [m.id[k] + '/' + m.coste, { T: m.T[k], coste: m.coste }])).values()];
        cacheTablas.set(firma, bfs(TAM[etapa], [meta(k, etapa)], INDICE[etapa], perms));
      } else {
        const perms = [...new Map(movs.map((m) => [m.id[k] + '/' + m.coste + '/' + (m.flip & par), { T: m.T[k], coste: m.coste, f: m.flip & par }])).values()];
        const T = new Int8Array(TAM[etapa] * 4).fill(-1);
        const ind = INDICE[etapa];
        const cubos = [[meta(k, etapa)], [], []];
        T[ind(meta(k, etapa)) * 4] = 0;
        for (let d = 0; cubos[d % 3].length || cubos[(d + 1) % 3].length || cubos[(d + 2) % 3].length; d++) {
          const actual = cubos[d % 3];
          cubos[d % 3] = [];
          for (const s of actual) {
            const x = s & 0xffffff, pb = s >>> 24;
            if (T[ind(x) * 4 + pb] !== d) continue;
            for (const { T: P, coste, f } of perms) {
              const t = (P[x & 255] | P[256 + ((x >>> 8) & 255)] | P[512 + (x >>> 16)]) >>> 0;
              const p2 = pb ^ f;
              const j = ind(t) * 4 + p2;
              if (T[j] < 0 || T[j] > d + coste) { T[j] = d + coste; cubos[(d + coste) % 3].push((t | (p2 << 24)) >>> 0); }
            }
          }
        }
        cacheTablas.set(firma, T);
      }
    }
    return cacheTablas.get(firma);
  }
  /** Distancias de una pareja de órbitas en la E3, por grupo de caras (70 x 70 cada una). */
  function parejas(k1, k2, todos) {
    const movs = [...new Map(todos.map((m) => [m.id[k1] + '|' + m.id[k2], m])).values()];
    const res = [];
    for (let gr = 0; gr < 3; gr++) {
      const sh = 8 * gr;
      const T = new Int8Array(4900).fill(-1);
      const idx = (a, c) => r70[(a >>> sh) & 255] * 70 + r70[(c >>> sh) & 255];
      const m1 = meta(k1, 3), m2 = meta(k2, 3);
      const cubos = [[[m1, m2]], [], []];
      T[idx(m1, m2)] = 0;
      for (let d = 0; cubos[d % 3].length || cubos[(d + 1) % 3].length || cubos[(d + 2) % 3].length; d++) {
        const actual = cubos[d % 3];
        cubos[d % 3] = [];
        for (const [a, c] of actual) {
          if (T[idx(a, c)] !== d) continue;
          for (const m of movs) {
            const a2 = mueve(m, k1, a), c2 = mueve(m, k2, c);
            const j = idx(a2, c2);
            if (T[j] < 0 || T[j] > d + m.coste) { T[j] = d + m.coste; cubos[(d + m.coste) % 3].push([a2, c2]); }
          }
        }
      }
      res.push(T);
    }
    return res;
  }
  // Rotaciones del cubo entero, para empezar por otro par de caras:
  // se resuelve el estado girado (con los colores renombrados) y los movimientos
  // se traducen al sistema del usuario.
  const ROTS = (() => {
    const res = [];
    const nombres = CARAS.flatMap((c) => Array.from({ length: N - 1 }, (_, i) => i + 1).flatMap((p) => [1, 2, 3].map((v) => nombreMovimiento(c, p, v))));
    const resuelto = b.estadoResuelto();
    const giros = [null, b.geo.rot.z, b.geo.rot.y];
    for (const P of giros) {
      if (!P) { res.push({ P: null, sigma: null, mapa: null }); continue; }
      const rot = aplicarPerm(resuelto, P);
      const sigma = new Array(6);
      for (let f = 0; f < 6; f++) sigma[rot[f * n2 + Math.floor(n2 / 2)]] = f;
      const Pinv = new Int32Array(P.length); for (let i = 0; i < P.length; i++) Pinv[P[i]] = i;
      const clave = (Q) => Q.join(',');
      const porPerm = new Map(nombres.map((nm) => [clave(b.permDe(nm)), nm]));
      const mapa = new Map();
      for (const nm of nombres) {
        const Q = b.permDe(nm);
        const Q2 = new Array(Q.length);
        for (let i = 0; i < Q.length; i++) Q2[i] = P[Q[Pinv[i]]];
        const orig = porPerm.get(clave(Q2));
        if (!orig) throw new Error('nxn-centros: rotación sin movimiento equivalente');
        mapa.set(nm, orig);
      }
      res.push({ P, sigma, mapa });
    }
    return res;
  })();

  // ---- conmutadores para el remate, en índices de `pos` ----
  function prepararConmutadores() {
    const K = pos.length;
    const plano = pos.flat();
    const indice = new Map(plano.map((s, i) => [s, i]));
    const global = orbs.map((o) => orbitas.indexOf(o));
    // la pieza de la posición c[0] va a c[1], la de c[1] a c[2] y la de c[2] a c[0]
    const pares = (ciclos) => ciclos.flatMap(({ oi, c }) => {
      const x = c.map((j) => indice.get(orbitas[oi].piezas[j][0]));
      return x.map((de, q) => de * 24 + x[(q + 1) % 3] % 24);
    });
    const bases = conmutadores.dobles.filter((d) => global.includes(d.ciclos[0].oi) && d.movs.length <= 9).map((d) => ({ movs: d.movs, pares: pares(d.ciclos) }));
    // los de un solo ciclo, para lo último que quede
    const sueltos = [];
    for (const oi of global) {
      const T = conmutadores.porOrbita[oi];
      for (let a = 0; a < 24; a++) for (let b2 = a + 1; b2 < 24; b2++) for (let c = a + 1; c < 24; c++) {
        if (b2 !== c && T.coste[T.idx(a, b2, c)] <= 14) sueltos.push({ movs: T.secuencia(a, b2, c), pares: pares([{ oi, c: [a, b2, c] }]) });
      }
    }
    // [A, B] de dos capas: 4 giros, y mueven una fila entera de centros
    const previos = [];
    const destino = new Map();
    CARAS.forEach((c, f) => { for (let p = 1; p <= h; p++) for (const v of [1, 2, 3]) {
      const m = nombreMovimiento(c, p, v), P = b.permDe(m), D = new Uint8Array(K * 24);
      plano.forEach((s, i) => { D[indice.get(P[s])] = i; });
      previos.push(m); destino.set(m, { D, eje: EJE[f] });
    } });
    const maximo = N >= 7 ? 18 : 12;
    for (const x of previos) for (const y of previos) {
      if (destino.get(x).eje === destino.get(y).eje) continue;
      const movs = [x, y, invertirMovimientoNxN(x), invertirMovimientoNxN(y)];
      const p = [];
      for (let i = 0; i < K * 24; i++) { const a = movs.reduce((j, m) => destino.get(m).D[j], i); if (a !== i) p.push(i * 24 + a % 24); }
      if (p.length && p.length <= maximo) bases.push({ movs, pares: p });
    }
    return { bases, sueltos, previos };
  }

  const haz = crearHaz({
    MOVS, pos, meta, tablaDe, INDICE, parejas, permitido, paridad, par: paridad.todas, r70, caraDe,
    permDe: (m) => b.permDe(m),
    aplicar: (e, m) => b.aplicarMovimiento(e, m),
    simplificar: (movs) => simplificarNxN(movs, N).movimientos,
    /** giros que no cambian la clase de los centros al acabar la etapa n (en N impar, sin los que mueven los centros fijos) */
    sobran: (n) => CARAS.flatMap((c, f) => Array.from({ length: N % 2 ? h : N - 1 }, (_, i) => i + 1).flatMap((p) => [1, 2, 3]
      .filter((v) => p === 1 || v === 2 || (n === 1 && EJE[f] === 1)).map((v) => nombreMovimiento(c, p, v)))),
  }, PLAN, prepararConmutadores());

  const OPCIONES = {
    // ancho y niveles del haz; peso de cada pieza fuera de sitio (en giros) al elegir de dónde sale el
    // remate (`peso`) y dentro de él (`pesoR`); niveles de más tras la primera solución (`extra`)
    ancho: N === 5 ? 2000 : 3000, niveles: 24, peso: N >= 7 ? 0 : 5, extra: 1, semillas: 20, sinRemate: N >= 7,
    pesoR: 2.5, hijos: 24, anchoRemate: N >= 7 ? 40 : 20, rotaciones: N === 5 ? 3 : 1,
  };

  /** norm: estado normalizado (colores = caras). Devuelve los giros, o null si no sale. */
  function resolver(norm, opciones = {}) {
    const op = { ...OPCIONES, ...opciones };
    let mejor = null;
    for (const R of ROTS.slice(0, op.rotaciones)) {
      const r = haz.resolver(R.P ? aplicarPerm(norm, R.P).map((c) => R.sigma[c]) : norm, op);
      if (r && (!mejor || r.length < mejor.length)) mejor = R.mapa ? r.map((nm) => R.mapa.get(nm)) : r;
    }
    return mejor;
  }

  return { inicializar: haz.inicializar, resolver };
}
