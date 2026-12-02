import React, { useState, useEffect } from 'react';
import { Plus, Check, X, ShieldAlert, Calendar } from 'lucide-react';
import Modal from '../components/Modal';

const Leaves = () => {
  const [personalHistory, setPersonalHistory] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [allHistory, setAllHistory] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal controls
  const [isApplyOpen, setIsApplyOpen] = useState(false);

  // Form states
  const [leaveType, setLeaveType] = useState('Casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isEmployee = currentUser && currentUser.employee_id;
  const isElevated = currentUser && ['Admin', 'HR', 'Manager'].includes(currentUser.role);

  // Fetch leave logs
  const fetchLeaves = async () => {
    setLoading(true);
    try {
      // 1. Fetch personal leaves if registered employee
      if (isEmployee) {
        const personalRes = await fetch(`http://localhost:5000/api/leaves/employee/${currentUser.employee_id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const personalResult = await personalRes.json();
        if (personalResult.success) {
          setPersonalHistory(personalResult.data);
        }
      }

      // 2. Fetch all leave requests if HR/Manager/Admin
      if (isElevated) {
        const requestsRes = await fetch('http://localhost:5000/api/leaves/requests', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const requestsResult = await requestsRes.json();
        if (requestsResult.success) {
          // split pending and history
          const pending = requestsResult.data.filter(item => item.status === 'Pending');
          const processed = requestsResult.data.filter(item => item.status !== 'Pending');
          setPendingRequests(pending);
          setAllHistory(processed);
        }
      }
    } catch (err) {
      setError('Error fetching leave details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const resetForm = () => {
    setLeaveType('Casual');
    setStartDate('');
    setEndDate('');
    setReason('');
    setFormError('');
    setFormSuccess('');
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!startDate || !endDate || !reason) {
      setFormError('Please fill in all fields.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setFormError('Start date cannot be after end date.');
      return;
    }

    setFormLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/leaves/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          leave_type: leaveType,
          start_date: startDate,
          end_date: endDate,
          reason
        })
      });
      const result = await response.json();

      if (response.ok) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsApplyOpen(false);
          resetForm();
          fetchLeaves();
        }, 1200);
      } else {
        setFormError(result.message);
      }
    } catch (err) {
      setFormError('Failed to apply for leave.');
    } finally {
      setFormLoading(false);
    }
  };

  // Custom confirmation modal states
  const [decisionModal, setDecisionModal] = useState({
    isOpen: false,
    id: null,
    status: '',
    reasonText: ''
  });
  const [decisionLoading, setDecisionLoading] = useState(false);

  const handleDecisionOpen = (id, status) => {
    setDecisionModal({
      isOpen: true,
      id,
      status,
      reasonText: `Are you sure you want to mark this leave request as ${status.toLowerCase()}?`
    });
  };

  const handleDecisionSubmit = async () => {
    const { id, status } = decisionModal;
    setDecisionLoading(true);
    setError('');
    try {
      const response = await fetch(`http://localhost:5000/api/leaves/action/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const result = await response.json();

      if (response.ok) {
        setDecisionModal({ isOpen: false, id: null, status: '', reasonText: '' });
        fetchLeaves();
      } else {
        setError(result.message || 'Failed to update leave status.');
      }
    } catch (err) {
      setError('Action execution failed.');
    } finally {
      setDecisionLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Leaves & Time Off</h1>
        {isEmployee && (
          <button className="btn btn-primary" onClick={() => { resetForm(); setIsApplyOpen(true); }}>
            <Plus size={16} />
            <span>Apply For Leave</span>
          </button>
        )}
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      {/* 1. Elevate Manager/HR approval section */}
      {isElevated && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '24px' }}>
          {/* Pending requests */}
          <div className="table-card" style={{ border: '2px solid var(--primary-light)', margin: 0 }}>
            <div className="table-filters" style={{ padding: '12px 20px', backgroundColor: 'var(--primary-light)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary)' }}>
                Pending Approval Requests ({pendingRequests.length})
              </h3>
            </div>
            <div className="table-responsive">
              <table className="table-nexus">
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Leave Type</th>
                    <th>Duration</th>
                    <th>Reason</th>
                    <th>Requested On</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingRequests.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                        All caught up! No pending leave requests to review.
                      </td>
                    </tr>
                  ) : (
                    pendingRequests.map((req) => (
                      <tr key={req.id}>
                        <td>{req.employee_id}</td>
                        <td><strong>{req.employee_name}</strong></td>
                        <td>{req.department_name}</td>
                        <td>
                          <span style={{ fontWeight: '600', color: 'var(--primary)' }}>{req.leave_type}</span>
                        </td>
                        <td>
                          <span style={{ display: 'block', fontSize: '13px' }}><strong>Start:</strong> {req.start_date}</span>
                          <span style={{ display: 'block', fontSize: '13px' }}><strong>End:</strong> {req.end_date}</span>
                        </td>
                        <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'normal' }}>
                          {req.reason}
                        </td>
                        <td>{new Date(req.created_at).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button 
                              className="btn btn-success btn-small"
                              onClick={() => handleDecisionOpen(req.id, 'Approved')}
                            >
                              <Check size={12} />
                              <span>Approve</span>
                            </button>
                            <button 
                              className="btn btn-danger btn-small"
                              onClick={() => handleDecisionOpen(req.id, 'Rejected')}
                            >
                              <X size={12} />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. Standard Personal History / All processed history grids */}
      <div style={{ display: 'grid', gridTemplateColumns: isElevated && isEmployee ? '1fr 1fr' : '1fr', gap: '24px' }}>
        {/* Personal Leave History */}
        {isEmployee && (
          <div className="table-card" style={{ margin: 0 }}>
            <div className="table-filters" style={{ padding: '12px 20px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <Calendar size={16} style={{ color: 'var(--primary)' }} />
              <h3 style={{ fontSize: '14px', fontWeight: '600' }}>My Leaves History</h3>
            </div>
            <div className="table-responsive">
              <table className="table-nexus">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Reason</th>
                    <th>Approver / Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {personalHistory.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>
                        You haven't requested any leaves yet.
                      </td>
                    </tr>
                  ) : (
                    personalHistory.map((lh) => (
                      <tr key={lh.id}>
                        <td><strong>{lh.leave_type}</strong></td>
                        <td>
                          <span style={{ display: 'block', fontSize: '12.5px' }}>{lh.start_date} to</span>
                          <span style={{ display: 'block', fontSize: '12.5px' }}>{lh.end_date}</span>
                        </td>
                        <td>
                          <span className={`badge ${
                            lh.status === 'Approved' ? 'badge-approved' : 
                            lh.status === 'Rejected' ? 'badge-rejected' : 'badge-pending'
                          }`}>
                            {lh.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '13px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{lh.reason}</td>
                        <td>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {lh.status === 'Approved' ? `Approved by: ${lh.approved_by_name || 'HR'}` : 
                             lh.status === 'Rejected' ? `Rejected by: ${lh.approved_by_name || 'HR'}` : 
                             'Awaiting review'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Global Processed History (Admin/HR view) */}
        {isElevated && (
          <div className="table-card" style={{ margin: 0 }}>
            <div className="table-filters" style={{ padding: '12px 20px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600' }}>Processed Leaves Records</h3>
            </div>
            <div className="table-responsive">
              <table className="table-nexus">
                <thead>
                  <tr>
                    <th>Staff Name</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Approver</th>
                  </tr>
                </thead>
                <tbody>
                  {allHistory.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '20px' }}>
                        No processed logs.
                      </td>
                    </tr>
                  ) : (
                    allHistory.map((lh) => (
                      <tr key={lh.id}>
                        <td><strong>{lh.employee_name}</strong></td>
                        <td>{lh.leave_type}</td>
                        <td>
                          <span style={{ display: 'block', fontSize: '12px' }}>{lh.start_date} to</span>
                          <span style={{ display: 'block', fontSize: '12px' }}>{lh.end_date}</span>
                        </td>
                        <td>
                          <span className={`badge ${lh.status === 'Approved' ? 'badge-approved' : 'badge-rejected'}`}>
                            {lh.status}
                          </span>
                        </td>
                        <td><span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>By: {lh.approved_by_name || 'HR'}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Apply for leave */}
      <Modal isOpen={isApplyOpen} onClose={() => setIsApplyOpen(false)} title="Submit Leave Request">
        <form onSubmit={handleApplySubmit}>
          {formError && (
            <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <ShieldAlert size={14} />
              <span>{formError}</span>
            </div>
          )}
          {formSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{formSuccess}</div>}

          <div className="form-group">
            <label className="form-label">Leave Type *</label>
            <select 
              className="form-select-control"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
            >
              <option value="Casual">Casual Leave</option>
              <option value="Sick">Sick Leave</option>
              <option value="Paid">Earned / Paid Leave</option>
              <option value="Unpaid">Loss of Pay / Unpaid</option>
            </select>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input 
                type="date" 
                className="form-input" 
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={formLoading}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date *</label>
              <input 
                type="date" 
                className="form-input" 
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={formLoading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Reason / Justification *</label>
            <textarea 
              className="form-textarea" 
              placeholder="Provide context for leave approval..."
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={formLoading}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsApplyOpen(false)} disabled={formLoading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Custom Leave Decision Confirmation Modal */}
      <Modal 
        isOpen={decisionModal.isOpen} 
        onClose={() => setDecisionModal({ isOpen: false, id: null, status: '', reasonText: '' })} 
        title="Confirm Decision"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-main)' }}>{decisionModal.reasonText}</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setDecisionModal({ isOpen: false, id: null, status: '', reasonText: '' })}
              disabled={decisionLoading}
            >
              Cancel
            </button>
            <button 
              className={decisionModal.status === 'Approved' ? 'btn btn-success' : 'btn btn-danger'}
              onClick={handleDecisionSubmit}
              disabled={decisionLoading}
            >
              {decisionLoading ? 'Processing...' : decisionModal.status}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Leaves;
