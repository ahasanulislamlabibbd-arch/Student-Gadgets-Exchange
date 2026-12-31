const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// GET /api/messages/conversations
router.get('/conversations', protect, async (req, res) => {
  try {
    const userId = String(req.user._id);
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate('participants', 'fullName university department isVerifiedStudent profilePicture')
      .populate('gadget', 'title price images status')
      .sort({ lastMessageAt: -1 })
      .lean();

    const formatted = conversations.map((conv) => {
      const otherParticipant = conv.participants.find((p) => String(p._id) !== userId) || conv.participants[0];
      const unreadMap = conv.unreadCounts || {};
      const unreadCount = unreadMap[userId] || 0;
      return {
        ...conv,
        otherParticipant,
        unreadCount
      };
    });

    const totalUnread = formatted.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    res.json({ conversations: formatted, totalUnread });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/messages/conversations
router.post('/conversations', protect, async (req, res) => {
  try {
    const { recipientId, gadgetId = null, initialMessage = '' } = req.body;
    if (!recipientId) {
      return res.status(400).json({ message: 'Recipient is required.' });
    }
    if (String(recipientId) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot start a conversation with yourself.' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient user not found.' });
    }

    const query = {
      participants: { $all: [req.user._id, recipientId] }
    };
    if (gadgetId) {
      query.gadget = gadgetId;
    }

    let conversation = await Conversation.findOne(query);
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        gadget: gadgetId || null,
        unreadCounts: { [String(req.user._id)]: 0, [String(recipientId)]: 0 }
      });
    }

    if (initialMessage && String(initialMessage).trim()) {
      const content = String(initialMessage).trim();
      await Message.create({
        conversation: conversation._id,
        sender: req.user._id,
        receiver: recipientId,
        content
      });
      conversation.lastMessage = content;
      conversation.lastMessageAt = new Date();
      conversation.lastMessageSender = req.user._id;
      const prevUnread = conversation.unreadCounts.get(String(recipientId)) || 0;
      conversation.unreadCounts.set(String(recipientId), prevUnread + 1);
      await conversation.save();

      await createNotification({
        user: recipientId,
        type: 'message',
        title: `New message from ${req.user.fullName}`,
        message: content.slice(0, 120),
        link: `/messages?conversationId=${conversation._id}`
      });
    }

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'fullName university department isVerifiedStudent profilePicture')
      .populate('gadget', 'title price images status')
      .lean();

    const otherParticipant =
      populated.participants.find((p) => String(p._id) !== String(req.user._id)) || populated.participants[0];

    res.status(201).json({
      conversation: { ...populated, otherParticipant, unreadCount: 0 }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/messages/conversations/:conversationId
router.get('/conversations/:conversationId', protect, async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId)
      .populate('participants', 'fullName university department isVerifiedStudent profilePicture')
      .populate('gadget', 'title price images status');

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const userId = String(req.user._id);
    const isParticipant = conversation.participants.some((p) => String(p._id) === userId);
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to view this conversation.' });
    }

    await Message.updateMany(
      { conversation: conversation._id, receiver: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    if ((conversation.unreadCounts.get(userId) || 0) > 0) {
      conversation.unreadCounts.set(userId, 0);
      await conversation.save();
    }

    const messages = await Message.find({ conversation: conversation._id })
      .populate('sender', 'fullName profilePicture')
      .sort({ createdAt: 1 });

    res.json({ conversation, messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/messages/conversations/:conversationId
router.post('/conversations/:conversationId', protect, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !String(content).trim()) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const userId = String(req.user._id);
    const isParticipant = conversation.participants.some((p) => String(p) === userId);
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to send messages in this conversation.' });
    }

    const receiverId = conversation.participants.find((p) => String(p) !== userId) || req.user._id;
    const text = String(content).trim();

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      receiver: receiverId,
      content: text
    });

    conversation.lastMessage = text;
    conversation.lastMessageAt = new Date();
    conversation.lastMessageSender = req.user._id;
    const currentUnread = conversation.unreadCounts.get(String(receiverId)) || 0;
    conversation.unreadCounts.set(String(receiverId), currentUnread + 1);
    conversation.unreadCounts.set(userId, 0);
    await conversation.save();

    await createNotification({
      user: receiverId,
      type: 'message',
      title: `New message from ${req.user.fullName}`,
      message: text.slice(0, 120),
      link: `/messages?conversationId=${conversation._id}`
    });

    const populated = await Message.findById(message._id).populate('sender', 'fullName profilePicture');
    res.status(201).json({ message: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
