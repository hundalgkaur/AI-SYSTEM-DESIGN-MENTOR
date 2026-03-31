/**
 * Design Model — In-Memory Store
 *
 * ─── WHAT THIS FILE IS ───────────────────────────────────────────────────────
 * A "model" is the data layer of the application. Its only job is to store
 * and retrieve data. It knows nothing about HTTP, routes, or business logic —
 * those live in the controller.
 *
 * In a production app you would replace this in-memory Map with a real
 * database (MongoDB, PostgreSQL, etc.) by rewriting only the two methods
 * below. The controller code never changes because it only calls `Design.save`
 * and `Design.findByUserId` — it doesn't care how they work internally.
 *
 * ─── DATA SHAPE ──────────────────────────────────────────────────────────────
 * Each saved design is an object with these fields:
 *
 *   id        {number}  Auto-incremented unique identifier
 *   userId    {number}  Foreign key — which user owns this design
 *                       (comes from req.user.id set by the JWT middleware)
 *   idea      {string}  The original prompt the user typed
 *   result    {object}  The full AI-generated design (architecture, services,
 *                       database tables, APIs, workflow) stored as JSON
 *   createdAt {string}  ISO 8601 timestamp (e.g. "2024-01-15T10:30:00.000Z")
 *
 * ─── STORAGE STRUCTURE ───────────────────────────────────────────────────────
 * We use a JavaScript Map where:
 *   key   = userId  (number)
 *   value = array of design objects for that user, newest first
 *
 * Example:
 *   Map {
 *     1 → [ { id:3, userId:1, idea:"...", ... }, { id:1, userId:1, ... } ],
 *     2 → [ { id:2, userId:2, idea:"...", ... } ]
 *   }
 */

const crypto = require('crypto');

// Primary store: userId → design[]
const designs = new Map();

// Secondary index: shareToken (UUID string) → design entry
// Allows O(1) public lookups without scanning every user's array.
const tokenIndex = new Map();

let nextId = 1;

const Design = {
  /**
   * save({ userId, idea, result })
   *
   * Persists a new design and returns the saved entry.
   *
   * HOW IT WORKS:
   *   1. Build the entry object, stamping it with an id and createdAt
   *   2. Initialise the user's bucket if this is their first design
   *   3. unshift() inserts at the front of the array so the newest
   *      design is always at index 0 (no sorting needed on reads)
   *   4. Return the entry so the controller can send it back in the response
   *
   * @param {number} userId  - From req.user.id (set by JWT middleware)
   * @param {string} idea    - The user's original prompt
   * @param {object} result  - The AI-generated design object
   * @returns {object}       - The full saved entry including id and createdAt
   */
  save({ userId, idea, result }) {
    const entry = {
      id: nextId++,
      userId,
      idea,
      result,
      createdAt: new Date().toISOString(),
    };
    if (!designs.has(userId)) designs.set(userId, []);
    designs.get(userId).unshift(entry);
    return entry;
  },

  /**
   * findByUserId(userId)
   *
   * Returns all designs belonging to the given user, newest first.
   * Returns an empty array (not null/undefined) if the user has none —
   * this keeps controller code simple (no null checks needed).
   *
   * @param {number} userId
   * @returns {object[]}
   */
  findByUserId(userId) {
    return designs.get(userId) || [];
  },

  /**
   * attachShareToken(entryId, userId)
   *
   * Generates a UUID share token for the given design and stores it in the
   * secondary tokenIndex for O(1) public lookups. Idempotent — if the entry
   * already has a token the same one is returned unchanged.
   *
   * @param {number} entryId  - The design's id
   * @param {number} userId   - The owning user's id (needed to locate the entry)
   * @returns {object|null}   - The updated entry, or null if not found
   */
  attachShareToken(entryId, userId) {
    const userDesigns = designs.get(userId) || [];
    const entry = userDesigns.find(d => d.id === entryId);
    if (!entry) return null;
    if (entry.shareToken) return entry; // idempotent
    entry.shareToken = crypto.randomUUID();
    tokenIndex.set(entry.shareToken, entry);
    return entry;
  },

  /**
   * findByShareToken(token)
   *
   * Returns the design entry associated with the given share token, or null
   * if the token is unknown. No auth required — this is used by the public
   * shared-design view.
   *
   * @param {string} token
   * @returns {object|null}
   */
  findByShareToken(token) {
    return tokenIndex.get(token) || null;
  },
};

module.exports = Design;
