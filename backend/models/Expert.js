const mongoose = require('mongoose');

const expertSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    title: String,
    company: String,
    years: Number,
    rating: { type: Number, min: 0, max: 5, default: 5 },
    reviews: { type: Number, default: 0 },
    specialties: [String],
    initials: String,
    color: { type: String, default: '#0b2e6b' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expert', expertSchema);
