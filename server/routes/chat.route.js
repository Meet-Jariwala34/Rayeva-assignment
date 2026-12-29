const {limit}=require('../services/limits');
const aiLimit=limit({max:15,windowMs:60000,key:req=>req.auth.id});
const {authUser} = require('../controllers/authenticate.controllers');
const express = require('express');
const router = express.Router();
const {conversation,history} = require('../controllers/chat.controllers');

router.post("/chats",authUser, aiLimit, conversation);

router.get("/history", authUser, history);
module.exports = router
