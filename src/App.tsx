import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './config/firebase';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UsersPage from './pages/UsersPage';
import PostsPage from './pages/PostsPage';
import StatusesPage from './pages/StatusesPage';
import EventsPage from './pages/EventsPage';
import GamesPage from './pages/GamesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import NotificationsPage from './pages/NotificationsPage';
import LogsPage from './pages/LogsPage';
import SettingsPage from './pages/SettingsPage';

// Admin verified flag — set by LoginPage after secret-code check
export const ADMIN_FLAG = 'drift_admin_verified';

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User | null | undefined>(undefined);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      // Check if this browser session has already passed the secret-code step
      setVerified(localStorage.getItem(ADMIN_FLAG) === 'true');
    });
    return unsub;
  }, []);

  // Still loading Firebase Auth
  if (user === undefined) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Loading Drift Admin…</p>
        </div>
      </div>
    );
  }

  if (!user || !verified) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/*"
          element={
            <AuthGuard>
              <Layout>
                <Routes>
                  <Route index                  element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard"       element={<DashboardPage />} />
                  <Route path="users"           element={<UsersPage />} />
                  <Route path="posts"           element={<PostsPage />} />
                  <Route path="statuses"        element={<StatusesPage />} />
                  <Route path="events"          element={<EventsPage />} />
                  <Route path="games"           element={<GamesPage />} />
                  <Route path="analytics"       element={<AnalyticsPage />} />
                  <Route path="notifications"   element={<NotificationsPage />} />
                  <Route path="logs"            element={<LogsPage />} />
                  <Route path="settings"        element={<SettingsPage />} />
                </Routes>
              </Layout>
            </AuthGuard>
          }
        />
      </Routes>
    </HashRouter>
  );
}
