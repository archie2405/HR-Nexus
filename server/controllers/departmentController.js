const db = require('../config/db');

// Get All Departments (with Head Info and Employee Count)
exports.getAllDepartments = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        d.id, 
        d.name, 
        d.head_id, 
        e.name as head_name,
        d.created_at,
        (SELECT COUNT(*) FROM employees emp WHERE emp.department_id = d.id AND emp.status = 'Active') as employee_count
      FROM departments d
      LEFT JOIN employees e ON d.head_id = e.employee_id
      ORDER BY d.id ASC
    `);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching departments:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch departments.' });
  }
};

// Create Department
exports.createDepartment = async (req, res) => {
  const { name, head_id } = req.body;

  if (!name) {
    return res.status(400).json({ success: false, message: 'Department name is required.' });
  }

  try {
    // Check if name already exists
    const [existing] = await db.query('SELECT id FROM departments WHERE name = ?', [name]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Department name already exists.' });
    }

    const [result] = await db.query(
      'INSERT INTO departments (name, head_id) VALUES (?, ?)',
      [name, head_id || null]
    );

    return res.status(201).json({ 
      success: true, 
      message: 'Department created successfully.', 
      data: { id: result.insertId, name, head_id } 
    });
  } catch (error) {
    console.error('Error creating department:', error);
    return res.status(500).json({ success: false, message: 'Failed to create department.' });
  }
};

// Edit Department
exports.editDepartment = async (req, res) => {
  const { id } = req.params;
  const { name, head_id } = req.body;

  if (!name) {
    return res.status(400).json({ success: false, message: 'Department name is required.' });
  }

  try {
    // Verify department exists
    const [deptRows] = await db.query('SELECT * FROM departments WHERE id = ?', [id]);
    if (deptRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    // Check name duplicate
    const [existing] = await db.query('SELECT id FROM departments WHERE name = ? AND id != ?', [name, id]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Department name already exists.' });
    }

    await db.query(
      'UPDATE departments SET name = ?, head_id = ? WHERE id = ?',
      [name, head_id || null, id]
    );

    return res.status(200).json({ success: true, message: 'Department updated successfully.' });
  } catch (error) {
    console.error('Error editing department:', error);
    return res.status(500).json({ success: false, message: 'Failed to update department.' });
  }
};

// Delete Department
exports.deleteDepartment = async (req, res) => {
  const { id } = req.params;

  try {
    // Check if department exists
    const [deptRows] = await db.query('SELECT * FROM departments WHERE id = ?', [id]);
    if (deptRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }

    // Nullify department references on employees first (handled by ON DELETE SET NULL on DB schema, so it is safe to delete)
    await db.query('DELETE FROM departments WHERE id = ?', [id]);

    return res.status(200).json({ success: true, message: 'Department deleted successfully.' });
  } catch (error) {
    console.error('Error deleting department:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete department.' });
  }
};
