import { useEffect, useState } from 'react';
import { useApp } from '../../store';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Administrator-only authentication modal.
 * Players do not have accounts, login, or signup.
 */
export default function AdminAuthModal({ isOpen, onClose }: AdminAuthModalProps) {
  const { signInAsAdmin } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      if (!email.trim() || !password) {
        throw new Error('Please enter administrator email and password.');
      }
      const admin = await signInAsAdmin(email.trim(), password);
      if (admin.role !== 'admin') {
        throw new Error('This account does not have administrator privileges.');
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Administrator sign in failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-modal-backdrop" onClick={onClose}>
      <div className="auth-modal-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-header">
          <div className="flex items-center gap-3">
            <span className="auth-logo-badge" aria-hidden="true">
              N
            </span>
            <div>
              <h3>Administrator Sign In</h3>
              <p className="text-xs muted">
                Restricted access for platform management. Players play anonymously without accounts.
              </p>
            </div>
          </div>
          <button type="button" className="auth-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {error && <div className="auth-error-banner">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field-group">
            <label htmlFor="admin-email">Admin Email</label>
            <input
              id="admin-email"
              type="email"
              className="field"
              placeholder="admin@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field-group">
            <label htmlFor="admin-password">Password</label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                className="field pr-16"
                placeholder="Enter administrator password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11.5px] font-semibold text-[var(--muted)] hover:text-[var(--text)] px-1.5 py-1"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="btn primary w-full" disabled={isLoading}>
            {isLoading ? 'Verifying…' : 'Sign in as Administrator'}
          </button>
        </form>
      </div>
    </div>
  );
}
