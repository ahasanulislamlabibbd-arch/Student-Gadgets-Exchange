const { connectDB } = require('../server/src/config/db');
const { createApp } = require('../server/src/app');
const { seedIfEmpty } = require('../server/src/seed/seedData');
const { handleDemoCatalogRequest } = require('../server/src/seed/demoCatalog');

const app = createApp();

module.exports = async function handler(req, res) {
  if (req.url && req.url.startsWith('/api/health')) {
    return res.status(200).json({
      status: 'ok',
      service: 'Campus Gadget Hub API',
      databaseConfigured: Boolean(process.env.MONGO_URI),
      timestamp: new Date().toISOString()
    });
  }

  if (!process.env.MONGO_URI && handleDemoCatalogRequest(req, res)) {
    return;
  }

  try {
    await connectDB();
    if (!global.__cghSeedPromise) {
      global.__cghSeedPromise = seedIfEmpty().catch((seedErr) => {
        global.__cghSeedPromise = null;
        throw seedErr;
      });
    }
    await global.__cghSeedPromise;
    return app(req, res);
  } catch (err) {
    console.error('Vercel API error:', err.message);
    return res.status(503).json({
      message: err.message || 'Database connection unavailable.'
    });
  }
};
