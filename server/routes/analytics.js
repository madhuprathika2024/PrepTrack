
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

// Protect analytics endpoint
router.use(protect);

router.get('/overview', ctrl.getOverview);

module.exports = router;

