const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, enum: ['pro', 'expert'], required: true },
    cycle: { type: String, enum: ['monthly', 'quarterly', 'yearly'], required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'BDT' },
    paymentMethod: { type: String, enum: ['bkash', 'nagad', 'card'], default: 'bkash' },
    status: { type: String, enum: ['pending', 'active', 'cancelled', 'expired'], default: 'active' },
    startsAt: { type: Date, default: Date.now },
    endsAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
