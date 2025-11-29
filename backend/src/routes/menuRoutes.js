const express = require('express');
const router = express.Router();

// Import fungsi dari controller
const { getAllMenu, getMenuById } = require('../controllers/menuController');

// GET /api/menu
router.get('/', getAllMenu);

// GET /api/menu/:id  (opsional, kalau mau detail)
router.get('/:id', getMenuById);

module.exports = router;
