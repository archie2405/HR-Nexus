const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const inventoryController = require('../controllers/inventoryController');
const { verifyToken, authorize } = require('../middleware/auth');

// Multer Storage Configuration for Invoice Receipts
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/receipts'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /pdf|jpg|jpeg|png/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

    if (mimetype || extname) {
      return cb(null, true);
    }
    cb(new Error('Only receipt files (pdf, jpg, png) are allowed.'));
  }
});

// Protected Inventory routes
router.get('/', verifyToken, inventoryController.getAllInventory);

// Admin/HR/Manager can write inventory details
router.post(
  '/', 
  verifyToken, 
  authorize(['Admin', 'HR', 'Manager']), 
  upload.single('receipt'), 
  inventoryController.addInventoryItem
);

router.put(
  '/:id', 
  verifyToken, 
  authorize(['Admin', 'HR', 'Manager']), 
  inventoryController.editInventoryItem
);

router.put(
  '/verify/:id', 
  verifyToken, 
  authorize(['Admin', 'HR']), 
  inventoryController.verifyInventoryItem
);

router.delete(
  '/:id', 
  verifyToken, 
  authorize(['Admin', 'HR']), 
  inventoryController.deleteInventoryItem
);

module.exports = router;
