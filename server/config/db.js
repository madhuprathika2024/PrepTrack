const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the URI from .env
 * We call this once at server startup and Mongoose maintains the connection pool.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(`❌ MongoDB connection error: ${err.message}`);
    // Exit the process — if DB fails, the app cannot serve real data
    process.exit(1);
  }
};

module.exports = connectDB;
