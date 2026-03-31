const express = require('express');
const router = express.Router();
const authRoutes = require('./authRoutes');
const designRoutes = require('./designRoutes');

/**
 * Main router
 * Combines all route modules
 */

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'AI System Design Mentor API is running',
    timestamp: new Date().toISOString(),
  });
});

// Auth routes
router.use('/auth', authRoutes);

// Design routes
router.use('/design', designRoutes);

module.exports = router;
