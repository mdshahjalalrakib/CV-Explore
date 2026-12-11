const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const Template = require('../models/Template');
const Contact = require('../models/Contact');
const Subscription = require('../models/Subscription');
const { plans } = require('../seed/data');
const { protect, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

// GET /api/templates
router.get('/templates', asyncHandler(async (req, res) => {
  res.json({ templates: await Template.find({ isActive: true }).sort('order').select('-_id -__v -createdAt -updatedAt') });
}));

// GET /api/plans
router.get('/plans', (req, res) => res.json({ plans }));

// POST /api/subscriptions — demo checkout (plug a payment gateway in here)
const CYCLE_MONTHS = { monthly: 1, quarterly: 3, yearly: 12 };
router.post('/subscriptions', protect, asyncHandler(async (req, res) => {
  const { plan, cycle, paymentMethod = 'bkash' } = req.body || {};
  const p = plans.find((x) => x.id === plan && x.id !== 'free');
  if (!p || !CYCLE_MONTHS[cycle]) return res.status(400).json({ message: 'Please choose a valid plan and billing cycle.' });
  const endsAt = new Date(); endsAt.setMonth(endsAt.getMonth() + CYCLE_MONTHS[cycle]);
  await Subscription.updateMany({ user: req.user._id, status: 'active' }, { status: 'cancelled' });
  const sub = await Subscription.create({ user: req.user._id, plan, cycle, amount: p.prices[cycle], paymentMethod, endsAt });
  Object.assign(req.user, { plan, planCycle: cycle, planExpiresAt: endsAt });
  await req.user.save();
  res.status(201).json({ subscription: sub, user: req.user.toPublic() });
}));

// POST /api/contact
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, message: { message: 'Too many messages. Please try again later.' } });
router.post('/contact', contactLimiter, optionalAuth, asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) return res.status(400).json({ message: 'Please fill in all required fields.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ message: 'Please enter a valid email address.' });
  await Contact.create({ name, email, phone, subject, message, user: req.user?._id || null });
  res.status(201).json({ message: 'Thanks! We will get back to you within 24 hours.' });
}));

module.exports = router;
