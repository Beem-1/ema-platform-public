'use client';

import { useState } from 'react';
import { supabase } from '@/utils/supabase';
import { passwordProblem, PASSWORD_MIN_LENGTH } from '@/utils/passwordPolicy';
import { AuthCard, AuthError } from './AuthCard';

// After a password reset link and the two-step code: choose a new password.
export function SetNewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== repeat) return setError('The passwords do not match.');
    setBusy(true);
    setError('');
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    onDone();
  };

  return (
    <AuthCard title="Choose a new password" subtitle={`At least ${PASSWORD_MIN_LENGTH} characters, with lowercase and uppercase letters and a digit.`}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 'var(--space-4)' }}>
        <label>
          <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
            New password
          </span>
          <input
            type="password"
            className="ema-input"
            autoComplete="new-password"
            minLength={PASSWORD_MIN_LENGTH}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
            }}
            autoFocus
          />
        </label>
        <label>
          <span style={{ display: 'block', fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
            New password again
          </span>
          <input
            type="password"
            className="ema-input"
            autoComplete="new-password"
            value={repeat}
            onChange={(e) => {
              setRepeat(e.target.value);
              setError('');
            }}
          />
        </label>
        <AuthError message={error} />
        <button type="submit" className="btn btn-primary" disabled={busy} style={{ width: '100%' }}>
          {busy ? 'Saving...' : 'Save new password'}
        </button>
      </form>
    </AuthCard>
  );
}
