import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, ShieldAlert, Plus, Trash2, CalendarDays } from 'lucide-react';

const Settings = () => {
  const [settings, setSettings] = useState(null);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Settings form states
  const [companyName, setCompanyName] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [hoursStart, setHoursStart] = useState('09:00:00');
  const [hoursEnd, setHoursEnd] = useState('18:00:00');
  const [emailSettings, setEmailSettings] = useState('');
  
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');

  // Holiday creation form states
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newType, setNewType] = useState('Holiday');
  const [holidayError, setHolidayError] = useState('');

  const token = localStorage.getItem('token');

  const fetchSettings = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/settings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setSettings(result.data);
        setCompanyName(result.data.company_name);
        setOfficeAddress(result.data.office_address);
        setContactEmail(result.data.contact_email);
        setPhone(result.data.phone);
        setHoursStart(result.data.working_hours_start);
        setHoursEnd(result.data.working_hours_end);
        setEmailSettings(result.data.email_settings || '');
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  const fetchHolidays = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/settings/holidays', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setHolidays(result.data);
      }
    } catch (err) {
      console.error('Error fetching holidays:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchSettings();
      await fetchHolidays();
      setLoading(false);
    };
    init();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSuccess('');
    setError('');
    setSaving(true);

    try {
      const response = await fetch('http://localhost:5000/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          company_name: companyName,
          office_address: officeAddress,
          contact_email: contactEmail,
          phone,
          working_hours_start: hoursStart,
          working_hours_end: hoursEnd,
          email_settings: emailSettings
        })
      });
      const result = await response.json();

      if (response.ok) {
        setSuccess('System configuration parameters saved.');
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Failed to save settings details.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    setHolidayError('');

    if (!newTitle || !newDate) {
      setHolidayError('Title and Date are required.');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/settings/holidays', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: newTitle, date: newDate, type: newType })
      });

      if (response.ok) {
        setNewTitle('');
        setNewDate('');
        setNewType('Holiday');
        fetchHolidays();
      } else {
        const result = await response.json();
        setHolidayError(result.message);
      }
    } catch (err) {
      setHolidayError('Failed to create holiday event.');
    }
  };

  const handleDeleteHoliday = async (id) => {
    if (!window.confirm('Delete this calendar event?')) return;

    try {
      const response = await fetch(`http://localhost:5000/api/settings/holidays/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchHolidays();
      }
    } catch (error) {
      alert('Delete failed.');
    }
  };

  if (loading) {
    return <div style={{ padding: '24px', textAlign: 'center' }}>Loading system settings...</div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Portal Administration Settings</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Left Side: Corporate Details Settings */}
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '20px', display: 'flex', gap: '6px', alignItems: 'center' }}>
            <SettingsIcon size={18} style={{ color: 'var(--primary)' }} />
            <span>Company Parameters</span>
          </h3>

          {error && <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px' }}>{error}</div>}
          {success && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{success}</div>}

          <form onSubmit={handleSaveSettings}>
            <div className="form-group">
              <label className="form-label">Corporate Registered Name *</label>
              <input 
                type="text" 
                className="form-input" 
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Company Address *</label>
              <input 
                type="text" 
                className="form-input" 
                required
                value={officeAddress}
                onChange={(e) => setOfficeAddress(e.target.value)}
                disabled={saving}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Contact Email *</label>
                <input 
                  type="email" 
                  className="form-input" 
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Office Contact Phone *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            <h3 style={{ fontSize: '13.5px', fontWeight: '600', marginTop: '20px', marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
              Working Hours Shift Setup
            </h3>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Shift Punch-In Cutoff Time (Late trigger) *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="09:00:00"
                  required
                  value={hoursStart}
                  onChange={(e) => setHoursStart(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Shift Standard Check-out Time *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="18:00:00"
                  required
                  value={hoursEnd}
                  onChange={(e) => setHoursEnd(e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            <h3 style={{ fontSize: '13.5px', fontWeight: '600', marginTop: '20px', marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '6px' }}>
              Mail Server Credentials
            </h3>

            <div className="form-group">
              <label className="form-label">SMTP / Outgoing Mail Host Settings</label>
              <input 
                type="text" 
                className="form-input" 
                placeholder="smtp.nexuscorp.com"
                value={emailSettings}
                onChange={(e) => setEmailSettings(e.target.value)}
                disabled={saving}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Parameters'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Side: Holiday List Setup */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '16px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <CalendarDays size={18} style={{ color: 'var(--primary)' }} />
              <span>Create Calendar Event</span>
            </h3>

            {holidayError && <div style={{ color: 'red', fontSize: '12px', marginBottom: '12px' }}>{holidayError}</div>}

            <form onSubmit={handleAddHoliday} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label className="form-label">Event Title / Holiday Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Labor Day"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Date *</label>
                <input 
                  type="date" 
                  className="form-input" 
                  required
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Event Category</label>
                <select 
                  className="form-select-control"
                  value={newType}
                  onChange={(e) => setNewType(e.target.value)}
                >
                  <option value="Holiday">National Holiday</option>
                  <option value="Meeting">Corporate Meeting</option>
                  <option value="Other">Other Event</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ gridColumn: 'span 2', justifyContent: 'center' }}>
                <Plus size={14} />
                <span>Add Event</span>
              </button>
            </form>
          </div>

          {/* Holiday List Display */}
          <div className="table-card" style={{ margin: 0 }}>
            <div className="table-filters" style={{ padding: '12px 20px' }}>
              <span style={{ fontWeight: '700', fontSize: '14px' }}>Active Calendar Events ({holidays.length})</span>
            </div>
            <div className="table-responsive" style={{ maxHeight: '280px', overflowY: 'auto' }}>
              <table className="table-nexus">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Event Name</th>
                    <th>Category</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {holidays.length === 0 ? (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', padding: '16px' }}>No calendar entries logged.</td>
                    </tr>
                  ) : (
                    holidays.map(h => (
                      <tr key={h.id}>
                        <td><strong>{h.date}</strong></td>
                        <td>{h.title}</td>
                        <td>
                          <span className={`badge ${h.type === 'Holiday' ? 'badge-pending' : 'badge-active'}`}>
                            {h.type}
                          </span>
                        </td>
                        <td>
                          <button 
                            className="btn btn-danger btn-small"
                            onClick={() => handleDeleteHoliday(h.id)}
                            style={{ padding: '4px' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
