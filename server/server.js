const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// Allow only explicitly configured frontend origins in production.
// Set CLIENT_ORIGINS in Render to a comma-separated list of exact origins.
const configuredOrigins = (process.env.CLIENT_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  'https://hr-nexus-wqjf-seven.vercel.app',
  'https://hr-nexus-wou5.vercel.app',
  ...configuredOrigins
]);

if (process.env.NODE_ENV !== 'production') {
  allowedOrigins.add('http://localhost:3000');
  allowedOrigins.add('http://127.0.0.1:3000');
}

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure upload folders exist
const uploadDirs = [
  path.join(__dirname, 'uploads'),
  path.join(__dirname, 'uploads/profiles'),
  path.join(__dirname, 'uploads/documents'),
  path.join(__dirname, 'uploads/receipts')
];

uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created upload directory: ${dir}`);
  }
});

// Seed default profile image/file receipt assets if they do not exist
const defaultProfileSource = path.join(__dirname, 'uploads/profiles/default.png');
if (!fs.existsSync(defaultProfileSource)) {
  fs.writeFileSync(defaultProfileSource, 'Placeholder image content (Nexus HR)');
}
const defaultReceiptSource = path.join(__dirname, 'uploads/receipts/bill_default.pdf');
if (!fs.existsSync(defaultReceiptSource)) {
  fs.writeFileSync(defaultReceiptSource, 'Placeholder receipt PDF content (Nexus HR)');
}

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes Import
const authRoutes = require('./routes/auth');
const employeeRoutes = require('./routes/employees');
const departmentRoutes = require('./routes/departments');
const attendanceRoutes = require('./routes/attendance');
const leaveRoutes = require('./routes/leaves');
const payrollRoutes = require('./routes/payroll');
const documentRoutes = require('./routes/documents');
const inventoryRoutes = require('./routes/inventory');
const notificationRoutes = require('./routes/notifications');
const settingsRoutes = require('./routes/settings');
const reportRoutes = require('./routes/reports');
const dashboardRoutes = require('./routes/dashboard');
const db = require('./config/db');

// Routes Registration
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Base route
app.get('/', (req, res) => {
  res.send('Nexus HR Portal Backend API is running.');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Express Error:', err.message);
  res.status(500).json({ success: false, message: err.message || 'Internal server error.' });
});

// Start Server
const startServer = async () => {
  try {
    const connection = await db.getConnection();
    try {
      await connection.ping();
      console.log('Database connection verified successfully.');
      try {
        await connection.query('SELECT 1 FROM users LIMIT 1');
        console.log('Authentication users table is accessible.');
      } catch (schemaError) {
        console.error('Authentication users table check failed:', {
          code: schemaError && schemaError.code ? schemaError.code : 'UNKNOWN',
          message: schemaError && schemaError.message ? schemaError.message : String(schemaError)
        });
      }
    } finally {
      connection.release();
    }
  } catch (dbError) {
    console.error('Database connection failed. Start MySQL and check server/.env:', dbError && dbError.message ? dbError.message : dbError);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err.stack || err);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason && reason.stack ? reason.stack : reason);
});
