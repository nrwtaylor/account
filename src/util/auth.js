import React,{createContext,useContext,useEffect,useState} from 'react';
import {setAccountSessionGetter} from './accountApi';
const Context=createContext(null);
let memorySession=null; // Opaque handle only; never persisted or placed in a URL.
let memoryUser=null;
setAccountSessionGetter(()=>memorySession);
async function api(path,body,method='POST') {
 const headers={'Content-Type':'application/json'};
 if(memorySession) headers.Authorization=`Bearer ${memorySession}`;
 const r=await fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH || '/account'}${path}`,{method,headers,body:body?JSON.stringify(body):undefined,credentials:'omit'});
 const data=await r.json().catch(()=>({}));
 if(!r.ok) {
  if(r.status===401&&typeof window!=='undefined') window.dispatchEvent(new Event('account:session-expired'));
  throw Object.assign(new Error(data.message||data.error||'Request failed'),{code:data.error});
 }
 return data;
}
export function AuthProvider({children}) {
 const [user,setUser]=useState(memoryUser);
 const [authChecked,setChecked]=useState(false);
 const [loading,setLoading]=useState(false);
 const setAuth=(data)=>{memorySession=data.session;memoryUser=data.user;setUser(data.user);setChecked(true);};
 const signin=async(email,password)=>{setLoading(true);try{const d=await api('/api/auth/login',{email,password});setAuth(d);return d.user;}finally{setLoading(false);}};
 const signup=async(email,password,name)=>{setLoading(true);try{const d=await api('/api/auth/register',{email,password,name});setAuth(d);return d.user;}finally{setLoading(false);}};
 const signout=async()=>{try{if(memorySession) await api('/api/auth/session',null,'DELETE');}finally{memorySession=null;memoryUser=null;setUser(false);setChecked(true);}};
 const sendPasswordResetEmail=(email)=>api('/api/auth/reset',{email});
 const signinWithProvider=(provider)=>new Promise((resolve,reject)=>{
  if(typeof window==='undefined') return reject(new Error('Social sign-in is only available in a browser.'));
  const width=520,height=680,left=Math.max(0,window.screenX+(window.outerWidth-width)/2),top=Math.max(0,window.screenY+(window.outerHeight-height)/2);
  const popup=window.open(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/api/auth/provider/start?provider=${encodeURIComponent(provider)}`,'account-oauth',`popup=yes,width=${width},height=${height},left=${left},top=${top}`);
  if(!popup) return reject(new Error('Please allow pop-ups to sign in.'));
  let settled=false; const finish=(fn,value)=>{if(settled)return;settled=true;clearInterval(timer);window.removeEventListener('message',onMessage);fn(value);};
  const onMessage=(event)=>{if(event.origin!==window.location.origin||!event.data)return;if(event.data.type==='account:oauth-complete'){setAuth(event.data.payload);finish(resolve,event.data.payload.user);}else if(event.data.type==='account:oauth-error'){finish(reject,new Error(event.data.message||'Social sign-in failed.'));}};
  window.addEventListener('message',onMessage);
  const timer=setInterval(()=>{if(popup.closed)finish(reject,new Error('Sign-in window was closed before completion.'));},500);
 });
 const updateProfile=async(data)=>{await api('/api/auth/profile',data,'PATCH'); if(memoryUser){memoryUser={...memoryUser,...data};setUser(memoryUser);}};
 const refresh=async()=>{if(!memorySession){setUser(false);setChecked(true);return;}try{const d=await api('/api/auth/session',null,'GET');setUser(d.user);memoryUser=d.user;setChecked(true);}catch{memorySession=null;memoryUser=null;setUser(false);setChecked(true);}};
 useEffect(()=>{refresh();const expire=()=>{memorySession=null;memoryUser=null;setUser(false);setChecked(true);};window.addEventListener('account:session-expired',expire);return()=>window.removeEventListener('account:session-expired',expire);},[]);
 const value={user,authChecked,authLoading:loading,loading,signin,signup,signout,sendPasswordResetEmail,updateProfile,refresh,signinWithProvider,confirmPasswordReset:async(password,code)=>{const r=await fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/api/auth/action`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'resetPassword',oobCode:code,password}),credentials:'omit'});if(!r.ok)throw new Error('Password reset link is invalid or expired.');return r.json();},updatePassword:async(password)=>updateProfile({password})};
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useAuth=()=>useContext(Context)||{user:false,authChecked:true};
export const handleVerifyEmail=(code)=>fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/api/auth/action`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'verifyEmail',oobCode:code}),credentials:'omit'}).then(r=>{if(!r.ok)throw new Error('Verification link is invalid or expired.');return r.json();});
export const handleRecoverEmail=async()=>{throw new Error('Email recovery is not supported by this Account action handler.');};
export function requireAuth(Component) { return function Protected(props){const {user,authChecked}=useAuth(); if(!authChecked||user===null) return <div role='status' aria-live='polite'>Loading account…</div>; if(!user && typeof window!=='undefined') {window.location.assign(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/auth/signin`);return null;} return <Component {...props}/>;};}
