import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Layout components
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Page components
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Departments from './pages/Departments';
import Attendance from './pages/Attendance';
import Leaves from './pages/Leaves';
import Payroll from './pages/Payroll';
import Documents from './pages/Documents';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import Settings from './pages/Settings';

// Unified Layout for Authenticated Pages
const AppLayout = ({ children, allowedRoles }) => {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          <Navbar />
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {children}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Auth Route */}
        <Route path="/login" element={<Login />} />

        {/* Protected Dashboard (All logged-in roles can access) */}
        <Route 
          path="/dashboard" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager', 'Employee']}>
              <Dashboard />
            </AppLayout>
          } 
        />

        {/* Employees Module (Elevated Roles only) */}
        <Route 
          path="/employees" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager']}>
              <Employees />
            </AppLayout>
          } 
        />

        {/* Departments Module (Admin/HR only) */}
        <Route 
          path="/departments" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR']}>
              <Departments />
            </AppLayout>
          } 
        />

        {/* Attendance Module (All roles) */}
        <Route 
          path="/attendance" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager', 'Employee']}>
              <Attendance />
            </AppLayout>
          } 
        />

        {/* Leaves Module (All roles) */}
        <Route 
          path="/leaves" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager', 'Employee']}>
              <Leaves />
            </AppLayout>
          } 
        />

        {/* Payroll Module (Admin, HR, and Employee self-service check) */}
        <Route 
          path="/payroll" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Employee']}>
              <Payroll />
            </AppLayout>
          } 
        />

        {/* Documents Onboarding Module (All roles) */}
        <Route 
          path="/documents" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager', 'Employee']}>
              <Documents />
            </AppLayout>
          } 
        />

        {/* Inventory Procurement Module (All roles) */}
        <Route 
          path="/inventory" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager', 'Employee']}>
              <Inventory />
            </AppLayout>
          } 
        />

        {/* Executive Audits Reports (Admin, HR, Manager) */}
        <Route 
          path="/reports" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager']}>
              <Reports />
            </AppLayout>
          } 
        />

        {/* User Self Profile */}
        <Route 
          path="/profile" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR', 'Manager', 'Employee']}>
              <Profile />
            </AppLayout>
          } 
        />

        {/* Corporate Settings (Admin/HR only) */}
        <Route 
          path="/settings" 
          element={
            <AppLayout allowedRoles={['Admin', 'HR']}>
              <Settings />
            </AppLayout>
          } 
        />

        {/* Fallback routing */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
