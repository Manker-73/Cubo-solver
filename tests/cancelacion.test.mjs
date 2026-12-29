// Cortar una búsqueda sin matar el Worker (INT-4; src/core/cancelacion.js, `abandonar` de src/app/motor.js): se corta en
// cualquier punto y el solver, con las mismas tablas, da después la misma solución que si no se hubiera cortado.
import { test } from './trozos.mjs';
import assert from 'node:assert/strict';
import { REGISTRO, OCULTOS, cargarPuzzle } from '../src/puzzles/index.js';
import { conCancelacion, siCancelada, BusquedaCancelada } from '../src/core/cancelacion.js';
import { crearMotor } from '../src/app/motor.js';
import { rngConSemilla } from '../src/core/rng.js';
import { conRelojDeTrabajo } from './util.mjs';

// Los que pueden tardar: su búsqueda tiene que consultar la señal (los demás acaban antes de la primera consulta)
const LARGOS = ['4x4', '5x5', '3x3x4', '3x3x5', 'siamese3', 'siamese6', 'kilominx', 'clover', 'clover-jumbling', 'mixup', 'time-machine', 'skewb-2x2', 'megaminx', 'fto', 'mirror', 'puppet-v2'];

test('cancelación: sin consulta no hace nada; con ella, se corta cuando deja de interesar y no queda puesta', () => {
  siCancelada();
  let n = 0;
  assert.equal(conCancelacion(() => { n++; return true; }, () => { siCancelada(); siCancelada(); return 7; }, 0), 7);
  assert.equal(n, 2);
  assert.throws(() => conCancelacion(() => false, () => siCancelada(), 0), BusquedaCancelada);
  siCancelada();
  assert.throws(() => conCancelacion(() => true, () => { throw new Error('otro'); }, 0), /otro/);
  siCancelada();
  assert.equal(conCancelacion(undefined, () => { siCancelada(); return 1; }), 1);
  conRelojDeTrabajo(() => { // (1 ms por lectura) como mucho una consulta por intervalo
    let k = 0;
    conCancelacion(() => { k++; return true; }, () => { for (let i = 0; i < 1000; i++) siCancelada(); }, 100);
    assert.ok(k > 0 && k <= 10, `${k} consultas`);
  });
});

for (const { id, nombre } of [...REGISTRO, ...OCULTOS]) {
  if (id === '6x6' || id === '7x7') continue; // (el mismo código que el 5x5, y cuatro soluciones suyas tardan mucho)
  test(`cancelación: ${nombre}, cortado en varios puntos, resuelve luego igual`, { timeout: 3600000 }, async () => {
    const p = await cargarPuzzle(id);
    if (!p.capacidades.resolver) return;
    p.inicializar();
    const e = p.generarScramble(rngConSemilla(11)).reduce((x, m) => p.aplicarMovimiento(x, m), p.estadoResuelto());
    const resolver = () => conRelojDeTrabajo(() => p.resolver(p.clonar(e)));
    const antes = resolver();
    assert.equal(antes.ok, true);
    let n = 0;
    conRelojDeTrabajo(() => conCancelacion(() => { n++; return true; }, () => p.resolver(p.clonar(e)), 0));
    if (LARGOS.includes(id)) assert.ok(n > 0, 'la búsqueda consulta la señal');
    for (const k of new Set(n ? [1, Math.ceil(n / 3), Math.ceil((2 * n) / 3), n] : [])) {
      let i = 0;
      assert.throws(() => conRelojDeTrabajo(() => conCancelacion(() => ++i < k, () => p.resolver(p.clonar(e)), 0)), BusquedaCancelada, `en la consulta ${k} de ${n}`);
      assert.equal(i, k, 'se corta en cuanto lo sabe');
    }
    if (n) assert.deepEqual(resolver().movimientos, antes.movimientos);
  });
}

/** Motor con Workers simulados que no responden hasta que lo pide el test. */
async function conMotor(fn, { alProgreso } = {}) {
  const creados = [], revocadas = [];
  const g = globalThis, W = g.Worker, crear = URL.createObjectURL, revocar = URL.revokeObjectURL;
  let u = 0;
  g.Worker = class {
    constructor() { this.mensajes = []; this.vivo = true; creados.push(this); }
    postMessage(m) { if (m.op === 'ping') queueMicrotask(() => this.onmessage({ data: { id: m.id, ok: true, resultado: 'ok' } })); else this.mensajes.push(m); }
    terminate() { this.vivo = false; }
    responder(datos = { ok: true, resultado: 'hecho' }) { this.onmessage({ data: { id: this.mensajes.at(-1).id, ...datos } }); }
  };
  URL.createObjectURL = () => `blob:${++u}`;
  URL.revokeObjectURL = (x) => { revocadas.push(x); };
  try {
    const motor = crearMotor({ codigoWorker: ' ', alProgreso });
    await motor.listo;
    await fn({ motor, principal: creados[0], creados, revocadas });
  } finally { g.Worker = W; URL.createObjectURL = crear; URL.revokeObjectURL = revocar; }
}
const resolverDe = (m) => m.op === 'resolver';

test('cancelación: abandonar da la señal, rechaza al momento y no mata el Worker, que sigue con lo siguiente', () => conMotor(async ({ motor, principal, creados, revocadas }) => {
  const n = creados.length;
  const vieja = motor.pedir('resolver', '5x5', { estado: 1 }), enCola = motor.pedir('resolver', '5x5', { estado: 2 });
  const { senal } = principal.mensajes[0];
  assert.ok(senal.viva && senal.testigo && senal.viva !== senal.testigo);
  const otra = motor.pedir('validar', '2x2', { estado: 3 });
  assert.equal(principal.mensajes.length, 1);
  assert.equal(motor.abandonar(resolverDe), 2);
  for (const x of [vieja, enCola]) await assert.rejects(x, (err) => err.cancelado === true && err.op === 'resolver');
  assert.deepEqual(revocadas, [senal.viva]);
  assert.equal(motor.abandonar(resolverDe), 0, 'solo una vez');
  assert.equal(principal.mensajes.length, 1, 'hasta que el Worker no conteste, está ocupado');
  principal.responder({ ok: false, error: 'Búsqueda cancelada.' });
  assert.equal(principal.mensajes.at(-1).op, 'validar', 'la que estaba en cola ya no sale');
  assert.equal(principal.mensajes.at(-1).senal, undefined);
  principal.responder();
  assert.equal(await otra, 'hecho');
  assert.equal(creados.length, n);
  assert.ok(creados.every((w) => w.vivo));
  // una búsqueda que acaba bien también suelta su URL
  const buena = motor.pedir('resolver', '2x2', { estado: 4 });
  const suya = principal.mensajes.at(-1).senal;
  assert.equal(suya.testigo, senal.testigo);
  principal.responder();
  assert.equal(await buena, 'hecho');
  assert.deepEqual(revocadas, [senal.viva, suya.viva]);
}));

test('cancelación: el avance de una búsqueda abandonada no se enseña (sería el de otra)', () => {
  const avisos = [];
  return conMotor(async ({ motor, principal }) => {
    const vieja = motor.pedir('resolver', '3x3x4', { estado: 1 });
    const avance = (fraccion) => principal.responder({ progreso: { fase: 'resolver', fraccion } });
    avance(0.5);
    motor.abandonar(resolverDe);
    await assert.rejects(vieja, /Cancelado/);
    const nueva = motor.pedir('resolver', 'siamese3', { estado: 2 });
    avance(0.9);
    principal.responder({ ok: false, error: 'Búsqueda cancelada.' });
    avance(0.1);
    principal.responder();
    assert.equal(await nueva, 'hecho');
    assert.deepEqual(avisos, ['3x3x4: 0.5', 'siamese3: 0.1']);
  }, { alProgreso: (msg, pr) => avisos.push(`${msg.puzzle}: ${pr.fraccion}`) });
});

test('cancelación: si el Worker falla con una búsqueda abandonada, no se rehace en otro', () => conMotor(async ({ motor, principal, creados }) => {
  const vieja = motor.pedir('resolver', '5x5', { estado: 1 });
  motor.abandonar(resolverDe);
  await assert.rejects(vieja, /Cancelado/);
  principal.onerror({});
  assert.equal(motor.ocupado(), false);
  assert.ok(creados.every((w) => w.mensajes.every((m) => m.op !== 'resolver') || w === principal));
}));
