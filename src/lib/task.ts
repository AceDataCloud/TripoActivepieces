import { post, record } from './client';
import { FORMATS, httpsUrl, taskReference } from './contracts';

type Asset = { id: string; format: string; model_url: string; image_url?: string; container?: string };
type RigCheck = { id: string; riggable: boolean; rig_type?: string };

function empty(reference: string) {
  return { status: 'unresolved', reference, task_id: '', trace_id: '', model_url: '', preview_url: '',
    format: '', error_code: '', assets: [] as Asset[], rig_checks: [] as RigCheck[] };
}

export function submission(value: unknown) {
  const submitted = record(value);
  if (submitted.success === false || submitted.error) {
    throw new Error('The task was not accepted. Check request history before resubmitting.');
  }
  let id: string;
  try { id = taskReference(submitted.task_id, 'id'); }
  catch { throw new Error('No usable task ID was returned. Check request history before resubmitting.'); }
  return { task_id: id, status: 'submitted' };
}

function assets(data: unknown): { models: Asset[]; checks: RigCheck[] } {
  if (!Array.isArray(data) || !data.length) throw new Error('The completed task did not return recognizable results.');
  const models: Asset[] = [];
  const checks: RigCheck[] = [];
  for (const raw of data) {
    const item = record(raw);
    const id = taskReference(item.id, 'id');
    if (typeof item.riggable === 'boolean') {
      const check: RigCheck = { id, riggable: item.riggable };
      if (typeof item.rig_type === 'string') check.rig_type = item.rig_type;
      checks.push(check);
      continue;
    }
    if (typeof item.format !== 'string' || !FORMATS.includes(item.format)) throw new Error('The task returned an unsupported model format.');
    const model: Asset = { id, format: item.format, model_url: httpsUrl(item.model_url) };
    if (item.image_url) model.image_url = httpsUrl(item.image_url);
    if (item.container === 'ZIP') model.container = 'ZIP';
    models.push(model);
  }
  return { models, checks };
}

export async function getExistingTask(token: string, kind: string, rawReference: unknown) {
  const reference = taskReference(rawReference, kind);
  const envelope = record(await post(token, '/tripo/tasks', { action: 'retrieve', [kind]: reference }));
  const result = empty(reference);
  if (!Object.keys(envelope).length) return result;
  const id = taskReference(envelope.id, 'id');
  const trace = taskReference(envelope.trace_id, 'trace_id');
  if ((kind === 'id' ? id : trace) !== reference) throw new Error('The response did not match the requested original task.');
  result.status = 'pending';
  result.task_id = id;
  result.trace_id = trace;
  const response = record(envelope.response);
  if (!Object.keys(response).length || envelope.finished_at === null || envelope.finished_at === undefined) return result;
  if (typeof envelope.finished_at !== 'number' || !Number.isFinite(envelope.finished_at) || envelope.finished_at < 0) {
    throw new Error('The task returned an invalid completion time.');
  }
  if (typeof response.success !== 'boolean' || taskReference(response.task_id, 'id') !== id || response.trace_id !== trace) {
    throw new Error('The terminal result did not match the requested original task.');
  }
  if (!response.success) {
    result.status = 'failed';
    const code = record(response.error).code;
    result.error_code = typeof code === 'string' && /^[A-Za-z0-9._-]{1,120}$/.test(code) ? code : 'task_failed';
    return result;
  }
  const { models, checks } = assets(response.data);
  result.status = 'completed';
  result.assets = models;
  result.rig_checks = checks;
  if (models.length) {
    result.model_url = models[0].model_url;
    result.preview_url = models[0].image_url ?? '';
    result.format = models[0].format;
  }
  return result;
}
