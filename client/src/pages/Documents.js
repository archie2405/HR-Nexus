import API_URL from '../api';
import React, { useState, useEffect, useCallback } from 'react';
import { Upload, Download, Trash2, Search, FileText, ShieldAlert } from 'lucide-react';
import Modal from '../components/Modal';

const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form states
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState('');
  const [docType, setDocType] = useState('Resume');
  const [docFile, setDocFile] = useState(null);
  
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [uploadLoading, setUploadLoading] = useState(false);

  // Administrative Filters
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');

  const token = localStorage.getItem('token');
  const userString = localStorage.getItem('user');
  const currentUser = userString ? JSON.parse(userString) : null;
  const isEmployee = currentUser && currentUser.employee_id;
  const isElevated = currentUser && ['Admin', 'HR', 'Manager'].includes(currentUser.role);

  // Fetch documents list
  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      let url = API_URL + '/api/documents?';
      if (filterType) url += `type=${filterType}&`;
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        // filter by search if elevated
        if (isElevated && search) {
          const filtered = result.data.filter(doc => 
            doc.employee_name.toLowerCase().includes(search.toLowerCase()) ||
            doc.employee_id.toLowerCase().includes(search.toLowerCase()) ||
            doc.name.toLowerCase().includes(search.toLowerCase())
          );
          setDocuments(filtered);
        } else {
          setDocuments(result.data);
        }
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error fetching documents list.');
    } finally {
      setLoading(false);
    }
  }, [filterType, isElevated, search, token]);

  // Fetch employees list for HR upload dropdown
  const fetchEmployees = useCallback(async () => {
    if (!isElevated) return;
    try {
      const response = await fetch(API_URL + '/api/employees?limit=100', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();
      if (result.success) {
        setEmployees(result.data);
      }
    } catch (err) {
      console.error('Error fetching employees list:', err);
    }
  }, [isElevated, token]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');
    setUploadSuccess('');

    if (!docFile) {
      setUploadError('Please select a file to upload.');
      return;
    }

    setUploadLoading(true);
    const data = new FormData();
    data.append('type', docType);
    data.append('document', docFile);
    if (!isEmployee) {
      data.append('employee_id', employeeId);
    }

    try {
      const response = await fetch(API_URL + '/api/documents/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: data
      });
      const result = await response.json();

      if (response.ok) {
        setUploadSuccess(result.message);
        setTimeout(() => {
          setIsUploadOpen(false);
          setDocFile(null);
          setEmployeeId('');
          setDocType('Resume');
          setUploadSuccess('');
          fetchDocuments();
        }, 1200);
      } else {
        setUploadError(result.message);
      }
    } catch (error) {
      setUploadError('Upload failed. Server connection error.');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDelete = async (id, docName) => {
    if (!window.confirm(`Are you sure you want to permanently delete document: ${docName}?`)) return;

    try {
      const response = await fetch(`${API_URL}/api/documents/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await response.json();

      if (response.ok) {
        fetchDocuments();
      } else {
        alert(result.message);
      }
    } catch (error) {
      alert('Delete failed.');
    }
  };

  const handleDownload = (id, docName) => {
    // Standard file transfer download using URL mapping
    const downloadUrl = `${API_URL}/api/documents/download/${id}`;
    
    // We open a hidden anchor click to stream download
    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.setAttribute('download', docName);
    
    // Add token dynamically to URL headers isn't direct via anchor.href, so we fetch it as blob or let server parse query token
    // Alternatively, fetch with authorization and createObjectUrl
    fetch(downloadUrl, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(response => {
      if (!response.ok) throw new Error('Download failed');
      return response.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      anchor.href = url;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
    })
    .catch(err => {
      alert('Unable to download file. It might have been deleted from disk.');
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Onboarding & Compliance Documents</h1>
        <button className="btn btn-primary" onClick={() => setIsUploadOpen(true)}>
          <Upload size={16} />
          <span>Upload Document</span>
        </button>
      </div>

      {error && <div style={{ color: 'red', marginBottom: '20px' }}>{error}</div>}

      <div className="table-card">
        {/* Filters and search panel */}
        <div className="table-filters">
          <div className="filter-search-wrapper" style={{ width: '280px' }}>
            <input 
              type="text" 
              className="filter-search-input" 
              placeholder={isElevated ? "Search staff name, ID, file..." : "Search file name..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Search className="filter-search-icon" size={16} />
          </div>

          <div className="filter-actions">
            <select 
              className="filter-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="">All Document Types</option>
              <option value="Resume">Resume</option>
              <option value="Aadhar">Aadhar Card</option>
              <option value="PAN">PAN Card</option>
              <option value="Certificate">Certificate</option>
              <option value="Offer Letter">Offer Letter</option>
            </select>
          </div>
        </div>

        {/* Documents table */}
        <div className="table-responsive">
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center' }}>Loading documents list...</div>
          ) : (
            <table className="table-nexus">
              <thead>
                <tr>
                  <th>File Name</th>
                  {isElevated && <th>Employee ID</th>}
                  {isElevated && <th>Name</th>}
                  <th>Document Type</th>
                  <th>Upload Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.length === 0 ? (
                  <tr>
                    <td colSpan={isElevated ? 6 : 4} style={{ textAlign: 'center', padding: '30px' }}>
                      No documents uploaded under the selection criteria.
                    </td>
                  </tr>
                ) : (
                  documents.map((doc) => (
                    <tr key={doc.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FileText size={16} style={{ color: 'var(--primary)' }} />
                          <strong>{doc.name}</strong>
                        </div>
                      </td>
                      {isElevated && <td>{doc.employee_id}</td>}
                      {isElevated && <td><strong>{doc.employee_name}</strong></td>}
                      <td>
                        <span style={{ fontWeight: '500', color: 'var(--dark)' }}>
                          {doc.type}
                        </span>
                      </td>
                      <td>{new Date(doc.uploaded_at).toLocaleString()}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button 
                            className="btn btn-secondary btn-small"
                            onClick={() => handleDownload(doc.id, doc.name)}
                            title="Download File"
                          >
                            <Download size={12} />
                            <span>Download</span>
                          </button>
                          <button 
                            className="btn btn-danger btn-small"
                            onClick={() => handleDelete(doc.id, doc.name)}
                            title="Delete permanently"
                          >
                            <Trash2 size={12} />
                          </button>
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

      {/* Modal: Upload Document */}
      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Compliance Document">
        <form onSubmit={handleUploadSubmit}>
          {uploadError && (
            <div style={{ color: 'red', fontSize: '13px', marginBottom: '12px', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <ShieldAlert size={14} />
              <span>{uploadError}</span>
            </div>
          )}
          {uploadSuccess && <div style={{ color: 'green', fontSize: '13px', marginBottom: '12px' }}>{uploadSuccess}</div>}

          {/* If elevated, show employee selection dropdown */}
          {!isEmployee ? (
            <div className="form-group">
              <label className="form-label">Target Employee Profile *</label>
              <select 
                className="form-select-control"
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
              >
                <option value="">Choose Employee...</option>
                {employees.map(emp => (
                  <option key={emp.employee_id} value={emp.employee_id}>
                    {emp.employee_id} - {emp.name} ({emp.designation})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">Employee ID</label>
              <input type="text" className="form-input" disabled value={`${currentUser.employee_id} - ${currentUser.name}`} />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Document Type / Category *</label>
            <select 
              className="form-select-control"
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
            >
              <option value="Resume">Resume</option>
              <option value="Aadhar">Aadhar Card</option>
              <option value="PAN">PAN Card</option>
              <option value="Certificate">Certificate / Degree</option>
              <option value="Offer Letter">Offer Letter</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Attach File *</label>
            <input 
              type="file" 
              className="form-input" 
              required
              accept=".pdf,.docx,.doc,image/*"
              onChange={(e) => setDocFile(e.target.files[0])}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
              Supported extensions: PDF, Word (doc/docx), or image files. Max size 5MB.
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsUploadOpen(false)} disabled={uploadLoading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={uploadLoading}>
              {uploadLoading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Documents;
