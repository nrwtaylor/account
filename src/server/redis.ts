import { required } from './env';
import { createClient } from 'redis';

const client = createClient({
  url: required('SESSION_STORE_URL'),
});

client.on('error', (err) => {
  console.error('Redis error:', err);
});

let connecting: Promise<unknown> | null = null;

async function connectRedis() {
  if (!client.isOpen) {
    connecting ??= client.connect().finally(() => {
      connecting = null;
    });
    await connecting;
  }
}

export async function redisCommand<T = any>(
  ...args: (string | number)[]
): Promise<T> {
  await connectRedis();

  const result = await client.sendCommand(args.map(String));

  return result as T;
}
