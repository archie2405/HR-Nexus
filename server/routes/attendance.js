const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { verifyToken, authorize } = require('../middleware/auth');

// Self Clock in/out (Any authenticated user)
router.get('/security-config', verifyToken, attendanceController.getSecurityConfig);
router.post('/clock-in', verifyToken, attendanceController.clockIn);
router.post('/clock-out', verifyToken, attendanceController.clockOut);

// Get Personal history
router.get('/history/:empId', verifyToken, attendanceController.getEmployeeAttendance);

// View attendance logs (Admin, HR, Manager). Records can only be created through clock punches or leave processing.
router.get('/logs', verifyToken, authorize(['Admin', 'HR', 'Manager']), attendanceController.getAllAttendance);

module.exports = router;
