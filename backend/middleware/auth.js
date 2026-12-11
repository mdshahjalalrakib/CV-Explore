const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

async function getUserFromReq(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    return await User.findById(decoded.id);
  } catch {
    return undefined; // invalid / expired token
  }
}

/** Requires a valid JWT. Sets req.user. */
async function protect(req, res, next) {
  const user = await getUserFromReq(req);
  if (!user) return res.status(401).json({ message: 'Please sign in to continue.' });
  req.user = user;
  next();
}

/** Sets req.user when a valid token is sent, but never blocks the request. */
async function optionalAuth(req, res, next) {
  const user = await getUserFromReq(req);
  if (user) req.user = user;
  next();
}

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access required.' });
  next();
}

module.exports = { signToken, protect, optionalAuth, adminOnly };
