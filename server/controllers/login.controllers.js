const Admin = require('../models/admin.model');
const User = require('../models/user.model');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const LoginAdmin = async (req,res) => {
    try{
        const {email, password} = req.body;
        if(typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 128) return res.status(400).json({success:false,message:'Invalid credentials.'});
        const admin = await Admin.find({email});
        //checking if the admin exists
        if(admin.length > 0){
            //checking the password
            //password is incorrect
            if(!(await bcrypt.compare(password, admin[0].password))){
                return res.json({success : false, message : "Invalid password"});
            }
            //password is correct
            else{
                const token = jwt.sign({id : admin[0]._id, email : admin[0].email, role: 'admin'}, process.env.JWT_KEY, {expiresIn : '6h'});
                return res.json({success : true, message : "Login successful", token : token});
            }
        }
        //admin does not exist in the database
        else{
            return res.json({success : false , message : "Admin does not exist"});
        }
    }catch(err){
        return res.json({success : false, message : "Unable to complete request"});
    }
}

const {escapeRegex}=require('../services/shop');
const emailMatch=email=>new RegExp('^'+escapeRegex(email.trim())+'$','i');
const validEmail=email=>typeof email==='string'&&email.trim().length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
function userSession(user){return {success:true,token:jwt.sign({id:user._id,email:user.email,role:'user'},process.env.JWT_KEY,{expiresIn:'6h'}),user:{id:String(user._id),name:user.name},expiresAt:Date.now()+6*60*60*1000};}
const LoginUser = async (req,res) => {
 try{
 const {email,password}=req.body||{};
 if(!validEmail(email)||typeof password!=='string'||!password||Buffer.byteLength(password)>72)return res.status(400).json({success:false,message:'Enter a valid email and password.'});
 const user=await User.findOne({email:emailMatch(email)});
 if(!user||!await bcrypt.compare(password,user.password))return res.status(401).json({success:false,message:'Invalid email or password.'});
 return res.json(userSession(user));
 }catch{return res.status(500).json({success:false,message:'Unable to complete request.'});}
};

const SignUpAdmin = async (req,res) => {
    try{
        const {name,email, password} = req.body;
        if(typeof name !== 'string' || !name.trim() || name.length > 100 || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password)>72) return res.status(400).json({success:false,message:'Enter a valid name, email and password.'});
        const hashPass = await bcrypt.hash(password, 10);
        //making new admin object
        const admin = {
            name : name,
            email : email,
            password : hashPass
        }
        try {
            //uploading the admin to the database
            await Admin.create(admin);
            return res.json({success : true, message : "User created successfully"});
        } catch (error) {
            return res.json({success : false, message : "Unable to complete request"});
        }
    }catch(err){
        return res.json({success : false, message : "Unable to complete request"});
    }
}

const SignUpUser=async(req,res)=>{
 try{
  const {name,email,password}=req.body||{};
  if(typeof name!=='string'||!name.trim()||name.trim().length>100||!validEmail(email)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72)return res.status(400).json({success:false,message:'Enter a valid name, email and password (at least 10 characters, max 72 bytes).'});
  if(await User.exists({email:emailMatch(email)}))return res.status(409).json({success:false,message:'Account already exists. Please sign in.'});
  const user=await User.create({name:name.trim(),email:email.trim().toLowerCase(),password:await bcrypt.hash(password,12)});
  return res.status(201).json(userSession(user));
 }catch(e){return res.status(e.code===11000?409:500).json({success:false,message:e.code===11000?'Account already exists. Please sign in.':'Unable to complete request.'});}
};

module.exports = {
    LoginAdmin,
    LoginUser,
    SignUpAdmin,
    SignUpUser,
}
