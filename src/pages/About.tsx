import { Link } from 'react-router-dom';
import { PlatformIcons } from '../components/Icons';
import { GAMES } from '../data/games';

export default function About() {
  return (
    <div className="about-page-container">
      
      {/* Hero Showcase Card */}
      <div className="about-hero-card">
        <div className="about-brand-badge">✦ NOVA PLATFORM</div>
        <h1 className="about-hero-title">The Next-Generation Web Gaming Portal</h1>
        <p className="about-lead">
          NOVA is a unified platform engineered for discovering, playing, and competing across lightweight,
          high-performance 2D and 3D HTML5 browser games. Built with instant sandboxing, zero install friction,
          and global realtime score competition.
        </p>

        {/* Platform Stat Highlights */}
        <div className="about-stats-row">
          <div className="about-stat-box">
            <span className="about-stat-value">{GAMES.length}+</span>
            <span className="about-stat-label">Instant Titles</span>
          </div>
          <div className="about-stat-box">
            <span className="about-stat-value">100%</span>
            <span className="about-stat-label">Browser Sandboxed</span>
          </div>
          <div className="about-stat-box">
            <span className="about-stat-value">0s</span>
            <span className="about-stat-label">Install Delay</span>
          </div>
          <div className="about-stat-box">
            <span className="about-stat-value">Live</span>
            <span className="about-stat-label">Realtime Records</span>
          </div>
        </div>
      </div>

      {/* Core Architectural Pillars */}
      <div className="about-pillars-grid">
        
        <div className="pillar-item">
          <span className="pillar-icon-wrap accent-violet">
            {PlatformIcons.lightning}
          </span>
          <h3>Instant Play</h3>
          <p className="muted text-xs">
            Zero downloads, zero install times. Every game launches directly inside isolated browser sandboxes with instant input responsiveness.
          </p>
        </div>

        <div className="pillar-item">
          <span className="pillar-icon-wrap accent-cyan">
            {PlatformIcons.globe}
          </span>
          <h3>2D & 3D Multi-Engine</h3>
          <p className="muted text-xs">
            Engineered to support HTML5 Canvas, Three.js, Babylon.js, Phaser, Godot, and Unity WebGL games under one unified registry.
          </p>
        </div>

        <div className="pillar-item">
          <span className="pillar-icon-wrap accent-green">
            {PlatformIcons.shieldCheck}
          </span>
          <h3>Secure Sandbox</h3>
          <p className="muted text-xs">
            Strict iframe boundaries, verified postMessage communications, and server-side cryptographic score validation prevent exploits.
          </p>
        </div>

        <div className="pillar-item">
          <span className="pillar-icon-wrap accent-amber">
            {PlatformIcons.trophy}
          </span>
          <h3>Competitive Rankings</h3>
          <p className="muted text-xs">
            Track personal records, compete with players across the globe, and climb rank leaderboards in real time via live websocket replication.
          </p>
        </div>

      </div>

      {/* Action Banner */}
      <div className="about-action-banner">
        <div className="about-action-content">
          <h3>Ready to start playing?</h3>
          <p className="muted text-sm">
            Discover classic arcade physics, fast-paced puzzle reflex challenges, and 3D web games.
          </p>
        </div>
        <div className="about-action-buttons">
          <Link to="/games" className="btn primary">
            Browse All Games →
          </Link>
          <Link to="/leaderboards" className="btn secondary">
            View Leaderboards
          </Link>
        </div>
      </div>

    </div>
  );
}
