const mongoose = require('mongoose');

const SERVICE_PRICES = { review: 499, tailoring: 999, rewrite: 1999, linkedin: 1499 };

const expertRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expert: { type: mongoose.Schema.Types.ObjectId, ref: 'Expert', default: null },
    service: { type: String, enum: Object.keys(SERVICE_PRICES), required: true },
    price: Number,
    targetRole: { type: String, required: true, trim: true, maxlength: 120 },
    industry: { type: String, trim: true, default: '' },
    jobDescription: { type: String, default: '', maxlength: 10000 },
    notes: { type: String, default: '', maxlength: 2000 },
    cvFile: String,
    cvFileName: String,
    status: { type: String, enum: ['pending', 'in-progress', 'delivered', 'cancelled'], default: 'pending' },
  },
  { timestamps: true }
);

expertRequestSchema.statics.SERVICE_PRICES = SERVICE_PRICES;

module.exports = mongoose.model('ExpertRequest', expertRequestSchema);
