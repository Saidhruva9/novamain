import { useEffect, useState } from 'react';
import { useApp } from '../../store';
import { isSupabaseConfigured } from '../../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { signInWithEmail, signUpWithEmail } = useApp();
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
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

  const switchTab = (next: 'signin' | 'signup') => {
    setTab(next);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    try {
      if (tab === 'signin') {
        if (!email.trim() || !password) throw new Error('Please enter your email and password.');
        await signInWithEmail(email.trim(), password);
        onClose();
      } else {
        if (!username.trim() || !email.trim() || !password) {
          throw new Error('Please complete your username, email, and password.');
        }
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await signUpWithEmail(email.trim(), password, username.trim(), 'player');
        setTab('signin');
        setPassword('');
        setUsername('');
        setShowPassword(false);
        setSuccess('Account created successfully! Please sign in with your email and password.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not complete sign in. Please try again.';
      setError(msg);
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
              <h3>{tab === 'signin' ? 'Welcome back' : 'Create your account'}</h3>
              <p className="text-xs muted">
                {tab === 'signin'
                  ? 'Sign in to sync your scores, favourites, and leaderboard rank.'
                  : 'Pick a player name to track your best runs and compete.'}
              </p>
            </div>
          </div>
          <button type="button" className="auth-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signin'}
            className={`auth-tab-btn ${tab === 'signin' ? 'active' : ''}`}
            onClick={() => switchTab('signin')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'signup'}
            className={`auth-tab-btn ${tab === 'signup' ? 'active' : ''}`}
            onClick={() => switchTab('signup')}
          >
            Create account
          </button>
        </div>

        {error && <div className="auth-error-banner">{error}</div>}
        {success && <div className="auth-success-banner">{success}</div>}

        {!isSupabaseConfigured && (
          <div className="text-[11.5px] muted mb-3 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--bg)]">
            Running in local offline mode — account data is stored on this device.
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {tab === 'signup' && (
            <div className="auth-field-group">
              <label htmlFor="auth-username">Username</label>
              <input
                id="auth-username"
                type="text"
                className="field"
                placeholder="StarRunner"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
          )}

          <div className="auth-field-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              className="field"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field-group">
            <label htmlFor="auth-password">Password</label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                className="field pr-16"
                placeholder={tab === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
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
            {isLoading
              ? tab === 'signin'
                ? 'Signing in…'
                : 'Creating account…'
              : tab === 'signin'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>

        <div className="auth-security-footer">
          <p className="text-xs muted text-center">
            {tab === 'signin' ? (
              <>
                New to NOVA?{' '}
                <button
                  type="button"
                  className="font-semibold text-[var(--accent)] hover:underline"
                  onClick={() => switchTab('signup')}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  className="font-semibold text-[var(--accent)] hover:underline"
                  onClick={() => switchTab('signin')}
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
