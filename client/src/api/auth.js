/**
 * Auth API
 *
 * Centralises all HTTP calls related to authentication.
 * Components never call axios directly — they import from here.
 * If the backend URL or payload shape changes, this is the only file to update.
 */

import axios from 'axios';

export async function signup(name, email, password) {
  const res = await axios.post('/api/auth/signup', { name, email, password });
  return res.data.data; // { token, user }
}

export async function login(email, password) {
  const res = await axios.post('/api/auth/login', { email, password });
  return res.data.data; // { token, user }
}
