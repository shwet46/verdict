import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router';
import { initAppCheck, initRemoteConfig } from '@verdict/core';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { AppShell } from './pages/AppShell';
import { AuthProvider, useAuth } from './contexts/AuthContext';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--v-bg)' }}
      >
        <div className="shimmer-bar w-32 h-8 rounded-lg" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/onboarding"
        element={user ? <OnboardingPage /> : <Navigate to="/" replace />}
      />
      <Route
        path="/app/*"
        element={user ? <AppShell /> : <Navigate to="/" replace />}
      />
      <Route
        path="/boards/*"
        element={user ? <Navigate to="/app/boards" replace /> : <Navigate to="/" replace />}
      />
      <Route
        path="/trending/*"
        element={user ? <Navigate to="/app/trending" replace /> : <Navigate to="/" replace />}
      />
      <Route
        path="/history/*"
        element={user ? <Navigate to="/app/history" replace /> : <Navigate to="/" replace />}
      />
      <Route
        path="/settings/*"
        element={user ? <Navigate to="/app/settings" replace /> : <Navigate to="/" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  useEffect(() => {
    initAppCheck();
    initRemoteConfig();
  }, []);

  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
