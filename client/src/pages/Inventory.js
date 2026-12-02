import React, { useState, useEffect } from 'react';
import { Plus, Check, Search, Layers, FileText, Calendar, Trash2, Edit } from 'lucide-react';
import Modal from '../components/Modal';

const Inventory = () => {
  const [inventoryList, setInventoryList] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search and filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    product_name: '',
    stock_quantity: '',
    storage_location: '',
    product_price: '',
    invoice_number: '',
    buyer: 'Nexus Corp Ltd',
    seller: '',
    estimated_delivery: '',
    assigned_to: ''
  });
  const [receiptFile, setReceiptFile] = useState(null);
  
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isWritable = currentUser && ['Admin', 'HR', 'Manager'].includes(currentUser.role);
  const isVerifier = currentUser && ['Admin', 'HR'].includes(currentUser.role);

  // Fetch inventory
  const fetchInventory = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/inventory?search=${search}&status=${statusFilter}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setInventoryList(result.data);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error fetching inventory listings.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch employees list for asset assignment dropdown
  const fetchEmployees = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/employees?limit=100', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setEmployees(result.data);
      }
    } catch (err) {
      console.error('Error fetching employees list:', err);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [search, statusFilter]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setReceiptFile(e.target.files[0]);
  };

  const resetForm = () => {
    setFormData({
      product_name: '',
      stock_quantity: '',
      storage_location: '',
      product_price: '',
      invoice_number: '',
      buyer: 'Nexus Corp Ltd',
      seller: '',
      estimated_delivery: '',
      assigned_to: ''
    });
    setReceiptFile(null);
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
    if (receiptFile) {
      data.append('receipt', receiptFile);
    }

    try {
      const response = await fetch('http://localhost:5000/api/inventory', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data
      });
      const result = await response.json();

      if (response.ok) {
        setFormSuccess(result.message);
        setTimeout(() => {
          setIsAddOpen(false);
          resetForm();
          fetchInventory();
        }, 1200);
      } else {
        setFormError(result.message);
      }
    } catch (error) {
      setFormError('Failed to add product.');
    } finally {
      setFormLoading(false);
    }
  };

  // Custom confirmation modals
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    itemId: null,
    actionType: '', // 'verify' or 'delete'
    message: ''
  });
  const [confirmLoading, setConfirmLoading] = useState(false);

  const triggerConfirm = (itemId, actionType) => {
    const message = actionType === 'verify' 
      ? 'Do you want to verify that this item delivery is completed and details are checked?' 
      : 'Delete this product entry and its invoice history permanently?';
    setConfirmModal({
      isOpen: true,
      itemId,
      actionType,
      message
    });
  };

  const handleConfirmSubmit = async () => {
    const { itemId, actionType } = confirmModal;
    setConfirmLoading(true);
    setError('');
    try {
      if (actionType === 'verify') {
        const response = await fetch(`http://localhost:5000/api/inventory/verify/${itemId}`, {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const result = await response.json();
        if (response.ok) {
          setConfirmModal({ isOpen: false, itemId: null, actionType: '', message: '' });
          fetchInventory();
        } else {
          setError(result.message || 'Verification failed.');
        }
      } else if (actionType === 'delete') {
        const response = await fetch(`http://localhost:5000/api/inventory/${itemId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          setConfirmModal({ isOpen: false, itemId: null, actionType: '', message: '' });
          fetchInventory();
        } else {
          const result = await response.json();
          setError(result.message || 'Delete failed.');
        }
      }
    } catch (err) {
      setError(`Action execution failed: ${err.message}`);
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleDownloadReceipt = (filePath) => {
    if (!filePath) {
      alert('No invoice receipt attached to this item.');
      return;
    }
    const downloadUrl = `http://localhost:5000${filePath}`;
    window.open(downloadUrl, '_blank');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Inventory & Procurements</h1>
        {isWritable && (
          <button className="btn btn-primary" onClick={() => { resetForm(); setIsAddOpen(true); }}>
            <Plus size={16} />
            <span>Add Product / Procurement</span>
          </button>
        )}
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      <div className="table-card">
        {/* Search header filters */}
        <div className="table-filters">
          <div className="filter-search-wrapper" style={{ width: '280px' }}>
            <input 
              type="text" 
              className="filter-search-input" 
              placeholder="Search product, invoice, storage..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Search className="filter-search-icon" size={16} />
          </div>

          <div className="filter-actions">
            <select 
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Verification Statuses</option>
              <option value="Pending">Pending Verification</option>
              <option value="Verified">Verified Delivery</option>
            </select>
          </div>
        </div>

        {/* Responsive Inventory table */}
        <div className="table-responsive">
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>Loading inventory log...</div>
          ) : (
            <table className="table-nexus">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Stock Qty</th>
                  <th>Storage Location</th>
                  <th>Unit Price</th>
                  <th>Estimated Delivery</th>
                  <th>Assigned Staff</th>
                  <th>Procurement Invoice</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inventoryList.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '30px' }}>
                      No inventory records compiled.
                    </td>
                  </tr>
                ) : (
                  inventoryList.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Layers size={16} style={{ color: 'var(--primary)' }} />
                          <strong>{item.product_name}</strong>
                        </div>
                      </td>
                      <td>
                        <strong>{item.stock_quantity} units</strong>
                      </td>
                      <td>{item.storage_location}</td>
                      <td>₹{parseFloat(item.product_price).toFixed(2)}</td>
                      <td>{item.estimated_delivery || '-'}</td>
                      <td>
                        {item.assigned_name ? (
                          <span style={{ fontWeight: '500' }}>{item.assigned_name}</span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Unassigned</span>
                        )}
                      </td>
                      <td>
                        {item.invoice_number ? (
                          <button 
                            className="btn btn-secondary btn-small"
                            onClick={() => handleDownloadReceipt(item.bill_receipt)}
                          >
                            <FileText size={12} />
                            <span>{item.invoice_number}</span>
                          </button>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <span className={`badge ${item.status === 'Verified' ? 'badge-verified' : 'badge-pending'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {isVerifier && item.status === 'Pending' && (
                            <button 
                              className="btn btn-success btn-small"
                              onClick={() => triggerConfirm(item.id, 'verify')}
                            >
                              <Check size={12} />
                              <span>Verify</span>
                            </button>
                          )}
                          
                          {isVerifier && (
                            <button 
                              className="btn btn-danger btn-small"
                              onClick={() => triggerConfirm(item.id, 'delete')}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal: Add Inventory */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register Product Procurement">
        <form onSubmit={handleAddSubmit}>
          {formError && <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px' }}>{formError}</div>}
          {formSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{formSuccess}</div>}

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input 
                type="text" 
                className="form-input" 
                name="product_name"
                placeholder="e.g. Dell Monitor 24in"
                required
                value={formData.product_name}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Procured Stock Quantity *</label>
              <input 
                type="number" 
                className="form-input" 
                name="stock_quantity"
                placeholder="10"
                required
                value={formData.stock_quantity}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Storage / Warehouse Location *</label>
              <input 
                type="text" 
                className="form-input" 
                name="storage_location"
                placeholder="Main Storage Room B"
                required
                value={formData.storage_location}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Unit Cost Price (₹) *</label>
              <input 
                type="number" 
                className="form-input" 
                name="product_price"
                placeholder="199.99"
                required
                value={formData.product_price}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Procured Invoice Number</label>
              <input 
                type="text" 
                className="form-input" 
                name="invoice_number"
                placeholder="INV-2026-99"
                value={formData.invoice_number}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Seller / Vendor</label>
              <input 
                type="text" 
                className="form-input" 
                name="seller"
                placeholder="Global Office Dist Ltd"
                value={formData.seller}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Estimated Delivery Date</label>
              <input 
                type="date" 
                className="form-input" 
                name="estimated_delivery"
                value={formData.estimated_delivery}
                onChange={handleInputChange}
                disabled={formLoading}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Assign To Employee</label>
              <select 
                className="form-select-control"
                name="assigned_to"
                value={formData.assigned_to}
                onChange={handleInputChange}
                disabled={formLoading}
              >
                <option value="">Leave Unassigned...</option>
                {employees.map(emp => (
                  <option key={emp.employee_id} value={emp.employee_id}>
                    {emp.employee_id} - {emp.name} ({emp.designation})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Attach Bill / Receipt Document (PDF/Image)</label>
            <input 
              type="file" 
              className="form-input" 
              accept=".pdf,image/*"
              onChange={handleFileChange}
              disabled={formLoading}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)} disabled={formLoading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>
              {formLoading ? 'Submitting...' : 'Register Procurement'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Custom Confirmation Modal */}
      <Modal 
        isOpen={confirmModal.isOpen} 
        onClose={() => setConfirmModal({ isOpen: false, itemId: null, actionType: '', message: '' })} 
        title={confirmModal.actionType === 'verify' ? 'Confirm Delivery Verification' : 'Confirm Deletion'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ fontSize: '14px', color: 'var(--text-main)' }}>{confirmModal.message}</p>
          {error && <div style={{ color: 'red', fontSize: '13px' }}>{error}</div>}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setConfirmModal({ isOpen: false, itemId: null, actionType: '', message: '' })}
              disabled={confirmLoading}
            >
              Cancel
            </button>
            <button 
              className={confirmModal.actionType === 'verify' ? 'btn btn-success' : 'btn btn-danger'}
              onClick={handleConfirmSubmit}
              disabled={confirmLoading}
            >
              {confirmLoading ? 'Processing...' : confirmModal.actionType === 'verify' ? 'Verify' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Inventory;
