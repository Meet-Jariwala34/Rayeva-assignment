import {lazy,Suspense} from 'react'
import {Routes, Route, useLocation} from 'react-router-dom'
import Home from './pages/home/Home'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Demo from './pages/error/demo'
import Account from './pages/shop/Account'
import LoginAdmin from './pages/login/LoginAdmin'
import {CustomerAccountProvider} from './services/CustomerAccountProvider'
import Profile from './pages/shop/Profile'
import {CartProvider} from './services/cart'
import ProductDetail from './pages/shop/ProductDetail'
import Shop from './pages/shop/Shop'
import Cart from './pages/shop/Cart'
import Orders from './pages/shop/Orders'
import './shop.css'
import NotFound from './pages/error/NotFound'
const Admin=lazy(()=>import('./pages/admin/Admin'))
const Analytics=lazy(()=>import('./pages/admin/Analytics'))
const Commerce=lazy(()=>import('./pages/admin/Commerce'))
const Customer=lazy(()=>import('./pages/customer/Customer'))
import { ToastContainer } from 'react-toastify';


export default function App() {
  const {pathname,search} = useLocation();
  const workspace = ['/admin/dashboard','/admin/commerce','/admin/analytics','/user/chats','/admin-login'].includes(pathname);
  return (
    <CustomerAccountProvider><CartProvider><div className={workspace?'':'shop-app'}>
      {!workspace && <Nav/>}
      <ToastContainer/>
      <Suspense fallback={<div role="status" className="p-8">Loading workspace…</div>}><Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/demo' element={<Demo/>}/>
        <Route path='/login' element={<Account key="login"/>}/>
        <Route path='/admin-login' element={<LoginAdmin/>}/>
        <Route path='/signup' element={<Account key="signup" signup/>}/>
        <Route path='/shop' element={<Shop key={search}/>}/>
        <Route path='/shop/:id' element={<ProductDetail/>}/>
        <Route path='/cart' element={<Cart/>}/>
        <Route path='/account' element={<Profile/>}/>
        <Route path='/orders' element={<Orders/>}/>
        <Route path='/admin/analytics' element={<Analytics/>}/>
        <Route path='/admin/commerce' element={<Commerce/>}/>
        <Route path='/admin/dashboard' element={<Admin/>}/>
        <Route path='/user/chats' element={<Customer/>}/>
        <Route path='/*' element={<NotFound/>}/>
      </Routes></Suspense>
      {!workspace && <Footer/>}
    </div></CartProvider></CustomerAccountProvider>
  )
}

