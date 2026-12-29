const {limit}=require('../services/limits');
const aiLimit=limit({max:10,windowMs:60000,key:req=>req.auth.id});
const {authAdmin} = require('../controllers/authenticate.controllers');
const express =  require('express');
const router = express.Router();
const {main, dataInsert} = require('../controllers/ai.controllers');

router.post("/generate", authAdmin, aiLimit, main);
router.post("/insert", authAdmin, dataInsert);

module.exports = router ; 

