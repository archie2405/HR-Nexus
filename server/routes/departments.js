const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/departmentController');
const { verifyToken, authorize } = require('../middleware/auth');

router.get('/', verifyToken, departmentController.getAllDepartments);

// Only Admin & HR can modify departments
router.post('/', verifyToken, authorize(['Admin', 'HR']), departmentController.createDepartment);
router.put('/:id', verifyToken, authorize(['Admin', 'HR']), departmentController.editDepartment);
router.delete('/:id', verifyToken, authorize(['Admin', 'HR']), departmentController.deleteDepartment);

module.exports = router;
