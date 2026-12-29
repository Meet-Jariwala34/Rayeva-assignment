const jwt = require('jsonwebtoken');
const Admin = require('../models/admin.model');
const User = require('../models/user.model');
async function verifyToken(token, role) {
  if (!token || !process.env.JWT_KEY) throw new Error('Unauthorized');
  const data = jwt.verify(token,process.env.JWT_KEY,{algorithms:['HS256']});
  if (data.role !== role || typeof data.id !== 'string') throw new Error('Unauthorized');
  const account = await (role === 'admin' ? Admin : User).findById(data.id).select('_id name');
  if (!account) throw new Error('Unauthorized');
  return {id: String(account._id), role, name:account.name};
}
const guard = role => async(req,res,next) => {
  try {
    const bearer = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    req.auth = await verifyToken(bearer || req.headers.token,role);
    next();
  } catch { return res.status(401).json({success:false,message:'Please sign in again.'}); }
};
module.exports={authAdmin:guard('admin'),authUser:guard('user'),verifyToken};
