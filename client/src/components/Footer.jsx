import {Link} from 'react-router-dom';
import {Leaf} from 'lucide-react';
export default function Footer(){return <footer className="shop-footer"><div><Link className="shop-brand" to="/"><span><Leaf size={20}/></span>Rayeva</Link><p>Discover, shop and get support in one place.</p></div><div className="shop-footer-links"><Link to="/shop">Shop</Link><Link to="/orders">Track an order</Link><Link to="/user/chats">AI support</Link><Link to="/admin-login">Admin workspace</Link></div><small>Rayeva · Portfolio demonstration</small></footer>}
