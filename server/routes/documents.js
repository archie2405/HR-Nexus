const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const documentsController = require('../controllers/documentsController');
const { verifyToken } = require('../middleware/auth');

// Multer Storage Configuration for Onboarding Documents
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads/documents'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'doc-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /pdf|docx|doc|jpg|jpeg|png/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());

    if (mimetype || extname) {
      return cb(null, true);
    }
    cb(new Error('Only documents (pdf, doc, docx, jpg, png) are allowed.'));
  }
});

// Routes
router.post('/upload', verifyToken, upload.single('document'), documentsController.uploadDocument);
router.get('/', verifyToken, documentsController.getDocuments);
router.get('/download/:id', verifyToken, documentsController.downloadDocument);
router.delete('/:id', verifyToken, documentsController.deleteDocument);

module.exports = router;
