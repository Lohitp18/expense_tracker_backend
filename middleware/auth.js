const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
  // Get token from header
  const authHeader = req.header('Authorization');
  if (!authHeader) {
    return res.status(401).json({ error: 'No token, authorization denied' });
  }

  // Token is usually in format "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Token format is invalid' });
  }

  const token = parts[1];

  try {
    const secret = process.env.JWT_SECRET || 'secret_key_for_expense_tracker_fallback_123';
    const decoded = jwt.verify(token, secret);
    req.user = decoded; // Contains { id: ... }
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token is not valid' });
  }
};
