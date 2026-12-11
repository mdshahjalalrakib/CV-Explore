const router = require('express').Router();
const Expert = require('../models/Expert');
const ExpertRequest = require('../models/ExpertRequest');
const { protect } = require('../middleware/auth');
const { cvDisk } = require('../middleware/upload');
const { asyncHandler } = require('../middleware/error');

// GET /api/experts
router.get('/experts', asyncHandler(async (req, res) => {
  res.json({ experts: await Expert.find({ isActive: true }).sort('-rating -reviews') });
}));

// POST /api/expert-requests (multipart: cv, service, expert, targetRole, industry, jobDescription, notes)
router.post('/expert-requests', protect, cvDisk.single('cv'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please upload your CV.' });
  const { service, expert, targetRole, industry, jobDescription, notes } = req.body;
  const prices = ExpertRequest.SERVICE_PRICES;
  if (!prices[service]) return res.status(400).json({ message: 'Please choose a valid service.' });
  let expertId = null;
  if (expert) {
    const ex = await Expert.findById(expert).catch(() => null);
    if (!ex) return res.status(400).json({ message: 'Selected expert was not found.' });
    expertId = ex._id;
  }
  const request = await ExpertRequest.create({
    user: req.user._id, expert: expertId, service, price: prices[service], targetRole, industry, jobDescription, notes,
    cvFile: req.file.filename, cvFileName: req.file.originalname,
  });
  res.status(201).json({ request, message: 'Request submitted. An expert will contact you within 24 hours.' });
}));

// GET /api/expert-requests — my requests
router.get('/expert-requests', protect, asyncHandler(async (req, res) => {
  res.json({ requests: await ExpertRequest.find({ user: req.user._id }).populate('expert', 'name title').sort('-createdAt') });
}));

module.exports = router;
