import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, ShieldAlert, FileText, Printer, ArrowLeft } from 'lucide-react';
import Modal from '../components/Modal';

const getCurrentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const Payroll = () => {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering states
  const [search, setSearch] = useState('');
  const [filterMonth, setFilterMonth] = useState(getCurrentMonth());
  const [filterDept, setFilterDept] = useState('');

  // Payslip display state
  const [selectedPayslip, setSelectedPayslip] = useState(null);

  // Generate Payroll modal
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [payrollForm, setPayrollForm] = useState({
    employee_id: '',
    month: getCurrentMonth(),
    bonus: '0',
    allowances: '0',
    deductions: '0'
  });
  const [formSuccess, setFormSuccess] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isHRAdmin = currentUser && ['Admin', 'HR'].includes(currentUser.role);

  const fetchPayroll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const url = `http://localhost:5000/api/payroll/history?month=${filterMonth}&department_id=${filterDept}&search=${search}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setRecords(result.data);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error fetching payroll history.');
    } finally {
      setLoading(false);
    }
  }, [filterMonth, filterDept, search, token]);

  const fetchSupportingData = useCallback(async () => {
    if (!isHRAdmin) return;
    try {
      const empRes = await fetch('http://localhost:5000/api/employees?limit=100', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const empResult = await empRes.json();
      if (empResult.success) {
        setEmployees(empResult.data);
      }

      const deptRes = await fetch('http://localhost:5000/api/departments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const deptResult = await deptRes.json();
      if (deptResult.success) {
        setDepartments(deptResult.data);
      }
    } catch (err) {
      console.error('Error fetching supporting list:', err);
    }
  }, [isHRAdmin, token]);

  useEffect(() => {
    fetchPayroll();
  }, [fetchPayroll]);

  useEffect(() => {
    fetchSupportingData();
  }, [fetchSupportingData]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setPayrollForm(prev => ({ ...prev, [name]: value }));
  };

  const handleGenerateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setFormLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/payroll/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payrollForm)
      });
      const result = await res.json();

      if (res.ok) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsGenerateOpen(false);
          setPayrollForm({
            employee_id: '',
            month: '2026-07',
            bonus: '0',
            allowances: '0',
            deductions: '0'
          });
          setFormSuccess('');
          fetchPayroll();
        }, 1200);
      } else {
        setFormError(result.message);
      }
    } catch (error) {
      setFormError('Failed to run payroll calculations.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleFetchPayslip = async (recordId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/payroll/payslip/${recordId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setSelectedPayslip(result.data);
      } else {
        alert(result.message);
      }
    } catch (err) {
      alert('Error fetching payslip details.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // If in printable details screen, render the payslip document layout
  if (selectedPayslip) {
    const p = selectedPayslip;
    const base = parseFloat(p.base_salary);
    const allowances = parseFloat(p.allowances);
    const bonus = parseFloat(p.bonus);
    const deductions = parseFloat(p.deductions);
    const tax = parseFloat(p.tax);
    const net = parseFloat(p.net_salary);

    return (
      <div className="page-container">
        <div className="page-header" style={{ marginBottom: '16px' }}>
          <button className="btn btn-secondary" onClick={() => setSelectedPayslip(null)}>
            <ArrowLeft size={16} />
            <span>Back to History</span>
          </button>
          
          <button className="btn btn-primary" onClick={handlePrint}>
            <Printer size={16} />
            <span>Print / Save PDF</span>
          </button>
        </div>

        {/* Printable slip frame */}
        <div className="payslip-pdf-container">
          <div className="payslip-header">
            <div>
              <h1 style={{ fontSize: '22px', fontWeight: '700', color: 'var(--primary)' }}>NEXUS CORP LTD</h1>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>101, Tech Park, Silicon Boulevard, Sector 62</p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Phone: +1-555-0199 | hr@nexuscorp.com</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '600' }}>SALARY PAYSLIP</h2>
              <span className="badge badge-paid">PAID TRANSACTION</span>
              <p style={{ fontSize: '13px', marginTop: '8px', fontWeight: '500' }}>Month: {p.month}</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
            <div>
              <h3 className="payslip-section-title">Employee Details</h3>
              <table style={{ fontSize: '13px', borderCollapse: 'collapse', width: '100%' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Employee ID:</td>
                    <td style={{ padding: '4px 0', fontWeight: '600' }}>{p.employee_id}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Employee Name:</td>
                    <td style={{ padding: '4px 0', fontWeight: '600' }}>{p.employee_name}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Designation:</td>
                    <td style={{ padding: '4px 0' }}>{p.designation}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Department:</td>
                    <td style={{ padding: '4px 0' }}>{p.department_name}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="payslip-section-title">Payment Overview</h3>
              <table style={{ fontSize: '13px', borderCollapse: 'collapse', width: '100%' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Joining Date:</td>
                    <td style={{ padding: '4px 0' }}>{p.joining_date}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Payment Mode:</td>
                    <td style={{ padding: '4px 0', fontWeight: '500' }}>Direct Corporate Deposit</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Email Address:</td>
                    <td style={{ padding: '4px 0' }}>{p.email}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Payment Date:</td>
                    <td style={{ padding: '4px 0' }}>{p.created_at ? p.created_at.slice(0, 10) : '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', borderTop: '1px dashed var(--border)', paddingTop: '20px', marginBottom: '30px' }}>
            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--success)', borderBottom: '1px solid var(--border)', paddingBottom: '6px', marginBottom: '10px' }}>Earnings</h4>
              <table style={{ width: '100%', fontSize: '13px' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px 0' }}>Basic Salary (Monthly)</td>
                    <td style={{ textAlign: 'right', fontWeight: '500' }}>₹{base.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 0' }}>Allowances</td>
                    <td style={{ textAlign: 'right', fontWeight: '500' }}>₹{allowances.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 0' }}>Bonus / Incentives</td>
                    <td style={{ textAlign: 'right', fontWeight: '500' }}>₹{bonus.toFixed(2)}</td>
                  </tr>
                  <tr style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 0', fontWeight: '600' }}>Gross Earnings</td>
                    <td style={{ textAlign: 'right', fontWeight: '600', color: 'var(--success)' }}>₹{(base + allowances + bonus).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h4 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--danger)', borderBottom: '1px solid var(--border)', paddingBottom: '6px', marginBottom: '10px' }}>Deductions & Taxes</h4>
              <table style={{ width: '100%', fontSize: '13px' }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px 0' }}>System Deductions</td>
                    <td style={{ textAlign: 'right', fontWeight: '500' }}>₹{deductions.toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 0' }}>Income Tax (12%)</td>
                    <td style={{ textAlign: 'right', fontWeight: '500' }}>₹{tax.toFixed(2)}</td>
                  </tr>
                  <tr style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 0', fontWeight: '600' }}>Total Deductions</td>
                    <td style={{ textAlign: 'right', fontWeight: '600', color: 'var(--danger)' }}>₹{(deductions + tax).toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--light)', padding: '16px 24px', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '15px', fontWeight: '700', color: 'var(--dark)' }}>NET TAKE-HOME SALARY:</span>
            <span style={{ fontSize: '22px', fontWeight: '800', color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
              ₹{net.toFixed(2)}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '60px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <div style={{ textAlign: 'center', borderTop: '1px solid #cbd5e1', width: '200px', paddingTop: '8px' }}>
              Employee's Signature
            </div>
            <div style={{ textAlign: 'center', borderTop: '1px solid #cbd5e1', width: '200px', paddingTop: '8px' }}>
              HR Manager Seal
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Salary & Payroll Management</h1>
        {isHRAdmin && (
          <button className="btn btn-primary" onClick={() => setIsGenerateOpen(true)}>
            <Plus size={16} />
            <span>Generate Monthly Salary</span>
          </button>
        )}
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      <div className="table-card">
        {/* Filter header for HRs */}
        {isHRAdmin && (
          <div className="table-filters">
            <div className="filter-search-wrapper" style={{ width: '260px' }}>
              <input 
                type="text" 
                className="filter-search-input" 
                placeholder="Search staff ID/name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Search className="filter-search-icon" size={16} />
            </div>

            <div className="filter-actions">
              <input 
                type="month" 
                className="filter-select"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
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
          </div>
        )}

        <div className="table-responsive">
          <table className="table-nexus">
            <thead>
              <tr>
                <th>Month</th>
                <th>Employee ID</th>
                <th>Name</th>
                {isHRAdmin && <th>Department</th>}
                <th>Basic Salary</th>
                <th>Allowances / Bonus</th>
                <th>Deductions / Tax</th>
                <th>Net Paid</th>
                <th>Status</th>
                <th>Invoice</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isHRAdmin ? 10 : 9} style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Loading payroll records…
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={isHRAdmin ? 10 : 9} style={{ textAlign: 'center', padding: '30px' }}>
                    No payroll summaries found for the selected query.
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id}>
                    <td><strong>{rec.month}</strong></td>
                    <td>{rec.employee_id}</td>
                    <td><strong>{rec.employee_name}</strong></td>
                    {isHRAdmin && <td>{rec.department_name}</td>}
                    <td>₹{parseFloat(rec.base_salary).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td>
                      <span style={{ display: 'block', fontSize: '13px' }}>Allow: ₹{parseFloat(rec.allowances).toFixed(2)}</span>
                      <span style={{ display: 'block', fontSize: '13px', color: 'var(--success)' }}>Bonus: ₹{parseFloat(rec.bonus).toFixed(2)}</span>
                    </td>
                    <td>
                      <span style={{ display: 'block', fontSize: '13px' }}>Ded: ₹{parseFloat(rec.deductions).toFixed(2)}</span>
                      <span style={{ display: 'block', fontSize: '13px', color: 'var(--danger)' }}>Tax: ₹{parseFloat(rec.tax).toFixed(2)}</span>
                    </td>
                    <td><strong>₹{parseFloat(rec.net_salary).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                    <td>
                      <span className="badge badge-paid">{rec.status}</span>
                    </td>
                    <td>
                      <button 
                        className="btn btn-secondary btn-small"
                        onClick={() => handleFetchPayslip(rec.id)}
                      >
                        <FileText size={12} />
                        <span>Payslip</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Generate Payroll */}
      <Modal isOpen={isGenerateOpen} onClose={() => setIsGenerateOpen(false)} title="Calculate & Generate Monthly Payroll">
        <form onSubmit={handleGenerateSubmit}>
          {formError && (
            <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <ShieldAlert size={14} />
              <span>{formError}</span>
            </div>
          )}
          {formSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{formSuccess}</div>}

          <div className="form-group">
            <label className="form-label">Choose Employee *</label>
            <select 
              className="form-select-control"
              name="employee_id"
              required
              value={payrollForm.employee_id}
              onChange={handleFormChange}
            >
              <option value="">Choose Employee...</option>
              {employees.map(emp => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.employee_id} - {emp.name} (₹{parseFloat(emp.salary).toLocaleString()}/yr)
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Salary Month *</label>
              <input 
                type="month" 
                className="form-input" 
                name="month"
                required
                value={payrollForm.month}
                onChange={handleFormChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Bonus (₹)</label>
              <input 
                type="number" 
                className="form-input" 
                name="bonus"
                value={payrollForm.bonus}
                onChange={handleFormChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Allowances (₹)</label>
              <input 
                type="number" 
                className="form-input" 
                name="allowances"
                value={payrollForm.allowances}
                onChange={handleFormChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Deductions (₹)</label>
              <input 
                type="number" 
                className="form-input" 
                name="deductions"
                value={payrollForm.deductions}
                onChange={handleFormChange}
              />
            </div>
          </div>

          <div style={{ backgroundColor: 'var(--light)', padding: '12px', borderRadius: 'var(--radius-sm)', fontSize: '12.5px', marginBottom: '16px' }}>
            <span style={{ fontWeight: '600' }}>Automated Tax Rule:</span>
            <p style={{ color: 'var(--text-muted)' }}>
              12% Income Tax is automatically calculated and deducted from the gross earnings (Base Salary + Allowances + Bonus).
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsGenerateOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Calculating...' : 'Calculate and Pay'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Payroll;
