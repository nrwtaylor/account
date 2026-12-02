import { finishProviderAuth } from '../../../../server/oauthProviders';
import { accountUrl } from '../../../../server/env';
export default async function handler(req,res) {
 if(req.method!=='GET') return res.status(405).end();
 const origin=accountUrl();
 try {
  if(req.query.error) throw new Error('Sign-in was cancelled or declined by the identity provider.');
  const result=await finishProviderAuth(String(req.query.state||req.query.oauth_token||''),String(req.query.code||req.query.oauth_verifier||''));
  res.setHeader('Cache-Control','no-store, max-age=0'); res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'nonce-account-oauth'; frame-ancestors 'none'; base-uri 'none'`);
  const payload=JSON.stringify(result).replace(/</g,'\\u003c');
  return res.status(200).send(`<!doctype html><html><head><meta charset="utf-8"><title>Signing in…</title></head><body><p>Completing sign-in…</p><script nonce="account-oauth">if(window.opener){window.opener.postMessage({type:'account:oauth-complete',payload:${payload}},${JSON.stringify(origin)});window.close()}else{document.body.textContent='Please close this window and try signing in again.'}</script></body></html>`);
 } catch(e) {
  res.setHeader('Cache-Control','no-store, max-age=0'); res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'nonce-account-oauth'; frame-ancestors 'none'; base-uri 'none'`);
  return res.status(400).send(`<!doctype html><html><head><meta charset="utf-8"><title>Sign-in failed</title></head><body><p>Sign-in could not be completed. Close this window and try again.</p><script nonce="account-oauth">if(window.opener){window.opener.postMessage({type:'account:oauth-error',message:'Sign-in could not be completed. Please try again.'},${JSON.stringify(origin)});window.close()}</script></body></html>`);
 }
}
