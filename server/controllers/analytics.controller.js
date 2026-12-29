const Product=require('../models/product.model');
const Order=require('../models/order.model');
const {rangeFor,salesPipeline,inventoryPipeline,formatAnalytics}=require('../services/analytics');
async function analytics(req,res,next){
 const days=Number(req.query.days??30),range=rangeFor(days);
 if(!range)return res.status(400).json({success:false,message:'Select a 7, 30 or 90 day range.'});
 try{
  const [[sales],[inventory]]=await Promise.all([
   Order.aggregate(salesPipeline(range)).option({maxTimeMS:8000}),
   Product.aggregate(inventoryPipeline()).option({maxTimeMS:8000})
  ]);
  res.set('Cache-Control','private, no-store').json({success:true,days,timezone:'Asia/Kolkata',generatedAt:new Date().toISOString(),...formatAnalytics(sales,inventory,range.labels)});
 }catch(e){next(e);}
}
module.exports={analytics};
