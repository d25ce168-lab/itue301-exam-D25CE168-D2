const User = require('../models/User');

module.exports = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('role doctorId').populate('doctorId');
    if (user?.role !== 'doctor' || !user.doctorId) {
      return res.status(403).json({ success: false, message: 'This login is not linked to a doctor profile. Please contact the clinic administrator.' });
    }
    req.doctor = user.doctorId;
    next();
  } catch (error) { next(error); }
};
