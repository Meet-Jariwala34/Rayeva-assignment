// Small bounded per-process limiter; a shared store is required for multiple instances.
function limit({max,windowMs,key}) {
  const buckets=new Map();
  return (req,res,next)=>{
    const now=Date.now(), id=key(req);
    for(const [k,v] of buckets) if(v.until<=now)buckets.delete(k);
    if(!buckets.has(id)&&buckets.size>=10000)return res.status(429).json({success:false,message:'Too many requests. Try again later.'});
    const bucket=buckets.get(id)||{count:0,until:now+windowMs};
    bucket.count++;buckets.set(id,bucket);
    if(bucket.count>max){res.set('Retry-After',Math.ceil((bucket.until-now)/1000));return res.status(429).json({success:false,message:'Too many requests. Try again shortly.'});}
    next();
  };
}
module.exports={limit};
