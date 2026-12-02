const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/payrollController');
const { verifyToken, authorize } = require('../middleware/auth');

// Get payroll items (Employees see only their own, HR/Admin sees all)
router.get('/history', verifyToken, payrollController.getPayrollRecords);

// Get single payslip detail
router.get('/payslip/:id', verifyToken, payrollController.getPayslip);

// Calculate payroll (Admin/HR only)
router.post('/generate', verifyToken, authorize(['Admin', 'HR']), payrollController.generatePayroll);

module.exports = router;
