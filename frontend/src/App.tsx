
import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './layouts/AppLayout';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { InvestigationWorkspacePage } from './pages/InvestigationWorkspacePage';
import { InvestigationDetailPage } from './pages/InvestigationDetailPage';
import { GuestResultsPage } from './pages/GuestResultsPage';
import { BeforeYouPayPage } from './pages/BeforeYouPayPage';
import { EmergencyPage } from './pages/EmergencyPage';
import { ScamDiscoveryPage } from './pages/ScamDiscoveryPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { ShopSafetyPage } from './pages/ShopSafetyPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>

              {/* Open the application directly into investigation */}
              <Route
                path="/"
                element={<Navigate to="/investigate" replace />}
              />

              {/* Public guest investigation workspace */}
              <Route
                path="/investigate"
                element={<InvestigationWorkspacePage />}
              />

              {/* Public guest investigation results */}
              <Route
                path="/guest-results"
                element={<GuestResultsPage />}
              />

              <Route
                path="/shop-check"
                element={<ShopSafetyPage />}
              />

              <Route
                path="/before-you-pay"
                element={<BeforeYouPayPage />}
              />

              <Route
                path="/emergency"
                element={<EmergencyPage />}
              />

              <Route
                path="/discovery"
                element={<ScamDiscoveryPage />}
              />

              {/* Existing database-backed pages */}
              <Route element={<ProtectedRoute />}>
                <Route
                  path="/dashboard"
                  element={<DashboardPage />}
                />

                <Route
                  path="/investigation/:id"
                  element={<InvestigationDetailPage />}
                />

                <Route
                  path="/recovery"
                  element={<RecoveryPage />}
                />
              </Route>

              <Route
                path="/login"
                element={<LoginPage />}
              />

              <Route
                path="/register"
                element={<RegisterPage />}
              />

              <Route
                path="*"
                element={<Navigate to="/investigate" replace />}
              />

            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

const ProtectedRoute: React.FC = () => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Checking authentication...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  return <Outlet />;
};

export default App;
