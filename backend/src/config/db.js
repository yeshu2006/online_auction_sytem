const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas using MONGO_URI.
 * Uses MONGO_DB_NAME so the connection works cleanly even if MONGO_URI ends with '/'.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is missing in environment variables');
  }

  const conn = await mongoose.connect(uri, {
    dbName: process.env.MONGO_DB_NAME || 'online_auction_system',
  });

  console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
  return conn;
};

module.exports = connectDB;
