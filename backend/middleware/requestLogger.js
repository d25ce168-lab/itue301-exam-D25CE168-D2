module.exports = (req, res, next) => {
  const started = Date.now();
  const path = req.originalUrl.split('?')[0];
  res.on('finish', () => console.log(`[${req.method}] [${path}] [${res.statusCode}] [${Date.now() - started}ms]`));
  next();
};
