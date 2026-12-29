import {useEffect,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,ShoppingBag,MessageCircle,ShieldCheck,RefreshCw} from 'lucide-react';
import {api,errorMessage} from '../../services/workspace';
import {useCustomerSession} from '../../services/useCustomerAccount';
import {money,authReturn} from '../../services/commerce';
import {useCart} from '../../services/cartContext';
import {ProductPhoto} from './shared';
import RelatedProducts from './RelatedProducts';
import {toast} from 'react-toastify';
export default function ProductDetail(){const {id}=useParams();return <ProductView key={id} id={id}/>;}
function ProductView({id}){
 const navigate=useNavigate(),{items,add}=useCart();
 const {account,status,refresh:refreshAccount}=useCustomerSession();
 const [data,setData]=useState({product:null,error:'',loading:true}),[refresh,setRefresh]=useState(0);
 useEffect(()=>{const c=new AbortController();api.get('/shop/products/'+encodeURIComponent(id),{signal:c.signal}).then(r=>setData({product:r.data.product,error:'',loading:false})).catch(e=>{if(!c.signal.aborted)setData({product:null,error:errorMessage(e),loading:false});});return()=>c.abort();},[id,refresh]);
 const p=data.product,qty=items.find(i=>i.product===p?._id)?.quantity||0,available=(p?.stock||0)>qty&&qty<20&&(qty>0||items.length<25);
 function purchase(buy){if(!available)return;if(buy&&!account){if(status==='error'){refreshAccount();return;}navigate(authReturn('/shop/'+id));return;}add(p);if(buy)navigate('/cart');else toast.success('Added to cart');}
 return <main className="shop-page"><Link to="/shop" className="shop-text-link"><ArrowLeft size={17}/> Back to catalog</Link>{data.loading?<div className="shop-panel" role="status">Loading product…</div>:data.error?<div className="shop-panel shop-empty" role="alert">{data.error}<Link className="shop-primary" to="/shop">Browse products</Link></div>:<div className="shop-detail"><div className="shop-detail-photo"><ProductPhoto imageUrl={p.imageUrl} demoSku={p.demoSku} name={p.name}/></div><section className="shop-detail-copy"><small>{p.category}{p.subCategory?' / '+p.subCategory:''}</small><h1>{p.name}</h1>{p.demoSku&&<p className="shop-notice">Demonstration product. Photo is illustrative; no real goods will be shipped.</p>}<strong className="shop-price">{money(p.pricePaise)}</strong><div className="shop-stock-line"><span className={p.stock>0?'shop-stock':'shop-stock sold'}>{p.stock>0?p.stock+' available':'Sold out'}</span><button className="shop-secondary" onClick={()=>{setData(v=>({...v,loading:true}));setRefresh(v=>v+1);}}><RefreshCw size={15}/> Refresh stock</button></div><p>{p.description}</p><div className="shop-tags">{[...new Set([...(p.seoTags||[]),...(p.filter||[])])].map(t=><span key={t}>{t}</span>)}</div><div className="shop-detail-actions"><button className="shop-secondary" disabled={!available} onClick={()=>purchase(false)}><ShoppingBag size={18}/> Add to cart</button><button className="shop-primary" disabled={!available||status==='checking'} onClick={()=>purchase(true)}>{status==='checking'?'Verifying account…':status==='error'?'Retry account verification':account?'Buy now':'Sign in to buy'}</button></div>{qty>0&&<Link className="shop-text-link" to="/cart">{qty} in your cart · View cart →</Link>}<p className="shop-subtitle"><ShieldCheck size={17}/> Stock is confirmed at checkout. Items in carts are not reserved.</p><Link className="shop-text-link" to={'/user/chats?product='+encodeURIComponent(p._id)}><MessageCircle size={18}/> Ask AI about this product</Link></section></div>}{p&&!data.loading&&!data.error&&<RelatedProducts key={p._id} id={p._id}/>}</main>;
}
