import { required } from './env';

export async function redisCommand<T=any>(...args: (string|number)[]): Promise<T> {
  const url = required('SESSION_STORE_URL').replace(/\/$/, '');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost') throw new Error('SESSION_STORE_URL must use HTTPS.');
  const token = required('SESSION_STORE_TOKEN');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args.map(String)),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Session store request failed (${response.status})`);
  const body = await response.json();
  if (body.error) throw new Error('Session store command failed');
  return body.result as T;
}
