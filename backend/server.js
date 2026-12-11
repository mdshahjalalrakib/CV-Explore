/**
 * CV-Explore API server
 * Node.js + Express + MongoDB (Mongoose)
 * Also serves the static frontend from ../frontend so the whole site runs on one port.
 */
require('dotenv').config({ quiet: true });
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const seedAll = require('./seed/seedData');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET is not set. Using an insecure development secret. Set it in .env!');
  process.env.JWT_SECRET = 'dev_only_insecure_secret';
}

/* ---------- Middleware ---------- */
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
const origins = (process.env.CLIENT_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    // Allow same-origin / tools (no Origin header), file:// pages ("null") and configured origins
    if (!origin || origin === 'null' || origins.includes(origin) || process.env.NODE_ENV !== 'production') return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

/* ---------- API routes ---------- */
app.get('/api/health', (req, res) => res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/ats', require('./routes/ats'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/resumes', require('./routes/resumes'));
app.use('/api', require('./routes/experts'));
app.use('/api', require('./routes/misc'));
app.use('/api', notFound);

/* ---------- Static frontend ---------- */
const FRONTEND = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND, { extensions: ['html'] }));
app.use((req, res) => res.status(404).sendFile(path.join(FRONTEND, 'index.html')));

app.use(errorHandler);

/* ---------- Start ---------- */
async function start() {
  try {
    await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/cv_explore');
    if (process.env.AUTO_SEED !== 'false') {
      const seeded = await seedAll();
      if (Object.keys(seeded).length) console.log('🌱 Sample data added:', seeded);
    }
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    console.error('   Check MONGO_URI in backend/.env and make sure MongoDB is running.');
    process.exit(1);
  }
  app.listen(PORT, () => console.log(`🚀 CV-Explore running at http://localhost:${PORT}`));
}

if (require.main === module) start();

module.exports = app;
