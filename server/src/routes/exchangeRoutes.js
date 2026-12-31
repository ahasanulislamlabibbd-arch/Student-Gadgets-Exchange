const express = require('express');
const ExchangeRequest = require('../models/ExchangeRequest');
const Gadget = require('../models/Gadget');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/exchanges
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const requests = await ExchangeRequest.find({
      $or: [{ requester: userId }, { owner: userId }]
    })
      .populate('requester', 'fullName university department isVerifiedStudent profilePicture')
      .populate('owner', 'fullName university department isVerifiedStudent profilePicture')
      .populate('requestedGadget', 'title brand model price condition images status university')
      .populate('offeredGadget', 'title brand model price condition images status university')
      .sort({ createdAt: -1 });

    const incoming = requests.filter((r) => String(r.owner._id) === String(userId));
    const outgoing = requests.filter((r) => String(r.requester._id) === String(userId));

    res.json({ requests, incoming, outgoing });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/exchanges
router.post('/', protect, async (req, res) => {
  try {
    const { requestedGadgetId, offeredGadgetId, message } = req.body;
    if (!requestedGadgetId || !offeredGadgetId || !message) {
      return res.status(400).json({
        message: 'Requested gadget, offered gadget, and exchange message are required.'
      });
    }

    if (requestedGadgetId === offeredGadgetId) {
      return res.status(400).json({ message: 'Cannot exchange a gadget with itself.' });
    }

    const [requestedGadget, offeredGadget] = await Promise.all([
      Gadget.findById(requestedGadgetId),
      Gadget.findById(offeredGadgetId)
    ]);

    if (!requestedGadget || !offeredGadget) {
      return res.status(404).json({ message: 'One or both gadgets could not be found.' });
    }

    if (String(requestedGadget.seller) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot request an exchange for your own gadget.' });
    }
    if (String(offeredGadget.seller) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You can only offer your own gadget in an exchange.' });
    }
    if (!requestedGadget.exchangeAvailable && requestedGadget.listingType !== 'exchange') {
      return res.status(400).json({ message: 'This gadget does not accept exchange offers.' });
    }
    if (requestedGadget.status !== 'available' || offeredGadget.status !== 'available') {
      return res.status(400).json({ message: 'Both gadgets must be currently available.' });
    }

    const duplicate = await ExchangeRequest.findOne({
      requester: req.user._id,
      requestedGadget: requestedGadget._id,
      offeredGadget: offeredGadget._id,
      status: { $in: ['Pending', 'Accepted'] }
    });
    if (duplicate) {
      return res.status(409).json({
        message: 'You already have an active exchange request for these gadgets.'
      });
    }

    const exchange = await ExchangeRequest.create({
      requester: req.user._id,
      owner: requestedGadget.seller,
      requestedGadget: requestedGadget._id,
      offeredGadget: offeredGadget._id,
      message: String(message).trim()
    });

    await createNotification({
      user: requestedGadget.seller,
      type: 'exchange',
      title: 'New Exchange Request',
      message: `${req.user.fullName} offered "${offeredGadget.title}" for your "${requestedGadget.title}".`,
      link: '/exchanges'
    });

    const populated = await ExchangeRequest.findById(exchange._id)
      .populate('requester', 'fullName university isVerifiedStudent profilePicture')
      .populate('owner', 'fullName university isVerifiedStudent profilePicture')
      .populate('requestedGadget', 'title brand model price condition images status')
      .populate('offeredGadget', 'title brand model price condition images status');

    res.status(201).json({
      message: 'Exchange request sent!',
      exchange: populated
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/exchanges/:id/status
router.patch('/:id/status', protect, async (req, res) => {
  try {
    const { status, responseNote = '' } = req.body;
    const validStatuses = ['Accepted', 'Rejected', 'Completed', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid exchange status.' });
    }

    const exchange = await ExchangeRequest.findById(req.params.id)
      .populate('requestedGadget')
      .populate('offeredGadget');

    if (!exchange) {
      return res.status(404).json({ message: 'Exchange request not found.' });
    }

    const userId = String(req.user._id);
    const isOwner = String(exchange.owner) === userId;
    const isRequester = String(exchange.requester) === userId;

    if (!isOwner && !isRequester) {
      return res.status(403).json({ message: 'Not authorized to update this exchange request.' });
    }

    if (status === 'Accepted' || status === 'Rejected') {
      if (!isOwner) {
        return res.status(403).json({ message: 'Only the gadget owner can accept or reject requests.' });
      }
      if (exchange.status !== 'Pending') {
        return res.status(400).json({ message: `Cannot ${status.toLowerCase()} a ${exchange.status} request.` });
      }
      exchange.status = status;
      exchange.responseNote = String(responseNote).trim();

      if (status === 'Accepted') {
        await Gadget.updateMany(
          { _id: { $in: [exchange.requestedGadget._id, exchange.offeredGadget._id] } },
          { status: 'reserved' }
        );
      }

      await createNotification({
        user: exchange.requester,
        type: 'exchange',
        title: `Exchange Request ${status}`,
        message: `Your exchange request for "${exchange.requestedGadget.title}" was ${status.toLowerCase()}.`,
        link: '/exchanges'
      });
    } else if (status === 'Cancelled') {
      if (!isRequester) {
        return res.status(403).json({ message: 'Only the requester can cancel this request.' });
      }
      if (!['Pending', 'Accepted'].includes(exchange.status)) {
        return res.status(400).json({ message: 'Only pending or accepted requests can be cancelled.' });
      }
      if (exchange.status === 'Accepted') {
        await Gadget.updateMany(
          { _id: { $in: [exchange.requestedGadget._id, exchange.offeredGadget._id] }, status: 'reserved' },
          { status: 'available' }
        );
      }
      exchange.status = 'Cancelled';
      exchange.responseNote = String(responseNote).trim();

      await createNotification({
        user: exchange.owner,
        type: 'exchange',
        title: 'Exchange Request Cancelled',
        message: `The exchange request for "${exchange.requestedGadget.title}" was cancelled.`,
        link: '/exchanges'
      });
    } else if (status === 'Completed') {
      if (exchange.status !== 'Accepted') {
        return res.status(400).json({ message: 'Only accepted exchanges can be marked completed.' });
      }
      exchange.status = 'Completed';
      exchange.completedAt = new Date();
      exchange.responseNote = String(responseNote).trim() || exchange.responseNote;

      await Gadget.updateMany(
        { _id: { $in: [exchange.requestedGadget._id, exchange.offeredGadget._id] } },
        { status: 'exchanged' }
      );

      await Transaction.create({
        buyer: exchange.requester,
        seller: exchange.owner,
        gadget: exchange.requestedGadget._id,
        type: 'exchange',
        amount: 0,
        paymentMethod: 'Gadget-for-Gadget Swap',
        notes: `Exchanged "${exchange.offeredGadget.title}" for "${exchange.requestedGadget.title}"`,
        status: 'completed'
      });

      const otherUser = isOwner ? exchange.requester : exchange.owner;
      await createNotification({
        user: otherUser,
        type: 'exchange',
        title: 'Exchange Completed!',
        message: `Your swap involving "${exchange.requestedGadget.title}" has been marked completed.`,
        link: '/exchanges'
      });
    }

    await exchange.save();

    const updated = await ExchangeRequest.findById(exchange._id)
      .populate('requester', 'fullName university department isVerifiedStudent profilePicture')
      .populate('owner', 'fullName university department isVerifiedStudent profilePicture')
      .populate('requestedGadget', 'title brand model price condition images status university')
      .populate('offeredGadget', 'title brand model price condition images status university');

    res.json({ message: `Exchange status updated to ${status}.`, exchange: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
