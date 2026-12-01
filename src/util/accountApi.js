let getHandle=()=>null;
export function setAccountSessionGetter(fn){getHandle=fn;}
export async function accountApi(path,body,method='GET'){
 const handle=getHandle();
 const r=await fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}${path}`,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(handle?{Authorization:`Bearer ${handle}`}:{})},body:body?JSON.stringify(body):undefined,credentials:'omit'});
 const d=await r.json().catch(()=>({}));
 if(!r.ok){if(r.status===401&&typeof window!=='undefined')window.dispatchEvent(new Event('account:session-expired'));throw new Error(d.message||d.error||'Request failed');}
 return d;
}
