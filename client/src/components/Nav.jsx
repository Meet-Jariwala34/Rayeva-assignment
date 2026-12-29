import {Link,NavLink} from 'react-router-dom';
import {Leaf,ShoppingBag,UserRound,Menu,X} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import {customerToken} from '../services/customerSession';
import {useState} from 'react';
import {useCart} from '../services/cartContext';
import '../shop.css';
export default function Nav(){
  const [open,setOpen]=useState(false);
  const {count}=useCart();
  const signed=Boolean(customerToken());
  return <header className="shop-nav"><Link className="shop-brand" to="/" onClick={()=>setOpen(false)}><span><Leaf size={21}/></span>Rayeva</Link><nav className={'shop-nav-links '+(open?'is-open':'')} aria-label="Main navigation">{[['/','Home'],['/shop','Shop'],['/orders','My orders'],['/user/chats','Support']].map(([to,label])=><NavLink end={to==='/'} key={to} to={to} onClick={()=>setOpen(false)}>{label}</NavLink>)}</nav><div className="shop-nav-actions"><ThemeToggle/><Link className="shop-account" to={signed?'/orders':'/login'} aria-label={signed?'My account':'Sign in'}><UserRound size={20}/><span>{signed?'Account':'Guest · Sign in'}</span></Link><Link className="shop-cart-link" to="/cart" aria-label={'Cart, '+count+' items'}><ShoppingBag size={21}/><b>{count}</b></Link><button className="shop-menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">{open?<X/>:<Menu/>}</button></div></header>;
}
