const express = require('express');
const NodeCache = require('node-cache');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const doctorProfile = require('../middleware/doctorProfile');

const router = express.Router();
const cache = new NodeCache({ stdTTL: 60 });
const KEY = 'doctors:all';

router.get('/', async (req, res, next) => {
  try {
    const cached = cache.get(KEY);
    if (cached) { res.set('X-Cache', 'HIT'); return res.json({ success: true, data: cached }); }
    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(KEY, doctors);
    res.set('X-Cache', 'MISS').json({ success: true, data: doctors });
  } catch (error) { next(error); }
});

router.patch('/:id', authGuard, authorize('doctor'), doctorProfile, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid doctor id' });
    if (!req.doctor._id.equals(req.params.id)) return res.status(403).json({ success: false, message: 'You may only change your own availability' });
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del(KEY);
    res.json({ success: true, data: doctor });
  } catch (error) { next(error); }
});

module.exports = router;
