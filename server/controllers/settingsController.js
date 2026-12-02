const db = require('../config/db');

// Get Company Settings
exports.getSettings = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM company_settings LIMIT 1');
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Settings record not initialized.' });
    }
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch settings details.' });
  }
};

// Update Company Settings
exports.updateSettings = async (req, res) => {
  const {
    company_name,
    office_address,
    contact_email,
    phone,
    working_hours_start,
    working_hours_end,
    holiday_list,
    email_settings
  } = req.body;

  try {
    const [rows] = await db.query('SELECT id FROM company_settings LIMIT 1');
    if (rows.length === 0) {
      // Insert new settings if none exist
      await db.query(
        `INSERT INTO company_settings 
         (company_name, office_address, contact_email, phone, working_hours_start, working_hours_end, holiday_list, email_settings) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [company_name, office_address, contact_email, phone, working_hours_start, working_hours_end, holiday_list, email_settings]
      );
    } else {
      // Update existing
      await db.query(
        `UPDATE company_settings SET 
          company_name = ?, 
          office_address = ?, 
          contact_email = ?, 
          phone = ?, 
          working_hours_start = ?, 
          working_hours_end = ?, 
          holiday_list = ?, 
          email_settings = ?
         WHERE id = ?`,
        [company_name, office_address, contact_email, phone, working_hours_start, working_hours_end, holiday_list, email_settings, rows[0].id]
      );
    }

    return res.status(200).json({ success: true, message: 'Settings updated successfully.' });
  } catch (error) {
    console.error('Error updating settings:', error);
    return res.status(500).json({ success: false, message: 'Failed to save settings.' });
  }
};

// Get Holidays/Calendar Events
exports.getHolidays = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM holidays ORDER BY date ASC');
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching holidays:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch holiday calendar.' });
  }
};

// Add Holiday/Calendar Event
exports.addHoliday = async (req, res) => {
  const { title, date, type } = req.body;

  if (!title || !date) {
    return res.status(400).json({ success: false, message: 'Title and Date are required.' });
  }

  try {
    await db.query(
      'INSERT INTO holidays (title, date, type) VALUES (?, ?, ?)',
      [title, date, type || 'Holiday']
    );

    return res.status(201).json({ success: true, message: 'Calendar event added successfully.' });
  } catch (error) {
    console.error('Error creating holiday:', error);
    return res.status(500).json({ success: false, message: 'Failed to create event.' });
  }
};

// Delete Holiday/Calendar Event
exports.deleteHoliday = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query('DELETE FROM holidays WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    return res.status(200).json({ success: true, message: 'Event deleted successfully.' });
  } catch (error) {
    console.error('Error deleting holiday:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete event.' });
  }
};
