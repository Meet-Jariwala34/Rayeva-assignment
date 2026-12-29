const User = require('../models/user.model');
const fetchUser = async (req,res,next) => {
  try {
    const users = await User.find({'lastConversation.0':{$exists:true}}).select('_id name mood lastConversation lastConversationAt').sort({lastConversationAt:-1}).limit(100).lean();
    return res.json({success:true,userData:users});
  } catch(e){next(e);}
};
module.exports={fetchUser};
