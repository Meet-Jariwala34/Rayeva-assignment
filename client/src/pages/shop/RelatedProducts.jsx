import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../../services/workspace';
import {money} from '../../services/commerce';
import {ProductPhoto} from './shared';
export default function RelatedProducts({id}){
 const [items,setItems]=useState(null);
 useEffect(()=>{const controller=new AbortController();api.get('/shop/products/'+encodeURIComponent(id)+'/related',{signal:controller.signal}).then(r=>{if(!controller.signal.aborted)setItems(r.data.recommendations||[]);}).catch(()=>{if(!controller.signal.aborted)setItems([]);});return()=>controller.abort();},[id]);
 if(!items?.length)return null;
 return <section className="shop-related"><h2>You may also like</h2><div className="shop-related-grid">{items.map(({product:p,reason})=><Link className="shop-related-card" key={p._id} to={'/shop/'+p._id}><ProductPhoto imageUrl={p.imageUrl} name={p.name} demoSku={p.demoSku}/><div><small>{reason}</small><h3>{p.name}</h3><strong>{money(p.pricePaise)}</strong></div></Link>)}</div></section>;
}
