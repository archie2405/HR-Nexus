import API_URL from '../api';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Trash2, Check } from 'lucide-react';

const Navbar = () => {
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const userString = localStorage.getItem('user');
  const user = userString ? JSON.parse(userString) : null;
  const token = localStorage.getItem('token');

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(API_URL + '/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setNotifications(result.data);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }, [token]);

  useEffect(() => {
    fetchNotifications();

    // Poll every 30 seconds for live notifications
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Unread counts
  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleMarkAsRead = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/notifications/read/${id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      }
    } catch (error) {
      console.error('Error marking notification read:', error);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/notifications/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.success) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  // Safe avatar resolving with initials SVG fallback (fixes infinite loops and blinking)
  const getAvatarUrl = () => {
    if (user && user.photo && user.photo !== '/uploads/profiles/default.png' && user.photo.startsWith('/uploads')) {
      return `${API_URL}${user.photo}`;
    }
    const name = user ? user.name : 'HR';
    const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23eff6ff"/><text x="50" y="58" font-family="'Inter', sans-serif" font-size="36" font-weight="600" fill="%231e40af" text-anchor="middle">${initials}</text></svg>`;
  };

  return (
    <header className="navbar">
      <div className="nav-left">
        <h2 style={{ fontSize: '18px', fontWeight: '500' }}>
          Welcome back, <span style={{ color: 'var(--primary)', fontWeight: '600' }}>{user ? user.name : 'User'}</span>
        </h2>
      </div>

      <div className="nav-right">
        {/* Notifications Panel Trigger */}
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <button 
            className="nav-notification-trigger" 
            style={{ background: 'none', border: 'none' }}
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <Bell size={20} />
            {unreadCount > 0 && <span className="nav-notification-badge">{unreadCount}</span>}
          </button>

          {/* Notifications Dropdown Panel */}
          {showDropdown && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: '35px',
              backgroundColor: 'white',
              boxShadow: 'var(--shadow-lg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              width: '320px',
              maxHeight: '400px',
              overflowY: 'auto',
              zIndex: 100,
              padding: '10px'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                borderBottom: '1px solid var(--border)',
                marginBottom: '8px'
              }}>
                <h4 style={{ fontSize: '14px', fontWeight: '600' }}>Notifications</h4>
                {unreadCount > 0 && (
                  <span style={{ fontSize: '11px', color: 'var(--danger)', fontWeight: 'bold' }}>
                    {unreadCount} unread
                  </span>
                )}
              </div>

              {notifications.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                  No notifications yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      style={{
                        padding: '10px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: notif.is_read ? 'transparent' : 'var(--primary-light)',
                        borderLeft: notif.is_read ? 'none' : '3px solid var(--primary)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        transition: 'background-color 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontWeight: '600', fontSize: '13px', color: 'var(--dark)' }}>
                          {notif.title}
                        </span>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {!notif.is_read && (
                            <button 
                              onClick={() => handleMarkAsRead(notif.id)}
                              style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--success)' }}
                              title="Mark as read"
                            >
                              <Check size={14} />
                            </button>
                          )}
                          <button 
                            onClick={() => handleDelete(notif.id)}
                            style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--danger)' }}
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-main)', margin: 0 }}>
                        {notif.message}
                      </p>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', alignSelf: 'flex-end' }}>
                        {new Date(notif.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Card */}
        <div className="nav-profile">
          <img src={getAvatarUrl()} alt="Avatar" className="nav-profile-img" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="nav-profile-name">{user ? user.name : 'Unknown User'}</span>
            <span className="nav-profile-role">{user ? user.role : 'Guest'}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
