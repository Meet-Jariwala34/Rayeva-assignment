const express = require('express');
const router = express.Router();
const {LoginAdmin, LoginUser, SignUpAdmin, SignUpUser} = require('../controllers/login.controllers');

const {limit}=require('../services/limits');
const byEmail=limit({max:12,windowMs:5*60000,key:req=>String(typeof req.body?.email==='string'?req.body.email.trim().toLowerCase():'invalid').slice(0,254)});
const byIp=limit({max:120,windowMs:5*60000,key:req=>req.ip});
router.post("/login/admin", byIp,byEmail,LoginAdmin);
router.post("/login/user", byIp,byEmail,LoginUser);
router.post("/signup/user", byIp,byEmail,SignUpUser);

// Admins can only be created by other admins, so there is no route for creating an admin
// I used this route to create some demo admins .
// router.post("/signup/admin", SignUpAdmin);

module.exports = router;
