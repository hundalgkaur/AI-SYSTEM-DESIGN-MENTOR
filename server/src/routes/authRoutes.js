/**
 * Auth Routes
 *
 * Maps HTTP method + path to the correct controller function.
 * This file is intentionally thin — no logic, just routing.
 *
 * Mounted at /api/auth (see routes/index.js), so the full paths are:
 *   POST /api/auth/signup
 *   POST /api/auth/login
 */

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/signup', authController.signup);
router.post('/login', authController.login);

module.exports = router;
