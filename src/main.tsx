import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route } from 'react-router-dom';
import './styles.css';
import './styles/brightMode.css';
import { AppProvider } from './store';
import Layout from './components/Layout';
import Home from './pages/Home';
import * as P from './pages/Pages';
import AdminRoute from './components/auth/AdminRoute';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUploadGame from './pages/admin/AdminUploadGame';

// Prevent nested portal rendering if SPA fallback accidentally loads inside a game iframe
const isNestedPortalIframe = (() => {
  try {
    return Boolean(window.frameElement && window.frameElement.closest?.('.game-frame-stage'));
  } catch {
    return false;
  }
})();

// Normalize non-root SPA pathnames on HTTP/HTTPS (e.g. /games or /game/id/play without #)
// so relative ./games/... paths and HashRouter never resolve under a nested subpath.
if (
  !isNestedPortalIframe &&
  typeof window !== 'undefined' &&
  window.location.protocol !== 'file:' &&
  window.location.pathname !== '/' &&
  window.location.pathname !== '/index.html'
) {
  const targetHash = window.location.hash || `#${window.location.pathname}${window.location.search}`;
  window.history.replaceState(null, '', '/' + targetHash);
}

if (!isNestedPortalIframe) {
  ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="games" element={<P.Games />} />
            <Route path="categories" element={<P.Categories />} />
            <Route path="category/:id" element={<P.CategoryPage />} />
            <Route path="trending" element={<P.Trending />} />
            <Route path="new" element={<P.NewGames />} />
            <Route path="explore" element={<P.Explore />} />
            <Route path="game/:id" element={<P.GameDetail />} />
            <Route path="game/:id/play" element={<P.Play />} />
            <Route path="play/:id" element={<P.Play />} />
            <Route path="library" element={<P.Library />} />
            <Route path="leaderboards" element={<P.Leaderboards />} />
            <Route path="leaderboards/:gameId" element={<P.Leaderboards />} />
            <Route path="arcade" element={<P.Arcade />} />
            <Route path="indie" element={<P.IndieHub />} />
            <Route path="indie/submit" element={<P.IndieSubmit />} />
            <Route path="developer/:id" element={<P.DeveloperProfile />} />
            <Route path="settings" element={<P.Settings />} />
            <Route path="about" element={<P.About />} />

            {/* Role-Protected Admin Routes (Guarded for Admins Only) */}
            <Route
              path="admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
              path="admin/upload"
              element={
                <AdminRoute>
                  <AdminUploadGame />
                </AdminRoute>
              }
            />

            <Route path="*" element={<P.NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  </React.StrictMode>
  );
}
