/**
 * PrivateRoute
 *
 * A wrapper component that guards routes requiring authentication.
 *
 * HOW IT WORKS:
 *   - While the session is still being restored from localStorage → show nothing
 *   - If token exists (user is logged in)  → render the protected page
 *   - If token is null (not logged in)     → redirect to /login
 *
 * Usage in App.js:
 *   <Route path="/design" element={<PrivateRoute><DesignPage /></PrivateRoute>} />
 *
 * The <Navigate> component from react-router-dom performs the redirect.
 * `replace` replaces the current history entry so pressing Back after
 * being redirected doesn't loop the user back to /login.
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PrivateRoute({ children }) {
  const { token, loading } = useAuth();

  // Still reading localStorage — render nothing to avoid flash
  if (loading) return null;

  // Not logged in — send to login page
  if (!token) return <Navigate to="/login" replace />;

  // Logged in — render the protected page
  return children;
}
