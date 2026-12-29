// A notification is an invalidation hint, not the source of truth. Never disclose order/customer data.
function notifyCommerce(req){
 try{req.app?.get('socketio')?.to('admin-room').emit('commerce-changed',{at:new Date().toISOString()});}catch{/* a socket failure must never turn a committed order into a failed checkout */}
}
module.exports={notifyCommerce};
