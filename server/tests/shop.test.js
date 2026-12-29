const test=require('node:test'),assert=require('node:assert/strict');
const {listing,cartInput,quote,orderRef,canAdvance,escapeRegex}=require('../services/shop');
const id='0123456789abcdef01234567';
test('listing requires real positive integer price and safe HTTPS image',()=>{
 assert.equal(listing({name:'Brush',pricePaise:0,published:true}),null);
 assert.equal(listing({name:'Brush',pricePaise:19999.5,published:true}),null);
 assert.equal(listing({name:'Brush',pricePaise:19999,published:true,imageUrl:'javascript:alert(1)'}),null);
 assert.deepEqual(listing({name:'Brush',pricePaise:19999,published:true}),{name:'Brush',pricePaise:19999,published:true,imageUrl:''});
});
test('cart validates quantities, IDs, duplicate quantities and bounds',()=>{
 assert.deepEqual(cartInput([{product:id,quantity:1},{product:id,quantity:2}]),[{product:id,quantity:3}]);
 assert.equal(cartInput([{product:id,quantity:1.5}]),null);
 assert.equal(cartInput([{product:id,quantity:20},{product:id,quantity:1}]),null);
 assert.equal(cartInput([{product:'bad',quantity:1}]),null);
});
test('quote calculates server prices in integer paise and excludes unpublished listings',()=>{
 const items=[{product:id,quantity:3,pricePaise:1}];
 const product={_id:id,published:true,name:'Brush',pricePaise:19999};
 assert.equal(quote(items,[product]).totalAmountPaise,59997);
 assert.throws(()=>quote(items,[{...product,published:false}]),/no longer available/);
 assert.throws(()=>quote(items,[]),/no longer available/);
});
test('order IDs are stable per user and request, status only advances one stage',()=>{
 assert.equal(orderRef('a','r'),orderRef('a','r'));assert.notEqual(orderRef('a','r'),orderRef('b','r'));
 assert.match(orderRef('a','r'),/^RAY-[A-F0-9]{20}$/);
 assert.equal(canAdvance('Packaging','Shipped'),true);
 assert.equal(canAdvance('Packaging','Delivered'),false);
 assert.equal(canAdvance('unknown','Packaging'),false);
 assert.equal(escapeRegex('a+b[1]'),'a\\+b\\[1\\]');
});
test('checkout binds ownership to signed-in user, rejects mismatched total and returns same order on retry',async()=>{
 const Product=require('../models/product.model'),Order=require('../models/order.model'),c=require('../controllers/shop.controller');
 const saved={find:Product.find,findOne:Order.findOne,create:Order.create,findById:Order.findById};
 let created=null,lookups=[];
 const chain=value=>({select:()=>({lean:async()=>value})});
 Product.find=()=>chain([{_id:id,name:'Brush',published:true,pricePaise:19999}]);
 Order.findOne=q=>{lookups.push(q);return chain(created);};
 Order.create=async p=>(created={...p,_id:'fixture-order'});
 Order.findById=()=>chain(created);
 const call=async expected=>{let result,status=200;const res={status(n){status=n;return this;},json(v){result=v;return this;}};await c.checkout({auth:{id:'owner'},body:{user:'attacker',requestId:'test-identifier-0001',expectedTotalPaise:expected,items:[{product:id,quantity:2}]}},res,e=>{throw e;});return {status,result};};
 try{assert.equal((await call(1)).status,409);assert.equal(created,null);const r=await call(39998);assert.equal(r.status,201);assert.equal(created.user,'owner');assert.equal(created.totalAmountPaise,39998);assert.equal(created.paymentMethod,'demo');assert.equal(created.items[0].name,'Brush');const retry=await call(39998);assert.equal(retry.result.reused,true);assert.equal(lookups.at(-1).user,'owner');}
 finally{Product.find=saved.find;Order.findOne=saved.findOne;Order.create=saved.create;Order.findById=saved.findById;}
});
