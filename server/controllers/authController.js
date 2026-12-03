const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Login User
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  try {
    // Join users with employees to get name and photo
    const [users] = await db.query(
      `SELECT u.*, e.name, e.photo, e.designation 
       FROM users u 
       LEFT JOIN employees e ON u.employee_id = e.employee_id 
       WHERE u.email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = users[0];

    if (user.status === 'Inactive') {
      return res.status(403).json({ success: false, message: 'Your account is inactive. Please contact HR.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Sign JWT Token
    const token = jwt.sign(
      { 
        id: user.id, 
        employee_id: user.employee_id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_SECRET || 'nexus_hr_portal_jwt_secret_key_2026',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        employee_id: user.employee_id,
        email: user.email,
        role: user.role,
        name: user.name || 'System Admin',
        photo: user.photo,
        designation: user.designation || 'Administrator'
      }
    });
  } catch (error) {
    const errorCode = String(error && error.code ? error.code : 'UNKNOWN');
    const databaseError = errorCode.startsWith('ER_') || errorCode.startsWith('ECONN') || errorCode.startsWith('PROTOCOL_');
    console.error('Login error:', { code: errorCode, message: error && error.message ? error.message : String(error) });
    console.error(error && error.stack ? error.stack : error);
    return res.status(500).json({
      success: false,
      message: databaseError
        ? 'The login database could not be queried. Contact the administrator to check the TiDB connection and users table.'
        : 'The login service encountered a server error. Contact the administrator.'
    });
  }
};

// Employee self-registration: an HR-created employee profile is required.
// The role is deliberately fixed so public requests cannot create privileged users.
exports.register = async (req, res) => {
  const employeeId = String(req.body.employee_id || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!employeeId || !email || !password) {
    return res.status(400).json({ success: false, message: 'Employee ID, email, and password are required.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
  }

  try {
    const [employees] = await db.query(
      `SELECT employee_id, email, status FROM employees WHERE employee_id = ? AND LOWER(email) = LOWER(?)`,
      [employeeId, email]
    );
    if (employees.length === 0 || employees[0].status === 'Inactive') {
      return res.status(400).json({ success: false, message: 'We could not verify an active employee profile with those details. Contact HR for help.' });
    }

    const [existingUsers] = await db.query('SELECT id FROM users WHERE employee_id = ? OR LOWER(email) = LOWER(?)', [employeeId, email]);
    if (existingUsers.length > 0) {
      return res.status(409).json({ success: false, message: 'An account already exists for this employee. Sign in or contact HR to reset access.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await db.query(
      `INSERT INTO users (employee_id, email, password, role, status) VALUES (?, ?, ?, 'Employee', 'Active')`,
      [employeeId, employees[0].email, hashedPassword]
    );
    return res.status(201).json({ success: true, message: 'Account created. You can now sign in.' });
  } catch (error) {
    console.error('Registration error:', error && error.message ? error.message : error);
    return res.status(500).json({ success: false, message: 'Unable to create the account right now.' });
  }
};

// Change Password
exports.changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Old and new passwords are required.' });
  }

  try {
    const [users] = await db.query('SELECT * FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect old password.' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, userId]);

    return res.status(200).json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// No email delivery provider is configured, so do not claim a reset email was sent.
exports.forgotPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required.' });
  }

  try {
    return res.status(200).json({
      success: true,
      message: 'If this is a registered account, contact your HR administrator to reset your password. Automatic recovery email is not configured.'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// Logout User
exports.logout = (req, res) => {
  // Since JWT is stateless and handled on the client (by removing token from storage),
  // we just return a success confirmation.
  return res.status(200).json({ success: true, message: 'Logout successful.' });
};
