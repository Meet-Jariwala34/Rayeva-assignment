const {authAdmin} = require('../controllers/authenticate.controllers');
const express = require('express')
const router = express.Router();
const {addOrder} = require('../controllers/order.controller');

router.post("/addOrder", authAdmin, addOrder);

module.exports = router;

