import {Link,NavLink} from 'react-router-dom';
import {Leaf,ShoppingBag,UserRound,Menu,X} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import GlobalSearch from './GlobalSearch';
import {useCustomerSession} from '../services/useCustomerAccount';
import {useState} from 'react';
import {useCart} from '../services/cartContext';
import '../shop.css';
export default function Nav(){
  const [open,setOpen]=useState(false);
  const {count}=useCart();
  const {token}=useCustomerSession();
  return <header className="shop-nav"><Link className="shop-brand" to="/" onClick={()=>setOpen(false)}><span><Leaf size={21}/></span>Rayeva</Link><nav className={'shop-nav-links '+(open?'is-open':'')} aria-label="Main navigation">{[['/','Home'],['/shop','Shop'],['/orders','My orders'],['/user/chats','Support'],...(token?[['/account','My account']]:[['/login','Customer login'],['/signup','Create account']])].map(([to,label])=><NavLink end={to==='/'} key={to} className={to==='/login'||to==='/signup'||to==='/account'?'shop-mobile-account':undefined} to={to} onClick={()=>setOpen(false)}>{label}</NavLink>)}</nav><div className="shop-nav-actions"><GlobalSearch/><ThemeToggle/><Link className="shop-account" to={token?'/account':'/login'} aria-label={token?'My account':'Customer sign in'}><UserRound size={20}/><span>{token?'My account':'Sign in'}</span></Link>{!token&&<Link className="shop-register-link" to='/signup'>Sign up</Link>}<Link className="shop-cart-link" to="/cart" aria-label={'Cart, '+count+' items'}><ShoppingBag size={21}/><b>{count}</b></Link><button className="shop-menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">{open?<X/>:<Menu/>}</button></div></header>;
}
