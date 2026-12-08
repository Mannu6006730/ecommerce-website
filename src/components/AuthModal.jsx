import { useState } from 'react';
import { Lock, UserPlus, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function AuthModal() {
  const { isAuthOpen, setIsAuthOpen, login, register } = useStore();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isAuthOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ name, email, password });
      }
      setIsAuthOpen(false);
      setPassword('');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="overlay center"
      role="dialog"
      aria-modal="true"
      aria-label="Account Sign In"
      onClick={() => setIsAuthOpen(false)}
    >
      <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <h3 className="panel-title">
            <Lock size={17} />
            <span>{mode === 'login' ? 'Sign In to Your Account' : 'Create Customer Account'}</span>
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsAuthOpen(false)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
            <button
              type="button"
              className={`cat-pill ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              <Lock size={14} />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              className={`cat-pill ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              <UserPlus size={14} />
              <span>Register</span>
            </button>
          </div>

          {error && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: '0.84rem',
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <form className="form-grid" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  required
                  placeholder="e.g., Priya Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ padding: '11px 18px' }}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
