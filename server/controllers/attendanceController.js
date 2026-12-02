const db = require('../config/db');

const timeZone = process.env.BUSINESS_TIMEZONE || 'Asia/Kolkata';

const getBusinessClock = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date()).reduce((result, part) => {
    if (part.type !== 'literal') result[part.type] = part.value;
    return result;
  }, {});

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`
  };
};

const getGeofencePolicy = () => {
  const latitude = process.env.ATTENDANCE_OFFICE_LAT;
  const longitude = process.env.ATTENDANCE_OFFICE_LON;
  const radiusMeters = Number(process.env.ATTENDANCE_RADIUS_METERS || 150);
  const maxAccuracyMeters = Number(process.env.ATTENDANCE_MAX_ACCURACY_METERS || 100);
  const officeLat = latitude === undefined || latitude.trim() === '' ? NaN : Number(latitude);
  const officeLon = longitude === undefined || longitude.trim() === '' ? NaN : Number(longitude);

  return {
    configured: Number.isFinite(officeLat) && officeLat >= -90 && officeLat <= 90 &&
      Number.isFinite(officeLon) && officeLon >= -180 && officeLon <= 180 &&
      Number.isFinite(radiusMeters) && radiusMeters > 0 &&
      Number.isFinite(maxAccuracyMeters) && maxAccuracyMeters > 0,
    officeLat,
    officeLon,
    radiusMeters,
    maxAccuracyMeters
  };
};

const distanceInMeters = (latitude, longitude, targetLatitude, targetLongitude) => {
  const radians = value => value * Math.PI / 180;
  const latDelta = radians(targetLatitude - latitude);
  const lonDelta = radians(targetLongitude - longitude);
  const a = Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(latitude)) * Math.cos(radians(targetLatitude)) * Math.sin(lonDelta / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const verifyPunchLocation = location => {
  const policy = getGeofencePolicy();
  if (!policy.configured) {
    return { error: 'Attendance location security is not configured. Contact an administrator.' };
  }

  const latitude = Number(location && location.latitude);
  const longitude = Number(location && location.longitude);
  const accuracy = Number(location && location.accuracy);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      !Number.isFinite(accuracy) || accuracy <= 0) {
    return { error: 'A valid device location is required to record attendance.' };
  }
  if (accuracy > policy.maxAccuracyMeters) {
    return { error: `Location accuracy is too low. Move to an open area and try again (maximum ${policy.maxAccuracyMeters} m).` };
  }

  const distance = distanceInMeters(latitude, longitude, policy.officeLat, policy.officeLon);
  if (distance > policy.radiusMeters) {
    return { error: `You must be within ${policy.radiusMeters} m of the office to record attendance.` };
  }

  return { accuracy: Math.round(accuracy), distance: Math.round(distance) };
};

exports.getSecurityConfig = (req, res) => {
  const policy = getGeofencePolicy();
  return res.status(200).json({
    success: true,
    data: {
      geofenceConfigured: policy.configured,
      radiusMeters: policy.radiusMeters,
      maxAccuracyMeters: policy.maxAccuracyMeters,
      businessTimeZone: timeZone,
      businessDate: getBusinessClock().date
    }
  });
};

// Clock In (Self Employee check-in)
exports.clockIn = async (req, res) => {
  const employeeId = req.user.employee_id;
  if (!employeeId) {
    return res.status(400).json({ success: false, message: 'Only registered employees can clock in.' });
  }

  const verifiedLocation = verifyPunchLocation(req.body && req.body.location);
  if (verifiedLocation.error) {
    return res.status(403).json({ success: false, message: verifiedLocation.error });
  }

  try {
    const { date: today, time: nowTime } = getBusinessClock();

    // Check if already checked in today
    const [existing] = await db.query(
      'SELECT id FROM attendance WHERE employee_id = ? AND date = ?',
      [employeeId, today]
    );

    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'You have already clocked in today.' });
    }

    // Determine status based on working hour (e.g. after 09:15:00 is Late)
    // Fetch start working time from settings
    const [[settings]] = await db.query('SELECT working_hours_start FROM company_settings LIMIT 1');
    const startHour = settings ? settings.working_hours_start : '09:00:00';

    const status = nowTime > startHour ? 'Late' : 'Present';
    const notes = `Office location verified ${verifiedLocation.distance} m from office (${verifiedLocation.accuracy} m accuracy).`;

    await db.query(
      'INSERT INTO attendance (employee_id, date, clock_in, status, notes) VALUES (?, ?, ?, ?, ?)',
      [employeeId, today, nowTime, status, notes]
    );

    return res.status(201).json({
      success: true, 
      message: `Clock in successful at ${nowTime}. Status: ${status}`,
      data: { clock_in: nowTime, status, verified_distance_m: verifiedLocation.distance }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'You have already clocked in today.' });
    }
    console.error('Error clocking in:', error);
    return res.status(500).json({ success: false, message: 'Clock in failed.' });
  }
};

// Clock Out (Self Employee check-out)
exports.clockOut = async (req, res) => {
  const employeeId = req.user.employee_id;
  if (!employeeId) {
    return res.status(400).json({ success: false, message: 'Only registered employees can clock out.' });
  }

  const verifiedLocation = verifyPunchLocation(req.body && req.body.location);
  if (verifiedLocation.error) {
    return res.status(403).json({ success: false, message: verifiedLocation.error });
  }

  try {
    const { date: today, time: nowTime } = getBusinessClock();

    // Find today's clock in record
    const [records] = await db.query(
      'SELECT * FROM attendance WHERE employee_id = ? AND date = ?',
      [employeeId, today]
    );

    if (records.length === 0) {
      return res.status(400).json({ success: false, message: 'No clock-in record found for today. Please clock in first.' });
    }

    const attendanceRecord = records[0];
    if (attendanceRecord.clock_out) {
      return res.status(400).json({ success: false, message: 'You have already clocked out today.' });
    }

    if (attendanceRecord.clock_in && nowTime <= attendanceRecord.clock_in) {
      return res.status(400).json({ success: false, message: 'Clock-out must be later than clock-in.' });
    }

    // Update check out
    const locationAudit = `Clock-out location verified ${verifiedLocation.distance} m from office (${verifiedLocation.accuracy} m accuracy).`;
    const updatedNotes = [locationAudit, attendanceRecord.notes].filter(Boolean).join(' | ').slice(0, 255);
    const [updated] = await db.query(
      'UPDATE attendance SET clock_out = ?, notes = ? WHERE id = ? AND clock_out IS NULL',
      [nowTime, updatedNotes, attendanceRecord.id]
    );
    if (updated.affectedRows !== 1) {
      return res.status(409).json({ success: false, message: 'Attendance was already updated. Refresh your attendance status.' });
    }

    return res.status(200).json({ 
      success: true, 
      message: `Clock out successful at ${nowTime}.`,
      data: { clock_out: nowTime, verified_distance_m: verifiedLocation.distance }
    });
  } catch (error) {
    console.error('Error clocking out:', error);
    return res.status(500).json({ success: false, message: 'Clock out failed.' });
  }
};

// Get Personal / Specific Employee Attendance logs
exports.getEmployeeAttendance = async (req, res) => {
  const { empId } = req.params;
  const { month } = req.query; // format 'YYYY-MM'

  if (!['Admin', 'HR', 'Manager'].includes(req.user.role) && req.user.employee_id !== empId) {
    return res.status(403).json({ success: false, message: 'You may only view your own attendance history.' });
  }
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return res.status(400).json({ success: false, message: 'Month must use YYYY-MM format.' });
  }

  try {
    let query = 'SELECT * FROM attendance WHERE employee_id = ?';
    const params = [empId];

    if (month) {
      query += ' AND DATE_FORMAT(date, "%Y-%m") = ?';
      params.push(month);
    }

    query += ' ORDER BY date DESC';
    const [rows] = await db.query(query, params);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching employee attendance logs:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve attendance logs.' });
  }
};

// Get All Attendance records (Admin/HR view)
exports.getAllAttendance = async (req, res) => {
  const { date, month, department_id, search } = req.query;

  try {
    let query = `
      SELECT a.*, e.name as employee_name, d.name as department_name, e.designation
      FROM attendance a
      JOIN employees e ON a.employee_id = e.employee_id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (date) {
      query += ' AND a.date = ?';
      params.push(date);
    } else if (month) {
      query += ' AND DATE_FORMAT(a.date, "%Y-%m") = ?';
      params.push(month);
    }

    if (department_id) {
      query += ' AND e.department_id = ?';
      params.push(department_id);
    }

    if (search) {
      query += ' AND (e.name LIKE ? OR e.employee_id LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY a.date DESC, a.employee_id ASC';
    const [rows] = await db.query(query, params);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching all attendance records:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve records.' });
  }
};

