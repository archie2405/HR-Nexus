import API_URL from '../api';
import React, { useState, useEffect, useCallback } from 'react';
import { User, CalendarCheck, ShieldAlert } from 'lucide-react';

const Profile = () => {
  const [activeTab, setActiveTab] = useState('info');
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit fields
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  // Password fields
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [securitySuccess, setSecuritySuccess] = useState('');
  const [securityError, setSecurityError] = useState('');
  const [infoSuccess, setInfoSuccess] = useState('');
  const [infoError, setInfoError] = useState('');
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const employeeId = currentUser?.employee_id;

  const fetchProfile = useCallback(async () => {
    if (!employeeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/employees/${employeeId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setEmployee(result.data);
        setPhone(result.data.phone);
        setAddress(result.data.address);
        setEmergencyContact(result.data.emergency_contact);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error fetching personal profile.');
    } finally {
      setLoading(false);
    }
  }, [employeeId, token]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    setInfoError('');
    setInfoSuccess('');
    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/employees/${employee.employee_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: employee.name,
          email: employee.email,
          phone,
          address,
          emergency_contact: emergencyContact
        })
      });
      const result = await response.json();

      if (response.ok) {
        setInfoSuccess('Profile contacts updated successfully.');
        fetchProfile();
      } else {
        setInfoError(result.message);
      }
    } catch (err) {
      setInfoError('Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSecurityError('');
    setSecuritySuccess('');

    if (!oldPassword || !newPassword || !confirmPassword) {
      setSecurityError('Please fill in all security fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setSecurityError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(API_URL + '/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ oldPassword, newPassword })
      });
      const result = await response.json();

      if (response.ok) {
        setSecuritySuccess(result.message);
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setSecurityError(result.message);
      }
    } catch (err) {
      setSecurityError('Failed to change password.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '24px', textAlign: 'center' }}>Loading profile logs...</div>;
  }

  // Handle system admin with no Employee profile linked
  if (!employee) {
    return (
      <div className="page-container">
        <h1 className="page-title">My Profile</h1>
        <div className="card" style={{ padding: '30px', marginTop: '20px', textAlign: 'center' }}>
          <User size={48} style={{ margin: '0 auto 16px', color: 'var(--secondary)' }} />
          <h2 style={{ fontSize: '18px' }}>System Administrator Profile</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13.5px', marginTop: '6px' }}>
            You are logged in as the Super Admin account (<strong>{currentUser ? currentUser.email : ''}</strong>). 
            This account is system-wide and does not link to a personal employee database slip.
          </p>
        </div>
      </div>
    );
  }

  const getAvatarUrl = () => {
    if (employee && employee.photo && employee.photo !== '/uploads/profiles/default.png' && employee.photo.startsWith('/uploads')) {
      return `${API_URL}${employee.photo}`;
    }
    const name = employee ? employee.name : 'HR';
    const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23eff6ff"/><text x="50" y="58" font-family="'Inter', sans-serif" font-size="36" font-weight="600" fill="%231e40af" text-anchor="middle">${initials}</text></svg>`;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Employee Self Service</h1>
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      <div className="profile-card">
        {/* Left Side: Avatar Panel */}
        <div className="profile-sidebar">
          <img 
            src={getAvatarUrl()} 
            alt="Avatar" 
            className="profile-avatar" 
          />
          <h2 className="profile-name">{employee.name}</h2>
          <p className="profile-designation">{employee.designation}</p>
          <span className={`badge ${employee.status === 'Active' ? 'badge-active' : 'badge-inactive'}`}>
            {employee.status} Employee
          </span>
          
          <div style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '20px', textAlign: 'left', fontSize: '13px' }}>
            <span style={{ display: 'block', color: 'var(--text-muted)' }}>Department</span>
            <strong style={{ display: 'block', marginBottom: '10px', color: 'var(--dark)' }}>{employee.department_name}</strong>
            
            <span style={{ display: 'block', color: 'var(--text-muted)' }}>Corporate Email</span>
            <strong style={{ display: 'block', color: 'var(--dark)' }}>{employee.email}</strong>
          </div>
        </div>

        {/* Right Side: Tab Details */}
        <div className="profile-main">
          <div className="profile-tabs">
            <button 
              className={`profile-tab-btn ${activeTab === 'info' ? 'active' : ''}`}
              onClick={() => setActiveTab('info')}
            >
              General Profile
            </button>
            <button 
              className={`profile-tab-btn ${activeTab === 'summary' ? 'active' : ''}`}
              onClick={() => setActiveTab('summary')}
            >
              Earnings Overview
            </button>
            <button 
              className={`profile-tab-btn ${activeTab === 'security' ? 'active' : ''}`}
              onClick={() => setActiveTab('security')}
            >
              Security Settings
            </button>
          </div>

          <div className="profile-tab-body">
            {/* Tab 1: General Info & Edit */}
            {activeTab === 'info' && (
              <form onSubmit={handleUpdateInfo}>
                {infoError && <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px' }}>{infoError}</div>}
                {infoSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{infoSuccess}</div>}

                <div className="details-grid" style={{ marginBottom: '24px' }}>
                  <div className="detail-item">
                    <label>Employee ID</label>
                    <p>{employee.employee_id}</p>
                  </div>
                  <div className="detail-item">
                    <label>Joining Date</label>
                    <p>{employee.joining_date}</p>
                  </div>
                  <div className="detail-item">
                    <label>Gender</label>
                    <p>{employee.gender}</p>
                  </div>
                  <div className="detail-item">
                    <label>Date of Birth</label>
                    <p>{employee.dob}</p>
                  </div>
                </div>

                <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                  Edit Contact Particulars
                </h3>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Phone Number *</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={phone} 
                      onChange={(e) => setPhone(e.target.value)} 
                      required
                      disabled={saving}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Emergency Contact *</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      value={emergencyContact} 
                      onChange={(e) => setEmergencyContact(e.target.value)} 
                      required
                      disabled={saving}
                    />
                  </div>

                  <div className="form-group full-width">
                    <label className="form-label">Residential Address *</label>
                    <textarea 
                      className="form-textarea" 
                      value={address} 
                      onChange={(e) => setAddress(e.target.value)} 
                      required
                      disabled={saving}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Updating...' : 'Save Profile Details'}
                  </button>
                </div>
              </form>
            )}

            {/* Tab 2: Salary Summary & Perks */}
            {activeTab === 'summary' && (
              <div>
                <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
                  Financial compensation summary
                </h3>
                
                <div className="details-grid" style={{ marginBottom: '24px' }}>
                  <div className="detail-item">
                    <label>Annual Salary Slip</label>
                    <p style={{ fontSize: '18px', fontWeight: '700', color: 'var(--primary)' }}>
                      ₹{parseFloat(employee.salary).toLocaleString()}/year
                    </p>
                  </div>

                  <div className="detail-item">
                    <label>Average Monthly Base (Gross)</label>
                    <p>₹{(parseFloat(employee.salary) / 12).toLocaleString(undefined, { maximumFractionDigits: 2 })}/month</p>
                  </div>
                </div>

                <div style={{ padding: '16px', backgroundColor: 'var(--light)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
                  <span style={{ fontWeight: 'bold', display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <CalendarCheck size={16} style={{ color: 'var(--primary)' }} />
                    <span>Onboarding Notice</span>
                  </span>
                  <p style={{ color: 'var(--text-muted)', marginTop: '6px' }}>
                    Salary increments and monthly tax slabs are structured by the Finance Department. 
                    If you detect anomalies in your payslip calculations, contact HR. Check history records in the <strong>Payroll</strong> tab.
                  </p>
                </div>
              </div>
            )}

            {/* Tab 3: Security & Password */}
            {activeTab === 'security' && (
              <form onSubmit={handleChangePassword}>
                {securityError && (
                  <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <ShieldAlert size={14} />
                    <span>{securityError}</span>
                  </div>
                )}
                {securitySuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{securitySuccess}</div>}

                <div className="form-group">
                  <label className="form-label">Current Password *</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="••••••••"
                    value={oldPassword} 
                    onChange={(e) => setOldPassword(e.target.value)} 
                    required
                    disabled={saving}
                  />
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">New Secure Password *</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      placeholder="Minimum 6 characters"
                      value={newPassword} 
                      onChange={(e) => setNewPassword(e.target.value)} 
                      required
                      disabled={saving}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Confirm New Password *</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      placeholder="Confirm password"
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      required
                      disabled={saving}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
