import {createElement,useEffect,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Activity,ArrowLeft,Box,ChartColumn,Leaf,PackageCheck,RefreshCw,ShoppingBag,TriangleAlert,Wallet} from 'lucide-react';
import {io} from 'socket.io-client';
import ThemeToggle from '../../components/ThemeToggle';
import {api,auth,errorMessage} from '../../services/workspace';
import {money,stages} from '../../services/commerce';
import '../../workspace.css';
import './analytics.css';

function Metric({label,value,icon,detail}){
 return <div className="analytics-metric rv-card"><div><span>{label}</span>{createElement(icon,{size:19})}</div><strong>{value}</strong><small>{detail}</small></div>;
}
const shortDate=date=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
function Trend({daily}){
 const [measure,setMeasure]=useState('valuePaise');
 const max=Math.max(1,...daily.map(x=>x[measure]));
 const format=measure==='valuePaise'?money:String;
 return <section className="rv-card analytics-trend"><div className="analytics-section-head"><div><h2>Order trend</h2><p>Daily totals · IST</p></div><label className="analytics-select"><span>Metric</span><select value={measure} onChange={e=>setMeasure(e.target.value)}><option value="valuePaise">Order value</option><option value="orders">Orders</option></select></label></div>
 <div className="analytics-chart" aria-hidden="true"><div className="analytics-axis"><span>{format(max)}</span><span>{format(0)}</span></div><div className="analytics-bars" style={{gridTemplateColumns:'repeat('+daily.length+', minmax(7px, 1fr))'}}>{daily.map(item=><div className="analytics-bar-track" key={item.date} title={shortDate(item.date)+': '+format(item[measure])}><div style={{height:(item[measure]/max*100)+'%'}}/></div>)}</div></div>
 <div className="analytics-chart-labels"><span>{shortDate(daily[0].date)}</span><span>{shortDate(daily.at(-1).date)}</span></div><details className="analytics-data"><summary>View daily values</summary><div className="analytics-table-scroll"><table><thead><tr><th>Date</th><th>Orders</th><th>Order value</th></tr></thead><tbody>{daily.map(x=><tr key={x.date}><td>{shortDate(x.date)}</td><td>{x.orders}</td><td>{money(x.valuePaise)}</td></tr>)}</tbody></table></div></details></section>;
}
function Inventory({inventory}){
 return <section className="rv-card analytics-inventory"><div className="analytics-section-head"><div><h2>Inventory watchlist</h2><p>Published products with {inventory.threshold} or fewer units</p></div><Link className="rv-ghost" to="/admin/commerce">Manage catalog</Link></div>
 <div className="analytics-inventory-stats"><div><span>Published</span><strong>{inventory.published}</strong></div><div><span>Low stock</span><strong>{inventory.low}</strong></div><div><span>Sold out</span><strong>{inventory.soldOut}</strong></div></div>
 {inventory.alerts.length?<div className="analytics-alerts">{inventory.alerts.map(p=><div key={p._id} className="analytics-alert"><TriangleAlert size={18}/><strong>{p.name}</strong><span className={p.stock===0?'analytics-out':'analytics-low'}>{p.stock===0?'Sold out':p.stock+' left'}</span></div>)}</div>:<div className="analytics-empty"><PackageCheck size={24}/> No low-stock listings.</div>}
 {inventory.low+inventory.soldOut>inventory.alerts.length&&<small>Showing the 20 most urgent listings.</small>}</section>;
}
export default function Analytics(){
 const navigate=useNavigate(),token=localStorage.getItem('token');
 const [days,setDays]=useState(30),[data,setData]=useState(null),[error,setError]=useState(''),[connection,setConnection]=useState('Connecting'),[refresh,setRefresh]=useState(0),[loading,setLoading]=useState(true);
 useEffect(()=>{
  if(!token){navigate('/admin-login',{replace:true});return;}
  let active=true,timer,controller,sequence=0;
  function load(){
   controller?.abort();controller=new AbortController();const current=++sequence;
   setLoading(true);
   api.get('/shop/admin/analytics',{...auth(token),params:{days},signal:controller.signal}).then(r=>{if(active&&current===sequence){setData(r.data);setError('');}}).catch(e=>{if(!active||current!==sequence||e.code==='ERR_CANCELED')return;if(e.response?.status===401)navigate('/admin-login',{replace:true});else setError(errorMessage(e));}).finally(()=>{if(active&&current===sequence)setLoading(false);});
  }
  function schedule(){clearTimeout(timer);timer=setTimeout(load,300);}
  load();
  const socket=io(api.defaults.baseURL,{auth:{token},autoConnect:false});
  socket.on('connect',()=>{setConnection('Live');schedule();});
  socket.on('disconnect',()=>setConnection('Reconnecting'));
  socket.on('connect_error',()=>setConnection('Offline'));
  socket.on('commerce-changed',schedule);
  socket.connect();
  // Periodic reconciliation covers missed events and reconnects; database remains authoritative.
  const poll=setInterval(()=>{if(document.visibilityState==='visible')schedule();},45000);
  return()=>{active=false;controller?.abort();clearTimeout(timer);clearInterval(poll);socket.removeAllListeners();socket.disconnect();};
 },[days,token,navigate,refresh]);
 const current=data?.days===days?data:null;
 return <div className="rv-workspace"><header className="rv-topbar"><Link className="rv-brand" to="/"><span className="rv-logo"><Leaf size={22}/></span>Rayeva</Link><div className="rv-top-actions"><Link className="rv-ghost" to="/admin/dashboard"><ArrowLeft size={16}/> Workspace</Link><ThemeToggle/></div></header><main className="rv-shell analytics-shell">
 <div className="analytics-heading"><div className="rv-heading"><h1>Commerce analytics</h1><p>Track demo orders and inventory performance.</p></div><div className="analytics-tools"><span className={'rv-status '+(connection==='Live'?'rv-online':'')}><Activity size={14}/> {connection}</span><label className="analytics-select"><span>Period</span><select value={days} onChange={e=>setDays(Number(e.target.value))}>{[7,30,90].map(d=><option key={d} value={d}>Last {d} days</option>)}</select></label><button className="rv-icon-button" aria-label="Refresh analytics" disabled={loading} onClick={()=>setRefresh(x=>x+1)}><RefreshCw size={18}/></button></div></div>
 {error&&<div className="rv-error" role="alert">{error} <button className="rv-ghost" onClick={()=>setRefresh(x=>x+1)}>Retry</button></div>}
 {!current&&!error&&<div className="rv-card" role="status">Loading analytics…</div>}
 {current&&<><div className="analytics-metrics"><Metric label="Demo order value" value={money(current.valuePaise)} icon={Wallet} detail="Not collected revenue"/><Metric label="Orders placed" value={current.orders} icon={ShoppingBag} detail={'Last '+days+' days'}/><Metric label="Average order" value={money(current.averageOrderPaise)} icon={ChartColumn} detail="Per demo order"/><Metric label="In-stock listings" value={current.inventory.inStock} icon={Box} detail="Current catalog"/></div>
 <div className="analytics-primary"><Trend daily={current.daily}/><Inventory inventory={current.inventory}/></div>
 <div className="analytics-secondary"><section className="rv-card"><div className="analytics-section-head"><h2>Top products</h2><small>By units ordered</small></div>{current.top.length?<div className="analytics-table-scroll"><table><thead><tr><th>Product</th><th>Units</th><th>Order value</th></tr></thead><tbody>{current.top.map(p=><tr key={p.id}><td>{p.name}</td><td>{p.units}</td><td>{money(p.valuePaise)}</td></tr>)}</tbody></table></div>:<div className="analytics-empty">No demo orders in this period.</div>}</section>
 <section className="rv-card"><div className="analytics-section-head"><h2>Fulfillment</h2><small>Orders placed in period</small></div><div className="analytics-statuses">{stages.map(s=>{const count=current.statuses.find(x=>x.status===s)?.count||0;return <div key={s}><span>{s}</span><strong>{count}</strong><div className="analytics-status-track"><i style={{width:(current.orders?count/current.orders*100:0)+'%'}}/></div></div>;})}</div><Link className="rv-ghost" to="/admin/commerce">Manage orders</Link></section></div>
 <p className="analytics-footnote">Demo checkout only. Legacy orders excluded from sales totals; inventory is current across published listings. {loading?'Refreshing…':'Updated '+new Date(current.generatedAt).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'}</p></>}
 </main></div>;
}
