const test=require('node:test'),assert=require('node:assert/strict');
const {rangeFor,salesPipeline,inventoryPipeline,formatAnalytics}=require('../services/analytics');
const {rankRelated}=require('../services/recommendations');
const {notifyCommerce}=require('../services/commerceEvents');
test('Analytics uses an IST calendar window, including current day and month boundaries',()=>{
 const range=rangeFor(7,new Date('2026-12-31T19:00:00Z'));
 assert.equal(range.start.toISOString(),'2026-12-25T18:30:00.000Z');
 assert.equal(range.end.toISOString(),'2027-01-01T18:30:00.000Z');
 assert.deepEqual(range.labels,['2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01']);
 assert.equal(rangeFor(14),null);
 const pipeline=salesPipeline(range);
 assert.deepEqual(pipeline[0].$match,{paymentMethod:'demo',createdAt:{$gte:range.start,$lt:range.end},totalAmountPaise:{$gt:0}});
 assert.equal(pipeline[2].$facet.daily[0].$group._id.$dateToString.timezone,'Asia/Kolkata');
 assert.equal(inventoryPipeline()[0].$match.published,true);
});
test('Dashboard fills missing days, calculates integer average and handles empty data',()=>{
 const r=formatAnalytics({totals:[{orders:2,valuePaise:49900}],daily:[{_id:'2026-12-29',orders:2,valuePaise:49900}]},{totals:[{published:3,inStock:2,low:1,soldOut:1}],alerts:[{name:'Brush',stock:0}]},['2026-12-28','2026-12-29']);
 assert.equal(r.averageOrderPaise,24950);
 assert.deepEqual(r.daily[0],{date:'2026-12-28',orders:0,valuePaise:0});
 assert.equal(r.inventory.soldOut,1);assert.equal(r.inventory.threshold,5);
 assert.equal(formatAnalytics().averageOrderPaise,0);
});
test('Recommendations rank shared reviewed metadata, reject unpublished/sold out/current/invalid products',()=>{
 const base={_id:'source',category:'Kitchen',subCategory:'Bottles',seoTags:['Steel']};
 const p=(_id,more={})=>({_id,name:_id,published:true,stock:2,pricePaise:29900,...more});
 const items=[p('same',{category:'Kitchen'}),p('strong',{category:'Kitchen',subCategory:'Bottles',seoTags:['steel']}),p('tag',{seoTags:[' Steel ']}),p('source',{category:'Kitchen'}),p('out',{category:'Kitchen',stock:0}),p('draft',{category:'Kitchen',published:false}),p('bad',{category:'Kitchen',pricePaise:0}),p('unrelated')];
 assert.deepEqual(rankRelated(base,items).map(x=>x.product._id),['strong','same','tag']);
 assert.equal(rankRelated(base,items,1)[0].reason,'Similar product type');
});
test('Commerce invalidation emits only timestamp to admin room and is non-blocking',()=>{
 let payload;
 notifyCommerce({app:{get:()=>({to:room=>({emit:(event,data)=>{payload={room,event,data};}})})}});
 assert.equal(payload.room,'admin-room');assert.equal(payload.event,'commerce-changed');assert.deepEqual(Object.keys(payload.data),['at']);
 assert.doesNotThrow(()=>notifyCommerce({app:{get:()=>{throw Error('offline');}}}));
});
test('Analytics endpoint rejects unsupported ranges before querying and returns private aggregate',async()=>{
 const {analytics}=require('../controllers/analytics.controller'),Product=require('../models/product.model'),Order=require('../models/order.model');
 const original=[Product.aggregate,Order.aggregate];let calls=0;
 Product.aggregate=()=>({option:async()=>{calls++;return [{totals:[],alerts:[]}];}});
 Order.aggregate=()=>({option:async()=>{calls++;return [{totals:[{orders:1,valuePaise:50000}],daily:[]}];}});
 const res={status(n){this.code=n;return this;},set(k,v){this[k]=v;return this;},json(v){this.body=v;return this;}};
 try{
 await analytics({query:{days:'1'}},res,e=>{throw e;});assert.equal(res.code,400);assert.equal(calls,0);
 await analytics({query:{days:'7'}},res,e=>{throw e;});assert.equal(calls,2);assert.equal(res.body.orders,1);assert.equal(res.body.daily.length,7);assert.equal(res['Cache-Control'],'private, no-store');
 }finally{[Product.aggregate,Order.aggregate]=original;}
});
