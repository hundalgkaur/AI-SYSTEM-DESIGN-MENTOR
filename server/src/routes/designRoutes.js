/**
 * Design Routes
 * Base path: /api/design   (mounted in routes/index.js)
 *
 * ─── HOW EXPRESS ROUTING WORKS ───────────────────────────────────────────────
 * When a request arrives, Express matches it against routes top-to-bottom and
 * stops at the first match. Each route has:
 *
 *   router.METHOD(path, ...middlewares, controller)
 *
 * Middlewares run left-to-right. `protect` always comes before the controller
 * so an unauthenticated request is rejected before any business logic runs.
 *
 * ─── ROUTE TABLE ─────────────────────────────────────────────────────────────
 *
 *   Method  Path                  Auth    Description
 *   ──────  ────────────────────  ──────  ────────────────────────────────────
 *   POST    /api/design           JWT     Generate a design (auto-saves it)
 *   POST    /api/design/save      JWT     Explicitly save a pre-generated design
 *   GET     /api/design/user      JWT     Fetch all designs for the logged-in user
 *   GET     /api/design           JWT     Alias for /api/design/user (backwards compat)
 *
 * ─── WHY SPECIFIC ROUTES BEFORE THE ROOT ────────────────────────────────────
 * `/save` and `/user` are declared BEFORE the root `/` route.
 * Express reads routes top-to-bottom. If `/` came first, a request to
 * `/save` would be caught by the root handler and never reach its own route.
 */

const express = require('express');
const router = express.Router();
const designController = require('../controllers/designController');
const { protect } = require('../middleware/authMiddleware');

// ── GET /api/design/shared/:token ────────────────────────────────────────────
// Public — no auth required.
// Returns the design entry for the share token (anyone with the link can view).
router.get('/shared/:token', designController.getSharedDesign);

// ── POST /api/design/save ────────────────────────────────────────────────────
// Explicitly save a design the client has already received.
// Body: { idea: string, result: object }
// The userId comes from the JWT — never from the body.
router.post('/save', protect, designController.saveDesign);

// ── POST /api/design/chat ─────────────────────────────────────────────────────
// Answer a follow-up question about a generated design.
// Body: { message: string, design: object, history: array }
router.post('/chat', protect, designController.chat);

// ── GET /api/design/user ─────────────────────────────────────────────────────
// Return all saved designs for the authenticated user, newest first.
// No body needed — identity comes entirely from the JWT.
router.get('/user', protect, designController.getUserDesigns);

// ── GET /api/design ──────────────────────────────────────────────────────────
// Backwards-compatible alias for /api/design/user.
router.get('/', protect, designController.listDesigns);

// ── POST /api/design/criticize ──────────────────────────────────────────────
// Identify potential weaknesses or bottlenecks in a design.
router.post('/criticize', protect, designController.criticize);

// ── POST /api/design/:id/share ───────────────────────────────────────────────
// Generate (or return) a share token for a design owned by the authenticated user.
// Returns: { shareToken, shareUrl }
router.post('/:id/share', protect, designController.generateShareLink);

// ── POST /api/design ─────────────────────────────────────────────────────────
// Generate a new design from an idea. Auto-saves on success.
// Body: { idea: string }
router.post('/', protect, designController.createDesignAnalysis);

module.exports = router;
