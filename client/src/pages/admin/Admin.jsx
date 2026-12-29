import ThemeToggle from '../../components/ThemeToggle';
import {useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowRight,Check,ChevronRight,CircleAlert,Leaf,MessageCircle,PackagePlus,RefreshCw,Sparkles,WifiOff} from 'lucide-react';
import {io} from 'socket.io-client';
import gsap from 'gsap';
import {api,auth,errorMessage} from '../../services/workspace';
import '../../workspace.css';

const moodLabel = mood => mood < 0 ? 'Needs attention' : mood > 0 ? 'Satisfied' : 'Neutral';
const previewText = user => user.lastConversation?.at(-1)?.content || 'No messages';
const mergeUser=(users,user)=>[user,...users.filter(x=>x._id!==user._id)];
function Tags({values,onChange,placeholder}) {
  const [draft,setDraft]=useState('');
  function add(){const v=draft.trim();if(v && values.length<10&&!values.includes(v)){onChange([...values,v.slice(0,64)]);setDraft('');}}
  return <div className="rv-tags">{values.map(v=><span className="rv-tag" key={v}>{v}<button type="button" aria-label={'Remove '+v} onClick={()=>onChange(values.filter(x=>x!==v))}>×</button></span>)}<input aria-label={placeholder} placeholder={placeholder} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();add();}}}/><button className="rv-add" type="button" onClick={add}>Add</button></div>;
}
export default function Admin(){
  const navigate=useNavigate(), root=useRef(null), resultRef=useRef(null), activeRequest=useRef(false);
  const token=localStorage.getItem('token');
  const [verified,setVerified]=useState(false),[loading,setLoading]=useState(true),[connection,setConnection]=useState('Connecting'),[users,setUsers]=useState([]),[selected,setSelected]=useState(null),[filter,setFilter]=useState('all'),[name,setName]=useState(''),[description,setDescription]=useState(''),[result,setResult]=useState(null),[busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[failure,setFailure]=useState(''),[inboxError,setInboxError]=useState('');
  useEffect(()=>{
    if(!token){navigate('/admin-login',{replace:true});return;}
    let cancelled=false, socket;
    async function load(concurrent=false){
      try{
        const res=await api.get('/user/fetchUser',auth(token));
        if(!cancelled){setUsers(prev=>concurrent?[...new Map([...prev,...res.data.userData].sort((a,b)=>new Date(a.lastConversationAt||0)-new Date(b.lastConversationAt||0)).map(u=>[u._id,u])).values()].sort((a,b)=>new Date(b.lastConversationAt||0)-new Date(a.lastConversationAt||0)):res.data.userData);setInboxError('');}
      }catch(e){if(!cancelled)setInboxError(errorMessage(e));}
    }
    async function init(){
      try{await api.get('/verify/admin',auth(token));if(cancelled)return;setVerified(true);await load();if(cancelled)return;
        socket=io(api.defaults.baseURL,{auth:{token},autoConnect:false});
        socket.on('connect',()=>{setConnection('Live');load(true);});
        socket.on('disconnect',()=>setConnection('Reconnecting'));
        socket.on('connect_error',()=>setConnection('Offline'));
        socket.on('updated-data',u=>{if(u?._id)setUsers(prev=>mergeUser(prev,u));});
        socket.connect();
      }catch(e){if(!cancelled){if(e.response?.status===401)navigate('/admin-login',{replace:true});else setFailure(errorMessage(e));}}
      finally{if(!cancelled)setLoading(false);}
    }
    init();return()=>{cancelled=true;socket?.disconnect();socket?.removeAllListeners();};
  },[token,navigate]);
  useEffect(()=>{
    if(!verified||!root.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const ctx=gsap.context(()=>gsap.from('.rv-enter',{y:14,opacity:0,duration:.42,stagger:.07,ease:'power2.out'}),root);
    return()=>ctx.revert();
  },[verified]);
  const hasResult=Boolean(result);
  useEffect(()=>{
    if(!hasResult||!resultRef.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const tween=gsap.fromTo(resultRef.current,{y:10,opacity:.65},{y:0,opacity:1,duration:.32,ease:'power2.out'});
    return()=>tween.kill();
  },[hasResult]);
  const visible=users.filter(u=>filter==='all'||(filter==='urgent'&&u.mood<0));
  const current=visible.find(u=>u._id===selected)||visible[0];
  async function generate(e){
    e.preventDefault();if(activeRequest.current)return;
    activeRequest.current=true;setBusy('generate');setFailure('');setNotice('');setResult(null);
    try{const r=await api.post('/ai/generate',{name,description},auth(token));setResult(r.data.result);}
    catch(e){setFailure(errorMessage(e));}finally{activeRequest.current=false;setBusy('');}
  }
  async function approve(){
    if(!result||activeRequest.current)return;
    activeRequest.current=true;setBusy('save');setFailure('');
    try{await api.post('/ai/insert',{name,description,category:result.category,subCategory:result.subcategory,seoTags:result.seo_tags,filter:result.filters},auth(token));setNotice('Product saved as a draft. Set its price and publish in Store operations.');setResult(null);setName('');setDescription('');}
    catch(e){setFailure(errorMessage(e));}finally{activeRequest.current=false;setBusy('');}
  }
  function logout(){localStorage.removeItem('token');localStorage.removeItem('expired');navigate('/admin-login');}
  if(!verified)return <div className="rv-workspace rv-center"><div className="rv-card"><Leaf size={28}/><h2>{loading?'Opening workspace…':'Unable to open workspace'}</h2>{failure&&<p>{failure}</p>}<Link to="/admin-login">Return to sign in</Link></div></div>;
  return <div ref={root} className="rv-workspace">
    <header className="rv-topbar"><Link className="rv-brand" to="/"><span className="rv-logo"><Leaf size={22}/></span>Rayeva</Link><div className="rv-top-actions"><ThemeToggle/><Link className="rv-ghost" to="/admin/commerce">Store operations</Link><Link className="rv-ghost" to="/admin/analytics">Analytics</Link><span className={'rv-status '+(connection==='Live'?'rv-online':'')}>{connection==='Live'?<i/>:<WifiOff size={14}/>} {connection}</span><button className="rv-ghost" onClick={logout}>Sign out</button></div></header>
    <main className="rv-shell">
      <section className="rv-heading rv-enter"><div><p className="rv-kicker">ADMIN WORKSPACE</p><h1>Commerce dashboard</h1><p>Manage product intelligence and keep customer conversations in view.</p></div></section>
      <div className="rv-stat-grid rv-enter"><div className="rv-stat"><MessageCircle size={19}/><span>Conversations</span><strong>{users.length}</strong></div><div className="rv-stat"><CircleAlert size={19}/><span>Needs attention</span><strong>{users.filter(u=>u.mood<0).length}</strong></div><div className="rv-stat"><Check size={19}/><span>Satisfied</span><strong>{users.filter(u=>u.mood>0).length}</strong></div></div>
      <div className="rv-admin-grid">
        <section className="rv-card rv-enter">
          <div className="rv-card-title"><span className="rv-feature-icon"><PackagePlus size={22}/></span><div><h2>Product intelligence</h2><p>Generate catalog metadata from just two fields.</p></div></div>
          <form onSubmit={generate} className="rv-form">
            <label>Product name<input required maxLength={100} value={name} disabled={Boolean(busy)||Boolean(result)} onChange={e=>setName(e.target.value)} placeholder="e.g. Bamboo toothbrush"/></label>
            <label>One-line description<input required maxLength={180} value={description} disabled={Boolean(busy)||Boolean(result)} onChange={e=>setDescription(e.target.value)} placeholder="e.g. Bamboo handle with soft nylon bristles"/><small>{description.length}/180 characters</small></label>
            {!result&&<button className="rv-primary" disabled={!name.trim()||!description.trim()||Boolean(busy)}><Sparkles size={17}/>{busy==='generate'?'Generating suggestions…':'Generate suggestions'}<ArrowRight size={17}/></button>}
          </form>
          {failure&&<div className="rv-error" role="alert">{failure}</div>}
          {notice&&<div className="rv-notice" role="status"><Check size={16}/>{notice}</div>}
          {result&&<div ref={resultRef} className="rv-result"><div className="rv-result-head"><h3>Review AI suggestions</h3><button className="rv-ghost" disabled={Boolean(busy)} onClick={()=>setResult(null)}>Edit input</button></div><div className="rv-form"><label>Category<input value={result.category} maxLength={80} onChange={e=>setResult({...result,category:e.target.value})}/></label><label>Subcategory<input value={result.subcategory} maxLength={80} onChange={e=>setResult({...result,subcategory:e.target.value})}/></label><label>Search tags</label><Tags values={result.seo_tags} onChange={v=>setResult({...result,seo_tags:v})} placeholder="Add tag"/><label>Product filters</label><Tags values={result.filters} onChange={v=>setResult({...result,filters:v})} placeholder="Add filter"/><small>Review every claim before saving. Certifications should only be included if verified.</small><button className="rv-primary" onClick={approve} disabled={Boolean(busy)||!result.category.trim()||!result.subcategory.trim()||!result.seo_tags.length}><Check size={17}/>{busy==='save'?'Saving…':'Approve and save'}</button></div></div>}
        </section>
        <section className="rv-card rv-enter rv-inbox">
          <div className="rv-card-title"><span className="rv-feature-icon"><MessageCircle size={22}/></span><div><h2>Support inbox</h2><p>Live conversation updates and sentiment.</p></div></div>
          <div className="rv-inbox-toolbar"><div className="rv-tabs"><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All</button><button className={filter==='urgent'?'active':''} onClick={()=>setFilter('urgent')}>Needs attention</button></div><button className="rv-icon-button" aria-label="Refresh inbox" onClick={async()=>{try{const r=await api.get('/user/fetchUser',auth(token));setUsers(r.data.userData);setInboxError('');}catch(e){setInboxError(errorMessage(e));}}}><RefreshCw size={17}/></button></div>
          {inboxError&&<p className="rv-error" role="alert">{inboxError}</p>}
          <div className="rv-inbox-list">{visible.length?visible.map(u=><button key={u._id} className={'rv-inbox-row '+(current?._id===u._id?'selected':'')} onClick={()=>setSelected(u._id)}><span className="rv-avatar">{u.name?.slice(0,1).toUpperCase()||'?'}</span><span className="rv-inbox-info"><strong>{u.name}</strong><small>{previewText(u)}</small></span><span className={'rv-mood '+(u.mood<0?'urgent':'')}>{moodLabel(u.mood)}</span><ChevronRight size={15}/></button>):<div className="rv-empty"><MessageCircle size={28}/><p>No {filter==='urgent'?'urgent ':''}conversations yet.</p><span>Customer messages appear here automatically.</span></div>}</div>
          {current&&<div className="rv-thread"><h3>{current.name}'s conversation</h3><div className="rv-thread-messages">{current.lastConversation?.map((m,i)=><div key={i} className={'rv-mini-message '+(m.role==='user'?'user':'')}><small>{m.role==='user'?'Customer':'Rayeva AI'}</small><p>{m.content}</p></div>)}</div></div>}
        </section>
      </div>
    </main>
  </div>;
}
