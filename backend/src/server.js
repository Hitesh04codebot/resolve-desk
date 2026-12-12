// Application entry point: connects to MongoDB and starts the Express HTTP server.
// Executed via npm start or npm run dev.
const env = require('./config/env');
const { connectDatabase } = require('./config/db');
const app = require('./app');

async function startServer() {
  await connectDatabase(env.mongodbUri);
  app.listen(env.port, () => {
    console.log(`ResolveDesk API listening on port ${env.port}`);
  });
}

startServer();
