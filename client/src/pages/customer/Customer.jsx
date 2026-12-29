import ThemeToggle from '../../components/ThemeToggle';
import {customerToken,clearCustomer} from '../../services/customerSession';
import {useState,useEffect,useRef} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {ArrowUp,Leaf,PackageSearch,MessageCircle,RefreshCw,Sparkles} from 'lucide-react';
import gsap from 'gsap';
import {api,auth,errorMessage} from '../../services/workspace';
import '../../workspace.css';
import {authReturn} from '../../services/commerce';

const welcome={role:'bot',content:"Hi! I'm Rayeva's AI support assistant. I can help with your order status and product questions. How can I help?"};
export default function Customer(){
  const navigate=useNavigate(),root=useRef(null), scroller=useRef(null), last=useRef(null), typing=useRef(null), sending=useRef(false), controller=useRef(null);
  const token=customerToken();
  const [params]=useSearchParams();
  const order=params.get('order'),product=params.get('product');
  const returnPath='/user/chats'+(order?'?order='+encodeURIComponent(order):product?'?product='+encodeURIComponent(product):'');
  const [messages,setMessages]=useState([welcome]),[draft,setDraft]=useState(order&&/^RAY-[A-Z0-9]{1,24}$/i.test(order)?'Track my order '+order:product?'I have a question about this product.':''),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[failed,setFailed]=useState(null);
  useEffect(()=>{
    if(!token){navigate(authReturn(returnPath),{replace:true});return;}
    const abort=new AbortController();
    api.get('/customer/ai/history',{...auth(token),signal:abort.signal}).then(r=>{setMessages([welcome,...r.data.messages]);setReady(true);}).catch(e=>{if(abort.signal.aborted)return;if(e.response?.status===401){clearCustomer();navigate(authReturn(returnPath),{replace:true});}else setError(errorMessage(e));});
    return()=>{abort.abort();controller.current?.abort();};
  },[token,navigate,returnPath]);
  useEffect(()=>{
    if(!ready||!root.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const ctx=gsap.context(()=>gsap.from('.rv-enter',{opacity:0,y:12,duration:.4,stagger:.08,ease:'power2.out'}),root);
    return()=>ctx.revert();
  },[ready]);
  useEffect(()=>{
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(scroller.current)scroller.current.scrollTo({top:scroller.current.scrollHeight,behavior:reduced?'instant':'smooth'});
    if(!last.current||reduced)return;
    const tween=gsap.fromTo(last.current,{y:10,opacity:.5},{y:0,opacity:1,duration:.28,ease:'power2.out'});
    return()=>tween.kill();
  },[messages.length]);
  useEffect(()=>{
    if(!busy||!typing.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const ctx=gsap.context(()=>gsap.to('.rv-dot',{y:-5,opacity:.4,repeat:-1,yoyo:true,stagger:.12,duration:.35,ease:'sine.inOut'}),typing);
    scroller.current?.scrollTo({top:scroller.current.scrollHeight,behavior:'smooth'});
    return()=>ctx.revert();
  },[busy]);
  async function send(value,retry=false){
    const message=(retry?value.message:value).trim();if(!ready||!message||sending.current||message.length>1000)return;
    const requestId=retry?value.requestId:crypto.randomUUID();
    sending.current=true;setBusy(true);setError('');setFailed(null);setDraft('');
    if(!retry)setMessages(prev=>[...prev,{role:'user',content:message}]);
    controller.current=new AbortController();
    try{
      const r=await api.post('/customer/ai/chats',{message,requestId,productId:product||undefined},{...auth(token),signal:controller.current.signal});
      setMessages(prev=>[...prev,{role:'bot',content:r.data.reply}]);
    }catch(e){if(!controller.current.signal.aborted){if(e.response?.status===401){clearCustomer();navigate(authReturn(returnPath),{replace:true});}else{setError(errorMessage(e));setFailed({message,requestId});}}}
    finally{sending.current=false;setBusy(false);}
  }
  function logout(){clearCustomer();navigate('/login');}
  return <div ref={root} className="rv-workspace rv-customer">
    <header className="rv-topbar"><Link className="rv-brand" to="/"><span className="rv-logo"><Leaf size={22}/></span>Rayeva</Link><div className="rv-top-actions"><ThemeToggle/><Link className="rv-ghost" to="/orders">My orders</Link><Link className="rv-ghost" to="/shop">Shop</Link><button className="rv-ghost" onClick={logout}>Sign out</button></div></header>
    <main className="rv-support-shell">
      <aside className="rv-support-aside rv-enter"><span className="rv-feature-icon"><Sparkles size={22}/></span><p className="rv-kicker">CUSTOMER SUPPORT</p><h1>How can we help?</h1><p>Find an order, ask a product question or get help with your shopping experience.</p><div className="rv-aside-links"><button disabled={!ready||busy||Boolean(failed)} onClick={()=>send('I want to track my order.')}><PackageSearch size={20}/><span><strong>Track an order</strong><small>Check status and tracking</small></span></button><button disabled={!ready||busy||Boolean(failed)} onClick={()=>send('I have a question about a product.')}><MessageCircle size={20}/><span><strong>Product questions</strong><small>Ask about your purchase</small></span></button></div><div className="rv-privacy"><Leaf size={17}/><p>Only order details associated with your signed-in account can be displayed. Never share passwords or payment details.</p></div></aside>
      <section className="rv-card rv-chat rv-enter"><div className="rv-chat-head"><span className="rv-logo"><Leaf size={21}/></span><div><h2>Rayeva AI assistant</h2><small>AI-powered support</small></div><span className={'rv-status '+(ready?'rv-online':'')}><i/>{ready?'Ready':'Connecting'}</span></div>
        <div className="rv-chat-messages" ref={scroller} role="log" aria-live="polite">
          {messages.map((m,i)=><div ref={i===messages.length-1?last:null} key={i} className={'rv-message '+(m.role==='user'?'rv-message-user':'')}><div className="rv-message-label">{m.role==='user'?'You':'Rayeva AI'}</div><div className="rv-bubble">{m.content}</div></div>)}
          {busy&&<div className="rv-message" ref={typing}><div className="rv-message-label">Rayeva AI is thinking</div><div className="rv-bubble rv-typing" aria-label="Waiting for AI response"><i className="rv-dot"/><i className="rv-dot"/><i className="rv-dot"/></div></div>}
        </div>
        {error&&<div className="rv-chat-error" role="alert">{error}{failed?<button onClick={()=>send(failed,true)} disabled={busy}><RefreshCw size={15}/> Retry</button>:!ready&&<button onClick={()=>window.location.reload()}>Reload</button>}</div>}
        <form className="rv-composer" onSubmit={e=>{e.preventDefault();send(draft);}}><textarea rows={2} aria-label="Your message" placeholder="Write a message…" maxLength={1000} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send(draft);}}} disabled={!ready||busy||Boolean(failed)}/><button className="rv-send" disabled={!ready||busy||!draft.trim()||Boolean(failed)} aria-label="Send message"><ArrowUp size={23}/></button></form>
        <p className="rv-chat-foot">AI responses can be imperfect. Order information comes from your account.</p>
      </section>
    </main>
  </div>;
}
