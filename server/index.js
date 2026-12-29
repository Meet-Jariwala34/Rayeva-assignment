require('dotenv').config();
const express=require('express'), cors=require('cors'), http=require('http');
const {Server}=require('socket.io');
const mongoose=require('mongoose');
const {verifyToken}=require('./controllers/authenticate.controllers');
const app=express(), server=http.createServer(app);
const origins=(process.env.CLIENT_ORIGINS || 'https://rayeva-assignment.vercel.app,http://localhost:5173').split(',').map(x=>x.trim());
const corsOptions={origin:(origin,cb)=>cb(null,!origin||origins.includes(origin)),methods:['GET','POST'],allowedHeaders:['Content-Type','Authorization','token']};
app.use(cors(corsOptions));
// Larger payloads are permitted only for authenticated listing saves.
app.post('/shop/admin/products/:id',require('./controllers/authenticate.controllers').authAdmin,express.json({limit:'600kb'}));
app.use(express.json({limit:'64kb'}));
const io=new Server(server,{cors:corsOptions,allowRequest:(req,cb)=>cb(null,!req.headers.origin||origins.includes(req.headers.origin))});
app.set('socketio',io);
io.use(async(socket,next)=>{
  try {socket.data.auth=await verifyToken(socket.handshake.auth?.token,'admin');next();}
  catch {next(new Error('Unauthorized'));}
});
io.on('connection',socket=>socket.join('admin-room'));
app.get('/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:mongoose.connection.readyState===1?'ready':'unavailable'}));
app.use('/verify',require('./routes/verify.route'));
app.use('/api',require('./routes/login.route'));
app.use('/ai',require('./routes/ai.route'));
app.use('/order/api',require('./routes/order.route'));
app.use('/customer/ai',require('./routes/chat.route'));
app.use('/user',require('./routes/user.route'));
app.use('/shop',require('./routes/shop.route'));
app.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  console.error('Request failed:',err.name);
  res.status(err.status===413?413:err.status===400?400:500).json({success:false,message:err.status===413?'Image or request is too large. Choose a smaller image.':'Unable to complete request.'});
});
async function start(){
  if(!process.env.MONGO_URI || !process.env.JWT_KEY) throw new Error('Missing required configuration');
  await mongoose.connect(process.env.MONGO_URI);
  // This is a portfolio demo. Create labeled starter listings only on an empty catalog.
  try {
    const result=await require('./services/demoCatalog').initializeDemoCatalog(require('./models/product.model'),{enabled:process.env.DEMO_CATALOG_AUTOFILL!=='false'});
    console.log('Demo catalog:',result);
  } catch (e) { console.error('Demo catalog initialization failed:',e.name); }
  server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Rayeva API listening'));
}
if(require.main===module)start().catch(e=>{console.error('Startup failed:',e.name);process.exitCode=1;});
module.exports={app,server,io};
