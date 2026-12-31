const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { uploadDir } = require('./middleware/upload');

const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const gadgetRoutes = require('./routes/gadgetRoutes');
const exchangeRoutes = require('./routes/exchangeRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');

function applyStandardMiddleware(app) {
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
    : [];

  for (const host of [process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    if (host) {
      allowedOrigins.push(host.startsWith('http') ? host : `https://${host}`);
    }
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
          /^https:\/\/[a-z0-9.-]+\.vercel\.app$/i.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api', apiLimiter);

  app.use('/uploads', express.static(uploadDir));
  app.use('/assets', express.static(path.join(__dirname, '..', 'public-assets')));
}

function attachErrorHandler(app) {
  // Error handler (including multer file errors)
  app.use((err, _req, res, _next) => {
    const status = err.status || 400;
    res.status(status).json({ message: err.message || 'An unexpected server error occurred.' });
  });
}

function createApp() {
  const app = express();
  applyStandardMiddleware(app);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Campus Gadget Hub API', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/gadgets', gadgetRoutes);
  app.use('/api/exchanges', exchangeRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/admin', adminRoutes);

  attachErrorHandler(app);
  return app;
}

module.exports = { createApp, applyStandardMiddleware, attachErrorHandler };
