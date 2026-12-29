import {useEffect,useState,useSyncExternalStore} from 'react';
import {useLocation} from 'react-router-dom';
import {customerToken,clearCustomer} from './customerSession';
import {api,auth} from './workspace';
function subscribe(cb){
 window.addEventListener('storage',cb);
 window.addEventListener('rayeva-customer-session',cb);
 return ()=>{window.removeEventListener('storage',cb);window.removeEventListener('rayeva-customer-session',cb);};
}
export function useCustomerAccount(){
 const token=useSyncExternalStore(subscribe,customerToken,()=>null),{key}=useLocation();
 const [verified,setVerified]=useState(null);
 useEffect(()=>{
  if(!token)return;
  const controller=new AbortController();
  api.get('/verify/user',{...auth(token),signal:controller.signal}).then(r=>{
   if(!controller.signal.aborted&&r.data.success&&r.data.user)setVerified({token,key,user:r.data.user});
  }).catch(e=>{if(!controller.signal.aborted&&e.response?.status===401&&customerToken()===token)clearCustomer();});
  return()=>controller.abort();
 },[token,key]);
 return verified?.token===token&&verified?.key===key?verified.user:null;
}
