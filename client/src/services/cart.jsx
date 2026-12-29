import {useState,useEffect} from 'react';
import {CartContext} from './cartContext';
const storageKey='rayeva-cart-v1';
function read(){try{const v=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(v)?v.filter(x=>typeof x?.product==='string'&&Number.isInteger(x.quantity)&&x.quantity>0&&x.quantity<=20).slice(0,25):[];}catch{return [];}}
export function CartProvider({children}){
 const [items,setItems]=useState(read);
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(items));}catch{ /* cart stays in memory */ }},[items]);
 function add(product){if(!Number.isSafeInteger(product.stock)||product.stock<1)return;setItems(prev=>{const found=prev.find(x=>x.product===product._id);if(found)return prev.map(x=>x.product===product._id?{...x,quantity:Math.min(20,product.stock,x.quantity+1)}:x);return prev.length<25?[...prev,{product:product._id,quantity:1,name:product.name,unitPricePaise:product.pricePaise,imageUrl:product.imageUrl,demoSku:product.demoSku,stock:product.stock}]:prev;});}
 function quantity(product,n){setItems(prev=>n<=0?prev.filter(x=>x.product!==product):prev.map(x=>x.product===product?{...x,quantity:Math.min(20,n)}:x));}
 function clear(){setItems([]);}
 return <CartContext.Provider value={{items,add,quantity,clear,count:items.reduce((s,x)=>s+x.quantity,0)}}>{children}</CartContext.Provider>;
}
