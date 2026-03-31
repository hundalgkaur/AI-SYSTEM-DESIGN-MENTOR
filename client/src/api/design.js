/**
 * Design API
 *
 * Centralises HTTP calls related to system designs.
 * The axios interceptor in DesignPage already attaches the JWT to every
 * request, so these functions don't need to add headers manually.
 */

import axios from 'axios';

export async function fetchDesigns(token) {
  const res = await axios.get('/api/design', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.data; // design[]
}

/**
 * saveDesign(idea, result)
 *
 * Calls POST /api/design/save to persist a generated design.
 * The JWT is attached automatically by the axios interceptor set up in
 * DesignPage — the backend reads req.user.id from it to link the design
 * to the correct user (we never send userId in the body).
 *
 * @param {string} idea   - The original prompt
 * @param {object} result - The AI-generated design object
 * @returns {object}      - The saved entry ({ id, userId, idea, result, createdAt })
 */
export async function saveDesign(idea, result) {
  const res = await axios.post('/api/design/save', { idea, result });
  return res.data.data;
}

/**
 * generateShareLink(designId, token)
 *
 * Calls POST /api/design/:id/share to create (or retrieve) a share token.
 * Returns { shareToken, shareUrl }.
 */
export async function generateShareLink(designId, token) {
  const res = await axios.post(`/api/design/${designId}/share`, {}, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.data; // { shareToken, shareUrl }
}

/**
 * chatWithDesign(message, design, history)
 *
 * Sends a follow-up question about the current design to the AI.
 * The JWT is attached by the axios interceptor in DesignPage.
 *
 * @param {string} message   - The user's question
 * @param {object} design    - The full design object (idea + result)
 * @param {array}  history   - Prior messages [{ role, content }]
 * @returns {string}         - The AI's answer
 */
export async function chatWithDesign(message, design, history) {
  const res = await axios.post('/api/design/chat', { message, design, history });
  return res.data.data.answer;
}

/**
 * getSharedDesign(shareToken)
 *
 * Public fetch — no auth header needed.
 * Returns the design entry for the given share token.
 */
export async function getSharedDesign(shareToken) {
  const res = await axios.get(`/api/design/shared/${shareToken}`);
  return res.data.data;
}

/**
 * criticizeDesign(idea, result)
 *
 * Calls POST /api/design/criticize to identify potential weaknesses in the design.
 * Returns an array of strings.
 */
export async function criticizeDesign(idea, result) {
  const res = await axios.post('/api/design/criticize', { idea, result });
  return res.data.data;
}
