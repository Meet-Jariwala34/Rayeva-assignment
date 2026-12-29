const test=require('node:test'),assert=require('node:assert/strict');
const {listing,cartInput,quote,orderRef,canAdvance,escapeRegex}=require('../services/shop');
const id='0123456789abcdef01234567';
test('listing requires real positive integer price and safe HTTPS image',()=>{
 assert.equal(listing({name:'Brush',pricePaise:0,published:true,stock:5}),null);
 assert.equal(listing({name:'Brush',pricePaise:19999.5,published:true,stock:5}),null);
 assert.equal(listing({name:'Brush',pricePaise:19999,published:true,stock:5,imageUrl:'javascript:alert(1)'}),null);
 assert.deepEqual(listing({name:'Brush',pricePaise:19999,published:true,stock:5}),{name:'Brush',pricePaise:19999,published:true,stock:5,imageUrl:''});
});
test('cart validates quantities, IDs, duplicate quantities and bounds',()=>{
 assert.deepEqual(cartInput([{product:id,quantity:1},{product:id,quantity:2}]),[{product:id,quantity:3}]);
 assert.equal(cartInput([{product:id,quantity:1.5}]),null);
 assert.equal(cartInput([{product:id,quantity:20},{product:id,quantity:1}]),null);
 assert.equal(cartInput([{product:'bad',quantity:1}]),null);
});
test('quote calculates server prices in integer paise and excludes unpublished listings',()=>{
 const items=[{product:id,quantity:3,pricePaise:1}];
 const product={_id:id,published:true,name:'Brush',pricePaise:19999,stock:5};
 assert.equal(quote(items,[product]).totalAmountPaise,59997);
 assert.throws(()=>quote(items,[{...product,published:false}]),/no longer available/);
 assert.throws(()=>quote(items,[]),/no longer available/);
 assert.throws(()=>quote(items,[{...product,stock:1}]),/insufficient quantity/);
});
test('order IDs are stable per user and request, status only advances one stage',()=>{
 assert.equal(orderRef('a','r'),orderRef('a','r'));assert.notEqual(orderRef('a','r'),orderRef('b','r'));
 assert.match(orderRef('a','r'),/^RAY-[A-F0-9]{20}$/);
 assert.equal(canAdvance('Packaging','Shipped'),true);
 assert.equal(canAdvance('Packaging','Delivered'),false);
 assert.equal(canAdvance('unknown','Packaging'),false);
 assert.equal(escapeRegex('a+b[1]'),'a\\+b\\[1\\]');
});
test('checkout validates ownership, prevents concurrent last-unit purchase, rolls back partial orders and is idempotent',async()=>{
 const mongoose=require('mongoose'),Product=require('../models/product.model'),Order=require('../models/order.model'),c=require('../controllers/shop.controller');
 const saved={startSession:mongoose.startSession,find:Product.find,updateOne:Product.updateOne,findOne:Order.findOne,create:Order.create,findById:Order.findById};
 let stock=1,orders=[],tail=Promise.resolve(),writes=0,failCreate=false,events=0;
 const chain=get=>({select(){return this;},session(){return this;},lean:async()=>get()});
 mongoose.startSession=async()=>({async withTransaction(fn){const prev=tail;let release;tail=new Promise(r=>release=r);await prev;const snapshot={stock,orders:[...orders]};try{await fn();}catch(e){stock=snapshot.stock;orders=snapshot.orders;throw e;}finally{release();}},async endSession(){}});
 Product.find=()=>chain(()=>[{_id:id,name:'Brush',published:true,pricePaise:19999,stock}]);
 Product.updateOne=async (q,u,{session})=>{assert.ok(session);if(stock<q.stock.$gte)return {modifiedCount:0};stock+=u.$inc.stock;writes++;return {modifiedCount:1};};
 Order.findOne=q=>chain(()=>orders.find(o=>o.user===q.user&&o.orderId===q.orderId));
 Order.create=async ([p],{session})=>{assert.ok(session);if(failCreate)throw Error('fixture failed');const created={...p,_id:'fixture-'+orders.length};orders.push(created);return [created];};
 Order.findById=id=>chain(()=>orders.find(o=>o._id===id));
 const call=async (user,expected=19999)=>{let result,status=200;const res={status(n){status=n;return this;},json(v){result=v;return this;}};await c.checkout({app:{get:()=>({to:()=>({emit:()=>{events++;}})})},auth:{id:user},body:{user:'attacker',requestId:'test-identifier-0001',expectedTotalPaise:expected,items:[{product:id,quantity:1}]}},res,e=>{throw e;});return {status,result};};
 try{
  assert.equal((await call('owner',1)).status,409);assert.equal(stock,1);assert.equal(orders.length,0);
  failCreate=true;await assert.rejects(call('owner'),/fixture failed/);assert.equal(stock,1);assert.equal(orders.length,0);failCreate=false;
  const [a,b]=await Promise.all([call('owner'),call('other')]);assert.deepEqual([a.status,b.status].sort(),[201,409]);assert.equal(stock,0);assert.equal(orders.length,1);assert.equal(events,1);assert.ok(['owner','other'].includes(orders[0].user));assert.equal(orders[0].totalAmountPaise,19999);assert.equal(orders[0].paymentMethod,'demo');
  const before=writes,retry=await call(orders[0].user);assert.equal(retry.result.reused,true);assert.equal(writes,before);assert.equal(stock,0);assert.equal(events,1);
 }finally{mongoose.startSession=saved.startSession;Product.find=saved.find;Product.updateOne=saved.updateOne;Order.findOne=saved.findOne;Order.create=saved.create;Order.findById=saved.findById;}
});
