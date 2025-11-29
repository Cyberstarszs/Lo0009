const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authController.authMiddleware, authController.me);
router.put('/me', authController.authMiddleware, authController.updateProfile);

module.exports = router;
