const db = require('../config/db');

// Apply for Leave (Employee)
exports.applyLeave = async (req, res) => {
  const employeeId = req.user.employee_id;
  const { leave_type, start_date, end_date, reason } = req.body;

  if (!employeeId) {
    return res.status(400).json({ success: false, message: 'Only registered employees can apply for leaves.' });
  }

  if (!leave_type || !start_date || !end_date || !reason) {
    return res.status(400).json({ success: false, message: 'Please provide all required fields.' });
  }

  try {
    // Check if start date is before end date
    if (new Date(start_date) > new Date(end_date)) {
      return res.status(400).json({ success: false, message: 'Start date cannot be after end date.' });
    }

    // Check if employee has overlapping pending/approved leaves
    const [overlapping] = await db.query(
      `SELECT id FROM leaves 
       WHERE employee_id = ? 
         AND status IN ("Pending", "Approved") 
         AND (
           (start_date BETWEEN ? AND ?) OR 
           (end_date BETWEEN ? AND ?) OR 
           (? BETWEEN start_date AND end_date)
         )`,
      [employeeId, start_date, end_date, start_date, end_date, start_date]
    );

    if (overlapping.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'You have an overlapping leave request that is already pending or approved for this duration.' 
      });
    }

    await db.query(
      'INSERT INTO leaves (employee_id, leave_type, start_date, end_date, status, reason) VALUES (?, ?, ?, ?, "Pending", ?)',
      [employeeId, leave_type, start_date, end_date, reason]
    );

    // Create notification for HR/Manager
    await db.query(
      'INSERT INTO notifications (employee_id, title, message) VALUES (?, ?, ?)',
      [null, 'New Leave Application', `Employee ${req.user.name || employeeId} has applied for ${leave_type} leave.`]
    );

    return res.status(201).json({ success: true, message: 'Leave application submitted successfully.' });
  } catch (error) {
    console.error('Error applying for leave:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit leave application.' });
  }
};

// Get Personal Leave History
exports.getEmployeeLeaves = async (req, res) => {
  const { empId } = req.params;

  try {
    // Make sure users can only view their own leaves unless they are Admin/HR/Manager
    if (req.user.role === 'Employee' && req.user.employee_id !== empId) {
      return res.status(403).json({ success: false, message: 'Forbidden. You can only view your own leaves.' });
    }

    const [rows] = await db.query(
      `SELECT l.*, e.name as approved_by_name 
       FROM leaves l
       LEFT JOIN employees e ON l.approved_by = e.employee_id
       WHERE l.employee_id = ? 
       ORDER BY l.created_at DESC`,
      [empId]
    );

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching employee leaves:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch leave history.' });
  }
};

// Get All Leave Requests (Admin/HR/Manager view)
exports.getAllLeaves = async (req, res) => {
  const { status, department_id } = req.query;

  try {
    let query = `
      SELECT l.*, e.name as employee_name, d.name as department_name, e.designation, app.name as approved_by_name
      FROM leaves l
      JOIN employees e ON l.employee_id = e.employee_id
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN employees app ON l.approved_by = app.employee_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND l.status = ?';
      params.push(status);
    }

    if (department_id) {
      query += ' AND e.department_id = ?';
      params.push(department_id);
    }

    query += ' ORDER BY l.created_at DESC';
    const [rows] = await db.query(query, params);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching all leaves:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch leave requests.' });
  }
};

// Approve or Reject Leave Request
exports.updateLeaveStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'Approved' or 'Rejected'
  const approverId = req.user.employee_id;

  if (!status || !['Approved', 'Rejected'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status. Choose Approved or Rejected.' });
  }

  try {
    // Verify leave exists and is pending
    const [leaves] = await db.query('SELECT * FROM leaves WHERE id = ?', [id]);
    if (leaves.length === 0) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    const leave = leaves[0];
    if (leave.status !== 'Pending') {
      return res.status(400).json({ success: false, message: `This leave request is already ${leave.status}.` });
    }

    // Update
    await db.query(
      'UPDATE leaves SET status = ?, approved_by = ? WHERE id = ?',
      [status, approverId || null, id]
    );

    // If approved, insert corresponding "Absent" check records inside attendance for the leave dates
    // (This is standard HR automation!)
    if (status === 'Approved') {
      let currentDate = new Date(leave.start_date);
      const endDate = new Date(leave.end_date);
      
      currentDate.setHours(12, 0, 0, 0);
      endDate.setHours(12, 0, 0, 0);

      while (currentDate <= endDate) {
        const yyyy = currentDate.getFullYear();
        const mm = String(currentDate.getMonth() + 1).padStart(2, '0');
        const dd = String(currentDate.getDate()).padStart(2, '0');
        const dateStr = `${yyyy}-${mm}-${dd}`;
        
        // Skip weekends for auto attendance insert
        const dayOfWeek = currentDate.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          try {
            await db.query(
              'INSERT IGNORE INTO attendance (employee_id, date, status, notes) VALUES (?, ?, "Absent", ?)',
              [leave.employee_id, dateStr, `On Approved Leave: ${leave.leave_type}`]
            );
          } catch (e) {
            console.error('Error logging leave auto attendance:', e);
          }
        }
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    // Notify employee of approval/rejection
    await db.query(
      'INSERT INTO notifications (employee_id, title, message) VALUES (?, ?, ?)',
      [
        leave.employee_id, 
        `Leave Request ${status}`, 
        `Your application for ${leave.leave_type} leave from ${leave.start_date} to ${leave.end_date} has been ${status.toLowerCase()} by HR/Manager.`
      ]
    );

    return res.status(200).json({ success: true, message: `Leave request has been ${status.toLowerCase()}.` });
  } catch (error) {
    console.error('Error updating leave status:', error);
    return res.status(500).json({ success: false, message: 'Failed to process leave decision.' });
  }
};
