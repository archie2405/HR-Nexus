const db = require('../config/db');

// Run and get reports data
exports.generateReport = async (req, res) => {
  const { type, month, department_id, status } = req.query;
  const employeeId = req.user.employee_id || 'ADMIN';

  if (!type) {
    return res.status(400).json({ success: false, message: 'Report type is required.' });
  }

  const allowedTypes = ['Employee', 'Attendance', 'Leave', 'Payroll', 'Inventory'];
  if (!allowedTypes.includes(type)) {
    return res.status(400).json({ success: false, message: 'Invalid report type.' });
  }

  try {
    let reportData = [];
    let query = '';
    const params = [];

    // 1. Fetch data based on report type
    if (type === 'Employee') {
      query = `
        SELECT e.employee_id, e.name, e.email, e.phone, d.name as department_name, 
               e.designation, e.joining_date, e.salary, e.status
        FROM employees e
        LEFT JOIN departments d ON e.department_id = d.id
        WHERE 1=1
      `;
      if (department_id) {
        query += ' AND e.department_id = ?';
        params.push(department_id);
      }
      if (status) {
        query += ' AND e.status = ?';
        params.push(status);
      }
      query += ' ORDER BY e.employee_id ASC';
      [reportData] = await db.query(query, params);

    } else if (type === 'Attendance') {
      query = `
        SELECT a.date, a.employee_id, e.name as employee_name, d.name as department_name, 
               a.clock_in, a.clock_out, a.status, a.notes
        FROM attendance a
        JOIN employees e ON a.employee_id = e.employee_id
        LEFT JOIN departments d ON e.department_id = d.id
        WHERE 1=1
      `;
      if (month) {
        query += ' AND DATE_FORMAT(a.date, "%Y-%m") = ?';
        params.push(month);
      }
      if (department_id) {
        query += ' AND e.department_id = ?';
        params.push(department_id);
      }
      query += ' ORDER BY a.date DESC, e.employee_id ASC';
      [reportData] = await db.query(query, params);

    } else if (type === 'Leave') {
      query = `
        SELECT l.id, l.employee_id, e.name as employee_name, d.name as department_name,
               l.leave_type, l.start_date, l.end_date, l.status, l.reason, app.name as approved_by_name
        FROM leaves l
        JOIN employees e ON l.employee_id = e.employee_id
        LEFT JOIN departments d ON e.department_id = d.id
        LEFT JOIN employees app ON l.approved_by = app.employee_id
        WHERE 1=1
      `;
      if (month) {
        query += ' AND (DATE_FORMAT(l.start_date, "%Y-%m") = ? OR DATE_FORMAT(l.end_date, "%Y-%m") = ?)';
        params.push(month, month);
      }
      if (department_id) {
        query += ' AND e.department_id = ?';
        params.push(department_id);
      }
      if (status) {
        query += ' AND l.status = ?';
        params.push(status);
      }
      query += ' ORDER BY l.start_date DESC';
      [reportData] = await db.query(query, params);

    } else if (type === 'Payroll') {
      query = `
        SELECT p.id, p.employee_id, e.name as employee_name, d.name as department_name,
               p.month, p.base_salary, p.bonus, p.allowances, p.deductions, p.tax, p.net_salary, p.status
        FROM payroll p
        JOIN employees e ON p.employee_id = e.employee_id
        LEFT JOIN departments d ON e.department_id = d.id
        WHERE 1=1
      `;
      if (month) {
        query += ' AND p.month = ?';
        params.push(month);
      }
      if (department_id) {
        query += ' AND e.department_id = ?';
        params.push(department_id);
      }
      query += ' ORDER BY p.employee_id ASC';
      [reportData] = await db.query(query, params);

    } else if (type === 'Inventory') {
      query = `
        SELECT i.id, i.product_name, i.stock_quantity, i.storage_location, i.product_price,
               i.status, e.name as assigned_to_name, iv.invoice_number, iv.buyer, iv.seller
        FROM inventory i
        LEFT JOIN employees e ON i.assigned_to = e.employee_id
        LEFT JOIN invoices iv ON i.id = iv.inventory_id
        WHERE 1=1
      `;
      if (status) {
        query += ' AND i.status = ?';
        params.push(status);
      }
      query += ' ORDER BY i.id ASC';
      [reportData] = await db.query(query, params);
    }

    // 2. Log report creation event in the reports history table
    const filtersUsed = JSON.stringify({ month, department_id, status });
    const reportName = `${type} Report - ${new Date().toISOString().slice(0, 10)}`;

    await db.query(
      `INSERT INTO reports (report_name, report_type, generated_by, parameters, file_path) 
       VALUES (?, ?, ?, ?, ?)`,
      [reportName, type, employeeId, filtersUsed, 'DYNAMIC_PRINT']
    );

    return res.status(200).json({
      success: true,
      reportName,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating report:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate report.' });
  }
};

// Get list of previously generated reports
exports.getReportLogs = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM reports ORDER BY created_at DESC LIMIT 50');
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching report logs:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch logs.' });
  }
};
