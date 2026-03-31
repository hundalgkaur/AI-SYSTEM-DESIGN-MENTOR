/**
 * AuthContext
 *
 * WHAT IS CONTEXT?
 * ────────────────
 * Normally, to share data between components you have to pass it down as
 * props through every level of the tree ("prop drilling"). Context skips
 * all that — any component in the tree can read from it directly.
 *
 * This context stores three things:
 *   user  — the logged-in user object ({ id, name, email }), or null
 *   token — the JWT string, or null
 *   Two functions: loginUser() and logoutUser()
 *
 * HOW TOKEN PERSISTENCE WORKS:
 * ─────────────────────────────
 * localStorage survives page refreshes and browser restarts.
 * On mount (useEffect with []) we read whatever was saved last time
 * and restore the session — so the user stays logged in across reloads.
 *
 * FLOW:
 *   Signup/Login success
 *     → loginUser(token, user) called
 *     → token saved to localStorage
 *     → user + token set in state
 *     → every consumer of the context re-renders with the new values
 *
 *   Logout
 *     → logoutUser() called
 *     → localStorage cleared
 *     → state reset to null
 *     → PrivateRoute sees token === null → redirects to /login
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true); // true while restoring session

  // Restore session from localStorage on first load
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser  = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  function loginUser(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setToken(token);
    setUser(user);
  }

  function logoutUser() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook — components call useAuth() instead of useContext(AuthContext)
export function useAuth() {
  return useContext(AuthContext);
}
