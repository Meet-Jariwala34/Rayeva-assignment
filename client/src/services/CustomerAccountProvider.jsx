import {useEffect,useState,useSyncExternalStore,useCallback} from 'react';
import {customerToken,clearCustomer} from './customerSession';
import {api,auth,errorMessage} from './workspace';
import {CustomerAccountContext} from './customerAccountContext';
function subscribe(cb){
 window.addEventListener('storage',cb);window.addEventListener('rayeva-customer-session',cb);window.addEventListener('focus',cb);
 const timer=window.setInterval(cb,15000);
 return()=>{window.removeEventListener('storage',cb);window.removeEventListener('rayeva-customer-session',cb);window.removeEventListener('focus',cb);window.clearInterval(timer);};
}
export function CustomerAccountProvider({children}){
 const token=useSyncExternalStore(subscribe,customerToken,()=>null);
 const [result,setResult]=useState(null),[version,setVersion]=useState(0);
 const refresh=useCallback(()=>setVersion(v=>v+1),[]);
 useEffect(()=>{
  if(!token)return;
  const c=new AbortController();
  api.get('/verify/user',{...auth(token),signal:c.signal}).then(r=>{
   if(!c.signal.aborted&&r.data.success&&r.data.user)setResult({token,version,status:'verified',user:r.data.user});
   else if(!c.signal.aborted)setResult({token,version,status:'error',error:'Unable to verify account.'});
  }).catch(e=>{if(c.signal.aborted)return;if(e.response?.status===401&&customerToken()===token){clearCustomer();return;}setResult({token,version,status:'error',error:errorMessage(e)});});
  return()=>c.abort();
 },[token,version]);
 const current=result?.token===token&&result?.version===version?result:null;
 const status=!token?'guest':current?.status||'checking';
 const updateName=useCallback(user=>setResult(old=>old?.token===customerToken()?{...old,user:{...old.user,...user}}:old),[]);
 return <CustomerAccountContext.Provider value={{token,account:status==='verified'?current.user:null,status,error:current?.error,refresh,updateName}}>{children}</CustomerAccountContext.Provider>;
}
