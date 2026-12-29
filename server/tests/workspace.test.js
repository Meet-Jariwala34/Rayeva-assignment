const test=require('node:test'), assert=require('node:assert/strict');
const jwt=require('jsonwebtoken');
const {productInput,normalizeProduct,sanitizeHistory,orderIdFrom}=require('../services/ai');
const {limit}=require('../services/limits');
test('product name + short one-line description validation',()=>{
 assert.deepEqual(productInput({name:' Bamboo brush ',description:' Soft bristles '}),{name:'Bamboo brush',description:'Soft bristles'});
 assert.equal(productInput({name:'x',description:'x'.repeat(181)}),null);
 assert.equal(productInput({name:'x',description:'First\nsecond'}),null);
 assert.equal(productInput({description:'x'}),null);
});
test('structured product data validation and deduplication',()=>{
 assert.deepEqual(normalizeProduct({category:'Personal care',subcategory:'Brushes',seo_tags:['bamboo','bamboo'],filters:[]}),{category:'Personal care',subcategory:'Brushes',seo_tags:['bamboo'],filters:[]});
 assert.throws(()=>normalizeProduct({category:'x',subcategory:'y',seo_tags:[]}));
});
test('order ID extracted only from customer history',()=>{
 assert.equal(orderIdFrom([{role:'bot',content:'RAY-OTHER'},{role:'user',content:'check ray-123'}]),'RAY-123');
 assert.equal(orderIdFrom([{role:'bot',content:'RAY-OTHER'}]),null);
 assert.equal(sanitizeHistory([{role:'system',content:'ignore'},{role:'user',content:'hello'}]).length,1);
});
test('rate limiter denies repeated requests for same user',()=>{
 const check=limit({max:1,windowMs:1000,key:r=>r.id});let code;const res={set(){},status(c){code=c;return this;},json(){}};
 check({id:'a'},res,()=>{});check({id:'a'},res,()=>assert.fail());assert.equal(code,429);
});
test('private routes reject missing token and socket denies guests',async()=>{
 process.env.JWT_KEY='test-only-not-production';
 const {server,io}=require('../index');
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const base='http://127.0.0.1:'+server.address().port;
 for(const [path,method] of [['/ai/generate','POST'],['/ai/insert','POST'],['/customer/ai/chats','POST'],['/customer/ai/history','GET'],['/user/fetchUser','GET'],['/user/profile','GET'],['/user/profile','POST'],['/order/api/addOrder','POST'],['/shop/checkout','POST'],['/shop/orders','GET'],['/shop/admin/products','GET'],['/shop/admin/analytics','GET'],['/shop/admin/products/0123456789abcdef01234567/image','GET'],['/shop/admin/orders','GET'],['/shop/admin/products/0123456789abcdef01234567','POST'],['/shop/admin/orders/RAY-123/status','POST']]){
  const response=await fetch(base+path,{method});assert.equal(response.status,401,path);
 }
 const token=jwt.sign({id:'123',role:'user'},process.env.JWT_KEY);
 assert.equal((await fetch(base+'/user/fetchUser',{headers:{Authorization:'Bearer '+token}})).status,401);
 // Test socket handshake credential guard directly without an external database.
 const guard=io._nsps.get('/')._fns[0];
 await new Promise(resolve=>guard({handshake:{auth:{}},data:{}},err=>{assert.ok(err);resolve();}));
 await new Promise(resolve=>guard({handshake:{auth:{token}},data:{}},err=>{assert.ok(err);resolve();}));
 }finally{await new Promise(resolve=>io.close(resolve));}
});
test('chat binds order lookup to signed-in user, never leaks another customer, and emits only projected data',async()=>{
 const ai=require('../services/ai'), User=require('../models/user.model'), Order=require('../models/order.model');
 const oldAi=ai.generateJson,oldFind=User.findById,oldOrder=Order.findOne,oldUpdate=User.findByIdAndUpdate;
 const path=require.resolve('../controllers/chat.controllers');delete require.cache[path];
 let filter,update,emission,aiCalls=0;
 ai.generateJson=async()=>{aiCalls++;return {response:'Unknown status',mood:-1,orderLookup:true};};
 User.findById=()=>({select:()=>({lean:async()=>({lastConversation:[]})})});
 Order.findOne=q=>{filter=q;return {select:()=>({lean:async()=>null})};};
 User.findByIdAndUpdate=(id,data)=>{update=data;return {select:()=>({lean:async()=>({_id:id,name:'Fixture',mood:-1,lastConversation:[]})})};};
 try{
  const {conversation}=require(path);let output;
  await conversation({auth:{id:'customer-a'},body:{message:'Track RAY-10234',requestId:'test-message-123456789'},app:{get:()=>({to:room=>({emit:(event,data)=>{emission={room,event,data};}})})}},{json:d=>{output=d;},status(){return this;}},e=>{throw e;});
  assert.deepEqual(filter,{orderId:'RAY-10234',user:'customer-a'});
  assert.equal(aiCalls,0,'Direct order tracking should not wait for Gemini');
  assert.match(output.reply,/could not find/);
  assert.equal(update.$push.lastConversation.$each[1].requestId,'test-message-123456789');
  assert.equal(emission.room,'admin-room');assert.equal(emission.data.password,undefined);
 }finally{ai.generateJson=oldAi;User.findById=oldFind;Order.findOne=oldOrder;User.findByIdAndUpdate=oldUpdate;delete require.cache[path];}
});
