// Calidad de los scrambles del 5x5 de TheMaoiSha (sesión «análisis que no acaba»): no se pueden contar
// sus formas (más de 60 millones), así que se compara con paseos muy largos.
//   node scripts/calidad-dificil.mjs [muestras=200]   (unos 15 min: casi todo es la referencia)
// Para el práctico de 30, 60 y 100 (giros al azar, el de antes, y dirigido) y el mezclado:
//   suma = media de la suma de las bases de patrones de la forma (cuánto se aleja de la resuelta)
//   mezcla = 1 − TV entre la distribución de esa suma y la de 1.500 paseos de 1.638.400 pasos
//   en casa = piezas que quedan en su sitio; vuelta = giros que encuentra el buscador hasta la forma resuelta
import { crearNxNVendado } from '../src/puzzles/vendado.js';
import { scrambleBloqueos } from '../src/core/bloqueos.js';
import { paseoGeometria } from '../src/core/bloqueos-geo.js';
import { rngConSemilla } from '../src/core/rng.js';

const N = parseInt(process.argv[2] || '200', 10);
const CONFIG = 'B.B23.BL-B13.BL3-B31.B32.B33.BL1-D.D21.DL-D11.DL3-D31.D32.D33.DL1-DB.DB1.DB3.DBL.DBR-F.F21.FL-F11.F12.F13.FL3.L13.U31.U32.U33.UF.UF1.UF3.UFL.UL3-F31.FL1-FR1.R31.R32-R13.R23.UR1-U.U21.UL-U11.UL1';
const p = crearNxNVendado(5, CONFIG.split('-').map((b) => b.split('.')));
p.inicializar();
const A = p.analisisInterno(), { mod, geo: { cod } } = A, patrones = A.buscador.patrones();
const media = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const histograma = (a) => { const h = {}; for (const x of a) h[x] = (h[x] || 0) + 1 / a.length; return h; };
const tv = (a, b) => { const h = histograma(a), g = histograma(b); let s = 0; for (const k of new Set([...Object.keys(h), ...Object.keys(g)])) s += Math.abs((h[k] || 0) - (g[k] || 0)); return s / 2; };
const enCasa = (S) => S.reduce((c, x, i) => c + (x === mod.resuelto[i] || (mod.claseMovil[i] >= 0 && mod.casasClase[mod.claseMovil[i]].has(x)) ? 1 : 0), 0);

const rngRef = rngConSemilla(123);
const ref = Array.from({ length: 1500 }, () => patrones.suma(paseoGeometria(cod, cod.x0, rngRef, 1638400), 0));
console.log('referencia: suma', media(ref).toFixed(2));
for (const [dirigido, giros] of [[false, 30], [false, 60], [false, 100], [true, 30], [true, 60], [true, 100], [true, 'mezclado']]) {
  A.info.practicoDirigido = dirigido;
  const rng = rngConSemilla(77);
  const sumas = [], casa = [], largo = [], vuelta = [];
  for (let i = 0; i < N; i++) {
    const w = scrambleBloqueos(A, rng, giros === 'mezclado' ? { modo: 'mezclado' } : { giros });
    let S = mod.resuelto;
    for (const m of w) { if (!mod.legal(S, m)) throw new Error('giro ilegal'); S = mod.aplicar(S, m); }
    const x = cod.codificar(mod.geometriaDe(S));
    largo.push(w.length); sumas.push(patrones.suma(x, 0)); casa.push(enCasa(S));
    if (i < 60) vuelta.push(A.buscador.caminoDesdeColocaciones(x, { msMax: Infinity }).length);
  }
  console.log(dirigido ? 'dirigido' : 'al azar', giros, '| giros', media(largo).toFixed(1), '| suma', media(sumas).toFixed(2), '| mezcla', `${(100 * (1 - tv(sumas, ref))).toFixed(0)} %`, '| en casa', media(casa).toFixed(1), '| vuelta', media(vuelta).toFixed(1), 'mín.', Math.min(...vuelta));
}
