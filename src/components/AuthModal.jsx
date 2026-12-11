import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  User,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function formatSupabaseUser(user) {
  if (!user) return null;
  const meta = user.user_metadata || {};
  return {
    id: user.id,
    name: meta.full_name || meta.name || user.email?.split('@')[0] || 'PicMe-D User',
    email: user.email || '',
    picture: meta.avatar_url || meta.picture || null,
    provider: user.app_metadata?.provider || 'email',
    role: meta.role || 'patient',
  };
}

export function AuthModal({ open, onClose, user, onUserChange }) {
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('patient');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setShowPassword(false);
      setLoading(false);
      setGoogleLoading(false);
      setAuthError('');
      setInfoMessage('');
    }
  }, [open]);

  if (!open) return null;

  const isSignup = mode === 'signup';
  const sessionUser = formatSupabaseUser(user);

  const requireConfigured = () => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthError(
        'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and restart the dev server.'
      );
      return false;
    }
    return true;
  };

  const handleSignOut = async () => {
    setAuthError('');
    setInfoMessage('');
    if (!supabase) return;
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    setLoading(false);
    if (error) {
      setAuthError(error.message);
    } else if (onUserChange) {
      onUserChange(null);
    }
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setInfoMessage('');
    if (!requireConfigured()) return;
    if (!email.trim()) {
      setAuthError('Enter your email address above first to receive a password reset link.');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    setLoading(false);
    if (error) {
      setAuthError(error.message);
    } else {
      setInfoMessage(`Password reset link sent to ${email.trim()}. Check your inbox.`);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setInfoMessage('');
    if (!requireConfigured()) return;
    if (!email.trim() || !password.trim()) return;
    if (isSignup && !fullName.trim()) return;

    setLoading(true);
    if (isSignup) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      });
      setLoading(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      setPassword('');
      if (data.session?.user) {
        onUserChange?.(data.session.user);
      } else {
        setInfoMessage(
          `Confirmation email sent to ${email.trim()}. Verify your email to finish signing in.`
        );
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      setLoading(false);
      if (error) {
        setAuthError(error.message);
        return;
      }
      setPassword('');
      if (data.user) {
        onUserChange?.(data.user);
      }
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError('');
    setInfoMessage('');
    if (!requireConfigured()) return;

    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: isSignup
          ? { access_type: 'offline', prompt: 'consent select_account' }
          : { prompt: 'select_account' },
      },
    });
    if (error) {
      setGoogleLoading(false);
      setAuthError(error.message);
    }
  };

  return (
    <div
      className="pm-auth-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pm-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pm-auth-orb pm-auth-orb--left" aria-hidden="true" />
      <div className="pm-auth-orb pm-auth-orb--right" aria-hidden="true" />

      <div className="pm-auth-modal">
        <button
          type="button"
          className="pm-auth-close"
          onClick={onClose}
          aria-label="Close login dialog"
        >
          <X size={16} strokeWidth={2} />
        </button>

        {sessionUser ? (
          <div className="pm-auth-success">
            {sessionUser.picture ? (
              <img
                src={sessionUser.picture}
                alt={sessionUser.name}
                className="pm-auth-avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="pm-auth-success-icon" aria-hidden="true">
                <CheckCircle2 size={28} strokeWidth={1.8} />
              </div>
            )}
            <div className="pm-auth-eyebrow">
              {sessionUser.provider === 'google' ? 'Authenticated via Google' : 'Authenticated'}
            </div>
            <h2 id="pm-auth-title" className="pm-auth-title">
              Welcome, <em>{sessionUser.name}</em>
            </h2>
            <p className="pm-auth-sub">
              Signed in as <strong>{sessionUser.email}</strong>. Your organized PicMe-D schedules
              are synced.
            </p>
            <button type="button" className="pm-auth-submit" onClick={onClose}>
              <span>Continue to PicMe-D</span>
              <ArrowUpRight size={15} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className="pm-auth-signout"
              onClick={handleSignOut}
              disabled={loading}
            >
              <LogOut size={13} strokeWidth={2} />
              <span>{loading ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="pm-auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`pm-auth-tab ${mode === 'login' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setAuthError('');
                  setInfoMessage('');
                }}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`pm-auth-tab ${mode === 'signup' ? 'is-active' : ''}`}
                onClick={() => {
                  setMode('signup');
                  setAuthError('');
                  setInfoMessage('');
                }}
              >
                Sign Up
              </button>
            </div>

            <div className="pm-auth-head">
              <div className="pm-auth-eyebrow">
                {isSignup ? 'Create PicMe-D Account' : 'PicMe-D Portal'}
              </div>
              <h2 id="pm-auth-title" className="pm-auth-title">
                {isSignup ? (
                  <>
                    Start with <em>clarity.</em>
                  </>
                ) : (
                  <>
                    Welcome <em>back.</em>
                  </>
                )}
              </h2>
              <p className="pm-auth-sub">
                {isSignup
                  ? 'Convert handwritten prescriptions into clear morning, afternoon, and night routines.'
                  : 'Access your digitized prescriptions, dosage timelines, and caregiver notes.'}
              </p>
            </div>

            {!isSupabaseConfigured && (
              <div className="pm-auth-info" role="status">
                Supabase keys missing in <code>.env</code>. Set <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_ANON_KEY</code> to enable auth.
              </div>
            )}

            {isSignup && (
              <div className="pm-auth-roles pm-auth-roles--top" role="group" aria-label="Account role">
                {['patient', 'caregiver'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`pm-auth-role-pill ${role === r ? 'is-active' : ''}`}
                    onClick={() => setRole(r)}
                  >
                    {r === 'patient' ? 'Patient' : 'Caregiver'}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              className="pm-google-btn"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
            >
              {googleLoading ? <Loader2 size={17} className="pm-spin" /> : <GoogleLogo />}
              <span>{isSignup ? 'Sign up with Google' : 'Sign in with Google'}</span>
            </button>

            {authError && (
              <div className="pm-auth-error" role="alert">
                {authError}
              </div>
            )}

            {infoMessage && (
              <div className="pm-auth-info" role="status">
                {infoMessage}
              </div>
            )}

            <div className="pm-auth-divider" aria-hidden="true">
              <span>or continue with email</span>
            </div>

            <form className="pm-auth-form pm-auth-form--compact" onSubmit={handleEmailSubmit}>
              {isSignup && (
                <label className="pm-auth-field">
                  <span className="pm-auth-label">Full Name</span>
                  <span className="pm-auth-input-wrap">
                    <User size={15} strokeWidth={1.8} className="pm-auth-field-icon" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="pm-auth-input"
                    />
                  </span>
                </label>
              )}

              <label className="pm-auth-field">
                <span className="pm-auth-label">Email Address</span>
                <span className="pm-auth-input-wrap">
                  <Mail size={15} strokeWidth={1.8} className="pm-auth-field-icon" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pm-auth-input"
                  />
                </span>
              </label>

              <label className="pm-auth-field">
                <span className="pm-auth-label-row">
                  <span className="pm-auth-label">Password</span>
                  {!isSignup && (
                    <button
                      type="button"
                      className="pm-auth-forgot"
                      onClick={handleForgotPassword}
                    >
                      Forgot password?
                    </button>
                  )}
                </span>
                <span className="pm-auth-input-wrap">
                  <Lock size={15} strokeWidth={1.8} className="pm-auth-field-icon" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pm-auth-input"
                  />
                  <button
                    type="button"
                    className="pm-auth-eye"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </span>
              </label>

              <button
                type="submit"
                className="pm-auth-submit"
                disabled={loading || googleLoading}
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="pm-spin" />
                    <span>{isSignup ? 'Creating Account…' : 'Signing In…'}</span>
                  </>
                ) : (
                  <>
                    <span>{isSignup ? 'Create PicMe-D Account' : 'Log In to PicMe-D'}</span>
                    <ArrowUpRight size={15} strokeWidth={2.2} />
                  </>
                )}
              </button>
            </form>

            <div className="pm-auth-switch">
              {isSignup ? 'Already have an account?' : 'New to PicMe-D?'}{' '}
              <button
                type="button"
                className="pm-auth-switch-btn"
                onClick={() => {
                  setMode(isSignup ? 'login' : 'signup');
                  setAuthError('');
                  setInfoMessage('');
                }}
              >
                {isSignup ? 'Log In' : 'Sign Up'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
