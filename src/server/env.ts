export function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}
export const basePath = (process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH || '/account').replace(/\/$/, '');
export const accountUrl = () => { const u=new URL(required('ACCOUNT_PUBLIC_URL')); if(u.protocol!=='https:'&&u.hostname!=='localhost') throw new Error('ACCOUNT_PUBLIC_URL must use HTTPS.'); return u.origin; };
