/**
 * Auth Controller
 *
 * Responsibilities:
 *   - Read and validate data from req.body
 *   - Call the auth service
 *   - Send the HTTP response
 *
 * It does NOT contain business logic (that lives in authService).
 * Keeping controllers thin makes them easy to read and maintain.
 */

const authService = require('../services/authService');
const { AppError } = require('../utils/errorHandler');

const authController = {
  /**
   * POST /api/auth/signup
   *
   * Expected body: { name, email, password }
   * Returns:       { success, data: { token, user } }
   */
  async signup(req, res, next) {
    try {
      const { name, email, password } = req.body;

      // Input validation — keep it simple here, authService handles business rules
      if (!name || !email || !password) {
        throw new AppError('name, email, and password are required', 400);
      }

      if (password.length < 6) {
        throw new AppError('Password must be at least 6 characters', 400);
      }

      const result = await authService.signup({ name, email, password });

      res.status(201).json({ success: true, data: result });
    } catch (err) {
      next(err); // passes to the global errorHandler in utils/errorHandler.js
    }
  },

  /**
   * POST /api/auth/login
   *
   * Expected body: { email, password }
   * Returns:       { success, data: { token, user } }
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw new AppError('email and password are required', 400);
      }

      const result = await authService.login({ email, password });

      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = authController;
