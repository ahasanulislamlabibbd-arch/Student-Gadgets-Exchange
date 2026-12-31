const mongoose = require('mongoose');

const gadgetSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Gadget title is required'],
      trim: true,
      minlength: 3,
      maxlength: 140
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required']
    },
    categoryName: {
      type: String,
      required: true,
      trim: true
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: 80
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
      maxlength: 100
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative']
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
      default: null
    },
    condition: {
      type: String,
      enum: ['New', 'Like New', 'Good', 'Fair'],
      required: [true, 'Condition is required']
    },
    listingType: {
      type: String,
      enum: ['sell', 'exchange', 'donate'],
      default: 'sell'
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 3000
    },
    images: {
      type: [String],
      default: []
    },
    university: {
      type: String,
      required: [true, 'University name is required'],
      trim: true
    },
    exchangeAvailable: {
      type: Boolean,
      default: false
    },
    exchangePreference: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    },
    contactInfo: {
      type: String,
      required: [true, 'Contact information is required'],
      trim: true,
      maxlength: 200
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['available', 'reserved', 'sold', 'exchanged', 'donated', 'expired'],
      default: 'available'
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved'
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    views: {
      type: Number,
      default: 0
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
    }
  },
  { timestamps: true }
);

gadgetSchema.index({ title: 'text', brand: 'text', model: 'text', description: 'text' });
gadgetSchema.index({ category: 1, status: 1, approvalStatus: 1 });
gadgetSchema.index({ university: 1 });

module.exports = mongoose.model('Gadget', gadgetSchema);
