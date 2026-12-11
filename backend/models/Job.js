const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Full-time', 'Part-time', 'Contract', 'Internship'], default: 'Full-time' },
    workMode: { type: String, enum: ['On-site', 'Hybrid', 'Remote'], default: 'On-site' },
    category: { type: String, default: 'Other' },
    experience: { type: String, enum: ['Entry', 'Mid', 'Senior'], default: 'Entry' },
    salaryMin: { type: Number, default: 0 },
    salaryMax: { type: Number, default: 0 },
    skills: [String],
    description: { type: String, default: '' },
    applyUrl: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    postedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

jobSchema.index({ title: 'text', company: 'text', skills: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('Job', jobSchema);
