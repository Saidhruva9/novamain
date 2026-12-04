import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { useApp } from '../store';
import { img } from '../assets';
import { sound } from '../lib/sound';
import Footer from './Footer';

const I = (d: string) => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

export const icons = {
  home: I('M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
  games: I('M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4zM7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01'),
  cats: I('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'),
  trend: I('M3 17l6-6 4 4 8-8M15 7h6v6'),
  new: I('M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z'),
  lib: I('M6 3h12v18l-6-4-6 4z'),
  settings: I('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H23a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'),
  about: I('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01'),
  trophy: I('M8 21h8m-4-4v4m-6-8a6 6 0 0 1 12 0v2a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-2zm-2-4H3a2 2 0 0 0-2 2v2a5 5 0 0 0 5 5h1m10-9h3a2 2 0 0 1 2 2v2a5 5 0 0 1-5 5h-1'),
  search: I('M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3'),
  moon: I('M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'),
  sun: I('M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4'),
  menu: I('M3 6h18M3 12h18M3 18h18'),
  arrow: I('M5 12h14M13 6l6 6-6 6'),
  play: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M7 4l13 8-13 8z" />
    </svg>
  ),
  admin: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </svg>
  ),
  arcade: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="6" width="20" height="12" rx="4" />
      <path d="M6 12h4m-2-2v4m9-3h.01m2 2h.01" />
    </svg>
  ),
  indie: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  ),
};

const discoverItems: [string, string, keyof typeof icons][] = [
  ['/', 'Home', 'home'],
  ['/games', 'All Games', 'games'],
  ['/categories', 'Categories', 'cats'],
  ['/trending', 'Trending', 'trend'],
  ['/new', 'New Releases', 'new'],
];

const communityItems: [string, string, keyof typeof icons][] = [
  ['/leaderboards', 'Leaderboards', 'trophy'],
  ['/arcade', 'Game Arcade', 'arcade'],
  ['/indie', 'Indie Hub', 'indie'],
  ['/library', 'My Library', 'lib'],
];

export default function Layout() {
  const { theme, setTheme, user, isAdmin, openAuthModal, signOut } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  const [q, setQ] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(sound.isEnabled());
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return sound.onChange(setSoundOn);
  }, []);

  // Close menus and reset scroll position on page transition
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  // Global keyboard shortcut '/' or 'Ctrl+K' to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === '/' && document.activeElement?.tagName !== 'INPUT') || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSubmit = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    nav(`/games?q=${encodeURIComponent(searchQuery.trim())}`);
    setMobileSearchOpen(false);
  };

  return (
    <div className="app-root">
      {/* Top Navigation Bar */}
      <header className="top-bar">
        <button
          className="icon-btn burger-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
        >
          {icons.menu}
        </button>

        {/* NOVA Cosmic Brand Logo */}
        <Link to="/" className="brand-logo" title="NOVA Gaming Portal">
          <svg viewBox="0 0 40 40" width="32" height="32" className="logo-svg">
            <defs>
              <linearGradient id="nova-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#c084fc" />
                <stop offset="50%" stopColor="#9333ea" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
            </defs>
            <circle cx="20" cy="20" r="12" fill="url(#nova-grad)" />
            <ellipse
              cx="20"
              cy="20"
              rx="18"
              ry="5.5"
              fill="none"
              stroke="#e9d5ff"
              strokeWidth="2.2"
              transform="rotate(-28 20 20)"
            />
            <circle cx="20" cy="20" r="4" fill="#ffffff" opacity="0.6" />
          </svg>
          <span className="brand-name">NOVA</span>
        </Link>

        {/* Desktop Global Search Bar */}
        <form
          className="search-bar-desktop"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchSubmit(q);
          }}
        >
          <span className="search-icon">{icons.search}</span>
          <input
            ref={searchInputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search games, genres, tags…"
            aria-label="Search games"
          />
          <kbd className="search-shortcut-hint" title="Press '/' to search">/</kbd>
        </form>

        {/* Top Header Navigation Links */}
        <nav className="top-nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Home
          </NavLink>
          <NavLink to="/games" className={({ isActive }) => (isActive ? 'active' : '')}>
            Games
          </NavLink>
          <NavLink to="/categories" className={({ isActive }) => (isActive ? 'active' : '')}>
            Categories
          </NavLink>
          <NavLink to="/leaderboards" className={({ isActive }) => (isActive ? 'active' : '')}>
            Leaderboard
          </NavLink>
          <NavLink to="/explore" className={({ isActive }) => (isActive ? 'active' : '')}>
            Explore
          </NavLink>
        </nav>

        {/* Header Right Actions */}
        <div className="header-actions">
          {/* Mobile Search Trigger Button */}
          <button
            className="icon-btn mobile-search-trigger"
            onClick={() => {
              setMobileSearchOpen(!mobileSearchOpen);
              setTimeout(() => mobileSearchInputRef.current?.focus(), 100);
            }}
            aria-label="Search games"
            title="Search"
          >
            {icons.search}
          </button>

          {/* Quick Play Random / Instant Game */}
          <button
            className="icon-btn quick-play-btn"
            onClick={() => {
              sound.playLaunch();
              const fastGames = ['impossible-trophy', 'mob-rush-3d', 'gravity-still-works', 'rabbit-vs-turtle', 'night-walk-3d', 'block-blast'];
              const picked = fastGames[Math.floor(Math.random() * fastGames.length)];
              nav(`/game/${picked}/play`);
            }}
            title="Instant Quick Play (Random Game)"
            aria-label="Quick Play Random Game"
          >
            {icons.play}
          </button>

          {/* Sound FX Audio Toggle */}
          <button
            className={`icon-btn sound-toggle-btn ${soundOn ? 'sound-active' : 'sound-muted'}`}
            onClick={() => {
              const next = sound.toggle();
              setSoundOn(next);
            }}
            title={`Arcade UI Audio FX: ${soundOn ? 'ON (Click to Mute)' : 'MUTED (Click to Enable)'}`}
            aria-label="Toggle UI Audio Effects"
          >
            {soundOn ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            )}
          </button>

          {/* Theme Switcher Toggle */}
          <button
            className="icon-btn theme-toggle-btn"
            onClick={() => {
              sound.playClick();
              setTheme(theme === 'dark' ? 'light' : 'dark');
            }}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`}
            aria-label="Toggle visual theme"
          >
            {theme === 'dark' ? icons.moon : icons.sun}
          </button>

          {/* User Profile & Log Out */}
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={isAdmin ? '/admin' : '/settings'}
                className="user-profile-badge"
                title={`Signed in as ${user.displayName}`}
              >
                <span className={`user-avatar-circle ${isAdmin ? 'avatar-admin' : ''}`}>
                  {user.displayName.charAt(0).toUpperCase()}
                </span>
                <div className="user-profile-text">
                  <span className="user-name-label">{user.displayName}</span>
                  {isAdmin && (
                    <span className="user-role-pill role-admin">Admin</span>
                  )}
                </div>
              </Link>
              <button
                type="button"
                className="btn ghost sm logout-btn"
                onClick={() => {
                  sound.playClick();
                  void signOut();
                }}
                title="Log out of your account"
                aria-label="Log out"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="logout-btn-label">Log out</span>
              </button>
            </div>
          ) : (
            <button className="btn primary sm sign-in-btn" onClick={openAuthModal}>
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* Mobile Search Overlay Bar */}
      {mobileSearchOpen && (
        <div className="mobile-search-overlay">
          <form
            className="mobile-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSearchSubmit(q);
            }}
          >
            <span className="search-icon">{icons.search}</span>
            <input
              ref={mobileSearchInputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search games, genres, tags…"
              autoFocus
            />
            <button
              type="button"
              className="mobile-search-close"
              onClick={() => setMobileSearchOpen(false)}
            >
              ✕
            </button>
          </form>
        </div>
      )}

      {/* Main Left Navigation Sidebar */}
      <aside className={`main-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="sidebar-group-title">DISCOVER</div>
        <div className="sidebar-nav-group">
          {discoverItems.map(([to, label, ic]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-link-icon">{icons[ic]}</span>
              <span className="sidebar-link-label">{label}</span>
            </NavLink>
          ))}
        </div>

        <div className="sidebar-divider" />
        <div className="sidebar-group-title">COMMUNITY</div>
        <div className="sidebar-nav-group">
          {communityItems.map(([to, label, ic]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="sidebar-link-icon">{icons[ic]}</span>
              <span className="sidebar-link-label">{label}</span>
            </NavLink>
          ))}
        </div>

        {/* Administration Section - STRICTLY VISIBLE ONLY TO AUTHENTICATED ADMINS */}
        {isAdmin && (
          <>
            <div className="sidebar-divider" />
            <div className="sidebar-section-title">ADMINISTRATION</div>
            <div className="sidebar-nav-group">
              <NavLink
                to="/admin"
                className={({ isActive }) => `sidebar-link admin-nav-link ${isActive ? 'active' : ''}`}
              >
                <span className="sidebar-link-icon">{icons.admin}</span>
                <span className="sidebar-link-label">Admin Dashboard</span>
                <span className="admin-chip-badge">Admin</span>
              </NavLink>
            </div>
          </>
        )}

        <div className="sidebar-divider" />
        <div className="sidebar-group-title">SYSTEM</div>
        <div className="sidebar-nav-group">
          <NavLink
            to="/settings"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">{icons.settings}</span>
            <span className="sidebar-link-label">Settings</span>
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">{icons.about}</span>
            <span className="sidebar-link-label">About NOVA</span>
          </NavLink>
        </div>

        {/* Promo Sidebar Banner Card */}
        <div className="sidebar-promo-card" style={{ backgroundImage: `url(${img('promo')})` }}>
          <div className="promo-overlay">
            <span className="promo-tag">NEW</span>
            <p className="promo-text">
              Original & Indie<br />2D & 3D Games.
            </p>
            <Link to="/new" className="promo-action-pill">
              <span>Explore New</span>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop Scrim */}
      {mobileMenuOpen && (
        <div
          className="drawer-scrim"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Page Content Body */}
      <main className="content-container">
        <Outlet />
        {!loc.pathname.includes('/play') && <Footer />}
      </main>
    </div>
  );
}
