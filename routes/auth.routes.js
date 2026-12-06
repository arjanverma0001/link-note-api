const express = require('express');
const authController = require('../controllers/auth.controller.js');
const authMiddleware = require('../middlewares/auth.js');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post("/refresh", authController.refresh);
router.post('/logout', authController.logout);
router.get("/me", authMiddleware, authController.getMe);

module.exports = router;