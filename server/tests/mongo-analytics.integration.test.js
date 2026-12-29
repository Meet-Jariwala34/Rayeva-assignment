const test=require('node:test'),assert=require('node:assert/strict');
const mongoose=require('mongoose');
const Product=require('../models/product.model'),Order=require('../models/order.model');
const {rangeFor,salesPipeline,inventoryPipeline,formatAnalytics}=require('../services/analytics');
const {related}=require('../controllers/shop.controller');
const uri=process.env.RAYEVA_TEST_MONGO_URI;
test('MongoDB integration: demo orders, date window, inventory and recommendations', {skip:!uri},async()=>{
 // Refuse all non-local hosts, and use a uniquely named database.
 assert.match(uri,/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/?$/);
 const dbName='rayeva_ci_'+process.pid+'_'+Date.now();
 await mongoose.connect(uri,{dbName});
 try{
  const [source,match,sold,draft]=await Product.create([
   {name:'Steel bottle',description:'Reusable',category:'Kitchen',seoTags:['steel'],pricePaise:10000,stock:3,published:true},
   {name:'Steel cup',description:'Reusable',category:'Kitchen',seoTags:['steel'],pricePaise:20000,stock:12,published:true},
   {name:'Sold out',description:'Reusable',category:'Kitchen',pricePaise:10000,stock:0,published:true},
   {name:'Draft',description:'Reusable',category:'Kitchen',pricePaise:10000,stock:2,published:false}
  ]);
  const now=new Date('2026-12-30T12:00:00Z'),range=rangeFor(7,now),user=new mongoose.Types.ObjectId();
  const order={user,items:[{product:source._id,name:source.name,quantity:2,unitPricePaise:10000}],totalAmount:200,totalAmountPaise:20000,status:'Packaging',createdAt:now};
  await Order.create([{...order,orderId:'DEMO-1',paymentMethod:'demo'},{...order,orderId:'LEGACY-1'},{...order,orderId:'OLD-1',paymentMethod:'demo',createdAt:new Date('2026-11-01')}]);
  const [sales]=await Order.aggregate(salesPipeline(range)),[inventory]=await Product.aggregate(inventoryPipeline());
  const result=formatAnalytics(sales,inventory,range.labels);
  assert.equal(result.orders,1);assert.equal(result.valuePaise,20000);assert.equal(result.top[0].units,2);
  assert.equal(result.inventory.published,3);assert.equal(result.inventory.low,1);assert.equal(result.inventory.soldOut,1);
  const res={json(v){this.value=v;return this;},status(){return this;}};
  await related({params:{id:String(source._id)}},res,e=>{throw e;});
  assert.deepEqual(res.value.recommendations.map(x=>String(x.product._id)),[String(match._id)]);
  assert.ok(!res.value.recommendations[0].product.imageData);
  assert.ok(sold&&draft);
 }finally{await mongoose.connection.dropDatabase();await mongoose.disconnect();}
});
