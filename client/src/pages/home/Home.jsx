import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,Leaf,ShoppingBag,PackageCheck,MessageCircle} from 'lucide-react';
import {api} from '../../services/workspace';
import {money} from '../../services/commerce';
import {ProductPhoto} from '../shop/shared';
import gsap from 'gsap';
import hero from '../../assets/home-hero.jpg';
import care from '../../assets/cell2.jpg';
import home from '../../assets/cell5.jpg';
import lifestyle from '../../assets/cell6.jpg';
import '../../shop.css';

const collections=[{name:'Personal care',image:care,alt:'Personal care bottles arranged among leaves',query:'care'},{name:'Home & kitchen',image:home,alt:'Reusable-style tableware displayed outdoors',query:'home'},{name:'Everyday essentials',image:lifestyle,alt:'A shelf of everyday products',query:''}];
export default function Home(){
  const root=useRef(null);
  const [catalog,setCatalog]=useState({products:[],loading:true,error:false});
  useEffect(()=>{const c=new AbortController();api.get('/shop/products',{signal:c.signal}).then(r=>setCatalog({products:r.data.products.slice(0,6),loading:false,error:false})).catch(()=>{if(!c.signal.aborted)setCatalog({products:[],loading:false,error:true});});return()=>c.abort();},[]);
  useEffect(()=>{
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const ctx=gsap.context(()=>{
      gsap.from('.shop-hero-copy > *',{y:24,opacity:0,duration:.65,stagger:.09,ease:'power3.out'});
      gsap.from('.shop-hero-photo',{scale:1.035,opacity:.7,duration:.85,ease:'power2.out'});
    },root);
    return()=>ctx.revert();
  },[]);
  return <main ref={root} className="shop-home">
    <section className="shop-hero">
      <div className="shop-hero-copy">
        <div className="shop-eyebrow"><Leaf size={16}/> Shop thoughtfully</div>
        <h1>Everyday essentials.<br/><em>Better choices.</em></h1>
        <p>Discover products, explore their materials and features, and get personalized support along the way.</p>
        <div className="shop-hero-actions"><Link className="shop-primary" to="/shop">Explore the collection <ArrowRight size={18}/></Link><Link className="shop-text-link" to="/user/chats">Ask a question <ArrowRight size={15}/></Link></div>
      </div>
      <div className="shop-hero-photo"><img src={hero} alt="A basket of everyday care products in a natural setting" fetchPriority="high"/><div className="shop-photo-note"><Leaf size={19}/><span>Discover products with clear descriptions and filters.</span></div></div>
    </section>
    <div className="shop-benefits">
      <div><ShoppingBag size={23}/><span><strong>Explore & compare</strong><small>Search products and relevant tags</small></span></div>
      <div><PackageCheck size={23}/><span><strong>Track your purchases</strong><small>Order updates in your account</small></span></div>
      <div><MessageCircle size={23}/><span><strong>AI-powered support</strong><small>Questions and order help</small></span></div>
    </div>
    <section className="shop-section"><div className="shop-section-heading"><div><h2>Shop featured products</h2><p className="shop-subtitle">Discover the latest catalog listings.</p></div><Link to="/shop" className="shop-text-link">Shop all <ArrowRight size={16}/></Link></div>{catalog.loading?<div className="shop-panel" role="status">Loading products…</div>:catalog.error?<div className="shop-panel">Catalog is temporarily unavailable. <Link className="shop-text-link" to="/shop">Try shop</Link></div>:!catalog.products.length?<div className="shop-panel shop-empty"><ShoppingBag size={32}/><h2>New products coming soon</h2><p>Explore the collections below while the catalog is being prepared.</p></div>:<div className="shop-products">{catalog.products.map(p=><Link key={p._id} to={'/shop/'+p._id} className="shop-product"><ProductPhoto imageUrl={p.imageUrl} demoSku={p.demoSku} name={p.name}/><div className="shop-product-body"><small>{p.category}{p.demoSku?' · Demo':''}</small><h2>{p.name}</h2><div className="shop-product-bottom"><strong className="shop-price">{money(p.pricePaise)}</strong><span className={p.stock>0?'shop-stock':'shop-stock sold'}>{p.stock>0?p.stock+' available':'Sold out'}</span></div></div></Link>)}</div>}</section>
    <section className="shop-section">
      <div className="shop-section-heading"><h2>Explore the collection</h2><Link className="shop-text-link" to="/shop">View all products <ArrowRight size={16}/></Link></div>
      <div className="shop-collections">{collections.map(c=><Link key={c.name} to={'/shop'+(c.query?'?q='+encodeURIComponent(c.query):'')} className="shop-collection"><img src={c.image} alt={c.alt} loading="lazy"/><div><h3>{c.name}</h3><ArrowRight size={20}/></div></Link>)}</div>
    </section>
    <section className="shop-support-banner"><div><h2>Already placed an order?</h2><p>Sign in to find your purchases, check their status, or chat with our AI assistant.</p></div><Link className="shop-primary shop-light" to="/orders">My orders <ArrowRight size={18}/></Link></section>
  </main>;
}
