const router = require('express').Router();
const Job = require('../models/Job');
const Application = require('../models/Application');
const { protect, adminOnly } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const list = (v) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : []);

// GET /api/jobs?q=&location=&category=&type=a,b&workMode=&experience=&verified=true&sort=newest|salary|title&page=1&limit=10
router.get('/', asyncHandler(async (req, res) => {
  const { q, location, category, verified, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
  const filter = { isActive: true };

  if (q) {
    const re = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ title: re }, { company: re }, { skills: re }, { category: re }, { description: re }];
  }
  if (location) {
    const re = new RegExp(escapeRegex(String(location).trim()), 'i');
    filter.$and = [{ $or: [{ location: re }, ...(/remote/i.test(location) ? [{ workMode: 'Remote' }] : [])] }];
  }
  if (category) filter.category = category;
  for (const key of ['type', 'workMode', 'experience']) { const v = list(req.query[key]); if (v.length) filter[key] = { $in: v }; }
  if (verified === 'true') filter.verified = true;

  const sortBy = sort === 'salary' ? { salaryMax: -1 } : sort === 'title' ? { title: 1 } : { postedAt: -1 };
  const [jobs, total] = await Promise.all([Job.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit), Job.countDocuments(filter)]);
  res.json({ jobs, total, page, pages: Math.ceil(total / limit) });
}));

// GET /api/jobs/categories
router.get('/categories', asyncHandler(async (req, res) => {
  res.json({ categories: (await Job.distinct('category', { isActive: true })).sort() });
}));

// GET /api/jobs/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || !job.isActive) return res.status(404).json({ message: 'Job not found.' });
  res.json({ job });
}));

// POST /api/jobs/:id/save — toggle bookmark
router.post('/:id/save', protect, asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found.' });
  const idx = req.user.savedJobs.findIndex((j) => j.equals(job._id));
  if (idx >= 0) req.user.savedJobs.splice(idx, 1); else req.user.savedJobs.push(job._id);
  await req.user.save();
  res.json({ saved: idx < 0 });
}));

// POST /api/jobs/:id/apply
router.post('/:id/apply', protect, asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || !job.isActive) return res.status(404).json({ message: 'Job not found.' });
  if (await Application.exists({ user: req.user._id, job: job._id })) return res.status(409).json({ message: 'You have already applied for this job.' });
  await Application.create({ user: req.user._id, job: job._id, resume: req.body?.resumeId || null });
  res.status(201).json({ message: `Application sent to ${job.company}!` });
}));

// Admin: create / update / delete jobs
router.post('/', protect, adminOnly, asyncHandler(async (req, res) => res.status(201).json({ job: await Job.create(req.body) })));
router.put('/:id', protect, adminOnly, asyncHandler(async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!job) return res.status(404).json({ message: 'Job not found.' });
  res.json({ job });
}));
router.delete('/:id', protect, adminOnly, asyncHandler(async (req, res) => {
  await Job.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ message: 'Job removed.' });
}));

module.exports = router;
