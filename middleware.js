function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Please sign in to continue.' });
  next();
}
function csrf(req, res, next) {
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
  const token = req.get('x-csrf-token');
  if (!token || token !== req.session.csrfToken) return res.status(403).json({ error: 'Session check failed. Refresh and try again.' });
  next();
}
module.exports = { requireAuth, csrf };
