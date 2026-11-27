import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/AuthContext';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import ReportBugPage from './pages/ReportBugPage';
import BugManagementPage from './pages/BugManagementPage';
import BugDetailsPage from './pages/BugDetailsPage';
import UserManagementPage from './pages/UserManagementPage';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="inline-block w-8 h-8 border-2 border-burgundy border-t-gold rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role?.toLowerCase())) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppRoutes() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-ivory text-espresso flex flex-col font-sans selection:bg-burgundy selection:text-cream">
      {user && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/login" element={!user ? <AuthPage /> : <Navigate to="/" replace />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/report"
            element={
              <ProtectedRoute allowedRoles={['reporter', 'admin']}>
                <ReportBugPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/bugs"
            element={
              <ProtectedRoute>
                <BugManagementPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/bugs/:id"
            element={
              <ProtectedRoute>
                <BugDetailsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/users"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <UserManagementPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Elegant Luxury Footer */}
      <footer className="bg-cream border-t border-gold/30 py-4 px-6 text-center text-xs text-charcoal/70">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="font-serif font-bold text-burgundy">BUGTRACK</span>
            <span>— Agile Bug Tracking & Quality Operations</span>
          </div>
          <div className="text-[11px] text-charcoal/50 font-mono">
            Crafted for Enterprise Software Engineering Internship
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
