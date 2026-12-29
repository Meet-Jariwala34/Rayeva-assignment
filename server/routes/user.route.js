const {authAdmin,authUser} = require('../controllers/authenticate.controllers');
const express = require('express');
const router = express.Router();
const {fetchUser} = require('../controllers/user.controller');

const {getProfile,updateProfile}=require('../controllers/profile.controller');
const {limit}=require('../services/limits');
router.get('/profile',authUser,getProfile);
router.post('/profile',authUser,limit({max:20,windowMs:60000,key:req=>req.auth.id}),updateProfile);
router.get("/fetchUser",authAdmin, fetchUser);

module.exports = router ; 
