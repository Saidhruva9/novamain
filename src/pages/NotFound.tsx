import { Link } from 'react-router-dom';
import { Section } from './Home';

export default function NotFound() {
  return (
    <div className="page-not-found">
      <Section title="404 – Page Not Found">
        <div className="empty-state">
          <span className="empty-icon">🪐</span>
          <h2>Lost in Deep Space</h2>
          <p className="muted">
            The page or game you requested could not be found. It may have moved or been retired.
          </p>
          <div className="flex gap-3 justify-center mt-4">
            <Link to="/" className="btn primary">Return to Home</Link>
            <Link to="/games" className="btn ghost">Explore Games</Link>
          </div>
        </div>
      </Section>
    </div>
  );
}
