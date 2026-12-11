const router = require('express').Router();
const ATSEngine = require('../utils/atsEngine');
const { extractText } = require('../utils/parseCv');
const Analysis = require('../models/Analysis');
const { cvMemory } = require('../middleware/upload');
const { optionalAuth, protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

async function saveIfLoggedIn(req, result, fileName, fileType) {
  if (!req.user) return false;
  await Analysis.create({ user: req.user._id, fileName, fileType, score: result.score, grade: result.grade, issues: result.checks.filter((c) => c.status !== 'pass').length, matchPercent: result.keywords?.matchPercent ?? null, result });
  return true;
}

// POST /api/ats/analyze  (multipart: cv=<file>, jobDescription=<text>)
router.post('/analyze', optionalAuth, cvMemory.single('cv'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Please upload your CV (PDF or DOCX).' });
  let parsed;
  try { parsed = await extractText(req.file); } catch (e) { return res.status(422).json({ message: 'We could not read this file. Make sure it is not password-protected or scanned.' }); }
  const result = ATSEngine.analyze(parsed.text, { fileName: req.file.originalname, fileType: parsed.fileType, fileSize: req.file.size, jobDescription: req.body.jobDescription || '' });
  const saved = await saveIfLoggedIn(req, result, req.file.originalname, parsed.fileType);
  res.json({ result, text: parsed.text, saved });
}));

// POST /api/ats/analyze-text  { text, jobDescription, fileName }
router.post('/analyze-text', optionalAuth, asyncHandler(async (req, res) => {
  const { text = '', jobDescription = '', fileName = 'pasted text' } = req.body || {};
  if (String(text).trim().split(/\s+/).length < 30) return res.status(400).json({ message: 'Please provide the full CV text (at least 30 words).' });
  if (text.length > 60000) return res.status(400).json({ message: 'Text is too long.' });
  const result = ATSEngine.analyze(text, { jobDescription });
  const saved = await saveIfLoggedIn(req, result, String(fileName).slice(0, 120), 'text');
  res.json({ result, text, saved });
}));

// GET /api/ats/analyses — history for the signed-in user
router.get('/analyses', protect, asyncHandler(async (req, res) => {
  const analyses = await Analysis.find({ user: req.user._id }).select('-result').sort('-createdAt').limit(50);
  res.json({ analyses });
}));

// GET /api/ats/analyses/:id — full report
router.get('/analyses/:id', protect, asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOne({ _id: req.params.id, user: req.user._id });
  if (!analysis) return res.status(404).json({ message: 'Analysis not found.' });
  res.json({ analysis });
}));

// DELETE /api/ats/analyses/:id
router.delete('/analyses/:id', protect, asyncHandler(async (req, res) => {
  const r = await Analysis.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!r.deletedCount) return res.status(404).json({ message: 'Analysis not found.' });
  res.json({ message: 'Deleted.' });
}));

module.exports = router;
