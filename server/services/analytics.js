const DAY=86400000;
const IST=330*60000;
const LOW_STOCK=5;
function rangeFor(days,now=new Date()){
 if(![7,30,90].includes(days))return null;
 const endDay=Math.floor((now.getTime()+IST)/DAY)*DAY;
 const start=new Date(endDay-(days-1)*DAY-IST),end=new Date(endDay+DAY-IST);
 const labels=Array.from({length:days},(_,i)=>new Date(endDay-(days-1-i)*DAY).toISOString().slice(0,10));
 return {start,end,labels};
}
function salesPipeline({start,end}){
 return [
  {$match:{paymentMethod:'demo',createdAt:{$gte:start,$lt:end},totalAmountPaise:{$gt:0}}},
  {$project:{totalAmountPaise:1,createdAt:1,status:1,items:1}},
  {$facet:{
   totals:[{$group:{_id:null,orders:{$sum:1},valuePaise:{$sum:'$totalAmountPaise'}}}],
   daily:[{$group:{_id:{$dateToString:{format:'%Y-%m-%d',date:'$createdAt',timezone:'Asia/Kolkata'}},orders:{$sum:1},valuePaise:{$sum:'$totalAmountPaise'}}}],
   statuses:[{$group:{_id:'$status',count:{$sum:1}}}],
   top:[{$unwind:'$items'},{$group:{_id:'$items.product',name:{$first:'$items.name'},units:{$sum:'$items.quantity'},valuePaise:{$sum:{$multiply:['$items.quantity','$items.unitPricePaise']}}}},{$sort:{units:-1,_id:1}},{$limit:5}]
  }}
 ];
}
const inventoryFilter={published:true,pricePaise:{$gt:0},name:{$type:'string',$ne:''}};
function inventoryPipeline(){
 return [{$match:inventoryFilter},{$project:{name:1,stock:{$ifNull:['$stock',0]}}},{$facet:{
  totals:[{$group:{_id:null,published:{$sum:1},inStock:{$sum:{$cond:[{$gt:['$stock',0]},1,0]}},low:{$sum:{$cond:[{$and:[{$gt:['$stock',0]},{$lte:['$stock',LOW_STOCK]}]},1,0]}},soldOut:{$sum:{$cond:[{$lte:['$stock',0]},1,0]}}}}],
  alerts:[{$match:{stock:{$lte:LOW_STOCK}}},{$sort:{stock:1,_id:1}},{$limit:20}]
 }}];
}
function formatAnalytics(sales={},inventory={},labels=[]){
 const totals=sales.totals?.[0]||{orders:0,valuePaise:0};
 const byDate=new Map((sales.daily||[]).map(d=>[d._id,d]));
 return {orders:totals.orders,valuePaise:totals.valuePaise,averageOrderPaise:totals.orders?Math.round(totals.valuePaise/totals.orders):0,
  daily:labels.map(date=>({date,orders:byDate.get(date)?.orders||0,valuePaise:byDate.get(date)?.valuePaise||0})),
  statuses:(sales.statuses||[]).map(s=>({status:s._id,count:s.count})),top:(sales.top||[]).map(p=>({id:p._id,name:p.name||'Unnamed listing',units:p.units,valuePaise:p.valuePaise})),
  inventory:{published:inventory.totals?.[0]?.published||0,inStock:inventory.totals?.[0]?.inStock||0,low:inventory.totals?.[0]?.low||0,soldOut:inventory.totals?.[0]?.soldOut||0,alerts:inventory.alerts||[],threshold:LOW_STOCK}};
}
module.exports={rangeFor,salesPipeline,inventoryPipeline,formatAnalytics,LOW_STOCK};
