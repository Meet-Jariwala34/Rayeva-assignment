const mongoose=require('mongoose');
const Product=require('../models/product.model');
const Order=require('../models/order.model');
const {validId,listing,cartInput,quote,orderRef,stages,canAdvance,escapeRegex}=require('../services/shop');
const fields='_id name description category subCategory seoTags filter pricePaise imageUrl published stock demoSku';
const orderFields='orderId status trackingNumber items totalAmount totalAmountPaise createdAt paymentMethod';
const fail=(res,status,message)=>res.status(status).json({success:false,message});
function pageNumber(value){const n=Number(value);return Number.isInteger(n)&&n>0?Math.min(n,1000):1;}
async function catalog(req,res,next){
 try{
  const page=pageNumber(req.query.page),perPage=12;
  const filter={published:true,pricePaise:{$gt:0},name:{$type:'string',$ne:''}};
  if(typeof req.query.q==='string'&&req.query.q.trim()){const q=new RegExp(escapeRegex(req.query.q.trim().slice(0,80)),'i');filter.$or=[{name:q},{description:q},{category:q},{subCategory:q},{seoTags:q},{filter:q}];}
  if(typeof req.query.category==='string'&&req.query.category.trim())filter.category=req.query.category.trim().slice(0,80);
  const [products,total,categories]=await Promise.all([Product.find(filter).select(fields).sort({_id:-1}).skip((page-1)*perPage).limit(perPage).lean(),Product.countDocuments(filter),Product.distinct('category',{published:true,pricePaise:{$gt:0},name:{$type:'string',$ne:''}})]);
  res.json({success:true,products,total,page,perPage,categories:categories.filter(v=>typeof v==='string').slice(0,100)});
 }catch(e){next(e);}
}
async function getQuote(items,session){
 const parsed=cartInput(items);if(!parsed) return {error:'Invalid or empty cart.',status:400};
 const query=Product.find({_id:{$in:parsed.map(i=>i.product)}}).select(fields);
 const products=await (session?query.session(session):query).lean();
 try{return {quote:quote(parsed,products)};}catch(e){return {error:e.message,status:409};}
}
async function cartQuote(req,res,next){try{const r=await getQuote(req.body?.items);return r.error?fail(res,r.status,r.error):res.json({success:true,...r.quote});}catch(e){next(e);}}
async function checkout(req,res,next){
 const {requestId,expectedTotalPaise}=req.body||{};
 if(typeof requestId!=='string'||!/^[a-z0-9-]{16,80}$/i.test(requestId)||!Number.isSafeInteger(expectedTotalPaise)||expectedTotalPaise<1)return fail(res,400,'Invalid checkout request.');
 const user=req.auth.id,orderId=orderRef(user,requestId);
 try{
  const prior=await Order.findOne({user,orderId}).select(orderFields).lean();
  if(prior)return res.json({success:true,order:prior,reused:true});
  let result,reused=false;
  const session=await mongoose.startSession();
  try{
   await session.withTransaction(async()=>{
    reused=false;
    const existing=await Order.findOne({user,orderId}).select(orderFields).session(session).lean();
    if(existing){result=existing;reused=true;return;}
    const current=await getQuote(req.body.items,session);
    if(current.error)throw Object.assign(new Error(current.error),{checkoutStatus:current.status});
    if(current.quote.totalAmountPaise!==expectedTotalPaise)throw Object.assign(new Error('Prices changed. Review your cart.'),{checkoutStatus:409});
    for(const item of current.quote.items.sort((a,b)=>a.product.localeCompare(b.product))){
     const update=await Product.updateOne({_id:item.product,published:true,pricePaise:item.unitPricePaise,stock:{$gte:item.quantity}},{$inc:{stock:-item.quantity}},{session});
     if(update.modifiedCount!==1)throw Object.assign(new Error(item.name+' is no longer available in the requested quantity.'),{checkoutStatus:409});
    }
    const [order]=await Order.create([{user,orderId,items:current.quote.items.map(({product,name,quantity,unitPricePaise})=>({product,name,quantity,unitPricePaise})),totalAmountPaise:current.quote.totalAmountPaise,totalAmount:current.quote.totalAmountPaise/100,status:'Packaging',paymentMethod:'demo'}],{session});
    result=await Order.findById(order._id).select(orderFields).session(session).lean();
   },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
  }catch(e){
   if(e.checkoutStatus)return fail(res,e.checkoutStatus,e.message);
   if(e.code===11000){const existing=await Order.findOne({user,orderId}).select(orderFields).lean();if(existing)return res.json({success:true,order:existing,reused:true});}
   if(e.code===20||e.codeName==='IllegalOperation')return fail(res,503,'Checkout requires a MongoDB replica set. No order was placed.');
   throw e;
  }finally{await session.endSession();}
  res.status(reused?200:201).json({success:true,order:result,reused});
 }catch(e){next(e);}
}
async function orders(req,res,next){try{const page=pageNumber(req.query.page),filter={user:req.auth.id};const [orders,total]=await Promise.all([Order.find(filter).select(orderFields).sort({createdAt:-1}).skip((page-1)*20).limit(20).lean(),Order.countDocuments(filter)]);res.json({success:true,orders,total,page,perPage:20});}catch(e){next(e);}}
async function adminCatalog(req,res,next){try{const page=pageNumber(req.query.page);const [products,total]=await Promise.all([Product.find().select(fields).sort({_id:-1}).skip((page-1)*20).limit(20).lean(),Product.countDocuments()]);res.json({success:true,products,total,page,perPage:20});}catch(e){next(e);}}
async function updateProduct(req,res,next){
 if(!validId(req.params.id))return fail(res,400,'Invalid product.');
 const data=listing(req.body);const expected=req.body?.expectedStock;if(!data||!(expected===null||Number.isSafeInteger(expected)&&expected>=0))return fail(res,400,'Enter a product name, valid price, stock and optional HTTPS image URL.');
 try{const product=await Product.findOneAndUpdate({_id:req.params.id,stock:expected},{$set:data},{new:true,runValidators:true}).select(fields).lean();if(!product)return fail(res,409,'Product or stock changed. Refresh the catalog before saving.');res.json({success:true,product});}catch(e){next(e);}
}
async function adminOrders(req,res,next){try{const page=pageNumber(req.query.page);const filter=stages.includes(req.query.status)?{status:req.query.status}:{};const [orders,total]=await Promise.all([Order.find(filter).select(orderFields).sort({createdAt:-1}).skip((page-1)*20).limit(20).lean(),Order.countDocuments(filter)]);res.json({success:true,orders,total,page,perPage:20});}catch(e){next(e);}}
async function advance(req,res,next){
 const {from,to,trackingNumber}=req.body||{};
 if(!canAdvance(from,to)||typeof req.params.id!=='string'||!/^RAY-[A-Z0-9]{1,24}$/i.test(req.params.id)||typeof trackingNumber!=='string'||trackingNumber.length>100)return fail(res,400,'Invalid order update.');
 try{const updates={status:to};if(trackingNumber.trim())updates.trackingNumber=trackingNumber.trim();const order=await Order.findOneAndUpdate({orderId:req.params.id,status:from},{$set:updates},{new:true,runValidators:true}).select(orderFields).lean();if(!order)return fail(res,409,'Order state changed. Refresh the list.');res.json({success:true,order});}catch(e){next(e);}
}
async function detail(req,res,next){
 if(!validId(req.params.id))return fail(res,404,'Product not found.');
 try{const product=await Product.findOne({_id:req.params.id,published:true,pricePaise:{$gt:0}}).select(fields).lean();if(!product)return fail(res,404,'Product not found.');res.json({success:true,product});}catch(e){next(e);}
}
const demos=[
 {demoSku:'care',name:'Everyday Care Kit',description:'Demo listing: a personal care essentials kit.',category:'Personal care',pricePaise:49900,stock:5,seoTags:['care','essentials'],filter:['Personal care']},
 {demoSku:'kitchen',name:'Reusable Kitchen Set',description:'Demo listing: everyday kitchen accessories.',category:'Home & kitchen',pricePaise:79900,stock:1,seoTags:['kitchen','reusable'],filter:['Home']},
 {demoSku:'daily',name:'Daily Essentials Bundle',description:'Demo listing: a bundle for everyday use.',category:'Everyday essentials',pricePaise:34900,stock:8,seoTags:['daily','essentials'],filter:['Lifestyle']}
];
async function demoCatalog(req,res,next){
 try{await Product.bulkWrite(demos.map(p=>({updateOne:{filter:{demoSku:p.demoSku},update:{$setOnInsert:{...p,published:true}},upsert:true}})),{ordered:false});res.json({success:true,message:'Demo products are ready. Existing listings and stock were not overwritten.'});}catch(e){next(e);}
}
module.exports={detail,demoCatalog,catalog,cartQuote,checkout,orders,adminCatalog,updateProduct,adminOrders,advance};
