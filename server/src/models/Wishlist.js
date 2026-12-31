const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    gadget: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gadget',
      required: true
    }
  },
  { timestamps: true }
);

wishlistSchema.index({ user: 1, gadget: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
