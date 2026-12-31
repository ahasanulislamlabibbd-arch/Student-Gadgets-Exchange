const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    gadget: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gadget',
      required: true
    },
    reportedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reason: {
      type: String,
      enum: [
        'Counterfeit',
        'Scam / Suspicious',
        'Inappropriate Content',
        'Prohibited Item',
        'Wrong Category / Misleading',
        'Other'
      ],
      required: true
    },
    details: {
      type: String,
      required: [true, 'Report details are required'],
      trim: true,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: ['Pending', 'Reviewed', 'Resolved', 'Dismissed'],
      default: 'Pending'
    },
    adminNote: {
      type: String,
      default: '',
      maxlength: 500
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
