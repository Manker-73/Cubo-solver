// @ts-check
// Dibujos de la notación (sesión «notación con flechas»): qué capa mueve un giro y hacia dónde. Uno solo para todos los
// puzzles y calculado, nunca dibujado a mano: la capa (las pegatinas que se mueven), el eje y el ángulo son los de
// `giro3D` del propio puzzle, el mismo giro que anima la vista 3D. Se dibuja el puzzle ANTES del giro, con su cámara:
// lo que se mueve, a color; el resto, en el gris común de los diagramas; y alrededor de la capa, un arco con punta que
// recorre el ángulo real del giro (R, un cuarto de vuelta; R2, media, y con punta doble).
//
// El arco es una circunferencia alrededor del eje, por fuera de la capa. Su altura (a lo largo del eje) y su principio
// se eligen entre varios para que se vea entero: por delante del puzzle y sobre la propia capa. Si desde la cámara de
// siempre apenas se ve la capa (B en el Megaminx), se dibuja desde detrás o desde abajo, y se dice (elegirVista). Flecha, halo y gris: los de diagrama.js.

import { COLORES_DIAGRAMA } from './diagrama.js';

/** @import { Puzzle, ParteGiro3D, Vista3D, Vec3 } from '../core/tipos.js' */
/** @typedef {{ x: number[], y: number[], z: number[] }} CamaraGiro  ejes de la pantalla (y hacia arriba) y dirección de la mirada */
/** @typedef {'' | 'detrás' | 'abajo'} LadoGiro  desde dónde se dibuja ('': la cámara de siempre) */
/**
 * @typedef {{ eje: number[], centro: number[], angulo: number, pegatinas: number[], altura: number, radio: number, puntos: number[][], doble: boolean }} FlechaGiro
 *   eje: unitario, hacia fuera de la capa; angulo: con signo alrededor de él (regla de la mano derecha: negativo = horario
 *   visto desde fuera); puntos: el arco en 3D, del principio a la punta
 * @typedef {{ vista: 'giro', foto: Vista3D, camara: CamaraGiro, desde: LadoGiro, mueve: Set<number>, flechas: FlechaGiro[] }} DatosGiro
 */

const PLASTICO = '#1b1c20';
/** Desde este ángulo (144° y 180°), punta doble: los giros «de dos». */
const ANGULO_DOBLE = Math.PI * 0.75;
/** Puntos del arco. */
const PASOS = 24;
/**
 * Parte de la capa que se tiene que ver para dibujarla con la cámara de siempre: la superficie de sus pegatinas en el
 * dibujo entre la que tienen de verdad. (No su parte del dibujo: la punta del Pyraminx es pequeña desde cualquier lado.)
 */
export const VISTA_MINIMA = 0.1;
/** Radio mínimo del arco (en radios del puzzle): en las puntas del Pyraminx, la flecha no tapa la pieza. */
const RADIO_MINIMO = 0.36;

/** @param {number[]} a @param {number[]} b */
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {number[]} a @param {number[]} b */
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {number[]} a @param {number[]} b */
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** @param {number[]} a @param {number} k */
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
/** @param {number[]} a @param {number[]} b */
const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** @param {number[]} a */
const unit = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** El mismo giro por el camino corto (los puzzles ya lo dan así: tests/vista3d.test.mjs). @param {number} a */
const porLoCorto = (a) => { const v = a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); return Math.abs(Math.abs(v) - Math.PI) < 1e-6 ? Math.sign(a) * Math.PI : v; };

/**
 * La cámara de siempre, desde detrás (media vuelta alrededor de la vertical) o desde abajo (a la misma altura, por
 * debajo). En las tres, lo de arriba queda arriba, y nunca es un espejo: el sentido de la flecha es el que se ve.
 * @param {{ desde: number[], arriba: number[] }} camara @param {LadoGiro} lado @returns {CamaraGiro}
 */
function ejesCamara(camara, lado) {
  const arriba = unit(camara.arriba);
  const vertical = por(arriba, 2 * punto(camara.desde, arriba));
  const desde = lado === 'detrás' ? suma(por(camara.desde, -1), vertical) : lado === 'abajo' ? resta(camara.desde, vertical) : camara.desde;
  const z = unit(desde), x = unit(cruz(arriba, z));
  return { x, y: cruz(z, x), z };
}

/** Lo más lejos del centro que llega el puzzle. @param {Vista3D} foto */
const tamano = (foto) => Math.max(...foto.geometria.pegatinas.flatMap((q) => (q.puntos.length > 2 ? q.puntos.map((v) => Math.hypot(...v)) : [0])));

/** ¿Mira hacia la cámara? (y es un polígono: los trozos de esfera del Clover son solo malla) @param {{ puntos: number[][], normal: number[] }} q @param {CamaraGiro} c */
const seVe = (q, c) => q.puntos.length > 2 && punto(q.normal, c.z) > 1e-6;

/** Un punto 3D en el dibujo (y hacia abajo, como en SVG). @param {CamaraGiro} c @param {number[]} q */
export const proyectar = (c, q) => [punto(q, c.x), -punto(q, c.y)];

/** ¿Está el punto (2D) dentro del polígono? (los del Clover no son convexos) @param {number[]} q @param {number[][]} poli */
function dentro(q, poli) {
  let r = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const a = poli[i], b = poli[j];
    if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < a[0] + (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1])) r = !r;
  }
  return r;
}
/** Superficie de un polígono 2D. @param {number[][]} poli */
const superficie = (poli) => Math.abs(poli.reduce((s, a, i) => { const b = poli[(i + 1) % poli.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;
/** Superficie de un polígono en el espacio. @param {number[][]} pts */
const superficie3D = (pts) => Math.hypot(...pts.reduce((s, a, i) => suma(s, cruz(a, pts[(i + 1) % pts.length])), [0, 0, 0])) / 2;

/**
 * Cuánto se ve de la capa que se mueve desde cada lado (0 a 1), y desde dónde se dibuja: la cámara de siempre si enseña
 * lo suficiente; si no, desde detrás o desde abajo, lo que enseñe más.
 * @param {Vista3D} foto @param {Set<number>} mueve @returns {{ lado: LadoGiro, visto: Record<LadoGiro, number> }}
 */
export function elegirVista(foto, mueve) {
  // (sin contar el plástico, que no dice qué se mueve, ni los trozos de esfera del Clover, que son solo malla)
  const capa = foto.geometria.pegatinas.filter((q, k) => mueve.has(k) && q.puntos.length > 2 && !/** @type {{ sinPegatina?: boolean }} */ (q).sinPegatina);
  const total = capa.reduce((s, q) => s + superficie3D(q.puntos), 0);
  const desde = (/** @type {LadoGiro} */ lado) => {
    const cam = ejesCamara(foto.geometria.camara, lado);
    return capa.reduce((s, q) => s + (seVe(q, cam) ? superficie(q.puntos.map((v) => proyectar(cam, v))) : 0), 0) / total;
  };
  const visto = { '': desde(''), detrás: desde('detrás'), abajo: desde('abajo') };
  return { lado: visto[''] >= VISTA_MINIMA ? '' : visto.abajo > visto.detrás ? 'abajo' : 'detrás', visto };
}

/**
 * La flecha de una parte del giro: el arco que mejor se ve desde esa cámara.
 * @param {ParteGiro3D} parte @param {Vista3D} foto @param {CamaraGiro} cam
 * @param {Array<{ k: number, poli: number[][], normal: number[], centro: number[] }>} caras las que miran a la cámara
 * @returns {FlechaGiro & { nota: number }}
 */
function flechaDeParte(parte, foto, cam, caras) {
  const pegs = foto.geometria.pegatinas;
  const centro = parte.centro || [0, 0, 0];
  let eje = unit(parte.eje), angulo = parte.angulo;
  const alturas = parte.pegatinas.flatMap((k) => pegs[k].puntos.map((q) => punto(resta(q, centro), eje)));
  let min = Math.min(...alturas), max = Math.max(...alturas);
  // hacia fuera de la capa (el puzzle entero: el eje que da el modelo)
  if (min + max < -1e-6) { eje = por(eje, -1); angulo = -angulo; [min, max] = [-max, -min]; }
  const mueve = new Set(parte.pegatinas);
  // base del plano del giro: u, hacia la cámara
  let u = resta(cam.z, por(eje, punto(cam.z, eje)));
  if (Math.hypot(...u) < 1e-6) u = cam.y;
  u = unit(u);
  const w = cruz(eje, u);
  /** Radio de la capa a esa altura: lo más lejos del eje que llega. @param {number} h */
  const radioEn = (h) => {
    let r = 0;
    // (una capa plana, sin nada a los lados: los diales de la Time Machine)
    if (max - min < 1e-6) return Math.max(...parte.pegatinas.flatMap((k) => pegs[k].puntos.map((q) => { const a = resta(q, centro); return Math.hypot(...resta(a, por(eje, punto(a, eje)))); })));
    for (const k of parte.pegatinas) {
      const q = pegs[k].puntos;
      for (let i = 0; i < q.length; i++) {
        const a = resta(q[i], centro), b = resta(q[(i + 1) % q.length], centro);
        const ha = punto(a, eje) - h, hb = punto(b, eje) - h;
        if (ha * hb > 0 || ha === hb) continue;
        const c = suma(a, por(resta(b, a), ha / (ha - hb)));
        r = Math.max(r, Math.hypot(...resta(c, por(eje, h))));
      }
    }
    return r;
  };
  /** @type {(FlechaGiro & { nota: number }) | null} */
  let mejor = null;
  for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const altura = min + (max - min) * f;
    const capa = radioEn(altura);
    if (!capa) continue;
    const radio = Math.max(capa * 1.06, RADIO_MINIMO * tamano(foto));
    for (const giro of [0, 15, -15, 30, -30, 45, -45]) {
      const inicio = giro * Math.PI / 180 - angulo / 2;
      /** @type {number[][]} */
      const puntos = [];
      let bien = 0;
      for (let i = 0; i <= PASOS; i++) {
        const t = inicio + angulo * i / PASOS;
        const q = suma(centro, suma(por(eje, altura), suma(por(u, radio * Math.cos(t)), por(w, radio * Math.sin(t)))));
        puntos.push(q);
        const q2 = proyectar(cam, q);
        // lo que hay en ese punto del dibujo: tapado (0), sobre otra parte del puzzle (0,3) o sobre la capa o el fondo (1)
        let tapado = false, sobre = -1, prof = -Infinity;
        for (const c of caras) {
          if (!dentro(q2, c.poli)) continue;
          const d = punto(resta(c.centro, q), c.normal) / punto(cam.z, c.normal); // lo que falta hasta la cara, hacia la cámara
          if (d > 1e-6) tapado = true;
          if (d > prof) { prof = d; sobre = c.k; }
        }
        bien += tapado ? 0 : sobre < 0 || mueve.has(sobre) ? 1 : 0.3;
      }
      const nota = bien / (PASOS + 1) - Math.abs(giro) / 1000 - Math.abs(f - 0.5) / 20;
      if (!mejor || nota > mejor.nota) mejor = { eje, centro, angulo, pegatinas: parte.pegatinas, altura, radio, puntos, doble: Math.abs(angulo) > ANGULO_DOBLE, nota };
    }
  }
  return /** @type {FlechaGiro & { nota: number }} */ (mejor);
}

/**
 * Lo que se dibuja de un giro: la capa que se mueve y sus flechas.
 * @param {Puzzle<any>} p @param {string} giro un movimiento del puzzle @param {any} [estado] antes del giro (el resuelto)
 * @returns {DatosGiro | null} null si el puzzle no tiene modelo 3D
 */
export function calcularGiro(p, giro, estado = p.estadoResuelto()) {
  if (!p.vista3D || !p.giro3D) return null;
  const movs = p.parsear(giro);
  if (movs.length !== 1) throw new Error(`La notación dibuja los giros de uno en uno: «${giro}»`);
  const foto = p.vista3D(estado);
  const partes = p.giro3D(estado, movs[0]).map((x) => ({ ...x, angulo: porLoCorto(x.angulo) })).filter((x) => Math.abs(x.angulo) > 1e-6 && x.pegatinas.length);
  const mueve = new Set(partes.flatMap((x) => x.pegatinas));
  const { lado } = elegirVista(foto, mueve);
  const camara = ejesCamara(foto.geometria.camara, lado);
  const caras = foto.geometria.pegatinas.flatMap((q, k) => (seVe(q, camara)
    ? [{ k, poli: q.puntos.map((v) => proyectar(camara, v)), normal: q.normal, centro: q.puntos[0] }] : []));
  return { vista: 'giro', foto, camara, desde: lado, mueve, flechas: partes.map((x) => flechaDeParte(x, foto, camara, caras)) };
}

/**
 * SVG del dibujo.
 * @param {Puzzle<any>} p @param {DatosGiro} datos @param {{ paleta?: Array<{ hex: string }> }} [opciones]
 */
export function svgGiro(p, datos, opciones = {}) {
  const paleta = opciones.paleta || p.paleta || [];
  const { camara: cam, foto } = datos;
  const { pegatinas } = foto.geometria;
  const radio = tamano(foto);
  const t = radio * 0.062;
  let cuerpo = '';
  /** @type {number[][]} */
  const todos = [];
  const caras = pegatinas.map((q, k) => ({ q, k, prof: q.puntos.reduce((a, v) => a + punto(v, cam.z), 0) / q.puntos.length }))
    .filter((c) => seVe(c.q, cam))
    .sort((a, b) => Number(!!a.q.encima) - Number(!!b.q.encima) || a.prof - b.prof);
  for (const { q, k } of caras) {
    const pts = q.puntos.map((v) => proyectar(cam, v));
    todos.push(...pts);
    const color = foto.colores[k], mueve = datos.mueve.has(k);
    const relleno = /** @type {{ sinPegatina?: boolean }} */ (q).sinPegatina ? `fill="${PLASTICO}"`
      : mueve ? `fill="${paleta[color] ? paleta[color].hex : '#3a3a40'}"`
        : `style="fill:${COLORES_DIAGRAMA.gris}" data-gris="1"`;
    cuerpo += `<polygon points="${pts.map((v) => v.map(r2).join(',')).join(' ')}" ${relleno} data-k="${k}"${mueve ? ' data-mueve="1"' : ''}/>`;
  }
  let flechas = '';
  for (const f of datos.flechas) {
    const pts = f.puntos.map((q) => proyectar(cam, q));
    todos.push(...pts);
    const arco = svgArco(pts, t, f.doble);
    todos.push(...arco.esquinas);
    flechas += arco.svg;
  }
  const m = t * 1.4;
  const xs = todos.map((v) => v[0]), ys = todos.map((v) => v[1]);
  const x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m;
  const lado = Math.max(x1 - x0, y1 - y0);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r2((x0 + x1 - lado) / 2)} ${r2((y0 + y1 - lado) / 2)} ${r2(lado)} ${r2(lado)}" class="diagrama-svg" data-vista="giro"${datos.desde ? ` data-desde="${datos.desde}"` : ''}>`
    + `<g stroke="#111" stroke-width="${r2(radio * 0.014)}" stroke-linejoin="round">${cuerpo}</g>${flechas}</svg>`;
}

/** El arco proyectado, con su halo y una punta al final (dos si es doble). @param {number[][]} pts @param {number} t grosor @param {boolean} doble */
function svgArco(pts, t, doble) {
  const cab = t * 3.6;
  /** @type {number[][]} las esquinas de las puntas (para que quepan en el dibujo) */
  const esquinas = [];
  /** Punto del arco a una distancia `d` del final, y la dirección en él. @param {number} d */
  const aDistancia = (d) => {
    for (let i = pts.length - 1; i > 0; i--) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d <= l || i === 1) { const s = l ? Math.min(1, d / l) : 0; return { i, q: [b[0] + (a[0] - b[0]) * s, b[1] + (a[1] - b[1]) * s] }; }
      d -= l;
    }
    return { i: 1, q: pts[0] };
  };
  /** Punta con el vértice a `d` del final. @param {number} d */
  const punta = (d) => {
    const v = aDistancia(d).q, b = aDistancia(d + cab).q;
    const l = Math.hypot(v[0] - b[0], v[1] - b[1]) || 1, wx = (v[0] - b[0]) / l, wy = (v[1] - b[1]) / l;
    const base = [v[0] - wx * cab, v[1] - wy * cab], n = cab * 0.62;
    esquinas.push([base[0] - wy * n, base[1] + wx * n], [base[0] + wy * n, base[1] - wx * n]);
    return `M${r2(v[0])},${r2(v[1])} L${r2(base[0] - wy * n)},${r2(base[1] + wx * n)} L${r2(base[0] + wy * n)},${r2(base[1] - wx * n)} Z`;
  };
  const puntas = doble ? `${punta(0)} ${punta(cab * 0.95)}` : punta(0);
  const fin = aDistancia(cab * (doble ? 1.6 : 0.7));
  const linea = 'M' + [...pts.slice(0, fin.i), fin.q].map((v) => v.map(r2).join(',')).join(' L');
  const svg = `<g class="flecha-giro"${doble ? ' data-doble="1"' : ''} stroke-linejoin="round" stroke-linecap="round" data-arco="${pts.map((v) => v.map((x) => Math.round(x * 1e4) / 1e4).join(',')).join(' ')}">`
    + `<path d="${linea}" fill="none" style="stroke:${COLORES_DIAGRAMA.halo}" stroke-width="${r2(t * 2.3)}"/>`
    + `<path d="${puntas}" style="fill:${COLORES_DIAGRAMA.halo};stroke:${COLORES_DIAGRAMA.halo}" stroke-width="${r2(t * 1.3)}"/>`
    + `<path d="${linea}" fill="none" style="stroke:${COLORES_DIAGRAMA.flecha}" stroke-width="${r2(t)}"/>`
    + `<path d="${puntas}" style="fill:${COLORES_DIAGRAMA.flecha}"/></g>`;
  return { svg, esquinas };
}
