const db = require('../config/db');

// Get Notifications for Logged-In User
exports.getUserNotifications = async (req, res) => {
  const employeeId = req.user.employee_id;

  try {
    // Select broadcast messages (employee_id is NULL) and personal messages
    const [rows] = await db.query(
      `SELECT * FROM notifications 
       WHERE employee_id = ? OR employee_id IS NULL 
       ORDER BY created_at DESC`,
      [employeeId]
    );

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications.' });
  }
};

// Mark Notification as Read
exports.markAsRead = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    return res.status(200).json({ success: true, message: 'Notification marked as read.' });
  } catch (error) {
    console.error('Error updating notification:', error);
    return res.status(500).json({ success: false, message: 'Failed to update notification.' });
  }
};

// Delete Notification
exports.deleteNotification = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM notifications WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    return res.status(200).json({ success: true, message: 'Notification deleted successfully.' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete notification.' });
  }
};
