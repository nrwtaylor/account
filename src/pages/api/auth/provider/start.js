import { beginProviderAuth } from '../../../../server/oauthProviders';
export default async function handler(req,res) {
 if(req.method!=='GET') return res.status(405).end();
 try { const url=await beginProviderAuth(String(req.query.provider||'')); return res.redirect(302,url); }
 catch(e) { return res.status(400).json({error:'provider_unavailable',message:e.message||'Provider sign-in is unavailable.'}); }
}
