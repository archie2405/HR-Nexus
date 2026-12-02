import API_URL from '../api';
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Eye, 
  Edit, 
  Trash2, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight,
} from 'lucide-react';
import Modal from '../components/Modal';

const Employees = () => {
  const getAvatarUrl = (photo, name) => {
    if (photo && photo !== '/uploads/profiles/default.png' && photo !== '/uploads/profiles/default.jpg' && photo.startsWith('/uploads')) {
      return `${API_URL}${photo}`;
    }
    const empName = name || 'HR';
    const initials = empName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23eff6ff"/><text x="50" y="58" font-family="'Inter', sans-serif" font-size="36" font-weight="600" fill="%231e40af" text-anchor="middle">${initials}</text></svg>`;
  };
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search, filter, pagination states
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('employee_id');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // Modal control states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    employee_id: '',
    name: '',
    email: '',
    phone: '',
    gender: 'Male',
    dob: '',
    address: '',
    department_id: '',
    designation: '',
    joining_date: '',
    salary: '',
    emergency_contact: '',
    status: 'Active',
    role: 'Employee'
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isWritable = currentUser && ['Admin', 'HR'].includes(currentUser.role);

  // Fetch employees
  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const url = `${API_URL}/api/employees?search=${search}&department=${deptFilter}&status=${statusFilter}&sortBy=${sortBy}&sortOrder=${sortOrder}&page=${page}&limit=${limit}`;
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setEmployees(result.data);
        setTotalPages(result.pagination.totalPages);
        setTotalItems(result.pagination.total);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error fetching employees.');
    } finally {
      setLoading(false);
    }
  }, [deptFilter, limit, page, search, sortBy, sortOrder, statusFilter, token]);

  // Fetch departments for dropdown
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
      console.error('Error fetching departments:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setPhotoFile(e.target.files[0]);
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      name: '',
      email: '',
      phone: '',
      gender: 'Male',
      dob: '',
      address: '',
      department_id: '',
      designation: '',
      joining_date: '',
      salary: '',
      emergency_contact: '',
      status: 'Active',
      role: 'Employee'
    });
    setPhotoFile(null);
    setFormError('');
    setFormSuccess('');
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setFormLoading(true);

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    if (photoFile) {
      data.append('photo', photoFile);
    }

    try {
      const response = await fetch(API_URL + '/api/employees', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data
      });
      const result = await response.json();
      
      if (result.success) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsAddOpen(false);
          resetForm();
          fetchEmployees();
        }, 1500);
      } else {
        setFormError(result.message);
      }
    } catch (error) {
      setFormError('Failed to connect to the backend.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditClick = (emp) => {
    setSelectedEmp(emp);
    setFormData({
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      gender: emp.gender,
      dob: emp.dob ? emp.dob.slice(0, 10) : '',
      address: emp.address,
      department_id: emp.department_id || '',
      designation: emp.designation,
      joining_date: emp.joining_date ? emp.joining_date.slice(0, 10) : '',
      salary: emp.salary,
      emergency_contact: emp.emergency_contact,
      status: emp.status,
      role: emp.role || 'Employee'
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    setFormLoading(true);

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    if (photoFile) {
      data.append('photo', photoFile);
    }

    try {
      const response = await fetch(`${API_URL}/api/employees/${selectedEmp.employee_id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data
      });
      const result = await response.json();

      if (result.success) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsEditOpen(false);
          resetForm();
          fetchEmployees();
        }, 1500);
      } else {
        setFormError(result.message);
      }
    } catch (error) {
      setFormError('Failed to connect to the backend.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteClick = async (empId) => {
    if (!window.confirm(`Are you absolutely sure you want to delete employee ${empId}? This will remove all associated user and history data.`)) return;

    try {
      const response = await fetch(`${API_URL}/api/employees/${empId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        fetchEmployees();
      } else {
        alert(result.message);
      }
    } catch (error) {
      alert('Delete failed.');
    }
  };

  const handleViewClick = (emp) => {
    setSelectedEmp(emp);
    setIsViewOpen(true);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Employees Management</h1>
        {isWritable && (
          <button 
            className="btn btn-primary" 
            onClick={() => { resetForm(); setIsAddOpen(true); }}
          >
            <Plus size={16} />
            <span>Add Employee</span>
          </button>
        )}
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      <div className="table-card">
        {/* Table Filters header */}
        <div className="table-filters">
          <div className="filter-search-wrapper">
            <input 
              type="text" 
              className="filter-search-input" 
              placeholder="Search by ID, Name, Title..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
            <Search className="filter-search-icon" size={16} />
          </div>

          <div className="filter-actions">
            <select 
              className="filter-select"
              value={deptFilter}
              onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select 
              className="filter-select"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="table-responsive">
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>Loading employees list...</div>
          ) : (
            <table className="table-nexus">
              <thead>
                <tr>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('employee_id')}>
                    ID <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                  </th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')}>
                    Employee <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                  </th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('joining_date')}>
                    Joining Date <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                  </th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleSort('salary')}>
                    Salary <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                  </th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '30px' }}>
                      No employees match the filter criteria.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => {
                    return (
                      <tr key={emp.employee_id}>
                        <td><strong>{emp.employee_id}</strong></td>
                        <td>
                          <div className="table-emp-profile">
                            <img 
                              src={getAvatarUrl(emp.photo, emp.name)} 
                              alt="Profile" 
                              className="table-emp-img" 
                            />
                            <span className="table-emp-name">{emp.name}</span>
                          </div>
                        </td>
                        <td>{emp.department_name || 'Unassigned'}</td>
                        <td>{emp.designation}</td>
                        <td>{emp.joining_date}</td>
                        <td>₹{parseFloat(emp.salary).toLocaleString()}/yr</td>
                        <td>{emp.role}</td>
                        <td>
                          <span className={`badge ${emp.status === 'Active' ? 'badge-active' : 'badge-inactive'}`}>
                            {emp.status}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button 
                              className="btn btn-secondary btn-small" 
                              onClick={() => handleViewClick(emp)}
                              title="View Profile"
                            >
                              <Eye size={12} />
                            </button>
                            
                            {isWritable && (
                              <>
                                <button 
                                  className="btn btn-secondary btn-small" 
                                  onClick={() => handleEditClick(emp)}
                                  title="Edit"
                                >
                                  <Edit size={12} />
                                </button>
                                <button 
                                  className="btn btn-danger btn-small"
                                  onClick={() => handleDeleteClick(emp.employee_id)}
                                  title="Delete"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination UI */}
        <div className="pagination-wrapper">
          <span>Showing Page {page} of {totalPages} ({totalItems} total employees)</span>
          <div className="pagination-buttons">
            <button 
              className="btn-pagination" 
              disabled={page === 1}
              onClick={() => setPage(prev => prev - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button 
              className="btn-pagination" 
              disabled={page === totalPages}
              onClick={() => setPage(prev => prev + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 1. Modal: View Profile */}
      <Modal isOpen={isViewOpen} onClose={() => setIsViewOpen(false)} title="Employee Detail Profile">
        {selectedEmp && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <img 
                src={getAvatarUrl(selectedEmp.photo, selectedEmp.name)} 
                alt="Profile" 
                style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary-light)' }} 
              />
              <h2 style={{ fontSize: '20px', marginTop: '10px' }}>{selectedEmp.name}</h2>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{selectedEmp.designation}</span>
            </div>

            <div className="details-grid">
              <div className="detail-item">
                <label>Employee ID</label>
                <p>{selectedEmp.employee_id}</p>
              </div>
              <div className="detail-item">
                <label>Email Address</label>
                <p>{selectedEmp.email}</p>
              </div>
              <div className="detail-item">
                <label>Phone Number</label>
                <p>{selectedEmp.phone}</p>
              </div>
              <div className="detail-item">
                <label>Gender</label>
                <p>{selectedEmp.gender}</p>
              </div>
              <div className="detail-item">
                <label>Date of Birth</label>
                <p>{selectedEmp.dob}</p>
              </div>
              <div className="detail-item">
                <label>Department</label>
                <p>{selectedEmp.department_name || 'Unassigned'}</p>
              </div>
              <div className="detail-item">
                <label>Joining Date</label>
                <p>{selectedEmp.joining_date}</p>
              </div>
              <div className="detail-item">
                <label>Base Salary</label>
                <p>₹{parseFloat(selectedEmp.salary).toLocaleString()}/year</p>
              </div>
              <div className="detail-item">
                <label>Emergency Contact</label>
                <p>{selectedEmp.emergency_contact}</p>
              </div>
              <div className="detail-item">
                <label>Login System Role</label>
                <p>{selectedEmp.role || 'No Login Account'}</p>
              </div>
              <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                <label>Permanent Address</label>
                <p>{selectedEmp.address}</p>
              </div>
            </div>
            
            <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setIsViewOpen(false)}>Close</button>
            </div>
          </div>
        )}
      </Modal>

      {/* 2. Modal: Add Employee */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Create New Employee Profile">
        <form onSubmit={handleAddSubmit}>
          {formError && <div style={{ color: 'red', marginBottom: '12px', fontSize: '13px' }}>{formError}</div>}
          {formSuccess && <div style={{ color: 'green', marginBottom: '12px', fontSize: '13px' }}>{formSuccess}</div>}
          
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Employee ID *</label>
              <input 
                type="text" 
                className="form-input" 
                name="employee_id"
                placeholder="e.g. EMP031" 
                required
                value={formData.employee_id}
                onChange={handleInputChange}
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input 
                type="text" 
                className="form-input" 
                name="name"
                placeholder="e.g. John Doe"
                required
                value={formData.name}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input 
                type="email" 
                className="form-input" 
                name="email"
                placeholder="e.g. john@company.com"
                required
                value={formData.email}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input 
                type="text" 
                className="form-input" 
                name="phone"
                placeholder="555-0199"
                required
                value={formData.phone}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gender *</label>
              <select 
                className="form-select-control" 
                name="gender" 
                value={formData.gender}
                onChange={handleInputChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input 
                type="date" 
                className="form-input" 
                name="dob"
                required
                value={formData.dob}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Department *</label>
              <select 
                className="form-select-control" 
                name="department_id"
                required
                value={formData.department_id}
                onChange={handleInputChange}
              >
                <option value="">Choose Department</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Designation *</label>
              <input 
                type="text" 
                className="form-input" 
                name="designation"
                placeholder="Software Engineer"
                required
                value={formData.designation}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Joining Date *</label>
              <input 
                type="date" 
                className="form-input" 
                name="joining_date"
                required
                value={formData.joining_date}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Annual Base Salary (₹) *</label>
              <input 
                type="number" 
                className="form-input" 
                name="salary"
                placeholder="75000"
                required
                value={formData.salary}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Emergency Contact *</label>
              <input 
                type="text" 
                className="form-input" 
                name="emergency_contact"
                placeholder="Name - Phone"
                required
                value={formData.emergency_contact}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">System Login Role *</label>
              <select 
                className="form-select-control" 
                name="role"
                value={formData.role}
                onChange={handleInputChange}
              >
                <option value="Employee">Employee</option>
                <option value="Manager">Manager</option>
                <option value="HR">HR</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Profile Image (optional)</label>
              <input 
                type="file" 
                className="form-input" 
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Employment Status *</label>
              <select 
                className="form-select-control" 
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label className="form-label">Permanent Address *</label>
              <textarea 
                className="form-textarea" 
                name="address"
                placeholder="Complete street address..."
                required
                value={formData.address}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)} disabled={formLoading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Adding...' : 'Save Employee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. Modal: Edit Employee */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Update Employee Profile">
        <form onSubmit={handleEditSubmit}>
          {formError && <div style={{ color: 'red', marginBottom: '12px', fontSize: '13px' }}>{formError}</div>}
          {formSuccess && <div style={{ color: 'green', marginBottom: '12px', fontSize: '13px' }}>{formSuccess}</div>}

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Employee Name *</label>
              <input 
                type="text" 
                className="form-input" 
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input 
                type="email" 
                className="form-input" 
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input 
                type="text" 
                className="form-input" 
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gender *</label>
              <select 
                className="form-select-control" 
                name="gender"
                value={formData.gender}
                onChange={handleInputChange}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input 
                type="date" 
                className="form-input" 
                name="dob"
                value={formData.dob}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Department *</label>
              <select 
                className="form-select-control" 
                name="department_id"
                value={formData.department_id}
                onChange={handleInputChange}
                required
              >
                <option value="">Choose Department</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Designation *</label>
              <input 
                type="text" 
                className="form-input" 
                name="designation"
                value={formData.designation}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Joining Date *</label>
              <input 
                type="date" 
                className="form-input" 
                name="joining_date"
                value={formData.joining_date}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Annual Base Salary (₹) *</label>
              <input 
                type="number" 
                className="form-input" 
                name="salary"
                value={formData.salary}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Emergency Contact *</label>
              <input 
                type="text" 
                className="form-input" 
                name="emergency_contact"
                value={formData.emergency_contact}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Portal Access Role *</label>
              <select 
                className="form-select-control" 
                name="role"
                value={formData.role}
                onChange={handleInputChange}
              >
                <option value="Employee">Employee</option>
                <option value="Manager">Manager</option>
                <option value="HR">HR</option>
                <option value="Admin">Admin</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Replace Profile Image</label>
              <input 
                type="file" 
                className="form-input" 
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Employment Status *</label>
              <select 
                className="form-select-control" 
                name="status"
                value={formData.status}
                onChange={handleInputChange}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label className="form-label">Permanent Address *</label>
              <textarea 
                className="form-textarea" 
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditOpen(false)} disabled={formLoading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Saving...' : 'Update Employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Employees;
