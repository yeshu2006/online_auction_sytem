const mongoose = require('mongoose');

let connectionPromise = null;

/**
 * Connects to MongoDB Atlas using MONGO_URI and caches the in-flight promise
 * so both persistent servers (Render) and serverless runtimes (Vercel) connect safely.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is missing in environment variables');
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, {
        dbName: process.env.MONGO_DB_NAME || 'online_auction_system',
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }

  return connectionPromise;
};

module.exports = connectDB;
