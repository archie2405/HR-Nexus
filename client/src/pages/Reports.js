import API_URL from '../api';
import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Printer, Download, ShieldAlert, BarChart } from 'lucide-react';

const Reports = () => {
  const [reportType, setReportType] = useState('Employee');
  const [month, setMonth] = useState('2026-06');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');

  const [reportLogs, setReportLogs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [reportData, setReportData] = useState([]);
  const [reportTitle, setReportTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const token = localStorage.getItem('token');

  // Fetch departments for query filters
  const fetchDepartments = useCallback(async () => {
    try {
      const response = await fetch(API_URL + '/api/departments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setDepartments(result.data);
      }
    } catch (err) {
      console.error('Error fetching departments list:', err);
    }
  }, [token]);

  // Fetch report logs history
  const fetchReportLogs = useCallback(async () => {
    try {
      const response = await fetch(API_URL + '/api/reports/logs', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setReportLogs(result.data);
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchDepartments();
    fetchReportLogs();
  }, [fetchDepartments, fetchReportLogs]);

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let url = `${API_URL}/api/reports/generate?type=${reportType}&month=${month}&department_id=${departmentId}&status=${status}`;
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();

      if (response.ok) {
        setReportData(result.data);
        setReportTitle(result.reportName);
        fetchReportLogs();
      } else {
        setError(result.message);
      }
    } catch (error) {
      setError('Connection failed. Server error.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Convert JSON to CSV for Excel downloads
  const handleExportCSV = () => {
    if (reportData.length === 0) {
      alert('Please compile report data first.');
      return;
    }

    const headers = Object.keys(reportData[0]);
    const csvRows = [];
    csvRows.push(headers.join(','));

    for (const row of reportData) {
      const values = headers.map(header => {
        const val = row[header];
        // Escape quotes
        const escaped = ('' + (val !== null ? val : '')).replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportTitle.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Executive Reports & Audits</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px' }}>
        {/* Left Side: Filter Form & Logs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '600', marginBottom: '16px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <BarChart size={18} style={{ color: 'var(--primary)' }} />
              <span>Compile Report Sheet</span>
            </h3>

            <form onSubmit={handleGenerateReport}>
              <div className="form-group">
                <label className="form-label">Report Category *</label>
                <select 
                  className="form-select-control"
                  value={reportType}
                  onChange={(e) => { setReportType(e.target.value); setReportData([]); }}
                >
                  <option value="Employee">Employee Details</option>
                  <option value="Attendance">Attendance Logs</option>
                  <option value="Leave">Leaves Summary</option>
                  <option value="Payroll">Payroll Summary</option>
                  <option value="Inventory">Inventory Assets</option>
                </select>
              </div>

              {/* Show month only for time-series reports */}
              {['Attendance', 'Leave', 'Payroll'].includes(reportType) && (
                <div className="form-group">
                  <label className="form-label">Salary / Log Month</label>
                  <input 
                    type="month" 
                    className="form-input" 
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                  />
                </div>
              )}

              {/* Show department filter for relevant reports */}
              {['Employee', 'Attendance', 'Leave', 'Payroll'].includes(reportType) && (
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select 
                    className="form-select-control"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                  >
                    <option value="">All Departments</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Status filter */}
              {['Employee', 'Leave', 'Inventory'].includes(reportType) && (
                <div className="form-group">
                  <label className="form-label">Status Filter</label>
                  <select 
                    className="form-select-control"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    {reportType === 'Employee' && (
                      <>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </>
                    )}
                    {reportType === 'Leave' && (
                      <>
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                      </>
                    )}
                    {reportType === 'Inventory' && (
                      <>
                        <option value="Pending">Pending Verification</option>
                        <option value="Verified">Verified Delivery</option>
                      </>
                    )}
                  </select>
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }} disabled={loading}>
                {loading ? 'Compiling...' : 'Run Query'}
              </button>
            </form>
          </div>

          {/* Audit Trail Logs */}
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '12px' }}>Audit Trail History</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
              {reportLogs.length === 0 ? (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No reports compiled in database log.</span>
              ) : (
                reportLogs.map(log => (
                  <div key={log.id} style={{ padding: '8px', borderBottom: '1px solid var(--border)', fontSize: '11px' }}>
                    <span style={{ fontWeight: '600', display: 'block' }}>{log.report_name}</span>
                    <span style={{ color: 'var(--text-muted)' }}>By: {log.generated_by} | {new Date(log.created_at).toLocaleDateString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Data view panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', display: 'flex', gap: '8px', alignItems: 'center', padding: '16px' }}>
              <ShieldAlert style={{ color: 'var(--danger)' }} />
              <span style={{ color: 'var(--danger)', fontWeight: '500' }}>{error}</span>
            </div>
          )}

          {reportData.length > 0 ? (
            <div className="table-card" style={{ margin: 0 }}>
              <div className="table-filters" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: '700', fontSize: '15px' }}>{reportTitle} ({reportData.length} records)</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button className="btn btn-secondary btn-small" onClick={handlePrint}>
                    <Printer size={12} />
                    <span>Print PDF</span>
                  </button>
                  <button className="btn btn-primary btn-small" onClick={handleExportCSV}>
                    <Download size={12} />
                    <span>Export Excel</span>
                  </button>
                </div>
              </div>

              <div className="table-responsive" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
                <table className="table-nexus">
                  <thead>
                    <tr>
                      {Object.keys(reportData[0]).map((key, idx) => (
                        <th key={idx} style={{ textTransform: 'capitalize' }}>
                          {key.replace(/_/g, ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {Object.values(row).map((val, cIdx) => (
                          <td key={cIdx}>
                            {val !== null ? (
                              typeof val === 'number' && val > 1000 ? (
                                `₹${parseFloat(val).toLocaleString()}`
                              ) : (
                                '' + val
                              )
                            ) : (
                              '-'
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="card" style={{ padding: '80px 40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <FileText size={48} style={{ margin: '0 auto 16px', color: '#cbd5e1' }} />
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--dark)' }}>No Report Data Loaded</h3>
              <p style={{ fontSize: '13px', marginTop: '4px' }}>
                Select a report category, adjust filters, and click <strong>Run Query</strong> to audit details.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Reports;
