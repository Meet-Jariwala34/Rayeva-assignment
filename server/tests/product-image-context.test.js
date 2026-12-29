const test=require('node:test'),assert=require('node:assert/strict');
const {decodeImage,imagePath,internalImage}=require('../services/productImage');
const Product=require('../models/product.model');
const {updateProduct,productImage}=require('../controllers/shop.controller');
const jpeg='/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDiqKKK+aPjz//Z';
const id='0123456789abcdef01234567';
const upload={mime:'image/jpeg',base64:jpeg};
const response=()=>({code:200,headers:{},status(n){this.code=n;return this;},json(v){this.body=v;return this;},set(v){this.headers=v;return this;},send(v){this.body=v;return this;}});
test('upload accepts bounded JPEG and rejects forged types, malformed and oversized content',()=>{
 const bytes=decodeImage(upload);assert.ok(Buffer.isBuffer(bytes));assert.match(imagePath(id,bytes),internalImage);
 assert.equal(decodeImage({...upload,mime:'image/svg+xml'}),null);
 assert.equal(decodeImage({...upload,base64:Buffer.from('<svg/>').toString('base64')}),null);
 assert.equal(decodeImage({...upload,base64:'A'.repeat(600000)}),null);
 assert.equal(decodeImage({...upload,base64:jpeg.slice(0,-20)}),null);
});
test('image and listing save atomically, retain stock CAS and never return image bytes',async()=>{
 const previous=Product.findOneAndUpdate;let filter,patch,projection;
 Product.findOneAndUpdate=(q,u)=>{filter=q;patch=u;return {select(f){projection=f;return this},lean:async()=>({_id:id,imageUrl:u.$set.imageUrl})};};
 const body={name:'Brush',pricePaise:100,stock:7,expectedStock:8,published:true,imageUrl:'',imageUpload:upload};
 try{
 const res=response();await updateProduct({params:{id},body},res,e=>{throw e;});
 assert.deepEqual(filter,{_id:id,stock:8});assert.ok(Buffer.isBuffer(patch.$set.imageData));assert.match(res.body.product.imageUrl,internalImage);assert.ok(!projection.includes('imageData'));
 const invalid=response();await updateProduct({params:{id},body:{...body,imageUpload:{mime:'image/png',base64:jpeg}}},invalid,e=>{throw e;});assert.equal(invalid.code,400);
 const other=response();await updateProduct({params:{id},body:{...body,imageUpload:undefined,imageUrl:imagePath('aaaaaaaaaaaaaaaaaaaaaaaa',decodeImage(upload))}},other,e=>{throw e;});assert.equal(other.code,400);
 }finally{Product.findOneAndUpdate=previous;}
});
test('image route restricts public access to published products and checks version',async()=>{
 const old=Product.findOne;const bytes=decodeImage(upload),path=imagePath(id,bytes),v=path.split('=')[1];let filter;
 Product.findOne=q=>{filter=q;return {select(){return this;},exec:async()=>({imageUrl:path,imageData:bytes})};};
 try{
 const res=response();await productImage({params:{id},path:'/products/'+id+'/image',query:{v}},res,e=>{throw e;});
 assert.equal(filter.published,true);assert.equal(res.headers['Content-Type'],'image/jpeg');assert.equal(res.headers['X-Content-Type-Options'],'nosniff');assert.deepEqual(res.body,bytes);
 const bad=response();await productImage({params:{id},path:'/products/'+id+'/image',query:{v:'incorrect'}},bad,e=>{throw e;});assert.equal(bad.code,404);
 const admin=response();await productImage({params:{id},path:'/admin/products/'+id+'/image',query:{v}},admin,e=>{throw e;});assert.equal(filter.published,undefined);assert.equal(admin.headers['Cache-Control'],'private, no-store');
 }finally{Product.findOne=old;}
});
test('selected product chat resolves details, price and availability without AI and rejects missing products',async()=>{
 const User=require('../models/user.model'),ai=require('../services/ai');
 const saved={find:Product.findOne,user:User.findById,update:User.findByIdAndUpdate,generate:ai.generateJson};
 let calls=0,filter;
 Product.findOne=q=>{filter=q;return {select:()=>({lean:async()=>({_id:id,name:'Reusable bottle',description:'Steel bottle',pricePaise:29900,stock:3,category:'Kitchen'})})}};
 User.findById=()=>({select:()=>({lean:async()=>({lastConversation:[]})})});
 User.findByIdAndUpdate=()=>({select:()=>({lean:async()=>({})})});
 ai.generateJson=async()=>{calls++;throw Error('Should not use AI');};
 const modulePath=require.resolve('../controllers/chat.controllers');delete require.cache[modulePath];
 try{
 const {conversation}=require(modulePath);
 for(const [message,expected] of [['Tell me about this product.',/Steel bottle/],['Availability',/3 available/],['Price',/299/]]){
 const res=response();await conversation({auth:{id:'fixture'},body:{message,productId:id,requestId:'fixture-request-1234'},app:{get:()=>null}},res,e=>{throw e;});
 assert.match(res.body.reply,expected);assert.equal(filter.published,true);}
 assert.equal(calls,0);
 const invalid=response();await conversation({auth:{id:'fixture'},body:{message:'Price',productId:'invalid',requestId:'fixture-request-1234'},app:{get:()=>null}},invalid,e=>{throw e;});assert.equal(invalid.code,404);
 }finally{Product.findOne=saved.find;User.findById=saved.user;User.findByIdAndUpdate=saved.update;ai.generateJson=saved.generate;delete require.cache[modulePath];}
});
