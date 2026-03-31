/**
 * User Model — In-Memory Store
 *
 * Acts as a simple database for users. Each user is stored as an object in
 * a Map keyed by their email address (emails are unique identifiers).
 *
 * Shape of a user object:
 *   { id, name, email, password }   ← password is always the bcrypt hash, never plaintext
 *
 * Swap this out for a real DB (MongoDB/PostgreSQL) by replacing the four
 * methods below without changing anything else in the codebase.
 */

// In-memory store: email → user object
const users = new Map();
let nextId = 1;

const User = {
  /**
   * Persist a new user and return the saved object.
   * The caller is responsible for hashing the password before calling this.
   */
  create({ name, email, password }) {
    const user = { id: nextId++, name, email, password };
    users.set(email, user);
    return user;
  },

  /**
   * Look up a user by email. Returns undefined if not found.
   */
  findByEmail(email) {
    return users.get(email);
  },

  /**
   * Look up a user by id. Returns undefined if not found.
   */
  findById(id) {
    for (const user of users.values()) {
      if (user.id === id) return user;
    }
    return undefined;
  },
};

module.exports = User;
