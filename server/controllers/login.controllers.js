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

const LoginUser = async (req,res) => {
    try{
        const {email, password} = req.body;
        if(typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || password.length > 128) return res.status(400).json({success:false,message:'Invalid credentials.'});
        const user = await User.find({email});
        //checking if the admin exists
        if(user.length > 0){
            //checking the password
            //password is incorrect
            if(!(await bcrypt.compare(password, user[0].password))){
                return res.json({success : false, message : "Invalid password"});
            }
            //password is correct
            else{
                const token = jwt.sign({id : user[0]._id, email : user[0].email, role: 'user'}, process.env.JWT_KEY, {expiresIn : '6h'});
                return res.json({success : true, message : "Login successful", token : token});
            }
        }
        //user does not exist in the database
        else{
            return res.json({success : false , message : "user does not exist"});
        }
    }catch(err){
        return res.json({success : false, message : "Unable to complete request"});
    }
}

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

const SignUpUser = async (req,res) => {
    try{
        const {name,email, password} = req.body;
        if(typeof name !== 'string' || !name.trim() || name.length > 100 || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password)>72) return res.status(400).json({success:false,message:'Enter a valid name, email and password.'});
        const hashPass = await bcrypt.hash(password, 10);
        //making new user object
        const user = {
            name : name,
            email : email,
            password : hashPass
        }
        try {
            //uploading the user to the database
            await User.create(user);
            return res.json({success : true, message : "User created successfully"});
        } catch (error) {

        return res.json({success : false, message : "Unable to complete request"});
        }
    }catch(err){

        return res.json({success : false, message : "Unable to complete request"});
    }
}

module.exports = {
    LoginAdmin,
    LoginUser,
    SignUpAdmin,
    SignUpUser,
}
