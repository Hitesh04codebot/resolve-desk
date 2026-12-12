// Reads and validates required environment variables at startup.
// Called by server.js, db.js, and auth utilities.
const dotenv = require('dotenv');

dotenv.config();

const REQUIRED_IN_ALL = ['JWT_SECRET'];
const REQUIRED_OUTSIDE_TEST = ['MONGODB_URI'];

function loadEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const missing = [...REQUIRED_IN_ALL];

  if (nodeEnv !== 'test') {
    missing.push(...REQUIRED_OUTSIDE_TEST);
  }

  for (const key of missing) {
    if (!process.env[key]) {
      console.error(`Missing required environment variable: ${key}`);
      process.exit(1);
    }
  }

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv,
    mongodbUri: process.env.MONGODB_URI || '',
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173'
  };
}

module.exports = loadEnv();
