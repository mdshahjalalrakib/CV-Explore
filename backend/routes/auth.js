const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { signToken, protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Please try again in 15 minutes.' } });
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// POST /api/auth/register
router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
  if (!PASSWORD_RE.test(password)) return res.status(400).json({ message: 'Password must be at least 8 characters with letters and numbers.' });
  if (await User.exists({ email: email.toLowerCase().trim() })) return res.status(409).json({ message: 'An account with this email already exists. Please sign in.' });
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
}));

// POST /api/auth/login
router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) return res.status(401).json({ message: 'Incorrect email or password.' });
  res.json({ token: signToken(user), user: user.toPublic() });
}));

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ user: req.user.toPublic() }));

// POST /api/auth/forgot-password  (connect an email service such as Nodemailer to send real links)
router.post('/forgot-password', authLimiter, asyncHandler(async (req, res) => {
  res.json({ message: 'If an account exists for this email, a password reset link has been sent.' });
}));

module.exports = router;
