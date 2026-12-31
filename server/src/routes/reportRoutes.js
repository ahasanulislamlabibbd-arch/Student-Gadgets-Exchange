const express = require('express');
const Report = require('../models/Report');
const Gadget = require('../models/Gadget');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// POST /api/reports
router.post('/', protect, async (req, res) => {
  try {
    const { gadgetId, reason, details } = req.body;
    if (!gadgetId || !reason || !details) {
      return res.status(400).json({ message: 'Gadget, reason, and details are required.' });
    }

    const gadget = await Gadget.findById(gadgetId);
    if (!gadget) {
      return res.status(404).json({ message: 'Gadget not found.' });
    }
    if (String(gadget.seller) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot report your own listing.' });
    }

    const report = await Report.create({
      reporter: req.user._id,
      gadget: gadget._id,
      reportedUser: gadget.seller,
      reason,
      details: String(details).trim()
    });

    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          user: admin._id,
          type: 'report',
          title: 'New Suspicious Listing Report',
          message: `"${gadget.title}" was reported for: ${reason}.`,
          link: '/admin'
        })
      )
    );

    res.status(201).json({ message: 'Report submitted. Our campus safety team will review it.', report });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
