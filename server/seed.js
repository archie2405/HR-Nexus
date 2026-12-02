const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const DEFAULT_PASSWORD = 'password123';

async function initializeDatabase() {
  console.log('Starting Chemical Company Database Initialization...');

  let connection;
  connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : ''
  });

  try {
    const sqlFilePath = path.join(__dirname, '../database/hr_portal.sql');
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf8');

    const sqlStatements = sqlContent
      .split(/;\s*$/m)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    console.log(`Running ${sqlStatements.length} statements from SQL file...`);
    for (const stmt of sqlStatements) {
      await connection.query(stmt);
    }
    console.log('Database schema re-initialized.');

    await connection.changeUser({ database: process.env.DB_NAME || 'hr_portal' });
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

    // 5 Specialty Chemical/Safety Departments
    const departments = [
      { name: 'Phase Transfer Catalysts (PTC)', code: 'PTC' },
      { name: 'Structure Directing Agents (SDA)', code: 'SDA' },
      { name: 'Electrolyte Salts & Electrolysis', code: 'ELES' },
      { name: 'Pharma & Agrochemical Intermediates (PASC)', code: 'PASC' },
      { name: 'Worker Safety & EHS', code: 'EHS' }
    ];

    console.log('Inserting Tatva Chintan departments...');
    for (const dept of departments) {
      await connection.query('INSERT INTO departments (name) VALUES (?)', [dept.name]);
    }

    const [deptRows] = await connection.query('SELECT * FROM departments');
    const deptMap = {};
    deptRows.forEach(row => {
      const matched = departments.find(d => d.name === row.name);
      if (matched) deptMap[matched.code] = row.id;
    });

    // 30 Chemical Plant Employees with realistic Indian names
    const employeesData = [
      { id: 'EMP001', name: 'Sneha Sharma', email: 'admin@company.com', phone: '9876543210', gender: 'Female', dob: '1985-04-12', address: 'Plot 42, Sector 21, Gandhinagar, Gujarat', deptCode: 'EHS', design: 'Director of Worker Safety & EHS', salary: 1500000.00, role: 'Admin', status: 'Active' },
      { id: 'EMP002', name: 'Lakshya Verma', email: 'hr@company.com', phone: '9812345678', gender: 'Male', dob: '1989-08-23', address: 'A-304, Gokul Heights, Vadodara, Gujarat', deptCode: 'EHS', design: 'EHS Officer & Safety Auditor', salary: 950000.00, role: 'HR', status: 'Active' },
      { id: 'EMP003', name: 'Manish Bhatia', email: 'manager@company.com', phone: '9823456789', gender: 'Male', dob: '1978-11-05', address: '55, Vasant Kunj, New Delhi', deptCode: 'PTC', design: 'PTC Research Director', salary: 1800000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP004', name: 'Ekta Waghela', email: 'employee@company.com', phone: '9834567890', gender: 'Female', dob: '1995-02-17', address: 'Block C-12, Alkapuri, Vadodara, Gujarat', deptCode: 'PTC', design: 'Chemical Synthesis Lab Analyst', salary: 720000.00, role: 'Employee', status: 'Active' },
      
      // SDA (Structure Directing Agents for zeolites)
      { id: 'EMP005', name: 'Rajesh Hegde', email: 'rajesh@company.com', phone: '9845678901', gender: 'Male', dob: '1990-09-09', address: '12, Malleshwaram, Bangalore, Karnataka', deptCode: 'SDA', design: 'SDA Zeolite Lead Scientist', salary: 1400000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP006', name: 'Dinesh Chandra', email: 'dinesh@company.com', phone: '9856789012', gender: 'Male', dob: '1991-03-12', address: '34, Salt Lake City, Kolkata, West Bengal', deptCode: 'SDA', design: 'SDA Organic Synthesis Chemist', salary: 850000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP007', name: 'Bipin Gowda', email: 'bipin@company.com', phone: '9867890123', gender: 'Male', dob: '1988-10-31', address: '66, Koramangala, Bangalore, Karnataka', deptCode: 'SDA', design: 'Process Safety Automation Specialist', salary: 980000.00, role: 'Employee', status: 'Active' },
      
      // Electrolysis & Electrolyte Salts
      { id: 'EMP008', name: 'Monica Patel', email: 'monica@company.com', phone: '9878901234', gender: 'Female', dob: '1992-06-15', address: '78, Satellite Road, Ahmedabad, Gujarat', deptCode: 'ELES', design: 'Electrolysis Division Head', salary: 1300000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP009', name: 'Jayesh Dave', email: 'jayesh@company.com', phone: '9889012345', gender: 'Male', dob: '1984-01-30', address: '100, Gotri Road, Vadodara, Gujarat', deptCode: 'ELES', design: 'Supercapacitor Salts Lead Engineer', salary: 1250000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP010', name: 'Dilip Joshi', email: 'dilip@company.com', phone: '9890123456', gender: 'Male', dob: '1993-07-21', address: 'Flat 202, Shivam Arcade, Mumbai, MH', deptCode: 'ELES', design: 'Senior Electrolyte Quality Analyst', salary: 760000.00, role: 'Employee', status: 'Active' },
      
      // Pharma & Agrochemicals (PASC)
      { id: 'EMP011', name: 'Erlich Banerjee', email: 'erlich@company.com', phone: '9901234567', gender: 'Male', dob: '1981-05-14', address: 'Incubator Tower, Hitec City, Hyderabad', deptCode: 'PASC', design: 'Pharma Intermediates Manager', salary: 1400000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP012', name: 'Latika Bose', email: 'latika@company.com', phone: '9912345678', gender: 'Female', dob: '1975-12-01', address: '44, Park Street, Kolkata, West Bengal', deptCode: 'PASC', design: 'Specialty Chemical Director', salary: 1650000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP013', name: 'Nitin Baghel', email: 'nitin@company.com', phone: '9923456789', gender: 'Male', dob: '1992-11-20', address: 'Block D, Sector 62, Noida, UP', deptCode: 'PASC', design: 'Agrochemical Intermediates Analyst', salary: 550000.00, role: 'Employee', status: 'Active' },
      
      // Worker Safety & EHS Extra Staff
      { id: 'EMP014', name: 'Gaurav Bajaj', email: 'gaurav@company.com', phone: '9934567890', gender: 'Male', dob: '1970-07-07', address: '1, Ridge Road, Malabar Hill, Mumbai', deptCode: 'EHS', design: 'Hazardous Material Safety Specialist', salary: 1700000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP015', name: 'Deepa Ghelani', email: 'deepa@company.com', phone: '9945678901', gender: 'Female', dob: '1991-05-09', address: '13, Vasna Road, Vadodara, Gujarat', deptCode: 'EHS', design: 'Industrial Hygiene Inspector', salary: 820000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP016', name: 'Priya Borah', email: 'priya@company.com', phone: '9956789012', gender: 'Female', dob: '1988-03-25', address: '1725, G.S. Road, Guwahati, Assam', deptCode: 'EHS', design: 'Safety Equipment Coordinator', salary: 580000.00, role: 'HR', status: 'Active' },
      { id: 'EMP017', name: 'Tarun Fadia', email: 'tarun@company.com', phone: '9967890123', gender: 'Male', dob: '1980-02-22', address: '109, Ring Road, Surat, Gujarat', deptCode: 'EHS', design: 'EHS Representative', salary: 650000.00, role: 'HR', status: 'Active' },
      
      // PTC & SDA general chemists and plant operators
      { id: 'EMP018', name: 'Jatin Halder', email: 'jatin@company.com', phone: '9978901234', gender: 'Male', dob: '1989-10-01', address: 'Salt Lake Sec 5, Kolkata', deptCode: 'PTC', design: 'Catalyst Synthesis Plant Operator', salary: 660000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP019', name: 'Devendra Shukla', email: 'devendra@company.com', phone: '9989012345', gender: 'Male', dob: '1982-01-20', address: 'Shukla Sadan, Kanpur, UP', deptCode: 'PTC', design: 'Catalyst Testing Analyst', salary: 780000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP020', name: 'Anjali Maurya', email: 'anjali@company.com', phone: '9990123456', gender: 'Female', dob: '1985-06-25', address: 'Sector 4, Dwarka, New Delhi', deptCode: 'SDA', design: 'SDA Material Crystallization Specialist', salary: 700000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP021', name: 'Ojas Mehta', email: 'ojas@company.com', phone: '9012345678', gender: 'Male', dob: '1983-04-18', address: 'Karelibaug, Vadodara, Gujarat', deptCode: 'SDA', design: 'Process Analytical Chemist', salary: 740000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP022', name: 'Kiran More', email: 'kiran@company.com', phone: '9123456789', gender: 'Male', dob: '1984-06-01', address: 'Shivaji Park, Mumbai, MH', deptCode: 'SDA', design: 'Chemical Inventory Operator', salary: 490000.00, role: 'Employee', status: 'Active' },
      
      // PASC & Electrolysis plant operators
      { id: 'EMP023', name: 'Sanjay Harpreet', email: 'sanjay@company.com', phone: '9234567890', gender: 'Male', dob: '1975-07-09', address: 'Sarabha Nagar, Ludhiana, Punjab', deptCode: 'PASC', design: 'Specialty Chemical Reactor Operator', salary: 720000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP024', name: 'Poonam Vyas', email: 'poonam@company.com', phone: '9345678901', gender: 'Female', dob: '1979-06-14', address: 'Jodhpur, Rajasthan', deptCode: 'PASC', design: 'Lab Safety Assistant', salary: 630000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP025', name: 'Rohan Hegde', email: 'rohan@company.com', phone: '9456789012', gender: 'Male', dob: '1993-05-05', address: 'Ghatkopar East, Mumbai', deptCode: 'ELES', design: 'Junior Electrolysis Chemist', salary: 480000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP026', name: 'Kavita Kapoor', email: 'kavita@company.com', phone: '9567890123', gender: 'Female', dob: '1991-02-05', address: 'Bandra West, Mumbai', deptCode: 'ELES', design: 'Electrolyte Quality Lab Assistant', salary: 500000.00, role: 'Employee', status: 'Active' },
      
      // Operations / Waste Management
      { id: 'EMP027', name: 'Chetan Bhat', email: 'chetan@company.com', phone: '9678901234', gender: 'Male', dob: '1965-11-01', address: 'Udupi, Karnataka', deptCode: 'EHS', design: 'Chemical Waste Control Specialist', salary: 640000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP028', name: 'Mansi Pandey', email: 'mansi@company.com', phone: '9789012345', gender: 'Female', dob: '1980-08-10', address: 'Hazratganj, Lucknow, UP', deptCode: 'EHS', design: 'Safety Hazard Inspector', salary: 600000.00, role: 'Employee', status: 'Active' },
      { id: 'EMP029', name: 'Mithun Saha', email: 'mithun@company.com', phone: '9890123456', gender: 'Male', dob: '1981-03-15', address: 'Behala, Kolkata, West Bengal', deptCode: 'EHS', design: 'EHS Operations Manager', salary: 980000.00, role: 'Manager', status: 'Active' },
      { id: 'EMP030', name: 'Jignesh Lakhani', email: 'jignesh@company.com', phone: '9901234567', gender: 'Female', dob: '1976-05-18', address: 'Chikuwadi, Surat, Gujarat', deptCode: 'EHS', design: 'VP of Environmental Health & Safety', salary: 1550000.00, role: 'Manager', status: 'Active' }
    ];

    console.log('Inserting Tatva Chintan employees and users...');
    for (const emp of employeesData) {
      const deptId = deptMap[emp.deptCode];
      
      await connection.query(
        `INSERT INTO employees (employee_id, name, email, phone, gender, dob, address, department_id, designation, joining_date, salary, emergency_contact, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '2024-01-15', ?, 'Emergency Contact: Sneha - 9911223344', 'Active')`,
        [emp.id, emp.name, emp.email, emp.phone, emp.gender, emp.dob, emp.address, deptId, emp.design, emp.salary]
      );

      await connection.query(
        `INSERT INTO users (employee_id, email, password, role, status) VALUES (?, ?, ?, ?, 'Active')`,
        [emp.id, emp.email, passwordHash, emp.role]
      );
    }

    console.log('Setting department heads...');
    await connection.query('UPDATE departments SET head_id = ? WHERE id = ?', ['EMP002', deptMap['EHS']]);
    await connection.query('UPDATE departments SET head_id = ? WHERE id = ?', ['EMP003', deptMap['PTC']]);
    await connection.query('UPDATE departments SET head_id = ? WHERE id = ?', ['EMP005', deptMap['SDA']]);
    await connection.query('UPDATE departments SET head_id = ? WHERE id = ?', ['EMP008', deptMap['ELES']]);
    await connection.query('UPDATE departments SET head_id = ? WHERE id = ?', ['EMP011', deptMap['PASC']]);

    console.log('Seeding leaves requests...');
    const leaveRequests = [
      { empId: 'EMP004', type: 'Sick', start: '2026-07-06', end: '2026-07-07', status: 'Approved', reason: 'Agrochemical exposure safety review', approver: 'EMP002' },
      { empId: 'EMP006', type: 'Casual', start: '2026-07-14', end: '2026-07-15', status: 'Pending', reason: 'Personal health checkup', approver: null },
      { empId: 'EMP007', type: 'Paid', start: '2026-07-20', end: '2026-07-24', status: 'Pending', reason: 'Annual safety recess', approver: null },
      { empId: 'EMP005', type: 'Casual', start: '2026-07-18', end: '2026-07-18', status: 'Approved', reason: 'Family function at Gandhinagar', approver: 'EMP002' }
    ];

    for (const lv of leaveRequests) {
      await connection.query(
        'INSERT INTO leaves (employee_id, leave_type, start_date, end_date, status, reason, approved_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [lv.empId, lv.type, lv.start, lv.end, lv.status, lv.reason, lv.approver]
      );
    }

    // Generate past attendance logs (past 18 days, from July 1st to July 18th, 2026)
    console.log('Generating attendance records...');
    const attendanceStatuses = ['Present', 'Present', 'Present', 'Present', 'Present', 'Late', 'Present', 'Half Day', 'Present', 'Present'];
    for (let day = 1; day <= 18; day++) {
      const dateStr = `2026-07-${String(day).padStart(2, '0')}`;
      const dayOfWeek = new Date(dateStr).getDay();
      if (dayOfWeek === 0 || dayOfWeek === 6) continue;

      for (const emp of employeesData) {
        // Check if employee is on approved leave on this date
        const isOnLeave = leaveRequests.some(lv => 
          lv.empId === emp.id && 
          lv.status === 'Approved' && 
          dateStr >= lv.start && 
          dateStr <= lv.end
        );

        if (isOnLeave) {
          const matchedLeave = leaveRequests.find(lv => 
            lv.empId === emp.id && 
            lv.status === 'Approved' && 
            dateStr >= lv.start && 
            dateStr <= lv.end
          );
          await connection.query(
            'INSERT INTO attendance (employee_id, date, status, notes) VALUES (?, ?, "Absent", ?)',
            [emp.id, dateStr, `On Approved Leave: ${matchedLeave.type}`]
          );
          continue;
        }

        const randIndex = Math.floor(Math.random() * attendanceStatuses.length);
        const status = attendanceStatuses[randIndex];
        
        let clockIn = null;
        let clockOut = null;
        let notes = '';

        if (status === 'Present') {
          clockIn = '09:00:00';
          clockOut = '18:00:00';
        } else if (status === 'Late') {
          clockIn = '09:35:00';
          clockOut = '18:00:00';
          notes = 'Delayed at EHS chemical screening gates';
        } else if (status === 'Half Day') {
          clockIn = '09:00:00';
          clockOut = '13:00:00';
          notes = 'Medical health check';
        }
        
        if (Math.random() < 0.05) {
          await connection.query(
            'INSERT INTO attendance (employee_id, date, status, notes) VALUES (?, ?, ?, ?)',
            [emp.id, dateStr, 'Absent', 'Safety license review day']
          );
        } else {
          await connection.query(
            'INSERT INTO attendance (employee_id, date, clock_in, clock_out, status, notes) VALUES (?, ?, ?, ?, ?, ?)',
            [emp.id, dateStr, clockIn, clockOut, status, notes]
          );
        }
      }
    }

    console.log('Seeding payroll details...');
    for (const emp of employeesData) {
      const base = emp.salary / 12;
      const allowance = base * 0.15;
      const bonus = Math.random() < 0.2 ? 5000.00 : 0.00;
      const deduction = base * 0.05;
      const tax = (base + allowance + bonus) * 0.12;
      const net = base + allowance + bonus - deduction - tax;

      await connection.query(
        `INSERT INTO payroll (employee_id, month, base_salary, allowances, bonus, deductions, tax, net_salary, status) 
         VALUES (?, '2026-06', ?, ?, ?, ?, ?, ?, 'Paid')`,
        [emp.id, base, allowance, bonus, deduction, tax, net]
      );
    }

    console.log('Seeding inventory products and chemical invoices...');
    const inventoryItems = [
      { name: 'Tetrabutylammonium Hydrogen Sulfate (PTC Catalyst)', qty: 50, loc: 'Specialty Chemical Storage C', price: 8500.00, assigned: 'EMP004', status: 'Verified', vby: 'EMP002', delv: '2026-03-10' },
      { name: 'Tetrapropylammonium Hydroxide (SDA for Zeolite Beta)', qty: 120, loc: 'SDA Liquid Warehouse A', price: 14000.00, assigned: 'EMP006', status: 'Verified', vby: 'EMP002', delv: '2026-04-12' },
      { name: 'Self-Contained Breathing Apparatus (SCBA Safety Pack)', qty: 45, loc: 'EHS Safety Locker Room 1', price: 85000.00, assigned: 'EMP001', status: 'Verified', vby: 'EMP002', delv: '2026-01-10' },
      { name: 'Safety Chemical Splash Suits (Class A)', qty: 30, loc: 'EHS Safety Locker Room 2', price: 42000.00, assigned: 'EMP015', status: 'Verified', vby: 'EMP002', delv: '2026-02-12' },
      { name: 'Zeolite Synthesis Reactor Vessel (Autoclave)', qty: 5, loc: 'SDA Synthesis Facility', price: 650000.00, assigned: null, status: 'Pending', vby: null, delv: '2026-07-25' },
      { name: 'Gas Chromatograph-Mass Spectrometer (GC-MS Tool)', qty: 2, loc: 'QA Chemical Analysis Lab 1', price: 1500000.00, assigned: 'EMP003', status: 'Pending', vby: null, delv: '2026-07-28' },
      { name: 'High-Performance Liquid Chromatography (HPLC System)', qty: 3, loc: 'PTC Catalysis Research Center', price: 1200000.00, assigned: 'EMP004', status: 'Verified', vby: 'EMP002', delv: '2026-05-15' },
      { name: 'EHS Chemical Exhaust Fume Hood (Industrial)', qty: 8, loc: 'Safety Plant Block 4 Exhaust Zone', price: 350000.00, assigned: null, status: 'Pending', vby: null, delv: '2026-08-05' },
      { name: 'Emergency Eyewash & Safety Shower Station Units', qty: 15, loc: 'Specialty Chemical Storage Hall 2', price: 18000.00, assigned: 'EMP002', status: 'Verified', vby: 'EMP002', delv: '2026-02-20' },
      { name: 'pH Meter & Conductivity Combo Testing Kit', qty: 25, loc: 'SDA Liquid Warehouse B Testing Unit', price: 25000.00, assigned: 'EMP007', status: 'Pending', vby: null, delv: '2026-07-22' }
    ];

    for (const item of inventoryItems) {
      await connection.query(
        `INSERT INTO inventory (product_name, stock_quantity, storage_location, product_price, assigned_to, status, verified_by, estimated_delivery) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [item.name, item.qty, item.loc, item.price, item.assigned, item.status, item.vby, item.delv]
      );

      const [insertRes] = await connection.query('SELECT LAST_INSERT_ID() as lastId');
      const invId = insertRes[0].lastId;

      const invoiceNo = `CHEM-2026-${1000 + invId}`;
      const amount = item.price * item.qty;
      await connection.query(
        `INSERT INTO invoices (invoice_number, inventory_id, bill_receipt, buyer, seller, amount) 
         VALUES (?, ?, '/uploads/receipts/bill_default.pdf', 'Tatva Chintan Pharma Chem Ltd', 'Global Chemical Intermediates Corp', ?)`,
        [invoiceNo, invId, amount]
      );
    }

    console.log('Seeding notifications...');
    await connection.query(
      'INSERT INTO notifications (employee_id, title, message) VALUES (?, ?, ?)',
      [null, 'Tatva Chintan Safety Update', 'Welcome to the portal. Please ensure your EHS chemical safety licenses are uploaded in the Documents module before plant entry.']
    );

    console.log('Chemical Company Seeding completed successfully!');
  } catch (err) {
    console.error('Error seeding chemical database:', err && err.message ? err.message : err);
    console.error(err && err.stack ? err.stack : err);
    throw err;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

module.exports = { initializeDatabase };

if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('Seed script finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed script failed:', err && err.message ? err.message : err);
      process.exit(1);
    });
}
