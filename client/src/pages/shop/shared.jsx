import care from '../../assets/cell2.jpg';
import kitchen from '../../assets/cell5.jpg';
import daily from '../../assets/cell6.jpg';
import {useState} from 'react';
import {backendUrl} from '../../services/workspace';
import {Package,ChevronLeft,ChevronRight} from 'lucide-react';
const demoPhotos={care,kitchen,daily};
export function ProductPhoto({imageUrl,name,demoSku}){imageUrl=imageUrl||demoPhotos[demoSku];if(imageUrl?.startsWith('/shop/products/'))imageUrl=backendUrl.replace(/\/$/,'')+imageUrl;const [failedUrl,setFailedUrl]=useState(null);return <div className="shop-product-photo">{imageUrl&&failedUrl!==imageUrl?<img src={imageUrl} alt={name} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailedUrl(imageUrl)}/>:<Package size={42} strokeWidth={1.3}/>}</div>}
export function Paging({page,total,perPage,onChange}){return total>perPage?<div className="shop-paging"><button className="shop-secondary" disabled={page<=1} onClick={()=>onChange(page-1)}><ChevronLeft size={16}/> Previous</button><span>{page} / {Math.ceil(total/perPage)}</span><button className="shop-secondary" disabled={page*perPage>=total} onClick={()=>onChange(page+1)}>Next <ChevronRight size={16}/></button></div>:null}
