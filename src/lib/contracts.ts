export const MODELS = ['v3.1-20260211', 'v3.0-20250812', 'v2.5-20250123', 'P1-20260311', 'P2-20260801'];
export const FORMATS = ['GLB', 'STL', 'OBJ', 'FBX', 'USDZ', '3MF'];
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

export function requiredText(value: unknown, limit: number, label: string): string {
  if (typeof value !== 'string') throw new Error(`Enter ${label}.`);
  const text = value.trim();
  if (!text || text.length > limit) throw new Error(`Enter ${label} with 1 to ${limit} characters.`);
  return text;
}

export function httpsUrl(value: unknown): string {
  const text = requiredText(value, 8192, 'a public HTTPS URL');
  if (/[\s\x00-\x1f\x7f]/.test(text)) throw new Error('Enter a valid HTTPS URL without embedded credentials.');
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || text.includes('\\')) throw new Error();
    return text;
  } catch {
    throw new Error('Enter a valid HTTPS URL without embedded credentials.');
  }
}

export function taskReference(value: unknown, kind: string): string {
  if (kind === 'trace_id') return requiredText(value, 256, 'the original trace ID');
  if (kind !== 'id') throw new Error('Choose a task ID or trace ID lookup.');
  const id = requiredText(value, 36, 'the original task ID');
  if (!UUID.test(id)) throw new Error('Enter the original task ID as a UUID.');
  return id.toLowerCase();
}

export function generationInput(mode: string, value: unknown): Record<string, unknown> {
  if (mode === 'prompt') return { prompt: requiredText(value, 1024, 'your model prompt') };
  if (mode === 'image') return { image_url: httpsUrl(value) };
  if (mode === 'views') {
    const text = requiredText(value, 4 * 8192 + 4096, 'the reference views');
    let views: unknown;
    try { views = JSON.parse(text); } catch { throw new Error('Enter reference views as a JSON array.'); }
    if (!Array.isArray(views) || views.length < 2 || views.length > 4) {
      throw new Error('Provide 2 to 4 entries for the reference views.');
    }
    const urls = views.map((item) => item === null ? null : httpsUrl(item));
    if (!urls[0] || urls.filter((item) => item !== null).length < 2) {
      throw new Error('Provide a front image and at least one other view.');
    }
    return { image_urls: urls };
  }
  throw new Error('Choose prompt, image or multiple views for generation.');
}
