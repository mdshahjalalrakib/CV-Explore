const router = require('express').Router();
const Resume = require('../models/Resume');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

router.use(protect);

const pick = (b = {}) => ({ name: b.name, templateId: b.templateId, color: b.color ?? null, photo: b.photo ?? null, data: b.data });

function validate(body) {
  if (!body.data || typeof body.data !== 'object' || !body.data.personal) return 'CV data is missing.';
  if (JSON.stringify(body.data).length > 1.5 * 1024 * 1024) return 'CV is too large (photo should be under 1 MB).';
  return null;
}

router.get('/', asyncHandler(async (req, res) => {
  res.json({ resumes: await Resume.find({ user: req.user._id }).select('-data').sort('-updatedAt') });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) return res.status(404).json({ message: 'CV not found.' });
  res.json({ resume });
}));

router.post('/', asyncHandler(async (req, res) => {
  const err = validate(req.body || {}); if (err) return res.status(400).json({ message: err });
  if (req.user.plan === 'free' && (await Resume.countDocuments({ user: req.user._id })) >= 3) {
    return res.status(403).json({ message: 'Free plan allows 3 saved CVs. Upgrade to Pro for unlimited CVs.' });
  }
  const resume = await Resume.create({ ...pick(req.body), user: req.user._id });
  res.status(201).json({ resume });
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const err = validate(req.body || {}); if (err) return res.status(400).json({ message: err });
  const resume = await Resume.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, pick(req.body), { new: true });
  if (!resume) return res.status(404).json({ message: 'CV not found.' });
  res.json({ resume });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const r = await Resume.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!r.deletedCount) return res.status(404).json({ message: 'CV not found.' });
  res.json({ message: 'Deleted.' });
}));

module.exports = router;
