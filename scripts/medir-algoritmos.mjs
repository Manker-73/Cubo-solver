// Mide el buscador de algoritmos de los 3x3 bandaged (sesión «conmutadores y conjugados para tu 3x3 bandaged») en
// configuraciones sencillas, medias (los ejemplos de la app) y restrictivas: tiempo, pasos, y algoritmos por tipo.
// Uso: node scripts/medir-algoritmos.mjs [id …]
import { crear3x3Vendado } from '../src/puzzles/vendado.js';
import { EJEMPLOS_BLOQUEOS } from '../src/puzzles/cubo3-bloqueos.js';
import { buscarAlgoritmos } from '../src/core/bloqueos-algoritmos.js';

const extra = [
  { id: 'barra', nombre: 'Una barra 3x1x1', bloques: [['DFL', 'DL', 'DBL']] },
];
const todos = [...extra, ...EJEMPLOS_BLOQUEOS];
const pedidos = process.argv.slice(2);
for (const e of todos.filter((x) => !pedidos.length || pedidos.includes(x.id))) {
  const p = crear3x3Vendado(e.firma || e.bloques);
  const t0 = performance.now();
  p.inicializar();
  const t1 = performance.now();
  const r = buscarAlgoritmos(p, process.env.PRESUPUESTO ? { presupuesto: Number(process.env.PRESUPUESTO) } : {});
  const t2 = performance.now();
  if (!r.ok) { console.log(`${e.id}: ${r.errores.join(' ')}`); continue; }
  const libres = r.giros.filter((g) => g.libre).map((g) => g.cara).join('');
  console.log(`\n${e.nombre} [${e.id}] · análisis ${(t1 - t0).toFixed(0)} ms · buscador ${(t2 - t1).toFixed(0)} ms · ${r.trabajo.pasos} pasos${r.trabajo.agotado ? ' (agotado)' : ''} · A ≤ ${r.trabajo.largoA}, S ≤ ${r.trabajo.largoS} · libres ${libres} · grupo ${r.grupo.orden}`);
  for (const t of r.tipos) {
    console.log(`  ${t.nombre}: ${t.estado} (${t.total})${t.algoritmos[0] ? ` · ${t.algoritmos[0].largo}: ${t.algoritmos[0].forma}` : ''}${t.motivo ? ' · ' + t.motivo.slice(0, 140) : ''}`);
  }
}
