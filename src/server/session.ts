const security = require('./security.cjs');
import { redisCommand } from './redis';
import { verifyFirebaseToken, refreshFirebaseSession } from './firebaseIdentity';

const ttl = () => { const n=Number(process.env.SESSION_TTL_SECONDS||28800); return Number.isFinite(n)?Math.min(2592000,Math.max(300,Math.floor(n))):28800; };
const digest = security.sha256;

export type Session = { uid: string; email: string; firebaseIdToken: string; firebaseRefreshToken?: string; createdAt: number; expiresAt: number };
export async function createSession(data: Omit<Session,'createdAt'|'expiresAt'>) {
  const handle = security.opaqueHandle();
  const seconds = ttl(), now = Date.now();
  await redisCommand('SET', `account:session:${digest(handle)}`, JSON.stringify({...data,createdAt:now,expiresAt:now+seconds*1000}), 'EX', seconds, 'NX');
  return { handle, expiresAt: now + seconds*1000 };
}
export async function getSession(handle?: string): Promise<Session|null> {
  if (!security.isOpaqueHandle(handle)) return null;
  const raw = await redisCommand<string|null>('GET', `account:session:${digest(handle)}`);
  if (!raw) return null;
  const session = JSON.parse(raw) as Session;
  if (!security.isSessionActive(session)) { await revokeSession(handle); return null; }
  try { await verifyFirebaseToken(session.firebaseIdToken); }
  catch (error:any) {
    if (error?.code !== 'auth/id-token-expired' || !session.firebaseRefreshToken) { await revokeSession(handle); return null; }
    try {
      const refreshed=await refreshFirebaseSession(session.firebaseRefreshToken);
      await verifyFirebaseToken(refreshed.idToken);
      session.firebaseIdToken=refreshed.idToken; session.firebaseRefreshToken=refreshed.refreshToken;
      await redisCommand('SET',`account:session:${digest(handle)}`,JSON.stringify(session),'EX',Math.max(60,Math.floor((session.expiresAt-Date.now())/1000)));
    } catch { await revokeSession(handle); return null; }
  }
  return session;
}

export async function updateSession(handle:string, patch:Partial<Session>) {
 const current=await getSession(handle);
 if(!current) throw new Error('Session expired');
 const next={...current,...patch};
 await redisCommand('SET',`account:session:${digest(handle)}`,JSON.stringify(next),'EX',Math.max(60,Math.floor((next.expiresAt-Date.now())/1000)));
 return next;
}

export async function revokeSession(handle: string) {
  await redisCommand('DEL', `account:session:${digest(handle)}`);
}
export function bearer(req: any): string|undefined {
  const header = req.headers.authorization || '';
  return /^Bearer [A-Za-z0-9_-]{40,100}$/.test(header) && security.isOpaqueHandle(header.slice(7)) ? header.slice(7) : undefined;
}
export async function requireSession(req: any, res: any) {
  const handle = bearer(req);
  if (!handle) { res.status(401).json({error:'authentication_required'}); return null; }
  const session = await getSession(handle);
  if (!session) { res.status(401).json({error:'session_expired'}); return null; }
  return session;
}
