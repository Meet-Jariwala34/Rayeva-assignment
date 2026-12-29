const mongoose=require('mongoose');
const Product=require('../models/product.model');
const Order=require('../models/order.model');
const {validId,listing,cartInput,quote,orderRef,stages,canAdvance,escapeRegex}=require('../services/shop');
const {decodeImage,imagePath,internalImage}=require('../services/productImage');
const {notifyCommerce}=require('../services/commerceEvents');
const {rankRelated}=require('../services/recommendations');
const fields='_id name description category subCategory seoTags filter pricePaise imageUrl published stock demoSku';
const orderFields='orderId status trackingNumber items totalAmount totalAmountPaise createdAt paymentMethod';
const fail=(res,status,message)=>res.status(status).json({success:false,message});
function searchConditions(value){if(typeof value!=='string'||!value.trim())return [];return value.trim().slice(0,80).split(/\s+/).slice(0,6).filter(Boolean).map(word=>{const q=new RegExp(escapeRegex(word),'i');return {$or:[{name:q},{description:q},{category:q},{subCategory:q},{seoTags:q},{filter:q}]};});}
function pageNumber(value){const n=Number(value);return Number.isInteger(n)&&n>0?Math.min(n,1000):1;}
async function catalog(req,res,next){
 try{
  const page=pageNumber(req.query.page),perPage=12;
  const filter={published:true,pricePaise:{$gt:0},name:{$type:'string',$ne:''}};
  const conditions=searchConditions(req.query.q);if(conditions.length)filter.$and=conditions;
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
  if(!reused)notifyCommerce(req);
  res.status(reused?200:201).json({success:true,order:result,reused});
 }catch(e){next(e);}
}
async function orders(req,res,next){try{const page=pageNumber(req.query.page),filter={user:req.auth.id};const [orders,total]=await Promise.all([Order.find(filter).select(orderFields).sort({createdAt:-1}).skip((page-1)*20).limit(20).lean(),Order.countDocuments(filter)]);res.json({success:true,orders,total,page,perPage:20});}catch(e){next(e);}}
async function adminCatalog(req,res,next){try{const page=pageNumber(req.query.page);const [products,total]=await Promise.all([Product.find().select(fields).sort({_id:-1}).skip((page-1)*20).limit(20).lean(),Product.countDocuments()]);res.json({success:true,products,total,page,perPage:20});}catch(e){next(e);}}
async function updateProduct(req,res,next){
 if(!validId(req.params.id))return fail(res,400,'Invalid product.');
 const data=listing(req.body);const expected=req.body?.expectedStock;if(!data||!(expected===null||Number.isSafeInteger(expected)&&expected>=0))return fail(res,400,'Enter a product name, valid price, stock and optional HTTPS image URL.');
 const filter={_id:req.params.id,stock:expected};
 if(req.body.imageUpload!==undefined){
  const bytes=decodeImage(req.body.imageUpload);if(!bytes)return fail(res,400,'Upload a valid JPEG image up to 400 KB and 1200 pixels per side.');
  data.imageData=bytes;data.imageUrl=imagePath(req.params.id,bytes);
 }else if(internalImage.test(data.imageUrl)){
  if(internalImage.exec(data.imageUrl)[1]!==req.params.id)return fail(res,400,'Invalid product image.');
  filter.imageUrl=data.imageUrl;
 }
 try{const product=await Product.findOneAndUpdate(filter,{$set:data},{new:true,runValidators:true}).select(fields).lean();if(!product)return fail(res,409,'Product or stock changed. Refresh the catalog before saving.');notifyCommerce(req);res.json({success:true,product});}catch(e){next(e);}
}
async function adminOrders(req,res,next){try{const page=pageNumber(req.query.page);const filter=stages.includes(req.query.status)?{status:req.query.status}:{};const [orders,total]=await Promise.all([Order.find(filter).select(orderFields).sort({createdAt:-1}).skip((page-1)*20).limit(20).lean(),Order.countDocuments(filter)]);res.json({success:true,orders,total,page,perPage:20});}catch(e){next(e);}}
async function advance(req,res,next){
 const {from,to,trackingNumber}=req.body||{};
 if(!canAdvance(from,to)||typeof req.params.id!=='string'||!/^RAY-[A-Z0-9]{1,24}$/i.test(req.params.id)||typeof trackingNumber!=='string'||trackingNumber.length>100)return fail(res,400,'Invalid order update.');
 try{const updates={status:to};if(trackingNumber.trim())updates.trackingNumber=trackingNumber.trim();const order=await Order.findOneAndUpdate({orderId:req.params.id,status:from},{$set:updates},{new:true,runValidators:true}).select(orderFields).lean();if(!order)return fail(res,409,'Order state changed. Refresh the list.');notifyCommerce(req);res.json({success:true,order});}catch(e){next(e);}
}
async function detail(req,res,next){
 if(!validId(req.params.id))return fail(res,404,'Product not found.');
 try{const product=await Product.findOne({_id:req.params.id,published:true,pricePaise:{$gt:0}}).select(fields).lean();if(!product)return fail(res,404,'Product not found.');res.json({success:true,product});}catch(e){next(e);}
}
async function related(req,res,next){
 if(!validId(req.params.id))return fail(res,404,'Product not found.');
 try{
  const source=await Product.findOne({_id:req.params.id,published:true,pricePaise:{$gt:0}}).select(fields).lean();
  if(!source)return fail(res,404,'Product not found.');
  const conditions=[];
  if(source.category)conditions.push({category:source.category});
  if(source.subCategory)conditions.push({subCategory:source.subCategory});
  const tags=[...new Set([...(source.seoTags||[]),...(source.filter||[])])].filter(x=>typeof x==='string'&&x.length<=64).slice(0,20);
  if(tags.length)conditions.push({seoTags:{$in:tags}},{filter:{$in:tags}});
  const eligible={_id:{$ne:source._id},published:true,stock:{$gt:0},pricePaise:{$gt:0}};
  // Keep candidate retrieval bounded; a recent sample also covers metadata case variants.
  const query=filter=>Product.find(filter).select(fields).sort({_id:-1}).limit(30).maxTimeMS(5000).lean();
  const [matches,recent]=await Promise.all([conditions.length?query({...eligible,$or:conditions}):[],query(eligible)]);
  const candidates=[...new Map([...matches,...recent].map(p=>[String(p._id),p])).values()];
  res.json({success:true,recommendations:rankRelated(source,candidates)});
 }catch(e){next(e);}
}
async function productImage(req,res,next){
 if(!validId(req.params.id))return fail(res,404,'Image not found.');
 try{
  const admin=req.path.startsWith('/admin/');
  const p=await Product.findOne({_id:req.params.id,...(admin?{}:{published:true,pricePaise:{$gt:0}})}).select('imageData imageUrl').exec();
  if(!p?.imageData||!internalImage.test(p.imageUrl)||req.query.v!==internalImage.exec(p.imageUrl)[2])return fail(res,404,'Image not found.');
  res.set({'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':admin?'private, no-store':'public, max-age=300'}).send(Buffer.from(p.imageData));
 }catch(e){next(e);}
}
const {seedDemoProducts}=require('../services/demoCatalog');
async function demoCatalog(req,res,next){
 try{await seedDemoProducts(Product);notifyCommerce(req);res.json({success:true,message:'Demo products are ready. Existing listings and stock were not overwritten.'});}catch(e){next(e);}
}
module.exports={related,productImage,searchConditions,detail,demoCatalog,catalog,cartQuote,checkout,orders,adminCatalog,updateProduct,adminOrders,advance};
