import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,Search,X,Package} from 'lucide-react';
import {api,errorMessage} from '../services/workspace';
import {money} from '../services/commerce';
import {ProductPhoto} from '../pages/shop/shared';
import gsap from 'gsap';
function SearchDialog({close}){
 const dialog=useRef(null),input=useRef(null),navigate=useNavigate();
 const [q,setQ]=useState(''),[result,setResult]=useState({query:null,products:[],total:0,error:''});
 const term=q.trim(),loading=term!==result.query;
 useEffect(()=>{const el=dialog.current;el.showModal();input.current?.focus();if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){gsap.fromTo(el,{opacity:0,scale:.96,y:-12},{opacity:1,scale:1,y:0,duration:.24,ease:'power2.out'});}return()=>{gsap.killTweensOf(el);if(el.open)el.close();};},[]);
 useEffect(()=>{const abort=new AbortController(),timer=window.setTimeout(()=>{api.get('/shop/products',{params:{q:term},signal:abort.signal}).then(r=>{if(!abort.signal.aborted)setResult({query:term,products:r.data.products.slice(0,6),total:r.data.total,error:''});}).catch(e=>{if(!abort.signal.aborted)setResult({query:term,products:[],total:0,error:errorMessage(e)});});},term?260:0);return()=>{clearTimeout(timer);abort.abort();};},[term]);
 function submit(e){e.preventDefault();close();navigate('/shop'+(term?'?q='+encodeURIComponent(term):''));}
 return <dialog ref={dialog} className="global-search-dialog" aria-labelledby="global-search-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===dialog.current)close();}}><div className="global-search-inner"><div className="global-search-heading"><h2 id="global-search-title">Search Rayeva</h2><button type="button" className="shop-icon-button" aria-label="Close search" onClick={close}><X size={22}/></button></div><form className="global-search-form" onSubmit={submit}><Search size={25}/><input ref={input} aria-label="Search products, categories and tags" placeholder="Search products, categories, tags…" maxLength={80} value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button type="button" className="shop-icon-button" aria-label="Clear search" onClick={()=>{setQ('');input.current?.focus();}}><X size={18}/></button>}<button className="shop-primary">Search <ArrowRight size={17}/></button></form><div className="global-search-results" aria-live="polite">{loading?<p role="status">Searching…</p>:result.error?<p role="alert">{result.error}</p>:result.products.length===0?<div className="shop-empty"><Package size={25}/><p>No matching products. Try another keyword.</p></div>:<><p className="shop-subtitle">{term?result.total+' matching products':'Browse products'}</p>{result.products.map(p=><Link key={p._id} to={'/shop/'+p._id} onClick={close} className="global-search-result"><ProductPhoto imageUrl={p.imageUrl} demoSku={p.demoSku} name={p.name}/><span><strong>{p.name}</strong><small>{p.category} · {p.stock>0?'In stock':'Sold out'}</small></span><b>{money(p.pricePaise)}</b><ArrowRight size={17}/></Link>)}</>}</div><button className="shop-secondary global-search-all" onClick={submit}>View all results <ArrowRight size={17}/></button></div></dialog>;
}
export default function GlobalSearch(){
 const [open,setOpen]=useState(false),button=useRef(null);
 useEffect(()=>{function handle(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setOpen(true);}}window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle);},[]);
 function close(){setOpen(false);button.current?.focus();}
 return <><button ref={button} type="button" className="shop-search-trigger" onClick={()=>setOpen(true)} aria-label="Search products" aria-haspopup="dialog" aria-expanded={open}><Search size={22}/><span>Search</span><kbd>Ctrl K</kbd></button>{open&&<SearchDialog close={close}/>}</>;
}
