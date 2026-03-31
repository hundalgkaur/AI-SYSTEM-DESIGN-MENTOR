/**
 * Auth Middleware — JWT Verification
 *
 * HOW MIDDLEWARE WORKS IN EXPRESS:
 * ─────────────────────────────────
 * Every incoming request travels through a "pipeline" of functions before
 * reaching the route handler. Each function in the pipeline has the signature:
 *
 *   (req, res, next) => { ... }
 *
 *   req  — the incoming request (headers, body, params, etc.)
 *   res  — the outgoing response (you can send a reply from here)
 *   next — a function that passes control to the NEXT step in the pipeline
 *
 * If you call next()          → the request moves forward to the route handler
 * If you call res.json(...)   → the request stops here (you replied early)
 * If you call next(err)       → the request jumps to the global error handler
 *
 * PIPELINE FOR A PROTECTED ROUTE:
 *
 *   Request
 *     │
 *     ▼
 *   express.json()       ← parses the body
 *     │
 *     ▼
 *   protect()            ← THIS FILE — checks the JWT
 *     │ (token valid)
 *     ▼
 *   designController     ← finally reaches the real handler
 *     │
 *     ▼
 *   Response
 *
 * If the token is missing or invalid, protect() sends a 401 and the
 * request never reaches the controller.
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');
const { AppError } = require('../utils/errorHandler');

/**
 * protect
 *
 * Usage in a route file:
 *   const { protect } = require('../middleware/authMiddleware');
 *   router.post('/', protect, designController.createDesignAnalysis);
 *
 * What it does, step by step:
 *   1. Read the Authorization header
 *   2. Extract the token from "Bearer <token>"
 *   3. Verify + decode the token using the JWT secret
 *   4. Load the matching user from the store
 *   5. Attach the user to req.user so route handlers can use it
 *   6. Call next() to continue to the route handler
 */
async function protect(req, res, next) {
  try {
    // ── Step 1: Read the Authorization header ──────────────────────────────
    // The client sends: Authorization: Bearer eyJhbGci...
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided. Please log in.', 401);
    }

    // ── Step 2: Extract the raw token string ───────────────────────────────
    // "Bearer eyJhbGci..." → "eyJhbGci..."
    const token = authHeader.split(' ')[1];

    // ── Step 3: Verify and decode the token ────────────────────────────────
    // jwt.verify does two things at once:
    //   a) Checks the signature — was this token signed with OUR secret?
    //      If someone tampered with the payload, the signature won't match.
    //   b) Checks the expiry — is the token still within its valid window?
    // If either check fails it throws an error (caught by the catch block).
    const decoded = jwt.verify(token, config.jwtSecret);
    // decoded is now: { id: 1, iat: 1234567890, exp: 1235172690 }

    // ── Step 4: Load the user from the store ───────────────────────────────
    // We use the id from the token to fetch fresh user data.
    // This also catches the case where a user was deleted after the token
    // was issued — their id will no longer exist in the store.
    const user = User.findById(decoded.id);
    if (!user) {
      throw new AppError('User belonging to this token no longer exists.', 401);
    }

    // ── Step 5: Attach user to the request ─────────────────────────────────
    // Any handler that runs after this middleware can read req.user
    // to know who made the request — without querying the store again.
    req.user = { id: user.id, name: user.name, email: user.email };

    // ── Step 6: Pass control to the next handler ───────────────────────────
    next();
  } catch (err) {
    // jwt.verify throws specific error types we can give friendly messages for
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('Your session has expired. Please log in again.', 401));
    }
    if (err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token. Please log in again.', 401));
    }
    next(err); // any other error (e.g. AppError from above)
  }
}

module.exports = { protect };
