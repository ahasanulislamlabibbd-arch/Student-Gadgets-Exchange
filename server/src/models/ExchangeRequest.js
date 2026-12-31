const mongoose = require('mongoose');

const exchangeRequestSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    requestedGadget: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gadget',
      required: true
    },
    offeredGadget: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gadget',
      required: true
    },
    message: {
      type: String,
      required: [true, 'Exchange message is required'],
      trim: true,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'],
      default: 'Pending'
    },
    responseNote: {
      type: String,
      default: '',
      maxlength: 500
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

exchangeRequestSchema.index({ requester: 1, status: 1 });
exchangeRequestSchema.index({ owner: 1, status: 1 });

module.exports = mongoose.model('ExchangeRequest', exchangeRequestSchema);
