import mongoose from 'mongoose';

const DEFAULT_URI =
  'mongodb+srv://harsh_vaghela:Harsh_2008@cluster0.n6te9ga.mongodb.net/vastrika?retryWrites=true&w=majority&appName=Cluster0';

let cachedConnection = null;
let cachedPromise = null;

export const connectDB = async () => {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  // Clear stale promise if connection was closed/disconnected
  if (mongoose.connection.readyState === 0) {
    cachedPromise = null;
    cachedConnection = null;
  }

  // Reuse in-flight connection attempt so concurrent requests wait cleanly
  if (!cachedPromise) {
    const uri = process.env.MONGO_URI || DEFAULT_URI;
    cachedPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        cachedConnection = conn;
        console.log(`[MongoDB Connected]: ${conn.connection.host} (${conn.connection.name})`);
        return conn;
      })
      .catch((error) => {
        cachedPromise = null;
        cachedConnection = null;
        console.error(`[MongoDB Connection Error]: ${error.message}`);
        return null;
      });
  }

  return cachedPromise;
};
