// Main API router mounting all v1 module routes and the health check endpoint.
// Mounted at /api/v1 in app.js.
const express = require('express');
const mongoose = require('mongoose');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const categoryRoutes = require('./category.routes');
const ticketRoutes = require('./ticket.routes');
const commentRoutes = require('./comment.routes');
const dashboardRoutes = require('./dashboard.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  if (!isConnected) {
    return res.status(503).json({ status: 'error', db: 'disconnected' });
  }
  return res.status(200).json({ status: 'ok', db: 'connected' });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/tickets', ticketRoutes);
router.use('/comments', commentRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
