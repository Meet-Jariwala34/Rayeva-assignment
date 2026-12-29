const {authAdmin} = require('../controllers/authenticate.controllers');
const express = require('express');
const router = express.Router();
const {fetchUser} = require('../controllers/user.controller');

router.get("/fetchUser",authAdmin, fetchUser);

module.exports = router ; 
