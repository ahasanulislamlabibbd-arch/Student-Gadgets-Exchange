const express = require('express');
const Transaction = require('../models/Transaction');
const Gadget = require('../models/Gadget');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/transactions
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const transactions = await Transaction.find({
      $or: [{ buyer: userId }, { seller: userId }]
    })
      .populate('buyer', 'fullName university email profilePicture')
      .populate('seller', 'fullName university email profilePicture')
      .populate('gadget', 'title brand model price images categoryName condition listingType')
      .sort({ createdAt: -1 });

    const purchases = transactions.filter((t) => String(t.buyer._id) === String(userId));
    const sales = transactions.filter((t) => String(t.seller._id) === String(userId));

    res.json({ transactions, purchases, sales });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/transactions/buy/:gadgetId
router.post('/buy/:gadgetId', protect, async (req, res) => {
  try {
    const { paymentMethod = 'Campus Meetup / Direct', meetingLocation = 'University Student Center', notes = '' } =
      req.body || {};

    const gadget = await Gadget.findById(req.params.gadgetId);
    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }
    if (gadget.approvalStatus !== 'approved' || gadget.status !== 'available') {
      return res.status(400).json({ message: 'This gadget is no longer available.' });
    }
    if (String(gadget.seller) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot purchase your own gadget.' });
    }

    const isDonation = gadget.listingType === 'donate' || gadget.price === 0;
    const txType = isDonation ? 'donation' : 'purchase';

    gadget.status = isDonation ? 'donated' : 'sold';
    await gadget.save();

    const transaction = await Transaction.create({
      buyer: req.user._id,
      seller: gadget.seller,
      gadget: gadget._id,
      type: txType,
      amount: gadget.price,
      paymentMethod: isDonation ? 'Campus Donation' : paymentMethod,
      meetingLocation,
      notes,
      status: 'completed'
    });

    await createNotification({
      user: gadget.seller,
      type: 'transaction',
      title: isDonation ? 'Donation Claimed' : 'Gadget Sold!',
      message: `${req.user.fullName} ${isDonation ? 'claimed your donated' : 'purchased your'} "${gadget.title}".`,
      link: '/profile'
    });

    const populated = await Transaction.findById(transaction._id)
      .populate('buyer', 'fullName university email')
      .populate('seller', 'fullName university email')
      .populate('gadget', 'title brand model price images');

    res.status(201).json({
      message: isDonation
        ? 'Donation claimed successfully! Coordinate pickup via Messages.'
        : 'Order confirmed! Coordinate campus pickup via Messages.',
      transaction: populated,
      gadget
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
