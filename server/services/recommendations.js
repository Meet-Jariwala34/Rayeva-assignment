// Content-based retrieval over human-reviewed, AI-enriched catalog metadata.
const normalize=v=>typeof v==='string'?v.trim().toLowerCase():'';
const tags=p=>new Set([...(p.seoTags||[]),...(p.filter||[])].map(normalize).filter(Boolean));
function rankRelated(source,candidates,limit=4){
 const input=tags(source);
 return candidates.filter(p=>String(p._id)!==String(source._id)&&p.published===true&&p.stock>0&&Number.isSafeInteger(p.pricePaise)&&p.pricePaise>0&&p.name).map(p=>{
  const overlap=[...tags(p)].filter(t=>input.has(t));
  const category=Boolean(normalize(source.category)&&normalize(source.category)===normalize(p.category));
  const subcategory=Boolean(normalize(source.subCategory)&&normalize(source.subCategory)===normalize(p.subCategory));
  return {product:p,score:overlap.length*3+Number(category)*4+Number(subcategory)*5,reason:subcategory?'Similar product type':category?'Same category':overlap.length?'Shared product tags':''};
 }).filter(p=>p.score>0).sort((a,b)=>b.score-a.score||String(a.product._id).localeCompare(String(b.product._id))).slice(0,limit).map(({product,reason})=>({product,reason}));
}
module.exports={rankRelated};
