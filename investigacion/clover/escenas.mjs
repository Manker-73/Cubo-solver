// Genera los datos del prototipo de dibujo: la malla una vez (por pieza) y las posturas
// de cada pieza en cada escena. Escribe investigacion/clover/dibujo/datos.js.
// Uso: node investigacion/clover/escenas.mjs [s]
import { writeFileSync } from 'node:fs';
import { parametros, NOMBRES_ARISTAS } from './geo.mjs';
import { crearMalla, piezasDeMalla, posturas } from './malla.mjs';
import { ESCENAS } from './escenas-def.mjs';
const s = Number(process.argv[2] || 1.0);
const P = parametros(s);
const t0 = Date.now();
const tris = crearMalla(P, { M: 48, MS: 36 });
const piezas = piezasDeMalla(tris);
const mascaras = [...piezas.keys()];
const idx = new Map(mascaras.map((m, i) => [m, i]));
const nV = tris.length * 3;
const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), attr = new Float32Array(nV * 3); // pieza, cara, borde
tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const q = i * 3 + k; pos.set(t.v[k], q * 3); nor.set(t.n[k], q * 3); attr.set([idx.get(t.m), t.cara, t.b[k]], q * 3); } });
const escenas = ESCENAS;
const salida = {};
for (const [nom, seq] of Object.entries(escenas)) {
  const p = posturas(P, piezas, seq);
  salida[nom] = mascaras.map((m) => p.get(m).flat());
}
const b64 = (a) => Buffer.from(a.buffer).toString('base64');
writeFileSync(new URL('./dibujo/datos.js', import.meta.url), `// generado por escenas.mjs (s = ${s})\nwindow.DATOS = ${JSON.stringify({ s, nPiezas: mascaras.length, pos: b64(pos), nor: b64(nor), attr: b64(attr), escenas: salida })};\n`);
console.log(`triángulos: ${tris.length} (pegatinas ${tris.filter((t) => t.cara >= 0).length}, caras de corte ${tris.filter((t) => t.cara < 0).length}); piezas ${mascaras.length}; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
