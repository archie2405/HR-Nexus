# HR Nexus - Corporate HR Portal & Employee Management System

HR Nexus is a complete, professional Enterprise HR Portal and Employee Management System modeled after Zoho People, Keka, GreytHR, and Spine HR. Built using **React.js (Frontend)**, **Express.js / Node.js (Backend)**, and **MySQL (Database)**, it provides high-level organizational workflows with complete JWT security and role-based permissions.

---

## 🛠️ Technology Stack
- **Frontend**: React.js, React Router (v6), Chart.js (react-chartjs-2), Lucide Icons, Google Fonts (Inter / Outfit), Vanilla CSS3.
- **Backend**: Node.js, Express.js, JWT Authentication, Multer (Document and Photo uploads), BcryptJS.
- **Database**: MySQL.

---

## 📁 Project Directory Structures
```
HR-Portal/
├── client/                 # React Frontend Portal
│     ├── public/           # index.html container
│     ├── src/
│     │    ├── components/  # Sidebar, Navbar, ProtectedRoutes, Modal
│     │    ├── css/         # Global design system variables
│     │    ├── pages/       # Login, Dashboard, Employees, Attendance, etc.
│     │    ├── index.js     # React mounting point
│     │    └── App.js       # Router config and page layouts
│     └── package.json
│
├── server/                 # Express Node API Server
│     ├── config/           # db connection pool configuration
│     ├── controllers/      # Business logic handlers
│     ├── middleware/       # JWT and authorization control
│     ├── routes/           # API router endpoints
│     ├── uploads/          # Static files storage (profiles, receipts, documents)
│     ├── server.js         # API Server Entry
│     ├── seed.js           # Database seeder execution script
│     └── package.json
│
└── database/               # SQL Initializers
      └── hr_portal.sql     # Database Schema Dump
```

---

## 🚀 Installation & Quick Start Guide

Follow these steps to spin up the local environment:

### Step 1: Start MySQL in XAMPP
1. Open the **XAMPP Control Panel** on your Windows system.
2. Click **Start** next to the **MySQL** module (ensure it binds to default port `3306`).
3. Click **Start** next to **Apache** (optional, to use phpMyAdmin).

### Step 2: Initialize Database & Seed Sample Profiles (first setup only)
The seed script recreates the HR tables and sample data. **Do not run it on a database that contains records you want to keep.**
1. Open a terminal and navigate to the backend server folder:
   ```bash
   cd HR-Portal/server
   ```
2. Run the database seed command (ensure MySQL is running):
   ```bash
   npm run seed
   ```
   *Note: If script execution fails on PowerShell, bypass via cmd command prompt shell: `cmd.exe /c "npm run seed"`.*

### Add Demo Records to an Existing Database
To populate the portal without clearing current records, run this additive, repeat-safe demo seeder:

```bash
cd HR-Portal/server
npm run seed:demo
```

It adds labeled attendance history, sample payroll periods, leave requests, inventory and invoices, plus demo notifications. Existing records are preserved.

### Step 3: Configure Attendance Location Security
Self-service punches require a device location inside the office geofence. Add these values to `server/.env`, using the real coordinates of your workplace:

```env
ATTENDANCE_OFFICE_LAT=YOUR_OFFICE_LATITUDE
ATTENDANCE_OFFICE_LON=YOUR_OFFICE_LONGITUDE
ATTENDANCE_RADIUS_METERS=150
ATTENDANCE_MAX_ACCURACY_METERS=100
BUSINESS_TIMEZONE=Asia/Kolkata
```

Restart the API after changing these values. Browsers require HTTPS or `localhost` for geolocation; this check blocks punches when the office boundary is missing or the location is outside the configured radius. Browser location can be spoofed by a determined user, so high-assurance deployments should pair this with managed devices or a trusted physical access/biometric system.

### Step 4: Launch Express API Server
1. Inside the server directory, start the development backend:
   ```bash
   npm run start
   ```
   The backend API binds to `http://localhost:5000`.

### Step 5: Run React Portal
1. Open a second terminal window and navigate to the frontend folder:
   ```bash
   cd HR-Portal/client
   ```
2. Start the React development environment:
   ```bash
   npm start
   ```
   The portal will hot-reload and open automatically in your browser at `http://localhost:3000`.

### Copy MySQL Data to MongoDB

The server currently still uses MySQL for live requests. To make a non-destructive copy of all MySQL tables into same-named MongoDB collections, make sure MySQL and MongoDB are both running, add your MongoDB connection string to `server/.env`, and run:

```env
MONGO_URI=mongodb://127.0.0.1:27017/hr_portal
```

```bash
cd HR-Portal/server
npm run migrate:mysql-to-mongo
```

The migration preserves each MySQL primary key, can be rerun to update copied records, and never deletes or modifies the MySQL source. A MongoDB connection string containing credentials should stay in the local `.env` file and should not be committed. This copies the data; the app's API still needs a separate MongoDB backend conversion before it can run without MySQL.

---

## 🔑 Demo Login Credentials

All 30 seeded accounts use the demo password **`password123`**.

| Employee ID | Login email | Role |
| :--- | :--- | :--- |
| `EMP001` | `admin@company.com` | Admin |
| `EMP002` | `hr@company.com` | HR |
| `EMP003` | `manager@company.com` | Manager |
| `EMP004` | `employee@company.com` | Employee |
| `EMP005` | `rajesh@company.com` | Manager |
| `EMP006` | `dinesh@company.com` | Employee |
| `EMP007` | `bipin@company.com` | Employee |
| `EMP008` | `monica@company.com` | Manager |
| `EMP009` | `jayesh@company.com` | Manager |
| `EMP010` | `dilip@company.com` | Employee |
| `EMP011` | `erlich@company.com` | Manager |
| `EMP012` | `latika@company.com` | Manager |
| `EMP013` | `nitin@company.com` | Employee |
| `EMP014` | `gaurav@company.com` | Manager |
| `EMP015` | `deepa@company.com` | Employee |
| `EMP016` | `priya@company.com` | HR |
| `EMP017` | `tarun@company.com` | HR |
| `EMP018` | `jatin@company.com` | Employee |
| `EMP019` | `devendra@company.com` | Employee |
| `EMP020` | `anjali@company.com` | Employee |
| `EMP021` | `ojas@company.com` | Employee |
| `EMP022` | `kiran@company.com` | Employee |
| `EMP023` | `sanjay@company.com` | Employee |
| `EMP024` | `poonam@company.com` | Employee |
| `EMP025` | `rohan@company.com` | Employee |
| `EMP026` | `kavita@company.com` | Employee |
| `EMP027` | `chetan@company.com` | Employee |
| `EMP028` | `mansi@company.com` | Employee |
| `EMP029` | `mithun@company.com` | Manager |
| `EMP030` | `jignesh@company.com` | Manager |

### Attendance permissions

- **Admin / HR:** View attendance records and reports; cannot manually create or edit punches.
- **Manager:** View attendance logs; cannot manually create or edit punches.
- **Employee:** Clock in and clock out for their own account and view their own history.

Employees may punch at any time, but only once for clock-in and once for clock-out per business day. Punches still require a verified location inside the configured office boundary.

---

## 🔒 Module Implementations
- **Dashboard**: Real-time stats counts of present/absent staff, leave calendars, recent activities logs, and interactive Chart.js graphs mapping attendance status and month-on-month hiring counts.
- **Attendance**: Self-service clock punching at any time with a one clock-in / one clock-out daily limit, server timestamps, and office location checks. Attendance logs are read-only for Admin, HR, and Managers.
- **Leaves**: Overlapping check protections, approvals processing, and automated attendance "Absent" logs generated for approved dates.
- **Payroll**: Out-of-the-box pay stub calculations, 12% income tax deduction, and a print-optimized payslip invoice template designed to print directly to PDF.
- **Documents**: File upload validations restricting types (PDF/Word/Images) and file stream download links protecting confidential records.
- **Inventory**: Assets procurement invoicing records tracking estimated delivery dates, storage racks, and verification statuses.
- **Reports**: Data compilations for Employees, Attendance, Leaves, Payroll, and Inventory, ready for browser printing or comma-separated Excel CSV exports.
- **Notifications**: Automatic server polling every 30 seconds for live updates (read-receipt triggers and clear notification actions).
