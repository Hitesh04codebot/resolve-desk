// Connects Mongoose to MongoDB using the configured URI.
// Called by server.js before starting the HTTP listener.
const mongoose = require('mongoose');

async function connectDatabase(uri) {
  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected');
  } catch (err) {
    // Log a clear message without printing the URI or credentials.
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = { connectDatabase };
