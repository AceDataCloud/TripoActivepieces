const assert = require('node:assert/strict');
const test = require('node:test');
const pkg = require('../package.json');
const piece = require('..').tripo;
const transport = require('../dist/src/lib/secure-http').httpClient;
const template = require('../examples/tripo-quickstart.json');
const auth = { secret_text: 'offline-fixture' };
const actions = piece.actions();
const taskId = 'c823e997-ace8-422a-a59a-7480aace2d56';
const assetId = '1322d194-6773-4f85-80e9-243a00cb1d5e';
const traceId = 'fixture-original-trace';
const asset = { id: assetId, format: 'GLB', model_url: 'https://example.test/model.glb', image_url: 'https://example.test/preview.png' };
const task = (response, extra = {}) => ({ id: taskId, trace_id: traceId, type: 'generations', ...extra, ...(response === undefined ? {} : { response }) });
const terminal = (data) => ({ success: true, task_id: taskId, trace_id: traceId, data });

test('native entry point exposes product-specific actions and a credential-free, non-retrying example', () => {
  const view = piece.metadata();
  assert.equal(view.displayName, 'Tripo 3D');
  assert.equal(view.minimumSupportedRelease, '0.94.0');
  assert.match(view.logoUrl, /tripo-icon-a80c573eb58a/);
  assert.match(JSON.stringify(view.auth), /utm_source=activepieces/);
  const names = [];
  for (let step = template.flows[0].trigger.nextAction; step; step = step.nextAction) {
    assert.equal(step.settings.pieceName, pkg.name);
    assert.equal(step.settings.pieceVersion, pkg.version);
    assert.equal(step.settings.input.auth, '');
    assert.equal(step.settings.errorHandlingOptions.retryOnFailure.value, false);
    names.push(step.settings.actionName);
  }
  assert.deepEqual(Object.keys(view.actions).sort(), names.sort());
  assert.equal(template.flows[0].trigger.nextAction.nextAction.settings.input.reference, "{{step_1['output']['task_id']}}");
});

test('generation sends one asynchronous request for prompt, image, and ordered views', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: { task_id: taskId } }));
  const inputs = [
    [{ mode: 'prompt', input: '  A chair  ' }, { prompt: 'A chair' }],
    [{ mode: 'image', input: 'https://example.test/front.png', model: 'P1-20260311', texture: 'none' }, { image_url: 'https://example.test/front.png' }],
    [{ mode: 'views', input: '["https://example.test/front.png",null,"https://example.test/back.jpg"]' }, { image_urls: ['https://example.test/front.png', null, 'https://example.test/back.jpg'] }],
  ];
  for (const [propsValue, shape] of inputs) {
    const result = await actions.generate_model.run({ auth, propsValue });
    assert.deepEqual(result, { task_id: taskId, status: 'submitted' });
    const [request] = send.mock.calls.at(-1).arguments;
    assert.equal(request.url, 'https://api.acedata.cloud/tripo/generations');
    assert.equal(request.headers.Authorization, 'Bearer offline-fixture');
    assert.deepEqual(request.body, { action: 'generate', async: true, model: propsValue.model ?? 'v3.1-20260211', texture: propsValue.texture ?? 'standard', ...shape });
  }
  assert.equal(send.mock.callCount(), 3);
});

test('invalid generation and credentials are rejected before any request', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: { task_id: taskId } }));
  for (const propsValue of [
    { mode: 'prompt', input: ' ' }, { mode: 'prompt', input: 'x'.repeat(1025) },
    { mode: 'image', input: 'http://example.test/a.png' }, { mode: 'image', input: 'https://user:pass@example.test/a.png' },
    { mode: 'views', input: 'no' }, { mode: 'views', input: '[null,"https://example.test/back.png"]' },
    { mode: 'views', input: '["https://example.test/front.png",null]' }, { mode: 'invalid', input: 'x' },
    { mode: 'prompt', input: 'chair', model: 'invalid' }, { mode: 'prompt', input: 'chair', texture: 'invalid' },
  ]) await assert.rejects(actions.generate_model.run({ auth, propsValue }));
  await assert.rejects(actions.generate_model.run({ auth: { secret_text: 'Bearer fixture' }, propsValue: { mode: 'prompt', input: 'chair' } }), /without the Bearer/);
  assert.equal(send.mock.callCount(), 0);
});

test('same task ID can move from pending to a completed model without submitting twice', async (t) => {
  const responses = [task(undefined), task(terminal([asset]), { finished_at: 1700000000 })];
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  const pending = await actions.get_task.run({ auth, propsValue: { lookupType: 'id', reference: taskId } });
  assert.equal(pending.status, 'pending');
  assert.equal(pending.model_url, '');
  const completed = await actions.get_task.run({ auth, propsValue: { lookupType: 'id', reference: taskId } });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.task_id, taskId);
  assert.equal(completed.trace_id, traceId);
  assert.equal(completed.model_url, asset.model_url);
  assert.equal(completed.preview_url, asset.image_url);
  assert.deepEqual(completed.assets, [asset]);
  for (const call of send.mock.calls) assert.deepEqual(call.arguments[0].body, { action: 'retrieve', id: taskId });
});

test('a preview is pending until the original task has a finish timestamp', async (t) => {
  const preview = terminal([asset]);
  const responses = [task(preview), task(preview, { finished_at: null }), task(preview, { finished_at: 1700000000 })];
  t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  const propsValue = { lookupType: 'id', reference: taskId };
  for (let i = 0; i < 2; i++) {
    const pending = await actions.get_task.run({ auth, propsValue });
    assert.equal(pending.status, 'pending');
    assert.equal(pending.model_url, '');
  }
  const completed = await actions.get_task.run({ auth, propsValue });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.model_url, asset.model_url);
});

test('trace lookup returns rig-check results, explicit failures, and unresolved references', async (t) => {
  const rig = { id: assetId, riggable: true, rig_type: 'humanoid' };
  const responses = [task(terminal([rig]), { type: 'animations', finished_at: 1 }), task({ success: false, task_id: taskId, trace_id: traceId, error: { code: 'content_rejected', message: 'private upstream detail' } }, { finished_at: 1 }), {}];
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  const propsValue = { lookupType: 'trace_id', reference: traceId };
  const completed = await actions.get_task.run({ auth, propsValue });
  assert.equal(completed.status, 'completed'); assert.deepEqual(completed.rig_checks, [rig]);
  const failed = await actions.get_task.run({ auth, propsValue });
  assert.equal(failed.status, 'failed'); assert.equal(failed.error_code, 'content_rejected');
  assert.doesNotMatch(JSON.stringify(failed), /private upstream detail/);
  const missing = await actions.get_task.run({ auth, propsValue }); assert.equal(missing.status, 'unresolved');
  for (const call of send.mock.calls) assert.deepEqual(call.arguments[0].body, { action: 'retrieve', trace_id: traceId });
});

test('rejects mismatched tasks and invalid terminal output without leaking input or credentials', async (t) => {
  const responses = [
    { ...task(terminal([asset])), id: assetId },
    task({ ...terminal([asset]), task_id: assetId }, { finished_at: 1 }),
    task(terminal([{ ...asset, model_url: 'http://example.test/model.glb' }]), { finished_at: 1 }),
    task(terminal([{ ...asset, format: 'invalid' }]), { finished_at: 1 }),
  ];
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  for (let i = 0; i < 4; i++) await assert.rejects(actions.get_task.run({ auth, propsValue: { lookupType: 'id', reference: taskId } }));
  await assert.rejects(actions.get_task.run({ auth, propsValue: { lookupType: 'id', reference: 'not-a-uuid' } }), /UUID/);
  assert.equal(send.mock.callCount(), 4);
});

test('rejects invalid completion timestamps instead of returning a model', async (t) => {
  const responses = [task(terminal([asset]), { finished_at: 'later' }), task(terminal([asset]), { finished_at: -1 })];
  t.mock.method(transport, 'sendRequest', async () => ({ body: responses.shift() }));
  const propsValue = { lookupType: 'id', reference: taskId };
  await assert.rejects(actions.get_task.run({ auth, propsValue }), /completion time/);
  await assert.rejects(actions.get_task.run({ auth, propsValue }), /completion time/);
});

test('a rejected or ambiguous generation never retries', async (t) => {
  const send = t.mock.method(transport, 'sendRequest', async () => ({ body: {} }));
  await assert.rejects(actions.generate_model.run({ auth, propsValue: { mode: 'prompt', input: 'chair' } }), /Check request history/);
  assert.equal(send.mock.callCount(), 1);
});
