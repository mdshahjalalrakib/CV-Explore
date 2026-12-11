const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, trim: true, default: 'My CV', maxlength: 100 },
    templateId: { type: String, default: 'classic-navy' },
    color: { type: String, default: null },
    photo: { type: Boolean, default: null },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false }
);

module.exports = mongoose.model('Resume', resumeSchema);
