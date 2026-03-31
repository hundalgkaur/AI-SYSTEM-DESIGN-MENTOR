/**
 * Auth Service
 *
 * Contains the pure business logic for authentication:
 *   signup  → validate input, hash password, save user, return token
 *   login   → find user, compare password, return token
 *
 * This layer never touches req/res — that is the controller's job.
 * Keeping business logic here makes it easy to test and reuse.
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');
const { AppError } = require('../utils/errorHandler');

// How many times bcrypt scrambles the password. 10–12 is the production sweet spot.
// Higher = more secure but slower. 10 rounds ≈ 100ms on a modern CPU.
const SALT_ROUNDS = 10;

/**
 * generateToken
 * Signs a JWT that contains the user's id.
 * The token expires according to JWT_EXPIRES_IN in .env (default 7 days).
 *
 * Anyone who has this token can prove they are that user — keep it secret.
 */
function generateToken(userId) {
  return jwt.sign(
    { id: userId },          // payload stored inside the token
    config.jwtSecret,        // secret key used to sign & verify
    { expiresIn: config.jwtExpiresIn }
  );
}

/**
 * signup
 * 1. Check that the email is not already taken.
 * 2. Hash the password with bcrypt (never store plaintext).
 * 3. Save the user.
 * 4. Return a JWT so the user is immediately logged in after registering.
 */
async function signup({ name, email, password }) {
  // Prevent duplicate accounts
  const existing = User.findByEmail(email);
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  // bcrypt.hash generates a random salt internally and returns the hash.
  // The salt is embedded in the hash string, so we don't need to store it separately.
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const user = User.create({ name, email, password: hashedPassword });
  const token = generateToken(user.id);

  // Never return the password hash to the client
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email },
  };
}

/**
 * login
 * 1. Find the user by email.
 * 2. Use bcrypt.compare to safely check the password against the stored hash.
 *    bcrypt.compare is timing-safe — it prevents timing attacks.
 * 3. Return a fresh JWT on success.
 */
async function login({ email, password }) {
  const user = User.findByEmail(email);
  if (!user) {
    // Use a generic message to avoid leaking whether the email exists
    throw new AppError('Invalid email or password', 401);
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateToken(user.id);

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email },
  };
}

module.exports = { signup, login };
