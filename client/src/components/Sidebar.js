import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  Clock, 
  CalendarDays, 
  DollarSign, 
  FileText, 
  Package, 
  BarChart3, 
  Settings, 
  User,
  LogOut 
} from 'lucide-react';

const Sidebar = () => {
  const navigate = useNavigate();
  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;
  const role = user ? user.role : 'Employee';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Define links based on Role permissions
  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Admin', 'HR', 'Manager', 'Employee'] },
    { to: '/employees', label: 'Employees', icon: Users, roles: ['Admin', 'HR', 'Manager'] },
    { to: '/departments', label: 'Departments', icon: Building2, roles: ['Admin', 'HR'] },
    { to: '/attendance', label: 'Attendance', icon: Clock, roles: ['Admin', 'HR', 'Manager', 'Employee'] },
    { to: '/leaves', label: 'Leaves', icon: CalendarDays, roles: ['Admin', 'HR', 'Manager', 'Employee'] },
    { to: '/payroll', label: 'Payroll', icon: DollarSign, roles: ['Admin', 'HR', 'Employee'] },
    { to: '/documents', label: 'Documents', icon: FileText, roles: ['Admin', 'HR', 'Manager', 'Employee'] },
    { to: '/inventory', label: 'Inventory', icon: Package, roles: ['Admin', 'HR', 'Manager', 'Employee'] },
    { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['Admin', 'HR', 'Manager'] },
    { to: '/profile', label: 'My Profile', icon: User, roles: ['Admin', 'HR', 'Manager', 'Employee'] },
    { to: '/settings', label: 'Settings', icon: Settings, roles: ['Admin', 'HR'] }
  ];

  const visibleLinks = links.filter(link => link.roles.includes(role));

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <img src="/logo.png" alt="HR Nexus Logo" className="sidebar-brand-logo" />
        <span>HR Nexus</span>
      </div>

      <nav className="sidebar-menu">
        {visibleLinks.map((link, idx) => {
          const IconComp = link.icon;
          return (
            <NavLink 
              key={idx} 
              to={link.to} 
              className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
            >
              <IconComp size={18} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button className="btn-logout" onClick={handleLogout}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
