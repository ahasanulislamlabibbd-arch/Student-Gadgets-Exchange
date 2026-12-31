const Notification = require('../models/Notification');

async function createNotification({ user, type = 'system', title, message, link = '/dashboard' }) {
  try {
    if (!user) return null;
    return await Notification.create({ user, type, title, message, link });
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

module.exports = { createNotification };
