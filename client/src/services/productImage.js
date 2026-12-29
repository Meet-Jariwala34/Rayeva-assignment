export async function prepareProductImage(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file?.type))throw new Error('Choose a JPEG, PNG or WebP image.');
 if(file.size>10*1024*1024)throw new Error('Choose an image smaller than 10 MB.');
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  for(const quality of [.88,.75,.60,.45,.30]){
   const preview=canvas.toDataURL('image/jpeg',quality),base64=preview.split(',')[1];
   if(base64&&base64.length<=Math.floor(400*1024/3)*4)return {preview,mime:'image/jpeg',base64};
  }
  throw new Error('Image is too detailed. Choose a smaller image.');
 }finally{bitmap.close();}
}
