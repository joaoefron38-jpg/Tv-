import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { auth, isAuthorizedAdminUser, onAuthStateChanged } from './lib/firebase';
import { fetchPublicBootstrap, recordAnalyticsEvent } from './lib/firestoreApi';
import { AboutPage } from './pages/AboutPage';
import { GiveawaysPage } from './pages/GiveawaysPage';
import { HelpPage } from './pages/HelpPage';
import { HomePage } from './pages/HomePage';
import { NewsDetailPage } from './pages/NewsDetailPage';
import { NewsPage } from './pages/NewsPage';
import { UpdatesPage } from './pages/UpdatesPage';
import { WinnersPage } from './pages/WinnersPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import type { BootstrapData } from './types';

function AppRoutes() {
  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const loadBootstrap = useCallback(() => {
    fetchPublicBootstrap()
      .then((res) => setBootstrap(res))
      .catch((err) => {
        console.error('Failed to load bootstrap data:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const isAdminRoute = location.pathname.startsWith('/admin');
    loadBootstrap();
    if (!isAdminRoute) {
      void recordAnalyticsEvent('page_view', location.pathname);
    }
  }, [location.pathname, loadBootstrap]);

  const showAdminButton = isAuthorizedAdminUser(user);

  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <AdminDashboardPage
            authReady={authReady}
            user={user}
            onSettingsUpdated={loadBootstrap}
          />
        }
      />

      <Route
        path="/*"
        element={
          <PublicLayout
            settings={bootstrap?.settings || null}
            announcements={bootstrap?.announcements || []}
            showAdminButton={showAdminButton}
          >
            <Routes>
              <Route path="/" element={<HomePage data={bootstrap} loading={loading} />} />
              <Route path="/novidades" element={<NewsPage />} />
              <Route path="/novidades/:slug" element={<NewsDetailPage />} />
              <Route path="/atualizacoes" element={<UpdatesPage />} />
              <Route path="/sorteios" element={<GiveawaysPage />} />
              <Route path="/vencedores" element={<WinnersPage />} />
              <Route path="/sobre" element={<AboutPage settings={bootstrap?.settings || null} />} />
              <Route path="/ajuda" element={<HelpPage settings={bootstrap?.settings || null} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PublicLayout>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
