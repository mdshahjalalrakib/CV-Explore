const router = require('express').Router();
const User = require('../models/User');
const Resume = require('../models/Resume');
const Analysis = require('../models/Analysis');
const Application = require('../models/Application');
const ExpertRequest = require('../models/ExpertRequest');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

router.use(protect);

// GET /api/users/me/dashboard — everything the dashboard needs in one call
router.get('/me/dashboard', asyncHandler(async (req, res) => {
  const uid = req.user._id;
  const [user, resumes, analyses, applications, requests] = await Promise.all([
    User.findById(uid).populate({ path: 'savedJobs', match: { isActive: true } }),
    Resume.find({ user: uid }).select('name templateId color updatedAt').sort('-updatedAt'),
    Analysis.find({ user: uid }).select('-result').sort('-createdAt').limit(50),
    Application.find({ user: uid }).populate('job', 'title company location').sort('-createdAt'),
    ExpertRequest.find({ user: uid }).populate('expert', 'name title').sort('-createdAt'),
  ]);
  res.json({ user: user.toPublic(), resumes, analyses, applications, savedJobs: user.savedJobs, requests });
}));

// PUT /api/users/me — update profile
router.put('/me', asyncHandler(async (req, res) => {
  const { name, phone, headline } = req.body || {};
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (headline !== undefined) req.user.headline = headline;
  await req.user.save();
  res.json({ user: req.user.toPublic() });
}));

// PUT /api/users/me/password
router.put('/me/password', asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword || ''))) return res.status(400).json({ message: 'Current password is incorrect.' });
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(newPassword || '')) return res.status(400).json({ message: 'New password must be at least 8 characters with letters and numbers.' });
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated.' });
}));

// DELETE /api/users/me — delete account and personal data
router.delete('/me', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body?.password || ''))) return res.status(400).json({ message: 'Password is incorrect.' });
  const uid = user._id;
  await Promise.all([Resume.deleteMany({ user: uid }), Analysis.deleteMany({ user: uid }), Application.deleteMany({ user: uid }), ExpertRequest.deleteMany({ user: uid })]);
  await user.deleteOne();
  res.json({ message: 'Account deleted.' });
}));

module.exports = router;
