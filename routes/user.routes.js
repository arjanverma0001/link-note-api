const express = require('express');
const userController = require('../controllers/user.controller.js');
const router = express.Router();

router.get('/user-data', userController.getUserData);

module.exports = router;