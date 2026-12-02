const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { verifyToken, authorize } = require('../middleware/auth');

// Get Settings & Holidays (available to all verified employees/users)
router.get('/', verifyToken, settingsController.getSettings);
router.get('/holidays', verifyToken, settingsController.getHolidays);

// Admin/HR can write company details and add events
router.put('/', verifyToken, authorize(['Admin', 'HR']), settingsController.updateSettings);
router.post('/holidays', verifyToken, authorize(['Admin', 'HR', 'Manager']), settingsController.addHoliday);
router.delete('/holidays/:id', verifyToken, authorize(['Admin', 'HR']), settingsController.deleteHoliday);

module.exports = router;
