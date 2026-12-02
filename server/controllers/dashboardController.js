const db = require('../config/db');

const getBusinessDate = () => {
  const timeZone = process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date()).reduce((result, part) => {
    if (part.type !== 'literal') result[part.type] = part.value;
    return result;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
};

exports.getStats = async (req, res) => {
  try {
    const today = getBusinessDate();

    // 1. Total Employees
    const [[{ totalEmployees }]] = await db.query(
      'SELECT COUNT(*) as totalEmployees FROM employees WHERE status = "Active"'
    );

    // 2. Present Today (including Late and Half Day)
    const [[{ presentToday }]] = await db.query(
      `SELECT COUNT(*) as presentToday FROM attendance 
       WHERE date = ? AND status IN ("Present", "Late", "Half Day")`,
      [today]
    );

    // 3. Absent Today
    const [[{ absentToday }]] = await db.query(
      `SELECT COUNT(*) as absentToday FROM attendance 
       WHERE date = ? AND status = "Absent"`,
      [today]
    );

    // 4. Employees on Leave Today
    const [[{ onLeaveToday }]] = await db.query(
      `SELECT COUNT(*) as onLeaveToday FROM leaves 
       WHERE ? BETWEEN start_date AND end_date AND status = "Approved"`,
      [today]
    );

    // 5. Pending Leave Requests
    const [[{ pendingLeaves }]] = await db.query(
      'SELECT COUNT(*) as pendingLeaves FROM leaves WHERE status = "Pending"'
    );

    // 6. Departments Count
    const [[{ totalDepartments }]] = await db.query(
      'SELECT COUNT(*) as totalDepartments FROM departments'
    );

    // 7. Attendance Chart Data (status breakdown over the last 30 days)
    const [attendanceBreakdown] = await db.query(
      `SELECT status, COUNT(*) as count FROM attendance 
       WHERE date BETWEEN DATE_SUB(?, INTERVAL 29 DAY) AND ?
       GROUP BY status`,
      [today, today]
    );

    // 8. Employee Growth Chart (Group by Joining Month)
    const [growthData] = await db.query(
      `SELECT DATE_FORMAT(joining_date, "%Y-%m") as month, COUNT(*) as count 
       FROM employees 
       GROUP BY month 
       ORDER BY month ASC`
    );

    // 9. Recent Activities (Union of recent clock-ins and leave requests)
    const [recentActivities] = await db.query(
      `(SELECT CONCAT(e.name, " clocked in at ", DATE_FORMAT(a.clock_in, "%h:%i %p")) as activity, a.created_at 
        FROM attendance a 
        JOIN employees e ON a.employee_id = e.employee_id 
        WHERE a.clock_in IS NOT NULL 
        ORDER BY a.created_at DESC LIMIT 5)
       UNION ALL
       (SELECT CONCAT(e.name, " requested leave (", l.leave_type, ")") as activity, l.created_at 
        FROM leaves l 
        JOIN employees e ON l.employee_id = e.employee_id 
        ORDER BY l.created_at DESC LIMIT 5)
       ORDER BY created_at DESC LIMIT 5`
    );

    // 10. Dashboard details response
    return res.status(200).json({
      success: true,
      data: {
        counts: {
          totalEmployees,
          presentToday: presentToday || 0,
          absentToday: absentToday || 0,
          onLeaveToday,
          pendingLeaves,
          totalDepartments
        },
        attendanceBreakdown,
        growthData,
        recentActivities
      }
    });
  } catch (error) {
    console.error('Dashboard statistics fetch error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch dashboard statistics.' });
  }
};
