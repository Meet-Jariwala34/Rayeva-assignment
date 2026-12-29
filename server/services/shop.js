const crypto=require('node:crypto');
const {internalImage}=require('./productImage');
const validId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const validPrice=p=>Number.isSafeInteger(p)&&p>0&&p<=100000000;
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
function listing(body={}){
 const name=text(body.name,100),imageUrl=text(body.imageUrl,500),pricePaise=body.pricePaise,published=body.published,stock=body.stock;
 if(!name||!validPrice(pricePaise)||typeof published!=='boolean'||!Number.isSafeInteger(stock)||stock<0||stock>1000000)return null;
 if(imageUrl&&!internalImage.test(imageUrl)){try{const u=new URL(imageUrl);if(u.protocol!=='https:'||u.username||u.password)return null;}catch{return null;}}
 return {name,imageUrl,pricePaise,published,stock};
}
function cartInput(items){
 if(!Array.isArray(items)||!items.length||items.length>25)return null;
 const map=new Map();
 for(const item of items){if(!validId(item?.product)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>20)return null;
 const id=item.product.toLowerCase(),qty=(map.get(id)||0)+item.quantity;if(qty>20)return null;map.set(id,qty);}
 return [...map].map(([product,quantity])=>({product,quantity}));
}
function quote(items,products){
 const map=new Map(products.map(p=>[String(p._id),p]));
 const lines=items.map(item=>{
  const p=map.get(item.product);
  if(!p||p.published!==true||!validPrice(p.pricePaise)||!p.name)throw new Error('A product is no longer available. Update your cart.');
  if(!Number.isSafeInteger(p.stock)||p.stock<item.quantity)throw new Error(p.name+' is out of stock or has insufficient quantity.');
  return {product:item.product,name:p.name,quantity:item.quantity,unitPricePaise:p.pricePaise,imageUrl:p.imageUrl||'',stock:p.stock,demoSku:p.demoSku};
 });
 return {items:lines,totalAmountPaise:lines.reduce((sum,i)=>sum+i.quantity*i.unitPricePaise,0)};
}
const orderRef=(user,requestId)=>'RAY-'+crypto.createHash('sha256').update(String(user)+':'+requestId).digest('hex').slice(0,20).toUpperCase();
const stages=['Packaging','Shipped','On the Way','Delivered'];
function canAdvance(from,to){return stages.indexOf(from)>=0&&stages.indexOf(to)===stages.indexOf(from)+1;}
const escapeRegex=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
module.exports={validId,validPrice,listing,cartInput,quote,orderRef,stages,canAdvance,escapeRegex};
