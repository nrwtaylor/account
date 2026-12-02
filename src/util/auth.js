import React,{createContext,useContext,useEffect,useState} from 'react';
import {setAccountSessionGetter} from './accountApi';
import {GoogleAuthProvider, inMemoryPersistence, setPersistence, signInWithPopup, signOut as firebaseSignOut} from 'firebase/auth';

const Context=createContext(null);
let memorySession=null;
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
 const signinWithProvider=async(name)=>{
   if(name!=='google') throw new Error('This sign-in provider is not enabled.');
   setLoading(true);
   let firebaseAuth=null;
   let firebaseSignOut=null;
   try {
     // Load Firebase Auth only in the browser, not during Next.js SSR.
     const {firebaseApp}=await import('./firebase');
     const authSdk=await import('firebase/auth');
     const {getAuth,GoogleAuthProvider,inMemoryPersistence,setPersistence,signInWithPopup}=authSdk;
     firebaseSignOut=authSdk.signOut;
     firebaseAuth=getAuth(firebaseApp);
     await setPersistence(firebaseAuth,inMemoryPersistence);
     const result=await signInWithPopup(firebaseAuth,new GoogleAuthProvider());
     const credential=GoogleAuthProvider.credentialFromResult(result);
     if(!credential?.accessToken) throw new Error('Google did not return an access token.');
     // Only the short-lived Google access token crosses to Account. Firebase ID and
     // refresh tokens are obtained and retained server-side by Firebase Identity Toolkit.
     const data=await api('/api/auth/provider/firebase',{provider:'google',accessToken:credential.accessToken});
     setAuth(data);
     return data.user;
   } finally {
     // Clear Firebase's temporary browser-side OAuth state. Account keeps its own
     // opaque session handle in memory.
     if(firebaseAuth && firebaseSignOut) await firebaseSignOut(firebaseAuth).catch(()=>{});
     setLoading(false);
   }
 };
 const signout=async()=>{try{if(memorySession) await api('/api/auth/session',null,'DELETE');}finally{memorySession=null;memoryUser=null;setUser(false);setChecked(true);}};
 const sendPasswordResetEmail=(email)=>api('/api/auth/reset',{email});
 const updateProfile=async(data)=>{await api('/api/auth/profile',data,'PATCH'); if(memoryUser){memoryUser={...memoryUser,...data};setUser(memoryUser);}};
 const refresh=async()=>{if(!memorySession){setUser(false);setChecked(true);return;}try{const d=await api('/api/auth/session',null,'GET');setUser(d.user);memoryUser=d.user;setChecked(true);}catch{memorySession=null;memoryUser=null;setUser(false);setChecked(true);}};
 useEffect(()=>{refresh();const expire=()=>{memorySession=null;memoryUser=null;setUser(false);setChecked(true);};window.addEventListener('account:session-expired',expire);return()=>window.removeEventListener('account:session-expired',expire);},[]);
 const value={user,authChecked,authLoading:loading,loading,signin,signup,signinWithProvider,signout,sendPasswordResetEmail,updateProfile,refresh,confirmPasswordReset:async(password,code)=>{const r=await fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/api/auth/action`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'resetPassword',oobCode:code,password}),credentials:'omit'});if(!r.ok)throw new Error('Password reset link is invalid or expired.');return r.json();},updatePassword:async(password)=>updateProfile({password})};
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useAuth=()=>useContext(Context)||{user:false,authChecked:true};
export const handleVerifyEmail=(code)=>fetch(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/api/auth/action`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'verifyEmail',oobCode:code}),credentials:'omit'}).then(r=>{if(!r.ok)throw new Error('Verification link is invalid or expired.');return r.json();});
export const handleRecoverEmail=async()=>{throw new Error('Email recovery is not supported by this Account action handler.');};
export function requireAuth(Component) { return function Protected(props){const {user,authChecked}=useAuth(); if(!authChecked||user===null) return <div role='status' aria-live='polite'>Loading account…</div>; if(!user && typeof window!=='undefined') {window.location.assign(`${process.env.NEXT_PUBLIC_ACCOUNT_BASE_PATH||'/account'}/auth/signin`);return null;} return <Component {...props}/>;};}
