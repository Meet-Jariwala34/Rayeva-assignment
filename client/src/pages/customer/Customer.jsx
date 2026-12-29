import ThemeToggle from '../../components/ThemeToggle';
import {clearCustomer} from '../../services/customerSession';
import {useCustomerSession} from '../../services/useCustomerAccount';
import {useState,useEffect,useRef} from 'react';
import {Link,Navigate,useNavigate,useSearchParams} from 'react-router-dom';
import {ArrowUp,ArrowLeft,Leaf,PackageSearch,MessageCircle,RefreshCw,UserRound,Copy,Check,ChevronDown} from 'lucide-react';
import gsap from 'gsap';
import {api,auth,errorMessage} from '../../services/workspace';
import '../../workspace.css';
import {authReturn,money} from '../../services/commerce';
import {ProductPhoto} from '../shop/shared';
import '../../shop.css';

function MessageText({text}){
 // React escapes all strings, no raw HTML from the AI.
 return text.split('\n').map((line,i)=><div key={i} className="chat-line">{line.split(/(\*\*[^*]+\*\*)/g).map((part,j)=>part.startsWith('**')&&part.endsWith('**')?<strong key={j}>{part.slice(2,-2)}</strong>:part)}</div>);
}
function ChatMessage({m,latestRef}){
 const [copied,setCopied]=useState(false);
 async function copy(){try{await navigator.clipboard.writeText(m.content);setCopied(true);}catch{/* no clipboard permission */}}
 return <div ref={latestRef} className={'conversation-message '+(m.role==='user'?'conversation-user':'conversation-assistant')}><span className="conversation-avatar">{m.role==='user'?<UserRound size={17}/>:<Leaf size={18}/>}</span><div className="conversation-message-body"><span className="conversation-name">{m.role==='user'?'You':m.role==='admin'?'Rayeva team':'Rayeva assistant'}</span><div className="conversation-bubble"><MessageText text={m.content}/></div>{m.role!=='user'&&<button className="conversation-copy" onClick={copy} aria-label={copied?'Message copied':'Copy response'}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'Copied':'Copy'}</button>}</div></div>;
}
function ProductContext({product,onRetry,context}){
 if(!product)return null;
 const p=context.data;
 return <section className="conversation-product" aria-label="Selected product">
 {p?<><ProductPhoto imageUrl={p.imageUrl} name={p.name} demoSku={p.demoSku}/><div className="conversation-product-info"><small>Discussing this product</small><Link to={'/shop/'+p._id}>{p.name}</Link><p>{money(p.pricePaise)} · <span>{p.stock>0?p.stock+' available':'Sold out'}</span></p><details><summary>Product details</summary><p>{p.description}</p>{p.category&&<p>{p.category}{p.subCategory?' / '+p.subCategory:''}</p>}</details></div></>:<div className="conversation-product-info" role="status">{context.error?<>{context.error} <button className="rv-ghost" onClick={onRetry}>Retry</button> <Link to="/shop">Browse products</Link></>:'Loading selected product…'}</div>}
 </section>;
}
function Chat({token,account,product,order,returnPath}){
 const navigate=useNavigate(),root=useRef(null),scroller=useRef(null),last=useRef(null),typing=useRef(null),sending=useRef(false),controller=useRef(null),textarea=useRef(null),nearBottom=useRef(true);
 const [messages,setMessages]=useState([]),[draft,setDraft]=useState(order&&/^RAY-[A-Z0-9]{1,24}$/i.test(order)?'Track my order '+order:product?'':''),
 [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[failed,setFailed]=useState(null),[reload,setReload]=useState(0),[showLatest,setShowLatest]=useState(false);
 const [context,setContext]=useState({data:null,error:''}),[contextRetry,setContextRetry]=useState(0);
 useEffect(()=>{if(!product)return;const abort=new AbortController();api.get('/shop/products/'+encodeURIComponent(product),{signal:abort.signal}).then(r=>{if(!abort.signal.aborted)setContext({data:r.data.product,error:''});}).catch(e=>{if(!abort.signal.aborted)setContext({data:null,error:errorMessage(e)});});return()=>abort.abort();},[product,contextRetry]);
 const canSend=ready&&(!product||Boolean(context.data));
 useEffect(()=>{const abort=new AbortController();api.get('/customer/ai/history',{...auth(token),signal:abort.signal}).then(r=>{if(!abort.signal.aborted){setMessages(r.data.messages||[]);setReady(true);setError('');}}).catch(e=>{if(abort.signal.aborted)return;if(e.response?.status===401){clearCustomer();navigate(authReturn(returnPath),{replace:true});}else setError(errorMessage(e));});return()=>{abort.abort();controller.current?.abort();};},[token,reload,navigate,returnPath]);
 function scrollLatest(){if(scroller.current){scroller.current.scrollTop=scroller.current.scrollHeight;nearBottom.current=true;setShowLatest(false);}}
 useEffect(()=>{if(nearBottom.current&&scroller.current)scroller.current.scrollTop=scroller.current.scrollHeight;if(!last.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const tween=gsap.fromTo(last.current,{y:7,opacity:.75},{y:0,opacity:1,duration:.22});return()=>tween.kill();},[messages.length,busy]);
 useEffect(()=>{if(!busy||!typing.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const ctx=gsap.context(()=>gsap.to('.rv-dot',{y:-4,opacity:.4,repeat:-1,yoyo:true,stagger:.13,duration:.35,ease:'sine.inOut'}),typing);return()=>ctx.revert();},[busy]);
 async function send(value,retry=false){
  const message=(retry?value.message:value).trim();if(!canSend||!message||sending.current||message.length>1000)return;
  const requestId=retry?value.requestId:crypto.randomUUID();
  sending.current=true;nearBottom.current=true;setBusy(true);setError('');setFailed(null);setDraft('');
  if(!retry)setMessages(prev=>[...prev,{role:'user',content:message}]);
  const abort=new AbortController();controller.current=abort;
  try{const r=await api.post('/customer/ai/chats',{message,requestId,productId:product||undefined},{...auth(token),signal:abort.signal});if(!abort.signal.aborted)setMessages(prev=>[...prev,{role:'bot',content:r.data.reply}]);}
  catch(e){if(!abort.signal.aborted){if(e.response?.status===401){clearCustomer();navigate(authReturn(returnPath),{replace:true});}else{setError(errorMessage(e));setFailed({message,requestId});}}}
  finally{sending.current=false;setBusy(false);}
 }
 const actions=product?[['Product details','Tell me about this product.'],['Check availability','Availability'],['Check price','Price']]:[['Track an order',order?'Track my order '+order:'Track my order'],['Product help','I have a question about a product.']];
 return <div ref={root} className="rv-workspace conversation-app"><header className="conversation-top"><Link to="/shop" className="conversation-back"><ArrowLeft size={20}/><span>Shop</span></Link><Link to="/" className="conversation-brand"><Leaf size={23}/> Rayeva</Link><div className="conversation-top-actions"><ThemeToggle/><Link className="rv-ghost" to="/account" aria-label="My account"><UserRound size={18}/><span>Account</span></Link></div></header><main className="conversation-layout"><aside className="conversation-sidebar"><div className="conversation-side-logo"><Leaf size={25}/></div><h1>Customer support</h1><p>Get help with your products and orders.</p><Link to="/orders"><PackageSearch size={19}/> My orders</Link><Link to="/shop"><MessageCircle size={19}/> Browse products</Link><div className="conversation-side-bottom"><p>Signed in as</p><strong>{account.name}</strong><small>Never share passwords or payment details in chat.</small></div></aside><section className="conversation-panel" aria-label="AI customer support"><header className="conversation-header"><span className="conversation-agent"><Leaf size={24}/></span><div><h2>Rayeva assistant</h2><p><i className={ready?'conversation-online':''}/>{ready?'AI support · Ready':error?'Connection unavailable':'Connecting…'}</p></div><Link className="conversation-order-link" to="/orders"><PackageSearch size={19}/><span>Orders</span></Link></header><ProductContext product={product} context={context} onRetry={()=>setContextRetry(n=>n+1)}/><div className="conversation-scroll" ref={scroller} role="log" aria-label="Conversation" aria-live="polite" onScroll={()=>{const e=scroller.current;if(!e)return;nearBottom.current=e.scrollHeight-e.scrollTop-e.clientHeight<100;setShowLatest(!nearBottom.current);}}>{!messages.length&&<div className="conversation-welcome"><span className="conversation-welcome-icon"><Leaf size={32}/></span><h2>Hi {account.name?.split(' ')[0]||'there'}, how can we help?</h2><p>{product?context.data?'Ask about '+context.data.name+', its price or availability.':'Loading your selected product…':order?'I can check the current status of your order.':'Ask about a product or get help tracking an order.'}</p><div className="conversation-suggestions">{actions.map(([label,query])=><button disabled={!canSend||busy} key={label} onClick={()=>send(query)}>{label}<ArrowUp size={15}/></button>)}</div></div>}{messages.map((m,i)=><ChatMessage m={m} key={i} latestRef={i===messages.length-1?last:null}/>)}{busy&&<div ref={typing} className="conversation-message"><span className="conversation-avatar"><Leaf size={18}/></span><div className="conversation-message-body"><span className="conversation-name">Rayeva assistant</span><div className="conversation-bubble rv-typing" role="status"><i className="rv-dot"/><i className="rv-dot"/><i className="rv-dot"/><span>Preparing a reply</span></div></div></div>}</div>{showLatest&&<button className="conversation-latest" onClick={scrollLatest}><ChevronDown size={16}/> Latest message</button>}{error&&<div className="conversation-error" role="alert"><span>{error}</span><button disabled={busy} onClick={()=>failed?send(failed,true):setReload(v=>v+1)}><RefreshCw size={15}/> Retry</button></div>}<div className="conversation-bottom">{messages.length>0&&<div className="conversation-quick">{actions.map(([label,query])=><button disabled={!canSend||busy||Boolean(failed)} key={label} onClick={()=>send(query)}>{label}</button>)}</div>}<form className="conversation-composer" onSubmit={e=>{e.preventDefault();send(draft);}}><textarea ref={textarea} rows={1} aria-label="Your message" placeholder={context.data?'Ask about '+context.data.name+'…':'Type your message…'} maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(draft);}}} disabled={!canSend||busy||Boolean(failed)}/><button className="conversation-send" disabled={!canSend||busy||!draft.trim()||Boolean(failed)} aria-label="Send message"><ArrowUp size={22}/></button></form><p className="conversation-note">AI-generated responses may be imperfect. Order information is checked against your account.</p></div></section></main></div>;
}
export default function Customer(){
 const {token,account,status,refresh}=useCustomerSession(),[params]=useSearchParams();
 const order=params.get('order'),product=params.get('product'),returnPath='/user/chats'+(order?'?order='+encodeURIComponent(order):product?'?product='+encodeURIComponent(product):'');
 if(status==='guest')return <Navigate replace to={authReturn(returnPath)}/>;
 if(status!=='verified')return <main className="rv-workspace rv-center"><div className="rv-card" role="status">{status==='checking'?'Verifying your session…':<>Unable to verify your account.<button className="rv-primary" onClick={refresh}>Retry</button></>}</div></main>;
 return <Chat key={token+returnPath} token={token} account={account} order={order} product={product} returnPath={returnPath}/>;
}
