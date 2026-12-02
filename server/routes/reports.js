const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reportsController');
const { verifyToken, authorize } = require('../middleware/auth');

router.get('/generate', verifyToken, authorize(['Admin', 'HR', 'Manager']), reportsController.generateReport);
router.get('/logs', verifyToken, authorize(['Admin', 'HR', 'Manager']), reportsController.getReportLogs);

module.exports = router;
