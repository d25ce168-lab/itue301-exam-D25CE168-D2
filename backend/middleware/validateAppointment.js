const mongoose = require('mongoose');
const { TIME_SLOTS } = require('../models/Appointment');

module.exports = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const day = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T00:00:00.000Z`) : new Date('invalid');
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  if (!mongoose.isValidObjectId(doctorId)) return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId' });
  if (Number.isNaN(day.getTime()) || day < todayUtc) return res.status(400).json({ success: false, message: 'date must be valid and not in the past' });
  if (!TIME_SLOTS.includes(timeSlot)) return res.status(400).json({ success: false, message: 'Invalid timeSlot' });
  if (!['in-person', 'video'].includes(visitType)) return res.status(400).json({ success: false, message: 'Invalid visitType' });
  req.appointmentDate = day;
  next();
};
