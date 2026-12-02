require('dotenv').config();
const db = require('./config/db');

const timeZone = process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata';

const businessDate = date => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date).reduce((result, part) => {
    if (part.type !== 'literal') result[part.type] = part.value;
    return result;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const addDays = (date, amount) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + amount);
  return result.toISOString().slice(0, 10);
};

const getMonth = (date, offset) => {
  const [year, month] = date.slice(0, 7).split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1 - offset, 1));
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}`;
};

const money = value => Math.round((value + Number.EPSILON) * 100) / 100;

async function seedDemoData() {
  const connection = await db.getConnection();
  let attendanceAdded = 0;
  let payrollAdded = 0;
  let leavesAdded = 0;
  let inventoryAdded = 0;
  let invoicesAdded = 0;
  let notificationsAdded = 0;

  try {
    await connection.beginTransaction();
    const [employees] = await connection.query(
      `SELECT employee_id, salary
       FROM employees
       WHERE status = 'Active'
       ORDER BY employee_id`
    );
    if (employees.length === 0) {
      throw new Error('No active employees found. Seed the base database first.');
    }

    const today = businessDate(new Date());
    const firstAttendanceDate = addDays(today, -90);
    const [existingAttendance] = await connection.query(
      'SELECT employee_id, date FROM attendance WHERE date BETWEEN ? AND ?',
      [firstAttendanceDate, addDays(today, -1)]
    );
    const existingAttendanceKeys = new Set(
      existingAttendance.map(row => `${row.employee_id}|${businessDate(new Date(`${row.date}T00:00:00Z`))}`)
    );

    let attendanceBatch = [];
    for (let offset = 90; offset >= 1; offset -= 1) {
      const date = addDays(today, -offset);
      const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
      if (weekday === 0 || weekday === 6) continue;

      employees.forEach((employee, employeeIndex) => {
        const key = `${employee.employee_id}|${date}`;
        if (existingAttendanceKeys.has(key)) return;

        const sample = (employeeIndex * 19 + offset * 13) % 100;
        let status = 'Present';
        let clockIn = '09:00:00';
        let clockOut = '18:00:00';
        if (sample < 7) {
          status = 'Absent';
          clockIn = null;
          clockOut = null;
        } else if (sample < 18) {
          status = 'Late';
          clockIn = '09:24:00';
        } else if (sample < 27) {
          status = 'Half Day';
          clockOut = '13:00:00';
        }

        attendanceBatch.push([
          employee.employee_id,
          date,
          clockIn,
          clockOut,
          status,
          'Demo sample attendance record'
        ]);
        existingAttendanceKeys.add(key);
      });

      if (attendanceBatch.length >= 250) {
        const [result] = await connection.query(
          `INSERT IGNORE INTO attendance
           (employee_id, date, clock_in, clock_out, status, notes) VALUES ?`,
          [attendanceBatch]
        );
        attendanceAdded += result.affectedRows;
        attendanceBatch = [];
      }
    }
    if (attendanceBatch.length > 0) {
      const [result] = await connection.query(
        `INSERT IGNORE INTO attendance
         (employee_id, date, clock_in, clock_out, status, notes) VALUES ?`,
        [attendanceBatch]
      );
      attendanceAdded += result.affectedRows;
    }

    for (let offset = 0; offset < 6; offset += 1) {
      const month = getMonth(today, offset);
      for (let employeeIndex = 0; employeeIndex < employees.length; employeeIndex += 1) {
        const employee = employees[employeeIndex];
        const base = Number(employee.salary) / 12;
        const allowances = money(base * 0.15);
        const bonus = (employeeIndex + offset) % 5 === 0 ? 2500 : 0;
        const deductions = money(base * 0.05);
        const tax = money((base + allowances + bonus) * 0.12);
        const net = money(base + allowances + bonus - deductions - tax);
        const [result] = await connection.query(
          `INSERT IGNORE INTO payroll
           (employee_id, month, base_salary, allowances, bonus, deductions, tax, net_salary, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [employee.employee_id, month, money(base), allowances, bonus, deductions, tax, net, offset === 0 ? 'Unpaid' : 'Paid']
        );
        payrollAdded += result.affectedRows;
      }
    }

    const [approvers] = await connection.query(
      `SELECT employee_id FROM users
       WHERE role IN ('HR', 'Admin') AND status = 'Active'
       ORDER BY FIELD(role, 'HR', 'Admin')
       LIMIT 1`
    );
    const approverId = approvers[0]?.employee_id || null;
    const leaveSamples = [
      { employee: 0, type: 'Casual', start: 3, days: 2, status: 'Pending', reason: 'Personal appointment' },
      { employee: 2, type: 'Sick', start: 7, days: 1, status: 'Pending', reason: 'Medical checkup' },
      { employee: 4, type: 'Paid', start: 14, days: 3, status: 'Pending', reason: 'Planned family travel' },
      { employee: 6, type: 'Casual', start: -8, days: 1, status: 'Approved', reason: 'Family commitment' },
      { employee: 8, type: 'Sick', start: -21, days: 2, status: 'Approved', reason: 'Recovery leave' },
      { employee: 10, type: 'Paid', start: -35, days: 3, status: 'Rejected', reason: 'Request declined due to project coverage' },
      { employee: 12, type: 'Unpaid', start: 20, days: 2, status: 'Pending', reason: 'Personal travel' },
      { employee: 14, type: 'Casual', start: -50, days: 1, status: 'Approved', reason: 'Personal errand' },
      { employee: 16, type: 'Paid', start: 28, days: 2, status: 'Pending', reason: 'Planned leave' },
      { employee: 18, type: 'Sick', start: -63, days: 1, status: 'Rejected', reason: 'Request declined by reviewer' }
    ];
    for (const sample of leaveSamples) {
      const employee = employees[sample.employee % employees.length];
      const startDate = addDays(today, sample.start);
      const endDate = addDays(startDate, sample.days - 1);
      const reason = `Demo sample: ${sample.reason}`;
      const [existing] = await connection.query(
        'SELECT id FROM leaves WHERE employee_id = ? AND reason = ? LIMIT 1',
        [employee.employee_id, reason]
      );
      if (existing.length > 0) continue;

      await connection.query(
        `INSERT INTO leaves
         (employee_id, leave_type, start_date, end_date, status, reason, approved_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [employee.employee_id, sample.type, startDate, endDate, sample.status, reason,
          sample.status === 'Pending' ? null : approverId]
      );
      leavesAdded += 1;
    }

    const inventorySamples = [
      ['Demo Sample - Safety Goggles', 80, 'EHS Safety Locker 3', 650, 0, 'Verified', addDays(today, -10)],
      ['Demo Sample - Chemical Resistant Gloves', 120, 'EHS Safety Locker 4', 420, 1, 'Verified', addDays(today, -8)],
      ['Demo Sample - Portable Gas Detector', 18, 'Plant Operations Cabinet A', 18500, 2, 'Pending', addDays(today, 5)],
      ['Demo Sample - First Aid Refill Kit', 35, 'Main Plant First Aid Station', 2400, 3, 'Verified', addDays(today, -3)],
      ['Demo Sample - Lab Coat Set', 45, 'PTC Lab Storage', 1750, 4, 'Pending', addDays(today, 9)],
      ['Demo Sample - Emergency Spill Kit', 12, 'Chemical Storage C', 9200, 5, 'Verified', addDays(today, -2)],
      ['Demo Sample - Respirator Filter Pack', 60, 'EHS Safety Locker 5', 1150, 6, 'Pending', addDays(today, 12)],
      ['Demo Sample - Digital Temperature Logger', 10, 'Quality Lab Equipment Rack', 6800, 7, 'Verified', addDays(today, -1)]
    ];
    for (let index = 0; index < inventorySamples.length; index += 1) {
      const [name, quantity, location, price, employeeIndex, status, delivery] = inventorySamples[index];
      const employee = employees[employeeIndex % employees.length];
      const verifiedBy = status === 'Verified' ? approverId : null;
      let [items] = await connection.query('SELECT id FROM inventory WHERE product_name = ? LIMIT 1', [name]);
      let inventoryId;
      if (items.length === 0) {
        const [result] = await connection.query(
          `INSERT INTO inventory
           (product_name, stock_quantity, storage_location, product_price, assigned_to, status, verified_by, estimated_delivery)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [name, quantity, location, price, employee.employee_id, status, verifiedBy, delivery]
        );
        inventoryId = result.insertId;
        inventoryAdded += 1;
      } else {
        inventoryId = items[0].id;
      }

      const [invoices] = await connection.query(
        'SELECT id FROM invoices WHERE inventory_id = ? AND invoice_number LIKE ? LIMIT 1',
        [inventoryId, 'DEMO-%']
      );
      if (invoices.length === 0) {
        const invoiceNumber = `DEMO-${today.slice(0, 4)}-${String(index + 1).padStart(3, '0')}`;
        const [result] = await connection.query(
          `INSERT IGNORE INTO invoices
           (invoice_number, inventory_id, buyer, seller, amount)
           VALUES (?, ?, ?, ?, ?)`,
          [invoiceNumber, inventoryId, 'HR Nexus Demo Operations', 'Sample Supply Co.', money(price * quantity)]
        );
        invoicesAdded += result.affectedRows;
      }
    }

    const notificationSamples = [
      ['Demo sample: Quarterly safety briefing', 'Sample notice: the quarterly safety briefing is scheduled for next week.'],
      ['Demo sample: Benefits enrollment', 'Sample notice: review your benefits selections before the enrollment window closes.'],
      ['Demo sample: Payroll published', 'Sample notice: the latest sample payroll records are available in the portal.'],
      ['Demo sample: Equipment inspection', 'Sample notice: assigned safety equipment is due for its routine inspection.']
    ];
    for (const [title, message] of notificationSamples) {
      const [existing] = await connection.query(
        'SELECT id FROM notifications WHERE employee_id IS NULL AND title = ? LIMIT 1',
        [title]
      );
      if (existing.length > 0) continue;
      const [result] = await connection.query(
        'INSERT INTO notifications (employee_id, title, message) VALUES (NULL, ?, ?)',
        [title, message]
      );
      notificationsAdded += result.affectedRows;
    }

    await connection.commit();
    console.log('Demo sample data added without replacing existing records:');
    console.log(`- Attendance: ${attendanceAdded}`);
    console.log(`- Payroll: ${payrollAdded}`);
    console.log(`- Leave requests: ${leavesAdded}`);
    console.log(`- Inventory items: ${inventoryAdded}`);
    console.log(`- Invoices: ${invoicesAdded}`);
    console.log(`- Notifications: ${notificationsAdded}`);
  } catch (error) {
    await connection.rollback();
    console.error('Could not add demo sample data:', error.message);
    throw error;
  } finally {
    connection.release();
  }
}

seedDemoData()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
