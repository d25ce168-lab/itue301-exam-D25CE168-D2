module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: Object.values(err.errors).map(error => error.message) });
  }
  if (err.code === 11000) return res.status(409).json({ success: false, message: 'Duplicate value already exists' });
  if (err.name === 'CastError') return res.status(400).json({ success: false, message: 'Invalid identifier' });
  console.error(err.message);
  res.status(err.status || 500).json({ success: false, message: err.status ? err.message : 'Internal server error' });
};
