const express = require('express');
const Wishlist = require('../models/Wishlist');
const Gadget = require('../models/Gadget');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/wishlist
router.get('/', protect, async (req, res) => {
  try {
    const entries = await Wishlist.find({ user: req.user._id })
      .populate({
        path: 'gadget',
        populate: { path: 'seller', select: 'fullName university isVerifiedStudent profilePicture' }
      })
      .sort({ createdAt: -1 });

    const items = entries.filter((e) => e.gadget !== null).map((e) => e.gadget);
    res.json({ items, wishlistIds: items.map((g) => String(g._id)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/wishlist/:gadgetId
router.post('/:gadgetId', protect, async (req, res) => {
  try {
    const gadget = await Gadget.findById(req.params.gadgetId);
    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }

    const existing = await Wishlist.findOne({ user: req.user._id, gadget: gadget._id });
    let wishlisted = false;
    if (existing) {
      await existing.deleteOne();
      wishlisted = false;
    } else {
      await Wishlist.create({ user: req.user._id, gadget: gadget._id });
      wishlisted = true;
    }

    const entries = await Wishlist.find({ user: req.user._id }).select('gadget');
    const wishlistIds = entries.map((e) => String(e.gadget));

    res.json({
      wishlisted,
      wishlistIds,
      message: wishlisted ? 'Added to wishlist.' : 'Removed from wishlist.'
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
