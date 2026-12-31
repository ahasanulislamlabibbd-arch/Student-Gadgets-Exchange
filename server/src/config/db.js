const mongoose = require('mongoose');

let memoryServer = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return { mode: 'connected' };
  }

  if (global.__cghDbPromise) {
    return global.__cghDbPromise;
  }

  global.__cghDbPromise = (async () => {
    const isVercel = Boolean(process.env.VERCEL);
    const mongoUri = process.env.MONGO_URI || (!isVercel ? 'mongodb://127.0.0.1:27017/campus_gadget_hub' : '');
    const useInMemory = !isVercel && process.env.USE_IN_MEMORY_DB === 'true';

    if (isVercel && !mongoUri) {
      global.__cghDbPromise = null;
      throw new Error(
        'MONGO_URI environment variable is not set. Add your MongoDB Atlas URI in Vercel Project Settings -> Environment Variables.'
      );
    }

    if (!useInMemory && mongoUri) {
      try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        console.log(`MongoDB connected: ${mongoose.connection.host}`);
        return { mode: 'mongodb', uri: mongoUri };
      } catch (err) {
        if (isVercel || process.env.NODE_ENV === 'production') {
          global.__cghDbPromise = null;
          throw err;
        }
        console.warn(`Local MongoDB unavailable (${err.message}). Falling back to in-memory MongoDB...`);
      }
    }

    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log(`In-memory MongoDB started: ${uri}`);
    return { mode: 'memory', uri };
  })();

  return global.__cghDbPromise;
}

async function disconnectDB() {
  global.__cghDbPromise = null;
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
