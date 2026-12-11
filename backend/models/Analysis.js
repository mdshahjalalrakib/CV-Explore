const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, default: 'CV' },
    fileType: { type: String, default: '' },
    score: { type: Number, required: true },
    grade: String,
    issues: Number,
    matchPercent: { type: Number, default: null },
    result: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Analysis', analysisSchema);
