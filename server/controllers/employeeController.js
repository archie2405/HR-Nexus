const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Get All Employees (with Search, Filter, Sort, Pagination)
exports.getAllEmployees = async (req, res) => {
  try {
    const { 
      search = '', 
      department = '', 
      status = '', 
      sortBy = 'employee_id', 
      sortOrder = 'ASC', 
      page = 1, 
      limit = 10 
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const parsedLimit = parseInt(limit);

    let query = `
      SELECT e.*, d.name as department_name, u.role
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN users u ON e.employee_id = u.employee_id
      WHERE 1=1
    `;
    const queryParams = [];

    // Search filter (name, email, employee_id, designation)
    if (search) {
      query += ` AND (e.name LIKE ? OR e.email LIKE ? OR e.employee_id LIKE ? OR e.designation LIKE ?)`;
      const searchVal = `%${search}%`;
      queryParams.push(searchVal, searchVal, searchVal, searchVal);
    }

    // Department filter
    if (department) {
      query += ` AND e.department_id = ?`;
      queryParams.push(department);
    }

    // Status filter
    if (status) {
      query += ` AND e.status = ?`;
      queryParams.push(status);
    }

    // Sorting safety check
    const allowedSortFields = ['employee_id', 'name', 'email', 'joining_date', 'salary', 'status'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'employee_id';
    const safeSortOrder = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    // Count query for pagination totals
    let countQuery = `
      SELECT COUNT(*) as total FROM employees e WHERE 1=1
    `;
    const countParams = [];
    if (search) {
      countQuery += ` AND (e.name LIKE ? OR e.email LIKE ? OR e.employee_id LIKE ? OR e.designation LIKE ?)`;
      const searchVal = `%${search}%`;
      countParams.push(searchVal, searchVal, searchVal, searchVal);
    }
    if (department) {
      countQuery += ` AND e.department_id = ?`;
      countParams.push(department);
    }
    if (status) {
      countQuery += ` AND e.status = ?`;
      countParams.push(status);
    }

    const [[{ total }]] = await db.query(countQuery, countParams);

    // Add sort and limit
    query += ` ORDER BY e.${safeSortBy} ${safeSortOrder} LIMIT ? OFFSET ?`;
    queryParams.push(parsedLimit, offset);

    const [rows] = await db.query(query, queryParams);

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit)
      }
    });
  } catch (error) {
    console.error('Error fetching employees:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch employees.' });
  }
};

// Get Single Employee by ID
exports.getEmployeeById = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      `SELECT e.*, d.name as department_name, u.role
       FROM employees e
       LEFT JOIN departments d ON e.department_id = d.id
       LEFT JOIN users u ON e.employee_id = u.employee_id
       WHERE e.employee_id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching employee by ID:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch employee details.' });
  }
};

// Add Employee
exports.addEmployee = async (req, res) => {
  const {
    employee_id,
    name,
    email,
    phone,
    gender,
    dob,
    address,
    department_id,
    designation,
    joining_date,
    salary,
    emergency_contact,
    status,
    role = 'Employee'
  } = req.body;

  // Basic validation
  if (!employee_id || !name || !email || !phone || !gender || !dob || !address || !designation || !joining_date || !salary) {
    return res.status(400).json({ success: false, message: 'Please provide all required fields.' });
  }

  // Handle uploaded photo path
  const photoPath = req.file ? `/uploads/profiles/${req.file.filename}` : '/uploads/profiles/default.png';

  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    // Check if employee_id already exists
    const [existingEmp] = await connection.query('SELECT employee_id FROM employees WHERE employee_id = ?', [employee_id]);
    if (existingEmp.length > 0) {
      connection.release();
      return res.status(400).json({ success: false, message: `Employee ID ${employee_id} already exists.` });
    }

    // Check if email already exists
    const [existingEmail] = await connection.query('SELECT email FROM employees WHERE email = ?', [email]);
    if (existingEmail.length > 0) {
      connection.release();
      return res.status(400).json({ success: false, message: `Email ${email} is already registered.` });
    }

    // Insert Employee record
    await connection.query(
      `INSERT INTO employees 
       (employee_id, name, photo, email, phone, gender, dob, address, department_id, designation, joining_date, salary, emergency_contact, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        name,
        photoPath,
        email,
        phone,
        gender,
        dob,
        address,
        department_id ? parseInt(department_id) : null,
        designation,
        joining_date,
        parseFloat(salary),
        emergency_contact || '',
        status || 'Active'
      ]
    );

    // Employee accounts are claimed through the public registration flow.
    // Privileged HR/Manager accounts still follow the existing admin-managed path.
    if (role !== 'Employee') {
      const defaultPassword = 'password123';
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);
      await connection.query(
        `INSERT INTO users (employee_id, email, password, role, status) VALUES (?, ?, ?, ?, ?)`,
        [employee_id, email, hashedPassword, role, status || 'Active']
      );
    }

    await connection.commit();
    connection.release();

    return res.status(201).json({ 
      success: true, 
      message: role === 'Employee'
        ? `Employee ${name} added successfully. They can create their own Employee account from the sign-in page.`
        : `Employee ${name} added successfully. Auth login created with role '${role}'.`
    });
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error('Error adding employee:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// Edit Employee
exports.editEmployee = async (req, res) => {
  const { id } = req.params;
  const {
    name,
    email,
    phone,
    gender,
    dob,
    address,
    department_id,
    designation,
    joining_date,
    salary,
    emergency_contact,
    status,
    role
  } = req.body;

  const connection = await db.getConnection();
  await connection.beginTransaction();

  try {
    // Check if employee exists
    const [empRows] = await connection.query('SELECT * FROM employees WHERE employee_id = ?', [id]);
    if (empRows.length === 0) {
      connection.release();
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const employee = empRows[0];

    // Check email uniqueness if email is changed
    if (email && email !== employee.email) {
      const [existingEmail] = await connection.query('SELECT email FROM employees WHERE email = ? AND employee_id != ?', [email, id]);
      if (existingEmail.length > 0) {
        connection.release();
        return res.status(400).json({ success: false, message: `Email ${email} is already taken by another employee.` });
      }
    }

    // Photo update if file is uploaded
    const photoPath = req.file ? `/uploads/profiles/${req.file.filename}` : employee.photo;

    // Update Employee record
    await connection.query(
      `UPDATE employees SET 
        name = ?, 
        photo = ?, 
        email = ?, 
        phone = ?, 
        gender = ?, 
        dob = ?, 
        address = ?, 
        department_id = ?, 
        designation = ?, 
        joining_date = ?, 
        salary = ?, 
        emergency_contact = ?, 
        status = ?
       WHERE employee_id = ?`,
      [
        name || employee.name,
        photoPath,
        email || employee.email,
        phone || employee.phone,
        gender || employee.gender,
        dob || employee.dob,
        address || employee.address,
        department_id !== undefined ? (department_id ? parseInt(department_id) : null) : employee.department_id,
        designation || employee.designation,
        joining_date || employee.joining_date,
        salary !== undefined ? parseFloat(salary) : employee.salary,
        emergency_contact !== undefined ? emergency_contact : employee.emergency_contact,
        status || employee.status,
        id
      ]
    );

    // Update corresponding user details
    if (email || role || status) {
      await connection.query(
        `UPDATE users SET 
          email = COALESCE(?, email), 
          role = COALESCE(?, role), 
          status = COALESCE(?, status)
         WHERE employee_id = ?`,
        [email, role, status, id]
      );
    }

    await connection.commit();
    connection.release();

    return res.status(200).json({ success: true, message: `Employee ${name} details updated successfully.` });
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error('Error updating employee:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// Delete Employee
exports.deleteEmployee = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM employees WHERE employee_id = ?', [id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    return res.status(200).json({ success: true, message: 'Employee deleted successfully.' });
  } catch (error) {
    console.error('Error deleting employee:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete employee.' });
  }
};
