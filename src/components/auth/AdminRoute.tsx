import { Link } from 'react-router-dom';
import { useApp } from '../../store';

export default function AdminRoute({ children }: { children?: React.ReactNode }) {
  const { user, isAdmin, openAuthModal } = useApp();

  if (!user) {
    return (
      <div className="admin-access-denied">
        <div className="denied-card">
          <span className="denied-icon-wrap">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
          <h2>Authentication Required</h2>
          <p className="muted">You must be signed in with an authorized Administrator account to access the game publishing and monitoring console.</p>
          <div className="flex gap-3 justify-center mt-4">
            <button className="btn primary" onClick={openAuthModal}>
              Sign In as Admin
            </button>
            <Link to="/" className="btn ghost">
              Return to Public Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="admin-access-denied">
        <div className="denied-card">
          <span className="denied-icon-wrap accent-red">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          </span>
          <h2>403 – Administrator Access Only</h2>
          <p className="muted">
            Your current account (<strong>{user.displayName}</strong>) has the <strong>Player</strong> role.
            Only verified administrators have permission to upload new game bundles, edit game configurations, and publish titles to the public catalog.
          </p>
          <div className="flex gap-3 justify-center mt-4">
            <Link to="/" className="btn primary">
              Back to Game Catalog
            </Link>
            <button className="btn ghost" onClick={openAuthModal}>
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : null;
}
