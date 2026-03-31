/**
 * App.js — routing only
 *
 * HOW ROUTING WORKS:
 * ──────────────────
 * <BrowserRouter>  wraps everything; watches the URL and re-renders on change
 * <Routes>         looks at the current URL and renders the first matching <Route>
 * <Route>          maps a path to a component
 * <Navigate>       immediately redirects (used to send / → /design)
 *
 * Route map:
 *   /            → redirect to /design
 *   /login       → LoginPage   (public)
 *   /signup      → SignupPage  (public)
 *   /design      → DesignPage  (protected — PrivateRoute checks the token)
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import PrivateRoute from './components/PrivateRoute';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DesignPage from './pages/DesignPage';
import DashboardPage from './pages/DashboardPage';
import SharedDesignPage from './pages/SharedDesignPage';
import './App.css';

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { fontSize: '0.875rem', maxWidth: '360px' },
          success: { iconTheme: { primary: '#4f46e5', secondary: '#fff' } },
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login"  element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <DashboardPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/design"
            element={
              <PrivateRoute>
                <DesignPage />
              </PrivateRoute>
            }
          />
          <Route path="/shared/:shareToken" element={<SharedDesignPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}
