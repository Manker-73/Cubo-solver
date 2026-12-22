// Reporter de node:test para scripts/tests.mjs: una línea JSON por test terminado (nombre, ms y resultado).
export default async function* reporterTiempos(eventos) {
  for await (const { type, data } of eventos) {
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    if (data.details?.type === 'suite') continue;
    yield JSON.stringify({
      nombre: data.name, nivel: data.nesting, ms: data.details?.duration_ms ?? 0,
      ok: type === 'test:pass', omitido: data.skip !== undefined || data.todo !== undefined,
    }) + '\n';
  }
}
