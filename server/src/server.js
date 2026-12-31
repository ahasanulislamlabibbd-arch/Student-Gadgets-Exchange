require('dotenv').config();
const { connectDB } = require('./config/db');
const { createApp } = require('./app');
const { seedIfEmpty } = require('./seed/seedData');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await connectDB();
    await seedIfEmpty();

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`Campus Gadget Hub API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
