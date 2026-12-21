import { useState, useEffect } from 'react';
import { Section } from './Home';
import { useApp } from '../store';
import { PlatformIcons } from '../components/Icons';
import { sound } from '../lib/sound';

export default function Settings() {
  const { theme, setTheme, brightness, setBrightness } = useApp();
  const [clearedNotice, setClearedNotice] = useState(false);

  // Player gameplay preferences persisted in localStorage & audio engine
  const [soundEnabled, setSoundEnabled] = useState(() => sound.isEnabled());
  const [autoPause, setAutoPause] = useState(() => {
    return localStorage.getItem('nova.pref.autopause') !== 'false';
  });
  const [highFps, setHighFps] = useState(() => {
    return localStorage.getItem('nova.pref.highfps') !== 'false';
  });
  const [controlHints, setControlHints] = useState(() => {
    return localStorage.getItem('nova.pref.hints') !== 'false';
  });

  useEffect(() => {
    return sound.onChange(setSoundEnabled);
  }, []);

  // Calculate local storage item counts
  const [storageStats, setStorageStats] = useState({ favs: 0, recents: 0, bests: 0 });

  useEffect(() => {
    try {
      const favs = JSON.parse(localStorage.getItem('nova.favourites') || '[]');
      const recents = JSON.parse(localStorage.getItem('nova.recent') || '[]');
      const bests = JSON.parse(localStorage.getItem('nova.bests') || '{}');
      setStorageStats({
        favs: Array.isArray(favs) ? favs.length : 0,
        recents: Array.isArray(recents) ? recents.length : 0,
        bests: typeof bests === 'object' ? Object.keys(bests).length : 0,
      });
    } catch {
      // fallback
    }
  }, []);

  const toggleSound = () => {
    sound.toggle();
  };

  const toggleAutoPause = () => {
    const next = !autoPause;
    setAutoPause(next);
    localStorage.setItem('nova.pref.autopause', String(next));
  };

  const toggleHighFps = () => {
    const next = !highFps;
    setHighFps(next);
    localStorage.setItem('nova.pref.highfps', String(next));
  };

  const toggleControlHints = () => {
    const next = !controlHints;
    setControlHints(next);
    localStorage.setItem('nova.pref.hints', String(next));
  };

  const handleClearData = () => {
    if (window.confirm('Are you sure you want to clear your local favourites, recents, and high scores?')) {
      [
        'nova.favourites',
        'nova.recent',
        'nova.bests',
        'nova.leaderboard',
        'nova.game_votes',
        'nova.game_ratings',
        'cybersurge_highscore',
        'cybersurge_bestwave',
        'cybersurge_totalkills',
        'cybersurge_games',
        'impossibleTrophy.v1',
      ].forEach((k) => localStorage.removeItem(k));
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (/^nova\..*\.best$/i.test(key) || /^mobRush/i.test(key))) {
          localStorage.removeItem(key);
        }
      }
      setClearedNotice(true);
      setStorageStats({ favs: 0, recents: 0, bests: 0 });
      setTimeout(() => {
        setClearedNotice(false);
      }, 2500);
    }
  };

  return (
    <div className="page-settings-container">
      <div className="settings-page-header">
        <div>
          <span className="settings-badge">PREFERENCES</span>
          <h1 className="settings-page-title">Settings & Gameplay</h1>
          <p className="settings-page-subtitle">
            Configure visuals, audio playback, gameplay controls, and client storage.
          </p>
        </div>
      </div>

      <div className="settings-dashboard-grid">
        
        {/* Visual Appearance & Theme Card */}
        <div className="settings-card">
          <div className="settings-card-header">
            <span className="settings-card-icon-wrap">{PlatformIcons.palette}</span>
            <div>
              <h3>Visual Theme & Appearance</h3>
              <p className="muted text-xs">Choose the visual display aesthetic for NOVA.</p>
            </div>
          </div>

          <div className="theme-options-row">
            <button
              className={`theme-option-box ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => setTheme('dark')}
              type="button"
            >
              <div className="theme-preview dark-preview">
                <div className="theme-preview-bar"></div>
                <div className="theme-preview-body"></div>
              </div>
              <div className="theme-label">
                <span className="theme-name">Cosmic Dark</span>
                <span className="theme-desc">Deep space aesthetic (Default)</span>
              </div>
            </button>

            <button
              className={`theme-option-box ${theme === 'light' ? 'active' : ''}`}
              onClick={() => setTheme('light')}
              type="button"
            >
              <div className="theme-preview light-preview">
                <div className="theme-preview-bar"></div>
                <div className="theme-preview-body"></div>
              </div>
              <div className="theme-label">
                <span className="theme-name">Solar Light</span>
                <span className="theme-desc">High contrast clean light mode</span>
              </div>
            </button>
          </div>

          <div className="brightness-control">
            <div className="brightness-header">
              <div>
                <span className="brightness-label">Screen Brightness</span>
                <span className="muted text-xs block">Adjust display brightness for dark or bright rooms.</span>
              </div>
              <div className="brightness-meta">
                <span className="brightness-value">{brightness}%</span>
                {brightness !== 100 && (
                  <button
                    type="button"
                    className="brightness-reset-btn"
                    onClick={() => setBrightness(100)}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <div className="brightness-bar-row">
              <button
                type="button"
                className="brightness-step-btn"
                onClick={() => setBrightness(brightness - 5)}
                disabled={brightness <= 50}
                aria-label="Decrease brightness"
                title="Decrease brightness"
              >
                −
              </button>
              <input
                type="range"
                className="brightness-slider"
                min={50}
                max={130}
                step={1}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                aria-label="Brightness level"
              />
              <button
                type="button"
                className="brightness-step-btn"
                onClick={() => setBrightness(brightness + 5)}
                disabled={brightness >= 130}
                aria-label="Increase brightness"
                title="Increase brightness"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Player Gameplay Preferences */}
        <div className="settings-card">
          <div className="settings-card-header">
            <span className="settings-card-icon-wrap">{PlatformIcons.sliders}</span>
            <div>
              <h3>Gameplay & Audio</h3>
              <p className="muted text-xs">Tune performance and in-game controls.</p>
            </div>
          </div>

          <div className="settings-toggles-list">
            
            <div className="toggle-item-row" onClick={toggleSound}>
              <div className="toggle-info">
                <span className="toggle-title">Game Audio & SFX</span>
                <span className="toggle-desc">Enable in-game sound effects and background music.</span>
              </div>
              <button 
                type="button" 
                className={`switch-track ${soundEnabled ? 'on' : ''}`}
                aria-label="Toggle sound"
                aria-pressed={soundEnabled}
              >
                <span className="switch-thumb"></span>
              </button>
            </div>

            <div className="toggle-item-row" onClick={toggleAutoPause}>
              <div className="toggle-info">
                <span className="toggle-title">Auto-Pause on Tab Switch</span>
                <span className="toggle-desc">Automatically pause games when switching to another window.</span>
              </div>
              <button 
                type="button" 
                className={`switch-track ${autoPause ? 'on' : ''}`}
                aria-label="Toggle auto-pause"
              >
                <span className="switch-thumb"></span>
              </button>
            </div>

            <div className="toggle-item-row" onClick={toggleHighFps}>
              <div className="toggle-info">
                <span className="toggle-title">60 FPS Smooth Rendering</span>
                <span className="toggle-desc">Optimize canvas and WebGL refresh rates for fluid motion.</span>
              </div>
              <button 
                type="button" 
                className={`switch-track ${highFps ? 'on' : ''}`}
                aria-label="Toggle 60 FPS"
              >
                <span className="switch-thumb"></span>
              </button>
            </div>

            <div className="toggle-item-row" onClick={toggleControlHints}>
              <div className="toggle-info">
                <span className="toggle-title">On-Screen Control Hints</span>
                <span className="toggle-desc">Show keyboard shortcuts and touch control hints inside games.</span>
              </div>
              <button 
                type="button" 
                className={`switch-track ${controlHints ? 'on' : ''}`}
                aria-label="Toggle control hints"
              >
                <span className="switch-thumb"></span>
              </button>
            </div>

          </div>
        </div>

        {/* Local Storage & Cache Management */}
        <div className="settings-card settings-card-wide">
          <div className="settings-card-header">
            <span className="settings-card-icon-wrap">{PlatformIcons.database}</span>
            <div>
              <h3>Local Storage & Cache</h3>
              <p className="muted text-xs">Manage browser-saved profiles, bookmarked games, and saved records.</p>
            </div>
          </div>

          <div className="storage-summary-row">
            <div className="storage-stat-pill">
              <span className="stat-num">{storageStats.favs}</span>
              <span className="stat-label">Favourites</span>
            </div>
            <div className="storage-stat-pill">
              <span className="stat-num">{storageStats.recents}</span>
              <span className="stat-label">Recently Played</span>
            </div>
            <div className="storage-stat-pill">
              <span className="stat-num">{storageStats.bests}</span>
              <span className="stat-label">Local High Scores</span>
            </div>
          </div>

          <div className="settings-action-row">
            <div>
              <h4 className="font-medium text-sm">Reset Local Gameplay Cache</h4>
              <p className="muted text-xs mt-0.5">
                Clears your locally saved bookmarks, recently played queue, and offline high scores. Cloud profiles are unaffected.
              </p>
            </div>
            <button className="btn danger sm" onClick={handleClearData} type="button">
              Clear Local Cache
            </button>
          </div>

          {clearedNotice && (
            <div className="info-banner success text-xs mt-3">
              Local gameplay cache has been successfully reset!
            </div>
          )}

          <div className="privacy-notice-card">
            <strong>Temporary Guest Privacy Notice</strong>
            <p className="mt-1">
              NOVA does not require player registration or personal accounts. When you visit, you receive a temporary anonymous Guest ID. Your session and leaderboard scores exist only while your session is active and are deleted when the session ends or expires (after 30 minutes of inactivity or 12 hours). Note that hosting and infrastructure providers may independently log standard technical metadata.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
