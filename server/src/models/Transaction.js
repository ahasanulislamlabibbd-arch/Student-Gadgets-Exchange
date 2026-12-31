const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    gadget: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gadget',
      required: true
    },
    type: {
      type: String,
      enum: ['purchase', 'donation', 'exchange'],
      default: 'purchase'
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    paymentMethod: {
      type: String,
      default: 'Campus Meetup / Direct'
    },
    meetingLocation: {
      type: String,
      default: 'University Student Center'
    },
    notes: {
      type: String,
      default: '',
      maxlength: 500
    },
    status: {
      type: String,
      enum: ['completed', 'pending', 'cancelled'],
      default: 'completed'
    }
  },
  { timestamps: true }
);

transactionSchema.index({ buyer: 1, createdAt: -1 });
transactionSchema.index({ seller: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
