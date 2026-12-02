const db = require('../config/db');
const fs = require('fs');
const path = require('path');

// Upload Document (All authenticated employees/users)
exports.uploadDocument = async (req, res) => {
  const { employee_id, type } = req.body;

  // If role is employee, they can only upload to their own employee_id
  const targetEmployeeId = req.user.role === 'Employee' ? req.user.employee_id : employee_id;

  if (!targetEmployeeId || !type) {
    return res.status(400).json({ success: false, message: 'Employee ID and Document Type are required.' });
  }

  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please attach a document file.' });
  }

  const allowedTypes = ['Resume', 'Aadhar', 'PAN', 'Certificate', 'Offer Letter'];
  if (!allowedTypes.includes(type)) {
    return res.status(400).json({ success: false, message: `Invalid document type. Allowed types: ${allowedTypes.join(', ')}` });
  }

  const filePath = `/uploads/documents/${req.file.filename}`;
  const fileName = req.file.originalname;

  try {
    await db.query(
      'INSERT INTO documents (employee_id, name, type, file_path) VALUES (?, ?, ?, ?)',
      [targetEmployeeId, fileName, type, filePath]
    );

    return res.status(201).json({ success: true, message: 'Document uploaded successfully.' });
  } catch (error) {
    console.error('Error uploading document:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload document record.' });
  }
};

// Get Documents (Employees get their own, HR/Admin see all)
exports.getDocuments = async (req, res) => {
  const { employee_id, type } = req.query;

  try {
    let query = `
      SELECT d.*, e.name as employee_name, e.designation
      FROM documents d
      JOIN employees e ON d.employee_id = e.employee_id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'Employee') {
      query += ' AND d.employee_id = ?';
      params.push(req.user.employee_id);
    } else {
      if (employee_id) {
        query += ' AND d.employee_id = ?';
        params.push(employee_id);
      }
    }

    if (type) {
      query += ' AND d.type = ?';
      params.push(type);
    }

    query += ' ORDER BY d.uploaded_at DESC';
    const [rows] = await db.query(query, params);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching documents:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch documents list.' });
  }
};

// Stream/Download Document File
exports.downloadDocument = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query('SELECT * FROM documents WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Document record not found.' });
    }

    const doc = rows[0];

    // Security validation
    if (req.user.role === 'Employee' && req.user.employee_id !== doc.employee_id) {
      return res.status(403).json({ success: false, message: 'Access denied. You can only access your own documents.' });
    }

    const absolutePath = path.join(__dirname, '../', doc.file_path);
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({ success: false, message: 'File physical path does not exist on server disk.' });
    }

    return res.download(absolutePath, doc.name);
  } catch (error) {
    console.error('Error downloading document:', error);
    return res.status(500).json({ success: false, message: 'Failed to process document file transfer.' });
  }
};

// Delete Document
exports.deleteDocument = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query('SELECT * FROM documents WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    const doc = rows[0];

    // Security checks: Employees can delete their own docs, HR/Admin can delete any
    if (req.user.role === 'Employee' && req.user.employee_id !== doc.employee_id) {
      return res.status(403).json({ success: false, message: 'Access denied. You cannot delete this document.' });
    }

    // Delete physically from server directory
    const absolutePath = path.join(__dirname, '../', doc.file_path);
    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }

    // Delete record from DB
    await db.query('DELETE FROM documents WHERE id = ?', [id]);

    return res.status(200).json({ success: true, message: 'Document deleted successfully.' });
  } catch (error) {
    console.error('Error deleting document:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete document.' });
  }
};
