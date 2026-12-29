// Legacy admin-only endpoint retired: orders must use current catalog prices
// and the authenticated checkout flow. Existing orders remain readable.
const addOrder=async(req,res)=>res.status(410).json({success:false,message:'Use the authenticated shop checkout to create orders.'});
module.exports={addOrder};
