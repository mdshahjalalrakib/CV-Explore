const mongoose = require('mongoose');

const templateSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    layout: { type: String, enum: ['classic', 'modern', 'sidebar', 'centered', 'minimal'], default: 'classic' },
    color: { type: String, default: '#0b2e6b' },
    photo: { type: Boolean, default: false },
    columns: { type: String, enum: ['single', 'double'], default: 'single' },
    category: String,
    tags: [String],
    description: String,
    premium: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Template', templateSchema);
