import {Link,NavLink} from 'react-router-dom';
import {Leaf,ShoppingBag,UserRound,Menu,X} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import {useCustomerAccount} from '../services/useCustomerAccount';
import {useState} from 'react';
import {useCart} from '../services/cartContext';
import '../shop.css';
export default function Nav(){
  const [open,setOpen]=useState(false);
  const {count}=useCart();
  const account=useCustomerAccount();
  return <header className="shop-nav"><Link className="shop-brand" to="/" onClick={()=>setOpen(false)}><span><Leaf size={21}/></span>Rayeva</Link><nav className={'shop-nav-links '+(open?'is-open':'')} aria-label="Main navigation">{[['/','Home'],['/shop','Shop'],['/orders','My orders'],['/user/chats','Support'],['/login','Customer login'],['/signup','Create account']].map(([to,label])=><NavLink end={to==='/'} key={to} className={to==='/login'||to==='/signup'?'shop-mobile-account':undefined} to={to} onClick={()=>setOpen(false)}>{label}</NavLink>)}</nav><div className="shop-nav-actions"><ThemeToggle/><Link className="shop-account" to='/login' aria-label={account?'Manage customer account':'Customer sign in'}><UserRound size={20}/><span>{account?'Account':'Sign in'}</span></Link>{!account&&<Link className="shop-register-link" to='/signup'>Sign up</Link>}<Link className="shop-cart-link" to="/cart" aria-label={'Cart, '+count+' items'}><ShoppingBag size={21}/><b>{count}</b></Link><button className="shop-menu" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">{open?<X/>:<Menu/>}</button></div></header>;
}
