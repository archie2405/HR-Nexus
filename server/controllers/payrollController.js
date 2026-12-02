const db = require('../config/db');

// Calculate and generate payroll record (Admin/HR)
exports.generatePayroll = async (req, res) => {
  const { employee_id, month, bonus = 0, allowances = 0, deductions = 0 } = req.body;

  if (!employee_id || !month) {
    return res.status(400).json({ success: false, message: 'Employee ID and Month (YYYY-MM) are required.' });
  }

  try {
    // Check if payroll already exists for the month
    const [existing] = await db.query(
      'SELECT id FROM payroll WHERE employee_id = ? AND month = ?',
      [employee_id, month]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: `Payroll record already generated for employee ${employee_id} in month ${month}.` 
      });
    }

    // Retrieve employee's default base salary
    const [empRows] = await db.query('SELECT salary FROM employees WHERE employee_id = ?', [employee_id]);
    if (empRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const baseSalaryAnnually = parseFloat(empRows[0].salary);
    const baseSalaryMonthly = baseSalaryAnnually / 12;

    const b = parseFloat(bonus);
    const a = parseFloat(allowances);
    const d = parseFloat(deductions);

    // Calculate tax (mock tax calculation, e.g. 12% on taxable salary)
    const grossSalary = baseSalaryMonthly + a + b;
    const tax = grossSalary * 0.12;
    const netSalary = grossSalary - d - tax;

    await db.query(
      `INSERT INTO payroll (employee_id, month, base_salary, allowances, bonus, deductions, tax, net_salary, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Paid')`,
      [employee_id, month, baseSalaryMonthly, a, b, d, tax, netSalary]
    );

    return res.status(201).json({ success: true, message: `Payroll generated successfully. Net: $${netSalary.toFixed(2)}` });
  } catch (error) {
    console.error('Error generating payroll:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate payroll.' });
  }
};

// Get payroll records list (Filtered by month, department, employee)
exports.getPayrollRecords = async (req, res) => {
  const { month, department_id, search } = req.query;

  try {
    // If regular Employee, force self employee_id check only
    let query = `
      SELECT p.*, e.name as employee_name, e.designation, d.name as department_name
      FROM payroll p
      JOIN employees e ON p.employee_id = e.employee_id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'Employee') {
      query += ' AND p.employee_id = ?';
      params.push(req.user.employee_id);
    } else {
      // Admin/HR/Manager filters
      if (month) {
        query += ' AND p.month = ?';
        params.push(month);
      }
      if (department_id) {
        query += ' AND e.department_id = ?';
        params.push(department_id);
      }
      if (search) {
        query += ' AND (e.name LIKE ? OR e.employee_id LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }
    }

    query += ' ORDER BY p.month DESC, p.employee_id ASC';
    const [rows] = await db.query(query, params);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching payroll records:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch payroll records.' });
  }
};

// Get single payslip by Payroll record ID
exports.getPayslip = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      `SELECT p.*, e.name as employee_name, e.email, e.phone, e.designation, e.joining_date, d.name as department_name
       FROM payroll p
       JOIN employees e ON p.employee_id = e.employee_id
       LEFT JOIN departments d ON e.department_id = d.id
       WHERE p.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Payslip record not found.' });
    }

    const record = rows[0];

    // Enforce employee security
    if (req.user.role === 'Employee' && req.user.employee_id !== record.employee_id) {
      return res.status(403).json({ success: false, message: 'Access denied. This is not your payslip.' });
    }

    return res.status(200).json({ success: true, data: record });
  } catch (error) {
    console.error('Error fetching payslip:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve payslip.' });
  }
};
