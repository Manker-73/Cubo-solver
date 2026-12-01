// Prototipo de dibujo: teselado de piezas con superficies curvas.
//
// Superficies de cada pieza:
//   - pegatinas: trozos de las 6 caras del cubo. Rejilla de triángulos sobre cada cara;
//     el triángulo que cruza un corte se recorta por la superficie implícita de la esfera
//     (g(x) = |x − c|² − r², punto de corte por interpolación lineal de g y unas
//     bisecciones), así los bordes son curvas suaves y no escaleras.
//   - caras de corte: trozos de las 12 esferas que quedan dentro del cubo. Se emiten dos
//     veces, una por lado (la pieza de dentro del casquete y la de fuera), con las normales
//     opuestas: solo se ven a mitad de un giro o tras un jumbling.
// Cada vértice lleva la distancia al borde de su pegatina (a la esfera de corte más cercana
// y a las aristas del cubo): el sombreador la usa para dibujar el borde negro.
//
// Uso: node investigacion/clover/malla.mjs [s] > malla.json   (lo usa escenas.mjs)
import { parametros, firma, EJES, CARAS, norm, sub, mv, mm, rot, ID3 } from './geo.mjs';

const BISEC = 6;
function puntoCorte(a, b, g) {
  let ga = g(a), gb = g(b); let t = ga / (ga - gb);
  let lo = 0, hi = 1; const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // bisección sobre el segmento para afinar (g no es lineal)
  for (let k = 0; k < BISEC; k++) { const gt = g(p(t)); if (Math.sign(gt) === Math.sign(ga)) { lo = t; } else { hi = t; } t = (lo + hi) / 2; }
  return p(t);
}
/** Recorta el polígono por g: devuelve [parte g<0, parte g>0]. */
function recortar(poli, g, proyectar) {
  const den = [], fue = [];
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i], b = poli[(i + 1) % poli.length]; const ga = g(a), gb = g(b);
    if (ga < 0) den.push(a); else fue.push(a);
    if ((ga < 0) !== (gb < 0)) { let x = puntoCorte(a, b, g); if (proyectar) x = proyectar(x); den.push(x); fue.push(x); }
  }
  return [den, fue];
}

export function crearMalla(P, { M = 64, MS = 72, nucleo = 0.35 } = {}) {
  const esf = P.centros.map((c) => (x) => (x[0] - c[0]) ** 2 + (x[1] - c[1]) ** 2 + (x[2] - c[2]) ** 2 - P.r2);
  const dEsf = (x) => Math.min(...P.centros.map((c) => Math.abs(norm(sub(x, c)) - P.r)));
  const lista = []; // { m: máscara, cara: índice de color o -1 (plástico), v: [[x,y,z]×3], n: [[...]×3], b: [d×3] }
  // orientación: el triángulo se ve por delante desde el lado al que apunta su normal
  const tris = { push(t) {
    const [a, b, c] = t.v; const u = sub(b, a), w = sub(c, a);
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const nm = [0, 1, 2].map((k) => t.n[0][k] + t.n[1][k] + t.n[2][k]);
    if (x[0] * nm[0] + x[1] * nm[1] + x[2] * nm[2] < 0) { t.v = [a, c, b]; t.n = [t.n[0], t.n[2], t.n[1]]; t.b = [t.b[0], t.b[2], t.b[1]]; }
    lista.push(t);
  } };
  const partir = (poli, fs, cb) => {
    // recorta por cada esfera que separe vértices
    let trozos = [poli];
    for (let f = 0; f < 12; f++) {
      const sig = [];
      for (const t of trozos) {
        const s = t.map((x) => esf[f](x) < 0);
        if (s.every((v) => v) || s.every((v) => !v) || t.length < 3) { sig.push(t); continue; }
        const [a, b] = recortar(t, esf[f], fs);
        if (a.length >= 3) sig.push(a); if (b.length >= 3) sig.push(b);
      }
      trozos = sig;
    }
    for (const t of trozos) cb(t);
  };
  // 1. pegatinas
  CARAS.forEach(({ normal }, ic) => {
    const k = normal.findIndex((v) => v !== 0); const [u, v] = [0, 1, 2].filter((q) => q !== k);
    const P3 = (a, b) => { const x = [0, 0, 0]; x[k] = normal[k]; x[u] = a; x[v] = b; return x; };
    const bordeCubo = (x) => Math.min(1 - Math.abs(x[u]), 1 - Math.abs(x[v]));
    for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
      const a0 = -1 + 2 * i / M, a1 = -1 + 2 * (i + 1) / M, b0 = -1 + 2 * j / M, b1 = -1 + 2 * (j + 1) / M;
      for (const tri of [[P3(a0, b0), P3(a1, b0), P3(a1, b1)], [P3(a0, b0), P3(a1, b1), P3(a0, b1)]]) {
        partir(tri, null, (t) => {
          const cen = t.reduce((s, x) => [s[0] + x[0] / t.length, s[1] + x[1] / t.length, s[2] + x[2] / t.length], [0, 0, 0]);
          const m = firma(P, cen);
          for (let q = 1; q + 1 < t.length; q++) {
            const vs = [t[0], t[q], t[q + 1]];
            tris.push({ m, cara: ic, v: vs, n: [normal, normal, normal], b: vs.map((x) => Math.min(dEsf(x), bordeCubo(x))) });
          }
        });
      }
    }
  });
  // 2. caras de corte (esferas), parametrizadas alrededor de −a (hacia el centro del cubo)
  const dentroCubo = [0, 1, 2].flatMap((k) => [(x) => x[k] - 1, (x) => -x[k] - 1]);
  for (let e = 0; e < 12; e++) {
    const a = EJES[e]; const c = P.centros[e];
    const w = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u1 = (() => { const d = mv([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]], w); const n = norm(d); return d.map((q) => q / n); })();
    const u2 = [a[1] * u1[2] - a[2] * u1[1], a[2] * u1[0] - a[0] * u1[2], a[0] * u1[1] - a[1] * u1[0]];
    const S = (t, f) => { const st = Math.sin(t), ct = Math.cos(t); return [0, 1, 2].map((q) => c[q] + P.r * (-a[q] * ct + st * (Math.cos(f) * u1[q] + Math.sin(f) * u2[q]))); };
    const proy = (x) => { const d = sub(x, c); const n = norm(d); return d.map((q, i) => c[i] + q * P.r / n); };
    for (let i = 0; i < MS; i++) for (let j = 0; j < MS; j++) {
      const t0 = Math.PI * i / MS, t1 = Math.PI * (i + 1) / MS, f0 = 2 * Math.PI * j / MS, f1 = 2 * Math.PI * (j + 1) / MS;
      for (const tri of [[S(t0, f0), S(t1, f0), S(t1, f1)], [S(t0, f0), S(t1, f1), S(t0, f1)]]) {
        // recorte por el cubo y por el núcleo
        let trozos = [tri];
        for (const g of [...dentroCubo, (x) => nucleo * nucleo - (x[0] ** 2 + x[1] ** 2 + x[2] ** 2)]) {
          trozos = trozos.flatMap((t) => { const s = t.map((x) => g(x) < 0); if (s.every((v) => v)) return [t]; if (s.every((v) => !v)) return []; const [d] = recortar(t, g, proy); return d.length >= 3 ? [d] : []; });
        }
        for (const t0_ of trozos) partir(t0_, proy, (t) => {
          const cen = proy(t.reduce((s, x) => [s[0] + x[0] / t.length, s[1] + x[1] / t.length, s[2] + x[2] / t.length], [0, 0, 0]));
          const m = firma(P, cen) & ~(1 << e); // fuera del casquete e
          const nrm = (x) => { const d = sub(x, c); const n = norm(d); return d.map((q) => q / n); };
          for (let q = 1; q + 1 < t.length; q++) {
            const vs = [t[0], t[q], t[q + 1]];
            const ns = vs.map(nrm);
            tris.push({ m: m | (1 << e), cara: -1, v: [vs[0], vs[2], vs[1]], n: ns.map((v) => v.map((q) => -q)), b: [1, 1, 1] }); // lado de dentro: mira hacia el centro de la esfera
            tris.push({ m, cara: -1, v: vs, n: ns, b: [1, 1, 1] }); // lado de fuera
          }
        });
      }
    }
  }
  return lista;
}

/** Piezas (por máscara) con su centroide aproximado (de los vértices de sus triángulos). */
export function piezasDeMalla(tris) {
  const mapa = new Map();
  for (const t of tris) { if (!mapa.has(t.m)) mapa.set(t.m, { m: t.m, suma: [0, 0, 0], n: 0 }); const p = mapa.get(t.m); for (const x of t.v) { p.suma[0] += x[0]; p.suma[1] += x[1]; p.suma[2] += x[2]; p.n++; } }
  for (const p of mapa.values()) p.mu = p.suma.map((v) => v / p.n);
  return mapa;
}

/** Posturas tras una secuencia [[eje, ángulo], ...]; el último giro se puede dejar a medias (fracción). */
export function posturas(P, piezas, seq) {
  const pose = new Map([...piezas.keys()].map((m) => [m, ID3]));
  for (const [e, ang] of seq) {
    const G = rot(EJES[e], ang);
    for (const [m, p] of piezas) {
      if (m === 0) continue; // fija
      const x = mv(pose.get(m), p.mu);
      if (norm(sub(x, P.centros[e])) < P.r) pose.set(m, mm(G, pose.get(m)));
    }
  }
  return pose;
}
