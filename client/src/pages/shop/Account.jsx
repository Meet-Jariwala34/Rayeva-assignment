import {useState,useRef} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';
import {api,errorMessage} from '../../services/workspace';
import {safeReturn} from '../../services/commerce';
export default function Account({signup=false}){
 const [params]=useSearchParams(),navigate=useNavigate(),next=safeReturn(params.get('next')),lock=useRef(false);
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError('');
 try{const r=await api.post(signup?'/api/signup/user':'/api/login/user',{...(signup?{name}:{}),email,password});if(!r.data.success){setError(r.data.message||'Unable to continue.');return;}
 if(signup){navigate('/login?next='+encodeURIComponent(next));return;}
 localStorage.setItem('userToken',r.data.token);localStorage.setItem('userExpired',Date.now()+2*60*60*1000);navigate(next,{replace:true});
 }catch(e){setError(errorMessage(e));}finally{lock.current=false;setBusy(false);}}
 return <main className="shop-page"><div className="shop-panel shop-auth"><h1>{signup?'Create your account':'Welcome back'}</h1><p className="shop-subtitle">{signup?'Create an account to place and track orders.':'Sign in to continue shopping and manage your orders.'}</p>{error&&<div className="shop-error" role="alert">{error}</div>}<form className="shop-form" onSubmit={submit}>{signup&&<label>Full name<input className="shop-field" required maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>}<label>Email address<input className="shop-field" required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input className="shop-field" required type="password" minLength={signup?6:undefined} maxLength={72} autoComplete={signup?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="shop-primary" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'} <ArrowRight size={17}/></button></form><Link className="shop-text-link" to={(signup?'/login':'/signup')+'?next='+encodeURIComponent(next)}>{signup?'Already registered? Sign in':'New to Rayeva? Create account'}</Link></div></main>;
}
