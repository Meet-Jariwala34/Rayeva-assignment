// Explicit local development bootstrap; never run during startup or deployment.
require('dotenv').config();
const mongoose=require('mongoose'),bcrypt=require('bcrypt'),Admin=require('../models/admin.model');
async function main(){
 const name=process.env.ADMIN_NAME?.trim(),email=process.env.ADMIN_EMAIL?.trim().toLowerCase(),password=process.env.ADMIN_PASSWORD;
 if(!process.env.MONGO_URI||!name||name.length>100||!email||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)throw Error('Provide MONGO_URI and valid admin credentials (12+ characters, 72 bytes maximum).');
 try{
  await mongoose.connect(process.env.MONGO_URI);
  if(await Admin.exists({}))throw Error('An admin already exists; no changes made.');
  await Admin.create({name,email,password:await bcrypt.hash(password,12)});
  console.log('Initial admin created.');
 }finally{await mongoose.disconnect();}
}
main().catch(e=>{console.error(e.message.startsWith('Provide')||e.message.startsWith('An admin')?e.message:'Unable to create initial admin. Check your development database configuration.');process.exitCode=1;});
