import { HttpMethod } from '@activepieces/pieces-common';
import { httpClient } from './secure-http';

type ApiPath = '/tripo/generations' | '/tripo/tasks';

export async function post(token: string, path: ApiPath, body: Record<string, unknown>): Promise<unknown> {
  const key = typeof token === 'string' ? token.trim() : '';
  if (!key || /^Bearer\s/i.test(key) || /[^\x21-\x7e]/.test(key)) {
    throw new Error('Enter the application API key without the Bearer prefix.');
  }
  const response = await httpClient.sendRequest<unknown>({
    method: HttpMethod.POST,
    url: 'https://api.acedata.cloud' + path,
    headers: {
      Authorization: 'Bearer ' + key,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body,
  });
  return response.body;
}

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}
