const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const employeeController = require('../controllers/employeeController');
const { verifyToken, authorize } = require('../middleware/auth');

// Multer Storage Configuration for Profile Photos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/profiles'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only images (jpeg, jpg, png, webp) are allowed.'));
  }
});

// Protected CRUD Endpoints
router.get('/', verifyToken, employeeController.getAllEmployees);
router.get('/:id', verifyToken, employeeController.getEmployeeById);

// HR and Admin can create, modify, and delete employees
router.post(
  '/', 
  verifyToken, 
  authorize(['Admin', 'HR']), 
  upload.single('photo'), 
  employeeController.addEmployee
);

router.put(
  '/:id', 
  verifyToken, 
  authorize(['Admin', 'HR', 'Manager', 'Employee']), // Managers and Employees can edit their profiles, but server verifies payload contents
  upload.single('photo'), 
  employeeController.editEmployee
);

router.delete(
  '/:id', 
  verifyToken, 
  authorize(['Admin', 'HR']), 
  employeeController.deleteEmployee
);

module.exports = router;
