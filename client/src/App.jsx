import {lazy,Suspense} from 'react'
import {Routes, Route, useLocation} from 'react-router-dom'
import Home from './pages/home/Home'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Demo from './pages/error/demo'
import Login from './pages/login/Login'
import LoginAdmin from './pages/login/LoginAdmin'
import SignUp from './pages/login/SignUp'
import NotFound from './pages/error/NotFound'
const Admin=lazy(()=>import('./pages/admin/Admin'))
const Customer=lazy(()=>import('./pages/customer/Customer'))
import { ToastContainer } from 'react-toastify';


export default function App() {
  const {pathname} = useLocation();
  const workspace = ['/admin/dashboard','/user/chats'].includes(pathname);
  return (
    <div>
      {!workspace && <Nav/>}
      <ToastContainer/>
      <Suspense fallback={<div role="status" className="p-8">Loading workspace…</div>}><Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/demo' element={<Demo/>}/>
        <Route path='/login' element={<Login/>}/>
        <Route path='/admin-login' element={<LoginAdmin/>}/>
        <Route path='/signup' element={<SignUp/>}/>
        <Route path='/admin/dashboard' element={<Admin/>}/>
        <Route path='/user/chats' element={<Customer/>}/>
        <Route path='/*' element={<NotFound/>}/>
      </Routes></Suspense>
      {!workspace && <Footer/>}
    </div>
  )
}

