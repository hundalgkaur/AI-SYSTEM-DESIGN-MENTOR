/**
 * Design Controller
 *
 * ─── WHAT A CONTROLLER DOES ──────────────────────────────────────────────────
 * A controller sits between the route (URL) and the model (data).
 * Its only jobs are:
 *   1. Read data from the request  (req.body, req.user, req.params)
 *   2. Validate that data
 *   3. Call a service or model
 *   4. Send the HTTP response
 *
 * It does NOT contain business logic (that lives in services) and does NOT
 * talk to the database directly (that's the model's job).
 *
 * ─── HOW req.user IS SET ─────────────────────────────────────────────────────
 * Every protected route is guarded by the `protect` middleware (authMiddleware.js).
 * That middleware:
 *   1. Reads the JWT from the Authorization header
 *   2. Verifies and decodes it
 *   3. Looks up the user in the store
 *   4. Attaches them to `req.user = { id, name, email }`
 *
 * So by the time any controller method below runs, `req.user.id` already
 * contains the authenticated user's id. We never trust a userId from
 * the request body — only from the verified token.
 *
 * ─── ERROR HANDLING PATTERN ──────────────────────────────────────────────────
 * All methods are wrapped in try/catch. On error, we call `next(error)`.
 * This passes the error to the global errorHandler middleware (errorHandler.js),
 * which formats and sends the response. We never call res.json() in a catch
 * block — that keeps error formatting in one place.
 */

const designService = require('../services/designService');
const Design = require('../models/Design');
const { AppError } = require('../utils/errorHandler');
const logger = require('../utils/logger');
const config = require('../config');

class DesignController {
  /**
   * POST /api/design
   *
   * Generate a system design from an idea AND auto-save it.
   * This is the main "generate" action — one request does both steps.
   *
   * Request body : { idea: string }
   * Response     : { success: true, data: <design object> }
   */
  async createDesignAnalysis(req, res, next) {
    try {
      const { idea } = req.body;

      if (!idea || typeof idea !== 'string' || idea.trim().length === 0) {
        throw new AppError('Please provide a valid design idea', 400);
      }
      if (idea.length > 5000) {
        throw new AppError('Idea is too long. Maximum 5000 characters allowed', 400);
      }

      logger.info('Received design generation request');

      const design = await designService.generateDesign(idea);

      // Auto-save after generation so the dashboard always reflects reality
      Design.save({ userId: req.user.id, idea: idea.trim(), result: design });

      res.status(200).json({ success: true, data: design });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/design/save
   *
   * Explicitly save a design that has already been generated.
   * Use case: the client generated a design and now the user clicks "Save".
   *
   * Request body : { idea: string, result: object }
   * Response     : { success: true, data: <saved entry> }
   */
  async saveDesign(req, res, next) {
    try {
      const { idea, result } = req.body;

      if (!idea || typeof idea !== 'string' || idea.trim().length === 0) {
        throw new AppError('idea is required and must be a non-empty string', 400);
      }

      if (!result || typeof result !== 'object' || Array.isArray(result)) {
        throw new AppError('result is required and must be a JSON object', 400);
      }

      const savedEntry = Design.save({
        userId: req.user.id,
        idea: idea.trim(),
        result,
      });

      logger.info(`Design saved for user ${req.user.id}`);

      res.status(201).json({
        success: true,
        data: savedEntry,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/design/user
   *
   * Return every design saved by the currently logged-in user.
   */
  async getUserDesigns(req, res, next) {
    try {
      const userDesigns = Design.findByUserId(req.user.id);

      res.status(200).json({
        success: true,
        count: userDesigns.length,
        data: userDesigns,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/design
   *
   * Alias kept for backwards compatibility — same as GET /api/design/user.
   */
  async listDesigns(req, res, next) {
    try {
      const designs = Design.findByUserId(req.user.id);
      res.status(200).json({ success: true, data: designs });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/design/chat
   *
   * Answer a follow-up question about a previously generated design.
   */
  async chat(req, res, next) {
    try {
      const { message, design, history = [] } = req.body;

      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        throw new AppError('message is required', 400);
      }
      if (!design || typeof design !== 'object') {
        throw new AppError('design context is required', 400);
      }
      if (message.trim().length > 500) {
        throw new AppError('Message is too long. Maximum 500 characters.', 400);
      }

      const answer = await designService.chatWithDesign(design, history, message.trim());

      res.status(200).json({ success: true, data: { answer } });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/design/:id/share
   *
   * Generate (or return an existing) share token for a design.
   */
  async generateShareLink(req, res, next) {
    try {
      const entryId = parseInt(req.params.id, 10);
      if (!entryId) throw new AppError('Invalid design id', 400);

      const entry = Design.attachShareToken(entryId, req.user.id);
      if (!entry) throw new AppError('Design not found', 404);

      const shareUrl = `${config.frontendUrl}/shared/${entry.shareToken}`;

      res.status(200).json({
        success: true,
        data: { shareToken: entry.shareToken, shareUrl },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/design/shared/:token
   *
   * Public endpoint — no auth required.
   */
  async getSharedDesign(req, res, next) {
    try {
      const { token } = req.params;
      const entry = Design.findByShareToken(token);
      if (!entry) throw new AppError('Shared design not found', 404);

      const { userId, ...publicEntry } = entry;
      res.status(200).json({ success: true, data: publicEntry });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/design/criticize
   *
   * Identify potential weaknesses or bottlenecks in a design.
   */
  async criticize(req, res, next) {
    try {
      const { idea, result } = req.body;

      if (!result || typeof result !== 'object') {
        throw new AppError('design result is required', 400);
      }

      logger.info('Received design criticism request');

      const criticism = await designService.criticizeDesign({ idea, result });

      res.status(200).json({ success: true, data: criticism });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DesignController();
