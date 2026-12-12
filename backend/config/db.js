import mongoose from 'mongoose';

let cachedConnection = null;
let cachedPromise = null;
export let lastDbError = null;

export const connectDB = async () => {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    lastDbError = null;
    return cachedConnection;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    lastDbError = 'MONGO_URI environment variable is not configured.';
    console.error('[MongoDB Configuration Error]: MONGO_URI is missing.');
    return null;
  }

  // Clear stale promise if connection was closed/disconnected
  if (mongoose.connection.readyState === 0) {
    cachedPromise = null;
    cachedConnection = null;
  }

  // Reuse in-flight connection attempt so concurrent requests wait cleanly
  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => {
        cachedConnection = conn;
        lastDbError = null;
        console.log(`[MongoDB Connected]: ${conn.connection.host} (${conn.connection.name})`);
        return conn;
      })
      .catch((error) => {
        cachedPromise = null;
        cachedConnection = null;
        lastDbError = error.message;
        console.error(`[MongoDB Connection Error]: ${error.message}`);
        return null;
      });
  }

  return cachedPromise;
};
