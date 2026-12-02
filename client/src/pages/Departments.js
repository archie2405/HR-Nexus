import API_URL from '../api';
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit, Trash2, ShieldAlert } from 'lucide-react';
import Modal from '../components/Modal';
const Departments = () => {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal controls
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);

  // Form states
  const [name, setName] = useState('');
  const [headId, setHeadId] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isWritable = currentUser && ['Admin', 'HR'].includes(currentUser.role);

  // Fetch departments
  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/departments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setDepartments(result.data);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error connecting to backend.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Fetch employees list for HOD dropdown (Managers or all employees)
  const fetchEmployees = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/employees?limit=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setEmployees(result.data);
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchDepartments();
    fetchEmployees();
  }, [fetchDepartments, fetchEmployees]);

  const resetForm = () => {
    setName('');
    setHeadId('');
    setFormError('');
    setFormSuccess('');
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!name) {
      setFormError('Department name is required.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/departments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, head_id: headId || null })
      });
      const result = await response.json();

      if (result.success) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsAddOpen(false);
          resetForm();
          fetchDepartments();
        }, 1200);
      } else {
        setFormError(result.message);
      }
    } catch (error) {
      setFormError('Failed to save department.');
    }
  };

  const handleEditClick = (dept) => {
    setSelectedDept(dept);
    setName(dept.name);
    setHeadId(dept.head_id || '');
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!name) {
      setFormError('Department name is required.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/departments/${selectedDept.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, head_id: headId || null })
      });
      const result = await response.json();

      if (result.success) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsEditOpen(false);
          resetForm();
          fetchDepartments();
        }, 1200);
      } else {
        setFormError(result.message);
      }
    } catch (error) {
      setFormError('Failed to update department.');
    }
  };

  const handleDeleteClick = async (id, deptName) => {
    if (!window.confirm(`Are you sure you want to delete the ${deptName} department? Associated employees will be unassigned.`)) return;

    try {
      const response = await fetch(`${API_URL}/api/departments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();

      if (result.success) {
        fetchDepartments();
      } else {
        alert(result.message);
      }
    } catch (error) {
      alert('Delete failed.');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Departments Directory</h1>
        {isWritable && (
          <button className="btn btn-primary" onClick={() => { resetForm(); setIsAddOpen(true); }}>
            <Plus size={16} />
            <span>Add Department</span>
          </button>
        )}
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      <div className="table-card">
        <div className="table-responsive">
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>Loading departments...</div>
          ) : (
            <table className="table-nexus">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Department Name</th>
                  <th>Head of Department (HOD)</th>
                  <th>Manager ID</th>
                  <th>Headcount (Active Employees)</th>
                  <th>Creation Date</th>
                  {isWritable && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {departments.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '30px' }}>
                      No departments registered in the portal.
                    </td>
                  </tr>
                ) : (
                  departments.map((dept) => (
                    <tr key={dept.id}>
                      <td><strong>{dept.id}</strong></td>
                      <td><strong>{dept.name}</strong></td>
                      <td>{dept.head_name || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Vacant</span>}</td>
                      <td>{dept.head_id || '-'}</td>
                      <td>
                        <span style={{ 
                          backgroundColor: 'var(--primary-light)', 
                          color: 'var(--primary)', 
                          padding: '4px 10px', 
                          borderRadius: '12px',
                          fontWeight: '600',
                          fontSize: '13px'
                        }}>
                          {dept.employee_count} employees
                        </span>
                      </td>
                      <td>{new Date(dept.created_at).toLocaleDateString()}</td>
                      {isWritable && (
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button 
                              className="btn btn-secondary btn-small"
                              onClick={() => handleEditClick(dept)}
                            >
                              <Edit size={12} />
                              <span>Edit</span>
                            </button>
                            <button 
                              className="btn btn-danger btn-small"
                              onClick={() => handleDeleteClick(dept.id, dept.name)}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 1. Modal: Add Department */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register New Department">
        <form onSubmit={handleAddSubmit}>
          {formError && (
            <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <ShieldAlert size={14} />
              <span>{formError}</span>
            </div>
          )}
          {formSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{formSuccess}</div>}

          <div className="form-group">
            <label className="form-label">Department Name *</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="e.g. Quality Assurance" 
              required 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department Head (HOD)</label>
            <select 
              className="form-select-control" 
              value={headId}
              onChange={(e) => setHeadId(e.target.value)}
            >
              <option value="">Choose Head of Department...</option>
              {employees.map(emp => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.name} ({emp.designation})
                </option>
              ))}
            </select>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
              Only employees with managers roles are typically designated as Head.
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Department</button>
          </div>
        </form>
      </Modal>

      {/* 2. Modal: Edit Department */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Update Department Details">
        <form onSubmit={handleEditSubmit}>
          {formError && (
            <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <ShieldAlert size={14} />
              <span>{formError}</span>
            </div>
          )}
          {formSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{formSuccess}</div>}

          <div className="form-group">
            <label className="form-label">Department Name *</label>
            <input 
              type="text" 
              className="form-input" 
              required 
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department Head (HOD)</label>
            <select 
              className="form-select-control" 
              value={headId}
              onChange={(e) => setHeadId(e.target.value)}
            >
              <option value="">Choose Head of Department...</option>
              {employees.map(emp => (
                <option key={emp.employee_id} value={emp.employee_id}>
                  {emp.name} ({emp.designation})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Update Department</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Departments;
