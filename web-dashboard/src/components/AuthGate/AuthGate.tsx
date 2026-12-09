'use client';

import { passwordProblem, PASSWORD_MIN_LENGTH } from '@/utils/passwordPolicy';
import { useState, useEffect } from 'react';
import { ShieldCheck, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { supabase } from '@/utils/supabase';
import BrandMark from '@/components/BrandMark/BrandMark';
import { brand } from '@/config/brand';

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setAuthenticated(true);
      }
      setChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session));
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      if (mode === 'signup') {
        const problem = passwordProblem(password);
        if (problem) {
          setError(problem);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          setError(error.message);
        } else if (data.session) {
          setAuthenticated(true);
        } else {
          setNotice('Check your email and open the confirmation link, then sign in here.');
          setMode('signin');
        }
        return;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
      } else if (data.session) {
        setAuthenticated(true);
      }
    } catch {
      setError('Could not connect to the authentication server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (checking) return null;

  if (!authenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--background)',
          padding: 'var(--space-6)',
        }}
      >
        <div
          className="fade-in"
          style={{
            width: '100%',
            maxWidth: '980px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 'var(--space-6)',
            alignItems: 'stretch',
          }}
        >
          {/* Left Botanical Sage Institutional Showcase Card */}
          <div
            style={{
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-12)',
              color: 'var(--primitive-white)',
              background:
                'var(--gradient-hero)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              minHeight: '440px',
              boxShadow: 'var(--shadow)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  background: 'rgba(255, 255, 255, 0.16)',
                  backdropFilter: 'blur(8px)',
                  padding: 'var(--space-2) var(--space-4)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 600,
                  marginBottom: 'var(--space-8)',
                }}
              >
                <ShieldCheck size={15} />
                <span>{brand.departmentBadge}</span>
              </div>

              <h1
                style={{
                  fontSize: 'var(--text-3xl)',
                  lineHeight: 1.12,
                  margin: '0 0 var(--space-4)',
                  fontWeight: 700,
                }}
              >
                {brand.appName}
              </h1>
              <p
                style={{
                  fontSize: 'var(--text-base)',
                  lineHeight: 1.6,
                  margin: 0,
                  color: 'rgba(255, 255, 255, 0.9)',
                }}
              >
                {brand.organizationName}. Design longitudinal EMA protocols, monitor participant adherence in real time, and export research-ready datasets with automatic codebooks.
              </p>
            </div>

            <div
              style={{
                marginTop: 'var(--space-10)',
                padding: 'var(--space-4) var(--space-5)',
                borderRadius: '1.1rem',
                background: 'rgba(15, 15, 15, 0.22)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
                fontSize: 'var(--text-sm)',
              }}
            >
              <Lock size={16} style={{ flexShrink: 0 }} />
              <span>{brand.complianceNote}</span>
            </div>
          </div>

          {/* Right Crisp Bento Authentication Card */}
          <form
            onSubmit={handleSubmit}
            className="bento-card"
            style={{
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--space-12)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
              <BrandMark size={32} />
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-lg)' }}>
                  Researcher Portal
                </div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--foreground-muted)' }}>
                  {mode === 'signin' ? 'Sign in with your researcher account' : 'Register a researcher account'}
                </div>
              </div>
            </div>

            {notice && (
              <div
                style={{
                  padding: 'var(--space-3) var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--success-bg)',
                  color: 'var(--success)',
                  fontSize: 'var(--text-sm)',
                  marginBottom: 'var(--space-4)',
                }}
              >
                {notice}
              </div>
            )}

            <label style={{ display: 'block', marginBottom: 'var(--space-4)' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                Institutional Email
              </span>
              <input
                type="email"
                placeholder="researcher@university.edu"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                className="ema-input"
                autoComplete="email"
                autoFocus
              />
            </label>

            <label style={{ display: 'block', marginBottom: 'var(--space-3)' }}>
              <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                Password
              </span>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={mode === 'signup' ? `Minimum ${PASSWORD_MIN_LENGTH} characters` : 'Enter password'}
                  minLength={mode === 'signup' ? PASSWORD_MIN_LENGTH : undefined}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  className="ema-input"
                  style={{ paddingRight: 'var(--space-12)' }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--foreground-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    padding: 'var(--space-1)',
                  }}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error && (
              <p
                role="alert"
                style={{
                  color: 'var(--danger)',
                  fontSize: 'var(--text-sm)',
                  margin: 'var(--space-1) 0 var(--space-3)',
                  fontWeight: 500,
                }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: 'var(--space-3) var(--space-5)', marginTop: 'var(--space-3)', fontSize: 'var(--text-md)' }}
            >
              <span>{loading ? 'Authenticating...' : mode === 'signin' ? 'Log In' : 'Create Account'}</span>
              {!loading && <ArrowRight size={16} />}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError('');
                setNotice('');
              }}
              style={{
                marginTop: 'var(--space-4)',
                background: 'none',
                border: 'none',
                color: 'var(--foreground-muted)',
                cursor: 'pointer',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                textDecoration: 'underline',
              }}
            >
              {mode === 'signin' ? 'No account yet? Create a researcher account' : 'Already registered? Sign in'}
            </button>

          </form>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
