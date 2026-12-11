import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { TrackbackProvider } from './context/TrackbackContext';
import { CommunityPage } from './pages/CommunityPage';
import { HighlightsPage } from './pages/HighlightsPage';
import { HomePage } from './pages/HomePage';
import { LyricDetailPage } from './pages/LyricDetailPage';
import { NewsPage } from './pages/NewsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProfilePage } from './pages/ProfilePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <TrackbackProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/news" element={<NewsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/community/product/:id" element={<ProductDetailPage />} />
              <Route path="/highlights" element={<HighlightsPage />} />
              <Route path="/highlights/lyrics/:id" element={<LyricDetailPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </TrackbackProvider>
    </ErrorBoundary>
  );
}

export default App;
