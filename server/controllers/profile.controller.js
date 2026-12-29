const User=require('../models/user.model');
function normalizeName(value){return typeof value==='string'&&value.trim().length>=1&&value.trim().length<=100?value.trim():null;}
const view=user=>({id:String(user._id),name:user.name,email:user.email});
async function getProfile(req,res,next){
 try{const user=await User.findById(req.auth.id).select('_id name email').lean();if(!user)return res.status(401).json({success:false,message:'Please sign in again.'});res.json({success:true,user:view(user)});}catch(e){next(e);}
}
async function updateProfile(req,res,next){
 const name=normalizeName(req.body?.name);
 if(!name)return res.status(400).json({success:false,message:'Enter a name between 1 and 100 characters.'});
 try{const user=await User.findByIdAndUpdate(req.auth.id,{$set:{name}},{new:true,runValidators:true}).select('_id name email').lean();if(!user)return res.status(401).json({success:false,message:'Please sign in again.'});res.json({success:true,user:view(user)});}catch(e){next(e);}
}
module.exports={getProfile,updateProfile,normalizeName};
