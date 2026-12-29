const Product=require('../models/product.model');
const Order=require('../models/order.model');
const {validId,listing,cartInput,quote,orderRef,stages,canAdvance,escapeRegex}=require('../services/shop');
const fields='_id name description category subCategory seoTags filter pricePaise imageUrl published';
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
async function getQuote(items){
 const parsed=cartInput(items);if(!parsed) return {error:'Invalid or empty cart.',status:400};
 const products=await Product.find({_id:{$in:parsed.map(i=>i.product)}}).select(fields).lean();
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
  const r=await getQuote(req.body.items);
  if(r.error)return fail(res,r.status,r.error);
  if(r.quote.totalAmountPaise!==expectedTotalPaise)return fail(res,409,'Prices changed. Review the updated cart before checkout.');
  let order;
  try{
   order=await Order.create({user,orderId,items:r.quote.items.map(({imageUrl,...item})=>item),totalAmountPaise:r.quote.totalAmountPaise,totalAmount:r.quote.totalAmountPaise/100,status:'Packaging',paymentMethod:'demo'});
  }catch(e){if(e.code!==11000)throw e;const existing=await Order.findOne({user,orderId}).select(orderFields).lean();if(!existing)throw e;return res.json({success:true,order:existing,reused:true});}
  const result=await Order.findById(order._id).select(orderFields).lean();
  res.status(201).json({success:true,order:result});
 }catch(e){next(e);}
}
async function orders(req,res,next){try{const page=pageNumber(req.query.page),filter={user:req.auth.id};const [orders,total]=await Promise.all([Order.find(filter).select(orderFields).sort({createdAt:-1}).skip((page-1)*20).limit(20).lean(),Order.countDocuments(filter)]);res.json({success:true,orders,total,page,perPage:20});}catch(e){next(e);}}
async function adminCatalog(req,res,next){try{const page=pageNumber(req.query.page);const [products,total]=await Promise.all([Product.find().select(fields).sort({_id:-1}).skip((page-1)*20).limit(20).lean(),Product.countDocuments()]);res.json({success:true,products,total,page,perPage:20});}catch(e){next(e);}}
async function updateProduct(req,res,next){
 if(!validId(req.params.id))return fail(res,400,'Invalid product.');
 const data=listing(req.body);if(!data)return fail(res,400,'Enter a product name, valid price and optional HTTPS image URL.');
 try{const product=await Product.findByIdAndUpdate(req.params.id,{$set:data},{new:true,runValidators:true}).select(fields).lean();if(!product)return fail(res,404,'Product not found.');res.json({success:true,product});}catch(e){next(e);}
}
async function adminOrders(req,res,next){try{const page=pageNumber(req.query.page);const filter=stages.includes(req.query.status)?{status:req.query.status}:{};const [orders,total]=await Promise.all([Order.find(filter).select(orderFields).sort({createdAt:-1}).skip((page-1)*20).limit(20).lean(),Order.countDocuments(filter)]);res.json({success:true,orders,total,page,perPage:20});}catch(e){next(e);}}
async function advance(req,res,next){
 const {from,to,trackingNumber}=req.body||{};
 if(!canAdvance(from,to)||typeof req.params.id!=='string'||!/^RAY-[A-Z0-9]{1,24}$/i.test(req.params.id)||typeof trackingNumber!=='string'||trackingNumber.length>100)return fail(res,400,'Invalid order update.');
 try{const updates={status:to};if(trackingNumber.trim())updates.trackingNumber=trackingNumber.trim();const order=await Order.findOneAndUpdate({orderId:req.params.id,status:from},{$set:updates},{new:true,runValidators:true}).select(orderFields).lean();if(!order)return fail(res,409,'Order state changed. Refresh the list.');res.json({success:true,order});}catch(e){next(e);}
}
module.exports={catalog,cartQuote,checkout,orders,adminCatalog,updateProduct,adminOrders,advance};
