import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router';
import { initAppCheck, initRemoteConfig } from '@verdict/core';
import { LandingPage } from './pages/LandingPage';
import { PitchPage } from './pages/PitchPage';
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
      <Route path="/showcase" element={<PitchPage />} />
      <Route path="/pitch" element={<Navigate to="/showcase" replace />} />
      <Route
        path="/onboarding"
        element={<OnboardingPage />}
      />
      <Route
        path="/app/*"
        element={<AppShell />}
      />
      <Route
        path="/boards/*"
        element={<Navigate to="/app/boards" replace />}
      />
      <Route
        path="/trending/*"
        element={<Navigate to="/app/trending" replace />}
      />
      <Route
        path="/history/*"
        element={<Navigate to="/app/history" replace />}
      />
      <Route
        path="/settings/*"
        element={<Navigate to="/app/settings" replace />}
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
