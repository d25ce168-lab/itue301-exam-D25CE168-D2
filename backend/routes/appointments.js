const express = require('express');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const { Appointment } = require('../models/Appointment');
const events = require('../events/appointmentEvents');

const router = express.Router();
router.use(authGuard);

router.post('/', authorize('patient'), validateAppointment, async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) return res.status(400).json({ success: false, message: 'Doctor is missing or unavailable' });
    const existing = await Appointment.findOne({ doctorId, date: req.appointmentDate, timeSlot, status: { $ne: 'cancelled' } });
    if (existing) return res.status(409).json({ success: false, message: 'This slot is already booked' });
    const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;
    const appointment = await Appointment.create({
      appointmentNo: `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`,
      patientId: req.user.id, doctorId, date: req.appointmentDate, timeSlot, visitType, fee
    });
    events.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo, doctorName: doctor.name,
      date: appointment.date.toISOString(), timeSlot
    });
    res.status(201).json({ success: true, data: appointment });
  } catch (error) { next(error); }
});

router.get('/my', authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 }).populate('doctorId', 'name specialization');
    res.json({ success: true, data: appointments });
  } catch (error) { next(error); }
});

router.patch('/:id/cancel', authorize('patient'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (appointment.patientId.toString() !== req.user.id) return res.status(403).json({ success: false, message: 'You may only cancel your own appointment' });
    if (appointment.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    appointment.status = 'cancelled';
    await appointment.save();
    res.json({ success: true, data: appointment });
  } catch (error) { next(error); }
});

router.patch('/:id/status', authorize('doctor'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    const order = ['booked', 'checked-in', 'in-consultation', 'completed'];
    const current = order.indexOf(appointment.status);
    const target = order.indexOf(req.body.status);
    if (current < 0 || target !== current + 1) return res.status(400).json({ success: false, message: 'Status must move forward one step at a time' });
    appointment.status = req.body.status;
    await appointment.save();
    res.json({ success: true, data: appointment });
  } catch (error) { next(error); }
});

module.exports = router;
