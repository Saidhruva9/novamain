import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="portal-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <span className="footer-logo">✦ NOVA</span>
          <p className="muted text-xs">
            The high-performance web gaming ecosystem for official arcade and independent creators.
          </p>
        </div>
        <div className="footer-links-group">
          <Link to="/games">All Games</Link>
          <Link to="/arcade">Game Arcade</Link>
          <Link to="/indie">Indie Hub</Link>
          <Link to="/leaderboards">Leaderboards</Link>
          <Link to="/about">About NOVA</Link>
          <Link to="/indie/submit">Submit Game</Link>
        </div>
      </div>
      <div className="footer-bottom-bar">
        <span className="text-[11px] muted">© 2026 NOVA Gaming. Instant Play Sandboxed HTML5 & WebGL.</span>
        <span className="text-[11px] muted">Strict anti-cheat score validation.</span>
      </div>
    </footer>
  );
}
