// Centros de los cubos grandes (5x5, 6x6, 7x7): búsqueda en haz y remate con conmutadores.
//
// Tres etapas: los centros de R y L a su eje (con todos los giros), los de U y D
// al suyo (capas anchas solo a 180°, salvo las de R/L) y todos resueltos (caras y
// medias vueltas). Las tablas de distancias son las de nxn-centros.js. En cada etapa:
//   1. haz: en cada nivel se guardan los `ancho` estados con menor suma de
//      distancias (por órbita y, en la tercera, por parejas de órbitas y grupo de
//      caras). En el 5x5 y el 6x6, con todas las órbitas a la vez, también los
//      oblicuos; casi nunca llega solo al final, se queda con unas pocas piezas fuera;
//   2. remate: desde los mejores estados de todos los niveles, un haz pequeño de
//      conmutadores (2-4 ciclos en unos 8 giros), contando lo que se anula con lo
//      anterior. En las dos primeras etapas les sobran los últimos giros.
// En el 7x7, con seis órbitas, sale peor: van las exteriores y luego las interiores
// (sin tocar las primeras) por haz, hasta el final, y los oblicuos solo con el remate.
// El trabajo es fijo (anchos y niveles): no depende del reloj.

import { siCancelada } from '../core/cancelacion.js';
import { invertirMovimientoNxN } from './nxn.js';

const popcount = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };

/**
 * ctx: lo que necesita de nxn-centros.js. PLAN[etapa]: haces, uno tras otro ({ juego, pesos por
 * órbita, obligadas }). bases: conmutadores que solo mueven centros ({ movs, pares }), que se
 * conjugan con cada giro de `previos`; sueltos: 3-ciclos con su conjugación hecha. `pares`: por
 * pieza movida, (órbita · 24 + de) · 24 + a.
 */
export function crearHaz(ctx, PLAN, { bases, sueltos, previos }) {
  const { MOVS, pos, meta, tablaDe, INDICE, parejas, permitido, juegos, paridad, aplicar, r70, simplificar } = ctx;
  const K = pos.length;
  const ks = pos.map((_, k) => k);
  const nP = K * 24;
  const caraDePos = Uint8Array.from(pos.flat(), (f) => ctx.caraDe(f));
  const plano = pos.flat();
  const indice = new Map(plano.map((s, i) => [s, i]));
  const permsPos = new Map();
  /** Efecto de un giro en las posiciones de centros: en i queda lo que había en P[i]. */
  const permPos = (nombre) => {
    if (!permsPos.has(nombre)) { const P = ctx.permDe(nombre); permsPos.set(nombre, Uint8Array.from(plano, (s) => indice.get(P[s]))); }
    return permsPos.get(nombre);
  };

  // Conmutadores, uno por efecto y etapa (el más corto). En las etapas 1 y 2 los giros del
  // final que no cambian la clase de ninguna pieza (los de la etapa siguiente) no hacen falta.
  const sobran = [null, new Set(ctx.sobran(1)), new Set(ctx.sobran(2)), new Set()];
  const recortar = (movs, n) => { let L = movs.length; while (L && sobran[n].has(movs[L - 1])) L--; return L; };
  let conj = null;
  const movsVariante = (v) => {
    if (v < 0) return sueltos[-1 - v].movs;
    const S = previos[v % (previos.length + 1) - 1], B = bases[Math.floor(v / (previos.length + 1))].movs;
    return S ? [S, ...B, invertirMovimientoNxN(S)] : B;
  };
  function prepararConmutadores() {
    const nV = previos.length + 1;
    const total = bases.reduce((s, x) => s + x.pares.length, 0) * nV + sueltos.reduce((s, x) => s + x.pares.length, 0);
    let paso = new Uint16Array(total);
    const cuantos = bases.length * nV + sueltos.length;
    const ini = new Int32Array(cuantos + 1);
    const largo = [null, new Uint8Array(cuantos), new Uint8Array(cuantos), new Uint8Array(cuantos)];
    const variante = [null, new Int32Array(cuantos), new Int32Array(cuantos), new Int32Array(cuantos)];
    const porEfecto = new Map();
    let nM = 0;
    const meter = (pares, largos, v, reemplaza = true) => {
      pares.sort();
      let h1 = 0x811c9dc5, h2 = 0x1234567;
      for (let i = 0; i < pares.length; i++) { h1 = Math.imul(h1 ^ pares[i], 0x01000193); h2 = Math.imul(h2 ^ pares[i], 0x9e3779b1); h2 ^= h2 >>> 13; }
      const clave = (h1 >>> 0) * 0x200000 + (h2 >>> 11);
      let i = porEfecto.get(clave);
      if (i === undefined) {
        i = nM++;
        porEfecto.set(clave, i);
        paso.set(pares, ini[i]);
        ini[i + 1] = ini[i] + pares.length;
        for (let n = 1; n <= 3; n++) largo[n][i] = 255;
      } else if (!reemplaza) return;
      for (let n = 1; n <= 3; n++) if (largos[n] < largo[n][i]) { largo[n][i] = largos[n]; variante[n][i] = v; }
    };
    // a dónde lleva cada posición el giro inverso de cada previo
    const mapas = previos.map((S) => permPos(S));
    bases.forEach((x, bi) => {
      const L = x.movs.length, cortos = [0, recortar(x.movs, 1), recortar(x.movs, 2), L];
      meter(Uint16Array.from(x.pares), cortos, bi * nV);
      previos.forEach((S, si) => {
        const P = mapas[si];
        const pares = Uint16Array.from(x.pares, (p) => { const de = Math.floor(p / 24), a = p % 24; return P[de] * 24 + P[de - de % 24 + a] % 24; });
        meter(pares, [0, sobran[1].has(S) ? cortos[1] + 1 : L + 2, sobran[2].has(S) ? cortos[2] + 1 : L + 2, L + 2], bi * nV + si + 1);
      });
    });
    sueltos.forEach((x, i) => meter(Uint16Array.from(x.pares), [0, recortar(x.movs, 1), recortar(x.movs, 2), x.movs.length], -1 - i, false));
    paso = paso.slice(0, ini[nM]);
    conj = [null, 1, 2, 3].map((n) => n && {
      nM, ini, paso, largo: largo[n], movs: (i) => movsVariante(variante[n][i]).slice(0, largo[n][i]),
    });
  }
  const conmutadores = (n) => { if (!conj) prepararConmutadores(); return conj[n]; };

  const VALOR = Int32Array.from({ length: 64 }, (_, d) => 10 * d);
  const CUADRADO = Int32Array.from({ length: 64 }, (_, d) => 10 * d * d);
  const preparadas = new Map();
  /** Un haz de la etapa n: giros de `juego`, y el peso de cada órbita en el valor (0: no cuenta). */
  function preparar(n, h, juego, pesos, exacta = false) {
    const clave = n + ':' + h;
    if (preparadas.has(clave)) return preparadas.get(clave);
    const par = n === 2 ? ctx.par : 0;
    const vistos = new Map();
    for (const m of MOVS.filter(juego)) { const c = m.id.join('|'); const v = vistos.get(c); if (!v || m.coste < v.coste) vistos.set(c, m); }
    const movs = [...vistos.values()];
    const M = movs.length;
    const permit = new Uint8Array((M + 1) * M).fill(1);
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) permit[(i + 1) * M + j] = permitido(movs[i], movs[j]) ? 1 : 0;
    const usadas = ks.filter((k) => pesos[k] > 0);
    const T = ks.map((k) => (pesos[k] > 0 ? tablaDe(k, movs, n, par) : null));
    const P = n === 3 ? usadas.flatMap((a) => usadas.filter((c) => c > a && pesos[a] === 1 && pesos[c] === 1).map((c) => ({ a, c, T: parejas(a, c, movs) }))) : [];
    const E = { n, par, exacta, movs, M, permit, T, P, usadas, pesos, meta: ks.map((k) => meta(k, n)), TM: movs.map((m) => m.T), flip: movs.map((m) => m.flip & par), coste: movs.map((m) => m.coste) };
    preparadas.set(clave, E);
    return E;
  }

  const valor = (E, x, o, pr) => {
    const ind = INDICE[E.n], { usadas, pesos, P } = E;
    let s = 0, mx = 0;
    for (let t = 0; t < usadas.length; t++) {
      const k = usadas[t];
      const d = E.par ? E.T[k][ind(x[o + k]) * 4 + pr] : E.T[k][ind(x[o + k])];
      if (E.exacta && pesos[k] === 1) { if (d > mx) mx = d; s += 3 * d; continue; }
      s += pesos[k] * (E.n === 1 ? VALOR[d] + 5 * popcount(x[o + k] & ~E.meta[k]) : VALOR[d]);
    }
    for (let i = 0; i < P.length; i++) {
      const q = P[i], a = x[o + q.a], c = x[o + q.c];
      s += CUADRADO[q.T[0][r70[a & 255] * 70 + r70[c & 255]]] + CUADRADO[q.T[1][r70[(a >>> 8) & 255] * 70 + r70[(c >>> 8) & 255]]] + CUADRADO[q.T[2][r70[a >>> 16] * 70 + r70[c >>> 16]]];
    }
    return Math.round(s + 20 * mx);
  };

  function haz(E, inis, op, obligadas) {
    const { ancho, niveles } = op;
    const { M, permit, TM, flip, coste, pesos } = E;
    const clave = pesos.map((p) => p === 1);
    const cap = Math.max(ancho, inis.length) * M;
    const n0 = inis.length;
    const hist = [{ x: new Uint32Array(n0 * K), par: Uint8Array.from(inis, (s) => s.par), g: Int16Array.from(inis, (s) => s.giros.length), padre: new Int32Array(n0), mov: new Int16Array(n0).fill(-1), n: n0 }];
    inis.forEach((s, i) => hist[0].x.set(s.x, i * K));
    const hx = new Uint32Array(cap * K), hs = new Int32Array(cap), hp = new Int32Array(cap), hm = new Int16Array(cap), hpar = new Uint8Array(cap);
    const bits = 32 - Math.clz32(cap * 2), mascara = (1 << bits) - 1;
    const tabla = new Int32Array(mascara + 1);
    const finales = [];
    let resuelto = false;
    const anotar = (nivel, i, B) => {
      if (B.par[i]) return;
      let malas = 0;
      for (let k = 0; k < K; k++) { const m = popcount(B.x[i * K + k] & ~E.meta[k]); if (m && obligadas.includes(k)) return; malas += m; }
      finales.push({ nivel, i, malas, v: B.g[i] + op.peso * malas });
      if (!malas) resuelto = true;
    };
    for (let i = 0; i < n0; i++) anotar(0, i, hist[0]);
    let extra = op.extra ?? 0;
    for (let nivel = 1; nivel <= niveles; nivel++) {
      siCancelada();
      const A = hist[nivel - 1];
      let n = 0, maximo = 0;
      tabla.fill(0);
      for (let i = 0; i < A.n; i++) {
        const base = (A.mov[i] + 1) * M;
        for (let j = 0; j < M; j++) {
          if (!permit[base + j]) continue;
          const o = n * K;
          const pr = A.par[i] ^ flip[j];
          let h = pr;
          const tm = TM[j];
          for (let k = 0; k < K; k++) {
            const v = A.x[i * K + k], t = tm[k];
            const y = (t[v & 255] | t[256 + ((v >>> 8) & 255)] | t[512 + (v >>> 16)]) >>> 0;
            hx[o + k] = y;
            if (clave[k]) { h = Math.imul(h ^ y, 0x9e3779b1); h ^= h >>> 15; }
          }
          let q = h & mascara, rep = false;
          while (tabla[q]) {
            const z = (tabla[q] - 1) * K;
            rep = hpar[tabla[q] - 1] === pr;
            for (let k = 0; rep && k < K; k++) if (clave[k] && hx[z + k] !== hx[o + k]) rep = false;
            if (rep) break;
            q = (q + 1) & mascara;
          }
          if (rep && clave.every((x) => x)) continue;
          const s = valor(E, hx, o, pr) + 4 * (A.g[i] + coste[j]);
          if (rep) {
            // igual en las órbitas que cuentan: se queda el que mejor deje las demás
            const r = tabla[q] - 1;
            if (s < hs[r]) { for (let k = 0; k < K; k++) hx[r * K + k] = hx[o + k]; hs[r] = s; hp[r] = i; hm[r] = j; }
            continue;
          }
          tabla[q] = n + 1;
          hs[n] = s; hp[n] = i; hm[n] = j; hpar[n] = pr; n++;
          if (s > maximo) maximo = s;
        }
      }
      // los `ancho` mejores, por cubos de valor
      const cuenta = new Int32Array(maximo + 2);
      for (let i = 0; i < n; i++) cuenta[hs[i] + 1]++;
      for (let v = 0; v <= maximo; v++) cuenta[v + 1] += cuenta[v];
      const orden = new Int32Array(n);
      for (let i = 0; i < n; i++) orden[cuenta[hs[i]]++] = i;
      const m = Math.min(ancho, n);
      const B = { x: new Uint32Array(m * K), par: new Uint8Array(m), g: new Int16Array(m), padre: new Int32Array(m), mov: new Int16Array(m), n: m };
      for (let t = 0; t < m; t++) {
        const i = orden[t];
        for (let k = 0; k < K; k++) B.x[t * K + k] = hx[i * K + k];
        B.par[t] = hpar[i]; B.padre[t] = hp[i]; B.mov[t] = hm[i]; B.g[t] = A.g[hp[i]] + coste[hm[i]];
        anotar(nivel, t, B);
      }
      hist.push(B);
      if (resuelto || (obligadas.length && finales.length && extra-- <= 0)) break;
    }
    finales.sort((a, b) => a.v - b.v);
    return finales.slice(0, op.semillas).map((f) => {
      const giros = [];
      let i = f.i;
      for (let v = f.nivel; v > 0; i = hist[v].padre[i], v--) giros.unshift(...E.movs[hist[v].mov[i]].nombres);
      return { x: hist[f.nivel].x.slice(f.i * K, f.i * K + K), par: 0, giros: [...inis[i].giros, ...giros], malas: f.malas, v: f.v };
    });
  }

  // clase de cada cara en cada etapa: R/L o el resto; el eje; la cara
  const CLASES = [null, [0, 1, 0, 0, 1, 0], [0, 1, 2, 0, 1, 2], [0, 1, 2, 3, 4, 5]];

  /** Remate: haz pequeño de conmutadores. Devuelve el más corto (con su lista de conmutadores) o null. */
  function remate(n, semillas, op) {
    const { nM, ini: iniM, paso: pasoM, largo: largoM, movs: movsDe } = conmutadores(n);
    const obj = Uint8Array.from(caraDePos, (f) => CLASES[n][f]);
    const W = new Int8Array(nP * 24);
    const contar = (x) => { let s = 0; for (let i = 0; i < nP; i++) if (x[i] !== obj[i]) s++; return s; };
    let mejor = null;
    let capa = semillas.map((s) => ({ x: s.x, g: s.g, malas: contar(s.x), v: 0, ini: s.ini, lista: null, cola: simplificar((s.ini?.giros ?? []).slice(-8)) }));
    for (let ronda = 0; ronda < 40 && capa.length; ronda++) {
      siCancelada();
      const sig = [];
      const vistos = new Map();
      for (const s of capa) {
        if (s.malas === 0) { if (!mejor || s.g < mejor.g) mejor = s; continue; }
        if (mejor && s.g + 4 >= mejor.g) continue;
        const { x } = s;
        for (let i = 0; i < nP; i++) {
          const o = i - i % 24;
          for (let j = 0; j < 24; j++) W[i * 24 + j] = (x[i] === obj[o + j] ? 1 : 0) - (x[o + j] === obj[o + j] ? 1 : 0);
        }
        const cand = [];
        let corte = Infinity;
        for (let i = 0; i < nM; i++) {
          let g = 0;
          for (let t = iniM[i], f = iniM[i + 1]; t < f; t++) g += W[pasoM[t]];
          if (g <= 0) continue;
          const v = s.g + largoM[i] + op.pesoR * (s.malas - g);
          if (v >= corte) continue;
          cand.push({ i, g, v });
          if (cand.length > 6 * op.hijos) { cand.sort((p, q) => p.v - q.v); cand.length = op.hijos; corte = cand[op.hijos - 1].v; }
        }
        cand.sort((p, q) => p.v - q.v);
        for (const c of cand.slice(0, op.hijos)) {
          let y = x;
          for (const g of movsDe(c.i)) { const P = permPos(g), z = new Uint8Array(nP); for (let i = 0; i < nP; i++) z[i] = y[P[i]]; y = z; }
          // lo que alarga de verdad, contando lo que se anula con el final de lo que ya hay
          const junto = simplificar(s.cola.concat(movsDe(c.i)));
          const g = s.g + junto.length - s.cola.length, malas = s.malas - c.g;
          const h = { x: y, g, malas, v: g + op.pesoR * malas, ini: s.ini, lista: { m: c.i, ant: s.lista }, cola: junto.slice(-8) };
          const clave = y.join('');
          const pr = vistos.get(clave);
          if (pr !== undefined && pr <= h.g) continue;
          vistos.set(clave, h.g);
          sig.push(h);
        }
      }
      sig.sort((p, q) => p.v - q.v);
      capa = sig.slice(0, op.anchoRemate);
    }
    return mejor;
  }

  /** Resuelve una etapa desde el estado (colores = caras). Devuelve los giros o null. */
  function resolverEtapa(n, est, op) {
    const cols = [null, [1, 4], [0, 3], [0, 1, 2]][n];
    const x0 = Uint32Array.from(pos, (p) => { let x = 0; p.forEach((s, j) => { if (cols.includes(est[s])) x |= 1 << j; }); return x >>> 0; });
    let semillas = [{ x: x0, par: n === 2 && ctx.par ? paridad.bits(est) & ctx.par : 0, giros: [] }];
    let falta = false;
    PLAN[n].forEach((h, i) => {
      const r = haz(preparar(n, i, h.juego, h.pesos, !!h.obligadas), semillas, { ...op, ...h }, h.obligadas ?? []);
      if (r.length) semillas = r; else falta = true;
    });
    // 7x7: los oblicuos se dejan para el final
    if (op.sinRemate && !falta) return semillas[0].giros;
    const r = remate(n, semillas.map((s) => {
      const e = s.giros.reduce(aplicar, est);
      return { x: Uint8Array.from(plano, (f) => CLASES[n][e[f]]), g: s.giros.length, ini: s };
    }), op);
    if (!r) return null;
    const cola = [];
    for (let l = r.lista; l; l = l.ant) cola.unshift(...conmutadores(n).movs(l.m));
    return [...r.ini.giros, ...cola];
  }

  /** Termina los centros desde un estado cualquiera, solo con conmutadores: los giros, o null. */
  function rematar(est, op, hechos) {
    const r = remate(3, [{ x: Uint8Array.from(plano, (s) => est[s]), g: hechos.length, ini: { giros: hechos } }], op);
    if (!r) return null;
    const cola = [];
    for (let l = r.lista; l; l = l.ant) cola.unshift(...conmutadores(3).movs(l.m));
    return cola;
  }

  /** Los centros enteros: los giros, o null si una etapa no sale. */
  function resolver(norm, op) {
    let est = norm;
    const movimientos = [];
    for (const n of [1, 2, 3]) {
      const r = resolverEtapa(n, est, op);
      if (!r) return null;
      for (const m of r) est = aplicar(est, m);
      movimientos.push(...r);
    }
    const fin = rematar(est, op, movimientos);
    return fin && simplificar(movimientos.concat(fin));
  }

  return {
    inicializar: () => { for (const n of [1, 2, 3]) PLAN[n].forEach((h, i) => preparar(n, i, h.juego, h.pesos, !!h.obligadas)); conmutadores(3); },
    resolver,
  };
}
