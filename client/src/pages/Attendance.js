import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Calendar, ShieldAlert, Search, MapPin, ShieldCheck } from 'lucide-react';

const getLocalDate = () => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date()).reduce((result, part) => {
    if (part.type !== 'literal') result[part.type] = part.value;
    return result;
  }, {});
  return `${parts.year}-${parts.month}-${parts.day}`;
};

const readCurrentLocation = () => new Promise((resolve, reject) => {
  if (!window.isSecureContext) {
    reject(new Error('Location verification requires HTTPS or localhost. Open the portal with a secure URL.'));
    return;
  }
  if (!navigator.geolocation) {
    reject(new Error('This browser does not support location verification.'));
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => resolve({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    }),
    error => reject(new Error(
      error.code === error.PERMISSION_DENIED
        ? 'Allow location access in your browser to record attendance.'
        : error.code === error.TIMEOUT
          ? 'Location check timed out. Try again in an open area.'
          : 'Could not verify your location. Check your device settings and try again.'
    )),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
  );
});

const Attendance = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [personalLogs, setPersonalLogs] = useState([]);
  const [globalLogs, setGlobalLogs] = useState([]);
  const [departments, setDepartments] = useState([]);
  
  // User check-in/out states
  const [todayRecord, setTodayRecord] = useState(null);
  const [clockLoading, setClockLoading] = useState(false);
  const [attendanceSecurity, setAttendanceSecurity] = useState(null);
  const [locationStatus, setLocationStatus] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Admin Logs Filters
  const [search, setSearch] = useState('');
  const [filterDate, setFilterDate] = useState(getLocalDate());
  const [filterMonth, setFilterMonth] = useState('');
  const [filterDept, setFilterDept] = useState('');

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isEmployee = currentUser && currentUser.employee_id;
  const isElevated = currentUser && ['Admin', 'HR', 'Manager'].includes(currentUser.role);

  // Digital clock ticks
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch today's check status for personal clocking
  const fetchTodayStatus = useCallback(async () => {
    if (!isEmployee) return;
    try {
      const today = attendanceSecurity?.businessDate || getLocalDate();
      const res = await fetch(`http://localhost:5000/api/attendance/history/${currentUser.employee_id}?month=${today.slice(0, 7)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setPersonalLogs(result.data);
        const todayLog = result.data.find(log => log.date === today);
        setTodayRecord(todayLog || null);
      }
    } catch (err) {
      console.error('Error fetching today status:', err);
    }
  }, [isEmployee, attendanceSecurity?.businessDate, currentUser?.employee_id, token]);

  const fetchAttendanceSecurity = useCallback(async () => {
    if (!isEmployee) return;
    try {
      const res = await fetch('http://localhost:5000/api/attendance/security-config', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) setAttendanceSecurity(result.data);
      else setLocationStatus(result.message || 'Unable to check attendance security. Refresh the page and try again.');
    } catch (err) {
      setLocationStatus('Unable to check attendance security. Refresh the page and try again.');
    }
  }, [isEmployee, token]);

  // Fetch admin logs
  const fetchGlobalLogs = useCallback(async () => {
    if (!isElevated) return;
    try {
      // Prioritize Date, then Month
      let url = `http://localhost:5000/api/attendance/logs?search=${search}&department_id=${filterDept}`;
      if (filterDate) {
        url += `&date=${filterDate}`;
      } else if (filterMonth) {
        url += `&month=${filterMonth}`;
      }
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setGlobalLogs(result.data);
      }
    } catch (err) {
      console.error('Error fetching global logs:', err);
    }
  }, [isElevated, filterDate, filterMonth, filterDept, search, token]);

  // Fetch supporting seeder data
  const fetchSupportingData = useCallback(async () => {
    if (!isElevated) return;
    try {
      // Departments
      const deptRes = await fetch('http://localhost:5000/api/departments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const deptResult = await deptRes.json();
      if (deptResult.success) {
        setDepartments(deptResult.data);
      }
    } catch (err) {
      console.error('Error loading settings seeder list:', err);
    }
  }, [isElevated, token]);

  useEffect(() => {
    fetchTodayStatus();
  }, [fetchTodayStatus]);

  useEffect(() => {
    fetchGlobalLogs();
    fetchSupportingData();
  }, [fetchGlobalLogs, fetchSupportingData]);

  useEffect(() => {
    fetchAttendanceSecurity();
  }, [fetchAttendanceSecurity]);

  useEffect(() => {
    if (attendanceSecurity?.businessDate) {
      setFilterDate(current => current === getLocalDate() ? attendanceSecurity.businessDate : current);
    }
  }, [attendanceSecurity?.businessDate]);

  const getPunchLocation = async () => {
    setLocationStatus('Checking your location…');
    try {
      const location = await readCurrentLocation();
      setLocationStatus('Location acquired. Verifying office boundary…');
      return location;
    } catch (locationError) {
      setLocationStatus(locationError.message);
      throw locationError;
    }
  };

  // Handle Clock In
  const handleClockIn = async () => {
    setError('');
    setSuccess('');
    setClockLoading(true);
    try {
      const location = await getPunchLocation();
      const res = await fetch('http://localhost:5000/api/attendance/clock-in', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ location })
      });
      const result = await res.json();

      if (res.ok) {
        setSuccess(result.message);
        setLocationStatus(`Office location verified${result.data?.verified_distance_m != null ? ` (${result.data.verified_distance_m} m from office)` : ''}.`);
        fetchTodayStatus();
      } else {
        setError(result.message);
        setLocationStatus(result.message);
      }
    } catch (err) {
      setError(err.message || 'Clock-in execution failed.');
    } finally {
      setClockLoading(false);
    }
  };

  // Handle Clock Out
  const handleClockOut = async () => {
    setError('');
    setSuccess('');
    setClockLoading(true);
    try {
      const location = await getPunchLocation();
      const res = await fetch('http://localhost:5000/api/attendance/clock-out', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ location })
      });
      const result = await res.json();

      if (res.ok) {
        setSuccess(result.message);
        setLocationStatus(`Office location verified${result.data?.verified_distance_m != null ? ` (${result.data.verified_distance_m} m from office)` : ''}.`);
        fetchTodayStatus();
      } else {
        setError(result.message);
        setLocationStatus(result.message);
      }
    } catch (err) {
      setError(err.message || 'Clock-out execution failed.');
    } finally {
      setClockLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Attendance Tracking</h1>
      </div>

      <div className={`attendance-main-grid ${isEmployee ? 'has-self-clock' : 'logs-only'}`}>
        {/* Left Side: Self Clock Widget */}
        {isEmployee && (
          <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 'fit-content' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)', marginBottom: '16px' }}>
              <Clock size={20} />
              <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Secure Attendance</h3>
            </div>

            <div className={`attendance-security-notice ${attendanceSecurity?.geofenceConfigured ? 'is-ready' : 'is-pending'}`} role="status">
              {attendanceSecurity?.geofenceConfigured ? <MapPin size={15} /> : <ShieldAlert size={15} />}
              <span>
                {!attendanceSecurity
                  ? 'Checking office location security…'
                  : attendanceSecurity.geofenceConfigured
                    ? `Location is required. Punches are accepted within ${attendanceSecurity.radiusMeters} m of the office.`
                    : 'Attendance is paused until an administrator configures the office location.'}
              </span>
            </div>

            {/* Time Display */}
            <div style={{ fontSize: '32px', fontFamily: 'var(--font-display)', fontWeight: '700', color: 'var(--dark)', marginBottom: '4px' }}>
              {currentTime.toLocaleTimeString([], {
                hour: '2-digit', minute: '2-digit', second: '2-digit',
                timeZone: attendanceSecurity?.businessTimeZone || undefined
              })}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
              {currentTime.toLocaleDateString([], {
                weekday: 'long', month: 'short', day: 'numeric',
                timeZone: attendanceSecurity?.businessTimeZone || undefined
              })}
            </div>

            {error && <div style={{ color: 'red', fontSize: '12px', marginBottom: '12px', textAlign: 'center' }}>{error}</div>}
            {success && <div style={{ color: 'green', fontSize: '12px', marginBottom: '12px', textAlign: 'center' }}>{success}</div>}

            {/* Shift Indicators */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-around', fontSize: '12.5px', marginBottom: '20px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div style={{ textAlign: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Punch In</span>
                <p style={{ fontWeight: '600', color: 'var(--dark)' }}>{todayRecord ? todayRecord.clock_in || '-' : '-'}</p>
              </div>
              <div style={{ borderRight: '1px solid var(--border)' }}></div>
              <div style={{ textAlign: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Punch Out</span>
                <p style={{ fontWeight: '600', color: 'var(--dark)' }}>{todayRecord ? todayRecord.clock_out || '-' : '-'}</p>
              </div>
            </div>

            {/* Interactive button states */}
            {!todayRecord ? (
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '15px' }}
                onClick={handleClockIn}
                disabled={clockLoading || !attendanceSecurity?.geofenceConfigured}
              >
                {clockLoading ? 'Verifying location…' : 'Clock In'}
              </button>
            ) : !todayRecord.clock_out ? (
              <button 
                className="btn btn-danger" 
                style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '15px' }}
                onClick={handleClockOut}
                disabled={clockLoading || !attendanceSecurity?.geofenceConfigured}
              >
                {clockLoading ? 'Verifying location…' : 'Clock Out'}
              </button>
            ) : (
              <button 
                className="btn btn-secondary" 
                style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '15px', cursor: 'not-allowed' }}
                disabled
              >
                Punch Out Completed
              </button>
            )}

            {locationStatus && <div className="attendance-location-status" role="status"><ShieldCheck size={14} />{locationStatus}</div>}

            {todayRecord && (
              <div style={{ marginTop: '16px' }}>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Today Status:</span>
                <span className={`badge ${todayRecord.status === 'Present' ? 'badge-present' : todayRecord.status === 'Late' ? 'badge-late' : 'badge-half-day'}`} style={{ marginLeft: '6px' }}>
                  {todayRecord.status}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Right Side / Main: Attendance logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {isEmployee && (
            <div className="table-card" style={{ margin: 0 }}>
              <div className="table-filters" style={{ padding: '12px 20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Calendar size={16} style={{ color: 'var(--primary)' }} />
                <h3 style={{ fontSize: '14px', fontWeight: '600' }}>Personal Check Logs (Current Month)</h3>
              </div>
              <div className="table-responsive">
                <table className="table-nexus">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Clock In</th>
                      <th>Clock Out</th>
                      <th>Status</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {personalLogs.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>
                          No punches registered in this billing month.
                        </td>
                      </tr>
                    ) : (
                      personalLogs.map((log, idx) => (
                        <tr key={idx}>
                          <td>{log.date}</td>
                          <td>{log.clock_in || '-'}</td>
                          <td>{log.clock_out || '-'}</td>
                          <td>
                            <span className={`badge ${
                              log.status === 'Present' ? 'badge-present' : 
                              log.status === 'Late' ? 'badge-late' : 
                              log.status === 'Half Day' ? 'badge-half-day' : 'badge-absent'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td><span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>{log.notes || '-'}</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Admin Panel: Global Attendance Logs */}
      {isElevated && (
        <div className="table-card">
          <div className="table-filters" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div className="filter-search-wrapper" style={{ width: '220px' }}>
                <input 
                  type="text" 
                  className="filter-search-input" 
                  placeholder="Search staff ID/name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <Search className="filter-search-icon" size={16} />
              </div>

              {/* Toggle Date and Month filters */}
              <input 
                type="date" 
                className="filter-select"
                style={{ padding: '6px 12px' }}
                value={filterDate}
                onChange={(e) => { setFilterDate(e.target.value); setFilterMonth(''); }}
              />
              <input 
                type="month" 
                className="filter-select"
                style={{ padding: '6px 12px' }}
                value={filterMonth}
                onChange={(e) => { setFilterMonth(e.target.value); setFilterDate(''); }}
              />

              <select 
                className="filter-select"
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
              >
                <option value="">All Departments</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Querying {globalLogs.length} logs
            </span>
          </div>

          <div className="table-responsive">
            <table className="table-nexus">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Clock In</th>
                  <th>Clock Out</th>
                  <th>Status</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {globalLogs.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '30px' }}>
                      No attendance checks recorded for this filter setting.
                    </td>
                  </tr>
                ) : (
                  globalLogs.map((log, idx) => (
                    <tr key={idx}>
                      <td><strong>{log.date}</strong></td>
                      <td>{log.employee_id}</td>
                      <td><strong>{log.employee_name}</strong></td>
                      <td>{log.department_name}</td>
                      <td>{log.clock_in || '-'}</td>
                      <td>{log.clock_out || '-'}</td>
                      <td>
                        <span className={`badge ${
                          log.status === 'Present' ? 'badge-present' : 
                          log.status === 'Late' ? 'badge-late' : 
                          log.status === 'Half Day' ? 'badge-half-day' : 'badge-absent'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{log.notes || '-'}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default Attendance;
