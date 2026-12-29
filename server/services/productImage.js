const crypto=require('node:crypto');
const MAX_BYTES=400*1024;
const internalImage=/^\/shop\/products\/([a-f0-9]{24})\/image\?v=([a-f0-9]{16})$/;
function decodeImage(upload){
 if(!upload||upload.mime!=='image/jpeg'||typeof upload.base64!=='string'||upload.base64.length>Math.ceil(MAX_BYTES/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(upload.base64))return null;
 const bytes=Buffer.from(upload.base64,'base64');
 if(bytes.length<16||bytes.length>MAX_BYTES||bytes.toString('base64')!==upload.base64||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)return null;
 // Accept bounded, browser-reencoded JPEG frames; reject other file types and oversized dimensions.
 let offset=2, frame=false;
 while(offset+4<=bytes.length){
  if(bytes[offset++]!==0xff)return null;
  while(bytes[offset]===0xff)offset++;
  const marker=bytes[offset++];
  if(marker===0xda){if(!frame)return null;return bytes;}
  if(marker===0xd9||offset+2>bytes.length)return null;
  const length=bytes.readUInt16BE(offset);
  if(length<2||offset+length>bytes.length)return null;
  if([0xc0,0xc1,0xc2].includes(marker)){
   if(length<8)return null;
   const h=bytes.readUInt16BE(offset+3),w=bytes.readUInt16BE(offset+5);
   if(!h||!w||h>1200||w>1200)return null;
   frame=true;
  }
  offset+=length;
 }
 return null;
}
const imagePath=(id,bytes)=>'/shop/products/'+id+'/image?v='+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16);
module.exports={decodeImage,imagePath,internalImage,MAX_BYTES};
