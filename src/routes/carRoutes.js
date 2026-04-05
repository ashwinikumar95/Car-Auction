const express = require('express');
const router = express.Router();
const { createCar } = require('../controllers/carController');
const auth = require('../middleware/authMiddleware');

router.post('/', auth, createCar);

module.exports = router;