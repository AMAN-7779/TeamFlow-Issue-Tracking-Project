const express = require('express');
const { authenticate } = require('../middleware/auth');
const { getDashboardStats } = require('../controllers/analyticsController');

const router = express.Router();

router.use(authenticate);
router.get('/dashboard', getDashboardStats);

module.exports = router;
