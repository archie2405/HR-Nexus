const express = require('express');
const router = express.Router();
const leaveController = require('../controllers/leaveController');
const { verifyToken, authorize } = require('../middleware/auth');

// Apply for leave (Employees)
router.post('/apply', verifyToken, leaveController.applyLeave);

// Get leave history for specific employee
router.get('/employee/:empId', verifyToken, leaveController.getEmployeeLeaves);

// Admin, HR, Manager can view all requests and update them
router.get('/requests', verifyToken, authorize(['Admin', 'HR', 'Manager']), leaveController.getAllLeaves);
router.put('/action/:id', verifyToken, authorize(['Admin', 'HR', 'Manager']), leaveController.updateLeaveStatus);

module.exports = router;
