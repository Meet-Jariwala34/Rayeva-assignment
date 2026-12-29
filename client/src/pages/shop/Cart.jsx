import {useCustomerSession} from '../../services/useCustomerAccount';
import {customerToken,clearCustomer} from '../../services/customerSession';
import {useEffect,useState,useRef} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {Minus,Plus,Trash2,ShoppingBag,ArrowRight} from 'lucide-react';
import {api,auth,errorMessage} from '../../services/workspace';
import {useCart} from '../../services/cartContext';
import {money,authReturn} from '../../services/commerce';
import {ProductPhoto} from './shared';
function checkoutKey(items){
 const key='rayeva-checkout-v1',signature=JSON.stringify(items.map(({product,quantity})=>({product,quantity})).sort((a,b)=>a.product.localeCompare(b.product)));
 try{const old=JSON.parse(sessionStorage.getItem(key)||'null');if(old?.signature===signature&&old.requestId)return old.requestId;const requestId=crypto.randomUUID();sessionStorage.setItem(key,JSON.stringify({signature,requestId}));return requestId;}catch{return crypto.randomUUID();}
}
export default function Cart(){
 const {items,quantity,clear}=useCart(),navigate=useNavigate(),lock=useRef(false);
 const [quote,setQuote]=useState(null),[busy,setBusy]=useState(false),[checking,setChecking]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 const {account,status,refresh:refreshAccount}=useCustomerSession();
 useEffect(()=>{
  if(!items.length)return;
  const abort=new AbortController();
  api.post('/shop/quote',{items:items.map(({product,quantity})=>({product,quantity}))},{signal:abort.signal}).then(r=>{setQuote(r.data);setError('');}).catch(e=>{if(!abort.signal.aborted){setQuote(null);setError(errorMessage(e));}}).finally(()=>{if(!abort.signal.aborted)setChecking(false);});
  return()=>abort.abort();
 },[items,refresh]);
 function change(product,n){setQuote(null);setChecking(true);quantity(product,n);}
 async function checkout(){
  if(status==='error'){refreshAccount();return;}
  const token=customerToken();if(!account||!token){navigate(authReturn('/cart'));return;}
  if(!quote||checking||lock.current)return;lock.current=true;setBusy(true);setError('');
  try{
   const r=await api.post('/shop/checkout',{items:items.map(({product,quantity})=>({product,quantity})),expectedTotalPaise:quote.totalAmountPaise,requestId:checkoutKey(items)},auth(token));
   clear();try{sessionStorage.removeItem('rayeva-checkout-v1');}catch { /* no storage */ }
   navigate('/orders?placed='+encodeURIComponent(r.data.order.orderId));
  }catch(e){if(e.response?.status===401){clearCustomer();navigate(authReturn('/cart'));}else{setError(errorMessage(e));if(e.response?.status===409){setQuote(null);setChecking(true);setRefresh(v=>v+1);}}}
  finally{lock.current=false;setBusy(false);}
 }
 if(!items.length)return <main className="shop-page"><h1>Your cart</h1><div className="shop-panel shop-empty"><ShoppingBag size={40}/><h2>Your cart is empty</h2><Link className="shop-primary" to="/shop">Explore products <ArrowRight size={17}/></Link></div></main>;
 return <main className="shop-page"><h1>Your cart</h1><p className="shop-subtitle">Review your items before placing a demo order. Adding items does not reserve stock.</p>{error&&<div className="shop-error" role="alert">{error} <button className="shop-secondary" onClick={()=>{setChecking(true);setRefresh(v=>v+1);}}>Refresh availability</button></div>}<div className="shop-cart-grid"><section className="shop-panel">{items.map(i=>{const line=quote?.items?.find(p=>p.product===i.product)||i;return <div key={i.product} className="shop-cart-row"><ProductPhoto imageUrl={line.imageUrl} demoSku={line.demoSku} name={line.name}/><div><h3>{line.name}</h3><small>{money(line.unitPricePaise)} each</small></div><div className="shop-qty"><button disabled={busy} aria-label={'Decrease '+line.name} onClick={()=>change(i.product,i.quantity-1)}><Minus size={16}/></button><strong>{i.quantity}</strong><button disabled={busy||i.quantity>=Math.min(20,line.stock??20)} aria-label={'Increase '+line.name} onClick={()=>change(i.product,i.quantity+1)}><Plus size={16}/></button><button disabled={busy} className="shop-remove" aria-label={'Remove '+line.name} onClick={()=>change(i.product,0)}><Trash2 size={15}/></button></div></div>;})}</section><aside className="shop-panel shop-summary"><h2>Order summary</h2><div><span>Items</span><strong>{items.reduce((s,x)=>s+x.quantity,0)}</strong></div><div><span>Total</span><strong className="shop-price">{quote&&!checking?money(quote.totalAmountPaise):error&&!checking?'Unavailable':'Checking…'}</strong></div><p>This is a demonstration checkout. No payment is charged and no product is shipped.</p><button className="shop-primary" disabled={busy||status==='checking'||(account&&(!quote||checking))} onClick={checkout}>{busy?'Placing order…':status==='checking'?'Verifying account…':status==='error'?'Retry account verification':account?'Place demo order':'Sign in to checkout'} <ArrowRight size={17}/></button><Link className="shop-text-link" to="/shop">Continue shopping</Link></aside></div></main>;
}
